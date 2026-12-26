import React,{memo} from 'react';
import {View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {pixelMark} from './pixelMarks';

// The silhouette and the translucent facets share one optical grid.
// Native host views, themed glass and flat labels use the same drawing.
/** @param {{name:string,size?:number,color:string,style?:any}} props */
function Sign({name,size=20,color,style=undefined}){
  const shape=pixelMark(name);
  if(!shape)return null;
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[{width:size,height:size},style]}>
    <Svg width={size} height={size} viewBox="0 0 16 16" accessible={false}>
      <Path fill={color} d={shape[0]}/>
      {!!shape[1]&&<Path fill={color} d={shape[1]} opacity={.48}/>}
    </Svg>
  </View>;
}
export const PixelGlyph=memo(Sign);

// Small stepped reflections sit inside the glass, away from the label.
// These do not change the control's hit target, shape or contrast.
/** @param {{field?:boolean,compact?:boolean}} props */
function Shine({field=false,compact=false}){
  return <View pointerEvents="none" accessible={false} style={{position:'absolute',
    top:field?4:compact?5:6,right:field?23:compact?7:22,opacity:field?.34:compact?.24:.41}}>
    <Svg width={compact?18:24} height={compact?5:6} viewBox="0 0 15 4" accessible={false}>
      <Path d="M3 0h7v1H3zM11 1h2v1h-2zM13 2h1v1h-1z" fill="#FFFFFF" opacity={.77}/>
      <Path d="M0 0h2v1H0zM4 1h6v1H4zM14 3h1v1h-1z" fill="#FFFFFF" opacity={.45}/>
    </Svg>
  </View>;
}
export const PixelShine=memo(Shine);
