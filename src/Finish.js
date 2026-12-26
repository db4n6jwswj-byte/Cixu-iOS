import React, {useLayoutEffect,useRef, useState} from 'react';
import {Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions} from 'react-native';
import {Action, Appear, Glass, IconButton, Label, pressedText, useTheme} from './ui';
import {PixelMark,StudyTrack} from './StudyPixels';
import {FestivalStamp} from './FestivalStamp';
import {gradeLabel} from './gradePresentation';
import {cardById} from './learningIndex';
import {finishRowMotion} from './finishMotion';
import {themeMotion,movingAllowed} from './themeMotion';
import {MotionVisibilityContext} from './MotionVisibility';
import {missedItems} from './round';
import {feedback} from './feedback';
import {commonMeaning} from './meaningGuide';
import {studyExamples, isTarget, normalize} from './dictionary';
import {localDay} from './dayCardsData';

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

export function Finish({round,state,onHome,onMore,onUndo,onDetail,onSpeak,busy,moreTitle,onPractice,onDaily=undefined}) {
  const misses=missedItems(round).length;
  const practiced=round.items.some(q=>q.practice);
  const t=useTheme();
  const {height,width,fontScale}=useWindowDimensions();
  const roomy=height-t.top-t.bottom>=690&&fontScale<=1.2;
  const compact=height-t.top-t.bottom<635;
  const narrow=width/fontScale<370;
  const retryTitle='重练错词 · '+misses+' 词';
  // The summary and spelling exercise are two views of this completed round.
  // Going back to the summary keeps the draft until the round is closed.
  const [inSpelling,setInSpelling]=useState(false);
  const [spelling,setSpelling]=useState(0);
  const [input,setInput]=useState('');
  const [checked,setChecked]=useState(false);
  const field=useRef(null);
  const revealed=useRef(0);
  // The summary and the exercise share the toolbar and lie where the other's
  // buttons were. The second half of the tap that switched between them must
  // not leave the group, start something else, or show an answer.
  const switched=useRef(-Infinity);
  const turn=value=>{switched.current=performance.now();setInSpelling(value);};
  const steady=action=>(...args)=>performance.now()-switched.current>=350?action(...args):false;
  const recipe=themeMotion(t),visible=React.useContext(MotionVisibilityContext);
  const moving=movingAllowed(t,visible);
  const arrived=useRef(false),arrival=useRef(new Animated.Value(moving?0:1)).current;
  useLayoutEffect(()=>{
    if (!moving||arrived.current) {arrived.current=true;arrival.setValue(1);return;}
    // The summary mounts only after the saved round is complete. Returning
    // from another panel or the background never replays completion.
    arrived.current=true;
    const settle=Animated.timing(arrival,{toValue:1,duration:recipe.finish,
      easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
    settle.start();
    return ()=>settle.stop();
  },[arrival,moving,recipe]);
  const results=new Map(round.answers.map(a=>[a.id,a.grade]));
  const cards=[...results.keys()].map(id=>cardById(state,id)).filter(Boolean);
  const options=cards.filter(c=>results.get(c.id)!==0);
  const active=inSpelling?options[spelling]:null;
  const hasDraft=spelling>0||!!input||checked;
  const correct=active&&normalize(input.trim())===normalize(active.word.trim());
  const review=checked&&!correct;
  const advance=spelling+1<options.length?'下一个':'完成';
  const reveal=()=>{
    field.current?.blur();
    setChecked(true);
    revealed.current=performance.now();
  };
  // 下一个 and 重试 take the place of 检查 and 显示答案. A double tap must not
  // skip the answer.
  const early=()=>performance.now()-revealed.current<350;
  // Return only checks this word. A second submit must never skip feedback.
  const check=(value=input)=>{
    if (checked||!value.trim()) return false;
    feedback(normalize(value.trim())===normalize(active.word.trim())?'know':'miss');
    setInput(value);
    reveal();
  };
  const retry=()=>{
    if (early()) return false;
    setChecked(false);
    field.current?.focus();
  };
  const next=()=>{
    if (!checked||early()) return false;
    feedback(spelling+1<options.length?'next':'select');
    if (spelling+1<options.length) setSpelling(spelling+1);
    else {turn(false);setSpelling(0);}
    setInput('');setChecked(false);
  };
  const uncertain=[...results.values()].filter(grade=>grade===1).length;
  const back=steady(active?()=>turn(false):onHome);
  const prompt=active?blanked(active):'';
  const spellingMeaning=active?commonMeaning(active).meaning:'';
  return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={styles.fill}
    onAccessibilityEscape={back}>
      <View style={[styles.toolbar,{paddingTop:Math.max(t.top,8)}]}>
        <IconButton glass label={active?'返回本组':'回到首页'} name={active?'chevron.left':'xmark'} onPress={back} disabled={busy}/>
        {active?<Label numberOfLines={1} adjustsFontSizeToFit style={[styles.counter,{fontFamily:t.body}]}>拼写　<Text style={{fontFamily:t.mono}}>{spelling+1} / {options.length}</Text></Label>:null}
        {active?<View style={styles.balance}/>:<IconButton glass label="上一个" name="arrow.uturn.backward" onPress={steady(onUndo)} disabled={busy}/>}
      </View>
    <ScrollView key={active?active.id:'summary'} style={styles.fill} keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content,{paddingBottom:compact&&!active?Math.max(t.bottom+4,10):Math.max(t.bottom+8,24)}]}>
      {active?<View style={[styles.group,{paddingTop:roomy?18:4}]}>
        <StudyTrack index={spelling} completed={spelling+Number(checked)} total={options.length}
          reduced={t.lessMotion} color={t.accent} label="拼写进度" theme={t}/>
        <Label accessibilityRole="header" style={styles.prompt}>{checked?spellingMeaning:maskAnswer(spellingMeaning,active.word).masked}</Label>
        {prompt?<Label style={{fontFamily:t.serif,fontSize:18,lineHeight:26,color:t.muted}}>{prompt}</Label>:null}
        <Glass tone="field" radius={23}>
        <View style={styles.inputRow}>
          <TextInput ref={field} autoFocus={!checked} value={input} onChangeText={v=>{setInput(v);setChecked(false);}} accessibilityLabel="拼写单词"
            onSubmitEditing={e=>check(e.nativeEvent.text)} autoCapitalize="none" autoComplete="off" autoCorrect={false} spellCheck={false}
            keyboardAppearance={t.dark?'dark':'light'} selectionColor={t.accent} returnKeyType="done"
            clearButtonMode="while-editing"
            style={[styles.input,{fontFamily:t.latin,color:t.ink}]} placeholder="Type the word" placeholderTextColor={t.muted}/>
          <IconButton name="speaker.wave.2.fill" color={t.accent} label="听发音" onPress={()=>{feedback('select');onSpeak(active.word);}}/>
        </View>
        </Glass>
        <Appear shown={checked} style={styles.answer}>{checked?<>
          <PixelMark name={correct?'check':'flag'} color={t.accent} size={18}/>
          <Label accessibilityLiveRegion="polite" style={{color:t.ink,fontFamily:t.body,fontSize:18,flexShrink:1,fontWeight:'500'}}>
            {correct?'正确':<>正确拼写：<Text style={{fontFamily:t.latin}}>{active.word}</Text></>}
          </Label>
        </>:null}</Appear>
        <Action title={review?'重试':checked?advance:'检查'} onPress={steady(review?retry:checked?next:()=>check())} primary disabled={!input.trim()&&!checked}/>
        {(!checked||review)&&<Pressable accessibilityRole="button" onPress={steady(review?next:reveal)} style={({pressed})=>[styles.rest,pressed&&pressedText]}>
          <Label style={{color:t.accent}}>{review?advance:'显示答案'}</Label>
        </Pressable>}
      </View>:<>
        <View style={[styles.summary,compact&&{paddingVertical:7}]}>
          <View style={[styles.done,compact&&{marginBottom:3}]}>
            <Animated.View pointerEvents="none" style={{
              opacity:arrival,
              transform:[{scale:arrival.interpolate({inputRange:[0,.72,1],outputRange:[.94,1.025,1]})}],
            }}>
              <Glass tone="lens" radius={21} style={{height:42,width:42,justifyContent:'center',alignItems:'center'}}>
                {t.festival?<View><FestivalStamp id={t.festival.id} dark={t.dark} size={30}/></View>:
                  <PixelMark name="cup" size={24} color={t.accent}/>}
              </Glass>
            </Animated.View>
          <Label accessibilityRole="header" style={[styles.title,compact&&{fontSize:28}]} adjustsFontSizeToFit numberOfLines={1}>本组完成</Label>
          </View>
          <Label accessibilityLabel={practiced?'重练不计入学习记录。':cards.length+' 个词，'+(uncertain?uncertain+' 个不认识':'全部认识')}
            style={{fontFamily:t.serif,fontSize:17,color:t.muted,lineHeight:23}}>
            {practiced?'Practice won’t change your progress.':
              cards.length+(cards.length===1?' word':' words')+'  ·  '+(uncertain?uncertain+' to review':'All known')}
          </Label>
          <View style={{marginTop:roomy?25:compact?6:14}}>
            {cards.map((c,i)=><Animated.View key={c.id} style={{
              opacity:arrival.interpolate({inputRange:[0,finishRowMotion(i,cards.length).start,1],outputRange:[.72,.72,1]}),
              transform:[{translateY:arrival.interpolate({inputRange:[0,1],outputRange:[Math.min(8,finishRowMotion(i,cards.length).offset*.38),0]})}],
            }}><Pressable style={({pressed})=>[styles.result,roomy&&styles.roomy,compact&&styles.compact,pressed&&pressedText]}
              onPress={steady(()=>onDetail(c))} accessibilityRole="button">
              <View style={styles.entry}>
                <Label style={{fontFamily:t.latin,fontWeight:'500',fontSize:20}} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.7}>{c.word}</Label>
                {roomy?<Label numberOfLines={1} style={{fontSize:14,color:t.muted}}>{commonMeaning(c).focus||commonMeaning(c).meaning}</Label>:null}
              </View>
              <Label style={{fontSize:14,color:results.get(c.id)===1?t.accent:t.muted}}>{gradeLabel(results.get(c.id))}</Label>
              <PixelMark name={results.get(c.id)===1?'flag':results.get(c.id)===0?'star':'check'}
                color={results.get(c.id)===1?t.accent:t.muted} size={15}/>
              {i<cards.length-1 && <View pointerEvents="none" style={[styles.separator,{backgroundColor:t.ink+'20'}]}/>}
            </Pressable></Animated.View>)}
          </View>
        </View>
        <View style={{gap:compact?7:11}}>
          {!!moreTitle&&<Action title={moreTitle} primary={!hasDraft} onPress={steady(onMore)} disabled={busy}/>}
          {(!!misses||!!options.length)&&<View style={styles.extras}>
            {!!misses&&<View style={styles.extra}><Action title={narrow?'重练错词':retryTitle} accessibilityLabel={retryTitle}
              primary={!moreTitle&&!hasDraft} onPress={steady(onPractice)} disabled={busy}/></View>}
            {!!options.length&&<View style={styles.extra}><Action title={hasDraft?'继续拼写':'拼写练习'} primary={hasDraft||(!moreTitle&&!misses)} onPress={steady(()=>{feedback('start');turn(true);})} disabled={busy}/></View>}
          </View>}
          <View style={styles.footer}>
            <Pressable accessibilityRole="button" onPress={steady(onHome)}
              style={({pressed})=>[styles.footerLink,styles.rest,pressed&&pressedText]}>
              <Label style={{color:onDaily?t.muted:t.accent}}>返回首页</Label>
            </Pressable>
            {!!onDaily&&<Pressable accessibilityRole="button" accessibilityLabel="今日随手刷"
              accessibilityHint="翻看今天学过和复习过的词，不改变学习记录" disabled={busy}
              onPress={steady(()=>onDaily(localDay(Date.now())))}
              style={({pressed})=>[styles.footerLink,styles.rest,pressed&&pressedText]}>
              <Label style={{color:t.accent,fontWeight:'500'}}>今日随手刷</Label>
            </Pressable>}
          </View>
        </View>
      </>}
    </ScrollView>
  </KeyboardAvoidingView>;
}
const styles=StyleSheet.create({
  fill:{flex:1},content:{flexGrow:1,paddingHorizontal:24,maxWidth:620,width:'100%',alignSelf:'center'},
  toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',width:'100%',alignSelf:'center',maxWidth:620,paddingHorizontal:24,paddingBottom:6},
  counter:{fontSize:17,fontWeight:'600',fontVariant:['tabular-nums'],flexShrink:1},
  balance:{width:44},
  prompt:{fontSize:23,fontWeight:'600',letterSpacing:-.4},
  // Not centred. The page would jump whenever the keyboard comes or goes.
  group:{gap:14},
  summary:{flexGrow:1,justifyContent:'center',paddingVertical:16},
  done:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:7},
  title:{fontSize:32,flexShrink:1,fontWeight:'700',letterSpacing:-.9},
  result:{flexDirection:'row',gap:10,minHeight:48,alignItems:'center',paddingVertical:7},
  roomy:{minHeight:65},compact:{minHeight:44},entry:{flex:1,gap:3},
  separator:{position:'absolute',height:StyleSheet.hairlineWidth,bottom:0,left:0,right:0},
  answer:{flexDirection:'row',gap:8,alignItems:'center',paddingHorizontal:4,minHeight:32},
  inputRow:{flexDirection:'row',alignItems:'center',paddingLeft:19,paddingRight:6,minHeight:56},
  input:{position:'relative',zIndex:1,flex:1,minWidth:0,minHeight:46,fontSize:21},
  extras:{flexDirection:'row',gap:10},extra:{flex:1},
  footer:{flexDirection:'row',flexWrap:'wrap',columnGap:10},
  footerLink:{flexGrow:1,flexBasis:110},
  rest:{alignItems:'center',justifyContent:'center',minHeight:46},
});
