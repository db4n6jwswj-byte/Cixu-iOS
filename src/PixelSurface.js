import React,{memo} from 'react';
import {StyleSheet,View} from 'react-native';
import {pixelColors} from './glassPalette';

// Five bands give a fixed step size regardless of label length, Dynamic Type
// or split layout. No canvas measurement, offscreen mask or touch responder.
/** @param {{t:any,tone?:'action'|'control'|'selection',tint?:string,compact?:boolean,flat?:boolean,depth?:number,base?:boolean}} props */
function Surface({t,tone='control',tint=undefined,compact=false,flat=false,depth=0,base=false}){
  const {face:color,edge}=pixelColors(t,tone,tint);
  const face=base?edge:color;
  const step=compact?3:4;
  const cut={height:step,marginHorizontal:step*2,backgroundColor:face};
  const shoulder={height:step,marginHorizontal:step,backgroundColor:face};
  const lip=flat||depth?null:{height:2,backgroundColor:edge};
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill,depth>0&&(base?{top:depth}:{bottom:depth})]}>
    <View style={cut}/>
    <View style={shoulder}/>
    <View style={{flex:1,backgroundColor:face}}/>
    <View style={shoulder}/>
    <View style={[cut,{justifyContent:'flex-end'}]}>{lip&&<View style={lip}/>}</View>
  </View>;
}
export const PixelSurface=memo(Surface);
