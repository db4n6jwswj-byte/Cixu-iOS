import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {Glass, Glyph, IconButton, Label, pressedText, useTheme, Text} from './ui';
import {RoomBar} from './Room';
import {feedback} from './feedback';
import {readPreference, writePreference} from './preferences';
import {lookup} from './dictionary';
import {listening} from './listening';
import {stopVoice} from './pronunciation';
import {useBack} from './back';
import {useNativeDriver} from './Strip';
import {VerdantiaArt} from './VerdantiaArt';
import {bookmark, notes, noteIndex, stops, turn} from './verdantiaNotes';

function savedWord() {
  try {return readPreference(bookmark);} catch {return null;}
}

function Pin({index,selected,select}) {
  const t=useTheme();
  const {x,y,place}=stops[index], size=selected?32:26;
  return <Pressable accessibilityRole="button" accessibilityLabel={(index+1)+'，'+place} accessibilityState={{selected}} onPress={select}
    style={({pressed})=>[styles.pin,{left:/** @type {any} */ (x*100+'%'),top:/** @type {any} */ (y*100+'%')},pressed&&{transform:[{scale:.9}]}]}>
    <Glass radius={size/2} style={{width:size,height:size,justifyContent:'center',alignItems:'center'}}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill,{borderRadius:size/2,backgroundColor:selected?t.accent:t.paper+'cc'}]}/>
      <Text allowFontScaling={false} style={{fontSize:selected?17:14,fontWeight:'700',color:selected?t.buttonInk:t.ink}}>{index+1}</Text>
    </Glass>
    <View pointerEvents="none" style={{height:5,width:2,backgroundColor:selected?t.accent:t.paper}}/>
  </Pressable>;
}

/** A picture of a city with five places in it, and three words at each. */
export function VerdantiaWalk({state,onSpeak,onHome,onDetail,active}) {
  const t=useTheme();
  const {height,fontScale}=useWindowDimensions();
  const small=height<725||fontScale>1.2;
  const moving=active&&!t.lessMotion&&!t.reader&&!t.reduceGlass;
  const [index,setIndex]=useState(()=>noteIndex(savedWord()));
  const [pending,setPending]=useState(false);
  const request=useRef(0), shown=useRef(index);
  const fade=useRef(new Animated.Value(1)).current;
  const note=notes[index], [before,after]=note.en.split(note.word);
  function quiet() {request.current++;setPending(false);stopVoice();}
  useEffect(()=>{if (!active) quiet();},[active]);
  useEffect(()=>()=>{request.current++;stopVoice();},[]);
  const go=action=>{quiet();setIndex(old=>turn(old,action));};
  useLayoutEffect(()=>{
    if (shown.current===index) return;
    shown.current=index;
    try {writePreference(bookmark,note.word);} catch {}
    feedback('select');
    if (t.reader) AccessibilityInfo.announceForAccessibility(note.place+'，'+note.word+'，'+note.meaning);
    if (!moving) return;
    fade.setValue(.3);
    Animated.timing(fade,{toValue:1,duration:220,easing:Easing.out(Easing.cubic),useNativeDriver}).start();
  },[index,note,moving,fade,t.reader]);
  async function detail() {
    if (pending) return;
    quiet();feedback('select');setPending(true);
    const id=request.current;
    const found=await lookup(note.word,state.cards).catch(()=>null);
    if (id!==request.current) return;
    setPending(false);
    onDetail(found||{word:note.word,phonetic:note.ipa,meaning:note.meaning,example:note.en,translation:note.zh,dictionary:true});
  }
  const close=()=>{quiet();onHome();};
  useBack(true,close);
  return <View style={styles.fill} onAccessibilityEscape={close}>
    <RoomBar title={'漫游绿茵地　'+(index+1)+' / '+notes.length} label="关闭漫游" onClose={close}/>
    <ScrollView style={styles.fill} contentInsetAdjustmentBehavior="never" bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={[styles.plate,{boxShadow:t.shadow}]}>
        <View style={styles.picture}><VerdantiaArt dark={t.dark} active={moving}/></View>
        {stops.map(({place},stop)=><Pin key={place} index={stop} selected={stop===note.stop} select={()=>go({stop})}/>)}
      </View>
      <Animated.View style={[styles.note,{opacity:fade,transform:[{translateY:fade.interpolate({inputRange:[0,1],outputRange:[8,0]})}]}]}>
        <Label style={{fontSize:15,color:t.accent,fontWeight:'600'}}>{note.place}</Label>
        <View style={styles.row}>
          <Label numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" accessibilityLanguage="en-GB"
            style={{fontFamily:t.serif,fontWeight:'700',letterSpacing:-.8,fontSize:small?38:46,flexShrink:1}}>{note.word}</Label>
          <Pressable accessibilityRole="button" accessibilityLabel="听发音" {...listening(note.word,onSpeak)} style={({pressed})=>[styles.listen,pressed&&pressedText]}>
            <Glyph name="speaker.wave.2.fill" size={22} color={t.accent}/></Pressable>
        </View>
        <Label style={{fontSize:17,color:t.muted}}>{note.ipa}{'　'}<Text style={{fontFamily:t.body,color:t.ink,fontWeight:'600'}}>{note.meaning}</Text></Label>
        <Pressable accessibilityRole="button" {...listening(note.en,onSpeak)} style={({pressed})=>[{gap:6,marginTop:small?14:22},pressed&&pressedText]}>
          <Label accessibilityLanguage="en-GB" style={{fontFamily:t.serif,fontSize:small?20:23,lineHeight:small?28:32}}>
            {before}<Text style={{color:t.accent,fontWeight:'700'}}>{note.word}</Text>{after}</Label>
          <Label style={{fontSize:16,color:t.muted,lineHeight:24}}>{note.zh}</Label>
        </Pressable>
      </Animated.View>
    </ScrollView>
    <View style={[styles.row,styles.bar,{paddingBottom:Math.max(8,t.bottom)}]}>
      <IconButton glass label="上一个" name="chevron.left" onPress={()=>go({by:-1})}/>
      <Pressable accessibilityRole="button" disabled={pending} onPress={detail} style={({pressed})=>[styles.listen,{width:120},pressed&&pressedText]}>
        <Label style={{color:t.accent,fontSize:16}}>查看词条</Label></Pressable>
      <IconButton glass label="下一个" name="chevron.right" onPress={()=>go({by:1})}/>
    </View>
  </View>;
}

const styles=StyleSheet.create({
  fill:{flex:1},
  content:{flexGrow:1,width:'100%',maxWidth:620,alignSelf:'center',paddingHorizontal:16,paddingTop:8},
  plate:{width:'100%',aspectRatio:1.5,borderRadius:24,borderCurve:'continuous'},
  picture:{...StyleSheet.absoluteFill,borderRadius:24,borderCurve:'continuous',overflow:'hidden'},
  pin:{position:'absolute',width:44,height:44,marginLeft:-22,marginTop:-40,justifyContent:'flex-end',alignItems:'center',paddingBottom:4},
  note:{flexGrow:1,justifyContent:'center',gap:3,paddingHorizontal:8,paddingVertical:18},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  listen:{width:44,height:44,justifyContent:'center',alignItems:'center'},
  bar:{width:'100%',maxWidth:620,alignSelf:'center',paddingHorizontal:24},
});
