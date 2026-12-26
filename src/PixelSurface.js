import React,{memo} from 'react';
import {StyleSheet,View} from 'react-native';
import {pixelColors} from './glassPalette';

// Pixel chamfers use fixed-size steps. The only graded area is the
// centre, so the outer silhouette stays sharp at every aspect ratio.
/** @param {{t:any,tone?:'action'|'control'|'selection',tint?:string,compact?:boolean,flat?:boolean,depth?:number,base?:boolean}} props */
function Surface({t,tone='control',tint=undefined,compact=false,flat=false,depth=0,base=false}){
  const {face:color,edge,high,gleam,shade}=pixelColors(t,tone,tint);
  const step=compact?2:3;
  const primary=tone==='action';
  const face=base?edge:color;
  const satin=!flat&&!base;
  const top=satin?high:face,bottom=satin?shade:face;
  const rim=depth?0:flat?0:1;
  // Put specular light at the actual upper edge. Avoid parallel highlights
  // through the label and leave the moving cap independent of the key bed.
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill,depth>0&&(base?{top:depth}:{bottom:depth})]}>
    <View style={{height:step,marginHorizontal:step*3,backgroundColor:top}}>
      {satin&&<View style={{height:1,marginLeft:step,marginRight:step,backgroundColor:gleam}}/>}
    </View>
    <View style={{height:step,marginHorizontal:step,backgroundColor:top}}/>
    <View style={{flex:1,backgroundColor:face,backgroundImage:satin?
      'linear-gradient(180deg, '+top+' 0%, '+face+' 42%, '+face+' 72%, '+bottom+' 100%)':undefined}}>
      {satin&&primary&&<>
        <View style={{position:'absolute',top:0,left:0,width:1,height:'55%',backgroundColor:gleam}}/>
        <View style={{position:'absolute',bottom:0,right:0,width:1,height:'40%',backgroundColor:shade}}/>
      </>}
    </View>
    <View style={{height:step,marginHorizontal:step,backgroundColor:bottom}}/>
    <View style={{height:step,marginHorizontal:step*3,backgroundColor:bottom,justifyContent:'flex-end'}}>
      {!!rim&&<View style={{height:rim,backgroundColor:edge}}/>}
    </View>
  </View>;
}
export const PixelSurface=memo(Surface);
