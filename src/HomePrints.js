import React from 'react';
import {View,Platform,Text,StyleSheet} from 'react-native';
import Svg,{Circle,Ellipse,G,Path,Rect} from 'react-native-svg';

// The shapes bleed into the page. Only the ink is clipped, never a touch target.
export function Record({dark,progress}){
  const groove=dark?'#824740':'#635463',rim=dark?'#ffc599':'#46352c';
  return <Svg width="100%" height="100%" viewBox="0 0 240 172" preserveAspectRatio="xMaxYMid meet" accessible={false}>
    <G transform="translate(152 86) rotate(-12)">
      <Ellipse rx={141} ry={75} fill="#211c29" stroke={rim} strokeWidth={1.4}/>
      <Path d="M-140 0a140 74 0 0 1 45-54L0 0 134 21a140 74 0 0 1-54 40L0 0Z" fill="#fff0c8" opacity={.12}/>
      <Path d="M-39-70L-16-74 0 0-65 66-78 62 0 0Z" fill="#ffdbaf" opacity={.15}/>
      {Array.from({length:20},(_,i)=><Ellipse key={i} rx={54+i*4.3} ry={28+i*2.31} fill="none"
        stroke={i%6?groove:'#ffe5c8'} strokeWidth={i%6?.7:1} opacity={i%6?.88:.45}/>)}
      <Ellipse rx={49} ry={26} fill="#f35322"/>
      <Ellipse rx={42} ry={22} stroke="#ffb275" fill="none" strokeWidth={.7}/>
      <Path d="M-40 0H-16V-4H-38ZM36 5H14V9H33Z M-29 9H-19V11H-29Z" fill="#ffdb8d"/>
      <Ellipse rx={5} ry={3} fill="#211c29"/>
      <Ellipse rx={113} ry={59} fill="none" stroke="#ff7d46" strokeWidth={2} strokeDasharray={[Math.max(.1,progress*557),570]}/>
    </G>
    <Path d="M1 34h8v-8h3v8h8v3h-8v8H9v-8H1Z M31 5h4v4h-4Z M64 24h3v3h-3Z M36 136h4v4h-4Z" fill="#ed6327"/>
    <Path d="M59 45h5v-5h3v5h5v3h-5v5h-3v-5h-5Z M174 123h6v-6h3v6h6v3h-6v6h-3v-6h-6Z" fill="#ffebbc"/>
  </Svg>;
}

export function Airwaves({ink}){
  return <Svg width="100%" height={38} viewBox="0 0 160 38" preserveAspectRatio="none" accessible={false}>
    {Array.from({length:40},(_,i)=>{
      const h=3+Math.round((Math.sin(i*.74)+1)*(.35+.65*Math.sin(i*.17)**2)*16);
      return <Rect x={i*4} y={19-h/2} width={2} key={i} height={h} fill={ink} opacity={i<5?.3+i*.12:.88}/>;
    })}
  </Svg>;
}

export function Planet({dark}){
  const c=dark?['#ffda98','#ff9d7b','#c36b86','#915e9c','#594884','#3b3772']:
    ['#ffe7af','#ffb67b','#fa8d65','#de7e80','#996fa9','#6f629c'];
  return <Svg width="100%" height="100%" viewBox="0 0 228 108" accessible={false}>
    <G transform="translate(115 54) rotate(-17)">
      <Ellipse rx={102} ry={15} fill="none" stroke={c[3]} strokeWidth={2} opacity={.6}/>
      <Ellipse rx={86} ry={12} fill="none" stroke={c[4]} strokeWidth={6} opacity={.8}/>
      <Path fill={c[0]} d="M-10 -41h20v3h9v4h6v4h5v6h5v7h4v7h2v20h-3v8h-4v7h-5v5h-6v5h-8v4h-30v-4h-8v-5h-6v-5h-5v-7h-4v-8h-3v-20h2v-7h4v-7h5v-6h5v-4h6v-4h9z"/>
      <Path fill={c[1]} d="M-29-27h59v4h5v6h4v7h2v20h-3v8h-4v7h-5v5h-6v5h-8v4h-30v-4h-8v-5h-6v-5h-5v-7h-4v-8h-3v-20h2v-7h4v-7h6z"/>
      <Path fill={c[2]} d="M-41-8h82v18h-3v8h-4v7h-5v5h-6v5h-8v4h-30v-4h-8v-5h-6v-5h-5v-7h-4v-8h-3zM-36-18h27v3h-27zm39-6h29v3H3z"/>
      <Path fill={c[4]} d="M-34 18h68v7h-5v5h-6v5h-8v4h-30v-4h-8v-5h-6v-5h-5z M14-34h11v4h5v6h5v7h4v7h2v20h-3v8H25v-7h4v-22h-3v-9h-5v-9h-7Z"/>
      <Path fill={c[5]} d="M-18 30h41v5h-8v4h-30v-4h-3zM5 24h26v3H5z"/>
      <Path fill={c[0]} d="M-28-23h22v4h-22zm-11 13h45v3h-45zM-27-4h12v3h-12Z"/>
      <Path d="M-91 0A91 13 0 0 0 91 0" stroke={dark?'#fee6c8':'#776cc1'} strokeWidth={5} fill="none"/>
      <Path d="M-102 0A102 17 0 0 0 102 0" stroke={c[2]} strokeWidth={2} fill="none"/>
    </G>
    <Path d="M46 22h5v-5h2v5h5v2h-5v5h-2v-5h-5Z M179 83h5v-5h2v5h5v2h-5v5h-2v-5h-5Z M27 61h3v3h-3Z M164 8h3v3h-3Z" fill={dark?'#fff1ca':'#6b6ebd'}/>
  </Svg>;
}

export function InkInitial({word,dark,size}){
  const letter=word?.match(/[a-z]/i)?.[0]?.toUpperCase()||'A';
  const red=dark?'#ff7456':'#ce331d';
  /** @type {import('react-native').TextStyle} */
  const face={position:'absolute',fontWeight:'900',fontFamily:Platform.OS==='ios'?'Georgia-Bold':'Georgia, serif',
    fontSize:size*.93, lineHeight:size*1.14,transform:[{rotate:'-12deg'}]};
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{height:size,width:size*1.06,alignItems:'center',justifyContent:'center'}}>
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 170 160">
      <Path fill={red} opacity={.46} d={Array.from({length:150},(_,i)=>{
        const x=63+(i%15)*7,y=36+Math.floor(i/15)*8;
        return 'M'+x+' '+y+'h2v2h-2Z';
      }).join('')}/>
      <Path d="M6 108L168 79M17 139L165 113M23 58L167 31" fill="none" stroke={red} opacity={.38} strokeWidth={.8}/>
      <Path d="M4 43h14m-7-7v14M151 131h14m-7-7v14" fill="none" stroke={red} strokeWidth={1.6}/>
    </Svg>
    <Text accessible={false} allowFontScaling={false} style={[face,{color:dark?'#f4d19c':'#283333',opacity:.28,marginLeft:9,marginTop:7}]}>{letter}</Text>
    <Text accessible={false} allowFontScaling={false} style={[face,{color:red}]}>{letter}</Text>
  </View>;
}
