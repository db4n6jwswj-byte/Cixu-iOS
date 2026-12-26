import {controlEdge} from './controlSpacing';
import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Animated, AppState, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet,
  Text, View, useWindowDimensions} from 'react-native';
import {SvgXml} from 'react-native-svg';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Glyph, IconButton, Label, pressedText, useTheme} from './ui';
import {PixelKey} from './PixelKey';
import {PixelSurface} from './PixelSurface';
import {feedback} from './feedback';
import {primeVoice, stopVoice} from './pronunciation';
import {studyExamples} from './dictionary';
import {guideExamples} from './readingGuide';
import {commonMeaning} from './meaningGuide';
import {cityInk,cityViews,CityStamp,VerdantiaPrint} from './VerdantiaPrint';
import {dayAxis,dayPoint,dayTap,daySwipe,dayDrag,dayCursor,daySettle,turnProgress,turnDestination} from './daySwipe';
import {inkDay,inkNight,plates,plateAt,pressPlate} from './postcardArt';
import {PixelMark} from './StudyPixels';
import {PanelScroll} from './PanelScroll';
import {CardReading,readerEdge} from './detailTouch';
import {cardTurn} from './cardTurn';
import {dayAlbum,dayRows,dayPiles,dayStep,localDay,focusedDay,restartDay,readPile,readDay,writeDay,openingDay,rememberDay} from './dayCardsData';
import {readPreference,writePreference} from './preferences';

const native=Platform.OS!=='web';
// Artwork bleeds to the paper edge. Labels, including the ones above the
// paper, share a single reading margin relative to the actual sheet width.
const edge=16;
const paperInset=cardWidth=>Math.max(19,Math.min(30,Math.round(cardWidth*.07)));
const two=n=>String(n).padStart(2,'0');
const Postmark=React.memo(function Postmark({color}) {
  const xml='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 66" fill="none" stroke="'+color+'">'+
    '<path d="M0 28q10-6 20 0t20 0t11-3M0 35q10-6 20 0t20 0t11-3M0 42q10-6 20 0t20 0t11-3"/>'+
    '<circle cx="76" cy="33" r="30" stroke-width="2"/><circle cx="76" cy="33" r="26"/>'+
    '<path stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M74 16l4 4M60 23h32M65 28h22v8H65zM76 37v12l-5-1M68 41l-6 6M84 41l6 6"/></svg>';
  return <View pointerEvents="none" accessible={false} style={s.postmark}><SvgXml xml={xml} width="100%" height="100%"/></View>;
});

function dateText(time) {
  const d=new Date(time);
  return (d.getMonth()+1)+' 月 '+d.getDate()+' 日';
}
function issue(item) {
  const stamp=new Date(item.time);
  const type=item.learn?(item.review?'新学 · 复习':'新学'):'复习';
  return type+'  '+two(stamp.getHours())+':'+two(stamp.getMinutes());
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

const PostcardArt=React.memo(function PostcardArt({plate,dark,colors}) {
  if(!colors.city)return <Artwork {...{plate,dark}}/>;
  return <View pointerEvents="none" accessible={false} style={s.plate}>
    <VerdantiaPrint {...{plate,dark}}/>
  </View>;
});

function paperProps(colors) {
  return [s.paper,{backgroundColor:colors.stock}];
}
// An idle UIScrollView inside a native sheet can take a horizontal gesture
// away from the deck. Keep vertical scrolling for long entries and large text.
const Paging=React.createContext(false);
function CardScroll({colors,children}) {
  const paging=React.useContext(Paging);
  const [viewport,setViewport]=useState(0);
  const [height,setHeight]=useState(0);
  const canScroll=viewport>0&&height>viewport+1&&!paging;
  return <PanelScroll style={paperProps(colors)} contentContainerStyle={s.grow}
    contentInsetAdjustmentBehavior="never" bounces={false} alwaysBounceVertical={false}
    directionalLockEnabled scrollsToTop={false} scrollEnabled={canScroll}
    disableScrollViewPanResponder onLayout={e=>setViewport(e.nativeEvent.layout.height)}
    onContentSizeChange={(_,h)=>setHeight(h)}>{children}</PanelScroll>;
}
const Front=React.memo(function Front({item,plate,width,colors,dark,press,compact}) {
  const t=useTheme();
  const {word,deck}=item.card;
  const inset=paperInset(width);
  const ipa=require('./ipa').cardPhonetic(item.card);
  const fontSize=heading(word,width);
  const name=colors.city?cityViews[plate]:plates[plate].name;
  const series=colors.city?(compact?'绿茵地':'VERDANTIA'):'BJ';
  const face=<View style={s.face}>
    <View style={[s.meta,{paddingHorizontal:inset,paddingVertical:compact?18:inset}]}>
      <View style={s.flex}>
        <Text style={[s.issue,{fontFamily:t.body,color:colors.seal,fontWeight:t.pixel?'400':'600'}]}>{issue(item)}</Text>
        <Text numberOfLines={2} style={[s.deck,{fontFamily:t.body,color:colors.secondary}]}>{deck}</Text>
      </View>
      {!compact&&(colors.city?<View pointerEvents="none" accessible={false} style={s.postmark}>
        <CityStamp ink={colors}/>
      </View>:<Postmark color={colors.seal}/>)}
    </View>
    <View style={s.heading}>
      <Text adjustsFontSizeToFit numberOfLines={native&&word.length<=20?1:undefined} minimumFontScale={.46}
        style={[s.word,{fontFamily:t.latin,fontSize,color:colors.ink,letterSpacing:-fontSize*.027}]} accessibilityLanguage="en-US">{word}</Text>
      {!!ipa&&<Text style={[s.ipa,{color:colors.secondary}]}>{ipa.startsWith('/')||ipa.startsWith('[')?ipa:'/'+ipa+'/'}</Text>}
    </View>
    <View style={[s.caption,{paddingHorizontal:inset}]}>
      <Text style={[s.name,{fontFamily:t.body,color:colors.secondary}]}>{name}</Text>
      <Text style={[s.serial,{fontFamily:t.mono,color:colors.secondary}]}>{series}  ·  {two(plate+1)}</Text>
    </View>
    <PostcardArt {...{plate,dark,colors}}/>
  </View>;
  return <CardScroll colors={colors}>
      <Pressable {...press} style={s.grow} accessibilityRole="button" accessibilityLabel={word+'，'+issue(item)+'，查看释义'}
        accessibilityHint="点按翻面，长按暂看释义，左右滑动换卡。随手刷不计入学习。">{face}</Pressable>
    </CardScroll>;
});

const Reverse=React.memo(function Reverse({item,colors,example,press,compact,width}) {
  const t=useTheme();
  const {word}=item.card;
  const {meaning,focus}=commonMeaning(item.card);
  const head=focus?meaning.indexOf(focus):-1;
  return <CardScroll colors={colors}>
    <Pressable {...press} accessibilityRole="button" accessibilityHint="点按返回单词正面"
      style={[s.grow,s.reverse,{paddingHorizontal:paperInset(width),paddingVertical:compact?19:28}]}>
      <Text style={[s.issue,{fontFamily:t.body,color:colors.seal,fontWeight:t.pixel?'400':'600'}]}>{issue(item)}</Text>
      <Text style={[s.answerWord,{fontFamily:t.latin,color:colors.ink,marginTop:compact?12:20}]} accessibilityLanguage="en-US">{word}</Text>
      <Text style={[s.meaning,{fontFamily:t.body,color:colors.ink,marginTop:compact?10:15}]}>
        {head<0?meaning:<>{meaning.slice(0,head)}<Text style={{color:colors.seal,fontWeight:t.pixel?'400':'800'}}>{focus}</Text>{meaning.slice(head+focus.length)}</>}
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
const Flip=React.memo(function Flip({item,colors,plate,width,dark,back,compact,reduced,onFlip,control,live}) {
  const paging=React.useContext(Paging);
  const turn=useMemo(()=>motionAxis(back?1:0),[]);
  const layers=useMemo(()=>cardTurn(turn.value,width),[turn,width]);
  const example=useMemo(()=>guideExamples(item.card,studyExamples(item.card),false)[0],[item]);
  const hold=useRef(false),interactive=useRef(false),contact=useRef(null);
  const tap=useRef(onFlip);
  tap.current=onFlip;
  const settle=(face,ms)=>turn.glide(+face,reduced?0:ms,Easing.bezier(.3,.14,.56,1));
  const lastFace=useRef(back);
  useLayoutEffect(()=>{
    if(!live||reduced)turn.set(+back);
    else if(lastFace.current!==back&&!interactive.current)settle(back,270);
    lastFace.current=back;
    interactive.current=false;
  },[back,live,reduced,turn]);
  useLayoutEffect(()=>()=>turn.stop(),[turn]);
  useLayoutEffect(()=>{
    if(!control)return;
    const surface={
      start:resume=>turn.catchUp(resume),
      track:turn.set,
      end:(current,target)=>{
        // Travel only the remaining arc; never replay the whole flip on lift.
        const delta=Math.abs(current-Number(target));
        turn.glide(+target,delta<.005?0:Math.round(72+146*delta),
          Easing.bezier(.18,.62,.27,1));
        if(target!==back){
          interactive.current=true;
          tap.current();
        }
      },
      back,
    };
    control.current=surface;
    return ()=>{if(control.current===surface)control.current=null;};
  },[turn,control,back]);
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

// The central key also acts as a scrubber. Horizontal swipes on the paper
// itself always page, and vertical drags on a long definition stay native.
function useFlipKey(control,width,disabled) {
  return useMemo(()=>{
    if(disabled)return {};
    const span=Math.min(116,Math.max(76,width*.28));
    let origin,axis,first,drag;
    function track(d,x){
      if(d!==drag||control.current!==d.surface)return;
      d.x=x;
      if(!d.sign){
        d.sign=Math.sign(dayDrag(x));
        if(!d.sign)return;
        d.surface.start(value=>{d.start=value;track(d,d.x);});
        return;
      }
      if(d.start==null)return;
      d.progress=turnProgress(d.start,d.surface.back,d.sign,x,span);
      d.surface.track(d.progress);
    }
    function end(cancel,vx){
      const d=drag;
      drag=null;
      if(!d?.sign||control.current!==d.surface)return;
      const from=d.surface.back;
      const progress=d.progress??turnProgress(+from,from,d.sign,d.x,span);
      d.surface.end(progress,cancel?from:turnDestination(progress,from,d.sign,vx,d.x));
    }
    return PanResponder.create({
      onStartShouldSetPanResponderCapture:(e,g)=>{
        origin=dayPoint(e.nativeEvent);
        axis=g.numberActiveTouches===1?dayAxis():null;
        return false;
      },
      onMoveShouldSetPanResponderCapture:(e,g)=>{
        if(!axis||!control.current||g.numberActiveTouches!==1)return false;
        const p=dayPoint(e.nativeEvent,origin,g.dx,g.dy);
        if(axis(p.x,p.y)!=='x')return false;
        first=p.x;
        return true;
      },
      onPanResponderGrant:()=>{
        if(!control.current)return;
        drag={surface:control.current,sign:0,x:first};
        track(drag,first);
      },
      onPanResponderStart:(_,g)=>{if(g.numberActiveTouches>1)end(true);},
      onPanResponderMove:(e,g)=>{
        if(g.numberActiveTouches!==1)return end(true);
        if(drag)track(drag,dayPoint(e.nativeEvent,origin,first+g.dx).x);
      },
      onPanResponderRelease:(e,g)=>{
        if(drag)track(drag,dayPoint(e.nativeEvent,origin,first+g.dx).x);
        end(false,g.vx);
      },
      onPanResponderTerminationRequest:()=>!drag,
      onPanResponderTerminate:()=>end(true),
    }).panHandlers;
  },[control,width,disabled]);
}

function ActionKey({icon,title,disabled=false,onPress,primary=false,finish=false}) {
  const t=useTheme();
  const {fontScale}=useWindowDimensions();
  const large=fontScale>1.15;
  const wide=primary&&title.length>2;
  const color=primary?t.buttonInk:t.ink;
  if(primary)return <PixelKey t={t} label={title} disabled={disabled} onPress={onPress} compact tone="action" ownFeedback
    hint={!wide?'点按翻面，或左右拖动控制翻转，拖回原位取消。':undefined}
    style={[s.key,s.mainKey,wide&&{minWidth:166},disabled&&s.disabled]}
    faceStyle={[s.flip,{paddingHorizontal:large?9:13}]}>
      <View style={[s.flipText,{gap:large?6:9}]}>
        {wide?<Glyph name={icon} size={20} color={color} weight="medium"/>:
          <PixelMark name={title==='正面'?'reverse':'card'} size={22} color={color}/>}
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.6} style={[s.legend,{color}]}>{title}</Label>
      </View>
  </PixelKey>;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled}
    accessibilityState={{disabled}} style={[s.key,disabled&&s.disabled]} onPress={onPress}>
    {({pressed})=><View style={[finish&&{alignSelf:'stretch'},pressed&&pressedText]}>
      {finish?<Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25} style={[s.legend,{color}]}>看完</Label>:
        <Glyph name={icon} size={icon.startsWith('chevron')?19:22} color={color} weight="medium"/>}
    </View>}
  </Pressable>;
}

function Ending({count,colors,dark,day,previous,repeat,width,remaining=0}) {
  const t=useTheme();
  const hasCards=count>0;
  const message=remaining?(count===remaining?'这组词你都认识':'接下来是已记牢的词'):hasCards?'这 '+count+' 张都看过了':'今天还没有词卡';
  const note=hasCards?'随手刷不改变学习记录。':'学过或复习过的词会自动出现在这里。';
  const content=<View style={s.face}>
    <View style={[s.empty,{paddingHorizontal:paperInset(width)}]}>
      <Text style={[s.issue,{fontFamily:t.body,color:colors.seal,fontWeight:t.pixel?'400':'600'}]}>{dateText(day)}</Text>
      <Text accessibilityRole="header" style={[s.finished,{fontFamily:t.body,color:colors.ink}]}>{message}</Text>
      {remaining>0?<Text style={[s.note,{fontFamily:t.body,color:colors.secondary}]}>
        {count===remaining?'共':'还有'} {remaining} 个词。要再巩固一遍吗？
      </Text>:<Text accessibilityLabel={note} style={[s.note,{fontFamily:t.serif,color:colors.secondary}]}>
        {hasCards?'Your study record stays the same.':'Words you learn or review will appear here.'}
      </Text>}
      {!remaining&&(hasCards||previous)&&<Pressable onPress={hasCards?repeat:previous} accessibilityRole="button"
        style={({pressed})=>[s.repeat,pressed&&pressedText]}>
        <Text style={[s.cta,{fontFamily:t.body,color:colors.seal}]}>{hasCards?'再刷一遍':'看看上一学习日'}</Text>
      </Pressable>}
    </View>
    <PostcardArt plate={plateAt(day,count,(colors.city?cityViews:plates).length)} dark={dark} colors={colors}/>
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
        skip=g.numberActiveTouches!==1||multi(e,g)||current.current.reader||origin.x<readerEdge;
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
  const colors=t.scene?.id==='verdantia'?cityInk[t.dark?1:0]:t.dark?inkNight:inkDay;
  const {fontScale}=useWindowDimensions();
  const [saved,save]=useState(()=>({rows:null,session:marks.day===day&&marks.pile===pile&&marks.session?
    marks.session:readDay(readPreference,day,pile)}));
  const session=useMemo(()=>saved.rows===rows?saved.session:focusedDay(rows,saved.session),[rows,saved]);
  const setSaved=session=>save({rows,session});
  const {order,position,back,checkpoint}=session;
  const count=order.length;
  const paused=position===checkpoint&&position<count;
  const seen=Math.min(position+Number(!paused),count);
  const item=paused?null:rows.get(order[position]);
  const example=useMemo(()=>item?guideExamples(item.card,studyExamples(item.card),false)[0]:null,[item]);
  const sentence=back&&example?.en;
  const plate=n=>plateAt(day,n,(colors.city?cityViews:plates).length);
  const identity=[day,position,item?.key].join('/');
  const motion=useDeckMotion({count:checkpoint,position,width,back,reduced:t.lessMotion,reader:t.reader,identity,
    step:direction=>setSaved(dayStep(session,direction))});
  const listen=()=>{
    if(motion.lock.current)return;
    feedback('listen');onSpeak(sentence||item.card.word);
  };
  const control=useRef(null);
  const scrub=useFlipKey(control,width,t.reader||t.lessMotion);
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
  useEffect(()=>{
    if (!item)return;
    const timer=setTimeout(()=>{void primeVoice([item.card.word,example?.en].filter(Boolean),t.voice).catch(()=>{});},105);
    return ()=>{clearTimeout(timer);stopVoice();};
  },[item,t.voice,example]);
  const end={count,colors,dark:t.dark,day,previous,width,repeat:()=>restart(false)};
  const first=position===0&&!back;
  const narrow=width<340||fontScale>1.14||count>999;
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
          back={shown} live={here||!!outgoing} control={here?control:null}
          plate={plate(n)} dark={t.dark} reduced={t.lessMotion} onFlip={flip}/>}
      </Paging.Provider>
    </Page>;
  }
  return <>
    {!!count&&<View style={[s.meter,{paddingHorizontal:edge+paperInset(width),marginTop:compact?2:6,gap:narrow?9:14}]}>
      <Label maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit style={[s.counter,{color:t.ink,fontFamily:t.mono}]} accessibilityLiveRegion="polite">{seen} / {count}</Label>
      <View style={s.track} pointerEvents="none" accessible={false}>
        <View style={[s.progress,{backgroundColor:t.accent,width:seen*100/count+'%'}]}/>
        <View style={s.perforations}>
          {Array.from({length:Math.min(12,count)+1},(_,i)=>
            <View key={i} style={[s.tick,{backgroundColor:t.accent,opacity:.24}]}/>)}
        </View>
        <View style={[s.stamp,{left:seen*100/count+'%'}]}>
          <PixelMark name={item?'spark':'flag'} color={t.accent} size={12}/>
        </View>
      </View>
      {(!!item||paused)&&<Pressable accessibilityRole="button" accessibilityLabel="从头开始" disabled={first}
        accessibilityState={{disabled:first}} accessibilityHint="回到这一天当前顺序的第一张正面，保留学习记录"
        style={({pressed})=>[s.fromTop,first&&s.disabled,pressed&&pressedText]} onPress={()=>restart(false)}>
        <Label maxFontSizeMultiplier={1.3} style={[s.shuffleText,{color:t.muted}]}>{narrow?'从头':'从头开始'}</Label>
      </Pressable>}
      <Pressable accessibilityRole="button" accessibilityLabel="洗牌" hitSlop={4} disabled={count<2}
        style={({pressed})=>[s.shuffle,count<2&&s.disabled,pressed&&pressedText]} onPress={()=>restart(true)}>
        <Glyph name="arrow.triangle.2.circlepath" size={16} color={t.muted}/>
        <Label maxFontSizeMultiplier={1.3} style={[s.shuffleText,{color:t.muted}]}>洗牌</Label>
      </Pressable>
    </View>}
    <View style={s.stage} {...motion.handlers}>
      {slots.map(page)}
    </View>
    {!!count&&<View style={[s.keys,{paddingVertical:compact?7:17}]}>
      {(!paused||position>0)&&<ActionKey title="上一张" icon="chevron.left" disabled={!position} onPress={()=>motion.move(-1)}/>}
      {paused&&<>
        <Pressable accessibilityRole="button" accessibilityLabel="这次不刷" onPress={onClose}
          style={({pressed})=>[s.key,{minWidth:84},pressed&&pressedText]}>
          <Label numberOfLines={1} adjustsFontSizeToFit style={{fontSize:narrow?15:16,color:t.ink}}>这次不刷</Label>
        </Pressable>
        <ActionKey title="继续刷" icon="chevron.right" primary onPress={resume}/>
      </>}
      {item?<><ActionKey title={sentence?'听例句':'听单词'} icon="speaker.wave.2.fill" onPress={listen}/>
        <View {...scrub} style={s.flipKey}>
          <ActionKey title={back?'正面':'翻面'} icon="rectangle.stack" primary onPress={flip}/>
        </View>
        <ActionKey title="详情" icon="book" onPress={detail}/>
        <ActionKey title={position===count-1?'看完':'下一张'} finish={position===count-1} icon="chevron.right" onPress={()=>motion.move(1)}/></>:
        !paused&&<ActionKey title="再刷一遍" icon="arrow.counterclockwise" primary onPress={()=>restart(false)}/>}
    </View>}
  </>;
}

const pileNames={all:'全部',learn:'新学',review:'复习',missed:'没记牢'};
const pileMarks={all:'card',learn:'spark',review:'reverse',missed:'flag'};

// The filter sits over the paper. Opening or closing it leaves both the
// current bookmark and the space available for long definitions untouched.
function PileMenu({pile,piles,margin,compact,close,choose}){
  const t=useTheme();
  const panel=React.useContext(CardReading);
  // RN Web can fire touchstart before the sheet resets its reader. Mark
  // this overlay during responder capture too, without claiming the touch.
  const shield=()=>{if(panel)panel.current=true;return false;};
  return <View accessibilityViewIsModal onAccessibilityEscape={close}
    onStartShouldSetResponderCapture={shield} onTouchStart={shield}
    style={[StyleSheet.absoluteFill,{paddingTop:compact?57:65,paddingHorizontal:margin-12,paddingBottom:16}]}>
    <Pressable accessibilityRole="button" accessibilityLabel="收起筛选" onPress={close}
      style={[StyleSheet.absoluteFill,{backgroundColor:'#07172155'}]}/>
    <View style={s.pileMenu}>
      <PixelSurface t={t}/>
      <ScrollView bounces={false} contentContainerStyle={{paddingVertical:10,paddingHorizontal:18}}>
        {Object.entries(pileNames).map(([id,label])=>{
          const checked=pile===id,count=piles[id].size;
          const color=checked?t.accent:count?t.ink:t.muted;
          return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={label}
            accessibilityState={{checked,disabled:!count}} accessibilityValue={{text:count+' 词'}}
            disabled={!count} onPress={()=>choose(id)}
            style={({pressed})=>[s.pileRow,!count&&{opacity:.58},pressed&&pressedText]}>
            <PixelMark name={pileMarks[id]} size={16} color={color}/>
            <Label style={{flex:1,color,fontWeight:checked?'700':'500'}}>{label}</Label>
            <Label style={{fontFamily:t.mono,color,fontSize:15}}>{count}</Label>
            <View style={{width:16}}>{checked&&<PixelMark name="check" size={16} color={color}/>}</View>
          </Pressable>;
        })}
        <Label style={{fontSize:13,lineHeight:20,color:t.muted,marginVertical:6}}>先刷当天最后一次选了「不认识」的词，其余可跳过。每组单独保存进度。</Label>
      </ScrollView>
    </View>
  </View>;
}

export function DayCards({state,onSpeak,onDetail,onClose,memo:bookmark=undefined}) {
  const t=useTheme();
  const fallback=useRef({});
  const marks=bookmark||fallback.current;
  const {width,height,fontScale}=useWindowDimensions();
  const {left,right}=useSafeAreaInsets();
  const [measured,setMeasured]=useState(0);
  const pageWidth=measured||Math.min(width-left-right,590);
  const cardWidth=pageWidth-edge*2;
  const margin=edge+paperInset(cardWidth);
  const compact=height<665||fontScale>1.22;
  const [clock,setClock]=useState(()=>localDay(Date.now()));
  useEffect(()=>{
    const timeout=setTimeout(()=>setClock(localDay(Date.now())),Math.max(100,new Date(clock).setHours(24,0,0,0)-Date.now()+60));
    const sub=AppState.addEventListener('change',value=>{if(value==='active')setClock(localDay(Date.now()));});
    return ()=>{clearTimeout(timeout);sub.remove();};
  },[clock]);
  const album=useMemo(()=>dayAlbum(state),[state.events,state.cards,clock]);
  const [chosen,setChosen]=useState(()=>openingDay(readPreference,album,marks.day??album.today));
  const day=album.days.has(chosen)?chosen:album.today;
  const index=album.dates.indexOf(day);
  const piles=useMemo(()=>dayPiles(dayRows(album,day)),[album,day]);
  const [menu,showMenu]=useState(false);
  const [filter,setFilter]=useState(()=>marks.day===day?marks.pile:undefined);
  const pile=useMemo(()=>readPile(readPreference,day,piles,filter),[day,piles,filter]);
  const rows=piles[pile];
  useLayoutEffect(()=>{rememberDay(writePreference,album.today,day,pile);},[album.today,day,pile]);
  const select=index=>{feedback('select');setFilter(undefined);setChosen(album.dates[index]);};
  const choose=id=>{if(id!==pile){feedback('change');setFilter(id);}showMenu(false);};
  const previous=index+1<album.dates.length?()=>select(index+1):undefined;
  const close=()=>{if(menu){showMenu(false);return;}stopVoice();onClose();};
  const stamp=new Date(day);
  const showYear=stamp.getFullYear()!==new Date(album.today).getFullYear();
  const title=day===album.today?'今天':(showYear?stamp.getFullYear()+' 年 ':'')+dateText(day);
  const shortDate=day!==album.today&&pageWidth/fontScale<405?
    (showYear?stamp.getFullYear()+'/':'')+(stamp.getMonth()+1)+'/'+stamp.getDate():title;
  // Keep the close button in place as dates change. At accessibility sizes
  // move the whole date control below the title instead of squeezing its text.
  const stacked=pageWidth-2*margin<146+115*fontScale||(showYear&&pageWidth/fontScale<375);
  const calendar=<View style={[s.calendar,stacked&&{marginTop:4}]}>
    <IconButton label="上一学习日" name="chevron.left" size={15} onPress={previous} disabled={!previous}/>
    <Pressable accessibilityRole="button" accessibilityLabel={title+'，回到今天'} disabled={!index}
      style={({pressed})=>[s.date,pressed&&pressedText]} onPress={()=>select(0)}>
      <Label style={s.dateText}>{shortDate}</Label>
    </Pressable>
    <IconButton label="下一学习日" name="chevron.right" size={15} disabled={index===0} onPress={()=>select(index-1)}/>
  </View>;
  return <View style={[s.flex,{paddingLeft:left,paddingRight:right}]} onAccessibilityEscape={close}>
    <View onLayout={e=>setMeasured(e.nativeEvent.layout.width)} style={s.root}>
      <View style={[s.flex,{paddingTop:compact?12:20,paddingBottom:Math.max(8,t.bottom)}]}
        accessibilityElementsHidden={menu} importantForAccessibility={menu?'no-hide-descendants':'auto'}>
      <View style={[s.top,{paddingLeft:margin,paddingRight:Math.max(controlEdge,margin-13)}]}>
        {piles.all.size?<Pressable accessibilityRole="button" accessibilityLabel="筛选随手刷"
          accessibilityValue={{text:pileNames[pile]+'，'+rows.size+' 词'}} accessibilityState={{expanded:menu}}
          onPress={()=>{stopVoice();feedback('select');showMenu(true);}}
          style={({pressed})=>[s.pileTitle,pressed&&pressedText]}>
          <Label numberOfLines={1} adjustsFontSizeToFit style={[s.title,{color:pile==='all'?t.ink:t.accent}]}>{pile==='all'?'随手刷':pileNames[pile]}</Label>
          <Glyph name="chevron.down" size={14} color={t.accent}/>
        </Pressable>:<Label accessibilityRole="header" style={[s.title,s.flex]}>随手刷</Label>}
        {!stacked&&calendar}
        <IconButton glass label="关闭随手刷" name="xmark" size={19} onPress={close} style={{marginLeft:pageWidth>364?14:4}}/>
      </View>
      {stacked&&calendar}
      <Deck key={day+'/'+pile} {...{day,pile,rows,marks,previous,onSpeak,onDetail,onClose,compact}} width={cardWidth}/>
      </View>
      {menu&&<PileMenu {...{pile,piles,margin,compact,close,choose}}/>}
    </View>
  </View>;
}

const s=StyleSheet.create({
  root:{flex:1,width:'100%',maxWidth:590,alignSelf:'center'},
  flex:{flex:1},grow:{flexGrow:1},face:{flexGrow:1,justifyContent:'space-between'},
  top:{flexDirection:'row',alignItems:'center'},
  calendar:{flexDirection:'row',alignItems:'center',justifyContent:'center',flexShrink:1},
  title:{fontSize:22,letterSpacing:1.5,fontWeight:'700',flexShrink:1},
  pileTitle:{minHeight:44,flexDirection:'row',flex:1,alignItems:'center',gap:8,marginRight:4},
  pileMenu:{width:'100%',flexShrink:1},
  pileRow:{minHeight:48,flexDirection:'row',alignItems:'center',gap:12},
  date:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center',flexShrink:1},
  dateText:{fontSize:14,letterSpacing:.55,textAlign:'center',fontWeight:'500'},
  meter:{flexDirection:'row',alignItems:'center'},
  fromTop:{minWidth:44,minHeight:44,justifyContent:'center',alignItems:'center'},
  counter:{fontVariant:['tabular-nums'],fontSize:14,fontWeight:'500',letterSpacing:.8},
  track:{flex:1,height:14,justifyContent:'center',marginHorizontal:4},
  progress:{height:3},
  perforations:{...StyleSheet.absoluteFill,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  tick:{height:3,width:3,flexShrink:1},
  stamp:{position:'absolute',top:1,marginLeft:-6},
  shuffle:{flexDirection:'row',gap:8,minHeight:44,alignItems:'center'},
  shuffleText:{fontSize:14,fontWeight:'500',letterSpacing:1},
  stage:{flex:1,overflow:'hidden',marginHorizontal:edge,marginTop:8,...Platform.select({web:{touchAction:'pan-y'}})},
  paper:{flex:1,borderRadius:13,borderCurve:'continuous',overflow:'hidden'},
  meta:{flexDirection:'row',alignItems:'center',gap:12},
  issue:{fontSize:14,lineHeight:20,fontVariant:['tabular-nums'],letterSpacing:.85},
  deck:{marginTop:10,fontSize:13,lineHeight:19,letterSpacing:.85},postmark:{width:101,height:62,transform:[{rotate:'-9deg'}]},
  heading:{flexGrow:1,alignItems:'center',justifyContent:'center',paddingHorizontal:15,paddingVertical:16},
  word:{textAlign:'center',...Platform.select({web:{overflowWrap:'anywhere'}})},
  ipa:{fontSize:18,textAlign:'center',marginTop:9},
  caption:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8,paddingTop:20,flexWrap:'wrap'},
  name:{fontSize:12,letterSpacing:1.3},serial:{fontSize:11,letterSpacing:1.2},
  plate:{width:'100%',aspectRatio:360/190,overflow:'hidden'},
  reverse:{justifyContent:'center',alignItems:'stretch'},
  answerWord:{fontSize:31,...Platform.select({web:{overflowWrap:'anywhere'}})},
  meaning:{fontSize:19,lineHeight:33,letterSpacing:.45,fontWeight:'500'},
  example:{borderTopWidth:1,marginTop:24,paddingTop:22},compactExample:{marginTop:14,paddingTop:12},
  en:{fontSize:20,lineHeight:32},zh:{fontSize:16,lineHeight:28,letterSpacing:.4,marginTop:15},
  keys:{flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:13},
  key:{flex:1,minWidth:44,minHeight:52,alignItems:'center',justifyContent:'center'},
  flipKey:{alignItems:'center',...Platform.select({web:{touchAction:'pan-y'}})},
  mainKey:{flex:0,minWidth:102,marginHorizontal:5},
  flip:{alignSelf:'stretch',minHeight:52,justifyContent:'center',alignItems:'center'},
  flipText:{flexDirection:'row',alignItems:'center',justifyContent:'center'},
  legend:{fontSize:16,fontWeight:'600',letterSpacing:1.1,textAlign:'center'},disabled:{opacity:.32},
  empty:{flexGrow:1,paddingVertical:26,justifyContent:'center'},
  finished:{fontSize:24,fontWeight:'600',marginTop:18},note:{fontSize:16,lineHeight:24,marginTop:10},
  repeat:{paddingVertical:13,marginTop:14,alignSelf:'flex-start'},cta:{fontSize:17,fontWeight:'600'},
});
