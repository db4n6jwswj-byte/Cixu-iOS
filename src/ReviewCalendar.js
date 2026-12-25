import React,{useMemo,useState} from 'react';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {Glyph,IconButton,Label,pressedText,useTheme} from './ui';
import {PixelSurface} from './PixelSurface';
import {SheetBar} from './Room';
import {feedback} from './feedback';
import {previewMeaning} from './libraryData';
import {agendaWeek,reviewAgenda,shiftDay} from './reviewAgenda';

const week='日一二三四五六';
const dateName=day=>{
  const d=new Date(day);
  return (d.getMonth()+1)+'月'+d.getDate()+'日';
};
const clock=time=>{
  const d=new Date(time);
  return [d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
};

/** Which words come back on which day. */
export function ReviewCalendar({state,memo,frame,onDetail}) {
  const t=useTheme();
  // The day it was opened stays "now" until it is closed. The memo outlives a
  // word that is looked at above this page.
  const now=memo.now||=Date.now();
  const {today,days,dates,ready}=useMemo(()=>reviewAgenda(state,now),[state,now]);
  const [chosen,setChosen]=useState(memo.day??today);
  const [limit,setLimit]=useState(memo.limit||30);
  const selected=Math.max(today,chosen);
  const shown=agendaWeek(today,selected);
  const [start]=shown, end=shown[6];
  const rows=days.get(selected)||[];
  const next=dates.find(day=>day>selected);
  const most=Math.max(1,...shown.map(day=>days.get(day)?.length||0));
  function select(day) {
    if (day===selected) return;
    feedback('select');setChosen(day);setLimit(30);
    memo.day=day;memo.limit=30;
  }
  function more() {setLimit(limit+30);memo.limit=limit+30;}
  const later=rows.length-ready;
  const heading=selected!==today?dateName(selected)+' · '+rows.length+' 词':
    ready||!later?'现在要复习 '+ready+' 词'+(later>0?'，稍后还有 '+later+' 词':''):'今天稍后有 '+later+' 词';
  return <View style={s.fill} onAccessibilityEscape={frame.onClose}>
    <SheetBar title={frame.title} onClose={frame.onClose} error={frame.error}/>
    <ScrollView key={selected} style={s.fill} contentContainerStyle={[s.content,{paddingBottom:t.bottom+28}]} contentInsetAdjustmentBehavior="never">
      <View style={s.row}>
        <Label numberOfLines={1} style={s.range}>{dateName(start)+' – '+dateName(end)}</Label>
        <IconButton label="前七天" name="chevron.left" size={14} disabled={start===today} onPress={()=>select(shiftDay(start,-7))}/>
        <IconButton label="后七天" name="chevron.right" size={14} disabled={!(dates[dates.length-1]>end)} onPress={()=>select(shiftDay(end,1))}/>
      </View>
      <View style={s.week}>
        {shown.map(day=>{
          const d=new Date(day), count=days.get(day)?.length||0, active=day===selected;
          return <Pressable key={day} accessibilityRole="button" accessibilityLabel={dateName(day)+'，'+count+' 词'} accessibilityState={{selected:active}}
            onPress={()=>select(day)} style={({pressed})=>[s.day,pressed&&pressedText]}>
            {active?<PixelSurface t={t} compact flat/>:null}
            <Label maxFontSizeMultiplier={1.3} style={{fontSize:12,color:active?t.ink:t.muted}}>{day===today?'今':week[d.getDay()]}</Label>
            <Label maxFontSizeMultiplier={1.3} style={{fontSize:20}}>{d.getDate()}</Label>
            <View style={s.column}>
              <View style={{width:16,backgroundColor:count?t.accent:t.subtle,height:count?Math.max(4,Math.round(count/most*8)*4):2}}/>
            </View>
            <Label numberOfLines={1} maxFontSizeMultiplier={1.2} style={{fontSize:12,color:count?t.ink:t.muted}}>{count}</Label>
          </Pressable>;
        })}
      </View>
      <Label accessibilityRole="header" style={s.heading}>{heading}</Label>
      <Label style={[s.note,{color:t.muted}]}>{(state.homeDeck||'全部词库')+' · 按现在的进度预计'}</Label>
      {rows.slice(0,limit).map(card=>{
        const {due}=card.schedule;
        return <Pressable key={card.id} accessibilityRole="button" onPress={()=>onDetail(card)} style={({pressed})=>[s.row,s.word,pressed&&pressedText]}>
          <View style={s.fill}>
            <Label numberOfLines={1} style={{fontSize:20,lineHeight:28}}>{card.word}</Label>
            <Label numberOfLines={1} style={{fontSize:16,lineHeight:24,color:t.muted}}>{previewMeaning(card.meaning)}</Label>
          </View>
          <Label style={{fontSize:16,color:due<=now||card.priorityAt!=null?t.accent:t.muted}}>
            {card.priorityAt!=null?'优先':due<today?'过期':due<=now?'到时间了':clock(due)}</Label>
          <Glyph name="chevron.right" size={12} color={t.muted}/>
        </Pressable>;
      })}
      {rows.length>limit?<Pressable accessibilityRole="button" style={({pressed})=>[s.more,pressed&&pressedText]} onPress={more}>
        <Label style={{color:t.accent}}>{'再看一些，还有 '+(rows.length-limit)+' 词'}</Label>
      </Pressable>:next!=null?<Pressable accessibilityRole="button" style={({pressed})=>[s.more,pressed&&pressedText]} onPress={()=>select(next)}>
        <Label style={{color:t.accent}}>{'下一次复习在'+dateName(next)}</Label><Glyph name="arrow.right" size={16} color={t.accent}/>
      </Pressable>:null}
    </ScrollView>
  </View>;
}

const s=StyleSheet.create({
  fill:{flex:1},
  content:{paddingHorizontal:20,width:'100%',maxWidth:620,alignSelf:'center'},
  row:{flexDirection:'row',alignItems:'center',gap:8},
  range:{flex:1,fontSize:16},
  week:{flexDirection:'row',gap:2,marginHorizontal:-6},
  day:{flex:1,alignItems:'center',paddingVertical:12,gap:8},
  column:{height:32,justifyContent:'flex-end'},
  heading:{fontSize:20,lineHeight:28,marginTop:24},
  note:{fontSize:16,lineHeight:24,marginTop:4,marginBottom:12},
  word:{paddingVertical:10,gap:12},
  more:{flexDirection:'row',minHeight:52,alignItems:'center',justifyContent:'center',gap:9,marginTop:8},
});
