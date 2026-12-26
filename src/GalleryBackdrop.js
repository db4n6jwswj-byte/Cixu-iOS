import React,{memo,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Platform,StyleSheet,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {galleryRegion,galleryPixels,galleryPalette} from './galleryPixels';
import {MotionVisibilityContext} from './MotionVisibility';
import {useTheme} from './ui';

function Backdrop({tab,shelf,held}){
  const t=useTheme(),active=useContext(MotionVisibilityContext);
  const [{width,height},layout]=useState({width:0,height:0});
  const phase=useRef(new Animated.Value(0)).current;
  const region=galleryRegion(tab,shelf);
  const picture=useMemo(()=>galleryPixels(width,height,region),[width,height,region]);
  const palette=useMemo(()=>galleryPalette(t,region),[t.dark,t.panel,t.paper,t.accent,t.ink,t.muted,region]);
  const live=active&&!held&&!t.reader&&!t.lessMotion&&!t.reduceGlass;
  useEffect(()=>{
    if(!live)return;
    const loop=Animated.loop(Animated.timing(phase,{toValue:1,duration:6200,
      easing:Easing.linear,useNativeDriver:Platform.OS!=='web',isInteraction:false}));
    loop.start();
    return ()=>{loop.stop();phase.setValue(0);};
  },[live,phase]);
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill,{overflow:'hidden',backgroundColor:t.panel}]}
    onLayout={e=>{
      const {width,height}=e.nativeEvent.layout;
      layout(prev=>prev.width===width&&prev.height===height?prev:{width,height});
    }}>
    {picture&&<>
      <Svg width={picture.width} height={picture.height} viewBox={picture.box} accessible={false}>
        {Object.entries(picture.paths).map(([code,d])=><Path key={code} d={d} fill={palette[code]}/>)}
      </Svg>
      {live&&picture.lights.map((d,i)=><Animated.View key={i} style={[StyleSheet.absoluteFill,{
        opacity:phase.interpolate({inputRange:[0,.25,.5,.75,1],outputRange:i?[.16,.62,.16,0,.16]:[.6,.2,0,.2,.6]}),
        transform:[{translateY:phase.interpolate({inputRange:[0,.5,1],outputRange:[0,i?5:-5,0]})}]
      }]}>
        <Svg width={picture.width} height={picture.height} viewBox={picture.box} accessible={false}>
          <Path fill={palette[54]} d={d}/>
        </Svg>
      </Animated.View>)}
    </>}
  </View>;
}
export const GalleryBackdrop=memo(Backdrop);
