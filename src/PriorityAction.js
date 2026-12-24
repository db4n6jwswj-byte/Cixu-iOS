import React,{useRef} from 'react';
import {Pressable,Text,Platform,StyleSheet} from 'react-native';
import {useTheme,pressedText} from './ui';

export function canPrioritize(card) {
  return !!card?.id && !card.familiar && card.graduatedAt==null;
}

export function PriorityAction({card,onPriority,busy,compact=false}) {
  const {accent,muted,body}=useTheme();
  const locked=useRef(false);
  if (!onPriority||!canPrioritize(card)) return null;
  const selected=!!card.priorityAt;
  const label=selected?'取消优先学习 ': '优先学习 ';
  async function tap() {
    if (locked.current||busy) return;
    locked.current=true;
    try {await onPriority(card,!selected);}
    finally {locked.current=false;}
  }
  return <Pressable accessibilityRole="button" accessibilityState={{selected,disabled:!!busy}}
    accessibilityLabel={label+card.word}
    accessibilityHint={selected?'恢复原来的学习顺序':card.schedule?'加入下一组复习':'在每日新词名额内优先安排'}
    {...(Platform.OS==='web'?{onMouseDown:e=>e.preventDefault()}:{})}
    disabled={!!busy} onPress={tap}
    style={({pressed})=>[styles.action,compact&&styles.compact,pressed&&pressedText]}>
    {compact&&<Text numberOfLines={1} maxFontSizeMultiplier={1.15}
      style={{fontFamily:body,color:muted,fontSize:11,lineHeight:16}}>已有</Text>}
    <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25}
      style={{fontFamily:body,color:accent,fontWeight:selected?'700':'500',fontSize:compact?13:15}}>
      {selected?(compact?'已优先':'取消优先'):'优先学'}
    </Text>
  </Pressable>;
}
const styles=StyleSheet.create({
  action:{minHeight:44,minWidth:52,alignItems:'center',justifyContent:'center',paddingHorizontal:3},
  compact:{width:52,height:48,gap:1},
});
