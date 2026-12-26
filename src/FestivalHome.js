import {homeControlInset} from './controlSpacing';
import React,{useContext,useEffect,useRef,useState} from 'react';
import {Animated,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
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
  shortDate,primaryTitle,launch,other,practice,onEndPractice,shift,room,header}){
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
  const moon=profile==='orbit',spring=profile==='scroll',river=profile==='current',winter=profile==='post';
  const desk=profile==='desk',table=profile==='table',ticker=profile==='ticker';
  const compact=room<475||width<360||fontScale>1.22;
  const tiny=width<365||fontScale>1.15;
  const gap=compact?4:room<570?8:12;
  const scene=sceneFrame(screen,t.top);
  // The fox and the paper lights occupy rows 345–360. Reserve just the
  // space they need above the dock, including the phone's home inset.
  const foreground=screen.height-Math.max(14,t.bottom)-96-(scene.y+345*scene.unitY);
  const inset=winter||moon||!['spring','dragon'].includes(id)?Math.max(5,Math.min(64,Math.ceil(foreground+5))):5;
  const margin=homeControlInset(width);
  const rail=spring&&!tiny&&room>=455;
  // Keep the text on the letter or the water. The action buttons and
  // toolbar retain their normal width, including on compact screens.
  const edged=['valentine','mother','newyear','youth','labor','christmas'].includes(id);
  const gutter=edged&&!tiny?Math.min(19,Math.max(0,(width-354)/4)):0;
  const bodyWidth=Math.min(520,width-margin*2)-2*gutter;
  const measure=bodyWidth-(rail||id==='national'||id==='kitchen'?60:desk?18:river?50:0);
  const family=moon?serif:ticker?(Platform.OS==='ios'?'Avenir Next':'system-ui'):t.serif;
  const size=first?(compact?39:moon?57:river?52:ticker?55:desk?50:48):26;
  const fit=Platform.OS==='web'&&first?Math.min(fittedHeading(first.word,measure,size,family),
    (measure-6)/(first.word.length*(river?.57:moon?.5:.54))):size;

  const toggle=()=>{feedback('familiar');stampCue.pulse();show(v=>!v);};
  const caption=t.season===id?shortDate+' · '+t.festival.title:t.festival.title+'特刊';
  const name=<Label maxFontSizeMultiplier={1.15} numberOfLines={1} style={{fontSize:compact?15:17,
    color:t.accent,fontWeight:'700',letterSpacing:moon?3:1}}>{subtitle}</Label>;
  const stamp=<Pressable accessibilityLabel="拆开节日小笺" accessibilityRole="button" onPress={toggle}
    onLongPress={toggle} style={({pressed})=>[s.stamp,rail&&{gap:5},pressed&&pressedText]}>
    <Animated.View pointerEvents="none" style={stampCue.style}>
      <FestivalStamp id={id} dark={t.dark} size={rail?41:compact?31:37}/>
    </Animated.View>
    {rail&&<Label style={{color:t.accent,fontSize:16,lineHeight:21,textAlign:'center',fontWeight:'600'}}
      maxFontSizeMultiplier={1.08}>{[...subtitle].join('\n')}</Label>}
  </Pressable>;
  const statsProps={accessibilityRole:'button',accessibilityLabel:'查看今天的统计',
    accessibilityValue:{text:'新词 '+learn+' / '+goal+'，待复习 '+due},accessibilityHint:'长按拆开节日小笺',
    onPress:()=>{statsCue.pulse();onRoute(2);},onLongPress:toggle,delayLongPress:510};
  const statsText={fontSize:tiny?12:14,color:t.ink,fontWeight:'500',fontVariant:['tabular-nums']};
  const total=<Label numberOfLines={1} maxFontSizeMultiplier={1.15} style={statsText}>新词 {learn}/{goal}</Label>;
  const rest=<Label numberOfLines={1} maxFontSizeMultiplier={1.15} style={statsText}>待复习 {due}</Label>;
  const trail=<Animated.View pointerEvents="none" style={statsCue.style}><Trail {...{id,t,learn,goal}}/></Animated.View>;
  const stats=<Pressable {...statsProps} style={({pressed})=>[s.stats,pressed&&pressedText]}>
    {total}<View style={{flex:1}}>{trail}</View>{rest}
  </Pressable>;
  const daily=hasDay&&<TodayLink {...{t,onDaily}}/>;
  const listen=first&&<Pressable accessibilityLabel={'朗读单词 '+first.word} accessibilityRole="button"
    onPress={()=>{feedback('listen');voiceCue.pulse();onSpeak(first.word);}} accessibilityHint="长按慢速朗读"
    onLongPress={()=>{feedback('listen');voiceCue.pulse();onSpeak(first.word,{rate:.75});}}
    style={({pressed})=>[s.listen,pressed&&pressedText]}>
    <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.16} style={{fontSize:compact?15:17,
      color:t.muted,fontFamily:first.phonetic?t.system:t.body,flexShrink:1}}>{first.phonetic||'朗读'}</Label>
    <Animated.View pointerEvents="none" style={voiceCue.style}><Glyph name="speaker.wave.2.fill" size={17} color={t.accent}/></Animated.View>
  </Pressable>;
  const title=<Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.32} maxFontSizeMultiplier={1.1}
    style={{fontSize:fit,fontFamily:first?family:t.body,fontWeight:moon?'500':river||ticker?'800':'600',
      fontStyle:first&&river?'italic':'normal',letterSpacing:first?-1.2:.2,paddingRight:river?5:0,
      textAlign:moon||table?'center':river?'right':'left'}}>{first?.word||empty}</Label>;
  const fold=!!first&&!!example&&!t.reader;
  const word=fold?<Pressable accessibilityRole="button" accessibilityState={{expanded}}
    accessibilityLabel={first.word+(expanded?'，收起例句':'，展开例句')} onPress={()=>setExpanded(v=>!v)}
    style={({pressed})=>[s.row,{minHeight:44,gap:6,justifyContent:moon||table?'center':river?'flex-end':'flex-start'},pressed&&pressedText]}>
    <View style={{flexShrink:1}}>{title}</View>
    <View style={{transform:[{rotate:expanded?'180deg':'0deg'}]}}><Glyph name="chevron.down" size={12} color={t.muted}/></View>
  </Pressable>:title;
  const line=example&&<View style={fold&&!expanded?{display:'none'}:undefined}>{example}</View>;
  const heading=<View style={[s.row,{justifyContent:'space-between',columnGap:9}]}>
    {river&&daily}{listen}{!river&&daily}
  </View>;
  /** @type {import('react-native').ViewStyle} */
  const pair={justifyContent:'space-between',gap:8};
  const metrics=<View style={[s.row,{gap:12}]}>{stats}{daily}</View>;
  const dots=<View accessible={false} style={{flexDirection:'row',flex:1,justifyContent:'space-evenly'}}>
    {[0,1,2,3,4,5,6].map(n=><View key={n} style={{width:3,height:3,backgroundColor:t.accent,opacity:.42}}/>)}
  </View>;
  const sign=<View style={[s.row,{gap:7}]}>{stamp}{name}</View>;
  const date=<Label numberOfLines={1} maxFontSizeMultiplier={1.12} style={{fontSize:12,letterSpacing:1.2,color:t.muted}}>{caption}</Label>;
  const ledger=<Pressable {...statsProps} style={({pressed})=>[s.winter,pressed&&pressedText]}>
    <View style={[s.row,{gap:14,justifyContent:'space-between'}]}>{total}{rest}</View>{trail}
  </Pressable>;
  // Each arrangement follows its illustration. Keep every action in flow so
  // translations and long words change the space above, never hit targets.
  const counters=<Pressable {...statsProps} style={({pressed})=>[s.row,pair,{minHeight:44},pressed&&pressedText]}>
    <View style={[s.row,{gap:6}]}>
      <Label maxFontSizeMultiplier={1.12} style={{fontSize:compact?23:30,fontFamily:t.latin,color:t.accent,fontWeight:'700'}}>{String(learn).padStart(2,'0')}</Label>
      <Label style={statsText}>新词 / {goal}</Label>
    </View>
    <View style={s.flex}>{trail}</View>
    <View style={[s.row,{gap:6}]}>
      <Label style={statsText}>待复习</Label>
      <Label maxFontSizeMultiplier={1.12} style={{fontSize:compact?23:30,fontFamily:t.latin,color:t.accent,fontWeight:'700'}}>{String(due).padStart(2,'0')}</Label>
    </View>
  </Pressable>;
  const body=id==='valentine'||id==='mother'?<View style={{gap}}>
    <View style={[s.row,pair]}>{date}{daily}</View>
    <View>{word}{listen}{line}</View>
    <View style={[s.row,pair]}>{ledger}{sign}</View>
  </View>:id==='labor'||id==='women'||id==='newyear'?<View style={{gap}}>
    {!tiny?counters:<View style={s.row}>{stats}</View>}
    <View>{word}{heading}</View>
    {line}
    <View style={[s.row,pair]}>{sign}{dots}{date}</View>
  </View>:id==='national'||id==='kitchen'?<View style={{gap}}>
    <View style={[s.row,{gap:14}]}>
      {stamp}<View style={s.flex}>
        {!rail&&name}{word}{listen}
      </View>
    </View>
    {line}{metrics}
  </View>:spring?<View style={{gap}}>
    <View style={[s.row,{alignItems:'flex-start',gap:14}]}>
      <View style={s.flex}>
        {rail?date:<View style={[s.row,pair]}>{sign}{!tiny&&date}</View>}
        {word}{listen}
      </View>
      {rail&&stamp}
    </View>
    {line}{metrics}
  </View>:river?<View style={{gap}}>
    <View style={[s.row,{gap:12}]}>{stamp}<View style={{flex:1,alignItems:'flex-end'}}>
      {name}
      <View style={{alignSelf:'stretch'}}>{word}</View>
    </View></View>
    {heading}
    <View style={{paddingLeft:tiny?0:26}}>{line}</View>
    <View style={s.row}>{stats}</View>
  </View>:id==='moon'?<View style={{gap}}>
    <View style={[s.row,{gap:10}]}>{dots}{sign}{dots}</View>
    <View>{word}<View style={{alignItems:'center'}}>{listen}</View></View>
    {line}{metrics}
  </View>:winter?<View style={{gap}}>
    <View style={[s.row,pair]}>
      <View>{name}{!compact&&date}</View>{dots}{stamp}
    </View>
    <View>{word}{listen}</View>
    {line}
    <View style={[s.row,pair]}>{ledger}{daily}</View>
  </View>:desk?<View style={{gap}}>
    <View style={[s.row,pair]}>{sign}{daily}</View>
    <View style={{paddingLeft:17}}>
      <View pointerEvents="none" style={{position:'absolute',left:0,top:7,bottom:3,width:3,backgroundColor:t.accent,opacity:.55}}/>
      {word}{listen}{line}
    </View>
    <View style={s.row}>{stats}</View>
  </View>:ticker?<View style={{gap}}>
    <View style={[s.row,pair]}>{sign}{!tiny&&date}</View>
    <View style={s.row}>{stats}</View>
    <View>{word}{heading}</View>
    {line}
  </View>:<View style={{gap}}>
    <View style={[s.row,{gap:10,flexDirection:id==='qixi'?'row-reverse':'row'}]}>{stats}{stamp}</View>
    <View>{word}<View style={{alignItems:'center'}}>{listen}</View></View>
    {line}
    <View style={[s.row,pair]}>{name}{dots}{daily}</View>
  </View>;
  // A feathered, full-bleed reading light follows the actual typeset block,
  // including an expanded letter. Leave the skyline and foreground exposed.
  const spread=Math.max(margin,(width-520)/2)+4;
  const paper=t.paper||t.panel;
  const shade=open?'dc':sunlit||winter?'ba':river||desk?'93':'a5';
  /** @type {import('react-native').ViewStyle} */
  const light=paper&&{position:'absolute',left:-spread,right:-spread,top:-94,bottom:-94,
    backgroundImage:'linear-gradient(180deg, '+paper+'00 0%, '+paper+shade+' 20%, '+paper+shade+' 79%, '+paper+'00 100%)'};
  const pairActions=moon||winter||width<360||fontScale>1.2;
  const secondary=other&&<PixelKey t={t} label={other.title} onPress={other.launch} compact={tiny||compact}
        faceStyle={{minHeight:54,justifyContent:'center',paddingHorizontal:6}}>
          <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}
            style={{fontSize:tiny?15:16,textAlign:'center',fontWeight:'600'}}>{other.title}</Label>
      </PixelKey>;
  return <View style={[s.content,{paddingBottom:inset}]}>
    <Pressable accessible={false} onPress={onViewArt} style={{height:Math.max(0,scene.y+scene.unitY*(winter?157:river?155:148)-header),flexShrink:1}}/>
    <View style={[s.flexible,{justifyContent:fold&&!expanded&&!open?'flex-end':'center',paddingVertical:compact?2:6,gap:compact?8:15}]}>
      <View>
      {!!light&&<View accessible={false} pointerEvents="none" style={light}/>}
      {open?<Animated.View style={stampCue.style}><Letter {...{id,t,state,onSpeak}} onLearn={onThemeLearn} close={toggle}/></Animated.View>:<Animated.View style={{
        paddingHorizontal:gutter,transform:[{translateX:Animated.multiply(shift,recipe.shift)}],
        opacity:shift.interpolate({inputRange:[-1,0,1],outputRange:[.4,1,.4]})}}>{body}</Animated.View>}
      </View>
    <View style={{gap:compact?7:12}}>
      <PracticeAdjacent onPractice={onPractice} placement={practicePosition} theme={t} secondary={pairActions?secondary:null}>
        <FestivalAction title={primaryTitle} onPress={launch} split tiny={tiny||compact}/>
      </PracticeAdjacent>
      {!pairActions&&secondary}
    </View>
    {practice&&<Pressable style={({pressed})=>[s.end,pressed&&pressedText]} accessibilityRole="button" onPress={()=>onEndPractice(practice)}>
      <Label style={{color:t.accent,fontSize:15}}>结束重练</Label>
    </Pressable>}
    </View>
    {!compact&&<View pointerEvents="none" style={{height:room>650?14:6}}/>}
  </View>;
}

const s=StyleSheet.create({
  flex:{flex:1},flexible:{flexGrow:1},
  content:{flex:1,width:'100%',maxWidth:520,alignSelf:'center'},
  stamp:{alignItems:'center',justifyContent:'center',minWidth:44,minHeight:44},
  row:{flexDirection:'row',alignItems:'center'},
  stats:{flex:1,flexDirection:'row',gap:9,minHeight:44,alignItems:'center'},
  winter:{minHeight:44,justifyContent:'center',gap:4},
  listen:{flexShrink:1,flexDirection:'row',gap:9,minHeight:44,alignItems:'center'},
  end:{minHeight:44,alignItems:'center',justifyContent:'center'},
});
