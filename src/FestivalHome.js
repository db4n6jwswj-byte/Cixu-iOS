import {homeControlInset} from './controlSpacing';
import React,{useContext,useEffect,useRef,useState} from 'react';
import {Animated,Easing,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {feedback,fittedHeading,Glyph,Label,pressedText,useTheme} from './ui';
import {PixelKey} from './PixelKey';
import {sceneFrame} from './festivalFrame';
import {profiles} from './festivalEditions';
import {FestivalStamp} from './FestivalStamp';
import {FestivalAction,Letter} from './FestivalPicker';
import {TodayLink} from './PracticeLinks';
import {PracticeAdjacent} from './HomePractice';
import {FestivalMotionContext} from './seasonal';
import {themeMotion} from './themeMotion';

// Theme-specific, bounded native feedback. Only decorative wrappers move;
// neither their touch targets nor layout measurements change.
export function homeCueProfile(profile,recipe=undefined){
  const spec=({orbit:{axis:'scale',peak:1.06},scroll:{axis:'rotate',peak:'-2deg'},
    current:{axis:'translateX',peak:3},post:{axis:'translateY',peak:-3},
    desk:{axis:'translateY',peak:2},table:{axis:'scale',peak:.94},
    ticker:{axis:'translateX',peak:-2}})[profile]||{axis:'scale',peak:1.03};
  if(!recipe)return spec;
  const strength=recipe.cue??.9;
  return {axis:spec.axis,peak:spec.axis==='scale'?1+(Number(spec.peak)-1)*strength:spec.axis==='rotate'?(parseFloat(String(spec.peak))*strength).toFixed(1)+'deg':Number(spec.peak)*strength};
}
function useHomeCue(active,profile,recipe){
  const [value]=useState(()=>new Animated.Value(0));
  const running=useRef(null);
  function clear(){running.current?.stop();running.current=null;value.setValue(0);}
  useEffect(()=>{if(!active)clear();return clear;},[active,profile,recipe,value]);
  const pulse=()=>{
    if(!active)return;
    clear();
    const config={useNativeDriver:Platform.OS!=='web',isInteraction:false};
    running.current=Animated.sequence([Animated.timing(value,{...config,toValue:1,duration:recipe.press+12}),
      Animated.timing(value,{...config,toValue:0,duration:recipe.release})]);
    running.current.start();
  };
  const spec=homeCueProfile(profile,recipe),rest=spec.axis==='scale'?1:spec.axis==='rotate'?'0deg':0;
  return {pulse,style:{transform:[{[spec.axis]:value.interpolate({inputRange:[0,1],outputRange:[rest,spec.peak]})}]}};
}


// Strengthen small foreground lettering instead of whitening the entire
// scene. The primary action still uses the normal theme accent.
function readingInk(color,ink,amount) {
  return '#'+[1,3,5].map(i=>{
    const a=parseInt(color.slice(i,i+2),16),b=parseInt(ink.slice(i,i+2),16);
    return Math.round(a+(b-a)*amount).toString(16).padStart(2,'0');
  }).join('');
}
const serif=Platform.OS==='ios'?'Baskerville':'Georgia, serif';

// React Native Web ignores adjustsFontSizeToFit. Measure the chosen font
// (including the heavier italic river face) instead of counting characters.
let webMeter;
function inlineSize(text,width,maximum,family,weight='400',italic=false){
  if(Platform.OS!=='web')return maximum;
  if(typeof document!=='undefined')webMeter??=document.createElement('canvas').getContext('2d');
  if(!webMeter)return fittedHeading(text,width,maximum,family);
  webMeter.font=(italic?'italic ':'')+weight+' 100px '+family;
  const em=webMeter.measureText(text).width/100;
  return Math.min(maximum,(width-3)/Math.max(1,em));
}

// Reserve space for the actual neighbours of a word. A long pronunciation
// can share a row with two stacked counts without making the home any taller.
export function readingPlan({profile,bodyWidth,fontScale,tiny,narrow,first,hasDay,fold,longCounts}){
  const center=profile==='orbit'||profile==='table';
  const balanced=center||profile==='scroll'||profile==='current';
  const gap=tiny?6:12;
  const phonetic=first?.phonetic||'朗读';
  const long=!!first&&(first.word.length>10||phonetic.length>13||narrow);
  const alongside=!!first&&!center&&profile!=='scroll'&&!long;
  const iconOnly=tiny||longCounts||center||long;
  const dailyWidth=hasDay?(iconOnly?44:Math.ceil(28+42*fontScale)):0;
  const side=balanced&&!alongside?dailyWidth||(center?44:0):0;
  const other=side?0:dailyWidth;
  const available=bodyWidth-(other?other+gap:0)-(alongside?44+gap:0);
  const desired=Math.max(64,Math.ceil(phonetic.length*8)+24);
  const reserved=longCounts?98:76;
  const soundWidth=alongside?Math.min(desired,Math.floor(bodyWidth*.38)):Math.min(desired,available-gap-reserved);
  const countsWidth=available-(!alongside&&first?soundWidth+gap:0);
  const stack=longCounts||countsWidth<Math.ceil((narrow?120:142)*Math.min(fontScale,1.18));
  const measure=bodyWidth-(alongside?soundWidth:44)-gap-(side?side+gap:0)-(fold?18:0)-(profile==='desk'?12:0);
  return {gap,center,iconOnly,alongside,phonetic,soundWidth,stack,measure};
}

// One run of pixels per colour. The number of marks is bounded even when
// a custom daily target runs to hundreds of words.
function Trail({id,t,learn,goal}){
  const count=Math.min(14,goal);
  const filled=learn>=goal?count:Math.min(count-1,Math.ceil(learn*count/goal));
  const group=['',''];
  for(let i=0;i<count;i++){
    const x=(i+.5)*140/count-3;
    const mark=id==='dragon'?'m2 1h5v2h-1v3h-1v3h-5v-3h1v-3h1z':
      id==='moon'?'m2 0h3v1h2v3h-2v1h-3v-1h-2v-3h2z':
      id==='spring'?'m2 0h3v2h2v3h-2v2h-3v-2h-2v-3h2z':'h7v3h-7z';
    const y=id==='moon'?Math.round(8*Math.pow(2*(i+.5)/count-1,2)):id==='christmas'?i%2?3:6:1;
    group[i<filled?1:0]+='M'+x+' '+y+mark;
  }
  return <Svg accessible={false} width="100%" height={13} viewBox="0 0 140 14" preserveAspectRatio="none">
    {group.map((d,i)=>d?<Path key={i} fill={t.accent} opacity={i?1:.24} d={d}/>:null)}
  </Svg>;
}

export function FestivalHome({onViewArt=undefined,state,onThemeLearn,onPractice,practicePosition,first,empty,example,goal,learn,due,onRoute,onDaily,hasDay,onSpeak,
  shortDate,primaryTitle,launch,other,practice,onEndPractice,shift}){
  const theme=useTheme();
  const {id,subtitle}=theme.festival;
  const sunlit=theme.dark?id==='mother':['teachers','national','mother','moon','valentine','newyear','laba','children','arbor','youth'].includes(id);
  const t={...theme,accent:readingInk(theme.accent,theme.ink,sunlit?.74:.43),
    muted:readingInk(theme.muted,theme.ink,sunlit||id==='christmas'?.7:.52)};
  const screen=useWindowDimensions();
  const {width,fontScale}=screen;
  const [expanded,setExpanded]=useState(false);
  const [open,show]=useState(false);
  const profile=profiles[id];
  const visible=useContext(FestivalMotionContext);
  const motion=visible&&!t.lessMotion&&!t.reader&&!t.reduceGlass;
  const recipe=themeMotion(t);
  const stampCue=useHomeCue(motion,profile,recipe);
  const statsCue=useHomeCue(motion,profile,recipe);
  const voiceCue=useHomeCue(motion,profile,recipe);
  const previousLearn=useRef(learn);
  useEffect(()=>{if(previousLearn.current!==learn){previousLearn.current=learn;statsCue.pulse();}},[learn]);
  const moon=profile==='orbit',spring=profile==='scroll',river=profile==='current';
  const desk=profile==='desk',table=profile==='table',ticker=profile==='ticker';
  const tiny=width<365||fontScale>1.15;
  const narrow=width<350||fontScale>1.3;
  const scene=sceneFrame(screen,t.top);
  const margin=homeControlInset(width);
  const bodyWidth=Math.min(520,width-margin*2);
  // Rest just above the moving foreground, including phones with a home indicator.
  const bottom=screen.height-Math.max(14,t.bottom)-96;
  const inset=Math.max(4,Math.min(94,Math.round(bottom-scene.y-scene.unitY*332)));
  const season=t.season===id?shortDate+' · '+t.festival.title:t.festival.title;
  const [unseal]=useState(()=>new Animated.Value(1));
  const switching=useRef(false);
  useEffect(()=>{
    if(!motion||!switching.current){unseal.setValue(1);return;}
    switching.current=false;
    const change=Animated.timing(unseal,{toValue:1,duration:open?recipe.progress:recipe.release,
      easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web',isInteraction:false});
    change.start();
    return ()=>change.stop();
  },[motion,unseal,open,recipe]);
  const toggle=()=>{
    feedback('familiar');
    if(motion){switching.current=true;unseal.setValue(0);}
    stampCue.pulse();show(v=>!v);
  };
  const stamp=<Pressable accessibilityLabel="拆开节日小笺" accessibilityRole="button"
    accessibilityHint={season+' · '+subtitle} onPress={toggle} onLongPress={toggle}
    style={({pressed})=>[s.stamp,pressed&&pressedText]}>
    <Animated.View pointerEvents="none" style={stampCue.style}>
      <FestivalStamp id={id} dark={t.dark} size={tiny?26:30}/>
    </Animated.View>
  </Pressable>;

  // The only moving part when reading an example is the type above the
  // progress line. The measured line rises from the same clipping edge as
  // the word, so no two lines cross and no button changes position.
  const fold=!!first&&!!example&&!t.reader;
  const reading=!!example&&(!fold||expanded);
  const [lift]=useState(()=>new Animated.Value(reading?1:0));
  const [depth,measureLine]=useState(0);
  useEffect(()=>{
    if(!motion){lift.setValue(reading?1:0);return;}
    const move=Animated.timing(lift,{toValue:reading?1:0,duration:reading?recipe.progress+64:recipe.release,
      easing:Easing.bezier(.21,.76,.24,1),useNativeDriver:Platform.OS!=='web',isInteraction:false});
    move.start();
    return ()=>move.stop();
  },[lift,motion,reading,recipe]);
  const rise=lift.interpolate({inputRange:[0,1],outputRange:[0,-depth]});
  const arrow=lift.interpolate({inputRange:[0,1],outputRange:['0deg','180deg']});
  const statusText='新词 '+learn+' / '+goal+'，待复习 '+due;
  const longCounts=String(learn).length+String(goal).length+String(due).length>7;
  const {gap,center,iconOnly,alongside,phonetic,soundWidth,stack,measure}=readingPlan(
    {profile,bodyWidth,fontScale,tiny,narrow,first,hasDay,fold,longCounts});
  const statsText={fontSize:narrow||longCounts?12:13,color:t.ink,fontWeight:'500',fontVariant:['tabular-nums']};
  const stats=<Pressable accessibilityRole="button" accessibilityLabel="查看今天的统计"
    accessibilityValue={{text:statusText}} accessibilityHint="长按拆开节日小笺"
    onPress={()=>{statsCue.pulse();onRoute(2);}} onLongPress={toggle} delayLongPress={510}
    style={({pressed})=>[s.stats,stack&&s.stack,pressed&&pressedText]}>
    <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.18} style={statsText}>新词 {learn}/{goal}</Label>
    {!stack&&(!narrow?<Animated.View pointerEvents="none" style={[s.flex,statsCue.style]}>
      <Trail {...{id,t,learn,goal}}/>
    </Animated.View>:<View style={s.flex}/>)}
    <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.18} style={statsText}>待复习 {due}</Label>
  </Pressable>;
  const daily=hasDay&&<TodayLink {...{t,onDaily,iconOnly}} short/>;
  const soundSize=tiny?14:15;
  const soundFit=first?.phonetic?inlineSize(phonetic,soundWidth-22,soundSize,t.system):soundSize;
  const listen=first&&<Pressable accessibilityLabel={'朗读单词 '+first.word} accessibilityRole="button"
    onPress={()=>{feedback('listen');voiceCue.pulse();onSpeak(first.word);}} accessibilityHint="长按慢速朗读"
    onLongPress={()=>{feedback('listen');voiceCue.pulse();onSpeak(first.word,{rate:.75});}}
    style={({pressed})=>[s.listen,{maxWidth:soundWidth},pressed&&pressedText]}>
    <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.16} style={{fontSize:soundFit,
      color:t.muted,fontFamily:first.phonetic?t.system:t.body,flexShrink:1}}>{phonetic}</Label>
    <Animated.View pointerEvents="none" style={voiceCue.style}><Glyph name="speaker.wave.2.fill" size={16} color={t.accent}/></Animated.View>
  </Pressable>;
  const family=moon?serif:ticker?(Platform.OS==='ios'?'Avenir Next':'system-ui'):t.serif;
  const size=first?(tiny?32:center?40:river?38:ticker?40:36):23;
  const weight=moon?'500':river||ticker?'800':'600';
  const fit=first?inlineSize(first.word,measure,size,family,weight,river):Math.min(size,(measure-2)/empty.length);
  const title=<Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.32} maxFontSizeMultiplier={1.12}
    style={{fontSize:fit,fontFamily:first?family:t.body,fontWeight:weight,
      fontStyle:first&&river?'italic':'normal',letterSpacing:first?-.72:.2,paddingRight:river?4:0,
      textAlign:center?'center':river?'right':'left'}}>{first?.word||empty}</Label>;
  const word=fold?<Pressable accessibilityRole="button" accessibilityState={{expanded}}
    accessibilityLabel={first.word+(expanded?'，收起例句':'，展开例句')} onPress={()=>setExpanded(v=>!v)}
    style={({pressed})=>[s.row,s.flex,{minHeight:46,gap:5,justifyContent:center?'center':river?'flex-end':'flex-start'},pressed&&pressedText]}>
    <View style={{flexShrink:1}}>{title}</View>
    <Animated.View style={{transform:[{rotate:arrow}]}}><Glyph name="chevron.down" size={11} color={t.muted}/></Animated.View>
  </Pressable>:<View style={s.flex}>{title}</View>;

  // The river reads towards the right bank, the moon sits between two
  // seals, the scroll opens from one end, the desk has a page margin.
  const reverse=river||id==='kitchen'||id==='national'||id==='qixi';
  const row=[s.row,{gap},reverse&&s.reverse];
  const sealFirst=spring||table;
  const split=!alongside;
  const hero=<View style={[row,{minHeight:48},desk&&s.spine]}>
    {desk&&<View style={{width:3,height:30,backgroundColor:t.accent,opacity:.7}}/>}
    {split&&(sealFirst?stamp:center?(daily||<View style={s.stamp}/>):river?daily:null)}
    {word}
    {alongside?listen:sealFirst?(daily||(center&&<View style={s.stamp}/>)):stamp}
  </View>;
  const progress=<View style={[row,{minHeight:44}]}>
    {alongside?(ticker?daily:stamp):!river&&listen}
    {stats}
    {alongside?(ticker?stamp:daily):river?listen:!center&&!spring&&daily}
  </View>;
  // Expand upwards with the example, keeping the lower edge just above
  // the fox / lantern lane. Moving a fixed panel would darken that lane
  // every time the example was folded away.
  const spread=Math.max(margin,(width-520)/2)+4;
  const paper=t.paper||t.panel;
  const shade=open?'dc':sunlit||id==='christmas'?'ae':river||desk?'86':'99';
  /** @type {import('react-native').ViewStyle} */
  const light=paper&&{position:'absolute',left:-spread,right:-spread,
    backgroundImage:'linear-gradient(180deg, '+paper+'00 0%, '+paper+shade+' 29%, '+paper+shade+' 84%, '+paper+'00 100%)'};
  const feather=270;
  const washLift=Animated.multiply(rise,.5);
  const washScale=lift.interpolate({inputRange:[0,1],outputRange:[1,1+depth/feather]});
  const secondary=other&&<PixelKey bare t={t} label={other.title} onPress={other.launch}
      faceStyle={{minHeight:48,justifyContent:'center',alignItems:'center'}}>
      <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.18}
        style={{fontSize:tiny?14:15,textAlign:'center',fontWeight:'600'}}>{shortQueueTitle(other.title)}</Label>
    </PixelKey>;
  return <View style={[s.content,{paddingBottom:inset}]} pointerEvents="box-none">
    <Pressable accessibilityRole="button" accessibilityLabel="欣赏像素动画" accessibilityHint="轻点画面返回学习"
      onPress={onViewArt} style={[StyleSheet.absoluteFill,{left:-margin,right:-margin,bottom:inset+100}]}/>
    <Animated.View pointerEvents="box-none" style={[s.block,{opacity:unseal.interpolate({inputRange:[0,1],outputRange:[.18,1]}),
      transform:[{translateY:unseal.interpolate({inputRange:[0,1],outputRange:[open?10:-6,0]})}]}]}>
      {open?<Animated.View style={stampCue.style}>
        {!!light&&<View accessible={false} pointerEvents="none" style={[light,{top:-80,bottom:-74}]}/>}
        <Letter {...{id,t,state,onSpeak}} onLearn={onThemeLearn} close={toggle}/>
      </Animated.View>:<>
        {!!light&&<Animated.View accessible={false} pointerEvents="none"
          style={[light,{bottom:-72,height:feather,transform:[{translateY:washLift},{scaleY:washScale}]}]}/>}
        <View pointerEvents="box-none" style={s.window}>
          <Animated.View pointerEvents="box-none" style={{transform:[{translateY:rise},{translateX:Animated.multiply(shift,recipe.shift)}],
            opacity:shift.interpolate({inputRange:[-1,0,1],outputRange:[.4,1,.4]})}}>
            {hero}
            {!!example&&<View style={s.example} onLayout={e=>measureLine(Math.ceil(e.nativeEvent.layout.height))}
              accessibilityElementsHidden={!reading} importantForAccessibility={reading?'auto':'no-hide-descendants'}>
              {example}
            </View>}
          </Animated.View>
        </View>
        {progress}
      </>}
    </Animated.View>
    <View style={{marginTop:tiny?4:8}}>
      <PracticeAdjacent festivalBar onPractice={onPractice} placement={practicePosition} theme={t} secondary={secondary}>
        <FestivalAction title={primaryTitle} caption={other?shortQueueTitle(primaryTitle):primaryTitle}
          onPress={launch} split slim tiny={tiny||!!other&&width<390}/>
      </PracticeAdjacent>
    </View>
    {practice&&<Pressable style={({pressed})=>[s.end,pressed&&pressedText]} accessibilityRole="button" onPress={()=>onEndPractice(practice)}>
      <Label style={{color:t.accent,fontSize:15}}>结束重练</Label>
    </Pressable>}
  </View>;
}

// Preserve the original queue labels for VoiceOver and saved session names.
function shortQueueTitle(title){
  return title.replace(/^(学新词|复习) · (\d+) 词$/,(_,mode,n)=>(mode==='复习'?mode:'新词')+' '+n+'词');
}

const s=StyleSheet.create({
  flex:{flex:1},block:{flex:1,justifyContent:'flex-end'},
  content:{flex:1,width:'100%',maxWidth:520,alignSelf:'center'},
  window:{flex:1,justifyContent:'flex-end',overflow:'hidden'},
  example:{position:'absolute',width:'100%',top:'100%',paddingTop:4,paddingBottom:6},
  stamp:{alignItems:'center',justifyContent:'center',minWidth:44,minHeight:44},
  row:{flexDirection:'row',alignItems:'center'},
  reverse:{flexDirection:'row-reverse'},
  spine:{gap:8},
  stats:{flex:1,flexDirection:'row',gap:6,minHeight:44,alignItems:'center'},
  stack:{flexDirection:'column',justifyContent:'center',gap:1},
  listen:{flexShrink:1,flexDirection:'row',gap:6,minHeight:44,alignItems:'center'},
  end:{minHeight:44,alignItems:'center',justifyContent:'center'},
});
