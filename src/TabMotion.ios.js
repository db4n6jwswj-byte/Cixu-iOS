import React,{createContext,useContext,useLayoutEffect,useRef,useState} from 'react';
import {Animated} from 'react-native';
import {Group} from '@expo/ui/swift-ui';
import {animation,Animation,offset} from '@expo/ui/swift-ui/modifiers';

// The ref remains stable for the life of the tab view. A pan addresses one
// foreground directly, without rendering MainPages, a list or its rows.
export const TabMotion=createContext(null);
const follow=Animation.smooth({duration:.09});
const settle=Animation.smooth({duration:.23});

export function MovingContent({route,children}) {
  const channels=useContext(TabMotion);
  const [x,setX]=useState(0);
  useLayoutEffect(()=>{
    if(!channels)return;
    // Let SwiftUI interpolate short steps on its own clock.
    channels.current[route]=value=>setX(Math.round(value/2)*2);
    return ()=>{delete channels.current[route];};
  },[channels,route]);
  return <Group modifiers={[offset({x}),animation(x?follow:settle,x)]}>{children}</Group>;
}

// The home page is already a React Native view. Keep its release animation
// on the native driver and stop it immediately on another drag.
export function MovingHome({style,children}) {
  const channels=useContext(TabMotion);
  const x=useRef(new Animated.Value(0)).current;
  useLayoutEffect(()=>{
    if(!channels)return;
    channels.current[0]=value=>{
      if(value!=null) x.setValue(value);
      else Animated.spring(x,{toValue:0,stiffness:460,damping:39,mass:.82,
        overshootClamping:true,useNativeDriver:true}).start();
    };
    return ()=>{delete channels.current[0];x.stopAnimation();};
  },[channels,x]);
  return <Animated.View style={[style,{transform:[{translateX:x}]}]}>{children}</Animated.View>;
}
