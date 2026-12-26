import React,{useMemo,useState} from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import {Label,IconButton,Glyph,pressedText,useTheme} from './ui';
import {PanelScroll} from './PanelScroll';
import {PixelMark} from './StudyPixels';
import {PixelSurface} from './PixelSurface';
import {feedback} from './feedback';
import {reviewAgenda,agendaWeek,shiftDay} from './reviewAgenda';
import {queue} from './model';
import {effectiveDue} from './dailyPolicy';
import {commonMeaning} from './meaningGuide';

const week='日一二三四五六';
const dateName=day=>{
  const d=new Date(day);
  return (d.getMonth()+1)+'月'+d.getDate()+'日';
};
const clock=time=>{
  const d=new Date(time);
  return [d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
};

export function ReviewLink({state,now,onAbout}){
  const t=useTheme();
  const count=useMemo(()=>queue(state,'review',state.homeDeck,now).length,[state.cards,state.homeDeck,now]);
  return <Pressable accessibilityRole="button" accessibilityLabel="复习日历" accessibilityValue={{text:'现在可复习 '+count+' 词'}}
    onPress={()=>onAbout('agenda')} style={({pressed})=>[s.row,{minHeight:48,width:'100%'},pressed&&pressedText]}>
    <PixelMark name="flag" color={t.accent} size={18}/>
    <Label style={{flex:1,fontSize:17,fontWeight:'600'}}>复习日历</Label>
    <Label style={{color:t.muted,fontSize:14,flexShrink:1}}>现在可复习 {count} 词</Label>
    <Glyph name="chevron.right" size={14} color={t.accent}/>
  </Pressable>;
}

export function ReviewAgenda({state,now=Date.now(),onClose,onDetail,memo}){
  const t=useTheme();
  const {today,days,dates,ready}=useMemo(()=>reviewAgenda(state,now),[state.cards,state.homeDeck,now]);
  const [chosen,setChosen]=useState(()=>memo?.day??today);
  const [limit,setLimit]=useState(()=>memo?.limit||30);
  const selected=Math.max(today,chosen);
  const window=agendaWeek(today,selected);
  const rows=days.get(selected)||[];
  const next=dates.find(d=>d>selected);
  const max=Math.max(1,...window.map(day=>days.get(day)?.length||0));
  const select=day=>{
    if(day===selected)return;
    feedback('select');setChosen(day);setLimit(30);
    if(memo){memo.day=day;memo.limit=30;}
  };
  const start=window[0],end=window[6];
  const subtitle=selected===today?'现在可复习 '+ready+' 词'+(rows.length>ready?' · 稍后 '+(rows.length-ready)+' 词':''):
    dateName(selected)+' · '+rows.length+' 词';
  return <View style={{flex:1}} onAccessibilityEscape={onClose}>
    <View style={[s.row,{paddingHorizontal:14,paddingTop:9}]}>
      <IconButton label="返回" name="chevron.left" onPress={onClose} size={18}/>
      <Label accessibilityRole="header" style={{flex:1,textAlign:'center',fontWeight:'600',fontSize:18}}>复习日历</Label>
      <View style={{width:44}}/>
    </View>
    <PanelScroll key={selected} contentContainerStyle={{paddingHorizontal:20,paddingBottom:t.bottom+28,paddingTop:14}}>
      <Label numberOfLines={1} style={{fontSize:14,color:t.muted}}>{state.homeDeck||'全部词库'}</Label>
      <View style={[s.row,{marginVertical:9}]}>
        <Pressable style={[s.row,{flex:1,minHeight:44}]} accessibilityRole="button" accessibilityLabel="回到今天"
          onPress={()=>select(today)}>
          <Label numberOfLines={1} adjustsFontSizeToFit style={{flexShrink:1,fontSize:17,fontWeight:'600'}}>{dateName(start)+' – '+dateName(end)}</Label>
          {start!==today&&<Label style={{color:t.accent,fontSize:13}}>今天</Label>}
        </Pressable>
        <IconButton label="前七天" name="chevron.left" size={14} onPress={()=>select(shiftDay(start,-7))} disabled={start===today}/>
        <IconButton label="后七天" name="chevron.right" size={14} onPress={()=>select(shiftDay(end,1))} disabled={dates[dates.length-1]<=end}/>
      </View>
      <View style={{flexDirection:'row',gap:2}}>
        {window.map(day=>{
          const d=new Date(day),count=days.get(day)?.length||0,active=day===selected;
          const color=active?t.accent:t.ink;
          return <Pressable key={day} accessibilityRole="button" accessibilityLabel={dateName(day)+'，'+count+' 词'}
            accessibilityState={{selected:active}} onPress={()=>select(day)}
            style={({pressed})=>[s.day,pressed&&pressedText]}>
            {active&&<PixelSurface t={t} tone="selection" compact flat/>}
            <Label maxFontSizeMultiplier={1.3} style={{fontSize:13,color:active?color:t.muted}}>{day===today?'今':week[d.getDay()]}</Label>
            <Label maxFontSizeMultiplier={1.3} style={{fontSize:18,color,fontWeight:'600'}}>{d.getDate()}</Label>
            <View style={{height:30,justifyContent:'flex-end'}}>
              <View style={{width:14,backgroundColor:count?t.accent:t.subtle,height:count?Math.max(4,Math.round(count/max*7)*4):2}}/>
            </View>
            <Label numberOfLines={1} adjustsFontSizeToFit style={{fontSize:13,color:count?color:t.muted,fontFamily:t.mono}}>{count}</Label>
          </Pressable>;
        })}
      </View>
      <Label style={{fontWeight:'600',fontSize:19,marginTop:27,marginBottom:8}}>{subtitle}</Label>
      <Label style={{color:t.muted,fontSize:14,lineHeight:21,marginBottom:14}}>按当前计划预计。优先和逾期词列在今天，查看词条不计入复习。</Label>
      {!rows.length&&<Label style={{color:t.muted,marginVertical:16}}>这一天没有安排复习。</Label>}
      {rows.slice(0,limit).map(card=>{
        const stamp=effectiveDue(card.schedule);
        const badge=card.priorityAt!=null?'优先':stamp<today?'逾期':stamp<=now?'到期':clock(stamp);
        return <Pressable key={card.id} accessibilityRole="button" onPress={()=>onDetail(card)}
          style={({pressed})=>[s.row,{paddingVertical:13},pressed&&pressedText]}>
          <View style={{flex:1,gap:5}}>
            <Label style={{fontFamily:t.serif,fontSize:23}}>{card.word}</Label>
            <Label numberOfLines={2} style={{color:t.muted,fontSize:15,lineHeight:21}}>{commonMeaning(card).meaning}</Label>
          </View>
          <Label style={{color:t.accent,fontSize:14}}>{badge}</Label>
          <Glyph name="chevron.right" size={13} color={t.muted}/>
        </Pressable>;
      })}
      {rows.length>limit?<Pressable accessibilityRole="button" style={s.more} onPress={()=>{
        if(memo)memo.limit=limit+30;setLimit(limit+30);
      }}><Label style={{color:t.accent}}>继续查看 · 还剩 {rows.length-limit} 词</Label></Pressable>:
        next!=null&&<Pressable accessibilityRole="button" style={s.more} onPress={()=>select(next)}>
          <Label style={{color:t.accent}}>下次复习 · {dateName(next)}</Label><Glyph name="arrow.right" size={16} color={t.accent}/>
        </Pressable>}
    </PanelScroll>
  </View>;
}
const s=StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:10},
  day:{flex:1,alignItems:'center',paddingVertical:10,gap:7},
  more:{flexDirection:'row',minHeight:52,alignItems:'center',justifyContent:'center',gap:9,marginTop:12},
});
