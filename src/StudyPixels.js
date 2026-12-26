import React,{useContext,useEffect,useRef,useState} from 'react';
import {Animated,Easing,Platform,StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {progressSegments} from './studyProgress';
import {themeMotion,movingAllowed} from './themeMotion';
import {MotionVisibilityContext} from './MotionVisibility';

// Each sprite uses a 12 × 12 grid. The second path is the reflection, so
// a monochrome mark also works on the reverse of a paper postcard.
const sprites={
  spark:['M5 0h2v3h2v2h3v2H9v2H7v3H5V9H3V7H0V5h3V3h2Z'],
  check:['M0 5h2v1h1v1h1v1h1V7h1V6h1V5h1V4h1V3h1V2h2v3h-1v1h-1v1H9v1H8v1H7v1H6v1H4v-1H3V9H2V8H1V7H0z'],
  flag:['M2 1h2v10H2z M4 1h4v1h3v5H8V6H4z','M4 6h4v1H4z M8 7h3v1H8z'],
  star:['M5 0h2v2h1v2h4v2h-1v1h-1v1H9v2h1v2H8v-1H7v-1H5v1H4v1H2v-2h1V8H2V7H1V6H0V4h4V2h1z'],
  card:['M1 1h8v1h1v8H9v1H1v-1H0V2h1z M1 2v8h8V2Z M3 4h4v1H3z M3 6h3v1H3z','M11 3h1v6h-1z'],
  reverse:['M3 1h8v1h1v8h-1v1H3v-1H2V2h1z M3 2v8h8V2Z M6 4h2v1h1v2H8v1H6V7H5V5h1z','M0 3h1v6H0z'],
  cup:['M2 1h8v1h2v3h-1v1h-1v1H8v1H7v2h2v2H3v-2h2V8H4V7H2V6H1V5H0V2h2z M1 3v2h1V3z M10 3v2h1V3z','M3 2h1v3H3z M4 5h1v1H4z M7 7h1V6h1V5h1V3H9v2H8v1H7z M4 10h4v1H4z'],
};
export function PixelMark({name,color,size=18}){
  const [d,shine]=sprites[name];
  return <View pointerEvents="none" accessible={false} style={{width:size,height:size}}>
    <Svg width={size} height={size} viewBox="0 0 12 12" accessible={false}>
      <Path d={d} fill={color} fillRule="evenodd"/>
      {shine&&<Path d={shine} fill={name==='cup'?'#ffffff':color} opacity={.55}/>}
    </Svg>
  </View>;
}

// The centre of the current slot lights first. Answering fills out its
// two halves, and undoing the answer reverses the same transition.
export function StudyTrack({index,completed,total,reduced,color,label='本轮进度',theme=undefined}){
  const visible=useContext(MotionVisibilityContext),recipe=themeMotion(theme);
  const moving=!reduced&&movingAllowed(theme,visible);
  const value=useRef(new Animated.Value(completed)).current;
  const {width}=useWindowDimensions();
  const [measured,setMeasured]=useState(0);
  const trackWidth=measured||Math.max(1,width-48);
  const segments=progressSegments(total,trackWidth);
  const marker=Math.max(1,Math.min(12,Math.floor((trackWidth-6*(segments.length-1))/Math.max(1,segments.length))));
  useEffect(()=>{
    if(!moving){value.stopAnimation?.();value.setValue(completed);return;}
    const tween=Animated.timing(value,{toValue:completed,duration:recipe.progress,easing:Easing.out(Easing.cubic),
      useNativeDriver:Platform.OS!=='web'});
    tween.start();
    return ()=>tween.stop();
  },[completed,moving,value,recipe]);
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label}
    accessibilityValue={{min:0,max:total,now:completed,text:'第 '+(index+1)+' 个，共 '+total+' 个，已答 '+completed+' 个'}}
    onLayout={event=>{const next=Math.floor(event.nativeEvent.layout.width);if(next>0&&next!==measured)setMeasured(next);}} style={s.slots}>
    {segments.map((range,n)=>{
      const [from,to]=range;
      const current=index>=from&&index<to&&index>=completed;
      return <View key={n} style={s.slot}>
        <View style={[s.line,{backgroundColor:color,opacity:.18}]}/>
        <Animated.View style={[s.line,{backgroundColor:color,
          opacity:value.interpolate({inputRange:range,outputRange:[0,1],extrapolate:'clamp'}),
          transform:[{scaleX:value.interpolate({inputRange:range,outputRange:[.1,1],extrapolate:'clamp'})}]}]}/>
        {current?<PixelMark name={recipe.facet==='center'?'star':'spark'} color={color} size={marker}/>:
          <View style={{height:Math.min(6,marker),width:Math.min(6,marker),backgroundColor:color,opacity:completed>=to?1:completed>from?.65:.28}}/>}
      </View>;
    })}
  </View>;
}
const s=StyleSheet.create({
  slots:{height:12,flexDirection:'row',alignItems:'center',gap:6},
  slot:{flex:1,minWidth:0,height:12,alignItems:'center',justifyContent:'center'},
  line:{position:'absolute',height:3,left:0,right:0,top:4.5},
});
