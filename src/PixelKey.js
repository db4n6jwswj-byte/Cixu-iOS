import React, {useEffect, useRef} from 'react';
import {Animated, Easing, Platform, Pressable} from 'react-native';
import {PixelSurface} from './PixelSurface';

const useNativeDriver=Platform.OS!=='web';
const down={toValue:1,duration:58,easing:Easing.out(Easing.quad),useNativeDriver,isInteraction:false};
const up={toValue:0,mass:.56,stiffness:530,damping:21,restDisplacementThreshold:.003,restSpeedThreshold:.08,useNativeDriver,isInteraction:false};

// A key with stepped corners. Its side stays where it is, and the cap with its
// title sinks onto it. The area that takes the touch does not move.
export function PixelKey({t,label,disabled=false,onPress,tone='control',tint=undefined,style=undefined,faceStyle=undefined,children}) {
  const depth=tone==='action'?3:2;
  const travel=useRef(new Animated.Value(0)).current;
  const held=useRef(false);
  // Even the shortest tap shows the whole way down before the key comes up.
  const arrived=useRef(true);
  function lift() {
    if (t.lessMotion) travel.setValue(0);else Animated.spring(travel,up).start();
  }
  function press() {
    held.current=true;arrived.current=false;
    if (t.lessMotion) {travel.setValue(1);arrived.current=true;return;}
    Animated.timing(travel,down).start(({finished})=>{
      if (!finished) return;
      arrived.current=true;
      if (!held.current) lift();
    });
  }
  function release() {
    held.current=false;
    if (arrived.current) lift();
  }
  useEffect(()=>()=>travel.stopAnimation(),[travel]);
  const moving=t.lessMotion?{opacity:travel.interpolate({inputRange:[0,1],outputRange:[1,.78]})}:
    {transform:[{translateY:Animated.multiply(travel,depth)}]};
  const shape={t,tone,tint,depth};
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled}
    style={style} onPressIn={press} onPressOut={release} onPress={onPress}>
    <PixelSurface {...shape} base/>
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[faceStyle,moving]}>
      <PixelSurface {...shape}/>
      {children}
    </Animated.View>
  </Pressable>;
}
