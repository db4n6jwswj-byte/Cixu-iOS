import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Keyboard,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,TextInput,View,useWindowDimensions} from 'react-native';
import {Print} from './PracticeMark';
import {useTheme,Glyph,IconButton,pressedText,Action,Label,WithAccent,Glass} from './ui';
import {feedback} from './feedback';
import {readPreference,writePreference} from './preferences';
import {stopVoice} from './pronunciation';
import {makeRound,sources,answerMatches,revisedMisses,resumePractice,readMistakes} from './practiceDesk';
import {guideFor} from './readingGuide';
import {PhrasePractice} from './PhrasePractice';
import {Definition} from './StudyReading';
import {StudioStage,StudioLight,StudioObject,studioInk} from './StudioStage';
import {modes,restorePool} from './studioWheel';

const twisters=[
  ['Six shy sailors share a silver ship.','六名腼腆的水手共乘一艘银色的船。','s / sh'],
  ['Rory rolled a little red reel along the rail.','罗里沿着栏杆滚动一个红色的小线轴。','r / l'],
  ['Three thin threads slipped through thick cloth.','三根细线穿过了厚布。','th / t'],
  ['Five vivid violets filled the valley.','五朵鲜艳的紫罗兰点亮了山谷。','f / v'],
];
const driver=Platform.OS!=='web';
function Head({onClose,title}) {
  return <View style={s.bar}>
    <IconButton name="chevron.left" label="返回" glass onPress={onClose} size={18}/>
    <Label accessibilityRole="header" style={{fontSize:17,fontWeight:'600'}}>{title}</Label>
    <View style={{width:44}}/>
  </View>;
}
function Link({label,press,selected=false,color,disabled=false}) {
  return <Pressable accessibilityRole="button" accessibilityState={{selected,disabled}} disabled={disabled}
    onPress={press} style={({pressed})=>[s.link,{opacity:disabled?.4:pressed?.55:1}]}>
    <Label style={{fontSize:16,fontWeight:selected?'700':'400',color}}>{label}</Label>
    {selected&&<View style={{height:2,backgroundColor:color,marginTop:3,borderRadius:1}}/>}
  </Pressable>;
}
function Reveal({children}) {
  const t=useTheme();
  const val=useRef(new Animated.Value(t.lessMotion?1:0)).current;
  useEffect(()=>{
    if(t.lessMotion){val.setValue(1);return;}
    const ani=Animated.timing(val,{toValue:1,duration:300,easing:Easing.out(Easing.cubic),useNativeDriver:driver});
    ani.start();return ()=>ani.stop();
  },[val,t.lessMotion]);
  return <Animated.View style={{opacity:val,transform:[{translateY:val.interpolate({inputRange:[0,1],outputRange:[12,0]})}]}}>{children}</Animated.View>;
}
function StudioTitle({children}) {
  return <Label accessibilityRole="header" style={{fontSize:28,lineHeight:38,fontWeight:'700',marginTop:10}}>{children}</Label>;
}
function Choices({items,answer,color}){
  const t=useTheme();
  const {width,fontScale}=useWindowDimensions();
  // Never truncate or split a long answer just to fit two columns.
  const wide=(Math.min(width,620)-58)/2;
  const pair=items.length%2===0&&items.every(word=>Array.from(word).reduce((w,c)=>
    w+(/[iljtfr]/.test(c)?6:/[mwA-Z]/.test(c)?16:10),0)*fontScale<wide-26);
  return <View style={{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:12}}>
    {items.map((word,i)=><Pressable key={word} accessibilityRole="button" accessibilityLabel={word} onPress={()=>answer(word)}
      style={({pressed})=>[s.option,{width:pair?'48%':'100%',flexDirection:pair?'column':'row',
        alignItems:pair?'flex-start':'center',gap:pair?6:14,backgroundColor:pressed?t.pressed:t.dark?'#F0F6FF12':'#FFFFFFAB'}]}>
      <Label style={{color,fontSize:13,fontWeight:'700'}}>{'ABCD'[i]}</Label>
      <Label style={{fontSize:19,fontWeight:'500',flexShrink:1}}>{word}</Label>
    </Pressable>)}
  </View>;
}
function Listening({playing,listen,repeat}){
  const t=useTheme();
  const normal=playing==='1'?'停止':repeat?'开始跟读':'再听一次';
  const slow=playing==='0.75'?'停止慢放':'慢放 0.75×';
  return <Glass radius={27} style={[s.transport,{marginTop:12,marginBottom:12}]}>
    <Pressable accessibilityRole="button" accessibilityLabel={normal} onPress={()=>listen(1)}
      style={({pressed})=>[s.audioButton,pressed&&pressedText]}>
      {playing==='1'?<View style={{width:13,height:13,borderRadius:3,backgroundColor:t.accent}}/>:
        <Glyph name="speaker.wave.2" color={t.accent} size={18}/>}
      <Label style={{fontSize:15,color:t.accent,fontWeight:'600'}}>{normal}</Label>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={slow} onPress={()=>listen(.75)}
      style={({pressed})=>[{minHeight:50,paddingHorizontal:14,justifyContent:'center'},pressed&&pressedText]}>
      <Label style={{fontSize:15,fontWeight:'500',color:playing==='0.75'?t.accent:t.ink}}>{slow}</Label>
    </Pressable>
  </Glass>;
}
function Run({session,onBack,onFinish,onSpeak,onDetail,record,color,showTwister,warning,origin=''}) {
  const t=useTheme();
  const {height,fontScale}=useWindowDimensions();
  const [pos,setPos]=useState(session.pos);
  const [result,setResult]=useState(session.result);
  const [typed,setTyped]=useState(session.typed||'');
  const [playing,setPlaying]=useState('');
  const [step,setStep]=useState(-1);
  const scroll=useRef(null),job=useRef(0),gate=useRef(0);
  const {questions,mode}=session;
  const q=questions[pos];
  const repeat=mode==='repeat', dict=mode==='dictation';
  const single=origin==='detail';
  const shelf=origin==='library';
  const title=modes.find(a=>a.id===mode).name;
  function stop(){job.current++;stopVoice();setPlaying('');setStep(-1);}
  async function listen(speed=1,manual=true){
    if(manual)feedback('listen');
    if(playing===String(speed)){stop();return;}
    const id=++job.current;
    setPlaying(String(speed));
    const text=repeat?[q.answer,q.line]:q.answer;
    await onSpeak(text,{rate:speed,repeat:repeat?2:1,gapMs:repeat?1650:0,
      onStep:(i,n)=>{if(job.current===id)setStep(i+2*n);}});
    if(id===job.current){setPlaying('');setStep(-1);}
  }
  useEffect(()=>{
    scroll.current?.scrollTo({y:0,animated:false});
    const id=job.current;
    const timer=(dict||single)&&q&&!session.result?setTimeout(()=>{
      if(id===job.current&&!session.result)listen(1,false);
    },420):null;
    return ()=>{clearTimeout(timer);job.current++;stopVoice();};
  },[pos]);
  function answer(value){
    if(session.result||session.pos!==pos||!q)return;
    Keyboard.dismiss();stop();
    if(single){feedback('complete');onBack();return;}
    const ok=repeat||answerMatches(q.answer,value);
    session.result={ok,value};
    session.trials.push({card:q.card,ok});
    if(!repeat)record(q.card,ok);
    setResult(session.result);gate.current=Date.now()+360;
    feedback(ok?'know':'miss');
  }
  function next(){
    if(!session.result||session.pos!==pos||Date.now()<gate.current)return;
    stop();
    session.result=null;session.pos++;session.typed='';
    setTyped('');setPos(session.pos);setResult(null);
    feedback(session.pos===questions.length?'complete':'next');
  }
  const misses=session.trials.filter(v=>!v.ok);
  const best=!misses.length&&!repeat&&questions.length>=5;
  const label=!q?'本轮小结':title;
  return <>
    <Head title={label} onClose={onBack}/>
    {!!warning&&<Label accessibilityRole="alert" style={[s.help,{paddingHorizontal:24,color:t.muted}]}>{warning}</Label>}
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView style={s.flex} ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.pad,{paddingBottom:Math.max(44,t.bottom+20)}]}>
        {q?<View key={pos}>
          <View style={[s.between,{marginBottom:28}]}>
            <Label style={{fontSize:15,color,fontVariant:['tabular-nums']}}>{String(pos+1).padStart(2,'0')+'  /  '+questions.length}</Label>
            <View style={{flex:1,flexDirection:'row',gap:3,marginLeft:28}}>
              {questions.map((x,i)=><View key={x.card.id} style={{flex:1,backgroundColor:i<pos?(session.trials[i].ok?color:t.muted):i===pos?color:t.subtle,height:i===pos?6:3,borderRadius:3}}/>)}
            </View>
          </View>
          {dict||repeat?<View style={{alignItems:'center'}}>
            {dict?<StudioObject mode="dictation" size={136}/>:<>
              {!single&&!result&&height/fontScale>680&&q.line.length<160&&<StudioObject mode="repeat" size={88}/>}
              <Label style={{fontSize:29,color:step%2===0?color:t.ink,fontWeight:'600'}}>{q.answer}</Label>
              <Label style={[s.line,{color:step%2===1?color:t.ink}]}>{q.line}</Label>
              {!!q.translation&&<Label style={[s.help,{alignSelf:'stretch',color:t.muted,marginBottom:6}]}>{q.translation}</Label>}
            </>}
            <Listening {...{playing,listen,repeat}}/>
            <Label style={[s.help,{color:t.muted}]}>{repeat?(step>=0?'第 '+(1+Math.floor(step/2))+' 遍 · '+(step%2?'例句':'单词'):'听两遍，利用间隔跟读'):'按读音写出单词'}</Label>
          </View>:<>
            <Label style={[s.help,{color}]}>{mode==='pairs'?'补全搭配':'读句子'}，{q.choices?'选择':'填写'}空缺词的原形</Label>
            <Label style={s.line}>{result?q.line:q.prompt.split(/(______)/g).map((part,i)=>part==='______'?
              <Label key={i} style={{color,fontSize:23,fontWeight:'700'}}>{part}</Label>:part)}</Label>
          </>}
          {!repeat&&(mode==='pairs'||result)&&!!q.translation&&<Label style={[s.help,{color:t.muted,marginBottom:12}]}>{q.translation}</Label>}
          {!repeat&&!result&&!q.choices&&<TextInput accessibilityLabel="填写单词" autoCorrect={false} spellCheck={false} autoCapitalize="none"
            value={typed} onChangeText={v=>{session.typed=v;setTyped(v);}} onSubmitEditing={()=>typed.trim()&&answer(typed)} placeholderTextColor={t.muted}
            placeholder="输入英文" returnKeyType="done" style={[s.input,{color:t.ink,borderColor:color}]}/>}
          {!result&&q.choices&&<Reveal><Choices items={q.choices} {...{answer,color}}/></Reveal>}
          {result?<Reveal>
            <View accessibilityLiveRegion="polite" style={{marginTop:20}}>
              {!repeat&&<Label style={{color,fontSize:17,fontWeight:'600'}}>{result.ok?'答对了':result.value?'你填的是 '+result.value:'这次先看答案'}</Label>}
              {!repeat&&<Label selectable style={{fontSize:30,fontWeight:'600',marginTop:7}}>{q.answer}</Label>}
              <Definition card={q.card} compact detail={false}/>
              {!!guideFor(q.answer)&&<Label style={[s.help,{color:t.muted,marginTop:10}]}>{guideFor(q.answer).note}</Label>}
              <View style={s.wrap}><Link label="完整词条" press={()=>{stop();onDetail(q.card);}} color={color}/>
                <Link label="听读音" press={()=>{stop();feedback('listen');onSpeak(q.answer);}} color={color}/></View>
              <Action title={pos===questions.length-1?'完成本轮':'下一题'} primary onPress={next}/>
            </View>
          </Reveal>:<View style={{marginTop:20}}>
            {!q.choices&&<Action title={repeat?'跟读完成':'核对拼写'} primary disabled={!repeat&&!typed.trim()} onPress={()=>answer(typed)}/>}
            {!repeat&&<Link label="看答案" press={()=>answer('')} color={t.muted}/>}
          </View>}
        </View>:<Reveal>
          <StudioObject mode={mode} size={102}/>
          <StudioTitle>{repeat?'跟读完成':best?'满分！':(questions.length-misses.length)+' / '+questions.length+' 正确'}</StudioTitle>
          <Label style={[s.help,{color:t.muted,marginVertical:12}]}>这一轮只作练习，不改变学习记录。</Label>
          {best&&<Link label="拆开满分礼物" color={color} press={showTwister}/>}
          {!!misses.length&&<Action title={'只重练错词 · '+misses.length} primary onPress={()=>onFinish(misses.map(m=>m.card))}/>}
          {session.trials.map(({card,ok})=><Pressable key={card.id} accessibilityRole="button" onPress={()=>onDetail(card)}
            style={({pressed})=>[s.choice,{borderBottomColor:t.line},pressed&&pressedText]}>
            <Label style={{color:ok?color:t.muted,fontSize:15}}>{ok?'✓':'重练'}</Label>
            <Label style={{fontSize:19,flex:1}}>{card.word}</Label><Glyph name="chevron.right" size={14}/>
          </Pressable>)}
          {shelf&&<Action style={{marginTop:20}} primary title="再练一组" onPress={()=>onFinish()}/>}
          <Action style={{marginTop:20}} title={shelf?'返回词库':'回练习室'} onPress={onBack}/>
        </Reveal>}
      </ScrollView>
    </KeyboardAvoidingView>
  </>;
}

export function WordPractice({mode,card,row,onSpeak,onClose}) {
  const t=useTheme();
  const color=studioInk(mode==='repeat'?'repeat':'pairs',t.dark);
  const session=useMemo(()=>mode==='repeat'?{mode,pos:0,result:null,trials:[],
    questions:[{card,answer:card.word,line:row.en,translation:row.zh}]}:null,[mode,card,row]);
  return <WithAccent accent={color}><View style={s.flex}>
    <StudioLight dark={t.dark} index={mode==='repeat'?3:1}/>
    {session?<Run {...{session,onSpeak,color}} origin="detail" onBack={onClose}
      onFinish={null} onDetail={null} record={null} showTwister={null} warning=""/>:<>
      <Head title="搭配拼合" onClose={onClose}/>
      <PhrasePractice {...{card,color,onClose}}/>
    </>}
  </View></WithAccent>;
}
export function Studio({state,memo,onClose,onSpeak,onDetail,onOpen}) {
  const t=useTheme();
  const [mode,setMode]=useState(memo.mode||'context');
  const [requested,setPool]=useState(memo.pool||'all');
  const [size,setSize]=useState(memo.size||5);
  const [store,setStore]=useState(()=>memo.store||readMistakes(readPreference));
  const missed=store.items;
  const [session,setSession]=useState(()=>resumePractice(memo.session,state.cards,state.homeDeck));
  const [error,setError]=useState(memo.session&&!session?'这组单词已更改，请重新出题。':'');
  useEffect(()=>{memo.session=session;},[memo,session]);
  const warning=store.blocked?'暂时无法读取错词。本次练习不会覆盖原记录。':store.pending?'错词暂未保存，退出练习室前可重试。':'';
  const [twist,twistTo]=useState(-1);
  const knocks=useRef([]);
  const shelf=memo.source==='library';
  const groups=useMemo(()=>shelf?null:sources(state,missed),[state,missed,shelf]);
  const pool=restorePool(groups,requested);
  const color=studioInk(mode,t.dark);
  // Returning after the last mistake is corrected leaves the missed pool empty.
  useEffect(()=>{
    if(!shelf&&!session&&requested!==pool)setPool(memo.pool=pool);
  },[memo,requested,pool,shelf,session]);
  function record(card,ok){
    persist(revisedMisses(missed,card,ok));
  }
  function persist(items){
    let pending=false;
    if(!store.blocked){
      try{writePreference('studioErrors',JSON.stringify(items));}catch{pending=true;}
    }
    setStore(memo.store={items,blocked:store.blocked,pending});
  }
  function choose(m){
    if(m==='daily'||m==='atlas'){
      const card=groups.priority[0]||groups.learned.at(-1)||groups.all[0];
      if(m==='atlas'&&!card){setError('请先添加一个单词');return;}
      onOpen(m,card);return;
    }
    setError('');setMode(memo.mode=m);
  }
  function start(retry){
    const selected=shelf&&!retry?new Set(memo.ids):null;
    const cards=retry||(shelf?state.cards.filter(card=>selected.has(card.id)):groups[pool]);
    const questions=makeRound(cards,mode,retry?.length||size);
    if(!questions.length){setError('这组词缺少合适的材料，换一个范围试试。');return;}
    feedback('start');setError('');
    setSession(memo.session={mode,questions,pos:0,trials:[],result:null,run:(memo.session?.run||0)+1});
  }
  function back(){
    stopVoice();feedback('select');setError('');
    if(shelf){onClose();return;}
    if(session)setSession(memo.session=null);
    else onClose();
  }
  function bonus(){
    feedback('complete');twistTo(0);
  }
  function tapTitle(){
    const n=Date.now();
    knocks.current=knocks.current.filter(time=>n-time<2400).concat(n);
    if(knocks.current.length>=5){knocks.current=[];bonus();}
  }
  return <View style={s.flex}>
    {(session||shelf)&&<StudioLight dark={t.dark} index={modes.findIndex(m=>m.id===mode)}/>}
    {twist>=0?<View style={[s.flex,{backgroundColor:'#152D41'}]}>
      <ScrollView contentContainerStyle={[s.pad,{paddingTop:30}]}>
        <Link label="返回" press={()=>{stopVoice();twistTo(-1);}} color="#F5DCB4"/>
        <Print index={5} color="#F1B961" size={90}/>
        <Label style={{color:'#F5DCB4',fontSize:16,letterSpacing:3}}>绕口令电台　{twisters[twist][2]}</Label>
        <Reveal key={twist}><Label style={[s.line,{color:'white',fontSize:31,lineHeight:41}]}>{twisters[twist][0]}</Label>
          <Label style={[s.help,{color:'#E2DFD5'}]}>{twisters[twist][1]}</Label></Reveal>
        <View style={s.wrap}><Link color="#F5DCB4" label="从慢到快" press={()=>onSpeak([.72,1,1.18].map(rate=>({rate,text:twisters[twist][0]})),{gapMs:1350})}/>
          <Link color="#F5DCB4" label="停止" press={stopVoice}/>
          <Link color="#F5DCB4" label="换一条" press={()=>{stopVoice();feedback('detent');twistTo((twist+1)%twisters.length);}}/></View>
      </ScrollView>
    </View>:session?<WithAccent accent={color}>
      <Run key={session.run} {...{session,onSpeak,onDetail,record,color}} origin={memo.source} warning={warning||error} onBack={back} onFinish={start} showTwister={bonus}/>
    </WithAccent>:shelf?<>
      <Head title="词库练习" onClose={back}/>
      <View style={s.pad}><Label>{error||'筛选到的词已更改，请重新选择。'}</Label></View>
    </>:<StudioStage {...{mode,groups,pool,size,choose,back,tapTitle,warning,error}} deck={state.homeDeck}
      start={()=>start()} setPool={id=>{feedback('detent');setError('');setPool(memo.pool=id);}}
      setSize={n=>{if(size!==n)feedback('detent');setSize(memo.size=n);}}
      retry={store.pending?()=>persist(missed):null}/>}
  </View>;
}
const s=StyleSheet.create({
  flex:{flex:1},bar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12,paddingTop:12,minHeight:60},
  pad:{paddingHorizontal:24,paddingTop:17,maxWidth:620,alignSelf:'center',width:'100%'},
  link:{minHeight:48,justifyContent:'center',alignSelf:'flex-start'},
  wrap:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',columnGap:24,marginTop:10},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  option:{borderRadius:18,borderCurve:'continuous',justifyContent:'flex-start',padding:13,minHeight:54,flexGrow:1},
  transport:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',alignItems:'center'},
  audioButton:{flexDirection:'row',justifyContent:'center',alignItems:'center',minHeight:50,gap:7,paddingHorizontal:14},
  choice:{minHeight:58,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:16,borderBottomWidth:StyleSheet.hairlineWidth},
  help:{fontSize:16,lineHeight:25},line:{fontSize:23,fontWeight:'500',letterSpacing:-.35,lineHeight:33,marginVertical:16},
  input:{marginVertical:12,minHeight:56,fontSize:22,borderBottomWidth:1.5},
});
