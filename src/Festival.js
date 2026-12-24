import React,{memo,useId} from 'react';
import {StyleSheet,useWindowDimensions,View} from 'react-native';
import Svg,{Circle,Defs,Ellipse,G,LinearGradient,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import {festivals} from './festivalPolicy';
import {drawingFrame} from './particleMotion';

// All drawings are original paths. The same geometry works at icon size and
// full size, but the picker frames the illustration instead of the reading area.
const url=id=>'url(#'+id+')';
const gold='#ffdf97';
const pearl='#fff5d3';
const fill='none';

function Glow({id,color,opacity=1}) {
  return <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
    <Stop offset="0" stopColor={color} stopOpacity={opacity}/>
    <Stop offset="0.48" stopColor={color} stopOpacity={opacity*.48}/>
    <Stop offset="1" stopColor={color} stopOpacity={0}/>
  </RadialGradient>;
}

function flecks(points) {
  return points.map(([x,y,r])=>'M'+x+' '+(y-r)+'q0 '+r+' '+r+' '+r+'q-'+r+' 0 -'+r+' '+r+
    'q0 -'+r+' -'+r+' -'+r+'q'+r+' 0 '+r+' -'+r+'Z').join(' ');
}

// A pierced plum blossom. The diamond-shaped cuts follow the petal axes.
function Plum({x,y,k,ink}) {
  return <G transform={'translate('+x+' '+y+') scale('+k+')'}>
    <Path fill={ink} fillRule="evenodd" d="M0 -19 C7 -22 12 -16 9 -8 C17 -13 25 -5 21 2 Q22 11 11 10 C16 23 2 26 0 18 C-8 27 -19 20 -13 9 C-26 12 -27 -6 -13 -6 C-16 -15 -9 -22 0 -19Z M0 -16 Q6 -10 0 -5 Q-6 -10 0 -16Z M17 -1 Q10 5 5 0 Q11 -4 17 -1Z M7 16 Q0 10 3 5 Q8 8 7 16Z M-10 15 Q-11 7 -4 4 Q-4 11 -10 15Z M-18 -1 Q-11 -4 -6 0 Q-12 4 -18 -1Z"/>
    <Circle r={3} fill={gold}/>
  </G>;
}

function Lamp({x,y,k,p}) {
  return <G transform={'translate('+x+' '+y+') scale('+k+')'}>
    <Circle r={110} fill={url(p+'glow')}/>
    <Path d="M0 -300V-39 M0 39V95 M-3 58L-4 93 M3 58L5 91 M-1.5 58L-2 98 M1.5 58L2 97" stroke="#b2402e" strokeWidth={1.7}/>
    <Path d="M-18 -43H18V43H-18Z M-5 55H5V62H-5Z" fill="#923029"/>
    <Circle cy={51} r={4.5} fill={gold}/>
    <Path d="M-21 -37C-63 -33 -63 33 -21 37H21C63 34 63 -34 21 -37Z" fill={url(p+'silk')}/>
    <Path d="M-20 -36C-44 -31 -44 31 -20 36M-11 -36C-25 -31 -25 31 -11 36M0 -36V36M11 -36C25 -31 25 31 11 36M20 -36C44 -31 44 31 20 36" fill={fill} stroke="#ffecb5" strokeOpacity={.52} strokeWidth={1.15}/>
    <Path d="M-22 -38H22M-22 38H22M-5 58H5" stroke={gold} strokeWidth={3}/>
    <Path d="M-17 0L0 -16L17 0L0 16Z M-11 0L0 -10L11 0L0 10Z" fill={pearl} fillRule="evenodd"/>
  </G>;
}

function Spring({dark,p}) {
  const red=dark?'#ff7765':'#b12732';
  return <>
    <Defs>
      <Glow id={p+'glow'} color={dark?'#ff8439':'#ffcc7b'} opacity={.64}/>
      <RadialGradient id={p+'silk'} cx="50%" cy="58%" rx="54%" ry="66%">
        <Stop offset="0" stopColor="#ffdb6f"/>
        <Stop offset="0.45" stopColor="#ff743a"/>
        <Stop offset="0.84" stopColor="#dd2c25"/>
        <Stop offset="1" stopColor="#9e162b"/>
      </RadialGradient>
    </Defs>
    <Path fill={red} fillOpacity={.12} d="M-300 240H18C58 240 67 208 87 207H117C160 207 142 190 176 190H192C233 190 204 227 256 227H470L560 349H-300Z"/>
    <Path d="M-265 51Q9 68 74 101L120 114L154 98L105 120L74 110L43 109Q17 132 -22 135L36 106L-25 94Z M70 106L52 83L46 56L56 77L90 108Z M129 112L128 93L123 84L133 94L132 109Z" fill={dark?'#ae474b':'#902233'}/>
    <Plum x={16} y={112} k={1.4} ink={red}/>
    <Plum x={56} y={75} k={.58} ink={red}/>
    <Plum x={87} y={116} k={.85} ink={red}/>
    <Plum x={126} y={89} k={.62} ink={red}/>
    <Plum x={156} y={96} k={.33} ink={red}/>
    <Path d="M114 146Q129 142 127 130Q114 132 114 146M162 183Q172 170 157 167Q155 176 162 183M28 181Q40 183 44 196Q32 194 28 181M85 205Q96 197 103 205Q96 213 85 205" fill={red} fillOpacity={.65}/>
    <Path d={flecks([[135,55,6],[221,107,7],[354,66,4],[375,172,6],[187,203,5],[80,159,6],[44,221,3],[340,212,5]])} fill={dark?gold:'#c98330'}/>
    <Lamp x={240} y={99} k={.53} p={p}/>
    <Lamp x={307} y={149} k={.97} p={p}/>
    <Path d="M-320 202H-6C59 202 31 244 84 244H123 C162 244 160 214 137 214 C121 214 117 236 134 234 M385 250C363 250 357 217 388 217H635" fill={fill} stroke={red} strokeOpacity={.33} strokeWidth={3}/>
    <Path d="M-320 213H-5C48 213 25 257 86 257H157C201 257 194 282 247 282H326Q382 282 382 245Q382 229 396 229H682V367H-320Z" fill={red} fillOpacity={.22}/>
  </>;
}

function Mountains({ink}) {
  return <G fill={ink}>
    <Path d="M-330 246V96L-51 100Q-5 126 10 115T53 130L85 157L113 149L150 169Q183 204 225 176L252 164L289 140L318 147L375 107L400 115L455 85H730V246Z" fillOpacity={.21}/>
    <Path d="M-330 246V119L-30 115Q13 152 35 145Q56 143 81 170L118 180L154 201L235 201L319 157L350 161Q398 120 420 134L570 107H730V246Z" fillOpacity={.28}/>
    <Path d="M-330 246V135H-15Q51 189 91 183L137 207L286 209L329 182L345 181L410 146L730 133V246Z" fillOpacity={.47}/>
  </G>;
}

const rowers=Array.from({length:8},(_,i)=>'M'+(103+i*20)+' 201l-11 -12q-4 -4 -10 0l-13 15h16l6 -8l7 5Z').join('');
const oars=Array.from({length:8},(_,i)=>'M'+(99+i*20)+' 190l-31 32l6 -1l27 -30Z').join('');
function Dragon({dark,p}) {
  const ink=dark?'#59c3b3':'#177971';
  const boat=dark?'#93e0b5':'#075750';
  return <>
    <Defs><Glow id={p+'glow'} color="#ffbd69"/></Defs>
    <Circle cx={250} cy={130} r={92} fill={url(p+'glow')} fillOpacity={dark?.36:.62}/>
    <Circle cx={229} cy={125} r={35} fill={dark?'#f7bd77':'#ffac62'}/>
    <Mountains ink={ink}/>
    <Path d="M-330 200H740V350H-330Z" fill={dark?'#245355':'#8fd4c5'}/>
    <Path d="M209 202H295L275 205H222Z M231 207H281L241 210Z M212 218L272 215L263 218Z M217 225H286L259 227Z M216 236H298L233 238Z" fill={gold}/>
    <G transform="rotate(-2 200 203)">
      <Path d={rowers} fill={boat}/>
      {Array.from({length:8},(_,i)=><Circle key={i} cx={87+i*20} cy={184} r={4.5} fill={boat}/>)}
      <Path d="M39 175Q65 206 129 202L258 199Q278 199 281 183L273 168L286 167Q309 208 255 215H108Q61 216 39 175Z" fill={boat}/>
      <Path d="M46 181Q70 206 119 205L251 202Q284 200 285 182" stroke={gold} strokeWidth={3} fill={fill}/>
      <Path d={oars} fill={dark?'#ffab73':'#cb5230'}/>
      <Path d="M277 176Q269 179 253 173L266 169L244 154L271 161L264 150L286 159L293 169L304 169L311 163L318 169L311 182L293 179L307 186L320 183L316 189H301L284 181Z" fill={boat}/>
      <Path d="M277 171L260 165L273 165L264 158L285 162L291 169L286 173Z M289 177L309 176L314 170L309 181Z" fill={gold}/>
      <Circle cx={286} cy={168} r={3.6} fill="#cb4622"/>
      <Circle cx={287} cy={167} r={1.45} fill={pearl}/>
      <Path d="M312 175Q334 154 333 171Q331 177 327 173 M303 186Q312 202 332 191" stroke={boat} strokeWidth={1.6} fill={fill}/>
    </G>
    <Path d="M85 120q6 0 10 6q1 -7 11 -10q-7 5 -10 14Z M127 114q8 -1 11 3q4 -8 15 -8q-10 4 -14 13Z" fill={boat}/>
    <Path d="M15 214H57M35 223H145M63 231H183M276 219H337M307 211H366M176 224H204M48 240H97M260 248H347M3 250H209" stroke={pearl} strokeOpacity={.67} strokeWidth={1.2}/>
    <Path d="M-325 227H-25Q70 246 162 251Q310 259 479 226H720V350H-325Z" fill={ink} fillOpacity={.49}/>
    <Path d="M402 341Q392 195 320 132Q379 169 398 226Q376 162 399 73Q393 145 423 197L452 154L405 341Z M-17 342Q6 191 54 178Q25 211 16 275Q36 244 94 235Q55 246 23 342Z" fill={boat}/>
  </>;
}

const stars=flecks([[19,128,3],[63,90,5],[109,151,3],[101,33,2],[156,102,3],[189,35,2],[189,165,4],[234,53,3],[245,125,3],[278,93,5],[338,140,5],[383,67,5],[356,85,3],[352,36,2],[35,175,3],[326,207,2],[57,217,4],[177,188,2],[256,189,3],[216,86,2],[382,180,3],[87,125,3]]);
const petals='M0 0C-13 -11 10 -10 0 0C11 -12 10 11 0 0C10 12 -10 10 0 0C-11 12 -11 -11 0 0Z';
function Moon({dark,p}) {
  const ink=dark?'#927fb7':'#514881';
  const shore=dark?'#2a294f':'#48487e';
  return <>
    <Defs><Glow id={p+'glow'} color={gold}/></Defs>
    <Circle cx={253} cy={136} r={135} fill={url(p+'glow')} fillOpacity={dark?.6:1}/>
    <Path d={stars} fill={pearl}/>
    <Circle cx={253} cy={136} r={62} fill={gold} fillOpacity={.16}/>
    <Circle cx={253} cy={136} r={56} fill={gold} fillOpacity={.37}/>
    <Circle cx={253} cy={136} r={51} fill={pearl}/>
    <Path fill={gold} fillOpacity={.56} d="M204 146Q208 126 219 124Q228 125 222 112Q235 114 246 101Q244 120 229 124L227 142Q213 147 218 157Q226 162 237 156Q233 169 241 185Q210 175 204 146Z M280 154Q287 143 291 154Q283 168 280 154Z M277 128Q287 121 292 132L287 136Z"/>
    <Path d="M-320 192L32 184Q94 203 155 195Q206 189 226 198L304 186L365 194L415 168L731 159V275H-320Z" fill={ink} fillOpacity={.45}/>
    <Path d="M-320 212L-16 190L52 207Q143 189 220 213L312 200Q331 192 368 201L470 182L731 177V275H-320Z" fill={ink}/>
    <Rect x={-330} y={211} width={1080} height={140} fill={dark?'#49416c':'#a5a1c8'}/>
    <Path d="M201 212H310L259 215L214 214Z M215 219L310 218L287 221L252 220L224 221Z M238 223H273L266 226H246Z M214 232L273 230L302 233L219 234Z M226 240L286 238L274 241Z M239 246L278 245L252 248Z M200 253L270 251L296 254L203 255Z M233 262L282 261L258 264Z" fill={gold}/>
    <Path d="M-340 177H43C70 177 70 161 98 161H125Q147 161 146 151Q145 139 134 144M329 171H281Q260 171 263 160Q263 153 272 154H334Q348 154 344 146Q341 141 336 145M331 171H599" stroke={pearl} strokeWidth={2} fill={fill} strokeLinecap="round" strokeOpacity={.67}/>
    <Path d="M-330 189H-22L36 208L94 222L125 219L173 230L183 242L225 253L330 358H-340Z M365 251L439 210H730V360H306Z" fill={shore}/>
    <Path d="M-327 22L-17 35L41 81L97 105L167 114L93 111L71 107L91 123L102 146L71 118L37 95L-6 84L-327 44Z M391 20L377 97L363 135L387 109L435 83L460 24Z" fill={shore}/>
    <Path d="M116 109Q116 81 81 69Q79 99 116 109M64 98Q62 128 16 138Q24 104 64 98M72 94Q50 61 73 41Q92 73 72 94M136 111Q148 80 181 90Q164 110 136 111M123 109Q146 109 159 137Q132 136 123 109M377 104Q351 79 327 102Q349 116 377 104M379 94Q352 72 354 48Q379 59 379 94M375 106Q411 98 418 121Q387 125 375 106" fill={ink}/>
    <Path d="M126 115L114 130L105 136M168 115L162 124L170 135M365 122L346 123L342 135M53 122L61 146" fill={fill} stroke={shore} strokeWidth={1.5}/>
    {[[112,130],[124,135],[109,142],[159,126],[170,132],[165,116],[339,125],[350,135],[344,117],[52,140],[64,150],[71,141],[136,181],[183,147]].map(([x,y],i)=>
      <Path key={i} d={petals} transform={'translate('+x+' '+y+') rotate('+(i*28)+')'} fill={gold}/>)}
    <G transform="translate(126 206)">
      <Circle cx={-19} cy={11} r={5} fill={gold}/>
      <Path d="M-20 14Q-18 -4 -4 -6L0 -10L-10 -21Q-17 -35 -12 -35Q-5 -34 4 -15Q2 -37 8 -39Q14 -37 10 -15Q19 -14 21 -7L19 -3L12 0Q8 5 11 11Q20 13 17 16L-15 17Z" fill={pearl}/>
      <Circle cx={14} cy={-9} r={1.35} fill={shore}/>
      <Path d="M-16 16Q-1 15 -5 5Q3 8 0 14L6 16Z" fill={gold}/>
    </G>
  </>;
}

function tree(x,y,h) {
  return 'M'+x+' '+(y-h)+'l'+[
    [-.18,.47],[.10,-.04],[-.19,.27],[.12,-.03],[-.21,.33],[.72,0],[-.21,-.33],[.12,.03],[-.19,-.27],[.10,.04],[-.18,-.47],
  ].map(([a,b])=>(a*h).toFixed(1)+' '+(b*h).toFixed(1)).join(' ')+'Z';
}
const forest=Array.from({length:58},(_,i)=>tree(i*13-166,212+(i%7),27+(i*37)%54)).join(' ');
const foreground=[[-8,239,156],[29,227,94],[61,217,69],[337,224,75],[378,230,126],[409,247,179]].map(a=>tree(a[0],a[1],a[2])).join(' ');
function Christmas({dark,p}) {
  const pine=dark?'#94cfc9':'#215873';
  const cabin=dark?'#163041':'#285366';
  const snow=dark?'#657e96':'#f1faff';
  return <>
    <Defs><Glow id={p+'glow'} color={gold}/></Defs>
    <Path d={stars} fill="#ffffff"/>
    <Circle cx={211} cy={90} r={72} fill={url(p+'glow')} fillOpacity={.75}/>
    <Path d="M211 54L214 82L224 78L219 87L240 90L218 93L222 103L214 98L211 128L208 98L199 103L203 93L183 90L203 87L198 77L208 82Z" fill={pearl}/>
    <Path d="M-330 141L50 130L123 183L191 155L241 173L312 138L400 146L512 110L723 132V341H-330Z" fill={pine} fillOpacity={.22}/>
    <Path d={forest} fill={pine} fillOpacity={.54}/>
    <Path d="M-320 174L0 205Q63 194 179 212Q305 230 412 174H730V355H-320Z" fill={snow}/>
    <Path d="M187 145Q177 137 191 128C210 114 180 124 187 104C173 126 205 113 186 130Q171 141 187 145Z" fill={pearl} fillOpacity={.85}/>
    <Path d="M169 207V170L195 150L222 172H256V206Z M181 163V143H190V153Z" fill={cabin}/>
    <Path d="M219 172H257V206H219Z" fill="#994e49"/>
    <Path d="M161 174L194 144H235L265 174H219L194 153L168 176Z M179 141H192V145H179Z" fill="#f9feff"/>
    <Path d="M194 154L218 174H265V180H216Z" fill={cabin}/>
    <Path d="M183 208V185Q192 180 199 185V208Z M229 187H236V197H229Z M242 187H249V197H242Z" fill="#ffce60"/>
    <Circle cx={191} cy={193} r={31} fill={url(p+'glow')}/>
    <Circle cx={239} cy={191} r={25} fill={url(p+'glow')}/>
    <Path d="M-320 236Q113 169 321 225Q378 240 730 175V345H-320Z" fill={snow}/>
    <Path d="M199 207Q139 215 211 220Q300 226 198 248Q117 291 295 360H173Q30 273 189 240Q263 227 182 222Q116 214 189 207Z" fill={gold} fillOpacity={dark?.6:.86}/>
    <Path d={foreground} fill={cabin}/>
    <Path d="M340 213L328 227L348 221L364 235L342 227L320 233Z M350 198L377 166L393 182L377 175Z M14 198L31 174L49 204L31 183Z M-22 185L-8 145L18 185L-8 159Z" fill={snow} fillOpacity={.86}/>
    <Path d="M-330 217H-18Q44 230 123 222Q59 254 8 289H-330Z M733 202H452Q350 266 247 238L459 337H734Z" fill={snow}/>
    <Path d={flecks([[28,175,3],[10,213,4],[42,201,2],[69,184,2],[144,126,3],[152,189,2],[183,233,4],[275,168,3],[374,153,3],[358,207,5],[333,218,2],[390,187,4]])} fill={pearl}/>
  </>;
}

const scenes = {spring:Spring, dragon:Dragon, moon:Moon, christmas:Christmas};
const skies = {
  spring:['#ffc6ad','#783644'], dragon:['#b6e6d9','#19525a'],
  moon:['#9799d1','#252755'], christmas:['#80b6ce','#122950'],
};

/** @param {{id:string, dark:boolean, preview?:boolean}} props */
function Scene({id,dark,preview=false}) {
  const window=useWindowDimensions();
  const p='festival'+useId().replace(/[^a-z0-9]/gi,'');
  const festival=festivals.find(f=>f.id===id);
  if (!festival) return null;
  const {paper,accent}=dark?festival.dark:festival.light;
  const Art=scenes[id];
  const sky=skies[id][dark?1:0];
  const {h,scale}=drawingFrame(window,preview);
  const viewBox=preview?'0 28 400 257':'0 0 400 '+h;
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    style={[StyleSheet.absoluteFill,{backgroundColor:paper,overflow:'hidden'}]}>
    <Svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio={preview?'xMidYMid slice':'none'} focusable={false}>
      <Defs>
        <LinearGradient id={p+'sky'} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor={paper}/>
          <Stop offset="0.42" stopColor={sky}/>
          <Stop offset="1" stopColor={paper}/>
        </LinearGradient>
        <LinearGradient id={p+'fade'} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor={paper} stopOpacity={0.62}/>
          <Stop offset="0.26" stopColor={paper} stopOpacity={0}/>
          <Stop offset="0.64" stopColor={paper} stopOpacity={0}/>
          <Stop offset="0.82" stopColor={paper} stopOpacity={.82}/>
          <Stop offset="0.96" stopColor={paper}/>
        </LinearGradient>
        <Glow id={p+'tint'} color={accent} opacity={.19}/>
      </Defs>
      <G transform={'translate(200 0) scale('+scale+') translate(-200 0)'}>
        <Rect x={-360} width={1120} height={355} fill={url(p+'sky')}/>
        <Art dark={dark} p={p}/>
        {!preview&&<Rect x={-360} width={1120} height={372} fill={url(p+'fade')}/>}
      </G>
      {!preview&&<G transform={'translate(0 '+h+')'}>
        <Ellipse cx={20} cy={30} rx={380} ry={h*.31} fill={url(p+'tint')}/>
        <Ellipse cx={390} cy={20} rx={230} ry={h*.24} fill={url(p+'tint')}/>
      </G>}
    </Svg>
  </View>;
}

export const FestivalScene=memo(Scene);
