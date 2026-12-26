import {controlEdge} from './controlSpacing';
import {SceneResponse,useSceneActive} from './SceneMotion';
import React,{memo as memoView,useEffect,useId,useMemo,useRef,useState} from 'react';
import {Animated,Easing,PanResponder,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {PanelScroll} from './PanelScroll';
import {CardReading} from './detailTouch';
import Svg,{Circle,Defs,G,LinearGradient,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import {LinearGradient as Fade} from 'expo-linear-gradient';
import {Glyph,Label,useTheme,feedback} from './ui';
import {starsFor,skyRound,retrySky,traceTo,initialSky,chooseStar} from './starMatch';

const skyDots=Array.from({length:118},(_,i)=>[i*127%320,(i*i*11+i*7+4)%89]);
const route=[[31,67],[55,43],[70,50],[99,35],[118,40],[130,22],[153,14]];
const star='M0 -4L1 -1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z';
const palettes=[
  {paper:'#E5EDFF',ink:'#15234C',faint:'#435882',signal:'#334E9F',hit:'#006369',miss:'#9A332C'},
  {paper:'#101934',ink:'#F0F6FF',faint:'#B3C5EB',signal:'#FFD499',hit:'#8CE8DA',miss:'#FFB1A9'}
];
export const StarArt=memoView(function StarArt(/** @type {{dark?:boolean,compact?:boolean,progress?:number,scenery?:boolean}} */ {dark=false,compact=false,progress=0,scenery=false}){
  const id='orbit'+useId().replace(/[^a-z0-9]/gi,'');
  const url=k=>'url(#'+id+k+')';
  const p=palettes[+!!dark];
  const sky=dark?['#0B1134','#303C81','#906EA2','#FFC890']:['#617CCE','#ACBCEC','#FFCEBC','#FFF1C9'];
  const lit=Math.round(Math.min(1,Math.max(0,progress))*6);
  return <View pointerEvents="none" accessible={false} style={{width:'100%',height:'100%'}}>
    <Svg width="100%" height="100%" viewBox="0 0 320 134" preserveAspectRatio={scenery?'xMidYMax slice':'xMidYMid slice'}>
      <Defs>
        <LinearGradient id={id+'s'} x1="0%" y1="0%" x2="0%" y2="87%">
          {sky.map((color,i)=><Stop key={i} offset={[0,.51,.87,1][i]} stopColor={scenery&&i===0?p.paper:color}/>)}
        </LinearGradient>
        <RadialGradient id={id+'a'} cx=".5" cy=".5" rx=".5" ry=".5">
          <Stop offset="0" stopColor="#FFE4A5" stopOpacity=".94"/>
          <Stop offset=".35" stopColor="#FFB685" stopOpacity=".36"/>
          <Stop offset="1" stopColor="#FF8B83" stopOpacity="0"/>
        </RadialGradient>
        <LinearGradient id={id+'d'} x1="0%" x2="100%" y1="0%" y2="15%">
          <Stop offset="0" stopColor="#FFF2C3"/><Stop offset=".29" stopColor="#B4D3F3"/>
          <Stop offset=".6" stopColor="#6386C7"/><Stop offset="1" stopColor="#222F60"/>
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
      {!compact&&<Path d={[0,8,16,21,28,42,48,256,268,280,291,294,302,313,319].map((x,i)=>'M'+x+' '+(88+i%3*6+(x<50?x*.4:3))+'l-4 11h2l-5 10h4l-5 8h16l-5 -8h3l-4 -10h2Z').join('')} fill="#10203E"/>}
      <Path d="M0 111 52 126 80 127 122 134H0ZM217 134L247 119 267 123 281 113 320 103V134Z" fill="#10203E"/>
    </Svg>
  </View>;
});

// Keep the telescope and horizon independent of the scroll position. The
// polar grid is centred on the matching field, even when the labels wrap.
const polar=(deg,r)=>{
  const a=deg*Math.PI/180;
  return (160+Math.sin(a)*r).toFixed(2)+' '+(160-Math.cos(a)*r).toFixed(2);
};
const ticks=Array.from({length:120},(_,i)=>'M'+polar(i*3,i%10===0?135:i%5===0?140:144)+'L'+polar(i*3,148)).join('');
const cross=Array.from({length:12},(_,i)=>'M'+polar(i*30,26)+'L'+polar(i*30,133)).join('');
const dialDots=Array.from({length:125},(_,i)=>
  'M'+((i*29+13)%320)+' '+((i*i*7+i*91+17)%320)+'h'+(i%7===0?1.7:.75)).join('');
const Dial=memoView(function Dial(/** @type {{dark:boolean,progress:number}} */ {dark,progress}){
  const id='lens'+useId().replace(/[^a-z0-9]/gi,'');
  const ink=dark?'#A2CEFF':'#4A69A1';
  const brass=dark?'#FDD594':'#67559B';
  const sweep=progress*290;
  return <View pointerEvents="none" accessible={false} style={s.scope}>
    <View style={{width:'108%',aspectRatio:1}}>
      <Svg width="100%" height="100%" viewBox="0 0 320 320">
        <Defs>
          <RadialGradient id={id} cx=".5" cy=".5" rx=".5" ry=".5">
            <Stop offset="0" stopColor={dark?'#4066B2':'#FFFFFF'} stopOpacity={dark?.47:.9}/>
            <Stop offset="1" stopColor={dark?'#4167C0':'#FFFFFF'} stopOpacity={0}/>
          </RadialGradient>
        </Defs>
        <Circle cx={160} cy={160} r={159} fill={'url(#'+id+')'}/>
        <G fill="none" stroke={ink}>
          <Path d={dialDots} opacity={dark?.52:.28} strokeWidth={.84}/>
          <Path d={cross} opacity={.12} strokeWidth={.65} strokeDasharray={[1.5,4]}/>
          {[25,55,94,131,137,152].map((r,i)=>
            <Circle key={r} cx={160} cy={160} r={r} opacity={i===3?.23:.13} strokeWidth={.7}/>)}
          <Path d={ticks} opacity={.43} strokeWidth={.7}/>
          <Path d="M156 160h8M160 156v8" opacity={.58} strokeWidth={.7}/>
        </G>
        <Path d={'M'+polar(-145,152)+'A152 152 0 1 1 '+polar(145,152)} fill="none" stroke={brass} opacity={.16}/>
        {sweep>0&&<Path d={'M'+polar(-145,152)+'A152 152 0 '+(sweep>180?1:0)+' 1 '+polar(-145+sweep,152)}
          fill="none" stroke={brass} strokeWidth={1.4} opacity={.86}/>}
        <G transform={'rotate('+(-145+sweep)+' 160 160)'}>
          <Circle cx={160} cy={8} r={7} fill={brass} opacity={.18}/>
          <Path d={star} transform="translate(160 8)" fill={brass}/>
        </G>
      </Svg>
    </View>
  </View>;
});

const NightSky=memoView(function NightSky(/** @type {{dark:boolean}} */ {dark}){
  const tone=dark?'#DBEEFF':'#5472B5';
  return <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" viewBox="0 0 320 660" preserveAspectRatio="none">
      <Path d={skyDots.map(([x,y],i)=>'M'+x+' '+(y*7+i%6)+'h'+(i%5===0?1.5:.75)).join('')} stroke={tone} strokeWidth={.85} opacity={dark?.56:.35}/>
      <G fill="none" stroke={tone} strokeWidth={.6} opacity={.19}>
        {[81,86,102,132,134,148,170,201,245,282].map((r,i)=>
          <Circle key={r} r={r} cx={268} cy={-15} strokeDasharray={[r*.44,r*.19,r*.7,r*.08]} transform={'rotate('+(i*21)+' 268 -15)'}/>)}
      </G>
      <Path d="M266 108L312 79 269 108ZM32 448L72 426 34 448Z" fill={tone} opacity={.5}/>
      <Path d={star} transform="translate(266 108)" fill={tone}/>
      <Path d={star} transform="translate(32 448)" fill={tone} opacity={.44}/>
    </Svg>
  </View>;
});
function Point({point,text,lit,pick,miss,p,locate,swipe,tap,motion}){
  const panel=React.useContext(CardReading);
  const ref=useRef(null);
  ref.current={locate,swipe,point,lit};
  const pulse=useRef(new Animated.Value(1)).current;
  useEffect(()=>{
    if(!motion||!lit)return;
    pulse.setValue(.58);
    const a=Animated.sequence([Animated.timing(pulse,{toValue:1.36,duration:146,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'}),
      Animated.timing(pulse,{toValue:1,duration:270,useNativeDriver:Platform.OS!=='web'})]);
    a.start();
    return ()=>{a.stop();pulse.setValue(1);};
  },[motion,lit,pulse]);
  const handlers=useMemo(()=>{
    let origin=null,base=0;
    function move(e,g,end){
      if(!origin)return;
      const {point,swipe}=ref.current;
      if(g.numberActiveTouches>1){origin=null;swipe(null);return;}
      const x=e.nativeEvent.changedTouches?.[0]?.pageX??e.nativeEvent.pageX;
      const y=e.nativeEvent.changedTouches?.[0]?.pageY??e.nativeEvent.pageY;
      const dx=Number.isFinite(x)?x-origin.x:g.dx+base;
      swipe({point,x:origin.localX+dx,y:origin.localY+(Number.isFinite(y)?y-origin.y:g.dy)},end);
      if(end)origin=null;
    }
    function cancel(){origin=null;ref.current.swipe(null);}
    return PanResponder.create({
      onStartShouldSetPanResponderCapture:e=>{
        const v=e.nativeEvent;
        origin=ref.current.locate(v);
        if(panel)panel.pairing=!!origin&&!ref.current.lit;
        return false;
      },
      onMoveShouldSetPanResponderCapture:(_,g)=>{
        if(!origin||ref.current.lit||g.numberActiveTouches!==1)return false;
        base=g.dx;
        return Math.abs(g.dx)>6&&Math.abs(g.dx)>.7*Math.abs(g.dy);
      },
      onPanResponderGrant:(e,g)=>move(e,g,false),
      onPanResponderMove:(e,g)=>move(e,g,false),
      onPanResponderRelease:(e,g)=>move(e,g,true),
      onPanResponderTerminationRequest:()=>false,
      onPanResponderTerminate:cancel,onPanResponderReject:cancel
    }).panHandlers;
  },[panel]);
  const color=miss?p.miss:lit?p.hit:pick?p.signal:p.ink;
  return <View {...handlers} style={s.node}>
    <Pressable accessibilityRole="button" accessibilityLabel={text+(lit?'，已配对，查看词条':'')}
      accessibilityState={{selected:pick}} onPress={tap}
      style={({pressed})=>[s.point,point.side===1&&{flexDirection:'row-reverse'},pressed&&{opacity:.62}]}>
      <View pointerEvents="none" style={{flex:1}}>
        <Label style={{color,textAlign:point.side?'left':'right',fontWeight:pick?'700':'500',fontSize:point.side?16:17,lineHeight:23}}>{text}</Label>
      </View>
      <Animated.View pointerEvents="none" style={[s.dot,{backgroundColor:color+(pick||lit?'29':'0D'),transform:[{scale:pulse}]}]}>
        <Svg width={24} height={24} viewBox="-12 -12 24 24">
          <Circle r={lit||pick?10:8} fill="none" stroke={color} opacity={pick?.95:.38} strokeWidth={.8}/>
          {lit?<Path d={star} transform="scale(2)" fill={color}/>:<Circle r={pick?4.4:3} stroke={color} fill={pick||miss?color:p.paper}/>}
        </Svg>
      </Animated.View>
    </Pressable>
  </View>;
}

function Field({map,game,p,motion,update,onDetail,onTrace}){
  const [rows,setRows]=useState([]);
  const [width,setWidth]=useState(0);
  const [trace,setTrace]=useState(null);
  useEffect(()=>()=>onTrace(false),[onTrace]);
  const edge=side=>side===0?width*.4-12:width*.6+12;
  const mid=i=>rows[i].y+rows[i].height/2;
  function tap(point){
    if(game.lit.includes(point.n)){onDetail(map.left.find(e=>e.n===point.n).card);return;}
    update(chooseStar(game,point));
  }
  const ends=side=>side?map.right:map.left;
  function swipe(next,end=false){
    // A line may end on a different row. Keep both coordinates inside
    // the constellation, but hold the enclosing page still while drawing.
    onTrace(!!next&&!end);
    setTrace(end?null:next);
    if(!end||!next)return;
    const {x,y,point}=next;
    const target=1-point.side,row=traceTo(rows,y);
    if(row<0||(target?x<width*.55:x>width*.45)||x< -18||x>width+18)return;
    const other=ends(target)[row];
    if(!other||game.lit.includes(other.n))return;
    update(chooseStar({...game,pick:point,wrong:null},{n:other.n,side:target}));
  }
  const ready=!!width&&map.left.every((_,i)=>rows[i]);
  const start=trace?.point;
  const from=start?ends(start.side).findIndex(item=>item.n===start.n):-1;
  const {height}=useWindowDimensions();
  const spacing=Math.max(62,Math.min(108,Math.round((height-436)/Math.max(3,map.left.length))));
  return <View onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
    {ready&&<View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        {map.left.map(({n},i)=>{
          const y=mid(i),j=map.right.findIndex(v=>v.n===n),z=mid(j);
          const d='M'+edge(0)+' '+y+'C'+width*.5+' '+y+' '+width*.5+' '+z+' '+edge(1)+' '+z;
          return game.lit.includes(n)?<G key={n} fill="none" stroke={p.hit} strokeLinecap="round">
            <Path d={d} strokeWidth={7} opacity={.12}/><Path d={d} strokeWidth={1.7} opacity={.94}/>
          </G>:null;
        })}
        {from>=0&&<Path d={'M'+edge(start.side)+' '+mid(from)+'L'+trace.x+' '+trace.y} stroke={p.signal} strokeWidth={2} strokeDasharray={[4,3]}/>}
      </Svg>
    </View>}
    {map.left.map((_,i)=><View key={i} style={[s.pair,{minHeight:spacing}]} onLayout={e=>{
      const {y,height}=e.nativeEvent.layout;
      setRows(old=>{if(old[i]?.y===y&&old[i]?.height===height)return old;const copy=old.slice();copy[i]={y,height};return copy;});
    }}>
      {[0,1].map(side=>{
        const entry=ends(side)[i],n=entry.n;
        const point={side,n},pick=game.pick?.side===side&&game.pick.n===n;
        const miss=game.wrong?.side===side&&game.wrong.n===n;
        return <Point key={side} {...{point,p,pick,miss,swipe,motion}} lit={game.lit.includes(n)}
          text={side?entry.gloss:entry.word} tap={()=>tap(point)} locate={v=>!ready?null:{
            x:v.pageX,y:v.pageY,localX:side*width*.6+(v.locationX??width*.2),localY:rows[i].y+(v.locationY??rows[i].height/2)}}/>;
      })}
    </View>)}
  </View>;
}

export function StarRoom({cards,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher=null,active=true}){
  const stars=useMemo(()=>starsFor(cards),[cards]);
  const tag=JSON.stringify(stars.map(r=>[r.card.id,r.word,r.gloss]));
  return <Session key={tag} {...{stars,tag,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher,active}}/>;
}
function Session({stars,tag,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher,active}){
  const [viewHeight,measure]=useState(0);
  const [bodyHeight,content]=useState(0);
  const [tracing,onTrace]=useState(false);
  const overflow=viewHeight>0&&bodyHeight>viewHeight+1&&!tracing;
  const t=useTheme(),p=palettes[+!!t.dark];
  const motion=useSceneActive(t,active);
  const {width,height}=useWindowDimensions();
  const scroll=useRef(null);
  const [game,put]=useState(()=>memo?.sky?.tag===tag?memo.sky.game:{...initialSky(),seed:0});
  const {entries,maps}=useMemo(()=>skyRound(stars,game),[stars,game.seed,game.retry]);
  const map=maps[game.page],solved=map?.left.every(x=>game.lit.includes(x.n));
  const last=game.page===maps.length-1;
  const award=game.lit.length/entries.length||0;
  function save(next){
    if(memo)memo.sky={tag,game:next};
    put(next);
  }
  function update(next){
    if(!active)return;
    feedback(next.wrong?'miss':game.lit.length<next.lit.length?next.lit.length===entries.length?'complete':'know':'select');
    save(next);
  }
  function advance(retry=false){
    feedback('next');
    save(retry?retrySky(game):game.done?{...initialSky(),seed:game.seed+1}:{...game,done:last,page:game.page+(last?0:1),pick:null,wrong:null});
    scroll.current?.scrollTo({y:0,animated:!t.lessMotion});
  }
  const small=height<730;
  const horizon=height<470?0:Math.min(width*134/320,height*(small?.18:.21),222);
  const hint=game.done?'点词条查看完整释义':solved?'本组已点亮，点亮的星可查看词条':game.wrong?'还差一点，换一颗星试试':game.pick?'再选另一侧对应的星':entries.length===1?'点亮两端，记住这一对':game.retry?'只重练上轮连错的单词和混淆项':'轻点两端或拖线，连接单词和释义';
  return <View style={{flex:1,backgroundColor:p.paper,overflow:'hidden'}}>
    <NightSky dark={t.dark}/>
    <View style={s.bar}>
      <Pressable accessibilityRole="button" accessibilityLabel="返回" onPress={onClose} style={s.hit}>
        <Glyph name="chevron.left" color={p.ink} size={19}/>
      </Pressable>
      <Label accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.26}
        style={{fontSize:width<355?15:17,color:p.ink,fontWeight:'700',letterSpacing:.55,flexShrink:0}}>星轨观测站</Label>
      <View style={{flex:1,minWidth:10}}/>
      <Pressable accessibilityRole="button" accessibilityLabel={'更换词组，'+sourceLabel} onPress={onSource}
        style={[s.inline,{flexShrink:1,paddingRight:5,marginRight:9,minWidth:48}]}>
        <Label numberOfLines={1} maxFontSizeMultiplier={1.25} style={{flexShrink:1,fontSize:14,color:p.signal,fontWeight:'600'}}>
          {width<365?sourceLabel.split(' · ')[0]:sourceLabel}
        </Label>
        <Glyph name="chevron.down" size={13} color={p.signal}/>
      </Pressable>
      {switcher}
    </View>
    <PanelScroll ref={scroll} alwaysBounceVertical={false} directionalLockEnabled
      onLayout={e=>measure(e.nativeEvent.layout.height)} onContentSizeChange={(_,h)=>content(h)}
      scrollEnabled={overflow} disableScrollViewPanResponder={!overflow}
      contentContainerStyle={{paddingHorizontal:controlEdge,paddingBottom:horizon?4:t.bottom+12,maxWidth:600,width:'100%',alignSelf:'center',flexGrow:1}}>
      {!map?<Label style={{color:p.faint,marginTop:24}}>还没有可配对的释义，请换一组词。</Label>:<>
        <View style={[s.pair,{alignItems:'baseline',marginTop:small?4:18,columnGap:10,flexWrap:'wrap'}]}>
          <Label accessibilityRole="header" style={{color:p.ink,fontSize:small?22:28,fontWeight:'700'}}>
            {game.done?'观测完成':maps.length===1?'连接星点':'第 '+(game.page+1)+' 组  /  '+maps.length}
          </Label>
          <Label style={{fontSize:14,color:p.signal,fontWeight:'600',fontVariant:['tabular-nums']}}>{'已点亮 '+game.lit.length+' / '+entries.length}</Label>
        </View>
        <Label accessibilityLiveRegion="polite" style={{color:game.wrong?p.miss:p.faint,fontSize:14,lineHeight:21,marginTop:6,marginBottom:small?6:15}}>
          {game.done?(game.miss.length?game.miss.length+' 个词曾配错，已标出。':'全部一次配对成功。')+hint:hint}
        </Label>
        {game.done&&game.miss.length>0&&<Pressable accessibilityRole="button" accessibilityLabel="重连易混词"
          accessibilityHint="只练连错的词和当时选中的混淆项" onPress={()=>advance(true)}
          style={({pressed})=>[s.inline,{alignSelf:'flex-start',opacity:pressed?.52:1}]}>
          <Label style={{fontSize:16,fontWeight:'700',color:p.signal}}>重连易混词</Label>
          <Glyph name="arrow.right" size={16} color={p.signal}/>
        </Pressable>}
        {!game.done?<View style={{flexGrow:1,justifyContent:'center'}}>
          <SceneResponse id="stars" enabled={motion} event={game.lit.length}><Dial dark={t.dark} progress={award}/></SceneResponse>
          <Field key={game.page} {...{map,game,p,update,onDetail,onTrace}} motion={motion}/>
        </View>:entries.map(({word,gloss,n,card})=>
          <View key={n} style={[s.inline,{paddingVertical:6}]}>
            <Pressable accessibilityRole="button" accessibilityLabel={'听 '+word} onPress={()=>onSpeak(word)} style={s.hit}>
              <Glyph name="speaker.wave.2.fill" size={17} color={p.signal}/>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={()=>onDetail(card)} style={{flex:1,minHeight:48,justifyContent:'center'}}>
              <Label style={{fontSize:18,color:p.ink,fontWeight:'600'}}>{word}</Label>
              <Label style={{fontSize:15,color:p.faint,marginTop:3}}>{gloss}</Label>
            </Pressable>
            {game.miss.includes(n)&&<Label style={{fontSize:13,color:p.miss}}>曾配错</Label>}
            <Glyph name="chevron.right" size={13} color={p.faint}/>
          </View>)}
        <View style={{minHeight:game.done?64:small?48:62,justifyContent:'center'}}>
          {solved?<Pressable onPress={()=>advance()} accessibilityRole="button"
            style={({pressed})=>[s.next,{backgroundColor:p.signal,opacity:pressed?.72:1}]}>
            <Label style={{fontWeight:'700',fontSize:17,color:p.paper}}>{game.done?(game.retry?'整组重新洗牌':'重新洗牌'):last?'回看本轮':'下一组星点'}</Label>
          </Pressable>:<Label style={{fontSize:13,textAlign:'center',color:p.faint}}>配对练习不改变复习计划</Label>}
        </View>
      </>}
    </PanelScroll>
    {horizon>0&&<View pointerEvents="none" style={{height:horizon,overflow:'hidden'}}>
      <SceneResponse id="stars" enabled={motion} event={game.lit.length} style={{flex:1}}><StarArt dark={t.dark} progress={award} scenery/></SceneResponse>
      <Fade colors={[p.paper,p.paper+'00']} style={{position:'absolute',top:0,left:0,right:0,height:horizon*.23}}/>
    </View>}
  </View>;
}
const s=StyleSheet.create({
  bar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:62,paddingHorizontal:controlEdge},
  hit:{alignItems:'center',justifyContent:'center',width:44,height:44},
  pair:{flexDirection:'row',justifyContent:'space-between'},
  inline:{flexDirection:'row',alignItems:'center',minHeight:44,gap:7},
  node:{width:'40%',...(Platform.OS==='web'?{touchAction:'pan-y'}:{})},
  point:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:5,minHeight:62,paddingVertical:9,flex:1},
  dot:{width:24,height:24,borderRadius:12,alignItems:'center',justifyContent:'center'},
  scope:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'},
  next:{alignSelf:'center',minHeight:48,justifyContent:'center',alignItems:'center',borderRadius:24,paddingHorizontal:35},
});
