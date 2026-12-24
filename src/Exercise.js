import React, {useEffect, useRef, useState} from 'react';
import {Keyboard, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {Action, alarm, Glyph, Label, pressedText, Text, useTheme} from './ui';
import {PixelKey} from './PixelKey';
import {Spelling} from './Finish';
import {RoomBar} from './Room';
import {Page, doubleTap, useStrip} from './Strip';
import {feedback} from './feedback';
import {useBack} from './back';
import {previewMeaning} from './libraryData';
import {gap} from './practice';

const titles={pairs:'搭配补全',choice:'选词填空',listen:'听音拼写',phonetic:'看音标拼写'};
// Long enough to see that it was right.
export const praise=850;

// One of the four words. After the answer it says what it means.
function Option({word,meaning,state,onPress}) {
  const t=useTheme();
  const wrong=state==='wrong',right=state==='right';
  // Only the right one is filled: a red theme has a red accent.
  const ink=right?t.buttonInk:wrong?t.muted:t.ink;
  return <PixelKey t={t} label={word+(right?'，正确答案':wrong?'，选错了':'')} disabled={state!=='open'} onPress={onPress} tone={right?'action':'control'}
    style={state==='other'&&{opacity:.5}} faceStyle={styles.option}>
    <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.7} style={[styles.word,{fontFamily:t.latin,color:ink},wrong&&{textDecorationLine:'line-through'}]}>{word}</Label>
    {right||wrong?<>
      <Label numberOfLines={1} style={[styles.gloss,{color:ink}]}>{previewMeaning(meaning)}</Label>
      <Glyph name={right?'checkmark':'xmark'} size={17} color={right?ink:alarm(t)}/>
    </>:null}
  </PixelKey>;
}

// A right answer goes on by itself. A mistake stays until it was read.
function Question({question,last,current,onAnswer,onNext,steady}) {
  const t=useTheme();
  const {answer,text,translation,options,line}=question;
  const [picked,setPicked]=useState('');
  const right=picked===answer, stays=!!picked&&(!right||t.reader);
  const next=useRef(onNext);
  next.current=onNext;
  useEffect(()=>{
    if (!right||t.reader||!current) return;
    const timer=setTimeout(()=>next.current(),praise);
    return ()=>clearTimeout(timer);
  },[right,current]);
  const answered=useRef(false), since=useRef(0);
  function pick(word) {
    if (answered.current) return;
    answered.current=true;
    since.current=performance.now();
    const correct=word===answer;
    feedback(correct?'know':'miss');
    setPicked(word);
    onAnswer(question.card,correct);
  }
  const {height}=useWindowDimensions();
  const long=line.length>42, parts=text.split(gap);
  let at=0;
  return <ScrollView style={styles.fill} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}
    contentContainerStyle={[styles.content,{paddingBottom:Math.max(t.bottom+8,24)}]}>
    {/* From a fixed height down, so the line keeps its place when it grows. */}
    <View style={[styles.asked,{paddingTop:Math.max(20,height*.14)}]}>
      <Text accessibilityRole="header" accessibilityLanguage="en-US" accessibilityLabel={picked?line:parts.join(' 空格 ')}
        style={{fontFamily:t.serif,color:t.ink,fontSize:long?22:29,lineHeight:long?33:40,fontWeight:'600',letterSpacing:-.4}}>
        {parts.map((part,i)=>{
          at+=part.length;
          // As it stands in the line, with a capital where it has one.
          const own=line.slice(at,at+answer.length);
          at+=own.length;
          return <React.Fragment key={i}>{part}{i<parts.length-1?
            <Text style={{color:picked?t.accent:t.muted}}>{picked?own:gap}</Text>:null}</React.Fragment>;
        })}
      </Text>
      <Label style={{fontSize:17,lineHeight:25,color:t.muted}}>{translation}</Label>
    </View>
    <View style={styles.options}>
      {options.map(({word,meaning})=><Option key={word} {...{word,meaning}} onPress={steady(()=>pick(word))}
        state={!picked?'open':word===answer?'right':word===picked?'wrong':'other'}/>)}
    </View>
    {/* It has its place from the start, so nothing moves when it comes. */}
    <View style={styles.next}>{stays?<Action title={last?'完成':'下一题'} primary
      onPress={()=>{if (performance.now()-since.current>=doubleTap) steady(onNext)();}}/>:null}</View>
  </ScrollView>;
}

export function Summary({items,answers,cards,onAgain,onRetry,onDetail,onHome,steady,busy}) {
  const t=useTheme();
  const missed=items.filter(({id})=>!answers.get(id));
  // The mistakes come first, they are what is left to look at.
  const rows=[...missed,...items.filter(({id})=>answers.get(id))].map(card=>cards.find(({id})=>id===card.id)||card);
  return <ScrollView style={styles.fill} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}
    contentContainerStyle={[styles.content,{paddingBottom:Math.max(t.bottom+8,24)}]}>
    <View style={styles.summary}>
      <View style={styles.done}>
        <Glyph name="checkmark.circle" size={34} color={t.accent}/>
        <Label accessibilityRole="header" style={styles.title} adjustsFontSizeToFit numberOfLines={1}>练完了</Label>
      </View>
      <Label style={{color:t.muted,lineHeight:23}}>{items.length+' 题，'+(missed.length?'答对 '+(items.length-missed.length)+' 题':'全部答对')}</Label>
      <View style={{marginTop:14}}>
        {rows.map((card,i)=><Pressable key={card.id} accessibilityRole="button" onPress={steady(()=>onDetail(card))}
          style={({pressed})=>[styles.row,i>0&&{borderTopWidth:StyleSheet.hairlineWidth,borderColor:t.ink+'20'},pressed&&pressedText]}>
          <Label numberOfLines={1} style={{fontFamily:t.serif,fontWeight:'500',fontSize:19,maxWidth:'50%'}}>{card.word}</Label>
          <Label numberOfLines={1} style={[styles.fill,{fontSize:14,color:t.muted}]}>{previewMeaning(card.meaning)}</Label>
          {i<missed.length?<Label style={{fontSize:14,color:t.accent}}>答错</Label>:null}
          <Glyph name="chevron.right" color={t.muted} size={12}/>
        </Pressable>)}
      </View>
    </View>
    <View style={{gap:11}}>
      <Action title="再练一组" primary onPress={steady(onAgain)} disabled={busy}/>
      {missed.length?<Action title={'重练错词 · '+missed.length+' 词'} onPress={steady(()=>onRetry(missed))} disabled={busy}/>:null}
      <Pressable accessibilityRole="button" onPress={steady(onHome)} style={({pressed})=>[styles.rest,pressed&&pressedText]}>
        <Label style={{color:t.accent}}>返回首页</Label></Pressable>
    </View>
  </ScrollView>;
}

/** Ten questions and what came of them, then as many rounds as one likes. */
export function Exercise({mode,first,again,retry,cards,onHome,onDetail,onSpeak,busy}) {
  const t=useTheme();
  const {height,fontScale}=useWindowDimensions();
  const roomy=height-t.top-t.bottom>=690&&fontScale<=1.2;
  const recent=useRef(new Set()).current;
  const {pages,here,track,turn,steady}=useStrip(()=>({round:first,index:0,answers:new Map()}));
  const {round,index,answers}=here, over=index>=round.length;
  const cardOf=item=>item.card||item, asking=mode==='choice'||mode==='pairs';
  const [word,setWord]=useState(null); // The one that is being spelled.
  const position=asking?index:Math.max(0,round.findIndex(card=>card.id===word));
  function begin(next) {
    if (!next.length) return;
    feedback('start');
    setWord(null);
    turn({round:next,index:0,answers:new Map()});
  }
  function go(to) {
    onSpeak('');
    if (to>=round.length) {
      for (const item of round) recent.add(cardOf(item).id);
      Keyboard.dismiss();
      feedback('complete');
    } else feedback('next');
    turn({round,index:to,answers});
  }
  // The first try counts. After a mistake the word is spelled once more.
  const answer=(card,ok)=>{if (!answers.has(card.id)) answers.set(card.id,ok);};
  useBack(true,steady(onHome));
  return <View style={styles.fill} onAccessibilityEscape={onHome}>
    <RoomBar title={titles[mode]+(over?'':'　'+(position+1)+' / '+round.length)} onClose={onHome} thing={mode}/>
    <View style={styles.strip}>
      {pages.map(page=>{
        const current=page===here, item=page.round[page.index];
        return <Page key={page.at} track={track} at={page.at} current={current}>
          {!item?<Summary items={page.round.map(cardOf)} answers={page.answers} {...{cards,onDetail,onHome,steady,busy}}
            onAgain={()=>begin(again(recent))} onRetry={missed=>begin(retry(missed))}/>:
            asking?<Question question={item} last={page.index===page.round.length-1} {...{current,steady}}
              onAnswer={answer} onNext={()=>go(page.index+1)}/>:
              <Spelling clue={mode==='phonetic'?'phonetic':'sound'} cards={page.round} draft={{id:page.round[0].id,input:'',shown:false}} {...{roomy,steady,onSpeak}}
                onAnswer={answer} onDraft={draft=>setWord(draft.id)} onDone={()=>go(page.round.length)}/>}
        </Page>;
      })}
    </View>
  </View>;
}

const styles=StyleSheet.create({
  fill:{flex:1},
  strip:{flex:1,overflow:'hidden'},
  content:{flexGrow:1,paddingHorizontal:24,maxWidth:620,width:'100%',alignSelf:'center'},
  asked:{flexGrow:1,gap:12,paddingBottom:24},
  options:{gap:11},
  option:{minHeight:58,paddingHorizontal:20,paddingBottom:3,flexDirection:'row',alignItems:'center',gap:12},
  word:{fontSize:20,fontWeight:'500',flexShrink:0,maxWidth:'62%'},
  gloss:{flex:1,fontSize:14,textAlign:'right'},
  next:{height:54,marginTop:22},
  summary:{flexGrow:1,justifyContent:'center',paddingVertical:16},
  done:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:7},
  title:{fontSize:32,flexShrink:1,fontWeight:'700',letterSpacing:-.9},
  row:{flexDirection:'row',gap:12,minHeight:47,alignItems:'center'},
  rest:{alignItems:'center',justifyContent:'center',minHeight:46},
});
