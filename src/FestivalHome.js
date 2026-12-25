import React,{useState} from 'react';
import {Animated,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {feedback,fittedHeading,Glyph,Label,pressedText,useTheme} from './ui';
import {PixelKey} from './PixelKey';
import {sceneFrame} from './festivalFrame';
import {profiles} from './festivalEditions';
import {FestivalStamp} from './FestivalStamp';
import {FestivalAction,Letter} from './FestivalPicker';
import {TodayLink} from './PracticeLinks';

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

export function FestivalHome({state,onThemeLearn,first,empty,example,goal,learn,due,onRoute,onDaily,hasDay,onSpeak,
  shortDate,primaryTitle,launch,other,practice,onEndPractice,shift,room,header}){
  const theme=useTheme();
  const {id,subtitle}=theme.festival;
  const sunlit=theme.dark?id==='mother':['teachers','national','mother','moon','valentine','newyear','laba','children','arbor','youth'].includes(id);
  const t={...theme,accent:readingInk(theme.accent,theme.ink,sunlit?.74:.43),
    muted:readingInk(theme.muted,theme.ink,sunlit||id==='christmas'?.7:.52)};
  const screen=useWindowDimensions();
  const {width,fontScale}=screen;
  const [open,show]=useState(false);
  const profile=profiles[id];
  const moon=profile==='orbit',spring=profile==='scroll',river=profile==='current',winter=profile==='post';
  const desk=profile==='desk',table=profile==='table',ticker=profile==='ticker';
  const compact=room<475||width<360||fontScale>1.22;
  const tiny=width<365||fontScale>1.15;
  const gap=compact?5:room<570?11:18;
  const scene=sceneFrame(screen,t.top);
  // The fox and the paper lights occupy rows 345–360. Reserve just the
  // space they need above the dock, including the phone's home inset.
  const foreground=screen.height-Math.max(14,t.bottom)-96-(scene.y+345*scene.unitY);
  const inset=winter||moon||!['spring','dragon'].includes(id)?Math.max(5,Math.min(54,Math.ceil(foreground+5))):5;
  const margin=width<365?18:24;
  const rail=spring&&!compact;
  // Keep the text on the letter or the water. The action buttons and
  // toolbar retain their normal width, including on compact screens.
  const edged=['valentine','mother','newyear','youth','labor','christmas'].includes(id);
  const gutter=edged&&!tiny?Math.min(19,Math.max(0,(width-354)/4)):0;
  const bodyWidth=Math.min(520,width-margin*2)-2*gutter;
  const measure=bodyWidth-(rail?59:0);
  const family=moon?serif:ticker?(Platform.OS==='ios'?'Avenir Next':'system-ui'):t.serif;
  const size=first?(compact?42:moon?61:river?55:53):26;
  const fit=Platform.OS==='web'&&first?Math.min(fittedHeading(first.word,measure,size,family),
    (measure-6)/(first.word.length*(river?.57:moon?.5:.54))):size;
  const split=!!other&&(!moon||compact||open);
  const toggle=()=>{feedback('familiar');show(v=>!v);};
  const caption=t.season===id?shortDate+' · '+t.festival.title:t.festival.title+'特刊';
  const name=<Label maxFontSizeMultiplier={1.15} numberOfLines={1} style={{fontSize:compact?15:17,
    color:t.accent,fontWeight:'700',letterSpacing:moon?3:1}}>{subtitle}</Label>;
  const stamp=<Pressable accessibilityLabel="拆开节日小笺" accessibilityRole="button" onPress={toggle}
    onLongPress={toggle} style={({pressed})=>[s.stamp,rail&&{alignSelf:'stretch',gap:5},pressed&&pressedText]}>
    <FestivalStamp id={id} dark={t.dark} size={rail?41:compact?31:37}/>
    {rail&&<Label style={{color:t.accent,fontSize:16,lineHeight:21,textAlign:'center',fontWeight:'600'}}
      maxFontSizeMultiplier={1.08}>{[...subtitle].join('\n')}</Label>}
  </Pressable>;
  const statsProps={accessibilityRole:'button',accessibilityLabel:'查看今天的统计',
    accessibilityValue:{text:'新词 '+learn+' / '+goal+'，待复习 '+due},accessibilityHint:'长按拆开节日小笺',
    onPress:()=>onRoute(2),onLongPress:toggle,delayLongPress:510};
  const statsText={fontSize:tiny?12:14,color:t.ink,fontWeight:'500',fontVariant:['tabular-nums']};
  const total=<Label numberOfLines={1} maxFontSizeMultiplier={1.15} style={statsText}>新词 {learn}/{goal}</Label>;
  const rest=<Label numberOfLines={1} maxFontSizeMultiplier={1.15} style={statsText}>待复习 {due}</Label>;
  const trail=<Trail {...{id,t,learn,goal}}/>;
  const stats=<Pressable {...statsProps} style={({pressed})=>[s.stats,pressed&&pressedText]}>
    {total}<View style={{flex:1}}>{trail}</View>{rest}
  </Pressable>;
  const daily=hasDay&&<TodayLink {...{t,onDaily}}/>;
  const listen=first&&<Pressable accessibilityLabel={'朗读单词 '+first.word} accessibilityRole="button"
    onPress={()=>{feedback('listen');onSpeak(first.word);}} accessibilityHint="长按慢速朗读"
    onLongPress={()=>{feedback('listen');onSpeak(first.word,{rate:.75});}}
    style={({pressed})=>[s.listen,pressed&&pressedText]}>
    <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.16} style={{fontSize:compact?15:17,
      color:t.muted,fontFamily:first.phonetic?t.system:t.body,flexShrink:1}}>{first.phonetic||'朗读'}</Label>
    <Glyph name="speaker.wave.2.fill" size={17} color={t.accent}/>
  </Pressable>;
  const word=<Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.32} maxFontSizeMultiplier={1.1}
    style={{fontSize:fit,fontFamily:first?family:t.body,fontWeight:moon?'500':river||ticker?'800':'600',
      fontStyle:first&&river?'italic':'normal',letterSpacing:first?-1.2:.2,paddingRight:river?5:0,
      textAlign:moon||table?'center':river?'right':'left'}}>{first?.word||empty}</Label>;
  const heading=<View style={[s.row,{justifyContent:'space-between',columnGap:9}]}>
    {river&&daily}{listen}{!river&&daily}
  </View>;
  const text=<View style={{gap:compact?0:4}}>{word}{heading}{example}</View>;
  const body=ticker?<View style={{gap}}>
    <View style={[s.row,{gap:11}]}>{stamp}{name}<View style={{flex:1}}/>{daily}</View>
    <View style={{gap:3}}>
      <Pressable {...statsProps} style={({pressed})=>[s.row,{gap:10,minHeight:44},pressed&&pressedText]}>
        {total}<View style={{flex:1}}>{trail}</View>{rest}
      </Pressable>
      {word}{listen}
    </View>
    {example}
  </View>:desk?<View style={{gap}}>
    <View style={[s.row,{gap:12}]}>{stats}{daily}</View>
    <View>
      {word}
      <View style={[s.row,{justifyContent:'space-between',gap:8}]}>
        {listen}<View style={[s.row,{gap:7}]}>{!tiny&&name}{stamp}</View>
      </View>
    </View>
    {example}
  </View>:table?<View style={{gap}}>
    <View style={[s.row,{gap:11}]}>{stamp}{stats}</View>
    <View>{word}{heading}</View>
    {example}
    {!compact&&<View style={[s.row,{justifyContent:'flex-end',gap:8}]}>
      <Label maxFontSizeMultiplier={1.15} style={{fontSize:13,color:t.muted}}>{caption}</Label>{name}
    </View>}
  </View>:spring?<View style={{gap}}>
    <View style={[s.row,{gap:15,alignItems:'flex-start'}]}>
      <View style={{flex:1,gap:gap*.6}}>
        <View style={[s.row,{gap:9}]}>
          {!rail&&stamp}{!rail&&name}
          <Label style={{fontWeight:'600',fontSize:13,letterSpacing:1.4,color:t.accent}}>{caption}</Label>
        </View>
        {word}{listen}
      </View>
      {rail&&stamp}
    </View>
    {example}
    <View style={[s.row,{gap:12}]}>{stats}{daily}</View>
  </View>:river?<View style={{gap}}>
    <View style={[s.row,{gap:9}]}>
      {stamp}
      <Pressable {...statsProps} style={({pressed})=>[s.flex,{minHeight:44,justifyContent:'center'},pressed&&pressedText]}>
        <View style={[s.row,{justifyContent:'space-between',gap:6}]}>
          {name}{total}{rest}
        </View>
        <View style={{marginTop:5}}>{trail}</View>
      </Pressable>
    </View>
    {text}
  </View>:moon?<View style={{gap}}>
    <View style={[s.row,{justifyContent:'center',gap:8}]}>{stamp}{name}</View>
    <View>{word}<View style={{alignItems:'center'}}>{listen}</View></View>
    {example}
    <View style={[s.row,{gap:12}]}>{stats}{daily}</View>
  </View>:<View style={{gap}}>
    {text}
    <View style={[s.row,{gap:9}]}>
      {stamp}
      <View style={s.flex}>{name}
        <Label style={{fontSize:12,color:t.muted,letterSpacing:.8,marginTop:2}}>{shortDate}</Label>
      </View>
      <Pressable {...statsProps} style={({pressed})=>[s.winter,pressed&&pressedText]}>
        <View style={[s.row,{gap:10,justifyContent:'space-between'}]}>{total}{rest}</View>
        {trail}
      </Pressable>
    </View>
  </View>;
  return <View style={[s.content,{paddingBottom:inset}]}>
    <View style={{height:Math.max(0,scene.y+scene.unitY*(winter?141:144)-header),flexShrink:1}}/>
    <View style={[s.flexible,{justifyContent:'center',paddingVertical:compact?2:7}]}>
      {open?<Letter {...{id,t,state,onSpeak}} onLearn={onThemeLearn} close={toggle}/>:<Animated.View style={{
        paddingHorizontal:gutter,transform:[{translateX:Animated.multiply(shift,13)}],
        opacity:shift.interpolate({inputRange:[-1,0,1],outputRange:[.4,1,.4]})}}>{body}</Animated.View>}
    </View>
    <View style={[{gap:compact?7:12,flexDirection:split?river||desk?'row-reverse':'row':'column'},
      !other&&!tiny&&{width:moon?'75%':river?'76%':winter||desk?'85%':'100%',alignSelf:moon?'center':river||desk?'flex-end':'flex-start'}]}>
      <View style={split?{flex:1.17}:null}>
        <FestivalAction title={primaryTitle} onPress={launch} split={split} tiny={tiny||compact}/>
      </View>
      {other&&<PixelKey t={t} label={other.title} onPress={other.launch} compact={tiny||compact}
        style={split&&s.flex} faceStyle={{minHeight:tiny||compact?48:56,justifyContent:'center',paddingHorizontal:6}}>
          <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}
            style={{fontSize:tiny?15:16,textAlign:'center',fontWeight:'600'}}>{other.title}</Label>
      </PixelKey>}
    </View>
    {practice&&<Pressable style={({pressed})=>[s.end,pressed&&pressedText]} accessibilityRole="button" onPress={()=>onEndPractice(practice)}>
      <Label style={{color:t.accent,fontSize:15}}>结束重练</Label>
    </Pressable>}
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
