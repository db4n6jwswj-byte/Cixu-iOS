import React,{memo,useCallback,useContext,useDeferredValue,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Animated,AppState,Keyboard,PanResponder,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Group,Host,RNHostView,TabView} from '@expo/ui/swift-ui';
import {animation,Animation,ignoreSafeArea,tabViewStyle,tint} from '@expo/ui/swift-ui/modifiers';
import {Scene,useTheme} from './ui';
import {Home} from './Pages';
import {Library,Settings,Stats} from './NativeScreens.ios';
import {tabSymbol} from './Symbols.ios';
import {feedback} from './feedback';
import {TabMotion} from './TabMotion.ios';
import {FestivalBackground,FestivalMotionContext} from './seasonal';
import {MotionVisibilityContext} from './MotionVisibility';
import {createTabTouch,gestureStart,trackSwipe,releasedTab,lookupDistance,cancelHomePress} from './tabSwipe';

const tabs=[
  ['home','学习'],['library','词库'],['stats','统计'],['settings','设置'],
];
// Home does its own safe-area layout. The lookup keyboard belongs to a
// different presentation and must never change the size of the scene.
const immersive=ignoreSafeArea({regions:'all',edges:'all'});
const barStyle=tabViewStyle({type:'automatic'});
const pageMotion=Animation.smooth({duration:.26});
const HomePage=memo(Home),StatsPage=memo(Stats),SettingsPage=memo(Settings);

// Cover the SwiftUI tab bar without remounting TabView or changing the
// selected tab. The underlying scene is paused while this layer is present.
function ArtworkViewer({close}){
  const t=useTheme();
  const fade=useRef(new Animated.Value(t.lessMotion?1:0)).current;
  const clear=useRef(new Animated.Value(0)).current;
  const closing=useRef(false);
  useLayoutEffect(()=>{
    if(!t.lessMotion)Animated.timing(fade,{toValue:1,duration:240,useNativeDriver:true}).start();
    else fade.setValue(1);
    return ()=>fade.stopAnimation();
  },[fade,t.lessMotion]);
  function dismiss(){
    if(closing.current)return;
    closing.current=true;
    if(t.lessMotion){close();return;}
    Animated.timing(fade,{toValue:0,duration:170,useNativeDriver:true}).start(({finished})=>{
      if(finished)close();else closing.current=false;
    });
  }
  return <Animated.View accessibilityViewIsModal style={[StyleSheet.absoluteFill,{opacity:fade}]}>
    <FestivalBackground t={t} home chrome={clear}/>
    <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="返回学习首页"
      onAccessibilityEscape={dismiss} onPress={dismiss}/>
  </Animated.View>;
}

// A single SwiftUI TabView owns the bar, selection and its touch handling.
// The extra gestures are shortcuts on page content, never a second dock.
export function MainPages({route,setRoute,onSearch,panel,state,plan,now,onStart,onEndPractice,onDeck,onBook,onAdd,
  onDetail,onSpeak,onHistory,onGoal,onLearning,onData,onAbout,onPriority,onDrill,onDaily,onRecommendation,onThemeLearn}) {
  const t=useTheme();
  const {height,width}=useWindowDimensions();
  const visible=useContext(MotionVisibilityContext);
  const playing=useContext(FestivalMotionContext);
  const [viewing,view]=useState(null);
  const id=t.festival?.id;
  const showArt=useCallback(()=>view(id),[id]);
  const artOnly=!!id&&viewing===id&&route===0&&visible;
  useLayoutEffect(()=>{if(!artOnly)view(null);},[artOnly]);
  const [pageChange,setPageChange]=useState(0);
  const channels=useRef([]);
  const latest=useRef(null);
  function choose(index,fromTabBar=false,ticked=false) {
    if (index<0||index>=tabs.length||index===route) return;
    if (!ticked) feedback('select');
    Keyboard.dismiss();
    // Native taps and drag selection already animate the glass indicator.
    // A second animation transaction can make it appear to jump backwards.
    if (!fromTabBar&&!t.lessMotion) setPageChange(n=>n+1);
    setRoute(index);
  }
  latest.current={route,choose,onSearch,height,width,top:t.top,bottom:t.bottom,
    lessMotion:t.lessMotion,reader:t.reader,count:tabs.length};
  const interaction=useMemo(()=>{
    let candidate=null,drag=null;
    const touch=createTabTouch((route,locked)=>channels.current[route]?.(locked?0:null));
    const {attempt}=touch;
    function reset() {
      if(drag?.axis==='y')panel.current?.cancel();
      touch.release();
      candidate=null;
      drag=null;
    }
    function move(event,g) {
      if(!drag)return;
      if(drag.axis==='y')g=touch.sample(event.nativeEvent,g);
      if(g.numberActiveTouches!==1||drag.route!==latest.current.route){reset();return;}
      if(drag.axis==='y'){
        const dy=lookupDistance(drag,g);
        if(dy==null){reset();return;}
        panel.current?.move(dy);
        return;
      }
      const sample=trackSwipe(drag,g,event.nativeEvent.timestamp);
      if(!sample){reset();return;}
      if(sample.tick)feedback('detent');
      if(!latest.current.lessMotion){
        channels.current[drag.route]?.(sample.offset);
      }
    }
    const handlers=PanResponder.create({
      onStartShouldSetPanResponderCapture:(e,g)=>{
        touch.begin(g,e.nativeEvent);
        return false;
      },
      onMoveShouldSetPanResponderCapture:(e,g)=>{
        const point=touch.sample(e.nativeEvent,g);
        if(touch.observe(point,latest.current)==='y'){
          candidate=gestureStart(point,latest.current,attempt);
          if(candidate?.axis==='y')return true;
        }
        return false;
      },
      onMoveShouldSetPanResponder:(e,g)=>{
        const point=touch.sample(e.nativeEvent,g);
        candidate=gestureStart(point,latest.current,attempt);
        return !!candidate||cancelHomePress(point,latest.current,attempt);
      },
      onPanResponderGrant:(event,g)=>{
        drag=candidate;
        candidate=null;
        if(drag?.axis==='y')panel.current?.begin();
        move(event,g);
      },
      onPanResponderStart:(_,g)=>{if(g.numberActiveTouches>1)reset();},
      onPanResponderMove:move,
      onPanResponderRelease:(event,g)=>{
        if(!drag)return;
        const {onSearch,route,choose}=latest.current;
        if(drag.route!==route){reset();return;}
        if(drag.axis==='y'){
          const point=touch.sample(event.nativeEvent,g,true);
          const dy=lookupDistance(drag,point);
          if(dy==null){reset();return;}
          drag=null;
          if(panel.current?.release(dy,point.vy))onSearch('gesture');
          return;
        }
        const lift=event.nativeEvent.changedTouches?.[0];
        const target=releasedTab(drag,event.nativeEvent.timestamp,lift?.pageX,lift?.pageY);
        const ticked=drag.ticked;
        reset();
        if(target!==route)choose(target,false,ticked);
      },
      onPanResponderTerminationRequest:()=>!drag,
      onPanResponderReject:reset,
      onPanResponderTerminate:reset,
    });
    // A nested picker/chart can retain the responder through release.
    return {handlers,reset,finishTouch:()=>{if(!drag)touch.release();}};
  },[panel]);
  useLayoutEffect(()=>interaction.reset(),[interaction,route,width,height,t.reader,t.lessMotion,artOnly]);
  useLayoutEffect(()=>{
    const sub=AppState.addEventListener('change',state=>{if(state!=='active')interaction.reset();});
    return ()=>sub.remove();
  },[interaction]);
  const go=useCallback(index=>latest.current.choose(index),[]);
  const goHome=useCallback(()=>latest.current.choose(0),[]);
  // The page in view follows every change at once. The three behind it catch
  // up in a render of their own, which gives way to a touch.
  const live=useMemo(()=>({state,plan,now}),[state,plan,now]);
  const later=useDeferredValue(live);
  const at=index=>index===route?live:later;
  return <TabMotion.Provider value={channels}>
    <FestivalMotionContext.Provider value={playing&&!artOnly}>
    <View style={{flex:1,backgroundColor:t.paper}} {...interaction.handlers.panHandlers}
      pointerEvents={artOnly?'none':'auto'} accessibilityElementsHidden={artOnly}
      onTouchEnd={interaction.finishTouch} onTouchCancel={interaction.reset}>
    <Host style={{flex:1}} colorScheme={t.dark?'dark':'light'} seedColor={t.accent}
      ignoreSafeArea="keyboard">
      <TabView selection={tabs[route][0]} onSelectionChange={value=>choose(tabs.findIndex(([key])=>key===value),true)}
        modifiers={[barStyle,tint(t.accent),...(t.lessMotion?[]:[animation(pageMotion,pageChange)])]}>
        {tabs.map(([value,label],index)=>
          <TabView.Tab key={value} label={label} value={value} systemImage={tabSymbol(index)}>
            {index===0?<Group modifiers={[immersive]}>
              <RNHostView>
                <View style={[styles.home,{minHeight:height}]} collapsable={false}>
                  {!t.festival&&<Scene home/>}
                  <View style={styles.content}>
                    <HomePage {...at(0)} {...{onStart,onEndPractice,onSearch,onDeck,onBook,onAdd,onSpeak,onAbout,onDaily,onRecommendation,onThemeLearn}}
                      onRoute={go} onViewArt={showArt}/>
                  </View>
                </View>
              </RNHostView>
            </Group>:index===1?<Library state={at(1).state} {...{onDetail,onSearch,onDeck,onAdd,onBook,onSpeak,onPriority,onDrill}}/>:
              index===2?<StatsPage state={at(2).state} now={at(2).now} {...{onSearch,onHistory,onDaily,onAbout}} onHome={goHome}/>:
                <SettingsPage state={at(3).state} {...{onDeck,onSearch,onAdd,onData,onAbout,onGoal,onLearning}}/>}
          </TabView.Tab>)}
      </TabView>
    </Host>
    </View>
    </FestivalMotionContext.Provider>
    {artOnly&&<ArtworkViewer close={()=>view(null)}/>}
  </TabMotion.Provider>;
}
const styles=StyleSheet.create({
  home:{flex:1,width:'100%'},
  content:{flex:1,width:'100%',maxWidth:700,alignSelf:'center'},
});
