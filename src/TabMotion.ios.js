import React,{createContext,useContext,useLayoutEffect,useState} from 'react';
import {PixelRatio} from 'react-native';
import {Group} from '@expo/ui/swift-ui';
import {animation,Animation,offset,scrollDisabled} from '@expo/ui/swift-ui/modifiers';

// The ref remains stable for the life of the tab view. A pan addresses one
// foreground directly, without rendering MainPages, a list or its rows.
export const TabMotion=createContext(null);
const direct=Animation.linear({duration:0});
const settle=Animation.smooth({duration:.16});

export function MovingContent({route,children}) {
  const channels=useContext(TabMotion);
  // Zero still holds the vertical scroll lock (including Reduce Motion).
  // Only null signifies that the finger has left the horizontal interaction.
  const [position,setPosition]=useState(null);
  const x=position??0;
  useLayoutEffect(()=>{
    if(!channels)return;
    // Discard only subpixel noise. Two points per step visibly stair-stepped
    // the first few pixels of travel and each change of direction.
    channels.current[route]=value=>setPosition(value===null?null:PixelRatio.roundToNearestPixel(value));
    return ()=>{delete channels.current[route];};
  },[channels,route]);
  // Keep the same modifier tree so the native list retains its scroll
  // position. The animation key stays constant through every drag sample,
  // including a reversal through zero. Only a release eases back to rest.
  const held=position!==null;
  return <Group modifiers={[offset({x}),animation(held?direct:settle,held),scrollDisabled(held)]}>{children}</Group>;
}
