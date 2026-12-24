import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  AccessibilityInfo, Animated, Easing, Keyboard, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions,
} from 'react-native';
import {Action, Appear, Glyph, IconButton, Input, Label, pressedText, useTheme} from './ui';
import {missedItems} from './round';
import {feedback} from './feedback';
import {listening} from './listening';
import {useBack} from './back';
import {Page, doubleTap, useNativeDriver, usePlace, useStrip} from './Strip';
import {useKeyboard} from './useKeyboard';
import {useKnownTranscription} from './useTranscription';
import {studyExamples, isTarget, normalize, soundsAlike} from './dictionary';

// In any other kind of field the keyboards of Android offer the word itself.
const noHints=Platform.OS==='android'?'visible-password':'default';

function maskAnswer(text,word) {
  // Split compounds at their hyphens, keeping separators and original offsets
  // so isTarget can recognise particles in phrases like "took it off".
  const parts=normalize(word).split(/[-\s]+/);
  const missing=new Set(parts);
  const masked=(text || '').replace(/[a-zÀ-ÖØ-öø-ÿĀ-ž]+(?:['’][a-zÀ-ÖØ-öø-ÿĀ-ž]+)*/gi,(token,offset)=>{
    const key=normalize(token);
    if (parts.length>1 && !isTarget(token,word,text,offset) && !(key.includes("'") && parts.includes(key))) return token;
    // The form dictionary sometimes maps a regular form to another lemma
    // (e.g. fulfilled → fulfil), which still exposes the full spelling.
    const matches=parts.filter(part=>key===part || isTarget(token,part) ||
      (part.length>2 && key!=='news' && (key===part+'s' || key===part+'ed')));
    if (!matches.length) return token;
    for (const part of matches) missing.delete(part);
    return '______';
  });
  return {masked,complete:missing.size===0};
}

function blanked(card) {
  for (const row of studyExamples(card)) {
    const {masked,complete}=maskAnswer(row.en,card.word);
    if (complete) return masked;
  }
  return '';
}

// What is asked, on its way in from the right or out to the left. The clue is
// the meaning, the sound, or how the sound is written. With the last two the
// meaning is there for those who ask.
function Prompt({track,at,card,shown,current,top,clue,asked,onAsk}) {
  const t=useTheme();
  const text=useMemo(()=>clue==='meaning'?blanked(card):'',[card,clue]);
  const moving=usePlace(track,at);
  const [transcription,unknown]=useKnownTranscription(clue==='phonetic'?card:{word:''});
  const written=clue==='phonetic'&&!unknown;
  const secret=clue!=='meaning'&&!unknown&&!shown&&!asked;
  const meaning=shown?card.meaning:maskAnswer(card.meaning,card.word).masked;
  return <Animated.View style={[styles.question,!current&&[styles.gone,{top}],moving]} accessibilityElementsHidden={!current}
    importantForAccessibility={current?'auto':'no-hide-descendants'}>
    {written?<Label accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.6} style={styles.phonetic}>{transcription||' '}</Label>:
      <Label accessibilityRole="header" style={styles.prompt}>{secret?'听发音，写下单词':meaning}</Label>}
    {written&&!secret?<Label style={{fontSize:17,lineHeight:26,color:t.muted}}>{meaning}</Label>:null}
    {secret?<Pressable accessibilityRole="button" hitSlop={10} onPress={()=>{feedback('select');onAsk();}}
      style={({pressed})=>[styles.hint,pressed&&pressedText]}><Label style={{color:t.accent}}>看释义</Label></Pressable>:null}
    {text?<Label style={{fontSize:17,lineHeight:26,color:t.muted}}>{text}</Label>:null}
  </Animated.View>;
}

// The words to spell. Return checks one, and a right answer goes straight on to
// the next. All of them share one field: the keyboard stays where it is, and
// the next word can be typed at once. Only the question slides past. A mistake
// stays until the right spelling was read: then Return goes on as well.
export function Spelling({cards,draft,roomy,steady,onDraft,onDone,onSpeak,clue='meaning',onAnswer=undefined}) {
  const t=useTheme();
  const [words,setWords]=useState([{at:0,card:cards.find(card=>card.id===draft.id)}]);
  const here=words[words.length-1], {card}=here, above=roomy?40:12;
  const last=cards[cards.length-1].id===card.id;
  const [input,setInput]=useState(draft.input);
  const [shown,setShown]=useState(draft.shown); // The right spelling is on the page.
  const [passed,setPassed]=useState(''); // The word before, spelled right.
  const [asked,setAsked]=useState(-1); // The question whose meaning is on the page.
  const [twin,setTwin]=useState(false); // Another word that sounds the same.
  const looking=useRef(false);
  const field=useRef(null), page=useRef(null), content=useRef(null), below=useRef(null), line=useRef(null);
  const {height:windowHeight}=useWindowDimensions();
  const now=useRef(draft);
  const since=useRef(-Infinity), done=useRef(false);
  const keyboard=useKeyboard();
  const track=useRef(new Animated.Value(0)).current;
  // The field glides to its new height when the next question is longer.
  const height=useRef(null);
  const drop=useRef(new Animated.Value(0)).current;
  const gliding=useMemo(()=>({transform:[{translateY:drop}]}),[drop]);
  useLayoutEffect(()=>{
    const top=placeOf(below.current,content.current), before=height.current;
    height.current=top;
    const timing={duration:t.lessMotion?160:320,easing:Easing.bezier(.3,.05,.15,1),useNativeDriver};
    drop.setValue(top!==null&&before!==null&&!t.lessMotion?before-top:0);
    const slide=Animated.parallel([Animated.timing(track,{toValue:here.at,...timing}),Animated.timing(drop,{toValue:0,...timing})]);
    slide.start(({finished})=>{if (finished) setWords(old=>old.length>1&&old[old.length-1]===here?[here]:old);});
    return ()=>slide.stop();
  },[track,drop,here]);
  // On a small phone the keyboard would lie on the field.
  useLayoutEffect(()=>{
    const top=placeOf(below.current,content.current), start=placeOf(page.current);
    const row=line.current?.getBoundingClientRect?.().height;
    if (top===null||start===null||!row) return;
    page.current.scrollTo({y:Math.max(0,top+row+10-(windowHeight-keyboard-start)),animated:!t.lessMotion});
  },[here,keyboard,windowHeight,t.lessMotion]);
  // Once the question has arrived, and the keyboard with the first one.
  useEffect(()=>{
    if (clue!=='sound') return;
    const timer=setTimeout(()=>onSpeak(card.word),here.at?260:450);
    return ()=>clearTimeout(timer);
  },[here,clue]);
  useEffect(()=>{
    if (!passed) return;
    const timer=setTimeout(()=>setPassed(''),1100);
    return ()=>clearTimeout(timer);
  },[passed,here]);
  function keep(text,answer) {
    Object.assign(now.current,{input:text,shown:answer});
    setInput(text);setShown(answer);setTwin(false);
  }
  // Letters typed before the field was emptied still follow the old word.
  const sent=useRef(''), moved=useRef(-Infinity);
  function type(text) {
    if (done.current) return;
    const own=text.length>sent.current.length?answerOf(text,sent.current):text;
    if (own===text||performance.now()-moved.current>400) {sent.current='';keep(text,false);return;}
    keep(own,false);
  }
  function leave(text) {
    moved.current=performance.now();
    if (last) {
      done.current=true;
      field.current?.blur();
      onDone();
      return;
    }
    const next=cards[cards.indexOf(card)+1];
    now.current={id:next.id,input:'',shown:false};
    sent.current=text;
    since.current=-Infinity;
    setInput('');setShown(false);setTwin(false);
    height.current=placeOf(below.current,content.current);
    setWords([...words,{at:here.at+1,card:next}]);
    onDraft(now.current);
  }
  function show(text) {
    onAnswer?.(card,false);
    since.current=performance.now();
    setPassed('');
    keep(text,true);
    // Above the keyboard of a small phone there is not room for everything.
    page.current?.scrollToEnd({animated:!t.lessMotion});
  }
  function miss(text) {
    feedback('miss');
    show(text);
  }
  function check(text) {
    if (done.current||looking.current||!text.trim()) return;
    if (!matches(text,card)) {
      // Without the meaning nobody can tell "peer" from "pier".
      if (clue==='meaning'||asked===here.at) {miss(text);return;}
      looking.current=true;
      soundsAlike(text.replace(/\u2006/g,''),card).catch(()=>false).then(same=>{
        looking.current=false;
        if (done.current||now.current.id!==card.id||now.current.shown) return;
        if (!same) {miss(text);return;}
        feedback('select');
        setPassed('');setAsked(here.at);setTwin(true);
      });
      return;
    }
    feedback('know');
    onAnswer?.(card,true);
    setPassed(card.word);
    if (t.reader) AccessibilityInfo.announceForAccessibility('正确');
    leave(text);
  }
  // These two appear where 检查 and 显示答案 were, and Return may come twice.
  const calm=()=>performance.now()-since.current>=doubleTap;
  function next() {
    if (!calm()||done.current) return;
    feedback(last?'select':'next');
    field.current?.focus();
    leave(input);
  }
  function retry() {
    if (!calm()) return;
    moved.current=performance.now();
    keep(input,false);
    field.current?.focus();
  }
  function reveal() {
    if (performance.now()-moved.current<doubleTap) return;
    if (matches(input,card)) check(input);else show(input);
  }
  return <ScrollView ref={page} style={styles.fill} keyboardShouldPersistTaps="handled"
    contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}
    contentContainerStyle={[styles.content,{paddingBottom:Math.max(t.bottom+8,24,keyboard+8)}]}>
    <View ref={content} collapsable={false}><View style={{paddingTop:above,minHeight:roomy?176:0}}>
      {words.map(word=><Prompt key={word.at} {...{track}} top={above} at={word.at} card={word.card} current={word===here}
        clue={clue} shown={word===here&&shown} asked={asked===word.at} onAsk={()=>setAsked(word.at)}/>)}
    </View>
    <View ref={below} collapsable={false}><Animated.View style={[styles.group,gliding]}>
      <View ref={line} collapsable={false} style={[styles.inputRow,{backgroundColor:t.soft}]}>
        <Input ref={field} autoFocus={!draft.shown} value={input} onChangeText={type} accessibilityLabel="拼写单词"
          submitBehavior="submit" blurOnSubmit={false} onSubmitEditing={e=>shown?next():check(answerOf(e.nativeEvent.text,sent.current))}
          returnKeyType={last?'done':'next'} autoCapitalize="none" autoComplete="off" autoCorrect={false} spellCheck={false}
          clearButtonMode="while-editing" keyboardType={noHints}
          style={[styles.input,{fontFamily:t.serif}]}/>
        {/* A hint of the field itself would have the face of the English word. */}
        {input?null:<Label pointerEvents="none" accessible={false} style={[styles.blankHint,{color:t.muted}]}>输入单词</Label>}
        <Pressable accessibilityRole="button" accessibilityLabel="听发音" {...listening(card.word,onSpeak)}
          style={({pressed})=>[styles.listen,pressed&&pressedText]}><Glyph name="speaker.wave.2.fill" size={20} color={t.accent}/></Pressable>
      </View>
      <Appear shown={shown||twin||!!passed} style={styles.answer}>{shown||twin||passed?<>
        <Glyph name={shown?'arrow.uturn.backward':twin?'info.circle':'checkmark.circle'} color={t.accent} size={18}/>
        <Label accessibilityLiveRegion="polite" style={{color:t.ink,fontSize:18,flexShrink:1,fontWeight:'500'}}>{shown?'正确拼写：'+card.word:twin?'读音相同，看释义再写一次':passed}</Label>
      </>:null}</Appear>
      <Action title={!shown?'检查':last?'完成':'下一个'} onPress={steady(shown?next:()=>check(input))} primary disabled={!input.trim()&&!shown}/>
      <Pressable accessibilityRole="button" onPress={steady(shown?retry:reveal)} style={({pressed})=>[styles.rest,pressed&&pressedText]}>
        <Label style={{color:t.accent}}>{shown?'重试':'显示答案'}</Label>
      </Pressable>
    </Animated.View></View></View>
  </ScrollView>;
}
// The Chinese keyboard puts thin spaces between the letters it still holds.
const matches=(text,card)=>normalize(text.replace(/\u2006/g,'').trim())===normalize(card.word.trim());
// How far down something lies, in the window or in another view.
function placeOf(view,within) {
  const top=view?.getBoundingClientRect?.().top, from=within?within.getBoundingClientRect?.().top:0;
  return top===undefined||from===undefined?null:top-from;
}
const answerOf=(text,sent)=>sent&&text.startsWith(sent)?text.slice(sent.length):text;

export function Finish({round,state,onHome,onMore,onUndo,onDetail,onSpeak,busy,moreTitle,onPractice,unfinished}) {
  const misses=missedItems(round).length;
  const practiced=round.items.some(q=>q.practice);
  const t=useTheme();
  const {height,fontScale}=useWindowDimensions();
  const roomy=height-t.top-t.bottom>=690&&fontScale<=1.2;
  // The summary and the words to spell lie side by side. Without a draft it is
  // the summary. The second half of the tap that turned the page must not leave
  // the group, start something else, or show an answer.
  const {pages,here,track,turn,steady}=useStrip(()=>({draft:null}));
  const [word,setWord]=useState(null); // The one that is being spelled.
  const active=!!here.draft;
  const arrival=useRef(new Animated.Value(t.lessMotion?1:0)).current;
  useLayoutEffect(()=>{
    if (t.lessMotion) {arrival.setValue(1);return;}
    const settle=Animated.timing(arrival,{toValue:1,duration:356,
      easing:Easing.out(Easing.cubic),useNativeDriver});
    settle.start();
    return ()=>settle.stop();
  },[arrival,t.lessMotion]);
  const results=new Map(round.answers.map(a=>[a.id,a.grade]));
  const cards=[...results.keys()].map(id=>state.cards.find(c=>c.id===id)).filter(Boolean);
  const options=cards.filter(c=>results.get(c.id)!==0);
  const position=active?options.findIndex(c=>c.id===word):-1;
  function keepDraft(draft) {
    unfinished.current=draft;
    setWord(draft.id);
  }
  function start() {
    feedback('start');
    const left=unfinished.current;
    const draft=left&&options.some(c=>c.id===left.id)?left:{id:options[0].id,input:'',shown:false};
    keepDraft(draft);
    turn({draft});
  }
  function finish() {
    unfinished.current=null;
    turn({draft:null});
  }
  // A summary on its way out keeps what it says.
  const begun=useRef(false);
  if (!active) {
    const draft=unfinished.current;
    begun.current=!!draft&&(draft.id!==options[0]?.id||!!draft.input||draft.shown);
  }
  const hasDraft=begun.current;
  const uncertain=[...results.values()].filter(grade=>grade===1).length;
  const back=steady(active?()=>{Keyboard.dismiss();turn({draft:null},false);}:onHome);
  useBack(!!active,back);
  const summary=()=><ScrollView style={styles.fill} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}
    contentContainerStyle={[styles.content,{paddingBottom:Math.max(t.bottom+8,24)}]}>
    <View style={styles.summary}>
      <View style={styles.done}>
        <Animated.View pointerEvents="none" style={{
          opacity:arrival,
          transform:[{scale:arrival.interpolate({inputRange:[0,.72,1],outputRange:[.67,1.09,1]})}],
        }}>
          <Glyph name="checkmark.circle" size={34} color={t.accent}/>
        </Animated.View>
        <Label accessibilityRole="header" style={styles.title} adjustsFontSizeToFit numberOfLines={1}>本组完成</Label>
      </View>
      <Label style={{color:t.muted,lineHeight:23}}>{practiced?'重练不计入学习记录。':
        cards.length+' 个词，'+(uncertain?uncertain+' 个不认识':'全部认识')}</Label>
      <View style={{marginTop:roomy?25:14}}>
        {cards.map((c,i)=><Animated.View key={c.id} style={{
          opacity:arrival.interpolate({inputRange:[0,.025+.085*i,1],outputRange:[.28,.28,1]}),
          transform:[{translateY:arrival.interpolate({inputRange:[0,1],outputRange:[7+i*2,0]})}],
        }}><Pressable style={({pressed})=>[styles.result,roomy&&styles.roomy,pressed&&pressedText]}
          onPress={steady(()=>onDetail(c))} accessibilityRole="button">
          <View style={styles.entry}>
            <Label style={{fontFamily:t.serif,fontWeight:'500',fontSize:20}} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.7}>{c.word}</Label>
            {roomy?<Label numberOfLines={1} style={{fontSize:14,color:t.muted}}>{c.meaning}</Label>:null}
          </View>
          <Label style={{fontSize:14,color:results.get(c.id)===1?t.accent:t.muted}}>{({0:'熟词',1:'不认识',3:'认识'})[results.get(c.id)]}</Label>
          <Glyph name="chevron.right" color={t.muted} size={12}/>
          {i<cards.length-1 && <View pointerEvents="none" style={[styles.separator,{backgroundColor:t.ink+'20'}]}/>}
        </Pressable></Animated.View>)}
      </View>
    </View>
    <View style={{gap:11}}>
      {!!moreTitle&&<Action title={moreTitle} primary={!hasDraft} onPress={steady(onMore)} disabled={busy}/>}
      {(!!misses||!!options.length)&&<View style={styles.extras}>
        {!!misses&&<View style={styles.extra}><Action title={'重练错词 · '+misses+' 词'} primary={!moreTitle&&!hasDraft} onPress={steady(onPractice)} disabled={busy}/></View>}
        {!!options.length&&<View style={styles.extra}><Action title={hasDraft?'继续拼写':'拼写练习'} primary={hasDraft||(!moreTitle&&!misses)} onPress={steady(start)} disabled={busy}/></View>}
      </View>}
      <Pressable accessibilityRole="button" onPress={steady(onHome)} style={({pressed})=>[styles.rest,pressed&&pressedText]}><Label style={{color:t.accent}}>返回首页</Label></Pressable>
    </View>
  </ScrollView>;
  return <View style={styles.fill} onAccessibilityEscape={back}>
    <View style={[styles.toolbar,{paddingTop:Math.max(t.top,8)}]}>
      <IconButton glass label={active?'返回本组':'回到首页'} name={active?'chevron.left':'xmark'} onPress={back} disabled={busy}/>
      {active?<Label numberOfLines={1} adjustsFontSizeToFit style={styles.counter}>拼写　{position+1} / {options.length}</Label>:null}
      {active?<View style={styles.balance}/>:<IconButton glass label="上一个" name="arrow.uturn.backward" onPress={steady(onUndo)} disabled={busy}/>}
    </View>
    <View style={styles.strip}>
      {pages.map(page=><Page key={page.at} track={track} at={page.at} current={page===here}>
        {page.draft?<Spelling cards={options} draft={page.draft} onDraft={keepDraft} onDone={finish}
          {...{roomy,steady,onSpeak}}/>:summary()}
      </Page>)}
    </View>
  </View>;
}
const styles=StyleSheet.create({
  fill:{flex:1},
  // In a browser a field that takes the focus would scroll a hidden overflow.
  strip:{flex:1,overflow:Platform.OS==='web'?/** @type {any} */ ('clip'):'hidden'},
  content:{flexGrow:1,paddingHorizontal:24,maxWidth:620,width:'100%',alignSelf:'center'},
  toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',width:'100%',alignSelf:'center',maxWidth:620,paddingHorizontal:24,paddingBottom:6},
  counter:{fontSize:17,fontWeight:'600',fontVariant:['tabular-nums'],flexShrink:1},
  balance:{width:44},
  prompt:{fontSize:23,fontWeight:'600',letterSpacing:-.4},
  phonetic:{fontSize:32,lineHeight:42,fontWeight:'500',letterSpacing:.2},
  // Not centred. The page would jump whenever the keyboard comes or goes.
  group:{gap:14},
  question:{gap:14,paddingBottom:14},
  hint:{alignSelf:'flex-start'},
  gone:{position:'absolute',left:0,right:0},
  summary:{flexGrow:1,justifyContent:'center',paddingVertical:16},
  done:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:7},
  title:{fontSize:32,flexShrink:1,fontWeight:'700',letterSpacing:-.9},
  result:{flexDirection:'row',gap:10,minHeight:48,alignItems:'center',paddingVertical:7},
  roomy:{minHeight:65},entry:{flex:1,gap:3},
  separator:{position:'absolute',height:StyleSheet.hairlineWidth,bottom:0,left:0,right:0},
  answer:{flexDirection:'row',gap:8,alignItems:'center',paddingHorizontal:4,minHeight:32},
  inputRow:{flexDirection:'row',alignItems:'center',paddingLeft:19,paddingRight:6,minHeight:56,borderRadius:28,borderCurve:'continuous'},
  listen:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  input:{position:'relative',zIndex:1,flex:1,minWidth:0,minHeight:46,fontSize:21},
  blankHint:{position:'absolute',left:21,fontSize:18},
  extras:{flexDirection:'row',gap:10},extra:{flex:1},
  rest:{alignItems:'center',justifyContent:'center',minHeight:46},
});
