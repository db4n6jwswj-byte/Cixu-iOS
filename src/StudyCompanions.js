import React,{useMemo,useState} from 'react';
import {Platform,Pressable,StyleSheet,Switch,View,useWindowDimensions} from 'react-native';
import {Action,Glyph,IconButton,Label,SlidePicker,useTheme} from './ui';
import {PanelScroll} from './PanelScroll';
import {feedback} from './feedback';
import {ReminderClock} from './ReminderClock';
import {DeskPreview} from './DeskPreview';
import {clockText,everyDay,horizon,message,workload} from './reminderPlan';
import {recentWords,widgetPayload,widgetRound} from './widgetSnapshot';

function Page({title,onClose,children}){
  const t=useTheme();
  return <View style={{flex:1}}>
    <View style={s.bar}>
      <IconButton name="chevron.left" label="返回" onPress={onClose}/>
      <Label accessibilityRole="header" style={s.title}>{title}</Label>
      <View style={{width:44}}/>
    </View>
    <PanelScroll showsVerticalScrollIndicator={false} contentContainerStyle={[s.page,{paddingBottom:t.bottom+36}]}>
      {children}
    </PanelScroll>
  </View>;
}

function Hint({children,live=false}){
  const t=useTheme();
  return <Label accessibilityLiveRegion={live?'polite':'none'} style={[s.hint,{color:t.muted}]}>{children}</Label>;
}
function Heading({children}){
  return <Label accessibilityRole="header" style={s.heading}>{children}</Label>;
}

function Toggle({label,value,change,disabled=false}){
  const t=useTheme();
  return <View style={s.line}>
    <Label style={{flex:1}}>{label}</Label>
    <Switch accessibilityLabel={label} value={value} disabled={disabled} trackColor={{true:t.accent}}
      onValueChange={v=>{feedback('select');change(v);}}/>
  </View>;
}

function TextButton({title,onPress,icon=undefined}){
  const t=useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={title}
    onPress={()=>{feedback('select');onPress();}} style={({pressed})=>[s.button,pressed&&{opacity:.55}]}>
    {icon&&<Glyph name={icon} size={15} color={t.accent}/>}
    <Label style={{color:t.accent,fontSize:15}}>{title}</Label>
  </Pressable>;
}

const weekdays=['日','一','二','三','四','五','六'];
function scheduleText(status,enabled){
  if(status.permission==='unavailable')return Platform.OS==='web'?'网页仅预览。请在 iPhone 独立版开启通知。':'当前安装包缺少通知模块，请安装新版词序。';
  if(status.permission==='denied')return '系统通知权限未开启。请在 iPhone 设置中允许「词序」发送通知。';
  if(status.permission==='error')return '暂时无法更新系统排程，之前的通知可能仍然有效。';
  if(!enabled)return '按当前词库的剩余任务提醒，学完当天不再打扰。';
  if(status.permission==='saving')return '正在更新提醒…';
  if(!status.next)return '接下来 '+horizon+' 天内，所选时间暂无待办。';
  const date=new Date(status.next);
  return '下次提醒  '+(date.getMonth()+1)+' 月 '+date.getDate()+' 日  '+clockText(date.getHours()*60+date.getMinutes())+
    (status.permission==='quiet'?'  ·  系统静默送达':'');
}

export function ReminderSettings({state,sessions,now,reminders,onClose}){
  const t=useTheme();
  const {settings,status,notice,busy,available,change,toggle,test,retry,system}=reminders;
  const {times,days,word,sound,enabled}=settings;
  const [problem,warn]=useState('');
  const counts=useMemo(()=>workload(state,now),[state,now]);
  const recent=useMemo(()=>word?recentWords(state,widgetRound(sessions),now)[0]:null,[word,state,sessions,now]);
  const sample=message(counts,recent);
  function time(index,value){
    if(times.some((m,i)=>i!==index&&m===value))return warn('两个提醒时间不能相同。');
    warn('');change({times:times.map((m,i)=>index===i?value:m)});
  }
  function select(day){
    const next=days.includes(day)?days.filter(d=>day!==d):[...days,day];
    if(!next.length)return warn('请至少选择一天。要暂停提醒，可以关闭上方开关。');
    warn('');feedback('select');change({days:next});
  }
  return <Page title="背词通知" onClose={onClose}>
    <Toggle label="开启背词通知" value={enabled&&available} change={toggle} disabled={busy||!available}/>
    <Hint live>{scheduleText(status,enabled)}</Hint>
    {['denied','quiet'].includes(status.permission)&&<TextButton title="打开系统设置" onPress={system}/>}
    {status.permission==='error'&&<TextButton title="重新同步通知" onPress={retry}/>}
    <Heading>提醒时间</Heading>
    {times.map((m,i)=><View key={i} style={s.line}>
      <Label>{i?'第二次':'第一次'}</Label>
      {i===1&&<IconButton name="trash" color={t.muted} size={17} label="移除第二次提醒" onPress={()=>{warn('');change({times:[times[0]]});}}/>}
      <View style={{flex:1}}/>
      <ReminderClock label={i?'第二次提醒时间':'第一次提醒时间'} minutes={m} onChange={v=>time(i,v)} t={t}/>
    </View>)}
    {times.length===1&&<TextButton title="再加一个时间" icon="plus"
      onPress={()=>{warn('');change({times:[times[0],times[0]<1080?1200:480]});}}/>}
    <View style={s.week}>
      {everyDay.map(day=>{
        const selected=days.includes(day);
        return <Pressable key={day} accessibilityRole="checkbox" aria-checked={selected} accessibilityState={{checked:selected}}
          accessibilityLabel={'星期'+weekdays[day]} onPress={()=>select(day)}
          style={({pressed})=>[s.day,pressed&&{opacity:.55}]}>
          <View style={[s.chip,{backgroundColor:selected?t.accent:t.soft}]}>
            <Label maxFontSizeMultiplier={1.3} style={{fontSize:15,color:selected?t.buttonInk:t.muted}}>{weekdays[day]}</Label>
          </View>
        </Pressable>;
      })}
    </View>
    {problem?<Label accessibilityRole="alert" style={{color:t.accent,fontSize:14}}>{problem}</Label>:null}
    <Heading>通知内容</Heading>
    <Toggle label="附上已学词和释义" value={word} change={value=>change({word:value})}/>
    <Toggle label="通知声音" value={sound} change={value=>change({sound:value})}/>
    <View style={[s.preview,{backgroundColor:t.soft}]}>
      <View style={s.caption}><Glyph name="bell" size={14} color={t.accent}/>
        <Label style={{fontSize:13,color:t.muted}}>通知预览</Label></View>
      <Label numberOfLines={2} style={{fontWeight:'600',fontSize:17}}>{sample.title}</Label>
      <Label style={{fontSize:15,lineHeight:22}}>{sample.body}</Label>
    </View>
    {word&&<Hint>{recent?'锁屏可能显示单词和释义。轻点词卡查看完整词条。':'当前没有合适的已学词，只发数量提醒。'}</Hint>}
    {available&&enabled&&<Action title="发送测试通知" onPress={test} disabled={busy||status.permission==='denied'} style={{marginTop:14}}/>}
    {notice?<Hint live>{notice}</Hint>:null}
    <View style={{height:12}}/>
    <Hint>按本地时间安排未来 {horizon} 天的提醒。打开词序或学习进度变化时自动更新。长按通知可继续背词或随手刷。</Hint>
  </Page>;
}

const widgetNotes={
  web:'网页仅供预览，桌面小组件需要安装带扩展的 iPhone 版。',
  checking:'正在检查小组件扩展…',
  unavailable:'当前运行环境没有桌面扩展。请打开带扩展的词序独立版。',
  legacy:'当前版本只能同步旧版小组件。请覆盖安装带扩展的新版。',
  stripped:'当前安装包未保留小组件。请用 Cixu.ipa 覆盖安装，选择「保留全部扩展」。',
  ungrouped:'扩展已安装，暂时无法共享进度。请检查签名是否保留了 App Group。',
  error:'进度尚未同步，请解锁 iPhone 后重试。',
  ready:'桌面扩展已安装，可同步本机学习进度。',
};
const sizes=[{id:'small',title:'小号'},{id:'medium',title:'中号'}];
export function DesktopWidgets({state,now,widgets,onClose}){
  const t=useTheme(),{width}=useWindowDimensions();
  const [size,setSize]=useState('small');
  const [response,report]=useState('');
  const [busy,setBusy]=useState(false);
  const medium=size==='medium',narrow=width<371;
  const {status,showWords,refresh,toggle}=widgets;
  const today=useMemo(()=>widgetPayload(state,[],false,now).days[0],[state,now]);
  const sync=async fn=>{
    if(busy)return;
    setBusy(true);report('');
    try{
      const ok=await fn();
      if(ok)report('已请求刷新，桌面显示时间由 iOS 决定。');
    }catch{report('设置未能保存，请重试。');}
    finally{setBusy(false);}
  };
  return <Page title="桌面小组件" onClose={onClose}>
    <SlidePicker value={size} onChange={setSize} accessibilityLabel="小组件尺寸" items={sizes}/>
    <View style={[s.examples,!medium&&s.pair]}>
      <DeskPreview day={today} mail={false} medium={medium} narrow={narrow}/>
      <DeskPreview day={today} mail medium={medium} narrow={narrow}/>
    </View>
    <Label style={s.name}>像素自习桌</Label>
    <Hint>学得越多，小苗越茂盛。{medium?'点新词或复习，直接进入对应队列。':'轻点继续上次学习。'}</Hint>
    <Label style={s.name}>今日随手刷</Label>
    <Hint>信箱收好今天学过的词。{medium?'点「没记牢」可单刷错词。':'轻点翻卡，刷词不计入评分。'}</Hint>
    <Hint>另有今日进度、随身单词和七日足迹。随身单词还支持大号。</Hint>
    <Heading>添加到主屏幕</Heading>
    <Label style={s.help}>长按主屏幕空白处，点「编辑」→「添加小组件」，搜索「词序」，选好样式和尺寸后添加。</Label>
    <Hint live>{widgetNotes[status]}</Hint>
    {status==='ready'&&<>
      <Toggle label="随身单词显示词条" value={showWords} disabled={busy} change={v=>sync(()=>toggle(v))}/>
      {!showWords&&<Hint>桌面隐藏单词及释义，保留学习进度。</Hint>}
    </>}
    {!!refresh&&status!=='legacy'&&status!=='unavailable'&&<TextButton title={busy?'同步中…':status==='ready'?'刷新桌面小组件':'重新检查扩展'}
      icon="arrow.clockwise" onPress={()=>sync(refresh)}/>}
    {response?<Hint live>{response}</Hint>:null}
  </Page>;
}
const s=StyleSheet.create({
  bar:{flexDirection:'row',alignItems:'center',paddingHorizontal:14,paddingVertical:10},
  title:{fontSize:18,fontWeight:'600',flex:1,textAlign:'center'},
  page:{paddingHorizontal:24,paddingTop:6,maxWidth:472,width:'100%',alignSelf:'center'},
  heading:{fontSize:19,fontWeight:'600',marginTop:22,marginBottom:4},
  name:{fontSize:16,fontWeight:'600',marginTop:16},
  hint:{fontSize:14,lineHeight:21,marginTop:5},
  help:{fontSize:15,lineHeight:23,marginVertical:6},
  line:{flexDirection:'row',minHeight:50,alignItems:'center',gap:8},
  button:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',minHeight:44,gap:6},
  week:{flexDirection:'row',marginHorizontal:-4,marginTop:5},
  day:{flex:1,minHeight:46,justifyContent:'center',alignItems:'center'},
  chip:{maxWidth:38,width:'90%',height:36,justifyContent:'center',alignItems:'center',borderRadius:8},
  preview:{padding:16,borderRadius:19,gap:4,marginTop:10,marginBottom:5},
  caption:{flexDirection:'row',alignItems:'center',gap:7,marginBottom:6},
  examples:{gap:12,marginTop:20},
  pair:{flexDirection:'row',justifyContent:'space-between'},
});
