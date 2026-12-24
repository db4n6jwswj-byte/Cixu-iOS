import React,{memo} from 'react';
import {StyleSheet,View} from 'react-native';
import {pixelColors} from './pixelColors';

// Three rectangles over each other give a fixed step size regardless of label
// length, Dynamic Type or split layout. No canvas measurement, offscreen mask or
// touch responder. They overlap, because between bands side by side a screen with
// 2.6 pixels to a point would show a line of what lies below.

function Surface({t,tone='control',tint=undefined,compact=false,flat=false,depth=0,base=false}){
  const {face:color,edge}=pixelColors(t,tone,tint);
  const face=base?edge:color;
  const step=compact?3:4;
  const part=inset=>({position:'absolute',left:step*inset,right:step*inset,top:step*(2-inset),bottom:step*(2-inset),backgroundColor:face});
  const lip=flat||depth?null:{position:'absolute',left:step*2,right:step*2,bottom:0,height:2,backgroundColor:edge};
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill,depth>0&&(base?{top:depth}:{bottom:depth})]}>
    <View style={part(0)}/>
    <View style={part(1)}/>
    <View style={part(2)}/>
    {lip&&<View style={lip}/>}
  </View>;
}
export const PixelSurface=memo(Surface);
