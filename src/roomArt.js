import React, {memo, useId} from 'react';
import {View} from 'react-native';
import Svg, {Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop} from 'react-native-svg';

// The pictures of the exercises, on the way in and in the rooms themselves.
const ticks=Array.from({length:24},(_,i)=>i);
const skyDots=Array.from({length:118},(_,i)=>[i*127%320,(i*i*11+i*7+4)%89]);
const route=[[31,67],[55,43],[70,50],[99,35],[118,40],[130,22],[153,14]];
const star='M0 -4L1 -1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z';

// An observatory at night. Its stars light up one after the other.
export const StarArt=memo(function StarArt(/** @type {{dark?:boolean,progress?:number,scenery?:boolean}} */ {dark=false,progress=0,scenery=false}){
  const id='orbit'+useId().replace(/[^a-z0-9]/gi,'');
  const url=k=>'url(#'+id+k+')';
  const sky=dark?['#0B1134','#303C81','#906EA2','#FFC890']:['#617CCE','#ACBCEC','#FFCEBC','#FFF1C9'];
  const lit=Math.round(Math.min(1,Math.max(0,progress))*6);
  return <View pointerEvents="none" accessible={false} style={{width:'100%',height:'100%'}}>
    <Svg width="100%" height="100%" viewBox="0 0 320 134" preserveAspectRatio={scenery?'xMidYMax slice':'xMidYMid slice'}>
      <Defs>
        <LinearGradient id={id+'s'} x1="0%" y1="0%" x2="0%" y2="87%">
          {sky.map((color,i)=><Stop key={i} offset={[0,.51,.87,1][i]} stopColor={color} stopOpacity={scenery&&i===0?0:1}/>)}
        </LinearGradient>
        <RadialGradient id={id+'a'} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
          <Stop offset="0" stopColor="#FFE4A5" stopOpacity="0.94"/>
          <Stop offset="0.35" stopColor="#FFB685" stopOpacity="0.36"/>
          <Stop offset="1" stopColor="#FF8B83" stopOpacity="0"/>
        </RadialGradient>
        <LinearGradient id={id+'d'} x1="0%" x2="100%" y1="0%" y2="15%">
          <Stop offset="0" stopColor="#FFF2C3"/><Stop offset="0.29" stopColor="#B4D3F3"/>
          <Stop offset="0.6" stopColor="#6386C7"/><Stop offset="1" stopColor="#222F60"/>
        </LinearGradient>
      </Defs>
      <Rect width={320} height={134} fill={url('s')}/>
      {scenery&&<Path d="M179 45L109 1H73L178 49Z" fill="#FFEDA8" opacity={.035+progress*.09}/>}
      <Circle cx={100} cy={102} r={72} fill={url('a')}/>
      <G fill="none" strokeWidth={.7}>
        {[9,14,16,23,27,35,38,42,51,53,63,72,79,87,103,114,128,147,171,180,193].map((r,i)=>
          <Circle key={r} cx={194} cy={11} r={r} stroke={i%4?'#E0EEFF':'#FFDFB2'}
            opacity={i%4?.24:.68} strokeDasharray={[r*(1.06+i%3*.72),r*.46,r*.47,r*.66]} transform={'rotate('+(i*53)+' 194 11)'}/>)}
      </G>
      <Path d="M195 8v6M192 11h6M6 82h31m7 0h26m-26 3h51m33 2h44m104-20h47m-29 3h11" stroke="#FFEEE6" opacity={.75} strokeWidth={.7}/>
      <Path d={skyDots.map(([x,y],i)=>'M'+x+' '+y+'h'+(i%4?.65:1.2)).join('')} stroke="#FFFFFF" opacity={.85} strokeWidth={.8}/>
      <Path d="M268 28l27 -16 -26 18Z" fill="#FFF3D1" opacity={.92}/>
      <Path d="M99 34L166 73" stroke="#FFF6DA" opacity={.55} strokeWidth={.7} strokeDasharray={[2,3]}/>
      <Path d={'M'+route.join('L')} fill="none" stroke={scenery&&!dark?'#5470AD':'#EFFBFF'} strokeWidth={.85} opacity={.72} strokeDasharray={[2,2]}/>
      {!!lit&&<Path d={'M'+route.slice(0,lit+1).join('L')} fill="none" stroke="#FFE594" strokeWidth={1.6}/>}
      {route.map(([x,y],i)=><G key={i} transform={'translate('+x+' '+y+')'}>
        <Circle r={i===lit?6:3.5} fill={i<=lit?'#FFDD82':'#FBFBFF'} opacity={.32}/>
        <Path d={star} scale={i===lit?1.35:i%2?.68:1} fill={i<=lit?'#FFF6BC':'#FFFFFF'}/>
      </G>)}
      <Circle cx={98} cy={96} r={13} fill="#FFF2CB"/>
      <Path d="M0 76L39 92 59 86 70 91 84 90 101 96 134 81 158 92 180 82 208 90 250 70 291 81 320 63V134H0Z" fill={dark?'#5D5684':'#C3ADC3'}/>
      <Path d="M0 89L17 94 21 91 35 99 48 96 65 102 81 100 116 105 135 98 159 103 215 87 247 96 252 90 287 88 320 72V134H0Z" fill={dark?'#393F72':'#788AC0'}/>
      <Path d="M0 105L14 109 20 105 55 115 85 115 115 109 161 101 181 94 243 92 271 102 294 98 320 89V134H0Z" fill={dark?'#212C55':'#435988'}/>
      <Path d="M128 114L143 110 157 112 171 106 191 105 214 110 233 108 259 113" fill="none" stroke="#FFCC87" strokeWidth={1.4}/>
      <G fill="#152245">
        <Path d="M191 99V69h46v6h15v7h8v20ZM179 101V52h1v49ZM173 59h13v1h-13ZM177 55h5v7h-5Z"/>
        <Rect x={181} y={89} width={12} height={11}/>
        <Path d="M191 73A23 23 0 0 1 237 73Z" fill={url('d')}/>
        <Path d="M194 72Q198 53 215 50M203 73Q202 58 215 50M229 73Q228 53 215 50" fill="none" stroke="#162652" strokeWidth={.8} opacity={.65}/>
        <Path d="M204 73Q205 55 217 50L222 52Q214 59 215 73Z"/>
        <G transform="rotate(30 211 63)">
          <Rect x={171} y={59} width={45} height={8}/>
          <Rect x={170} y={57} width={6} height={12}/>
          <Rect x={172} y={57} width={3} height={12} fill="#E6A165"/>
          <Rect x={177} y={59} width={15} height={5} fill="#BCDCFF"/>
          <Rect x={178} y={59} width={13} height={2} fill="#FEF5D5"/>
          <Rect x={193} y={58} width={4} height={10} fill="#546D9E"/>
        </G>
        <Rect x={189} y={72} width={50} height={4}/>
        <Rect x={191} y={77} width={41} height={13} fill="#456196"/>
        <Path d="M191 77h9v13h-9ZM193 92h7v7h-7Z" fill="#9ABADD"/>
        <Path d="M186 88h55v3h-55ZM250 82h14v12h-14Z"/>
        <Path d="M189 74h18m-24 15h19m-11 2h27m22 -14h12" stroke="#FAD39D" strokeWidth={1}/>
        <Path d="M192 81h6m6 0h4m3 0h4m3 0h4m16 1h4m3 0h4m-45 14h4m3 0h4m38 -8h6" stroke="#FFD381" strokeWidth={3}/>
      </G>
      <Path d="M0 96L42 115 64 118 97 118 144 109 163 103 179 100 206 98 222 98 228 95 264 95 275 105 285 106 293 115 320 113V134H0Z" fill={dark?'#101A33':'#253559'}/>
      <Path d="M91 126L125 116 145 114 175 108 195 104 212 103 216 101 220 98M97 127H152L141 131H124" fill="none" stroke="#FFD396" strokeWidth={.9} opacity={.74}/>
      <Path d={[0,8,16,21,28,42,48,256,268,280,291,294,302,313,319].map((x,i)=>'M'+x+' '+(88+i%3*6+(x<50?x*.4:3))+'l-4 11h2l-5 10h4l-5 8h16l-5 -8h3l-4 -10h2Z').join('')} fill="#10203E"/>
      <Path d="M0 111 52 126 80 127 122 134H0ZM217 134L247 119 267 123 281 113 320 103V134Z" fill="#10203E"/>
    </Svg>
  </View>;
});

// A printing press. Its wheel turns as the line fills.
export const PressArt=memo(function PressArt(/** @type {{dark:boolean,progress?:number}} */ {dark,progress=0}){
  const gold=dark?'#F1B158':'#EDA441';
  const iron=dark?'#10202F':'#18354A',fine=dark?'#607181':'#527286',rust=dark?'#E66849':'#C84025';
  const page='#FFF2CE',p=Math.min(1,Math.max(0,progress||0));
  return <Svg width="100%" height="100%" viewBox="0 0 320 134" accessible={false}>
    <Circle cx="190" cy="65" r="62" fill={gold} opacity={dark?.19:.48}/>
    <G stroke={rust} strokeWidth="0.7" opacity="0.64">
      {ticks.map(i=><Path key={i} d={'M190 6v'+(i%3?6:11)} transform={'rotate('+i*15+' 190 65)'}/>)}
    </G>
    <Path fill={rust} d="M20 110h280v3H20zm8 6h225v1H28z"/>
    <Path fill={iron} d="M12 106h296v4H12zm41 12h231v1H53z"/>
    <Path fill={fine} d="M84 122h139v2H84zM39 102h59v4H39zm191 0h58v4h-58z"/>
    <G transform="rotate(-7 88 44)">
      <Path fill={fine} d="M58 25h87v44H58z"/>
      <Path fill={page} d="M55 22h88v44H55z"/>
      <Path fill={rust} d="M61 29h20v19H61zm23 1h48v3H84z"/>
      <Path fill={page} d="M63 45h3l4-13h3l5 13h1v1h-6v-1h2l-1-3h-5l-1 3h2v1h-7z"/>
      <Path fill={rust} d="M69.5 40.5h4L71.4 35z"/>
      <Path fill={iron} d="M84 36h38v2H84zm0 4h47v2H84zm0 4h30v2H84zm-23 8h53v1H61zm0 4h60v1H61z"/>
    </G>
    <Path fill={iron} d="M91 103l23-47 12 1v18h48V31h16v48l15 25h-22l-13-18h-45l-12 17z"/>
    <Path fill={rust} d="M83 96h132v10H83zm9-27h91v7H92z"/>
    <Path fill={fine} d="M89 98h123v2H89zm8-19h76v5H97z"/>
    <Path fill={iron} d="M100 12h87v7h-87zm7 6h73v9h-73zm26 5h18v24h-18zm-23 23h66v12h-66zm-6 9h77v5h-77z"/>
    <Path fill={fine} d="M109 20h70v2h-70zm7 28h54v2h-54zM135 27h4v18h-4z"/>
    <Path stroke={gold} strokeWidth="2" d="M131 32l22-4m-22 10l22-4m-22 10l22-4"/>
    <Rect x="99" y="60" width="85" height="7" rx="3" fill={rust}/>
    <Path fill={page} d="M91 68h86v3H91zM83 88h39v2H83zm0 3h39v2H83zm0 3h39v2H83z"/>
    <Circle cx="207" cy="61" r="43" fill={iron}/>
    <Circle cx="207" cy="61" r="39" stroke={fine} strokeWidth="1.2" fill="none"/>
    <Circle cx="207" cy="61" r="34" fill={dark?'#394452':'#E4BD79'}/>
    <G transform={'rotate('+(p*174+8)+' 207 61)'}>
      {[0,1,2,3,4,5].map(i=><Path key={i} d="M201 61l4-34h5l3 34z" fill={iron} transform={'rotate('+60*i+' 207 61)'}/>)}
      <Circle cx="207" cy="61" r="12" fill={iron}/>
      <Circle cx="207" cy="61" r="7" fill={rust}/>
      <Circle cx="207" cy="61" r="3" fill={page}/>
      <Circle cx="207" cy="24" r="4" fill={gold}/>
    </G>
    <Path fill={rust} d="M32 88h47v14H32zm219-8h25v22h-25z"/>
    <Path fill={iron} d="M41 72h22v16H41zm213 4h19v6h-19zm-3 11h25v10h-25z"/>
    <Path fill={page} d="M45 76h14v2H45zm0 4h10v2H45zm-9 12h33v2H36zm0 4h25v2H36zm221-5h13v2h-13z"/>
  </Svg>;
});

export const RecordArt=memo(function RecordArt(/** @type {{dark:boolean}} */ {dark}){
  const key='groove'+useId().replace(/[^a-z0-9]/gi,'');
  const label=dark?'#FFB55B':'#FF7234';
  return <Svg width="100%" height="100%" viewBox="-112 -112 224 224">
    <Defs>
      <LinearGradient id={key} x1="0%" y1="100%" x2="100%" y2="0%">
        {['#151628','#393144','#161625','#0E0F1C','#464254','#171727'].map((c,i)=>
          <Stop key={i} offset={[0,.22,.39,.61,.77,1][i]} stopColor={c}/>)}
      </LinearGradient>
    </Defs>
    <Circle r={111} fill={'url(#'+key+')'}/>
    <G fill="none" stroke="#FFF6D7">
      {Array.from({length:28},(_,i)=><Circle key={i} r={43+i*2.36} strokeWidth={i%7===0?.87:.42} opacity={i%7===0?.42:.2}/>)}
      <Circle r={110} strokeWidth={1.2} opacity={.58}/>
      <Circle r={77} strokeWidth={1.2} opacity={.32} strokeDasharray={[65,45,28,80,45,97]}/>
    </G>
    <Path d="M0 0L-96 -52A109 109 0 0 1 -60 -91ZM0 0L96 52A109 109 0 0 1 60 91Z" fill="#FFDAA9" opacity={.078}/>
    <Circle r={39} fill={label}/>
    <Path d="M-38 0A38 38 0 0 1 38 0Z" fill="#FFF1BA"/>
    <Path d="M-36 4h72M-35 9h70M-34 14h68M-31 19h62" stroke="#C03522" strokeWidth={3}/>
    <G fill="#211C29">
      <Path d="M-15 -23h12v3h-8v3h6v3h-6v6h-4ZM0 -23h4l4 6 4-6h4v15h-4v-9l-4 6-4-6v9H0Z"/>
      <Circle r={4.2}/>
    </G>
  </Svg>;
});
