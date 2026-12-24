import React from 'react';
import Svg,{Circle,Line,Path,G,Rect} from 'react-native-svg';
export function Print({index,color,size=58}) {
  return <Svg width={size} height={size} viewBox="0 0 60 60" accessible={false}>
    <G stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none">
      {index===0?<G transform="rotate(-12 30 30)">
        <Rect x="6" y="12" width="46" height="34" rx="2"/>
        <Path d="M7 15L29 32 51 15M6 45L22 28M52 45L36 28"/>
        <Circle cx="42" cy="14" r="9" fill={color}/></G>
      :index===1?<G><Circle cx="30" cy="30" r="22" strokeDasharray="2 4"/>
        <Path d="M7 18L19 27 31 26 41 32 49 46 32 49 31 26"/>
        {[[7,18],[19,27],[31,26],[41,32],[49,46],[32,49]].map(([x,y])=><Circle key={y} cx={x} cy={y} r="2.9" fill={color}/>)}</G>
      :index===2?<G><Path d="M29 19Q17 12 5 13V44Q18 42 29 48Q42 42 55 44V13Q42 12 29 19V48M10 21L22 23M10 28L19 29M36 37L50 35"/>
        <Path d="M39 9V26L44 22 49 26V9Z" fill={color}/></G>
      :index===3?<G transform="rotate(12 30 30)"><Rect x="7" y="11" width="45" height="36" rx="3"/>
        <Path d="M20 16V42M10 25H30M10 34H30M37 17Q31 26 38 29Q47 31 46 19M42 30V42"/></G>
      :index===4?<G><Circle cx="30" cy="30" r="24"/><Circle cx="30" cy="30" r="17"/>
        <Circle cx="30" cy="30" r="9" fill={color}/><Path d="M8 10L18 18M44 45L51 51"/></G>
      :[20,34,14,38,50,26,38,23,14].map((h,i)=><Line key={i} x1={6+i*6} y1={30-h/2} x2={6+i*6} y2={30+h/2} strokeWidth={3.4}/>)}
    </G>
  </Svg>;
}
