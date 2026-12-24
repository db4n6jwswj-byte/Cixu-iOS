import React, {memo} from 'react';
import {StyleSheet, View, useWindowDimensions} from 'react-native';
import Svg, {Circle, G, Path} from 'react-native-svg';
import {Dressed, useTheme} from './ui';
import {Wash} from './GlassField';
import {roomColors} from './roomColors';

const star='M0 -4L1 -1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z';
const dots=Array.from({length:118},(_,i)=>'M'+(i*127%320)+' '+((i*i*11+i*7+4)%89*7+i%6)+'h'+(i%5===0?1.5:.75)).join('');
const Stars=memo(function Stars(/** @type {{dark:boolean}} */ {dark}) {
  const tone=dark?'#dbeeff':'#5472b5';
  return <Svg width="100%" height="100%" viewBox="0 0 320 660" preserveAspectRatio="none">
    <Path d={dots} stroke={tone} strokeWidth={.85} opacity={dark?.56:.35}/>
    <G fill="none" stroke={tone} strokeWidth={.6} opacity={.19}>
      {[81,86,102,132,134,148,170,201,245,282].map((r,i)=>
        <Circle key={r} r={r} cx={268} cy={-15} strokeDasharray={[r*.44,r*.19,r*.7,r*.08]} transform={'rotate('+(i*21)+' 268 -15)'}/>)}
    </G>
    <Path d="M266 108L312 79 269 108ZM32 448L72 426 34 448Z" fill={tone} opacity={.5}/>
    <Path d={star} transform="translate(266 108)" fill={tone}/>
    <Path d={star} transform="translate(32 448)" fill={tone} opacity={.44}/>
  </Svg>;
});
// Sleepers of type, a sheet of paper ruled for the press.
const Grain=memo(function Grain(/** @type {{color:string}} */ {color}) {
  const {width,height}=useWindowDimensions();
  return <Svg width={width} height={height}>
    <Path stroke={color} opacity={.16} strokeWidth={1.2} d={Array.from({length:260},(_,i)=>'M'+(i*61%Math.round(width))+' '+((i*i*13+i*7)%Math.round(height))+'h'+(i%7===0?3:1.2)).join('')}/>
  </Svg>;
});

/** What lies behind an exercise. */
export function RoomBackdrop({mode}) {
  const {dark}=useTheme(), {high,low,ink}=roomColors(mode,dark);
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:low}]}>
    <Wash colors={[high,low]}/>
    {mode==='match'?<Stars dark={dark}/>:mode==='letters'||mode==='radio'?<Grain color={ink}/>:null}
  </View>;
}
/** The colours of an exercise for everything in it. */
export function RoomLook({mode,children}) {
  const {dark}=useTheme();
  return <Dressed colors={roomColors(mode,dark)}>{children}</Dressed>;
}
