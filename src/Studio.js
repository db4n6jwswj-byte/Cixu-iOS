import {controlEdge} from './controlSpacing';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Animated,Easing,Keyboard,KeyboardAvoidingView,Platform,Pressable,StyleSheet,TextInput,View,useWindowDimensions} from 'react-native';
import {PanelScroll} from './PanelScroll';
import Svg,{Path} from 'react-native-svg';
import {Print} from './PracticeMark';
import {PixelKey} from './PixelKey';
import {useTheme,Glyph,IconButton,pressedText,Action,Label,WithAccent,Glass} from './ui';
import {feedback} from './feedback';
import {readPreference,writePreference} from './preferences';
import {stopVoice} from './pronunciation';
import {makeRound,retryRound,sources,answerMatches,resumePractice,readMistakes,priorityIds} from './practiceDesk';
import {studyKinds,previewCounts,sourceHint} from './practicePreview';
import {localDay} from './dayCardsData';
import {guideFor} from './readingGuide';
import {PhrasePractice} from './PhrasePractice';
import {Definition} from './StudyReading';
import {StudioStage,StudioLight,StudioObject,studioInk} from './StudioStage';
import {modes,restorePool} from './studioWheel';
import {familyFor,formatFor,isOral,isGap,solution,preferredFormat,rememberFormat} from './practiceFormats';
import {formNote,recallMeaning,sentenceParts} from './practicePrompts';
import {assess,compareSpelling,spellingCue,recap} from './spellingReview';
import {commonMeaning} from './meaningGuide';
import {PracticePage} from './PracticePage';
import {practiceScope,readPracticeRecord,persistPracticeSession,archiveInvalidPractice,syncPracticeMistakes,archiveInvalidMistakes} from './practicePagePolicy';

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
// The shoot rises from the spine in three pixel steps, once per round.
// Everything is rendered at an integer multiple of the 28 × 24 grid.
function BookSprout({unit}){
  const t=useTheme();
  const value=useRef(new Animated.Value(t.lessMotion?1:0)).current;
  useEffect(()=>{
    if(t.lessMotion){value.setValue(1);return;}
    const motion=Animated.timing(value,{toValue:1,duration:680,easing:Easing.linear,useNativeDriver:driver,isInteraction:false});
    motion.start();return ()=>motion.stop();
  },[value,t.lessMotion]);
  const w=28*unit,h=24*unit;
  const shift=value.interpolate({inputRange:[0,.15,.151,.29,.291,.43,.431,1],outputRange:[6,6,4,4,2,2,0,0].map(x=>x*unit)});
  const sparkle=value.interpolate({inputRange:[0,.5,.501,.66,.661,.79,.791,1],outputRange:[0,0,1,1,.3,.3,1,1]});
  return <View pointerEvents="none" accessible={false} style={{width:w,height:h}}>
    <Animated.View style={[StyleSheet.absoluteFill,{transform:[{translateY:shift}]}]}>
      <Svg width={w} height={h} viewBox="0 0 28 24" accessible={false}>
        <Path fill={t.dark?'#6BDCB2':'#21785B'} d="M5 2h5v1h2v2h2v2h1V5h2V4h5v3h-2v2h-4v1h-1v5h-2V9H9V8H7V6H5z"/>
        <Path fill={t.dark?'#BAF9CD':'#77C792'} d="M6 3h3v1h2v1H8V4H6zM17 6h2V5h2v1h-2v1h-2z"/>
      </Svg>
    </Animated.View>
    <Svg width={w} height={h} viewBox="0 0 28 24" accessible={false}>
      <Path fill={t.dark?'#3A9988':'#1D5951'} d="M1 12h3v-2h7v1h2v1h2v-1h2v-1h7v2h3v10H16v1h-4v-1H1z"/>
      <Path fill="#DEA967" d="M3 12h10v9h-2v-1H3zM15 12h10v8h-8v1h-2z"/>
      <Path fill="#FFF2D5" d="M3 12h2v-1h6v1h2v8h-2v-1H3zM15 12h2v-1h6v1h2v7h-8v1h-2z"/>
      <Path fill="#BB8346" d="M7 14h4v1H7zM5 16h6v1H5zM17 14h4v1h-4zM17 16h6v1h-6z"/>
      <Path fill="#FA5938" d="M19 19h3v5h-1v-1h-1v1h-1z"/>
    </Svg>
    <Animated.View style={[StyleSheet.absoluteFill,{opacity:sparkle}]}>
      <Svg width={w} height={h} viewBox="0 0 28 24" accessible={false}>
        <Path fill={t.dark?'#FFD37B':'#C27A12'} d="M23 0h1v1h1v1h-1v1h-1V2h-1V1h1zM2 6h1v1h1v1H3v1H2V8H1V7h1z"/>
      </Svg>
    </Animated.View>
  </View>;
}
const letters=[
  'M1 0h3v1H1zM0 1h1v6H0zM4 1h1v6H4zM1 3h3v1H1z',
  'M0 0h4v1H1v2h3v1H1v2h3v1H0zM4 1h1v2H4zM4 4h1v2H4z',
  'M1 0h4v1H1zM0 1h1v5H0zM1 6h4v1H1z',
  'M0 0h4v1H1v5h3v1H0zM4 1h1v5H4z',
];
function Choices({items,answer,color}){
  const t=useTheme();
  const {width,fontScale}=useWindowDimensions();
  // Never truncate or split a long answer just to fit two columns.
  const wide=(Math.min(width,620)-58)/2;
  const pair=items.length%2===0&&items.every(word=>Array.from(word).reduce((w,c)=>
    w+(/[iljtfr]/.test(c)?6:/[mwA-Z]/.test(c)?16:10),0)*fontScale<wide-26);
  return <View style={{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:12}}>
    {items.map((word,i)=><PixelKey key={word} t={t} label={word} onPress={()=>answer(word)} compact ownFeedback
      style={{width:pair?'48%':'100%',flexGrow:1}}
      faceStyle={[s.option,{flexDirection:pair?'column':'row',alignItems:pair?'flex-start':'center',gap:pair?6:14}]}>
      <View style={{height:16,width:14,justifyContent:'center',alignItems:'center'}} pointerEvents="none">
        <Svg width={10} height={14} viewBox="0 0 5 7" accessible={false}><Path d={letters[i]} fill={color}/></Svg>
      </View>
      <Label style={{fontSize:19,fontWeight:'500',flexShrink:1}}>{word}</Label>
    </PixelKey>)}
  </View>;
}
function Listening({playing,listen,repeat}){
  const t=useTheme();
  const normal=playing==='1'?'停止':repeat?'开始跟读':'再听一次';
  const slow=playing==='0.75'?'停止慢放':'慢放 0.75×';
  return <View style={[s.transport,{marginTop:12,marginBottom:12}]}>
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
  </View>;
}
function AnswerField({color,...props}){
  const t=useTheme();
  const [focused,focus]=useState(false);
  return <Glass tone="field" radius={18} style={{marginVertical:12}}>
    {/* Keep the editing surface in front of the absolutely positioned blur on web. */}
    <View>
      <TextInput accessibilityLabel="填写单词" autoCorrect={false} spellCheck={false} autoCapitalize="none" autoComplete="off"
        placeholderTextColor={t.muted} placeholder="Type a word" returnKeyType="done" selectionColor={color}
        keyboardAppearance={t.dark?'dark':'light'} onFocus={()=>focus(true)} onBlur={()=>focus(false)} {...props}
        style={[s.input,{fontFamily:t.latin,color:t.ink,borderColor:focused?color:'transparent'}]}/>
    </View>
  </Glass>;
}
function Sentence({q,solved,color}){
  const t=useTheme();
  const parts=solved?sentenceParts(q.line,q.prompt)||[q.line]:q.prompt.split(/(______)/g);
  return <Label style={[s.line,{fontFamily:t.latin}]}>{parts.map((part,i)=>i%2?
    <Label key={i} style={{color,fontFamily:t.latin,fontSize:23,fontWeight:'700'}}>{part}</Label>:part)}</Label>;
}
function SpellingRuns({runs,color,size}){
  const t=useTheme();
  return <Label selectable style={{fontSize:size,fontFamily:t.latin,fontWeight:'600'}}>{runs.map(({text,mark},i)=>
    <Label key={i} style={{fontSize:size,fontFamily:t.latin,color:mark?color:t.ink,fontWeight:mark?'700':'500',
      textDecorationLine:mark?'underline':'none'}}>{text}</Label>)}</Label>;
}
function ReviewAnswer({q,result,cards,assisted,color}){
  const t=useTheme();
  const target=solution(q),gap=isGap(q.mode);
  const entered=result.value.trim();
  const diff=!q.choices&&!result.ok&&compareSpelling(target,entered);
  const picked=!result.ok&&entered&&q.choiceIds?.[q.choices.indexOf(entered)];
  const other=picked&&cards.find(card=>card.id===picked&&card.word===entered);
  const note=q.mode==='inflect'?formNote(q.answer,target):guideFor(q.answer)?.note;
  const status=result.ok?(assisted?'提示后答对':'答对了'):!entered?'先记住这一题':gap?'和原文不同':'再看一眼';
  return <View style={{gap:7}}>
    <Label style={{color,fontSize:16,fontWeight:'600'}}>{status}</Label>
    {diff?<View style={{gap:6}}>
      <SpellingRuns runs={diff.correct} color={color} size={30}/>
      <View style={[s.lineRow,{flexWrap:'wrap',gap:9}]}>
        <Label style={{color:t.muted,fontSize:15}}>你写的</Label>
        <SpellingRuns runs={diff.entered} color={t.muted} size={20}/>
      </View>
      <Label style={[s.help,{color:t.muted}]}>{diff.edits.join(' · ')}</Label>
    </View>:<>
      {!gap&&<Label selectable style={{fontFamily:t.latin,fontSize:30,fontWeight:'600'}}>{target}</Label>}
      {!result.ok&&!!entered&&<Label style={[s.help,{color:t.muted}]}>
        {q.choices?'你选了 ':'你写了 '}{entered}{other?'  ·  '+commonMeaning(other).meaning:''}
      </Label>}
    </>}
    {gap&&<Label style={[s.help,{color:t.accent}]}>{q.mode==='inflect'?q.answer+' → '+target+'   '+note:q.answer}</Label>}
    {!!q.sense&&<Label style={[s.help,{color:t.accent}]}>本句  {q.sense}</Label>}
    <Definition card={q.card} compact detail={false}/>
    {q.mode!=='inflect'&&!!note&&<Label style={[s.help,{color:t.muted}]}>{note}</Label>}
  </View>;
}
function Run({session,onBack,onFinish,onSpeak,onDetail,record,color,showTwister,warning,origin='',returnOrigin=origin,onSessionChange=undefined,cards=[]}) {
  const t=useTheme();
  const {width,height,fontScale}=useWindowDimensions();
  const compact=height/fontScale<650;
  const [pos,setPos]=useState(session.pos);
  const [result,setResult]=useState(session.result);
  const [typed,setTyped]=useState(session.typed||'');
  const [hint,setHint]=useState(!!session.hint);
  const [contextHint,setContextHint]=useState(!!session.contextHint);
  const draftText=useRef(session.typed||'');
  const [playing,setPlaying]=useState('');
  const [voiceUnavailable,setVoiceUnavailable]=useState(false);
  const [step,setStep]=useState(-1);
  const scroll=useRef(null),job=useRef(0),gate=useRef(0),narrating=useRef(false);
  const {questions,mode}=session;
  const q=questions[pos];
  const repeat=isOral(mode),blind=mode==='blind',dict=mode==='dictation',recall=mode==='recall',gap=isGap(mode);
  const single=origin==='detail';
  const shelf=origin==='library'||origin==='recommendation';
  const title=formatFor(mode).name;
  const target=q?solution(q):'';
  const cue=q&&!q.choices&&!repeat&&!result?spellingCue(target,hint):null;
  function stop(){job.current++;narrating.current=false;stopVoice();setPlaying('');setStep(-1);setVoiceUnavailable(false);}
  async function listen(speed=1,manual=true){
    if(manual)feedback('listen');
    if(playing===String(speed)){stop();return;}
    const id=++job.current;
    narrating.current=true;
    setVoiceUnavailable(false);
    setPlaying(String(speed));
    const text=blind?[q.line]:repeat?[q.answer,q.line]:q.answer;
    let played=false;
    try{
      played=!!await onSpeak(text,{rate:speed,repeat:repeat?2:1,gapMs:repeat?1650:0,
        onStep:(i,n)=>{if(job.current===id)setStep(i+(blind?1:2)*n);}});
    }catch{}
    if(id===job.current){narrating.current=false;setPlaying('');setStep(-1);setVoiceUnavailable(!played);}
  }
  useEffect(()=>{
    scroll.current?.scrollTo({y:0,animated:false});
    const id=job.current;
    const timer=(dict||blind||single)&&q&&!session.result?setTimeout(()=>{
      if(id===job.current&&!session.result)listen(1,false);
    },420):null;
    // A completed round may already be playing its confirmation sound.
    return ()=>{clearTimeout(timer);job.current++;if(narrating.current){narrating.current=false;stopVoice();}};
  },[pos]);
  function commit(draft){
    // Persist candidate first. A failed write must not advance the score,
    // mistakes ledger or cursor beyond what will be restored on next launch.
    if(onSessionChange&&onSessionChange(draft)===false)return false;
    Object.assign(session,draft);return true;
  }
  function answer(value){
    if(session.result||session.pos!==pos||!q||single&&gate.current===Infinity)return;
    Keyboard.dismiss();stop();
    if(single){gate.current=Infinity;onBack();feedback('complete');return;}
    const scored=assess(session,value,answerMatches);
    const {ok}=scored.result;
    if(!commit({...session,...scored,typed:q.choices||repeat?draftText.current:String(value||draftText.current)}))return;
    if(!repeat)record(q.card,ok);
    setResult(session.result);gate.current=Date.now()+360;
    feedback(ok?'know':'miss');
  }
  function reveal(context){
    if(!q||session.result||session.pos!==pos)return;
    if(!commit({...session,[context?'contextHint':'hint']:true}))return;
    if(context)setContextHint(true);else setHint(true);
    feedback('select');
  }
  function next(){
    if(!session.result||session.pos!==pos||Date.now()<gate.current)return;
    stop();
    if(!commit({...session,result:null,pos:session.pos+1,typed:'',hint:false,contextHint:false}))return;
    setHint(false);setContextHint(false);
    draftText.current='';setTyped('');setPos(session.pos);setResult(null);
    feedback(session.pos===questions.length?'complete':'next');
  }
  const {misses,helped,again,independent}=recap(session.trials);
  const best=!again.length&&!repeat&&questions.length>=5;
  const label=!q?'本轮小结':title;
  return <>
    <Head title={label} onClose={onBack}/>
    {!!warning&&<Label accessibilityRole="alert" style={[s.help,{paddingHorizontal:24,color:t.muted}]}>{warning}</Label>}
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}>
      <PanelScroll style={s.flex} ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.pad,{paddingBottom:Math.max(44,t.bottom+20)}]}>
        {q?<View key={pos}>
          <View style={[s.between,{marginBottom:height/fontScale<710?12:24}]}>
            <Label style={{fontSize:15,color,fontVariant:['tabular-nums']}}>{String(pos+1).padStart(2,'0')+'  /  '+questions.length}</Label>
            <View style={{flex:1,flexDirection:'row',alignItems:'center',gap:3,marginLeft:28}}>
              {questions.map((x,i)=><View key={x.card.id} style={{flex:1,backgroundColor:i<pos?(session.trials[i].ok?color:t.muted):i===pos?color:t.subtle,height:i===pos?8:i<pos?6:4,borderRadius:0}}/>)}
            </View>
          </View>
          {dict||repeat?<View style={{alignItems:'center'}}>
            {dict||blind&&!contextHint&&!result?<StudioObject mode={mode} size={result||height/fontScale<710?72:108}/>:<>
              {!single&&!result&&!blind&&height/fontScale>680&&q.line.length<160&&<StudioObject mode="repeat" size={88}/>}
              <Label style={{fontSize:29,color:!blind&&step%2===0?color:t.ink,fontWeight:'600'}}>{q.answer}</Label>
              <Label style={[s.line,{color:(blind?step>=0:step%2===1)?color:t.ink}]}>{q.line}</Label>
              {!!q.translation&&<Label style={[s.help,{alignSelf:'stretch',color:t.muted,marginBottom:6}]}>{q.translation}</Label>}
            </>}
            <Listening {...{playing,listen,repeat}}/>
            {voiceUnavailable&&<Label accessibilityLiveRegion="polite" style={[s.help,{color:t.muted}]}>未能播放，点喇叭重试。</Label>}
            {!result&&<Label style={[s.help,{color:t.muted}]}>{blind?(contextHint?'对照原句，再跟读一遍':'先听两遍，试着复述整句'):repeat?(step>=0?'第 '+(1+Math.floor(step/2))+' 遍 · '+(step%2?'例句':'单词'):'Repeat in the pauses.'):'Type the word you hear.'}</Label>}
          </View>:recall?<View>
            {!result&&<Label style={[s.help,{color}]}>根据释义，写出词条原形</Label>}
            {!result&&<Label style={{fontSize:22,lineHeight:33,marginTop:12,fontWeight:'500'}}>{q.translation}</Label>}
            {!!q.prompt&&(result||contextHint)&&<Sentence q={q} solved={!!result} color={color}/>}
            {!!result&&!!q.contextZh&&<Label style={[s.help,{color:t.muted}]}>{q.contextZh}</Label>}
          </View>:<>
            {!result&&<Label style={[s.help,{color}]}>{mode==='inflect'?'用 '+q.answer+' 的适当形式还原原句':mode==='particle'?'填入原搭配中的小词':q.choices?'Choose the word in its base form.':'Type the word in its base form.'}</Label>}
            <Sentence q={q} solved={!!result} color={color}/>
          </>}
          {!repeat&&!recall&&(mode==='pairs'||gap||result)&&!!q.translation&&<Label style={[s.help,{color:t.muted,marginBottom:8}]}>{q.translation}</Label>}
          {cue&&<View style={[s.lineRow,{gap:16,flexWrap:'wrap'}]}>
            <Label accessibilityLiveRegion="polite" style={{fontSize:14,color:t.muted}}>{cue.label}</Label>
            {!hint&&<Link label="提示首字母" press={()=>reveal(false)} color={color}/>}
            {recall&&!!q.prompt&&!contextHint&&<Link label="看语境" press={()=>reveal(true)} color={color}/>}
          </View>}
          {!repeat&&!result&&!q.choices&&<AnswerField color={color} value={typed} placeholder={hint&&cue?cue.pattern.split('').join(' '):gap?'Fill the gap':'Type a word'}
            onChangeText={v=>{if(session.result||session.pos!==pos)return;draftText.current=v;commit({...session,typed:v});setTyped(v);}}
            onSubmitEditing={event=>{const value=event?.nativeEvent?.text??draftText.current;if(value.trim())answer(value);}}/>}
          {!result&&q.choices&&<Reveal><Choices items={q.choices} {...{answer,color}}/></Reveal>}
          {result?<Reveal>
            <View accessibilityLiveRegion="polite" style={{marginTop:15}}>
              {repeat?<Definition card={q.card} compact detail={false}/>:<ReviewAnswer {...{q,result,cards,color}} assisted={hint||contextHint}/>}
              <View style={s.wrap}><Link label="完整词条" press={()=>{stop();onDetail(q.card);}} color={color}/>
                {!dict&&!repeat&&<Link label={gap?'听原文':'听读音'} press={()=>{stop();feedback('listen');onSpeak(gap?q.line:q.answer);}} color={color}/>}</View>
              <Action title={pos===questions.length-1?'完成本轮':'下一题'} primary ownFeedback onPress={next}/>
            </View>
          </Reveal>:<View style={{marginTop:10}}>
            {blind&&!contextHint?<Action title="对照原句" primary ownFeedback onPress={()=>reveal(true)}/>:
              !q.choices&&<Action title={repeat?(blind?'复述完成':'跟读完成'):gap?'核对原文':'核对拼写'} primary ownFeedback disabled={!repeat&&!typed.trim()} onPress={()=>answer(draftText.current)}/>}
            {!repeat&&<Link label="看答案" press={()=>answer('')} color={t.muted}/>}
          </View>}
        </View>:<Reveal>
          <View style={[s.lineRow,{gap:16,paddingTop:compact?0:12,marginBottom:compact?14:22}]}>
            <BookSprout unit={width/fontScale<370?2:3}/>
            <View style={{flex:1,gap:6}}>
              <Label accessibilityRole="header" style={{fontSize:width/fontScale<365?20:24,fontWeight:'600'}}>
                {repeat?(blind?'复述完成':'跟读完成'):best?'满分！':independent+' / '+questions.length+' 独立答对'}
              </Label>
              <Label style={{color:t.muted,fontSize:14,lineHeight:20}}>
                {again.length?[helped.length?'提示 '+helped.length+' 词':'',misses.length?'重练 '+misses.length+' 词':''].filter(Boolean).join(' · '):'不改变复习计划'}
              </Label>
            </View>
          </View>
          {!!again.length&&<Action title={(helped.length?'脱离提示再练':'只重练错词')+' · '+again.length} primary onPress={()=>onFinish(again)}/>}
          {!repeat&&!recall&&again.length>0&&again.every(c=>recallMeaning(c))&&
            <Link label="换成看义拼写" color={color} press={()=>onFinish(again,'recall')}/>}
          {session.trials.map((trial,i)=>({...trial,i}))
            .sort((a,b)=>Number(a.ok)-Number(b.ok)||Number(!!b.assisted)-Number(!!a.assisted))
            .map(({card,ok,assisted,attempted,i})=><Pressable key={card.id} accessibilityRole="button" onPress={()=>onDetail(card)}
            style={({pressed})=>[s.choice,compact&&{minHeight:48,paddingVertical:8},{borderBottomColor:t.line},pressed&&pressedText]}>
            <Label style={{color:ok&&!assisted?color:t.muted,fontSize:15,minWidth:34}}>{ok?assisted?'提示':'✓':'重练'}</Label>
            <View style={{flex:1,gap:4}}>
              <Label style={{fontFamily:t.latin,fontSize:19}}>{card.word}</Label>
              {(!ok||assisted)&&mode==='particle'&&<Label style={{fontFamily:t.latin,fontSize:16,color:t.muted}}>{questions[i].line}</Label>}
              {(!ok||assisted)&&!!(attempted||mode==='inflect')&&<Label style={{fontSize:15,color:t.muted}}>
                {gap?(attempted?attempted+' → ':'')+solution(questions[i]):(questions[i].choices?'误选了 ':'写成了 ')+attempted}
              </Label>}
            </View><Glyph name="chevron.right" size={14}/>
          </Pressable>)}
          {best&&<Link label="满分挑战 · 绕口令" color={color} press={showTwister}/>}
          {shelf&&<Action style={{marginTop:20}} primary={!again.length} title="选择下一组" onPress={()=>onFinish()}/>}
          <Action style={{marginTop:compact?12:20}} title={returnOrigin==='recommendation'?'返回今日推荐':returnOrigin==='library'?'返回词库':'回练习室'} onPress={onBack}/>
        </Reveal>}
      </PanelScroll>
    </KeyboardAvoidingView>
  </>;
}

export function WordPractice({mode,card,row,onSpeak,onClose}) {
  const t=useTheme();
  const [visible,setVisible]=useState(true);
  const color=studioInk(mode==='repeat'?'repeat':'pairs',t);
  const session=useMemo(()=>mode==='repeat'?{mode,pos:0,result:null,trials:[],
    questions:[{card,answer:card.word,line:row.en,translation:row.zh}]}:null,[mode,card,row]);
  const back=()=>{stopVoice();setVisible(false);};
  return <PracticePage visible={visible} onBack={back} onDismiss={onClose}>
    <WithAccent accent={color}><View style={s.flex}>
      <StudioLight index={mode==='repeat'?3:1}/>
      {session?<Run {...{session,onSpeak,color}} origin="detail" onBack={back}
        onFinish={null} onDetail={null} record={null} showTwister={null} warning=""/>:<>
        <Head title="搭配拼合" onClose={back}/>
        <PhrasePractice {...{card,color}} onClose={back}/>
      </>}
    </View></WithAccent>
  </PracticePage>;
}
export function Studio({state,memo,onClose,onSpeak,onDetail,onOpen,now=Date.now()}) {
  const t=useTheme();
  const [mode,setMode]=useState(()=>preferredFormat(readPreference,memo));
  const [requested,setPool]=useState(memo.pool||'today');
  const [size,setSize]=useState(memo.size||5);
  const [store,setStore]=useState(()=>memo.store||readMistakes(readPreference));
  const missed=store.items;
  const practiceCards=memo.recommendationCard&&!state.cards.some(c=>c.id===memo.recommendationCard.id)?state.cards.concat(memo.recommendationCard):state.cards;
  const sessionDeck=memo.source==='recommendation'?'':state.homeDeck;
  const scope=practiceScope(memo,state.homeDeck);
  const [savedPractice,setSavedPractice]=useState(()=>readPracticeRecord(readPreference,scope,practiceCards,sessionDeck,!memo.source));
  const [session,setSession]=useState(()=>savedPractice.session||resumePractice(memo.session,practiceCards,sessionDeck));
  const activeScope=savedPractice.scope??scope,activeOrigin=savedPractice.origin??memo.source;
  const [pageOpen,setPageOpen]=useState(()=>!!memo.resumeOpen&&!!session);
  const pendingAfterDismiss=useRef(null),closingPage=useRef(false);
  const [error,setError]=useState(memo.session&&!session?'这组单词已更改，请重新出题。':'');
  useEffect(()=>{memo.resumeOpen=false;},[memo]);
  useEffect(()=>{memo.session=session;},[memo,session]);
  function syncMistakes(group=session){
    const next=syncPracticeMistakes(readPreference,writePreference,group,state.cards);
    setStore(memo.store={...next,items:next.blocked||next.items.length===missed.length&&next.items.every((id,i)=>id===missed[i])?missed:next.items});
    if(next.pending){setError('错词尚未保存，本轮答案已保留；下次继续时可重试。');return false;}
    if(store.pending)setError('');
    return true;
  }
  function savePractice(value){
    // Do not discard the durable answer ledger before its optional mistake
    // record has been reconciled. A paused group can always retry this step.
    if(value==null&&session&&!syncMistakes(session))return false;
    try{
      persistPracticeSession(readPreference,writePreference,activeScope,value);
      if(error==='练习位置未保存，原记录未覆盖；请重试。')setError('');
      memo.session=value;
      // Run owns text, feedback and the cursor. Updating that draft must not
      // also render the offscreen selector and its animated artwork per key.
      if(!value||!session||value.run!==session.run||savedPractice.blocked||savedPractice.otherScope){
        setSavedPractice({session:value,scope:value?activeScope:scope,origin:value?activeOrigin:memo.source,blocked:false,otherScope:false});
      }
      return true;
    }
    catch{setError('练习位置未保存，原记录未覆盖；请重试。');return false;}
  }
  function retryPractice(){
    const saved=readPracticeRecord(readPreference,scope,practiceCards,sessionDeck,!memo.source);
    setSavedPractice(saved);
    if(!saved.blocked){if(saved.session)setSession(saved.session);setError('');return;}
    const recover=()=>{
      try{
        if(!archiveInvalidPractice(readPreference,writePreference)){retryPractice();return;}
        setSavedPractice({session:null,blocked:false,otherScope:false});setSession(null);setError('原始异常记录已另存，可重新练习。');
      }catch{setError('原始记录仍无法读取或备份，未清除。请稍后重试。');}
    };
    const message='若记录已损坏，将先另存原始数据，再重置练习位置。正式学习记录不变。';
    if(Platform.OS==='web'){if(globalThis.confirm?.(message))recover();}
    else Alert.alert('修复练习位置',message,[{text:'取消',style:'cancel'},{text:'备份并重置',onPress:recover}]);
  }
  function repairMistakes(){
    const status=readMistakes(readPreference);
    if(!status.blocked){syncMistakes(session);return;}
    const recover=()=>{
      try{
        archiveInvalidMistakes(readPreference,writePreference);
        if(syncMistakes(session))setError('异常错词记录已另存，已恢复本轮错词。');
      }catch{setError('错词记录仍无法读取或备份，未清除。请稍后重试。');}
    };
    const message='原始异常错词数据会先另存，然后重建可读的错词记录。正式学习记录不变。';
    if(Platform.OS==='web'){if(globalThis.confirm?.(message))recover();}
    else Alert.alert('修复错词记录',message,[{text:'取消',style:'cancel'},{text:'备份并修复',onPress:recover}]);
  }
  function exitPage(after=undefined){
    if(closingPage.current)return;
    closingPage.current=true;stopVoice();setPageOpen(false);twistTo(-1);pendingAfterDismiss.current=after??null;
  }
  function dismissed(){
    const action=pendingAfterDismiss.current;
    closingPage.current=false;pendingAfterDismiss.current=null;action?.();
  }
  const warning=savedPractice.blocked?'保存的上次练习位置暂时无法读取。新练习开始前将重新读取，不会覆盖未知记录。':savedPractice.otherScope?'另一个范围有暂停的练习；开始新练习会替换它。':store.blocked?'暂时无法读取错词。本次练习不会覆盖原记录。':store.pending?'错词暂未保存，退出练习室前可重试。':'';
  const [twist,twistTo]=useState(-1);
  const knocks=useRef([]);
  const shelf=memo.source==='library'||memo.source==='recommendation';
  // Keep the preview steady through timer ticks and animation frames.
  const [opened,setOpened]=useState(Date.now);
  const day=localDay(Math.max(opened,now));
  // A hidden setup screen must not rebuild a 100k-entry practice album on
  // every answer. Refresh the actual source list on returning to setup;
  // priority and lesson kinds depend only on genuine formal events.
  const visibleMissed=useRef(missed);
  if(!pageOpen&&twist<0)visibleMissed.current=missed;
  const setupMissed=visibleMissed.current;
  const groups=useMemo(()=>{
    const time=Date.now();
    const groups=sources(state,setupMissed,time);
    if(shelf){
      const ids=new Set(memo.ids);
      groups.selection=(memo.source==='recommendation'?practiceCards:groups.all).filter(c=>ids.has(c.id));
    }
    return groups;
  },[state.cards,state.events,state.homeDeck,setupMissed,shelf,memo.ids,day]);
  const {kinds,priority}=useMemo(()=>{const time=Date.now();return {kinds:studyKinds(state,time),priority:priorityIds(state,[],time)};},[state.cards,state.events,state.homeDeck,day]);
  const pool=restorePool(groups,requested);
  // Render the breakdown of the actual questions, including material skips.
  // Starting uses this very same draw. No second random sample at tap time.
  const preview=useMemo(()=>session?[]:makeRound(groups[pool],mode,size,Math.random,priority),
    [groups,pool,mode,size,priority,session]);
  const hint=sourceHint(pool,previewCounts(preview,kinds,priority));
  const color=studioInk(mode,t);
  function record(card,ok){
    // A temporary recommendation is not a saved card; don't persist an orphan ID.
    if(card.dailyTemporary===true&&!state.cards.some(c=>c.id===card.id))return;
    syncMistakes(session);
  }
  function choose(m){
    if(m==='daily'||m==='atlas'){
      const card=groups.priority[0]||groups.learned.at(-1)||groups.all[0];
      if(m==='atlas'&&!card){setError('请先添加一个单词');return;}
      onOpen(m,card);return;
    }
    setError('');setMode(memo.mode=m);
  }
  function start(retry,asMode=undefined){
    if(closingPage.current)return;
    if(localDay(Date.now())!==day&&!retry){setOpened(Date.now());setError('日期已变更，请确认新的练习范围。');return;}
    if(session&&!retry){
      if(pageOpen){if(savePractice(null)){setSession(null);exitPage();}return;}
      syncMistakes(session);feedback('start');setPageOpen(true);return;
    }
    if(retry&&session&&!syncMistakes(session))return;
    if(!session&&savedPractice.otherScope){
      const paused=readPracticeRecord(readPreference,scope,practiceCards,sessionDeck,true);
      if(paused.session&&!syncMistakes(paused.session))return;
    }
    const exerciseMode=retry&&session?asMode||session.mode:mode;
    const questions=!retry?preview:exerciseMode===session.mode?retryRound(session,retry):
      makeRound(retry,exerciseMode,retry.length,Math.random,priority);
    if(!questions.length||retry&&questions.length!==retry.length){setError('这组词缺少合适的材料，换一个范围试试。');return;}
    feedback('start');setError('');
    const draft={mode:exerciseMode,questions,pos:0,trials:[],result:null,run:(memo.session?.run||0)+1};
    // Do not open a replacement group if the prior preference is unreadable.
    if(!savePractice(draft))return;
    if(!memo.source&&!retry)rememberFormat(writePreference,exerciseMode);
    setSession(draft);setPageOpen(true);
  }
  function back(){
    stopVoice();feedback('select');setError('');
    if(pageOpen){
      if(session&&session.pos>=session.questions.length){
        if(!savePractice(null)){exitPage();return;}
        setSession(null);exitPage(memo.source==='library'||memo.source==='recommendation'?onClose:undefined);return;
      }
      if(session)savePractice(session);
      exitPage();return;
    }
    onClose();
  }
  function bonus(){
    if(closingPage.current)return;
    feedback('complete');twistTo(0);
  }
  function tapTitle(){
    const n=Date.now();
    knocks.current=knocks.current.filter(time=>n-time<2400).concat(n);
    if(knocks.current.length>=5){knocks.current=[];bonus();}
  }
  const returnToDetail=card=>{
    if(closingPage.current||pendingAfterDismiss.current)return;
    memo.resumeOpen=!!session;
    if(session)savePractice(session);
    exitPage(()=>onDetail(card.dailyTemporary===true&&!state.cards.some(c=>c.id===card.id)?{...card,id:undefined}:card));
  };
  const resumeReady=!!session&&!pageOpen;
  return <View style={s.flex}>
    {resumeReady?<View style={s.flex}>
      <StudioLight index={modes.findIndex(m=>m.id===familyFor(session.mode))}/>
      <Head title="练习室" onClose={onClose}/>
      <PanelScroll contentContainerStyle={[s.pad,{paddingTop:36,gap:18}]}>
        <StudioObject mode={session.mode} size={120}/>
        <StudioTitle>{formatFor(session.mode).name}</StudioTitle>
        <Label style={s.help}>已完成 {session.trials.length} / {session.questions.length} 词</Label>
        <Action title={session.pos>=session.questions.length?'查看本轮小结':'继续本轮'} primary onPress={()=>{if(closingPage.current)return;syncMistakes(session);feedback('start');setPageOpen(true);}}/>
        <Action title="结束本轮，选择新练习" onPress={()=>{if(savePractice(null))setSession(null);}}/>
        {(store.pending||store.blocked)&&<Action title="重试／修复错词记录" onPress={repairMistakes}/>}
        {!!error&&<Label accessibilityRole="alert">{error}</Label>}
      </PanelScroll>
    </View>:<StudioStage {...{mode,groups,pool,size,choose,back,tapTitle,warning,error,hint}}
      count={preview.length} filterName={memo.filterName} deck={state.homeDeck}
      start={()=>start()} setPool={id=>{feedback('detent');setError('');setPool(memo.pool=id);}}
      setSize={n=>{if(size!==n)feedback('detent');setSize(memo.size=n);}}
      retry={savedPractice.blocked?retryPractice:store.pending||store.blocked?repairMistakes:null}/>}
    <PracticePage visible={pageOpen||twist>=0} onBack={()=>{if(twist>=0){stopVoice();if(!pageOpen)exitPage();else twistTo(-1);}else back();}} onDismiss={dismissed}>
      <View style={s.flex}>
        <StudioLight index={modes.findIndex(m=>m.id===familyFor(session?.mode||mode))}/>
      {twist>=0?<View style={s.flex}>
      <PanelScroll contentContainerStyle={[s.pad,{paddingTop:30}]}>
        <Link label="返回" press={()=>{stopVoice();if(!pageOpen)exitPage();else twistTo(-1);}} color={color}/>
        <Print index={5} color={t.accent} size={90}/>
        <Label style={{color:t.ink,fontSize:16,letterSpacing:3}}>绕口令电台　{twisters[twist][2]}</Label>
        <Reveal key={twist}><Label style={[s.line,{color:t.ink,fontSize:31,lineHeight:41}]}>{twisters[twist][0]}</Label>
          <Label style={[s.help,{color:t.muted}]}>{twisters[twist][1]}</Label></Reveal>
        <View style={s.wrap}><Link color={color} label="从慢到快" press={()=>onSpeak([.72,1,1.18].map(rate=>({rate,text:twisters[twist][0]})),{gapMs:1350})}/>
          <Link color={color} label="停止" press={stopVoice}/>
          <Link color={color} label="换一条" press={()=>{stopVoice();feedback('detent');twistTo((twist+1)%twisters.length);}}/></View>
      </PanelScroll>
    </View>:session?<WithAccent accent={studioInk(session.mode,t)}>
        <Run key={session.run} {...{session,onSpeak,record}} cards={practiceCards} color={studioInk(session.mode,t)}
          onDetail={returnToDetail} origin={activeOrigin} returnOrigin={memo.source||''} warning={error||warning} onBack={back} onFinish={start}
          showTwister={bonus} onSessionChange={savePractice}/>
      </WithAccent>:null}
      </View>
    </PracticePage>
  </View>;
}
const s=StyleSheet.create({
  flex:{flex:1},lineRow:{flexDirection:'row',alignItems:'center'},bar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:controlEdge,paddingTop:12,minHeight:60},
  pad:{paddingHorizontal:24,paddingTop:17,maxWidth:620,alignSelf:'center',width:'100%'},
  link:{minHeight:48,justifyContent:'center',alignSelf:'flex-start'},
  wrap:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',columnGap:24,marginTop:10},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  option:{justifyContent:'flex-start',padding:13,minHeight:54,flexGrow:1},
  transport:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',alignItems:'center'},
  audioButton:{flexDirection:'row',justifyContent:'center',alignItems:'center',minHeight:50,gap:7,paddingHorizontal:14},
  choice:{minHeight:58,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:16,borderBottomWidth:StyleSheet.hairlineWidth},
  help:{fontSize:16,lineHeight:25},line:{fontSize:23,fontWeight:'500',letterSpacing:-.35,lineHeight:33,marginVertical:16},
  input:{minHeight:56,paddingHorizontal:16,fontSize:22,borderWidth:1.5,borderRadius:18,borderCurve:'continuous',
    ...Platform.select({web:{outlineStyle:'none'}})},
});
