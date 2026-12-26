import {useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,PanResponder,Platform} from 'react-native';
import {pageTouch,newSwipe,trackSwipe,distance,liftDistance} from './pageSwipe';

// The letter is nested inside the home's pull-to-search responder. Only
// claim a horizontal movement. A tap and a downward pull stay unclaimed.
export function useLetterPager({active,reader,lessMotion,initialAt=0},onTurn){
  const [at,move]=useState(initialAt);
  const [width,measure]=useState(0);
  const stride=width+12;
  const shift=useRef(new Animated.Value(0)).current;
  const latest=useRef(null),pending=useRef(0);
  function rest(from){
    shift.stopAnimation();
    if(!active||reader||lessMotion||Math.abs(from)<.5){shift.setValue(0);return;}
    shift.setValue(from);
    Animated.timing(shift,{toValue:0,duration:105+Math.round(105*Math.min(1,Math.abs(from)/stride)),
      easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'}).start();
  }
  function turn(step,dx=0){
    if(!active)return;
    onTurn();
    // Re-centre the new word at the exact position its preview occupied.
    pending.current=step*stride+dx;
    move(n=>n+step);
  }
  latest.current={active,reader,lessMotion,stride,turn,rest};
  useLayoutEffect(()=>{
    rest(active?pending.current:0);
    pending.current=0;
    return ()=>shift.stopAnimation();
  },[at,width,active,lessMotion,shift]);

  const {handlers,tap,clearGesture}=useMemo(()=>{
    let touch=null,drag=null,startTime=0,first=0;
    const stamp=e=>e.nativeEvent.timestamp??e.timeStamp??performance.now();
    function sample(dx,e,vx){
      const {active,reader,lessMotion,stride}=latest.current;
      if(!active||reader||!drag)return;
      trackSwipe(drag,dx,stamp(e),vx);
      drag.shown=lessMotion?0:Math.max(-stride,Math.min(stride,dx));
      shift.setValue(drag.shown);
    }
    function finish(cancelled){
      const last=drag;
      touch=drag=null;
      if(!last)return;
      const {active,reader,turn,rest}=latest.current;
      if(active&&!reader&&!cancelled&&last.armed)turn(-last.armed,last.shown);
      else rest(last.shown);
    }
    const pan=PanResponder.create({
      onStartShouldSetPanResponderCapture:(e,g)=>{
        if(!latest.current.active||latest.current.reader||drag||g.numberActiveTouches>1){finish(true);return false;}
        touch=pageTouch(e.nativeEvent,0);
        startTime=stamp(e);
        return false;
      },
      onMoveShouldSetPanResponderCapture:(e,g)=>{
        if(!touch||drag||!latest.current.active||latest.current.reader)return false;
        first=touch.capture(e.nativeEvent,g);
        return first!=null;
      },
      onPanResponderGrant:(e,g)=>{
        if(!latest.current.active||latest.current.reader||!touch)return;
        shift.stopAnimation();
        drag=newSwipe(0,latest.current.stride,startTime);
        sample(first,e,g.vx);
      },
      onPanResponderStart:(_,g)=>{if(g.numberActiveTouches>1)finish(true);},
      onPanResponderMove:(e,g)=>{
        if(!drag)return;
        if((e.nativeEvent.touches?.length??g.numberActiveTouches)!==1)return finish(true);
        sample(distance(e.nativeEvent,touch.offset,first+g.dx),e,g.vx);
      },
      onPanResponderRelease:e=>{
        if(!drag)return;
        const dx=distance(e.nativeEvent,touch.offset,drag.dx);
        sample(Platform.OS==='ios'?liftDistance(drag,dx):dx,e,0);
        finish(false);
      },
      onPanResponderTerminationRequest:()=>!drag,
      onPanResponderTerminate:()=>finish(true),
      onPanResponderReject:()=>finish(true),
    }).panHandlers;
    // Some very short swipes skip the move phase entirely.
    const onTouchEnd=e=>{
      if(drag||!touch)return;
      const dx=touch.flick(e.nativeEvent);
      touch=null;
      if(dx&&!latest.current.reader)latest.current.turn(-Math.sign(dx));
    };
    const onTouchCancel=()=>finish(true);
    // On iOS a child's Pressable may receive the release before our raw
    // touch-end. A coalesced swipe must never also trigger a letter action.
    const tap=fn=>e=>{if(latest.current.active&&!drag&&!touch?.flick(e?.nativeEvent))fn();};
    return {handlers:{...pan,onTouchEnd,onTouchCancel},tap,clearGesture:()=>{touch=drag=null;first=0;}};
  },[shift]);
  useLayoutEffect(()=>{if(!active||reader)clearGesture();},[active,reader,clearGesture]);
  return {at,width,stride,shift,turn,handlers,measure,tap};
}
