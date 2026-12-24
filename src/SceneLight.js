import React,{memo,useId} from 'react';
import {StyleSheet,View} from 'react-native';
import Svg,{Defs,G,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import {Wash} from './GlassField';

// The low light, reflected colour and fine marks of each illustration.
// On the reading pages the same layers stay anchored to the window as rows
// scroll by. No extra blur views or copies of the large scene artwork.
const lights={
  radio:{day:['#ee8143','#ffbf53','#b83b25'],night:['#ba4b38','#ff913c','#ffc98c']},
  stars:{day:['#7886dd','#eaa7cb','#574da1'],night:['#455db2','#bb6799','#ffe0ba']},
  press:{day:['#d39869','#f47944','#963827'],night:['#936246','#e85832','#ffad77']},
  cape:{day:['#56b7bd','#ffc055','#216884'],night:['#287796','#ed9d5d','#9be8fe']},
  folio:{day:['#4b9bc1','#5ad8cd','#115786'],night:['#2062a1','#24c7be','#aadfea']},
  verdantia:{day:['#64b69a','#f5c047','#236c55'],night:['#227f73','#e09b48','#a8dfb7']},
};

// Merge like-coloured strokes into a small, constant set of SVG paths.
const marks=(n,plot)=>Array.from({length:n},(_,i)=>plot(i)).join(' ');
const grooves=marks(8,i=>'M-24 '+(38+i*7)+'C100 '+(127+i*8)+' 272 '+(2+i*9)+' 420 '+(81+i*4));
const dots=marks(104,i=>{
  const col=i%13,row=Math.floor(i/13),r=1+Math.floor(row/2);
  return 'M'+(319+col*8)+' '+(12+row*8)+'h'+r+'v'+r+'h-'+r+'Z';
});
const stars=marks(46,i=>'M'+(i*53%390)+' '+(23+i*i*23%114)+'h'+(i%4?1:2));
const ripples=marks(28,i=>'M'+(i*67%392)+' '+(28+i*17%110)+'h'+(i*11%22+7));
const frond=marks(8,i=>{
  const x=6+i*10,y=12+i*4;
  return 'M'+x+' '+y+'q-1 -9 -9 -13q0 9 9 13Zm2 1q-11 -1 -16 6q10 1 16 -6Z';
});

function Detail({id,ink,lit}){
  switch(id){
    case 'radio':return <>
      <Path d={grooves} fill="none" stroke={ink} opacity={.25} strokeWidth={.85}/>
      <Path d="M-20 51C110 146 270 17 420 89" stroke={lit} opacity={.7} strokeWidth={2} fill="none"/>
    </>;
    case 'stars':return <>
      <Path d="M-10 80Q96 -4 297 63T464 67M134 144Q214 12 421 38" stroke={ink} fill="none" opacity={.24}/>
      <Path d={stars} stroke={ink} strokeWidth={1.2} opacity={.53}/>
      <Path d="M32 28l1 5 5 1-5 1-1 5-1-5-5-1 5-1ZM354 45l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill={ink} opacity={.77}/>
    </>;
    case 'press':return <>
      <Path transform="rotate(-13 352 41)" d={dots} fill={ink} opacity={.32}/>
      <Path d="M-8 58L282 8 299 8-8 65ZM0 73L390 33V45L0 92Z" fill={lit} opacity={.35}/>
      <Path d="M-20 70L260 24M14 36v19M5 46h18M361 113h20m-10-10v20" stroke={ink} fill="none" opacity={.52}/>
    </>;
    case 'cape':return <>
      <Path d="M0 48H64V46H132V52H178V46H226V48H320V42H390V140H0Z" fill={ink} opacity={.09}/>
      <Path d={ripples} stroke={ink} strokeWidth={1.3} opacity={.32}/>
      <Path d="M69 31h55M88 37h22M37 43h71M59 51h74M58 60h31M70 69h88M32 93h54M67 108h51M80 124h36"
        stroke={lit} strokeWidth={3} opacity={.8}/>
    </>;
    case 'folio':return <>
      <G fill={ink} opacity={.34}>
        <Path transform="translate(-7 10) rotate(18) scale(1.4)" d={frond}/>
        <Path transform="translate(396 11) scale(-1.35 1.35)" d={frond}/>
        <Path transform="translate(354 10) rotate(48) scale(1.3)" d={frond}/>
      </G>
      <Path d="M-4 29L77 96Q96 112 119 140M388 27L293 65Q231 90 164 140M348 26L382 118L390 140"
        fill="none" stroke={ink} opacity={.33}/>
    </>;
    case 'verdantia':return <>
      <Path d="M0 39H39V45H64V51H160V47H218V43H246V41H302V35H351V31H390V140H0Z" fill={ink} opacity={.12}/>
      <Path d="M0 54H82V57H144V60H202V55H230V51H276V47H345V46H390M0 66H116V69H195V66H313V60H390"
        fill="none" stroke={lit} strokeWidth={3} opacity={.64}/>
      <Path d="M32 47H21v-5h9v-5h7v5h-5ZM294 25h6v-4h6v5h-6v4h-6ZM348 47h8v-4h7v-5h-11v4h-4Z" fill={ink} opacity={.34}/>
    </>;
    default:return null;
  }
}

/** @param {{id:string,dark:boolean,home:boolean,bottom:number,glow:string}} props */
function Light({id,dark,home,bottom,glow}) {
  const lamp='lamp'+useId().replace(/[^a-z0-9]/gi,'');
  const tone=lights[id];
  if(!tone)return null;
  const [base,lit,ink]=dark?tone.night:tone.day;
  // Still prints have opaque edges in the colour of their paper. Keep that
  // area clear. The observatory sits directly above the bar, unlike the rest.
  const still=home&&(id==='cape'||id==='folio');
  const observatory=home&&id==='stars';
  const street=id==='verdantia';
  const rim=observatory?0:46;
  const top=street?'00':still?'2a':'58';
  const wash=observatory?[glow+top,glow+'17',glow+'00']:[glow+top,glow+'00',base+'00',base+'1c',base+'73'];
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={StyleSheet.absoluteFill}>
    <Wash colors={wash} locations={observatory?[0,.34,.53]:[0,still?.11:.34,still?.51:street?.46:.36,.74,1]}/>
    <View style={{position:'absolute',left:0,right:0,bottom:0,height:Math.max(14,bottom)+96+rim}}>
      {observatory&&<Wash colors={[base+'00',base+'87']}/>}
      <Svg width="100%" height="100%" viewBox="0 0 390 140" preserveAspectRatio="none" accessible={false}>
        <Defs>
          <RadialGradient id={lamp} cx={id==='radio'||id==='press'?'82%':'19%'} cy="79%" rx="68%" ry="79%">
            <Stop offset="0" stopColor={lit} stopOpacity={dark?.41:.56}/>
            <Stop offset=".64" stopColor={lit} stopOpacity={dark?.16:.24}/>
            <Stop offset="1" stopColor={lit} stopOpacity="0"/>
          </RadialGradient>
        </Defs>
        <Rect width={390} height={140} fill={'url(#'+lamp+')'}/>
        <G opacity={home?.87:.47}><Detail {...{id,ink,lit}}/></G>
      </Svg>
    </View>
  </View>;
}
export const SceneLight=memo(Light);
