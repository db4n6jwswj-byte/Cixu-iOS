import React,{memo} from 'react';
import {Animated,StyleSheet,useWindowDimensions,View} from 'react-native';
import {Image} from 'expo-image';
import {festivals} from './festivalPolicy';
import {sceneFrame} from './festivalFrame';
import {Wash} from './GlassField';

// Generated once by scripts/render-festivals.cjs. Use static module references
// for Metro and load only the requested illustration into the compositor.
const plates={
  newyear:[require('../assets/festivals/newyear-day.png'),require('../assets/festivals/newyear-night.png')],
  eve:[require('../assets/festivals/eve-day.png'),require('../assets/festivals/eve-night.png')],
  lantern:[require('../assets/festivals/lantern-day.png'),require('../assets/festivals/lantern-night.png')],
  qingming:[require('../assets/festivals/qingming-day.png'),require('../assets/festivals/qingming-night.png')],
  qixi:[require('../assets/festivals/qixi-day.png'),require('../assets/festivals/qixi-night.png')],
  double9:[require('../assets/festivals/double9-day.png'),require('../assets/festivals/double9-night.png')],
  solstice:[require('../assets/festivals/solstice-day.png'),require('../assets/festivals/solstice-night.png')],
  laba:[require('../assets/festivals/laba-day.png'),require('../assets/festivals/laba-night.png')],
  kitchen:[require('../assets/festivals/kitchen-day.png'),require('../assets/festivals/kitchen-night.png')],
  labor:[require('../assets/festivals/labor-day.png'),require('../assets/festivals/labor-night.png')],
  children:[require('../assets/festivals/children-day.png'),require('../assets/festivals/children-night.png')],
  national:[require('../assets/festivals/national-day.png'),require('../assets/festivals/national-night.png')],
  teachers:[require('../assets/festivals/teachers-day.png'),require('../assets/festivals/teachers-night.png')],
  youth:[require('../assets/festivals/youth-day.png'),require('../assets/festivals/youth-night.png')],
  arbor:[require('../assets/festivals/arbor-day.png'),require('../assets/festivals/arbor-night.png')],
  valentine:[require('../assets/festivals/valentine-day.png'),require('../assets/festivals/valentine-night.png')],
  women:[require('../assets/festivals/women-day.png'),require('../assets/festivals/women-night.png')],
  mother:[require('../assets/festivals/mother-day.png'),require('../assets/festivals/mother-night.png')],
  father:[require('../assets/festivals/father-day.png'),require('../assets/festivals/father-night.png')],
  halloween:[require('../assets/festivals/halloween-day.png'),require('../assets/festivals/halloween-night.png')],
  easter:[require('../assets/festivals/easter-day.png'),require('../assets/festivals/easter-night.png')],
  thanks:[require('../assets/festivals/thanks-day.png'),require('../assets/festivals/thanks-night.png')],
  spring:[require('../assets/festivals/spring-day.png'),require('../assets/festivals/spring-night.png')],
  dragon:[require('../assets/festivals/river-day.png'),require('../assets/festivals/river-night.png')],
  moon:[require('../assets/festivals/moon-day.png'),require('../assets/festivals/moon-night.png')],
  christmas:[require('../assets/festivals/winter-day.png'),require('../assets/festivals/winter-night.png')],
};
export const festivalPlate=(id,dark)=>plates[id]?.[dark?1:0];
const clean={
  dragon:[require('../assets/festivals/live/river-day.png'),require('../assets/festivals/live/river-night.png')],
  moon:[require('../assets/festivals/live/moon-day.png'),require('../assets/festivals/live/moon-night.png')],
  christmas:[require('../assets/festivals/live/winter-day.png'),require('../assets/festivals/live/winter-night.png')],
};

/** @param {{id:string,dark:boolean,preview?:boolean,top?:number,quiet?:boolean,solid?:boolean,full?:boolean,live?:boolean,chrome?:Animated.Value,film?:React.ReactNode}} props */
function Scene({id,dark,preview=false,top=0,quiet=false,solid=false,full=false,live=false,chrome=undefined,film=null}) {
  const window=useWindowDimensions();
  const festival=festivals.find(f=>f.id===id);
  if(!festival)return null;
  const {paper}=dark?festival.dark:festival.light;
  const {x,y,width,height}=sceneFrame(window,top);
  const source=(live&&clean[id]||plates[id])[dark?1:0];
  // The gallery thumbnail frames the original horizon. Holding it shows
  // the complete print with no toolbar, veil or cropping.
  if(full)return <Image source={source} contentFit="contain" accessible={false} transition={0}
    style={StyleSheet.absoluteFill}/>;
  if(preview)return <View pointerEvents="none" accessible={false}
    style={[StyleSheet.absoluteFill,{overflow:'hidden',backgroundColor:paper}]}>
    <Image source={source} contentFit="cover" contentPosition={{top:'11%'}}
      transition={0} accessible={false} style={StyleSheet.absoluteFill}/>
  </View>;
  const clear=paper+'00';
  // Tint only as far as needed to read the type. Leave the water, paving
  // and snow continuous behind the controls, right down to the last pixel.
  const tight=window.height<635||window.fontScale>1.22;
  const start=tight?.265:.295;
  // Preserve the original four exposures. The newer prints are shaded
  // in the artwork itself, so only a light tint is needed behind text.
  const baseHaze=({spring:dark?'7e':'93',dragon:dark?'45':'9b',
    moon:dark?'35':'8b',christmas:dark?'94':'42'})[id];
  const haze=solid?'ed':baseHaze||(dark&&id==='children'?'40':dark?'26':'32');
  const tones=quiet?['ee','88','7f','86','75','66','69','59','45']:
    ['f7','63','00','00',haze,haze,haze,solid?'eb':'32',solid?'eb':'08'];
  if(!baseHaze&&!solid&&!quiet){
    tones[7]='13';
    tones[8]='00';
  }
  const stops=[0,.053,.119,start,tight?.359:.42,.57,.712,.835,1];
  // The brightest reflection runs behind the moon festival's centred
  // heading. Attenuate only this strip, leaving the lake clear below it.
  if(chrome&&!quiet&&!solid){
    // Keep the paint and the actor paths visible above the folded home.
    // FestivalHome carries the local wash as the example is revealed.
    stops.splice(3,4,tight?.34:.425,tight?.53:.61,.69,.76);
    tones.splice(3,4,'00',haze,haze,haze);
  }else if(id==='moon'&&!quiet&&!solid){
    stops.splice(3,2,.248,.304,.369,.466);
    tones.splice(3,2,'00',dark?'a9':'ba',dark?'98':'b2',haze);
  }
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill,{backgroundColor:paper,overflow:'hidden'}]}>
    <View style={{position:'absolute',left:x,top:y,width,height}}>
      <Image source={source} contentFit="fill" accessible={false} transition={0} style={StyleSheet.absoluteFill}/>
      {film}
      <Animated.View style={[StyleSheet.absoluteFill,{opacity:chrome??1}]}>
        <Wash colors={tones.map(a=>paper+a)} locations={stops}/>
      </Animated.View>
      {x>.1&&<Wash angle={90} colors={[paper,clear,clear,paper]} locations={[0,.12,.88,1]}/>}
    </View>
  </View>;
}
export const FestivalScene=memo(Scene);
