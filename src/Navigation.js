import React, {useMemo, useRef, useState} from 'react';
import {Animated, Easing, Keyboard, PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions} from 'react-native';
import {feedback, Glass, Glyph, Label, Scene, useTheme} from './ui';
import {Home, Library, Settings, Stats} from './Pages';
import {createAxisLock} from './gestureAxis';
import {createTabTouch,gestureStart,lookupDistance,cancelHomePress} from './tabSwipe';
import {lookupDrag,moveLookup,releaseLookup} from './lookupGesture';

const tabs=[['学习','rectangle.stack',Home],['词库','book.closed',Library],['统计','chart.bar',Stats],['设置','gearshape',Settings]];
const driver=Platform.OS!=='web';
function Dock({route,onChoose}) {
  const t=useTheme();
  const [hover,setHover]=useState(null);
  const [width,setWidth]=useState(0);
  const {width:screen}=useWindowDimensions();
  const barWidth=Math.min(screen-44,430);
  const step=width/tabs.length;
  const lens=useRef(new Animated.Value(0)).current;
  const active=hover??route;
  // A drag only previews the lens. Animate the glyph once on commit.
  const tick=useRef(new Animated.Value(0)).current;
  const last=useRef(route);
  React.useEffect(()=>{
    const changed=last.current!==route;
    last.current=route;
    tick.setValue(0);
    if(!changed||t.lessMotion||t.reader)return;
    const hop=Animated.timing(tick,{toValue:1,duration:260,easing:Easing.linear,useNativeDriver:driver,isInteraction:false});
    hop.start();
    return ()=>hop.stop();
  },[route,t.lessMotion,t.reader,tick]);
  const bounce=useMemo(()=>tick.interpolate({inputRange:[0,.15,.16,.34,.35,.53,.54,.74,.75,1],
    outputRange:[0,0,-2,-2,-4,-4,-2,-2,0,0]}),[tick]);
  const info=useRef(null);
  info.current={onChoose,route,step,left:(screen-width)/2};
  function at(x) {
    const {left,step}=info.current;
    return Math.max(0,Math.min(3,Math.floor((x-left)/step)));
  }
  const intent=useMemo(createAxisLock,[]);
  const handlers=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponderCapture:()=>{intent.reset();return false;},
    onMoveShouldSetPanResponderCapture:(_,g)=>g.numberActiveTouches===1&&intent.update(g.dx,g.dy)==='x',
    onPanResponderGrant:(_,g)=>setHover(at(g.moveX)),
    onPanResponderMove:(_,g)=>setHover(at(g.moveX)),
    onPanResponderRelease:(_,g)=>{
      const i=at(g.moveX);
      setHover(null);
      if (i!==info.current.route) info.current.onChoose(i);
    },
    onPanResponderTerminate:()=>setHover(null),
  }),[]);
  React.useEffect(()=>{
    Animated.timing(lens,{toValue:active*step,duration:t.lessMotion?0:hover===null?260:110,
      easing:Easing.out(Easing.cubic),useNativeDriver:driver}).start();
  },[active,hover,t.lessMotion,step]);
  return <View pointerEvents="box-none" style={[styles.dock,{bottom:Math.max(13,t.bottom-6)}]}>
    <Glass tone="dock" radius={33} style={{width:barWidth,padding:5}}>
      <View style={styles.tabs} {...handlers.panHandlers} onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
        {!!width&&<Animated.View pointerEvents="none" style={[styles.lens,{backgroundColor:t.soft,width:step,
          transform:[{translateX:lens}]}]}/>}
        {tabs.map(([title,name],i)=><Pressable key={name} accessibilityRole="tab" accessibilityState={{selected:route===i}}
          accessibilityLabel={title} onPress={()=>onChoose(i)} style={styles.tab}>
          <Animated.View pointerEvents="none" style={i===route?{transform:[{translateY:bounce}]}:undefined}><Glyph name={name} size={21} weight={i===active?'semibold':'regular'} color={i===active?t.accent:t.muted}/></Animated.View>
          <Label style={{fontSize:11,fontWeight:i===active?'600':'400',color:i===active?t.accent:t.muted}}>{title}</Label>
        </Pressable>)}
      </View>
    </Glass>
  </View>;
}

export function MainPages({route,setRoute,onSearch,...props}) {
  const t=useTheme();
  const {width,height}=useWindowDimensions();
  const offset=useRef(new Animated.Value(0)).current;
  // Fade the controls and reading wash together. The artwork and live
  // particle layer stay mounted, including during a reversed transition.
  const [viewing,setViewing]=useState(null);
  const artOnly=!!t.festival&&route===0&&viewing===t.festival.id;
  const chrome=useRef(new Animated.Value(1)).current;
  React.useEffect(()=>{
    if(!artOnly)setViewing(null);
    const fade=Animated.timing(chrome,{toValue:artOnly?0:1,duration:t.lessMotion?0:artOnly?320:190,
      easing:Easing.out(Easing.cubic),useNativeDriver:driver,isInteraction:false});
    fade.start();
    return ()=>fade.stop();
  },[artOnly,chrome,t.lessMotion]);
  const [peek,setPeek]=useState(null);
  const [visited,remember]=useState([route]);
  const scroll=useRef([0,0,0,0]);
  const motion=useRef(null);
  const state=useRef(null);
  const base=useRef(0);
  const dragAxis=useRef('');
  const [frozen,freeze]=useState(null);
  const touch=useMemo(()=>createTabTouch((route,hold)=>freeze(hold?route:null)),[]);
  const homePull=useRef(null);
  const pull=useRef(new Animated.Value(0)).current;
  const previewPull=useRef(null);
  const preview=useRef(null);
  const cancel=()=>{
    motion.current?.stop();
    motion.current=null;
  };
  function showPreview(tab) {
    if (preview.current===tab) return;
    preview.current=tab;
    setPeek(tab);
    if (tab!==null) remember(old=>old.includes(tab)?old:[...old,tab]);
  }
  function choose(tab,viaSwipe=false) {
    if(tab===route&&!viaSwipe) return;
    cancel();
    Keyboard.dismiss();
    const sign=Math.sign(tab-route);
    if(sign) showPreview(tab);
    const move=Animated.timing(offset,{toValue:-sign*width,duration:t.lessMotion?0:viaSwipe?235:290,
      easing:Easing.bezier(.18,.75,.22,1),useNativeDriver:driver});
    motion.current=move;
    move.start(({finished})=>{
      if (!finished) return;
      motion.current=null;
      if (sign) {feedback();setRoute(tab);}
      offset.setValue(0);
      showPreview(null);
    });
  }
  state.current={route,width,height,choose,onSearch,top:t.top,bottom:t.bottom,reader:t.reader};
  function cancelPull(){
    touch.release();
    dragAxis.current='';
    homePull.current=null;
    previewPull.current=null;
    pull.setValue(0);
  }
  function followPull(g){
    const dy=lookupDistance(homePull.current,g);
    if(dy==null||g.numberActiveTouches!==1||base.current!==state.current.route){cancelPull();return;}
    const drag=previewPull.current;
    moveLookup(drag,dy);
    pull.setValue(drag.value);
  }
  const handlers=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponderCapture:(event,g)=>{
      touch.begin(g,event.nativeEvent);
      return false;
    },
    onMoveShouldSetPanResponderCapture:(event,g)=>{
      if(!motion.current)touch.observe(touch.sample(event.nativeEvent,g),state.current);
      return false;
    },
    onMoveShouldSetPanResponder:(event,stateAtMove)=>{
      const g=touch.sample(event.nativeEvent,stateAtMove);
      const {route,top}=state.current;
      if (state.current.reader||motion.current) return false;
      if(route===0){
        homePull.current=gestureStart(g,state.current,touch.attempt);
        if(!homePull.current)return cancelHomePress(g,state.current,touch.attempt);
        dragAxis.current='y';return true;
      }
      homePull.current=null;
      const axis=touch.observe(g,state.current);
      if (axis==='y'&&g.dy>10 && g.dy>Math.abs(g.dx)*1.6 && (g.moveY-g.dy<top+91||scroll.current[route]<2)) {
        homePull.current={route,initialX:g.dx,initialY:g.dy};
        dragAxis.current='y';return true;
      }
      if (axis==='x'&&Math.abs(g.dx)>7) {
        dragAxis.current='x';return true;
      }
      return false;
    },
    onPanResponderGrant:(event,g)=>{
      base.current=state.current.route;
      if(dragAxis.current==='y'){
        const drag=lookupDrag(false,67);
        previewPull.current=drag;
        drag.start=0;
        pull.stopAnimation(value=>{
          if(previewPull.current===drag&&drag.position==null)drag.start=value;
        });
        followPull(touch.sample(event.nativeEvent,g));
      }
    },
    onPanResponderStart:(_,g)=>{
      if(g.numberActiveTouches<=1)return;
      if(dragAxis.current==='x')state.current.choose(base.current,true);
      cancelPull();
    },
    onPanResponderMove:(event,g)=>{
      if(!dragAxis.current)return;
      const {width}=state.current;
      if (dragAxis.current==='y')return followPull(touch.sample(event.nativeEvent,g));
      const direction=Math.sign(g.dx);
      const dest=base.current-direction;
      const valid=direction!==0&&dest>=0&&dest<tabs.length;
      showPreview(valid?dest:null);
      offset.setValue(valid?Math.max(-width,Math.min(g.dx,width)):g.dx*.12);
    },
    onPanResponderRelease:(event,g)=>{
      touch.release();
      if(!dragAxis.current)return;
      if(dragAxis.current==='y') {
        const point=touch.sample(event.nativeEvent,g,true);
        const dy=lookupDistance(homePull.current,point);
        const drag=previewPull.current;
        homePull.current=null;
        previewPull.current=null;
        const open=dy!=null&&base.current===state.current.route&&!state.current.reader&&
          releaseLookup(drag,dy,point.vy).commit;
        if(open)state.current.onSearch();
        Animated.timing(pull,{toValue:0,duration:open?0:145,useNativeDriver:driver}).start();
      } else {
        const pass=Math.abs(g.dx)>28||(Math.abs(g.dx)>15&&Math.abs(g.vx)>.46);
        const target=base.current-Math.sign(g.dx);
        state.current.choose(pass&&target>=0&&target<tabs.length&&g.dx*g.vx>=-7?target:base.current,true);
      }
      dragAxis.current='';
    },
    onPanResponderTerminationRequest:()=>dragAxis.current!=='x',
    onPanResponderReject:cancelPull,
    onPanResponderTerminate:()=>{
      if(dragAxis.current==='x')state.current.choose(base.current,true);
      cancelPull();
    },
  }),[]);
  return <View style={styles.stage}>
    <View style={styles.stage} {...handlers.panHandlers} onTouchEnd={touch.release} onTouchCancel={touch.release}>
      {tabs.map(([,name,Page],i)=>{
        if (!visited.includes(i)&&i!==route&&i!==peek) return null;
        const current=i===route,shown=current||i===peek;
        const position=current?offset:Animated.add(offset,(i<route?-1:1)*width);
        return <Animated.View key={name} accessibilityElementsHidden={!current} importantForAccessibility={current?'auto':'no-hide-descendants'}
          pointerEvents={current?'auto':'none'} style={[StyleSheet.absoluteFill,!shown&&{display:'none'},
            {transform:[{translateX:position}]}]}>
          {(i!==0||!t.festival)&&<Scene home={i===0} readingList={i===1||i===2} route={i}/>}
          <View style={styles.width}>
            <Page {...props} {...i===0?{artOnly,chrome,onViewArt:()=>setViewing(artOnly?null:t.festival?.id)}:{}} scrollEnabled={frozen!==i} onSearch={onSearch} onRoute={choose}
              {...i===0?{}:{onScroll:e=>{scroll.current[i]=Math.max(0,e.nativeEvent.contentOffset.y);}}}/>
          </View>
        </Animated.View>;
      })}
      <Animated.View pointerEvents="none" style={[styles.pull,{top:t.top,opacity:pull.interpolate({inputRange:[0,.45],outputRange:[0,1],extrapolate:'clamp'}),
        transform:[{translateY:pull.interpolate({inputRange:[0,1],outputRange:[-38,29]})}]}]}>
        <Glass tone="lens" radius={24} style={styles.indicator}><Glyph name="magnifyingglass" color={t.accent} size={21}/></Glass>
      </Animated.View>
    </View>
    <Animated.View style={[StyleSheet.absoluteFill,{opacity:chrome}]} pointerEvents={artOnly?'none':'box-none'}
      accessibilityElementsHidden={artOnly} importantForAccessibility={artOnly?'no-hide-descendants':'auto'}>
      <Dock route={route} onChoose={choose}/>
    </Animated.View>
    {/* Keep the exit target above the entire dock, including during the fade.
        Its children can otherwise intercept a tap even at zero opacity. */}
    {artOnly&&<Pressable style={StyleSheet.absoluteFill} accessibilityViewIsModal
      accessibilityRole="button" accessibilityLabel="返回学习首页"
      onPress={()=>setViewing(null)} onAccessibilityEscape={()=>setViewing(null)}/>}
  </View>;
}
const styles=StyleSheet.create({
  stage:{flex:1,overflow:'hidden'},
  width:{flex:1,width:'100%',maxWidth:700,alignSelf:'center'},
  dock:{position:'absolute',left:0,right:0,alignItems:'center'},
  tabs:{height:55,flexDirection:'row',alignItems:'center'},
  tab:{flex:1,height:'100%',alignItems:'center',justifyContent:'center',gap:4},
  lens:{height:'100%',position:'absolute',left:0,borderRadius:27,borderCurve:'continuous'},
  pull:{position:'absolute',alignSelf:'center'},
  indicator:{alignItems:'center',justifyContent:'center',width:46,height:46},
});
