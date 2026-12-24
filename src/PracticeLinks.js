import React from 'react';
import {Pressable,View,StyleSheet,useWindowDimensions} from 'react-native';
import {Label,pressedText} from './ui';
import {Print} from './PracticeMark';

// The same ink marks reappear on the postcard, record and open book.
// The actions belong to the filtered list. A tap captures that exact list.
function Inline({t,index,title,action,label}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label}
    style={({pressed})=>[s.link,pressed&&pressedText]} onPress={action}>
    <Print index={index} size={22} color={t.accent}/>
    <Label style={[s.text,{color:t.accent}]}>{title}</Label>
  </Pressable>;
}
export function TodayLink({t,onDaily}) {
  return <Inline t={t} index={0} title="今日随手刷" label="今日随手刷" action={()=>onDaily()}/>;
}
export function LibraryLinks({t,cards,onDrill}) {
  const {width,fontScale}=useWindowDimensions();
  if(!cards.length)return null;
  const tight=(width-42)/fontScale<300;
  const context=cards.some(card=>!!(card.example||card.examples?.length||card.inNotebook||card.id?.startsWith('book-')));
  return <View style={[s.line,{columnGap:tight?11:19}]}>
    <Label style={{fontSize:13,color:t.muted,fontVariant:['tabular-nums']}}>{cards.length.toLocaleString()} 词</Label>
    <View style={s.space}/>
    {context&&<Inline t={t} index={2} title={tight?'选词':'语境选词'} label="用筛选结果练语境选词"
      action={()=>onDrill('context',cards)}/>}
    <Inline t={t} index={4} title={tight?'听写':'听音拼写'} label="用筛选结果练听音拼写"
      action={()=>onDrill('dictation',cards)}/>
  </View>;
}
const s=StyleSheet.create({
  link:{minHeight:44,flexDirection:'row',alignItems:'center',gap:6},
  line:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',minHeight:45},
  space:{flex:1},text:{fontSize:14,fontWeight:'500'},
});
