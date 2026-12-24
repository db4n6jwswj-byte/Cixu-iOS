import React,{useState} from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import {Glyph,IconButton,Label,Text,pressedText,useTheme} from './ui';
import {getLetter} from './festivalLetters';
import {feedback} from './feedback';

/** Six words of a festival, each in a sentence. Tapping hides the word. */
export function FestivalLetter({id,at,onClose}) {
  const t=useTheme();
  const [hidden,setHidden]=useState(false);
  const page=getLetter(id,at,hidden);
  return <View style={s.letter}>
    <View style={s.row}>
      <Glyph name="mail" size={18} color={t.accent}/>
      <Label accessibilityRole="header" numberOfLines={1} style={s.title}>{page.title}</Label>
      <Label style={{fontSize:14,color:t.muted}}>{(page.index+1)+' / '+page.total}</Label>
      <IconButton name="xmark" size={14} label="收起小笺" onPress={onClose} style={{marginRight:-14}}/>
    </View>
    <Pressable accessibilityRole="button" accessibilityHint={hidden?'显示单词':'遮住单词，自己想一想'} onPress={()=>{feedback('select');setHidden(!hidden);}}
      style={({pressed})=>[s.page,pressed&&pressedText]}>
      <View style={s.word}>
        <Text accessibilityLanguage="en-US" style={{fontFamily:t.serif,fontSize:28,lineHeight:36,fontWeight:'600',color:t.accent}}>{page.word}</Text>
        <Label style={{flex:1,fontSize:16,color:t.muted}}>{page.pos+' '+page.meaning}</Label>
      </View>
      <Text accessibilityLanguage="en-US" style={{fontFamily:t.serif,fontSize:20,lineHeight:29,color:t.ink}}>
        {page.before}<Text style={{color:t.accent,fontWeight:'600'}}>{page.highlight}</Text>{page.after}
      </Text>
      <Label style={{fontSize:16,lineHeight:24,color:t.muted}}>{page.translation}</Label>
    </Pressable>
  </View>;
}

const s=StyleSheet.create({
  letter:{gap:4},
  row:{flexDirection:'row',alignItems:'center',gap:10},
  title:{flex:1,fontSize:20,lineHeight:28},
  page:{paddingVertical:8,gap:4},
  word:{flexDirection:'row',alignItems:'baseline',gap:12},
});
