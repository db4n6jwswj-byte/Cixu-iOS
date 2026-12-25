import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import Svg, {Circle, G, Path, Rect} from 'react-native-svg';
import {Action, alarm, IconButton, Label, pressedText, useTheme} from './ui';
import {Summary, praise} from './Exercise';
import {RoomBar} from './Room';
import {Page, useNativeDriver, useStrip} from './Strip';
import {feedback} from './feedback';
import {useBack} from './back';
import {proof, prefix, tip, solved} from './typeCase';

const rays=Array.from({length:24},(_,i)=>i);

// A printing press. Its wheel turns with every letter that is put in place.
function Press({turns}) {
  const t=useTheme();
  const wheel=useRef(new Animated.Value(turns)).current;
  useEffect(()=>{
    const roll=Animated.timing(wheel,{toValue:turns,duration:t.lessMotion?0:460,easing:Easing.out(Easing.cubic),useNativeDriver});
    roll.start();
    return ()=>roll.stop();
  },[wheel,turns,t.lessMotion]);
  const iron=t.dark?'#10202f':'#18354a', fine=t.dark?'#607181':'#527286', red=t.dark?'#e66849':'#c84025', gold=t.dark?'#f1b158':'#eda441', page='#fff2ce';
  return <View pointerEvents="none" accessible={false} style={styles.press}>
    <Svg width="100%" height="100%" viewBox="0 0 320 134">
      <Circle cx="190" cy="65" r="62" fill={gold} opacity={t.dark?.19:.48}/>
      <G stroke={red} strokeWidth="0.7" opacity="0.5">
        {rays.map(i=><Path key={i} d={'M190 6v'+(i%3?6:11)} transform={'rotate('+i*15+' 190 65)'}/>)}
      </G>
      <Path fill={red} d="M20 110h280v3H20zm8 6h225v1H28z"/>
      <Path fill={iron} d="M12 106h296v4H12zm41 12h231v1H53z"/>
      <Path fill={fine} d="M84 122h139v2H84zM39 102h59v4H39zm191 0h58v4h-58z"/>
      <G transform="rotate(-7 88 44)">
        <Path fill={fine} d="M58 25h87v44H58z"/>
        <Path fill={page} d="M55 22h88v44H55z"/>
        <Path fill={red} d="M61 29h20v19H61zm23 1h48v3H84z"/>
        <Path fill={page} d="M63 45h3l4-13h3l5 13h1v1h-6v-1h2l-1-3h-5l-1 3h2v1h-7z"/>
        <Path fill={red} d="M69.5 40.5h4L71.4 35z"/>
        <Path fill={iron} d="M84 36h38v2H84zm0 4h47v2H84zm0 4h30v2H84zm-23 8h53v1H61zm0 4h60v1H61z"/>
      </G>
      <Path fill={iron} d="M91 103l23-47 12 1v18h48V31h16v48l15 25h-22l-13-18h-45l-12 17z"/>
      <Path fill={red} d="M83 96h132v10H83zm9-27h91v7H92z"/>
      <Path fill={fine} d="M89 98h123v2H89zm8-19h76v5H97z"/>
      <Path fill={iron} d="M100 12h87v7h-87zm7 6h73v9h-73zm26 5h18v24h-18zm-23 23h66v12h-66zm-6 9h77v5h-77z"/>
      <Path fill={fine} d="M109 20h70v2h-70zm7 28h54v2h-54zM135 27h4v18h-4z"/>
      <Path stroke={page} strokeWidth="2" d="M131 32l22-4m-22 10l22-4m-22 10l22-4"/>
      <Rect x="99" y="60" width="85" height="7" rx="3" fill={red}/>
      <Path fill={page} d="M91 68h86v3H91zM83 88h39v2H83zm0 3h39v2H83zm0 3h39v2H83z"/>
      <Path fill={red} d="M32 88h47v14H32zm219-8h25v22h-25z"/>
      <Path fill={iron} d="M41 72h22v16H41zm213 4h19v6h-19zm-3 11h25v10h-25z"/>
      <Path fill={page} d="M45 76h14v2H45zm0 4h10v2H45zm-9 12h33v2H36zm0 4h25v2H36zm221-5h13v2h-13z"/>
    </Svg>
    <Animated.View style={[styles.wheel,{transform:[{rotate:wheel.interpolate({inputRange:[0,1],outputRange:['0deg','180deg']})}]}]}>
      <Svg width="100%" height="100%" viewBox="164 18 86 86">
        <Circle cx="207" cy="61" r="43" fill={iron}/>
        <Circle cx="207" cy="61" r="39" stroke={fine} strokeWidth="1.2" fill="none"/>
        <Circle cx="207" cy="61" r="34" fill={page}/>
        {[0,1,2,3,4,5].map(i=><Path key={i} d="M201 61l4-34h5l3 34z" fill={iron} transform={'rotate('+60*i+' 207 61)'}/>)}
        <Circle cx="207" cy="61" r="12" fill={iron}/>
        <Circle cx="207" cy="61" r="7" fill={red}/>
        <Circle cx="207" cy="61" r="3" fill={page}/>
        <Circle cx="207" cy="24" r="4" fill={red}/>
      </Svg>
    </Animated.View>
  </View>;
}

const lean=[-5,3,-2,5,-3,3,1,-4,6,-1,2,-4];
function Letter({slot,letter,used,small,onPress}) {
  const t=useTheme();
  const tilt=lean[slot%lean.length];
  const picked=useRef(new Animated.Value(used?1:0)).current;
  useEffect(()=>{
    const move=Animated.timing(picked,{toValue:used?1:0,duration:t.lessMotion?0:210,easing:Easing.out(Easing.cubic),useNativeDriver});
    move.start();
    return ()=>move.stop();
  },[picked,used,t.lessMotion]);
  return <Pressable accessibilityRole="button" accessibilityLabel={'字母 '+letter} accessibilityState={{disabled:used}} disabled={used} onPress={onPress}
    style={({pressed})=>[styles.letter,{minWidth:small?48:58,minHeight:small?52:64},pressed&&pressedText]}>
    <Animated.View style={{opacity:picked.interpolate({inputRange:[0,1],outputRange:[1,.16]}),transform:[{rotate:tilt+'deg'},
      {translateY:picked.interpolate({inputRange:[0,.45,1],outputRange:[tilt,tilt-9,tilt]})},
      {scale:picked.interpolate({inputRange:[0,1],outputRange:[1,.7]})}]}}>
      <Label maxFontSizeMultiplier={1.14} style={{fontFamily:t.serif,fontWeight:'700',lineHeight:undefined,
        fontSize:letter.length>2?20:letter.length>1?27:(small?34:41)+(slot%3)*2}}>{letter}</Label>
    </Animated.View>
  </Pressable>;
}

// One word. When its last letter is right it goes on by itself.
function Word({page,card,last,current,onAnswer,onNext,onPlaced,onSpeak,steady}) {
  const t=useTheme();
  const {width,height}=useWindowDimensions();
  const small=height<760||width<365;
  const count=page.letters.length;
  const [order,setOrder]=useState([]);
  const [shown,setShown]=useState(false);
  const live=useRef(order);
  const full=order.length===count, good=prefix(page,order);
  const right=full&&good===count, wrong=full&&!right, ended=right||shown;
  const next=useRef(onNext);
  next.current=onNext;
  useEffect(()=>{
    if (!right||shown||t.reader||!current) return;
    const timer=setTimeout(()=>next.current(true),praise);
    return ()=>clearTimeout(timer);
  },[right,shown,current,t.reader]);
  function place(list,cue) {
    if (!current||ended||list===live.current) return;
    live.current=list;
    setOrder(list);
    onPlaced(list.length/count);
    if (list.length<count) {feedback(cue);return;}
    const ok=prefix(page,list)===count;
    feedback(ok?'know':'miss');
    onAnswer(card,ok);
    if (ok) onSpeak(page.word);
  }
  function pick(slot) {if (!live.current.includes(slot)&&live.current.length<count) place([...live.current,slot],'detent');}
  // After a mistake the letters before it stay.
  function undo() {
    const list=live.current;
    if (list.length) place(list.slice(0,list.length===count?prefix(page,list):-1),'undo');
  }
  function hint() {onAnswer(card,false);place(tip(page,live.current),'select');}
  function reveal() {
    if (!current||ended) return;
    onAnswer(card,false);feedback('select');onSpeak(page.word);onPlaced(1);
    live.current=solved(page);
    setOrder(live.current);setShown(true);
  }
  // Every word stays on one line, whatever its length.
  const slot=Math.min(small?30:36,(Math.min(width,620)-48)/page.layout.length);
  const size=Math.min(slot*1.02,small?28:34);
  const key=(title,onPress,disabled=false)=><Pressable accessibilityRole="button" disabled={disabled} onPress={steady(onPress)}
    style={({pressed})=>[styles.key,{opacity:disabled?.4:1},pressed&&pressedText]}><Label style={{color:t.accent,fontSize:16}}>{title}</Label></Pressable>;
  return <ScrollView style={styles.fill} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} bounces={false}
    contentContainerStyle={[styles.content,{paddingBottom:Math.max(t.bottom+8,24)}]}>
    <View style={styles.clue}>
      <Label accessibilityRole="header" numberOfLines={4} style={{flex:1,fontSize:small?18:20,lineHeight:small?26:29,fontWeight:'600'}}>{page.clue}</Label>
      <IconButton label="听读音" name="speaker.wave.2" color={t.accent} onPress={()=>{feedback('select');onSpeak(page.word);}}/>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={'已排 '+order.length+' 个字母，共 '+count+' 个'} accessibilityHint="点按撤回"
      disabled={!order.length||ended} onPress={steady(undo)} style={styles.proof}>
      <View style={styles.slots}>
        {page.layout.map((part,i)=>{
          if (typeof part!=='number') return <Label key={i} style={{fontFamily:t.serif,fontSize:size,minWidth:slot*.6,textAlign:'center'}}>{part}</Label>;
          const filled=part<order.length, off=wrong&&page.tray[order[part]]!==page.letters[part];
          return <View key={i} style={{minWidth:slot-5,marginHorizontal:2.5,alignItems:'center'}}>
            <Label maxFontSizeMultiplier={1} style={{fontFamily:t.serif,fontWeight:'600',fontSize:size,lineHeight:Math.ceil(size*1.35),
              color:off?alarm(t):ended?t.accent:t.ink}}>{filled?page.tray[order[part]]:' '}</Label>
            <View style={{height:2,alignSelf:'stretch',borderRadius:1,backgroundColor:off?alarm(t):filled?t.accent:t.ink+'40'}}/>
          </View>;
        })}
      </View>
      <Label accessibilityLiveRegion="polite" style={[styles.note,{color:wrong?alarm(t):t.muted}]}>
        {right&&!shown?'对了':shown?'记一下，最后可以再练一次':wrong?'标红的位置不对，点一下从那里重排':order.length?'点上面可以撤回':'按顺序点下面的字母'}</Label>
    </Pressable>
    <View style={styles.tray}>
      {page.tray.map((letter,i)=><Letter key={i} slot={i} letter={letter} used={order.includes(i)||ended} small={small} onPress={steady(()=>pick(i))}/>)}
    </View>
    {/* The same height with and without the button. */}
    <View style={styles.keys}>
      {shown||right&&t.reader?<Action title={last?'完成':'下一个'} primary style={{flex:1}} onPress={steady(onNext)}/>:<>
        {key('撤回',undo,!order.length||ended)}{key('提示',hint,ended)}{key('看答案',reveal,ended)}</>}
    </View>
  </ScrollView>;
}

const pagesOf=cards=>cards.flatMap(card=>{
  const page=proof(card);
  return page?[{page,card}]:[];
});

/** Words whose letters lie about in disorder. */
export function PressRoom({first,again,retry,cards,onHome,onDetail,onSpeak,busy}) {
  const t=useTheme();
  const {height,fontScale}=useWindowDimensions();
  const recent=useRef(new Set()).current;
  const {pages,here,track,turn,steady}=useStrip(()=>({round:pagesOf(first),index:0,answers:new Map()}));
  const {round,index,answers}=here, over=index>=round.length;
  const [placed,setPlaced]=useState(0);
  function begin(cards) {
    const round=pagesOf(cards);
    if (!round.length) return;
    feedback('start');
    setPlaced(0);
    turn({round,index:0,answers:new Map()});
  }
  // The page that turns by itself lets the voice finish the word.
  function go(to,alone) {
    if (!alone) onSpeak('');
    if (to>=round.length) {
      for (const {card} of round) recent.add(card.id);
      feedback('complete');
    } else {setPlaced(0);feedback('next');}
    turn({round,index:to,answers});
  }
  const answer=(card,ok)=>{if (!answers.has(card.id)) answers.set(card.id,ok);};
  useBack(true,steady(onHome));
  return <View style={styles.fill} onAccessibilityEscape={onHome}>
    <RoomBar title={'排字母'+(over?'':'　'+(index+1)+' / '+round.length)} onClose={onHome}/>
    {!over&&height-t.top-t.bottom>=690&&fontScale<=1.2?<Press turns={index+placed}/>:null}
    <View style={styles.strip}>
      {pages.map(entry=>{
        const item=entry.round[entry.index];
        return <Page key={entry.at} track={track} at={entry.at} current={entry===here}>
          {item?<Word {...item} {...{steady,onSpeak}} last={entry.index===entry.round.length-1} current={entry===here}
            onAnswer={answer} onNext={alone=>go(entry.index+1,alone===true)} onPlaced={setPlaced}/>:
            <Summary items={entry.round.map(({card})=>card)} answers={entry.answers} {...{cards,onDetail,onHome,steady,busy}}
              onAgain={()=>begin(again(recent))} onRetry={missed=>begin(retry(missed))}/>}
        </Page>;
      })}
    </View>
  </View>;
}

const styles=StyleSheet.create({
  fill:{flex:1},
  strip:{flex:1,overflow:'hidden'},
  press:{alignSelf:'center',width:'74%',maxWidth:380,aspectRatio:320/134,marginTop:4},
  wheel:{position:'absolute',left:164/3.2+'%',top:18/1.34+'%',width:86/3.2+'%',height:86/1.34+'%'},
  content:{flexGrow:1,paddingHorizontal:24,maxWidth:620,width:'100%',alignSelf:'center'},
  clue:{flexDirection:'row',alignItems:'center',gap:8,marginTop:16,marginRight:-10},
  proof:{paddingTop:18,paddingBottom:6,minHeight:110},
  slots:{flexDirection:'row',justifyContent:'center',alignItems:'flex-end'},
  note:{fontSize:14,lineHeight:20,marginTop:14,textAlign:'center'},
  tray:{flexGrow:1,flexDirection:'row',alignItems:'center',alignSelf:'center',justifyContent:'center',flexWrap:'wrap',alignContent:'center',columnGap:2,width:'100%',maxWidth:480,paddingVertical:8},
  letter:{alignItems:'center',justifyContent:'center',paddingHorizontal:2},
  keys:{flexDirection:'row',alignItems:'center',justifyContent:'space-evenly',minHeight:56},
  key:{minWidth:72,minHeight:48,justifyContent:'center',alignItems:'center'},
});
