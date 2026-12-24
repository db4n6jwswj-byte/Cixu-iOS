import React,{memo,useCallback,useDeferredValue,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Animated,Keyboard,PanResponder,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Group,Host,RNHostView,TabView} from '@expo/ui/swift-ui';
import {animation,Animation,ignoreSafeArea,tabViewStyle,tint} from '@expo/ui/swift-ui/modifiers';
import {Scene,useTheme} from './ui';
import {Home} from './Pages';
import {Library,Settings,Stats} from './NativeScreens.ios';
import {tabSymbol} from './Symbols.ios';
import {feedback} from './feedback';
import {searchPull} from './searchPull';
import {usualHorizon} from './GlassField';

const tabs=[
  ['home','学习'],['library','词库'],['stats','统计'],['settings','设置'],
];
// Home does its own safe-area layout. The lookup keyboard belongs to a
// different presentation and must never change the size of the scene.
const immersive=ignoreSafeArea({regions:'all',edges:'all'});
const barStyle=tabViewStyle({type:'automatic'});
const pageMotion=Animation.smooth({duration:.26});
const HomePage=memo(Home),StatsPage=memo(Stats),SettingsPage=memo(Settings);

// A single SwiftUI TabView owns the bar, selection and its touch handling.
// A pull down opens the lookup. Nothing on a page switches to another one.
export function MainPages({route,setRoute,onSearch,panel,state,plan,now,onStart,onEndPractice,onDeck,onBook,onAdd,
  onDetail,onWord,onSpeak,onHistory,onGoal,onData,onAbout}) {
  const t=useTheme();
  const {height,width}=useWindowDimensions();
  const [pageChange,setPageChange]=useState(0);
  const atTop=useRef(true);
  // Home moves the light of its picture along with its text.
  const horizon=useRef(new Animated.Value(usualHorizon(height))).current;
  const latest=useRef(null);
  function choose(index,fromTabBar=false) {
    if (index<0||index>=tabs.length||index===route) return;
    feedback('select');
    Keyboard.dismiss();
    // Native taps and drag selection already animate the glass indicator.
    // A second animation transaction can make it appear to jump backwards.
    if (!fromTabBar&&!t.lessMotion) setPageChange(n=>n+1);
    setRoute(index);
  }
  latest.current={route,choose,onSearch,height,top:t.top,bottom:t.bottom,reader:t.reader};
  const interaction=useMemo(()=>{
    let candidate=null,drag=null;
    function reset() {
      if(drag)panel.current?.cancel();
      candidate=null;
      drag=null;
    }
    function move(_,g) {
      if(!drag)return;
      if(g.numberActiveTouches!==1||drag.route!==latest.current.route){reset();return;}
      panel.current?.move(drag.initialY+g.dy);
    }
    const handlers=PanResponder.create({
      onMoveShouldSetPanResponder:(_,g)=>{
        candidate=searchPull(g,{...latest.current,atTop:atTop.current});
        return !!candidate;
      },
      onPanResponderGrant:(event,g)=>{
        drag=candidate;
        candidate=null;
        if(drag)panel.current?.begin();
        move(event,g);
      },
      onPanResponderStart:(_,g)=>{if(g.numberActiveTouches>1)reset();},
      onPanResponderMove:move,
      onPanResponderRelease:(_,g)=>{
        if(!drag)return;
        if(drag.route!==latest.current.route){reset();return;}
        const dy=drag.initialY+g.dy;
        drag=null;
        if(panel.current?.release(dy,g.vy))latest.current.onSearch('gesture');
      },
      onPanResponderReject:reset,
      onPanResponderTerminate:reset,
    });
    return {handlers,reset};
  },[panel]);
  useLayoutEffect(()=>interaction.reset(),[interaction,route,width,height,t.reader,t.lessMotion]);
  const go=useCallback(index=>latest.current.choose(index),[]);
  const goHome=useCallback(()=>latest.current.choose(0),[]);
  const onHomeScroll=useCallback(e=>{atTop.current=e.nativeEvent.contentOffset.y<2;},[]);
  // The page in view follows every change at once. The three behind it catch
  // up in a render of their own, which gives way to a touch.
  const live=useMemo(()=>({state,plan,now}),[state,plan,now]);
  const later=useDeferredValue(live);
  const at=index=>index===route?live:later;
  return <View style={{flex:1,backgroundColor:t.paper}} {...interaction.handlers.panHandlers}>
    <Host style={{flex:1}} colorScheme={t.dark?'dark':'light'} seedColor={t.accent}
      ignoreSafeArea="keyboard">
      <TabView selection={tabs[route][0]} onSelectionChange={value=>choose(tabs.findIndex(([key])=>key===value),true)}
        modifiers={[barStyle,tint(t.accent),...(t.lessMotion?[]:[animation(pageMotion,pageChange)])]}>
        {tabs.map(([value,label],index)=>
          <TabView.Tab key={value} label={label} value={value} systemImage={tabSymbol(index)}>
            {index===0?<Group modifiers={[immersive]}>
              <RNHostView>
                <View style={[styles.home,{minHeight:height}]} collapsable={false}>
                  <Scene kind="home" horizon={horizon}/>
                  <View style={styles.content}>
                    <HomePage {...at(0)} {...{onStart,onEndPractice,onSearch,onDeck,onBook,onAdd,onSpeak,onWord,horizon}}
                      onRoute={go} onScroll={onHomeScroll}/>
                  </View>
                </View>
              </RNHostView>
            </Group>:index===1?<Library state={at(1).state} {...{onDetail,onSearch,onDeck,onAdd,onBook,onSpeak}}/>:
              index===2?<StatsPage state={at(2).state} now={at(2).now} {...{onSearch,onHistory}} onHome={goHome}/>:
                <SettingsPage state={at(3).state} {...{onDeck,onSearch,onAdd,onData,onAbout,onGoal}}/>}
          </TabView.Tab>)}
      </TabView>
    </Host>
  </View>;
}
const styles=StyleSheet.create({
  home:{flex:1,width:'100%'},
  content:{flex:1,width:'100%',maxWidth:700,alignSelf:'center'},
});
