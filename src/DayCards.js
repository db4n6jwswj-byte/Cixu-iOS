import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Animated, AppState, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {SvgXml} from 'react-native-svg';
import {Glyph, IconButton, Label, pressedText, SlidePicker, useTheme, Text} from './ui';
import {RoomBar} from './Room';
import {feedback} from './feedback';
import {stopVoice} from './pronunciation';
import {studyExamples} from './dictionary';
import {cardPhonetic} from './ipa';
import {useBack} from './back';
import {dayPoint,dayTap,daySwipe,dayDrag,dayCursor,daySettle} from './daySwipe';
import {inkDay,inkNight,plates,plateAt,pressPlate} from './postcardArt';
import {cardTurn} from './cardTurn';
import {dayAlbum,dayRows,dayPiles,dayStep,localDay,focusedDay,restartDay,readPile,readDay,writeDay,openingDay,rememberDay} from './dayCardsData';
import {readPreference,writePreference} from './preferences';

const native=Platform.OS!=='web';
// Artwork bleeds to the paper edge. Labels, including the ones above the
// paper, share a single reading margin relative to the actual sheet width.
const edge=16;
const paperInset=cardWidth=>Math.max(19,Math.min(30,Math.round(cardWidth*.07)));
const two=n=>String(n).padStart(2,'0');
function dateText(time) {
  const d=new Date(time);
  return (d.getMonth()+1)+'月'+d.getDate()+'日';
}
function issue(item) {
  const stamp=new Date(item.time);
  const type=item.learn?(item.review?'新学，已复习':'新学'):'复习';
  return type+'　'+two(stamp.getHours())+':'+two(stamp.getMinutes());
}
function heading(word,width) {
  const longest=word.split(/\s+/).reduce((n,part)=>Math.max(n,part.length),0);
  return Math.max(23,Math.min(width*.163,64,(width-44)/(.54*Math.max(1,longest))));
}

function Artwork({plate,dark}) {
  const xml=useMemo(()=>pressPlate(plate,dark),[plate,dark]);
  return <View pointerEvents="none" accessible={false} style={s.plate}>
    <SvgXml xml={xml} width="100%" height="100%"/>
  </View>;
}

function paperProps(colors) {
  return [s.paper,{backgroundColor:colors.stock}];
}
// An idle scroll view can take a sideways gesture away from the cards. Only a
// card that is longer than its paper scrolls.
const Paging=React.createContext(false);
function CardScroll({colors,children}) {
  const paging=React.useContext(Paging);
  const [viewport,setViewport]=useState(0);
  const [height,setHeight]=useState(0);
  const canScroll=viewport>0&&height>viewport+1&&!paging;
  return <ScrollView style={paperProps(colors)} contentContainerStyle={s.grow}
    contentInsetAdjustmentBehavior="never" bounces={false} alwaysBounceVertical={false}
    directionalLockEnabled scrollsToTop={false} scrollEnabled={canScroll}
    disableScrollViewPanResponder onLayout={e=>setViewport(e.nativeEvent.layout.height)}
    onContentSizeChange={(_,h)=>setHeight(h)}>{children}</ScrollView>;
}
const Front=React.memo(function Front(/** @type {any} */ {item,plate,width,colors,dark,press,compact}) {
  const t=useTheme();
  const {word,deck}=item.card;
  const inset=paperInset(width);
  const ipa=cardPhonetic(item.card);
  const fontSize=heading(word,width);
  const face=<View style={s.face}>
    <View style={[s.meta,{paddingHorizontal:inset,paddingVertical:compact?18:inset}]}>
      <View style={s.flex}>
        <Text style={[s.issue,{fontFamily:t.body,color:colors.seal,fontWeight:'600'}]}>{issue(item)}</Text>
        <Text numberOfLines={2} style={[s.deck,{fontFamily:t.body,color:colors.secondary}]}>{deck}</Text>
      </View>
    </View>
    <View style={s.heading}>
      <Text adjustsFontSizeToFit numberOfLines={native&&word.length<=20?1:undefined} minimumFontScale={.46}
        style={[s.word,{fontFamily:t.serif,fontSize,color:colors.ink,letterSpacing:-fontSize*.027}]} accessibilityLanguage="en-US">{word}</Text>
      {!!ipa&&<Text style={[s.ipa,{color:colors.secondary}]}>{ipa.startsWith('/')||ipa.startsWith('[')?ipa:'/'+ipa+'/'}</Text>}
    </View>
    <Text style={[s.name,{fontFamily:t.body,color:colors.secondary,paddingHorizontal:inset}]}>{plates[plate].name}</Text>
    <Artwork {...{plate,dark}}/>
  </View>;
  return <CardScroll colors={colors}>
      <Pressable {...press} style={s.grow} accessibilityRole="button" accessibilityLabel={word+'，'+issue(item)+'，查看释义'}
        accessibilityHint="点按翻面，长按暂看释义，左右滑动换卡。随手刷不计入学习。">{face}</Pressable>
    </CardScroll>;
});

const Reverse=React.memo(function Reverse(/** @type {any} */ {item,colors,example,press,compact,width}) {
  const t=useTheme();
  const {word}=item.card;
  return <CardScroll colors={colors}>
    <Pressable {...press} accessibilityRole="button" accessibilityHint="点按返回单词正面"
      style={[s.grow,s.reverse,{paddingHorizontal:paperInset(width),paddingVertical:compact?19:28}]}>
      <Text style={[s.issue,{fontFamily:t.body,color:colors.seal,fontWeight:'600'}]}>{issue(item)}</Text>
      <Text style={[s.answerWord,{fontFamily:t.serif,color:colors.ink,marginTop:compact?12:20}]} accessibilityLanguage="en-US">{word}</Text>
      <Text style={[s.meaning,{fontFamily:t.body,color:colors.ink,marginTop:compact?10:15}]}>
        {item.card.meaning}
      </Text>
      {!!example?.en&&<View style={[s.example,compact&&s.compactExample,{borderColor:colors.line}]}>
        <Text style={[s.en,{fontFamily:t.serif,color:colors.ink}]} accessibilityLanguage="en-US">{example.en}</Text>
        {!!example.zh&&<Text style={[s.zh,{fontFamily:t.body,color:colors.secondary}]}>{example.zh}</Text>}
      </View>}
    </Pressable>
  </CardScroll>;
});

// Keep native timing off the gesture hot path. A stopped animation may
// report its last presentation value asynchronously on iOS. Ignore that
// callback if a newer drag or button command has already taken control.
function motionAxis(initial) {
  const value=new Animated.Value(initial);
  let destination=initial,serial=0,playing=false;
  function stop(){
    serial++;
    if(playing)value.stopAnimation();
    playing=false;
  }
  function catchUp(resume){
    if(!playing){resume(destination);return;}
    const token=++serial;
    playing=false;
    value.stopAnimation(visible=>{
      if(serial!==token)return;
      if(Number.isFinite(visible))destination=visible;
      resume(destination);
    });
  }
  function set(target){
    stop();
    destination=target;
    value.setValue(target);
  }
  function glide(target,duration,easing,done){
    stop();
    const token=serial;
    destination=target;
    if(!duration){value.setValue(target);done?.();return;}
    playing=true;
    Animated.timing(value,{toValue:target,duration,easing,useNativeDriver:native})
      .start(({finished})=>{
        if(serial!==token)return;
        playing=false;
        if(finished)done?.();
      });
  }
  return {value,set,catchUp,glide,stop};
}

// Both scroll positions survive the turn. Paper, artwork and text share
// the same transform, with the lettering at exact unit scale at rest.
const Flip=React.memo(function Flip(/** @type {any} */ {item,colors,plate,width,dark,back,compact,reduced,onFlip,live}) {
  const paging=React.useContext(Paging);
  const turn=useMemo(()=>motionAxis(back?1:0),[]);
  const layers=useMemo(()=>cardTurn(turn.value,width),[turn,width]);
  const example=useMemo(()=>studyExamples(item.card)[0],[item]);
  const hold=useRef(false),contact=useRef(null);
  const tap=useRef(onFlip);
  tap.current=onFlip;
  const settle=(face,ms)=>turn.glide(+face,reduced?0:ms,Easing.bezier(.3,.14,.56,1));
  const lastFace=useRef(back);
  useLayoutEffect(()=>{
    if(!live||reduced)turn.set(+back);
    else if(lastFace.current!==back)settle(back,270);
    lastFace.current=back;
  },[back,live,reduced,turn]);
  useLayoutEffect(()=>()=>turn.stop(),[turn]);
  const press=useMemo(()=>({
    delayLongPress:315,
    onPressIn:e=>{hold.current=false;contact.current=dayPoint(e.nativeEvent);},
    onTouchEnd:e=>{if(!dayTap(contact.current,e.nativeEvent))contact.current=false;},
    onPress:e=>{
      const start=contact.current;
      contact.current=null;
      const keyboard=e.nativeEvent.detail===0&&!e.nativeEvent.changedTouches;
      if(!hold.current&&(keyboard||(start!==false&&dayTap(start,e.nativeEvent))))tap.current();
    },
    onLongPress:()=>{hold.current=true;feedback('select');settle(!back,165);},
    onPressOut:()=>{
      if(hold.current)settle(back,165);
    },
  }),[back,reduced,turn]);
  const frame=(reverse,face)=>{
    const hidden=!!back!==reverse;
    return <Animated.View pointerEvents={hidden?'none':'auto'} accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden?'no-hide-descendants':'auto'}
      style={[StyleSheet.absoluteFill,reverse?layers.back:layers.front]}>
      <Paging.Provider value={!hidden&&paging}>{face}</Paging.Provider>
    </Animated.View>;
  };
  return <Animated.View collapsable={false} style={[s.paper,{backgroundColor:colors.stock},!reduced&&layers.sheet]}>
    {frame(false,<Front {...{item,plate,width,colors,dark,press,compact}}/>)}
    {frame(true,<Reverse {...{item,colors,example,press,compact,width}}/>)}
    {!reduced&&<Animated.View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill,{backgroundColor:'#142532'},layers.shade]}/>}
  </Animated.View>;
});

function ActionKey({icon,title,disabled=false,onPress,primary=false,plain=false}) {
  const t=useTheme();
  const color=primary?t.buttonInk:t.ink;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} accessibilityState={{disabled}} onPress={onPress}
    style={({pressed})=>[s.key,primary&&[s.mainKey,{backgroundColor:t.accent}],{opacity:disabled?.32:1},pressed&&(primary?{opacity:.83}:pressedText)]}>
    {plain?null:<Glyph name={icon} size={icon.startsWith('chevron')?19:21} color={color} weight="medium"/>}
    {primary||plain?<Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4} style={[s.legend,{color}]}>{title}</Label>:null}
  </Pressable>;
}

function Ending({count,colors,dark,day,previous,repeat,width,remaining=0}) {
  const t=useTheme();
  const hasCards=count>0;
  const message=remaining?(count===remaining?'这些词你都认识':'不认识的看完了'):hasCards?'这 '+count+' 张都看过了':'今天还没有词卡';
  const note=hasCards?'随手刷不影响复习安排。':'今天学过或复习过的词会出现在这里。';
  const content=<View style={s.face}>
    <View style={[s.empty,{paddingHorizontal:paperInset(width)}]}>
      <Text style={[s.issue,{fontFamily:t.body,color:colors.seal,fontWeight:'600'}]}>{dateText(day)}</Text>
      <Text accessibilityRole="header" style={[s.finished,{fontFamily:t.body,color:colors.ink}]}>{message}</Text>
      {remaining>0?<Text style={[s.note,{fontFamily:t.body,color:colors.secondary}]}>
        {count===remaining?'共 ':'剩下 '}{remaining} 个，要接着看吗？
      </Text>:<Text style={[s.note,{fontFamily:t.body,color:colors.secondary}]}>{note}</Text>}
      {!remaining&&(hasCards||previous)&&<Pressable onPress={hasCards?repeat:previous} accessibilityRole="button"
        style={({pressed})=>[s.repeat,pressed&&pressedText]}>
        <Text style={[s.cta,{fontFamily:t.body,color:colors.seal}]}>{hasCards?'再看一遍':'看上一次学的'}</Text>
      </Pressable>}
    </View>
    <Artwork plate={plateAt(day,count,plates.length)} dark={dark}/>
  </View>;
  return <CardScroll colors={colors}>{content}</CardScroll>;
}


// One coordinate for the whole strip. Commit on release so the counter,
// bookmark and visible page all advance together. A new drag can catch it.
function useDeckMotion({count,position,width,reduced,reader,step,identity,back}) {
  const stride=width+edge*2;
  const cursor=useMemo(()=>motionAxis(position),[]);
  const current=useRef(null),flight=useRef(null),drag=useRef(null);
  const lock=useRef(false);
  const [leaving,setLeaving]=useState([]);
  const [paging,setPaging]=useState(false);
  const can=direction=>position+direction>=0&&position+direction<=count;
  function settle(destination,speed=0,visible=position) {
    const {duration,tangent}=daySettle(destination-visible,-speed,stride);
    cursor.glide(destination,reduced?0:duration,Easing.bezier(.22,tangent,.26,1),
      ()=>setLeaving(list=>list.length?[]:list));
  }
  function reset(){
    const d=drag.current;
    drag.current=null;
    settle(position,0,d?.visible??(position-(d?.x||0)/stride));
  }
  function move(direction,speed=0,cue=direction>0?'next':'undo') {
    if(lock.current)return;
    if(!can(direction))return reset();
    const d=drag.current;
    const visible=d?.visible??(position-(d?.x||0)/stride);
    drag.current=null;
    lock.current=true;
    // Start the native glide before writing SQLite or constructing the new
    // outer neighbour. Keep any still-visible outgoing face during a regrab.
    if(!reduced)setLeaving(list=>[{position,back},...list.filter(x=>x.position!==position)].slice(0,2));
    flight.current={to:position+direction,width,cue};
    settle(position+direction,speed,visible);
    stopVoice();
    step(direction);
  }
  current.current={identity,position,count,reader,can,width,stride,reduced,reset,move};
  useLayoutEffect(()=>{
    const turn=flight.current;
    setPaging(false);
    drag.current=null;
    lock.current=false;
    flight.current=null;
    if(turn?.to!==position||turn.width!==width){
      setLeaving(list=>list.length?[]:list);
      cursor.set(position);
    }
    if(turn?.to===position)feedback(turn.cue);
  },[identity,width,reduced,reader]);
  useLayoutEffect(()=>()=>{drag.current=null;cursor.stop();},[cursor]);
  const swipe=useMemo(()=>{
    let origin,initial,start,skip,intent;
    function draw(d) {
      const cfg=current.current;
      if(cfg.reduced||d.origin==null||drag.current!==d||cfg.identity!==start)return;
      d.visible=dayCursor(d.origin,cfg.position,d.x,cfg.stride,cfg.count);
      cursor.set(d.visible);
    }
    function track(x,vx) {
      const cfg=current.current,d=drag.current;
      if(!d||cfg.identity!==start)return;
      d.x=dayDrag(x);
      d.intent.move(x,0,1,vx);
      if(!d.caught){
        if(!d.x)return;
        d.caught=true;
        cursor.catchUp(value=>{d.origin=value;draw(d);});
        return;
      }
      draw(d);
    }
    function end(direction,speed) {
      const cfg=current.current;
      skip=true;
      setPaging(false);
      if(!drag.current)return;
      if(!direction&&!drag.current.caught){drag.current=null;return;}
      if(!direction||cfg.identity!==start||!cfg.can(direction))return cfg.reset();
      cfg.move(direction,speed,'detent');
    }
    function multi(e,g){
      return g.numberActiveTouches>1||e.nativeEvent.touches?.length>1;
    }
    return PanResponder.create({
      onStartShouldSetPanResponderCapture:(e,g)=>{
        if(drag.current)return false;
        start=current.current.identity;
        origin=dayPoint(e.nativeEvent);
        intent=daySwipe(current.current.width);
        skip=g.numberActiveTouches!==1||multi(e,g)||current.current.reader;
        return false;
      },
      onMoveShouldSetPanResponderCapture:(e,g)=>{
        if(drag.current||skip||lock.current||current.current.identity!==start)return false;
        if(g.numberActiveTouches!==1||multi(e,g)){skip=true;return false;}
        const {x,y}=dayPoint(e.nativeEvent,origin,g.dx,g.dy);
        if(!intent.accepts(x,y))return false;
        initial=x;return true;
      },
      onPanResponderGrant:(_,g)=>{
        setPaging(true);
        drag.current={intent,x:0,caught:false};
        track(initial,g.vx);
      },
      onPanResponderStart:(e,g)=>{if(multi(e,g))end(0);},
      onPanResponderMove:(e,g)=>{
        if(!drag.current)return;
        if(multi(e,g))return end(0);
        if(g.numberActiveTouches===1)track(dayPoint(e.nativeEvent,origin,initial+g.dx).x,g.vx);
      },
      onPanResponderRelease:(e,g)=>{
        const d=drag.current;
        if(!d)return;
        const {x}=dayPoint(e.nativeEvent,origin,initial+g.dx);
        end(multi(e,g)?0:d.intent.finish(x,0,g.vx,Platform.OS==='ios'),g.vx);
      },
      onPanResponderTerminationRequest:()=>!drag.current,
      onPanResponderTerminate:(e,g)=>{
        const active=Platform.OS==='ios'&&AppState.currentState==='active';
        end(drag.current?.intent.interrupt(active,!multi(e,g)),0);
      },
      onPanResponderReject:()=>end(0),
    });
  },[cursor]);
  return {handlers:swipe.panHandlers,cursor:cursor.value,stride,move,paging,leaving,lock};
}

// A page keeps the same native animated node, ScrollViews and SVG artwork as
// it moves from preview, to current, to outgoing. No re-parsing at release.
function Page({cursor,stride,n,here,reduced,children}){
  const style=useMemo(()=>reduced?null:{transform:[{translateX:cursor.interpolate({
    inputRange:[n-1,n,n+1],outputRange:[stride,0,-stride]})}]},[cursor,stride,n,reduced]);
  return <Animated.View pointerEvents={here?'auto':'none'} accessibilityElementsHidden={!here}
    importantForAccessibility={here?'auto':'no-hide-descendants'}
    style={[StyleSheet.absoluteFill,style]}>{children}</Animated.View>;
}

function Deck({rows,day,pile,marks,previous,onSpeak,onDetail,onClose,width,compact}) {
  const t=useTheme();
  const colors=t.dark?inkNight:inkDay;
  const [saved,save]=useState(()=>({rows:null,session:marks.day===day&&marks.pile===pile&&marks.session?
    marks.session:readDay(readPreference,day,pile)}));
  const session=useMemo(()=>saved.rows===rows?saved.session:focusedDay(rows,saved.session),[rows,saved]);
  const setSaved=session=>save({rows,session});
  const {order,position,back,checkpoint}=session;
  const count=order.length;
  const paused=position===checkpoint&&position<count;
  const seen=Math.min(position+Number(!paused),count);
  const item=paused?null:rows.get(order[position]);
  const example=useMemo(()=>item?studyExamples(item.card)[0]:null,[item]);
  const sentence=back&&example?.en;
  const plate=n=>plateAt(day,n,plates.length);
  const identity=[day,position,item?.key].join('/');
  const motion=useDeckMotion({count:checkpoint,position,width,back,reduced:t.lessMotion,reader:t.reader,identity,
    step:direction=>setSaved(dayStep(session,direction))});
  const listen=()=>{
    if(motion.lock.current)return;
    feedback('select');onSpeak(sentence||item.card.word);
  };
  const latestFlip=useRef(null);
  const flip=React.useCallback(()=>latestFlip.current(),[]);
  latestFlip.current=()=>{
    if(motion.lock.current)return;
    feedback('select');setSaved({...session,back:!back});
  };
  const detail=()=>{
    if(motion.lock.current)return;
    feedback('select');stopVoice();onDetail(item.card);
  };
  const restart=shuffle=>{
    if(motion.lock.current)return;
    stopVoice();feedback('change');
    setSaved(restartDay(rows,order,shuffle?Math.random:undefined));
  };
  const resume=()=>{
    if(motion.lock.current)return;
    feedback('select');
    setSaved({...session,includeKnown:true,checkpoint:count});
  };
  // Persist a committed face or turn immediately. A tentative drag or a
  // long-press peek lives only in the animation, never in the bookmark.
  useLayoutEffect(()=>{
    marks.day=day;
    marks.pile=pile;
    marks.session=session;
    writeDay(writePreference,day,session,pile);
  },[day,marks,session,pile]);
  useEffect(()=>()=>{stopVoice();},[item]);
  const end={count,colors,dark:t.dark,day,previous,width,repeat:()=>restart(false)};
  const first=position===0&&!back;
  const slots=[...new Set([position-1,position,position+1,...motion.leaving.map(x=>x.position)])]
    .sort((a,b)=>a-b);
  function page(n) {
    const here=n===position;
    if(n<0||n>checkpoint||(!here&&t.lessMotion))return null;
    const outgoing=motion.leaving.find(x=>x.position===n);
    const row=here?item:rows.get(order[n]);
    const shown=here?back:!!outgoing?.back;
    return <Page key={n} n={n} here={here} cursor={motion.cursor} stride={motion.stride} reduced={t.lessMotion}>
      <Paging.Provider value={here&&motion.paging}>
        {n===checkpoint?<Ending {...end} remaining={count-checkpoint}/>:<Flip key={row.key} item={row} {...{colors,compact,width}}
          back={shown} live={here||!!outgoing}
          plate={plate(n)} dark={t.dark} reduced={t.lessMotion} onFlip={flip}/>}
      </Paging.Provider>
    </Page>;
  }
  return <>
    {!!count&&<View style={[s.meter,{paddingHorizontal:edge+paperInset(width),marginTop:compact?2:6}]}>
      <Label maxFontSizeMultiplier={1.3} style={[s.counter,{color:t.muted}]} accessibilityLiveRegion="polite">{seen} / {count}</Label>
      <View style={[s.track,{backgroundColor:t.subtle}]} pointerEvents="none" accessible={false}>
        <View style={{height:3,borderRadius:2,backgroundColor:t.accent,width:/** @type {any} */ (seen*100/count+'%')}}/>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="从头开始" disabled={first} accessibilityState={{disabled:first}}
        style={({pressed})=>[s.tool,{opacity:first?.32:1},pressed&&pressedText]} onPress={()=>restart(false)}>
        <Label maxFontSizeMultiplier={1.3} style={{fontSize:14,color:t.accent}}>从头</Label>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="打乱顺序" disabled={count<2} accessibilityState={{disabled:count<2}}
        style={({pressed})=>[s.tool,{opacity:count<2?.32:1},pressed&&pressedText]} onPress={()=>restart(true)}>
        <Label maxFontSizeMultiplier={1.3} style={{fontSize:14,color:t.accent}}>打乱</Label>
      </Pressable>
    </View>}
    <View style={s.stage} {...motion.handlers}>
      {slots.map(page)}
    </View>
    {!!count&&<View style={[s.keys,{paddingVertical:compact?7:15}]}>
      {(!paused||position>0)&&<ActionKey title="上一张" icon="chevron.left" disabled={!position} onPress={()=>motion.move(-1)}/>}
      {paused&&<><ActionKey plain title="结束" icon="xmark" onPress={onClose}/><ActionKey title="接着看" icon="chevron.right" primary onPress={resume}/></>}
      {item?<><ActionKey title={sentence?'听例句':'听单词'} icon="speaker.wave.2.fill" onPress={listen}/>
        <ActionKey title={back?'看正面':'看释义'} icon="rectangle.stack" primary onPress={flip}/>
        <ActionKey title="词条" icon="book" onPress={detail}/>
        <ActionKey title={position===count-1?'看完了':'下一张'} icon={position===count-1?'checkmark':'chevron.right'} onPress={()=>motion.move(1)}/></>:
        !paused&&<ActionKey title="再看一遍" icon="arrow.counterclockwise" primary onPress={()=>restart(false)}/>}
    </View>}
  </>;
}

const pileNames={all:'全部',learn:'新学',review:'复习',missed:'不认识'};

/** The words of one day as cards to leaf through. */
export function DayCards({state,onSpeak,onDetail,onHome}) {
  const t=useTheme();
  const marks=useRef(/** @type {any} */ ({})).current;
  const {width,height,fontScale}=useWindowDimensions();
  const pageWidth=Math.min(width,590), cardWidth=pageWidth-edge*2;
  const compact=height<665||fontScale>1.22;
  const [clock,setClock]=useState(()=>localDay(Date.now()));
  useEffect(()=>{
    const timer=setTimeout(()=>setClock(localDay(Date.now())),Math.max(100,new Date(clock).setHours(24,0,0,0)-Date.now()+60));
    const sub=AppState.addEventListener('change',value=>{if (value==='active') setClock(localDay(Date.now()));});
    return ()=>{clearTimeout(timer);sub.remove();};
  },[clock]);
  const album=useMemo(()=>dayAlbum(state),[state.events,state.cards,clock]);
  const [chosen,setChosen]=useState(()=>openingDay(readPreference,album,album.today));
  const day=album.days.has(chosen)?chosen:album.today;
  const index=album.dates.indexOf(day);
  const piles=useMemo(()=>dayPiles(dayRows(album,day)),[album,day]);
  const [filter,setFilter]=useState(/** @type {string|undefined} */ (undefined));
  const pile=useMemo(()=>readPile(readPreference,day,piles,filter),[day,piles,filter]);
  useLayoutEffect(()=>{rememberDay(writePreference,album.today,day,pile);},[album.today,day,pile]);
  const select=index=>{feedback('select');setFilter(undefined);setChosen(album.dates[index]);};
  const previous=index+1<album.dates.length?()=>select(index+1):undefined;
  const close=()=>{stopVoice();onHome();};
  useBack(true,close);
  const year=new Date(day).getFullYear();
  const title=day===album.today?'今天':(year===new Date(album.today).getFullYear()?'':year+'年')+dateText(day);
  // Only the piles that hold some of the words, and not all of them again.
  const shown=Object.keys(pileNames).filter(id=>id==='all'||piles[id].size&&piles[id].size<piles.all.size);
  return <View style={s.flex} onAccessibilityEscape={close}>
    <RoomBar title="随手刷" label="关闭随手刷" onClose={close}/>
    <View style={s.root}>
      <View style={[s.flex,{paddingBottom:Math.max(8,t.bottom)}]}>
        <View style={s.calendar}>
          <IconButton label="上一个学习日" name="chevron.left" size={15} onPress={previous} disabled={!previous}/>
          <Label accessibilityLiveRegion="polite" style={s.dateText}>{title+(piles.all.size?'　'+piles.all.size+' 词':'')}</Label>
          <IconButton label="下一个学习日" name="chevron.right" size={15} disabled={index===0} onPress={()=>select(index-1)}/>
        </View>
        {shown.length>1?<SlidePicker style={{marginHorizontal:edge}} items={shown.map(id=>({id,title:pileNames[id]}))} value={pile}
          onChange={id=>{stopVoice();setFilter(id);}} accessibilityLabel="看哪些词"/>:null}
        <Deck key={day+'/'+pile} {...{day,pile,marks,previous,onSpeak,onDetail,compact}} rows={piles[pile]} onClose={close} width={cardWidth}/>
      </View>
    </View>
  </View>;
}

const s=StyleSheet.create({
  root:{flex:1,width:'100%',maxWidth:590,alignSelf:'center'},
  flex:{flex:1},grow:{flexGrow:1},face:{flexGrow:1,justifyContent:'space-between'},
  calendar:{flexDirection:'row',alignItems:'center',justifyContent:'center'},
  dateText:{fontSize:15,minWidth:128,textAlign:'center',fontWeight:'500',fontVariant:['tabular-nums']},
  meter:{flexDirection:'row',alignItems:'center',gap:12},
  tool:{minWidth:44,minHeight:44,justifyContent:'center',alignItems:'center'},
  counter:{fontVariant:['tabular-nums'],fontSize:14,fontWeight:'500'},
  track:{flex:1,height:3,borderRadius:2},
  stage:{flex:1,overflow:'hidden',marginHorizontal:edge,marginTop:8,...Platform.select({web:/** @type {any} */ ({touchAction:'pan-y'})})},
  paper:{flex:1,borderRadius:13,borderCurve:'continuous',overflow:'hidden'},
  meta:{flexDirection:'row',alignItems:'center',gap:12},
  issue:{fontSize:14,lineHeight:20,fontVariant:['tabular-nums'],letterSpacing:.2},
  deck:{marginTop:10,fontSize:13,lineHeight:19,letterSpacing:.2},
  heading:{flexGrow:1,alignItems:'center',justifyContent:'center',paddingHorizontal:15,paddingVertical:16},
  word:{textAlign:'center',...Platform.select({web:{overflowWrap:'anywhere'}})},
  ipa:{fontSize:18,textAlign:'center',marginTop:9},
  name:{fontSize:12,letterSpacing:.4,paddingTop:16},
  plate:{width:'100%',aspectRatio:360/190,overflow:'hidden'},
  reverse:{justifyContent:'center',alignItems:'stretch'},
  answerWord:{fontSize:31,...Platform.select({web:{overflowWrap:'anywhere'}})},
  meaning:{fontSize:19,lineHeight:33,letterSpacing:.45,fontWeight:'500'},
  example:{borderTopWidth:1,marginTop:24,paddingTop:22},compactExample:{marginTop:14,paddingTop:12},
  en:{fontSize:20,lineHeight:32},zh:{fontSize:16,lineHeight:28,letterSpacing:.4,marginTop:15},
  keys:{flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:13},
  key:{flex:1,minWidth:44,minHeight:52,flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center'},
  mainKey:{flex:0,minWidth:132,borderRadius:26,borderCurve:'continuous',paddingHorizontal:18,marginHorizontal:5},
  legend:{fontSize:16,fontWeight:'600',textAlign:'center'},
  empty:{flexGrow:1,paddingVertical:26,justifyContent:'center'},
  finished:{fontSize:24,fontWeight:'600',marginTop:18},note:{fontSize:16,lineHeight:24,marginTop:10},
  repeat:{paddingVertical:13,marginTop:14,alignSelf:'flex-start'},cta:{fontSize:17,fontWeight:'600'},
});
