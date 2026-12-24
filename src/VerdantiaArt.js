import React,{memo,useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Platform,StyleSheet,View} from 'react-native';
import {Image} from 'expo-image';
import Svg,{G,Path} from 'react-native-svg';
import {Wash} from './GlassField';
import {SceneLight} from './SceneLight';

const light=require('../assets/verdantia/day.webp');
const dusk=require('../assets/verdantia/night.webp');
export const verdantiaPlate=dark=>dark?dusk:light;
// iOS can initially lay out a SwiftUI bottom sheet in a 1pt host. Never
// cache a decode at that size, even when the same art is also a thumbnail.
const fullSize={allowDownscaling:false,useAppleWebpCodec:false,transition:0,accessible:false};
export const skyColor=dark=>dark?'#122B42':'#E1F1E9';
// The three reading surfaces look towards the falls, the track and the
// cafe respectively. Keep the centre of the page free of image contrast.
export function VerdantiaBackdrop({t,route,home}){
  const sky=skyColor(t.dark);
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:t.paper,overflow:'hidden'}]}>
    <Wash colors={[sky,t.paper]} locations={[0,.46]}/>
    {!t.reduceGlass&&<SceneLight id="verdantia" dark={t.dark} home={home} bottom={t.bottom} glow={t.glow}/>}
    {!home&&!t.reduceGlass&&<View style={{position:'absolute',top:0,left:0,right:0,height:route===3?270:322,overflow:'hidden'}}>
      <Image source={verdantiaPlate(t.dark)} {...fullSize} contentFit="cover"
        style={{position:'absolute',width:'185%',height:'160%',left:route===2?'-85%':route===1?'-21%':'0%',
          top:route===3?'-55%':'-19%',opacity:t.dark?.37:.31}}/>
      <Wash colors={[sky+'99',sky+'41',t.paper+'a6',t.paper]} locations={[0,.27,.61,1]}/>
      <Wash angle={90} colors={[sky+'9c',sky+'40',sky+'00']} locations={[0,.42,1]}/>
    </View>}
  </View>;
}
const native=Platform.OS!=='web';
const lerp=(clock,inputRange,outputRange)=>clock.interpolate({inputRange,outputRange});

// Train and railing use the same 1536 × 1024 coordinates as the city.
// Three short articulated sections, with reflected sky on the window band.
const glazing=[
  [[16,9],[28,5],[36,5],[44,10],[56,10],[68,9],[80,6]],
  [[98,7],[108,5],[116,5],[124,10],[136,10],[148,5],[156,5],[164,9]],
  [[184,6],[193,9],[204,10],[216,10],[229,5],[237,5],[245,10]],
];
const Tram=memo(function Tram(/** @type {{dark:boolean}} */ {dark}){
  const body=dark?'#557b96':'#d3e2d9',roof=dark?'#81a6bb':'#fff7d6';
  const low=dark?'#254667':'#60958c',glass=dark?'#132c48':'#365862';
  const reflections=dark?['#d2ab78','#507489','#c89968','#f0cb90','#66869a']:['#7eabb3','#4e828e','#6697a2','#a1c6cc','#507788'];
  return <Svg width="100%" height="100%" viewBox="0 0 272 34" preserveAspectRatio="none">
    <Path fill={dark?'#0d233d':'#354f52'} opacity={.8} d="M3 30H269V33H3ZM10 24H262V29H10ZM18 28h15v3H18zM75 28h24v3H75zM173 28h24v3h-24zM239 28h15v3h-15z"/>
    <Path fill={glass} d="M84 7H189V25H84Z"/>
    <Path fill={body} d="M1 24V17H3V13H6V9H10V6H16V4H89V5H91V26H5V24ZM94 6H96V4H176V6H178V26H94ZM181 26V5H183V4H256V6H262V9H266V13H269V17H271V24H267V26Z"/>
    <Path fill={low} d="M24 2H53V4H24ZM120 2H152V4H120ZM219 2H248V4H219ZM4 22H91V26H8V24H4ZM94 22H178V26H94ZM181 22H268V24H264V26H181Z"/>
    <Path fill={roof} d="M12 6H16V4H89V6ZM96 4H176V6H96ZM183 4H256V6H183ZM21 19H76V20H21ZM100 19H168V20H100ZM203 19H250V20H203Z"/>
    <Path fill={glass} d="M2 17H3V13H6V10H13V15H10V17ZM15 9H88V18H15ZM96 9H176V18H96ZM183 9H257V18H183ZM259 10H266V13H269V17H264V15H259Z"/>
    {glazing.map((row,j)=><G key={j}>
      {row.map(([x,width],i)=><Path key={x} fill={reflections[(i*3+j)%5]}
        d={'M'+x+' 10h'+width+'v7h-'+width+'z'}/>)}
    </G>)}
    <Path fill={glass} opacity={.62} d="M34 8h1v18h-1zM114 8h1v18h-1zM154 8h1v18h-1zM235 8h1v18h-1zM89 6h2v20h-2zM176 6h2v20h-2z"/>
    <Path fill={roof} opacity={.55} d="M21 10h4l-4 6h-4zM50 10h4l-4 6h-4zM142 10h4l-4 6h-4zM222 10h4l-4 6h-4zM261 11h4l2 3h-4z"/>
    <Path fill={dark?'#e4936a':'#ae6848'} d="M2 19h4v2H2Z"/>
    <Path fill="#fff2bd" d="M265 19h6v3h-6Z"/>
  </Svg>;
});
const posts=Array.from({length:46},(_,i)=>'M'+(18+i*22.55)+' 23h2v10h-2z').join('');
const Parapet=memo(function Parapet(/** @type {{dark:boolean}} */ {dark}){
  return <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 1043 34" preserveAspectRatio="none">
    <Path fill={dark?'#162e49':'#495d62'} opacity={.6} d="M0 26H1043V28H0ZM0 31H1043V32H0Z"/>
    <Path fill={dark?'#9dbddb':'#fff9e4'} opacity={.72} d={'M0 24H1043V25.6H0Z'+posts}/>
  </Svg>;
});
function useClock(duration,active){
  const phase=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    phase.setValue(0);
    if(!active)return;
    const loop=Animated.loop(Animated.timing(phase,{duration,toValue:1,useNativeDriver:native,
      isInteraction:false,easing:Easing.linear}));
    loop.start();
    return ()=>loop.stop();
  },[active,duration,phase]);
  return phase;
}
// Pause in place when the scene is covered. Resume the unfinished pass
// first, then let the native driver repeat without a JS tick per frame.
function useTrainClock(active){
  const phase=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(!active)return;
    let cancelled=false;
    const timing=duration=>Animated.timing(phase,{duration,toValue:1,useNativeDriver:native,
      isInteraction:false,easing:Easing.linear});
    const duration=22200;
    const loop=Animated.loop(timing(duration));
    const start=()=>{
      if(cancelled)return;
      phase.setValue(0);
      loop.start();
    };
    phase.stopAnimation(value=>{
      if(cancelled)return;
      if(value<=0||value>=1)return start();
      timing(duration*(1-value)).start(({finished})=>{if(finished)start();});
    });
    return ()=>{cancelled=true;loop.stop();phase.stopAnimation();};
  },[phase,active]);
  return phase;
}
function Rail({w,dark,active}){
  const scale=w/1536;
  const clock=useTrainClock(active);
  // Cut back to the other portal only once both ends have cleared the bridge.
  const path=useMemo(()=>({opacity:lerp(clock,[0,.488,.49,.59,.592,1],[1,1,0,0,1,1]),
    transform:[{translateX:lerp(clock,[0,.49,.59,1],[322*scale,1052*scale,-282*scale,322*scale])}]}),[clock,scale]);
  return <View style={{position:'absolute',overflow:'hidden',left:276*scale,top:410*scale,width:1043*scale,height:34*scale}}>
    <Animated.View testID="verdantia-tram" style={[{width:272*scale,height:34*scale},path]}><Tram dark={dark}/></Animated.View>
    <Parapet dark={dark}/>
  </View>;
}
function Falls({w,dark}){
  const phase=useClock(1640,true),unit=w/1536;
  return <>{[[467,275,29,78],[511,389,24,43],[545,522,26,128]].map(([x,y,width,height],i)=>{
    const h=unit*height;
    return <View key={i} style={{position:'absolute',left:unit*x,top:unit*y,width:unit*width,height:h,overflow:'hidden'}}>
      <Animated.View style={{height:h*2,opacity:dark?.56:.73,transform:[{translateY:lerp(phase,[0,1],[-h,0])}]}}>
        <Svg width="100%" height="100%" viewBox="0 0 12 80" preserveAspectRatio="none">
          {[0,40].map(dy=><Path key={dy} transform={'translate(0 '+dy+')'} fill={dark?'#b6ebff':'#ffffff'}
            d="M0 2h2v8H0zM3 9h2v12H3zM7 24h1v13H7zM10 13h2v5h-2zM1 31h2v4H1zM8 0h2v3H8z"/>)}
        </Svg>
      </Animated.View>
    </View>;
  })}</>;
}
// A slow breeze carries individual leaves. At night only the stars and
// isolated points of lamplight remain. All positions are in the source plate.
const leaves=[[.09,.05,6],[.24,.16,4],[.032,.35,4],[.796,.267,4],[.92,.385,5],[.705,.597,3],[.305,.575,5]];
const lights=[[.44,.064,3],[.60,.092,3],[.518,.114,2],[.69,.023,2],[.73,.275,3],[.08,.598,3],[.896,.77,3],[.25,.30,2],[.634,.676,2]];
function Air({w,dark}){
  const clock=useClock(dark?7200:9600,true);
  return <>{(dark?lights:leaves).map(([x,y,size],i)=>{
    const offset=i*5%9*.074;
    const a=offset,b=offset+(dark?.32:.40);
    const opacity=lerp(clock,[a,a+.087,b-.082,b],[0,.95,.75,0]);
    /** @type {import('react-native').Animated.WithAnimatedValue<import('react-native').ViewStyle>['transform']} */
    const transform=dark?[{scale:lerp(clock,[a,(a+b)/2,b],[.3,1.25,.3])}]:[
      {translateX:lerp(clock,[a,a+.1,a+.2,a+.3,b],[0,w*.058,w*.036,w*.07,w*.11])},
      {translateY:lerp(clock,[a,b],[0,w*(.13+.04*(i%3))])},
      {rotate:lerp(clock,[a,b],['0deg','265deg'])}];
    return <Animated.View key={i} style={{position:'absolute',left:x*w,top:y*w/1.5,opacity,transform,width:size,height:size}}>
      <Svg width={size} height={size} viewBox="0 0 6 6">
        <Path fill={dark?'#fff2c4':i%2?'#bfdb67':'#ffcf69'}
          d={dark?'M2 0h2v2h2v2H4v2H2V4H0V2h2Z':'M4 0h2v3H5v1H4v1H1v1H0V3h1V2h2V1h1Z'}/>
      </Svg>
    </Animated.View>;
  })}</>;
}
export const VerdantiaArt=memo(function VerdantiaArt(/** @type {{dark:boolean,active?:boolean}} */ {dark,active=false}) {
  const [box,setBox]=useState({w:0,h:0});
  const w=Math.max(box.w,box.h*1.5);
  return <View style={[StyleSheet.absoluteFill,{overflow:'hidden',backgroundColor:dark?'#152c42':'#cae8e3'}]}
    onLayout={e=>{
      const {width:w,height:h}=e.nativeEvent.layout;
      setBox(old=>old.w===w&&old.h===h?old:{w,h});
    }} pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {box.w>=16&&box.h>=16&&<View style={{position:'absolute',left:(box.w-w)*.5,top:(box.h-w/1.5)*.5,width:w,height:w/1.5}}>
      <Image source={verdantiaPlate(dark)} {...fullSize} contentFit="fill" style={{width:w,height:w/1.5,position:'absolute'}}/>
      <Rail {...{w,dark,active}}/>
      {active&&<><Falls {...{w,dark}}/><Air {...{w,dark}}/></>}
    </View>}
  </View>;
});
