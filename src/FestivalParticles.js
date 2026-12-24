import React,{memo,useEffect,useMemo,useState} from 'react';
import {Animated,Easing,Platform,StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {particlesFor} from './particleMotion';

function Detail({kind,dark,warm}) {
  if (kind==='petal') return <Svg width="100%" height="100%" viewBox="0 0 16 16" focusable={false}>
    <Path fill={dark?'#ff9787':'#c12e42'} d="M1 14Q0 5 8 2Q11 1 11 4Q15 2 15 5Q14 13 1 14Z"/>
    <Path fill="#ffdfab" opacity={.67} d="M2 13Q8 7 12 6Q8 10 2 13Z"/>
  </Svg>;
  if (kind==='bloom') return <Svg width="100%" height="100%" viewBox="0 0 16 16" focusable={false}>
    <Path d="M8 8C0 0 16 0 8 8C16 0 16 16 8 8C16 16 0 16 8 8C0 16 0 0 8 8Z" fill="#ffda75"/>
  </Svg>;
  if (kind==='light') return <View style={styles.halo}><View style={styles.spark}/></View>;
  return <View style={[styles.dot,{backgroundColor:warm?'#ffea9f':'#fffef1'}]}/>;
}

// Interpolate only a handful of small views. Nothing inside the illustration
// has animated props, so neither the SVG tree nor the main page re-renders.
function motionStyle(clock,inputRange,{kind,width,height,frames}) {
  const field=key=>clock.interpolate({inputRange,outputRange:frames.map(f=>f[key])});
  /** @type {any[]} */
  const transform=[{translateX:field('x')},{translateY:field('y')}];
  if (kind==='petal'||kind==='bloom') {
    transform.push({rotate:clock.interpolate({inputRange,outputRange:frames.map(f=>f.tilt+'deg')})});
  }
  if (kind==='petal'||kind==='wake') transform.push({scaleX:field('stretch')});
  return {width,height,opacity:field('opacity'),transform};
}

function Particles({id,dark,top}) {
  const {width,height,fontScale}=useWindowDimensions();
  const [clock]=useState(()=>new Animated.Value(0));
  const plan=useMemo(()=>{
    const spec=particlesFor(id,{width,height,fontScale},top);
    if (!spec) return null;
    return {ms:spec.ms,tracks:spec.tracks.map(track=>({
      kind:track.kind,style:motionStyle(clock,spec.inputRange,track),
    }))};
  },[clock,id,width,height,fontScale,top]);

  useEffect(()=>{
    if (!plan) return;
    // One native clock for the entire scene. An inactive tab, sheet or app
    // unmounts this layer, stopping the loop and detaching its native nodes.
    clock.setValue(0);
    const running=Animated.loop(Animated.timing(clock,{
      toValue:1,duration:plan.ms,easing:Easing.linear,
      useNativeDriver:Platform.OS!=='web',isInteraction:false,
    }));
    running.start();
    return ()=>running.stop();
  },[clock,plan]);

  if (!plan) return null;
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={styles.layer}>
    {plan.tracks.map(({kind,style},index)=>
      <Animated.View key={index} style={[styles.sprite,style]}>
        <Detail kind={kind} dark={dark} warm={id==='moon'}/>
      </Animated.View>)}
  </View>;
}
const styles=StyleSheet.create({
  layer:{...StyleSheet.absoluteFill,overflow:'hidden'},
  sprite:{position:'absolute',left:0,top:0},
  dot:{flex:1,borderRadius:20},
  halo:{flex:1,borderRadius:10,backgroundColor:'#ffcf634d',alignItems:'center',justifyContent:'center'},
  spark:{height:'40%',width:'40%',backgroundColor:'#fffac0',borderRadius:6},
});
export const FestivalParticles=memo(Particles);
