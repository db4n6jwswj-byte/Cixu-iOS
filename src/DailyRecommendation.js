import {controlEdge} from './controlSpacing';
import React,{useEffect,useMemo,useRef} from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import {Action,Glyph,IconButton,Label,pressedText,useTheme} from './ui';
import {PanelScroll} from './PanelScroll';
import {readPreference,writePreference} from './preferences';
import {wordOfDay,dailyCard} from './dailyWord';
import {existingWord,exampleDeck} from './exampleWords';
import {status} from './model';
import {feedback} from './feedback';

export function useDailyRecommendation(now) {
  const day=new Date(now).toDateString();
  const past=useRef(null);
  const pick=useMemo(()=>{
    let previous=past.current;
    try {previous=JSON.parse(readPreference('daily-word')||'null')||previous;} catch {}
    return wordOfDay(previous,now);
  },[day]);
  useEffect(()=>{
    past.current=pick;
    try {writePreference('daily-word',JSON.stringify(pick));} catch {}
  },[pick]);
  return useMemo(()=>dailyCard(pick.word),[pick]);
}

// All themes keep their own word, illustration and primary study controls.
// This shared strip sits in the learning area, not in the top-right toolbar.
export function HomePracticeLinks({card,onPractice,onRecommendation}) {
  const t=useTheme();
  return <View style={[s.links,{borderTopColor:t.line}]}>
    <Pressable accessibilityRole="button" accessibilityLabel={'今日推荐 '+card.word+'，'+card.meaning+'，查看和加入练习'}
      onPress={()=>onRecommendation(card)} style={({pressed})=>[s.recommendation,pressed&&pressedText]}>
      <View style={s.grow}>
        <Label style={{fontSize:12,color:t.muted}}>今日推荐</Label>
        <Label numberOfLines={1} adjustsFontSizeToFit style={{fontSize:19,fontFamily:t.serif,fontWeight:'600',color:t.ink}}>{card.word}</Label>
        <Label numberOfLines={1} style={{fontSize:12,color:t.muted}}>{card.meaning}</Label>
      </View>
      <Glyph name="chevron.right" size={14} color={t.accent}/>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="打开练习室" onPress={onPractice}
      style={({pressed})=>[s.practice,{borderLeftColor:t.line},pressed&&pressedText]}>
      <Glyph name="square.grid.2x2" size={21} color={t.accent}/>
      <Label maxFontSizeMultiplier={1.3} style={{fontSize:14,fontWeight:'600',color:t.accent}}>练习</Label>
    </Pressable>
  </View>;
}

export function DailyRecommendation({state,card,onClose,onSpeak,onDetail,onLearn,onPractice,busy,error=''}) {
  const t=useTheme();
  const kept=existingWord(state.cards,card.word,card.word,exampleDeck(state.homeDeck));
  const learned=kept&&status(kept)!=='new';
  const added=kept?.priorityAt!=null;
  return <View style={s.grow}>
    <View style={s.header}>
      <IconButton name="chevron.left" label="返回" glass onPress={onClose}/>
      <Label accessibilityRole="header" style={{fontSize:19,fontWeight:'600'}}>今日推荐</Label>
      <View style={{width:44}}/>
    </View>
    <PanelScroll style={s.grow} contentContainerStyle={[s.body,{paddingBottom:Math.max(24,t.bottom)}]}>
      <Label style={{fontSize:13,color:t.muted,letterSpacing:2}}>WORD OF THE DAY</Label>
      <Label accessibilityLanguage="en-US" style={{fontSize:38,fontFamily:t.serif,fontWeight:'600'}}>{card.word}</Label>
      <Pressable accessibilityRole="button" accessibilityLabel={'朗读 '+card.word} style={s.listen}
        onPress={()=>{feedback('listen');onSpeak(card.word);}}>
        <Label style={{fontSize:17,color:t.muted}}>{card.phonetic}</Label>
        <Glyph name="speaker.wave.2.fill" color={t.accent} size={20}/>
      </Pressable>
      <Label style={{fontSize:22,fontWeight:'600'}}>{card.meaning}</Label>
      <Label accessibilityLanguage="en-US" style={{fontSize:19,fontFamily:t.serif,lineHeight:28,marginTop:10}}>{card.example}</Label>
      <Label style={{fontSize:16,color:t.muted,lineHeight:25}}>{card.examples[0]?.zh}</Label>
      <Action title={learned?'已学习 · 保留原记录':added?'已加入优先学习':'加入学习'} icon={learned||added?'checkmark':'plus'}
        primary disabled={!!busy||!!learned||!!added} onPress={()=>onLearn(card)}/>
      <Action title="加入练习" icon="square.grid.2x2" disabled={!!busy} onPress={()=>onPractice(card)}/>
      <Label style={{fontSize:13,color:t.muted,lineHeight:20}}>加入学习：按正常每日新词名额优先安排。加入练习：只打开独立练习室，不强制加入词库、不创建正式评分或更改复习间隔。</Label>
      {kept&&<Action title="查看完整词条" icon="book" onPress={()=>onDetail(kept)}/>}
      {!!error&&<Label accessibilityRole="alert" style={{fontSize:14,color:t.accent}}>{error}</Label>}
      <Label style={{fontSize:12,color:t.muted}}>词序 · 今日推荐 / CC BY-SA 4.0</Label>
    </PanelScroll>
  </View>;
}

const s=StyleSheet.create({
  links:{width:'100%',maxWidth:520,alignSelf:'center',flexDirection:'row',alignItems:'center',minHeight:66,borderTopWidth:StyleSheet.hairlineWidth,marginTop:6},
  recommendation:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:7,paddingVertical:7,paddingRight:12},
  grow:{flex:1,minWidth:0},
  practice:{minWidth:84,minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,borderLeftWidth:StyleSheet.hairlineWidth,paddingLeft:10},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:60,paddingHorizontal:controlEdge,paddingTop:12},
  body:{paddingHorizontal:24,paddingTop:18,gap:14,maxWidth:620,width:'100%',alignSelf:'center'},
  listen:{flexDirection:'row',alignItems:'center',gap:12,minHeight:44},
});
