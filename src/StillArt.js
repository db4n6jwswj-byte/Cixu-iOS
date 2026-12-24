import React,{useId,memo} from 'react';
import Svg,{Circle,Defs,G,LinearGradient,Path,RadialGradient,Rect,Stop} from 'react-native-svg';

// Use a variable-height artboard. A second study button can take half the
// sky away on a small phone: move the horizon and rescale the tower in place.
const points=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join(' ');
const tile=(x,y,w,h=1)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z';
const spray=points(44,i=>tile((i*47+3)%319,(i*23+5)%64,i%7===0?1.6:.7,.7));
const ripples=[0,1,2,3].map(j=>points(23,i=>tile((i*73+j*137)%317,2+(i*13+j*7)%64,3+((i*j+2*i)%12),i%3===0?1.25:.7)));
const coastLight=points(22,i=>tile(-9+i*8%15-Math.floor(i/3),2+i*2,4+i*7%17,i%3?1:2));
const whitecaps=points(16,i=>tile(187+i*7%41,36+i*13%20,1+i%4));
function Coast({dark,sid,h}){
  const short=h<92;
  const sky=dark?['#10213F','#2D517B','#9C7896','#FFB177']:['#92C9DB','#AAD6DB','#FFD296','#FFE9B3'];
  const sea=dark?['#417A92','#274A6A','#122844']:['#4FB4B4','#287F90','#20546C'];
  const far=dark?'#4B5273':'#BF8F77',stone=dark?'#101D38':'#1B4558';
  const bright=dark?'#EAC8A8':'#FFF6D8',red=dark?'#BB524B':'#BE4334';
  const sun=dark?'#FFF4CA':'#FFFACE',glow=dark?'#FFC981':'#FFF1C9';
  const water=Math.round(h*.56),base=water-Math.max(3,Math.round(h*.041)),k=Math.min(1.25,h*.00655);
  const lightX=short?108:133;
  return <>
    <Defs>
      {[sky,sea].map((colors,i)=><LinearGradient key={i} id={sid+i} x1="0%" y1="0%" x2="0%" y2="100%">
        {colors.map((c,n)=><Stop key={n} offset={n/(colors.length-1)} stopColor={c}/>)}
      </LinearGradient>)}
      <RadialGradient id={sid+'glow'} cx=".5" cy=".5" rx=".5" ry=".5">
        <Stop offset="0" stopColor={glow} stopOpacity=".95"/>
        <Stop offset=".42" stopColor={glow} stopOpacity=".36"/>
        <Stop offset="1" stopColor={glow} stopOpacity="0"/>
      </RadialGradient>
      <LinearGradient id={sid+'light'} x1="0%" x2="100%" y1="0%" y2="0%">
        <Stop offset="0" stopColor="#FFE5A0" stopOpacity="0"/>
        <Stop offset="1" stopColor="#FFF2B5" stopOpacity=".67"/>
      </LinearGradient>
    </Defs>
    <Rect width={320} height={water+1} fill={'url(#'+sid+'0)'}/>
    {dark&&<Path transform={'scale(1 '+(water/75)+')'} d={spray} fill="#D1F5FF" opacity={.82}/>}
    <Circle cx={lightX} cy={h*.36} r={h*.26} fill={'url(#'+sid+'glow)'}/>
    <G transform={'translate('+lightX+' '+(h*.36)+') scale('+h*.0058+')'}>
      <Path d="M-8-20h16v2h5v3h3v4h3v5h2v12h-2v6h-3v3h-4v3H8v2H-8v-2h-5v-3h-3v-4h-3V6h-2V-6h2v-5h3v-4h4v-3h4Z" fill={sun}/>
      {!dark&&<Path d="M-23 7h21v2h-21zM-20 13h37v1h-37z" fill="#F7BD85"/>}
    </G>
    <G transform={'translate(0 '+water+') scale(1 '+h/160+')'}>
      <Path d="M0-37h19v-5h14v-3h22v5h17v3h21v4H0zM109-16h34v-4h18v-3h22v5h20v3h-94z M262-53h12v-4h18v-4h11v3h17v8h-58z"
        fill={dark?'#9A96A7':'#FFF3DA'} opacity={dark?.43:.88}/>
      <Path d="M0-12h18v-6h10v-3h14v5h8v4h13v3h7v4h18v4h21v3H0ZM145 1v-4h8v-4h14v-4h7v-5h9v-3h7v5h11v3h8v5h16v6Z" fill={far}/>
      <Path d="M0-24h8v6h13v4h8v6h16v4h16v5H0zM183 0v-4h12v-2h11v-6h39V0z" fill={stone} opacity={.67}/>
      <Rect width={320} height={72} fill={'url(#'+sid+'1)'}/>
      {ripples.map((d,i)=><Path key={i} d={d} fill={i===0?stone:i===1?'#C0F5F4':bright} opacity={[.29,.41,.28,.15][i]}/>)}
      <Path d={coastLight} transform={'translate('+lightX+' 0)'} fill={sun} opacity={.88}/>
      <Path d="M166 25h17v-4h16v-7h10V5h12v-8h9v-4h24v3h17v-5h13v-5h17v-5h19V73H186v-8h13v-7h19v-6h15v-8h11v-4h-31v-5h-18v-7h-29z" fill={stone}/>
      <Path d="M202 19h15v-7h3V6h8v-9h20v3h21v-4h20v-7h12v-4h19V1h-21v5h-34v7h-19v3h-31v5h-13z M246 40h11v-7h16v-4h34v-6h13v9h-32v6h-23v5h-19z" fill={dark?'#345062':'#598669'}/>
      <Path d="M168 28h18v3h-18zM188 34h25v2h-25zM218 40h23v2h-23zM201 54h13v2h-13zM167 62h23v2h-23zM22 32h22v2H22z" fill="#BEF7ED"/>
      <Path d={whitecaps} fill="#A1DEDF" opacity={.65}/>
      <Path d="M0 20h7v5h9v5h9v4h14v5h11v7h13v12h18v13H0z" fill={stone}/>
      <Path d="M0 23h8v7h9v3h7v6h8v5h-7v-2H12v-5H0zM45 49h19v7H45z" fill={dark?'#294566':'#486B61'}/>
    </G>
    {dark&&<Path d={'M236 '+(base-52*k)+'L57 '+(h*.32)+'V'+(h*.53)+'L236 '+(base-47*k)+'Z'} fill={'url(#'+sid+'light)'}/>}
    <G transform={'translate(236 '+base+') scale('+k+')'}>
      <Path d="M-10 2l5-47H6l5 47z" fill={bright}/>
      <Path d="M1-45h5l5 47H2z" fill={dark?'#7383A3':'#D2B496'}/>
      <Path d="M-6-35H7l1 9H-7zM-8-16H9l1 8H-9z" fill={red}/>
      <Path d="M-11-45h22v4h-22zM-6-55H6v10H-6zM-2-6h4v7h-4zM-1-23h3v4h-3zM-1-65h2v8h-2z" fill={stone}/>
      <Path d="M-8-55v-2h3v-2h3v-2h4v2h3v2h3v2zM-12 1h24v3h-24z" fill={red}/>
      <Path d="M-11-45v-4h22v4m-4 0v-4m-14 0v-4" fill="none" stroke={stone} strokeWidth={.85}/>
      <Rect x={-4} y={-53} width={8} height={7} fill="#FFF3AB"/>
      <Rect y={-53} width={1} height={7} fill={stone}/>
      {dark&&<Circle cy={-50} r={23} fill={'url(#'+sid+'glow)'}/>}
      <Path fill={bright} d="M14-10h18V0H14zM31-7h12V0H31z"/>
      <Path fill={red} d="M12-9l6-8h10l6 8zM29-6l4-5h8l4 5z"/>
      <Path fill={dark?'#FFE697':stone} d="M17-6h4v4h-4zM25-7h4v7h-4zM35-5h4v3h-4z"/>
      <Path d="M-12 1h-19v5h-8m81-8h26M45-5v6m5-6v6m5-6v6m5-6v6m5-6v6" stroke={bright} strokeWidth={1.2} fill="none"/>
    </G>
    <G transform={'translate(66 '+(water+3)+') scale('+k+')'}>
      <Path d="M0 14h32l-6 5H5z" fill={dark?stone:red}/>
      <Path d="M15-13V14M4 22h20m-12 3h16" stroke={bright} strokeWidth={.85}/>
      <Path d="M14-12V12H2zM17-6v18h11z" fill={dark?'#8FA7C0':sun}/>
      <Path d="M17-12h9v3h-9z" fill={red}/>
    </G>
    <Path transform={'translate(164 '+h*.24+') scale('+Math.min(1,k)+')'} d="M0 2h6v2h3v3h2V4h4V2h5v2h-4v2h-3v3H7V7H4V4H0zM25-4h4v2h3v-2h5v1h-3v2h-3v2h-2V1h-4z" fill={dark?'#FFDCAF':stone}/>
  </>;
}

// Each pinna, vein and dot is combined into one of three paths per frond.
// Drawing an etching should not add hundreds of views to the learning page.
function frondLines(){
  let blade='',veins='';
  for(let i=0;i<17;i++){
    const t=i/17,y=-8-i*7.3,x=10*t*t,w=4+26*Math.sin((1-t)*2.17);
    for(const d of [-1,1]){
      const xx=n=>(x+d*n).toFixed(1),yy=n=>(y-n+(d===1?1.9:0)).toFixed(1);
      blade+='M'+xx(0)+' '+yy(0)+' Q'+xx(w*.23)+' '+yy(9)+' '+xx(w)+' '+yy(15)+' Q'+xx(w*.72)+' '+yy(4)+' '+xx(0)+' '+yy(0)+'Z';
      veins+='M'+xx(0)+' '+yy(.5)+' Q'+xx(w*.4)+' '+yy(6)+' '+xx(w*.91)+' '+yy(14);
      for(let j=1;j<=5;j++){
        const a=j*.14;
        veins+='M'+xx(w*a)+' '+yy(a*14)+'l'+(d*w*.075)+' -3';
      }
    }
  }
  return {blade,veins};
}
const frond=frondLines();
function Fern({x,y,angle,scale,ink,opacity=1}){
  return <G transform={'translate('+x+' '+y+') rotate('+angle+') scale('+scale+')'} opacity={opacity}>
    <Path d={frond.blade} fill={ink}/>
    <Path d={frond.veins} stroke="#19477A" opacity={.73} strokeWidth={.42} fill="none"/>
    <Path d="M-1.4 8Q-2-77 10-130Q12-138 14-141Q9-116 6-94Q-1-39 1.4 8Z" fill={ink}/>
  </G>;
}
const blooms=Array.from({length:17},(_,i)=>{
  const a=(i-8)*.157,r=37+i*5%11,x=Math.sin(a)*r,y=-Math.cos(a)*r;
  return {x,y,angle:a*57};
});
const florets=points(27,i=>{
  const a=i*2.399,d=Math.sqrt(i)*1.21;
  return tile((Math.sin(a)*d).toFixed(2),(Math.cos(a)*d).toFixed(2),.92+(i%3)*.28,1.22);
});
function Umbel({x,y,angle,scale,ink}){
  return <G transform={'translate('+x+' '+y+') rotate('+angle+') scale('+scale+')'} fill={ink}>
    <Path d={blooms.map(({x,y})=>'M0 0Q'+x*.43+' '+(y*.28)+' '+x+' '+y).join('')} stroke={ink} strokeWidth={.66} fill="none"/>
    {blooms.map(({x,y,angle},i)=><Path key={i} d={florets} transform={'translate('+x+' '+y+') rotate('+angle+') scale('+(i%3?.89:1.04)+')'}/>)}
    <Path d="M-8-3Q-4 1-1 4L0 10L1 1L9 -4L0 0Z"/>
  </G>;
}
const paperGrain=points(336,i=>tile(i*101%320,(i*i*5+29*i)%193,i%4===0?1.3:.58,.6));
const rulers=points(27,i=>'M0 '+(i*4)+'h'+(i%5===0?7:3));
function Herbarium({dark,sid,h,home}){
  const ink=dark?'#A6E3E6':'#E2F8F0',fog=dark?'#67B0D1':'#90DBE0',paper=dark?'#142E49':'#ECF6F5';
  const s=Math.min(1.33,h/136),fernScale=Math.min(1.51,h/116);
  const decal=home&&!dark;
  const blue=decal?'#184D83':ink;
  return <>
    <Defs>
      <LinearGradient id={sid} x1="0%" x2="96%" y1="0%" y2="35%">
        <Stop offset="0" stopColor={dark?'#11233E':'#123869'}/>
        <Stop offset=".56" stopColor={dark?'#15426A':'#154F8B'}/>
        <Stop offset="1" stopColor={dark?'#156084':'#168BA1'}/>
      </LinearGradient>
      <RadialGradient id={sid+'h'} cx=".5" cy=".5" rx=".5" ry=".5">
        <Stop offset="0" stopColor="#589EE9" stopOpacity={.32}/>
        <Stop offset="1" stopColor="#53C4E1" stopOpacity={0}/>
      </RadialGradient>
    </Defs>
    <Rect width={320} height={h} fill={decal?paper:'url(#'+sid+')'}/>
    <Circle cx={210} cy={h*.54} r={h} fill={'url(#'+sid+'h)'}/>
    <G opacity={decal?.35:.27} fill={decal?'#2964A1':fog}>
      <Path d={paperGrain}/>
      <Path d="M3 1h116v.5H3ZM253 1h61v.5h-61z"/>
    </G>
    <Fern x={285} y={h+7} angle={-33} scale={fernScale*.96} ink={decal?'#21819D':fog} opacity={.28}/>
    <Fern x={138} y={h+6} angle={-40} scale={fernScale*.64} ink={decal?'#225C8A':fog} opacity={.21}/>
    <Fern x={311} y={h+14} angle={-13} scale={fernScale*1.13} ink={blue} opacity={.77}/>
    <Fern x={108} y={h+7} angle={18} scale={fernScale*.83} ink={blue}/>
    <G transform={'translate(190 '+(h*.96)+') scale('+s+')'} fill="none" stroke={blue}>
      <Path d="M8 19Q26 -28 2-81M15-11Q18 -32 46-49M16-21Q10-31-21-35" strokeWidth={1.15}/>
      <Path d="M13 -8Q-19 -19-28 -9Q-8 -9 13 -8M15 1Q26 -24 58 -17Q31 -11 15 1" fill={blue} stroke="none"/>
    </G>
    <Umbel x={190+2*s} y={h*.96-81*s} scale={s} angle={-10} ink={blue}/>
    <Umbel x={190+46*s} y={h*.96-49*s} scale={s*.52} angle={40} ink={blue}/>
    <Umbel x={190-21*s} y={h*.96-35*s} scale={s*.43} angle={-53} ink={blue}/>
    <G opacity={.5} stroke={blue} strokeWidth={.65}>
      <Path d={rulers} transform={'translate(307 '+(h*.15)+') scale(-1 '+(h/150)+')'}/>
      <Path d="M24 23h12M30 17v12M287 22h12m-6-6v12"/>
    </G>
    {h<112&&<Fern x={30} y={h+4} angle={33} scale={fernScale*.9} ink={blue} opacity={.72}/>}
  </>;
}

/** Home art is decorative only. The gallery gives both plates the same authoring dimensions. */
export const StillArt=memo(function StillArt(/** @type {{id:string,dark:boolean,frame?:number,home?:boolean}} */ {id,dark,frame=134,home=false}){
  const sid='still'+useId().replace(/[^a-z0-9]/gi,'');
  const h=Math.max(40,Math.min(215,Math.round(frame)));
  return <Svg width="100%" height="100%" accessible={false} viewBox={'0 0 320 '+h} preserveAspectRatio="none">
    {id==='cape'?<Coast {...{dark,sid,h}}/>:<Herbarium {...{dark,sid,h,home}}/>}
  </Svg>;
});
