import {themeMotion} from './themeMotion';
import React,{useContext} from 'react';
import {Animated,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {feedback,fittedHeading,Glass,Glyph,Label,pressedText,useTheme} from './ui';
import {Wash} from './GlassField';
import {PixelKey} from './PixelKey';
import {FestivalMotionContext} from './seasonal';
import {TodayLink} from './PracticeLinks';
import {PracticeAdjacent} from './HomePractice';
import {VerdantiaArt,skyColor} from './VerdantiaArt';
import {SceneResponse,useSceneActive,useSceneListening} from './SceneMotion';

const face=Platform.OS==='ios'?'Baskerville':'Georgia, serif';
const row=/** @type {const} */ ({flexDirection:'row',alignItems:'center'});
const s=StyleSheet.create({
  page:{flex:1,width:'100%',maxWidth:520,alignSelf:'center',paddingBottom:5},
  line:{...row,justifyContent:'space-between',minHeight:44,gap:8},
  over:{...row,position:'absolute',justifyContent:'space-between',bottom:0},
  map:{...row,minHeight:44,justifyContent:'center',gap:7,paddingHorizontal:14},
  link:{...row,minHeight:44,gap:8,flexShrink:1},
  digits:{fontSize:14,fontVariant:['tabular-nums'],fontWeight:'500'},
  strong:{...row,justifyContent:'space-between',gap:8,paddingHorizontal:19},
  other:{...row,minHeight:48,justifyContent:'flex-end',gap:5,maxWidth:'43%'},
  stop:{minHeight:44,alignItems:'center',justifyContent:'center'}
});
function Compass({color}){
  return <Svg width={19} height={19} viewBox="0 0 20 20">
    <Path fill="none" stroke={color} strokeWidth={1.4} d="M10 1.5a8.5 8.5 0 1 1-.01 0ZM5.5 14.5L8.3 8.3 14.5 5.5 11.7 11.7Z"/>
    <Path fill={color} d="M8.3 8.3 14.5 5.5 11.7 11.7Z"/>
  </Svg>;
}
function Street({t,bleed,compact,onAbout}){
  const visible=useContext(FestivalMotionContext);
  const sky=skyColor(t.dark);
  const active=visible&&!t.lessMotion&&!t.reader&&!t.reduceGlass;
  return <View style={{flex:1,minHeight:50,marginHorizontal:-bleed}}>
    {/* Start the sky below the toolbar. Only the lower fade extends past the scene. */}
    <View style={[StyleSheet.absoluteFill,{bottom:compact?0:-14}]} pointerEvents="none">
      <VerdantiaArt dark={t.dark} active={active}/>
      <Wash colors={[sky,sky+'88',sky+'00',t.paper+'00',t.paper+(t.reduceGlass?'d1':'b8'),t.paper]}
        locations={[0,.055,.15,compact?.66:.72,.9,1]}/>
    </View>
    <View style={[s.over,{left:bleed,right:bleed}]}>
      <View style={{flexShrink:1,alignSelf:'flex-end',paddingBottom:compact?2:5}}>
        <Label allowFontScaling={false} style={{fontFamily:face,fontSize:compact?12:14,fontWeight:'700',
          letterSpacing:compact?2.5:3.6,color:t.ink}}>VERDANTIA</Label>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="漫游绿茵地" accessibilityHint="走访五处街景，点读十五个单词"
        onPress={()=>{feedback('select');onAbout('verdantia');}} style={({pressed})=>pressed&&pressedText}>
        <Glass radius={23} style={s.map}>
          {!t.reduceGlass&&<View style={[StyleSheet.absoluteFill,{borderRadius:23,backgroundColor:t.dark?'#12313039':'#fbfff23b'}]} pointerEvents="none"/>}
          <View pointerEvents="none"><Compass color={t.ink}/></View>
          <Label maxFontSizeMultiplier={1.25} style={{fontSize:15,fontWeight:'600',letterSpacing:1}}>漫游</Label>
        </Glass>
      </Pressable>
    </View>
  </View>;
}
function RouteLine({t,learn,goal,due,onRoute}){
  const progress=Math.min(1,learn/goal);
  const fresh=t.dark?'#FED27F':'#98501F';
  return <Pressable accessibilityRole="button" accessibilityLabel="查看今天的统计"
    accessibilityValue={{text:'已学新词 '+learn+'，目标 '+goal+'，待复习 '+due}}
    onPress={()=>onRoute(2)} style={({pressed})=>[s.line,{gap:13},pressed&&pressedText]}>
    <Label numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.digits,{color:t.muted}]}>新词 {learn}/{goal}</Label>
    <View style={{flex:1,height:14,justifyContent:'center'}}>
      <View style={{height:2,backgroundColor:t.subtle}}>
        <View style={{backgroundColor:t.accent,width:progress*100+'%',height:2}}/>
        {[0,.25,.5,.75,1].map(p=><View key={p} style={{position:'absolute',top:-1.5,left:p*100+'%',
          marginLeft:-2.5,width:5,height:5,borderRadius:3,backgroundColor:p<=progress?t.accent:t.muted}}/>)}
        <View style={{position:'absolute',left:progress*100+'%',marginLeft:-4.5,top:-3.5,
          width:9,height:9,borderRadius:5,backgroundColor:fresh}}/>
      </View>
    </View>
    <Label numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.digits,{color:t.muted}]}>待复习 {due}</Label>
  </Pressable>;
}
export function VerdantiaHome(p){
  const t=useTheme();
  const motion=useSceneActive(t);
  const {first,empty,launch,primaryTitle,other,example,bleed,practice,onEndPractice,onDaily,hasDay,onSpeak,shift,room,onPractice,practicePosition}=p;
  const audio=useSceneListening(motion,first?.id);
  const {width,fontScale}=useWindowDimensions();
  const small=room<545||fontScale>1.16||width<365;
  const compact=room<435||fontScale>1.45;
  const tightActions=!!other&&width/Math.min(fontScale,1.25)<390;
  const word=first?.word||empty;
  const target=first?(compact?40:small?49:62):26;
  const fitted=Platform.OS==='web'?fittedHeading(word,Math.min(width-bleed*2,520)-6,target,face):target;
  const mild=t.dark?'#8EDBC1':'#114433';
  return <View style={s.page}>
    <View style={{paddingTop:compact?0:6,paddingBottom:compact?0:6}}>
      <SceneResponse id="verdantia" event={p.learn} enabled={motion}><RouteLine {...{t,learn:p.learn,goal:p.goal,due:p.due,onRoute:p.onRoute}}/></SceneResponse>
      <Animated.View style={{marginTop:compact?0:small?4:9,transform:[{translateX:Animated.multiply(shift,themeMotion(t).shift)}],
        opacity:shift.interpolate({inputRange:[-1,0,1],outputRange:[.4,1,.4]})}}>
        <View style={{minHeight:target*1.13,justifyContent:'center'}}>
          <Label accessibilityRole="header" adjustsFontSizeToFit minimumFontScale={.32} numberOfLines={1} maxFontSizeMultiplier={1.1}
            style={{fontFamily:first?face:t.body,fontSize:fitted,color:t.ink,letterSpacing:first?-1.35:0,fontWeight:'600'}}>{word}</Label>
        </View>
        {(first||hasDay)&&<View style={s.line}>
          {first?<Pressable accessibilityRole="button" accessibilityLabel={'朗读单词 '+word} accessibilityHint="长按慢速朗读"
            onPress={()=>{feedback('listen');void audio.listen(onSpeak,word);}} onLongPress={()=>{feedback('listen');void audio.listen(onSpeak,word,{rate:.75});}}
            style={({pressed})=>[s.link,pressed&&pressedText]}>
            <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={{flexShrink:1,fontSize:17,color:t.muted,fontFamily:first.phonetic?t.system:t.body}}>{first.phonetic||'朗读'}</Label>
            <SceneResponse id="verdantia" enabled={motion} event={audio.event+':'+audio.pending}><Glyph name="speaker.wave.2.fill" color={t.accent} size={18}/></SceneResponse>
          </Pressable>:<View/>}
          {hasDay&&<TodayLink {...{t,onDaily}}/>}
        </View>}
        <View style={{minHeight:first?(compact?23:small?42:78):26,marginTop:compact?0:5}}>{example}</View>
      </Animated.View>
    </View>
    <View style={{gap:7,marginTop:compact?6:small?12:17}}>
      <PracticeAdjacent onPractice={onPractice} placement={practicePosition} theme={t}>
      <PixelKey t={t} label={primaryTitle} onPress={launch} tint={mild} tone="action" compact={compact}
        style={{width:'100%'}} faceStyle={[s.strong,{minHeight:compact?48:small?54:60},
          tightActions&&{justifyContent:'center',paddingHorizontal:8}]}>
        <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.65} maxFontSizeMultiplier={1.25}
          style={{fontSize:tightActions?16:small?17:19,fontWeight:'700',color:t.buttonInk,flexShrink:1}}>{primaryTitle}</Label>
        {!tightActions&&<View pointerEvents="none"><Svg width={26} height={19} viewBox="0 0 26 19">
          <Path fill={t.buttonInk} d="M0 8h20V6h-3V4h-3V2h4v2h3v2h3v2h2v3h-2v2h-3v2h-3v2h-4v-2h3v-2h3v-2H0Z"/>
        </Svg></View>}
      </PixelKey>
      </PracticeAdjacent>
      {other&&<Pressable accessibilityRole="button" accessibilityLabel={other.title} onPress={other.launch}
        style={({pressed})=>[s.other,{width:'100%',justifyContent:'center'},pressed&&pressedText]}>
        <Label adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.25} style={{color:t.accent,flexShrink:1,fontWeight:'600',fontSize:tightActions||small?15:17}}>{other.title}</Label>
        {!tightActions&&<Glyph name="chevron.right" color={t.accent} size={14}/>}
      </Pressable>}
    </View>
    <Street {...{t,bleed,compact,onAbout:p.onAbout}}/>
    {practice&&<Pressable accessibilityRole="button" onPress={()=>onEndPractice(practice)} style={({pressed})=>[s.stop,pressed&&pressedText]}>
      <Label style={{color:t.accent,fontSize:15}}>结束重练</Label>
    </Pressable>}
  </View>;
}
