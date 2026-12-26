import {homeControlInset} from './controlSpacing';
import {themeMotion} from './themeMotion';
import React from 'react';
import {Animated,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {Glyph,Label,feedback,pressedText,fittedHeading,useTheme} from './ui';
import {PixelKey} from './PixelKey';
import {SceneHero} from './SceneGallery';
import {TodayLink} from './PracticeLinks';
import {PracticeAdjacent} from './HomePractice';
import {SceneResponse,useSceneActive,useSceneListening} from './SceneMotion';

const serif=Platform.OS==='ios'?'Georgia':'Georgia, serif';
const indexFont=Platform.OS==='ios'?'Menlo':'monospace';

function ReadingScale({t,folio,learn,due,goal,onRoute}){
  const n=folio?21:13;
  const at=Math.min(n-1,Math.round(learn/goal*(n-1)));
  const marks=['',''];
  for(let i=0;i<n;i++){
    const x=2+i*156/(n-1);
    const mark=folio?'M'+x+' 12v-'+(i%5?5:11):
      'M'+x+' 7m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0';
    marks[i<=at?1:0]+=mark;
  }
  return <Pressable accessibilityLabel="查看今天的统计" accessibilityRole="button" onPress={()=>onRoute(2)}
    accessibilityValue={{text:'新词 '+learn+'/'+goal+'，待复习 '+due}}
    style={({pressed})=>[s.row,{gap:12},pressed&&pressedText]}>
    <Label maxFontSizeMultiplier={1.15} style={s.small}>新词 {learn}/{goal}</Label>
    <View style={{flex:1}}>
      <Svg accessible={false} width="100%" height={15} viewBox="0 0 160 15" preserveAspectRatio="none">
        {marks.map((d,i)=>d?<Path key={i} d={d} opacity={i?1:.28} stroke={t.accent} strokeWidth={folio?1.3:1}
          fill={folio?'none':t.accent}/>:null)}
        {!folio&&<Path d={'M'+(at*13+2)+' 1l5 6 -5 6 -5 -6Z'} fill={t.accent}/>}
      </Svg>
    </View>
    <Label maxFontSizeMultiplier={1.15} style={s.small}>待复习 {due}</Label>
  </Pressable>;
}

export function StillHome({first,empty,onSpeak,example,hasDay,onDaily,learn,due,goal,onRoute,shift,
  primaryTitle,launch,other,practice,onEndPractice,onPractice,practicePosition,mini,compact}){
  const t=useTheme();
  const {width,fontScale}=useWindowDimensions();
  const folio=t.scene.id==='folio';
  const motion=useSceneActive(t);
  const audio=useSceneListening(motion,first?.id);
  const tight=width<365||fontScale>1.15;
  const cap=mini?43:folio?55:53;
  const w=Math.min(width-2*homeControlInset(width),520);
  const face=folio?serif:t.serif;
  const max=first&&Platform.OS==='web'?Math.min(fittedHeading(first.word,w,cap,face),w/(first.word.length*.56)):cap;
  const head=<Animated.View style={{paddingTop:compact?2:mini?6:14,transform:[{translateX:Animated.multiply(shift,themeMotion(t).shift)}],
    opacity:shift.interpolate({inputRange:[-1,0,1],outputRange:[.4,1,.4]})}}>
    <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.14} minimumFontScale={.35}
      style={{fontSize:first?max:26,fontFamily:first?face:t.body,paddingRight:folio?4:0,
        fontStyle:first&&folio?'italic':'normal',textAlign:folio?'left':'center',letterSpacing:-.85,
        fontWeight:folio?'400':'600'}}>{first?.word||empty}</Label>
    <View style={[s.row,{justifyContent:folio?'space-between':'center',gap:12}]}>
      {first&&<Pressable accessibilityLabel={'朗读单词 '+first.word} accessibilityRole="button"
        onPress={()=>{feedback('listen');void audio.listen(onSpeak,first.word);}} accessibilityHint="长按慢速朗读"
        onLongPress={()=>{feedback('listen');void audio.listen(onSpeak,first.word,{rate:.75});}}
        style={({pressed})=>[s.row,{flexShrink:1,gap:9},pressed&&pressedText]}>
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.18}
          style={{color:t.muted,fontSize:mini?15:17,flexShrink:1,fontFamily:first.phonetic?t.system:t.body}}>{first.phonetic||'朗读'}</Label>
        <SceneResponse id={t.scene.id} enabled={motion} event={audio.event+':'+audio.pending}><Glyph name="speaker.wave.2.fill" size={17} color={t.accent}/></SceneResponse>
      </Pressable>}
      {folio&&hasDay&&<TodayLink {...{t,onDaily}}/>}
    </View>
  </Animated.View>;
  const stats=<SceneResponse id={t.scene.id} enabled={motion} event={learn}><ReadingScale {...{t,folio,learn,due,goal,onRoute}}/></SceneResponse>;
  const hero=<SceneHero mini={mini}/>;
  const link=(title,onPress,active)=>(
    <PixelKey t={t} label={title} onPress={onPress} tone={active?'action':'control'} compact={folio||mini}
      style={{width:'100%'}} faceStyle={[s.row,{justifyContent:'center',minHeight:mini?48:54,
        paddingHorizontal:9,gap:7}]}>
        <Label adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.18}
          style={{fontSize:tight?15:16,color:active?t.buttonInk:t.ink,fontWeight:'600',flexShrink:1}}>{title}</Label>
        {active&&!tight&&<Glyph name="arrow.right" color={t.buttonInk} size={17}/>}
    </PixelKey>);
  return <View style={s.content}>
    {head}
    <View style={{paddingVertical:compact?1:mini?6:12}}>{example}</View>
    {folio?stats:<View style={[s.row,{gap:12}]}>
      <View style={{flex:1}}>{stats}</View>
      {hasDay&&<TodayLink {...{t,onDaily}}/>}
    </View>}
    <View style={{gap:7,marginTop:compact?3:mini?8:14}}>
      <PracticeAdjacent onPractice={onPractice} placement={practicePosition} theme={t}>{link(primaryTitle,launch,true)}</PracticeAdjacent>
      {other&&link(other.title,other.launch,false)}
    </View>
    {hero}
    {practice&&<Pressable accessibilityRole="button" onPress={()=>onEndPractice(practice)}
      style={({pressed})=>[s.row,{alignSelf:'center'},pressed&&pressedText]}>
      <Label style={{color:t.accent,fontSize:15}}>结束重练</Label>
    </Pressable>}
  </View>;
}

const s=StyleSheet.create({
  content:{flex:1,width:'100%',maxWidth:520,alignSelf:'center',paddingBottom:5},
  row:{flexDirection:'row',alignItems:'center',minHeight:44},
  small:{fontSize:13,fontVariant:['tabular-nums'],fontWeight:'500',fontFamily:indexFont},
});
