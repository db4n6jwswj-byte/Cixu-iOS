import React,{useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Modal,PanResponder,Platform,StyleSheet,useWindowDimensions} from 'react-native';
import {BlurView} from 'expo-blur';
import {dayAxis,dayPoint,releasePull} from './daySwipe';
import {createAxisLock,exitDuration,pullOffset} from './gestureAxis';
import {CardReading,isReader,canEndPull,readerEdge,backSide,detailBack,detailOffset} from './detailTouch';
export {CardReading,isReader};

// These readers let the sheet observe the scroll position at touch-down.
// Forms and editors keep their own body gestures and unsaved-change guard.
const single=(e,g)=>g.numberActiveTouches<=1&&(e.touches?.length??g.numberActiveTouches)===1;
export function CardPanel({t,open,locked,type,depth=1,onLeave,onStepBack=undefined,onGone=undefined,children,nested=false,inline=false}){
  const {height,width}=useWindowDimensions();
  const x=useMemo(()=>new Animated.Value(0,{useNativeDriver:!inline}),[inline]);
  const y=useMemo(()=>new Animated.Value(0,{useNativeDriver:!inline}),[inline]);
  const closing=useRef(null);
  const [holding,hold]=useState(false);
  useLayoutEffect(()=>()=>{const exit=closing.current;closing.current=null;exit?.stop();},[]);
  const shade=useMemo(()=>inline||Platform.OS!=='ios'?'#07172140':y.interpolate({
    inputRange:[0,height*.25,height],outputRange:['rgba(7,23,33,0.25)','rgba(7,23,33,0.20)','rgba(7,23,33,0)'],
    extrapolate:'clamp',
  }),[inline,y,height]);
  // A popup can block the drag. Readers provide an offset snapshot and a
  // reversible lock without triggering a re-render on every scroll event.
  /** @typedef {ReturnType<ReturnType<typeof import('./detailTouch').detailScroll>['start']>} Snapshot */
  const reading=useMemo(()=>({current:/** @type {boolean|Snapshot} */(false),vertical:false,axis:undefined,pairing:false}),[]);
  const latest=useRef(null);
  const top=inline?0:Math.max(12,t.top);
  latest.current={open,locked:locked||t.reader||!!closing.current,type,depth,top,width,height,lessMotion:t.lessMotion,onLeave,onStepBack};
  useLayoutEffect(()=>{
    if(open){x.setValue(0);y.setValue(0);}
  },[type,depth,open,x,y]);
  const snapshot=()=>typeof reading.current==='object'?reading.current:null;
  const releaseReader=()=>snapshot()?.release();
  const pull=useMemo(()=>{
    let origin,axis,initial,skip,startDepth,startType,lastMove,last,peak,started,claimed,side,shown;
    // A nested Modal can bubble a raw touch-end through a React portal
    // without delivering a matching responder start to the sheet below it.
    // Each captured start may complete at most one fallback gesture.
    let pendingEnd=false;
    const stamp=e=>e.nativeEvent.timestamp??e.timeStamp??performance.now();
    const samePage=()=>latest.current.depth===startDepth&&latest.current.type===startType;
    function restore(){
      const offset=side?x:y;
      if(latest.current.lessMotion)offset.setValue(0);
      else Animated.spring(offset,{toValue:0,stiffness:770,damping:52,mass:.85,
        restDisplacementThreshold:.12,restSpeedThreshold:4,
        useNativeDriver:!inline,isInteraction:false,overshootClamping:true}).start();
    }
    function track(travel){
      if(latest.current.lessMotion)return;
      const distance=pullOffset(travel,startType==='daily'?12:8);
      const next=side?-side*detailOffset(-distance):distance;
      if(next===shown)return;
      shown=next;
      (side?x:y).setValue(next);
    }
    function leaveSide(dx,elapsed,age,vx){
      const travel=side*dx;
      const end=Math.abs(travel)<=5&&last>=29&&peak-last<6?last:travel;
      return detailBack(latest.current.width,-end,Math.max(peak,end),elapsed,age,-side*vx);
    }
    function cancelMulti(e,g){
      if(g.numberActiveTouches>1||e.nativeEvent.touches?.length>1){
        skip=true;
        restore();
      }
    }
    function dismiss(velocity=0){
      const cfg=latest.current;
      if(closing.current)return;
      skip=true;
      reading.vertical=!side;
      // Leave the transparent host up just for the remaining travel. The
      // system's full-height slide would otherwise replay after the pull.
      if(!side&&!inline&&!nested&&!cfg.onStepBack&&!cfg.lessMotion&&Platform.OS==='ios'){
        const target=Math.max(1,cfg.height-cfg.top+1);
        const speed=Number.isFinite(velocity)?Math.max(0,Math.min(3,velocity)):0;
        const duration=exitDuration(target,shown||0,speed,cfg.type);
        const tangent=.2*speed*duration/Math.max(1,target-(shown||0));
        const motion=Animated.timing(y,{toValue:target,duration,useNativeDriver:true,isInteraction:false,
          easing:Easing.bezier(.2,Math.min(.55,Math.max(.08,tangent)),.55,.88)});
        closing.current=motion;
        hold(true);
        motion.start(()=>{if(closing.current===motion)hold(false);});
      }
      (cfg.onStepBack||cfg.onLeave)();
      if(inline||nested||cfg.onStepBack)restore();
    }
    function finishTouch(e){
      if(!pendingEnd)return;
      pendingEnd=false;
      const cfg=latest.current;
      const sample=e?.nativeEvent;
      // A fast fling may only report touch-down and lift. Respect the
      // offset at touch-down, even if the list has since reached the top.
      if(canEndPull({inReader:isReader(startType),active:samePage()&&cfg.open&&!cfg.locked,
        claimed,blocked:skip,snapshot:reading.current===true,event:e})){
        const p=dayPoint(sample,origin,0,0);
        const direction=axis(p.x,p.y),elapsed=stamp(e)-started;
        if(direction==='x'){
          side=backSide(startType,origin.x,p.x);
          if(side&&detailBack(cfg.width,-side*p.x,Math.abs(p.x),elapsed,0,0))dismiss();
        }else if(direction==='y'&&!snapshot()?.scrolled&&releasePull(p.y,p.y,p.y,elapsed,0,0,startType==='daily')){
          dismiss(elapsed>0?p.y/elapsed:0);
        }
      }
      releaseReader();
      if(inline)reading.current=false;
    }
    const responder=PanResponder.create({
      onStartShouldSetPanResponderCapture:(e,g)=>{
        const current=latest.current;
        pendingEnd=true;
        if(!single(e.nativeEvent,g)){skip=true;return false;}
        // RN Web delivers raw touch-start before responder capture. Preserve
        // the snapshot recorded by the reader in that same dispatch.
        if(!inline){releaseReader();reading.current=false;}
        reading.vertical=false;
        reading.pairing=false;
        claimed=false;
        side=0;
        shown=undefined;
        origin=dayPoint(e.nativeEvent);
        started=stamp(e);
        startType=current.type;
        startDepth=current.depth;
        // SheetStage uses the same cumulative dx/dy and lock for edge-back.
        axis=(startDepth>1||startType==='daily'||startType==='detail')&&origin.x<readerEdge?
          createAxisLock().update:dayAxis();
        // The carousel and sheet read the same latch, including on a
        // coalesced touch-end. Neither recognizer can steal a later frame.
        reading.axis=axis;
        // Deeper pages such as an editor keep their own scroll gestures.
        skip=current.locked||!current.open||
          (!isReader(startType)&&!(origin.y>=current.top&&origin.y<=current.top+52));
        return false;
      },
      onMoveShouldSetPanResponderCapture:(e,g)=>{
        const cfg=latest.current;
        if(skip||!axis||reading.current===true||cfg.locked||!cfg.open||!samePage())return false;
        if(!single(e.nativeEvent,g)){skip=true;return false;}
        const p=dayPoint(e.nativeEvent,origin,g.dx,g.dy);
        // A connection between two stars may be diagonal. Match the
        // connection recognizer while the finger is on an unpaired node.
        const pairing=reading.pairing&&Math.abs(p.x)>6&&Math.abs(p.x)>.7*Math.abs(p.y);
        const direction=pairing?'x':axis(p.x,p.y);
        if(!direction)return false;
        if(direction==='x'){
          snapshot()?.freeze();
          side=backSide(startType,origin.x,p.x);
          if(!side){skip=true;return false;}
        }else if(snapshot()?.scrolled||p.y<=0){
          skip=true;
          return false;
        }
        initial=last=peak=side?side*p.x:p.y;
        lastMove=stamp(e);
        return true;
      },
      onPanResponderGrant:()=>{
        claimed=true;
        reading.vertical=!side;
        if(!side)snapshot()?.freeze();
        track(initial);
      },
      onPanResponderStart:cancelMulti,
      onPanResponderMove:(e,g)=>{
        if(!skip)cancelMulti(e,g);
        if(!skip&&samePage()){
          lastMove=stamp(e);
          const p=dayPoint(e.nativeEvent,origin,side*initial+g.dx,initial+g.dy);
          last=side?side*p.x:p.y;
          peak=Math.max(peak,last);
          track(last);
        }
      },
      onPanResponderRelease:(e,g)=>{
        const cfg=latest.current;
        const end=dayPoint(e.nativeEvent,origin,side*last,last);
        releaseReader();
        const time=stamp(e);
        if(!skip&&samePage()&&cfg.open&&!cfg.locked&&(side?
          leaveSide(end.x,time-started,time-lastMove,g.vx):
          releasePull(last,peak,end.y,time-started,time-lastMove,g.vy,startType==='daily')))dismiss(time-lastMove>85?0:g.vy);
        else restore();
      },
      onPanResponderTerminationRequest:()=>false,
      onPanResponderTerminate:()=>{skip=true;releaseReader();restore();},
      onPanResponderReject:()=>{skip=true;releaseReader();restore();},
    });
    return {...responder.panHandlers,onTouchEnd:finishTouch,onTouchCancel:()=>{
      pendingEnd=false;skip=true;releaseReader();if(inline)reading.current=false;
    }};
  },[nested,inline,x,y,reading]);
  if(inline&&!isReader(type))return children;
  if(inline)return <Animated.View {...pull}
    style={{flex:1,transform:[{translateX:x},{translateY:y}]}}>
    <CardReading.Provider value={reading}>{children}</CardReading.Provider>
  </Animated.View>;
  return <Modal transparent visible={open||holding} presentationStyle="overFullScreen"
    animationType={t.lessMotion||closing.current?'none':nested?'fade':'slide'}
    onRequestClose={()=>{if(!locked&&!closing.current)(onStepBack||onLeave)();}} onDismiss={onGone}>
    <Animated.View pointerEvents={holding?'none':'auto'} style={{flex:1,paddingTop:top,backgroundColor:shade}} accessibilityViewIsModal>
      <Animated.View {...pull}
        style={[frame.sheet,{backgroundColor:t.reduceGlass?t.panel:t.panel+'14',
        borderTopLeftRadius:Math.min(38,height*.044),borderTopRightRadius:Math.min(38,height*.044),
        transform:[{translateX:x},{translateY:y}]}]}>
        {/* This presenter bypasses the SwiftUI material. Move one blur with
            the sheet and let SheetStage supply the shared reading tint. */}
        {!t.reduceGlass&&type!=='studio'&&<BlurView pointerEvents="none" style={StyleSheet.absoluteFill}
          tint={t.dark?'systemUltraThinMaterialDark':'systemUltraThinMaterialLight'} intensity={84}/>}
        <CardReading.Provider value={reading}>{children}</CardReading.Provider>
      </Animated.View>
    </Animated.View>
  </Modal>;
}
const frame=StyleSheet.create({sheet:{flex:1,overflow:'hidden',borderCurve:'continuous'}});
