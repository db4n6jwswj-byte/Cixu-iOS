import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Animated, Easing, Platform, StyleSheet, useWindowDimensions} from 'react-native';
import {useTheme} from './ui';

// Pages that lie side by side on a strip and slide past.

// The second half of a double tap must not act on what the first one brought.
export const doubleTap=350;
export const widest=680;
export const useNativeDriver=Platform.OS!=='web';

// Where one place on the strip is. With Reduce Motion the pages change in place
// instead of sliding past each other.
export function usePlace(track,at) {
  const {lessMotion}=useTheme();
  const width=Math.min(widest,useWindowDimensions().width);
  return useMemo(()=>lessMotion?
    {opacity:track.interpolate({inputRange:[at-1,at,at+1],outputRange:[0,1,0],extrapolate:'clamp'})}:
    {transform:[{translateX:track.interpolate({inputRange:[at-1,at+1],outputRange:[width,-width]})}]},
    [track,at,width,lessMotion]);
}

export function Page({track,at,current,children}) {
  const moving=usePlace(track,at);
  return <Animated.View style={[StyleSheet.absoluteFill,moving]} pointerEvents={current?'auto':'none'}
    accessibilityElementsHidden={!current} importantForAccessibility={current?'auto':'no-hide-descendants'}>
    {children}
  </Animated.View>;
}

// Every page gets a place of its own, so a new one can be asked for while the
// last one is still moving. For a moment after a turn, "steady" lets no tap
// through: the pages have their buttons in the same places.
export function useStrip(first) {
  const {lessMotion}=useTheme();
  const [pages,setPages]=useState(()=>[{...first(),at:0}]);
  const here=pages[pages.length-1];
  const track=useRef(new Animated.Value(0)).current;
  useLayoutEffect(()=>{
    const slide=Animated.timing(track,{toValue:here.at,duration:lessMotion?180:340,
      easing:Easing.bezier(.3,.05,.15,1),useNativeDriver});
    slide.start(({finished})=>{if (finished) setPages(old=>old.length>1&&old[old.length-1]===here?[here]:old);});
    return ()=>slide.stop();
  },[track,here]);
  const switched=useRef(-Infinity);
  const steady=action=>(...args)=>{if (performance.now()-switched.current>=doubleTap) action(...args);};
  function turn(page,forward=true) {
    switched.current=performance.now();
    const places=pages.map(({at})=>at);
    setPages([...pages,{...page,at:forward?Math.max(...places)+1:Math.min(...places)-1}]);
  }
  return {pages,here,track,turn,steady};
}
