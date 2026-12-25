import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Animated, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import Svg, {Circle, G, Path} from 'react-native-svg';
import {Action, alarm, Label, useTheme} from './ui';
import {Summary, praise} from './Exercise';
import {Wash} from './GlassField';
import {RoomBar} from './Room';
import {StarArt} from './roomArt';
import {Page, useNativeDriver, useStrip} from './Strip';
import {feedback} from './feedback';
import {useBack} from './back';
import {starsFor, mapsFor, traceTo, initialSky, chooseStar} from './starMatch';

const star='M0 -4L1 -1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z';
const polar=(deg,r)=>{
  const a=deg*Math.PI/180;
  return (160+Math.sin(a)*r).toFixed(2)+' '+(160-Math.cos(a)*r).toFixed(2);
};
const ticks=Array.from({length:120},(_,i)=>'M'+polar(i*3,i%10===0?135:i%5===0?140:144)+'L'+polar(i*3,148)).join('');
const spokes=Array.from({length:12},(_,i)=>'M'+polar(i*30,26)+'L'+polar(i*30,133)).join('');
const dust=Array.from({length:125},(_,i)=>'M'+((i*29+13)%320)+' '+((i*i*7+i*91+17)%320)+'h'+(i%7===0?1.7:.75)).join('');
// The dial is open at the bottom. Its hand goes from one end to the other.
const open=168, whole=2*Math.PI*152, long=whole*open/180;
const Arc=Animated.createAnimatedComponent(Circle);

function Dial({progress}) {
  const t=useTheme();
  const hand=useRef(new Animated.Value(progress)).current;
  useEffect(()=>{
    const move=Animated.timing(hand,{toValue:progress,duration:t.lessMotion?0:420,easing:Easing.out(Easing.cubic),useNativeDriver:false});
    move.start();
    return ()=>move.stop();
  },[hand,progress,t.lessMotion]);
  return <View pointerEvents="none" accessible={false} style={styles.dial}>
    <View style={{width:'104%',aspectRatio:1}}>
      <Svg width="100%" height="100%" viewBox="0 0 320 320">
        <G fill="none" stroke={t.ink}>
          <Path d={dust} opacity={.34} strokeWidth={.84}/>
          <Path d={spokes} opacity={.1} strokeWidth={.65} strokeDasharray={[1.5,4]}/>
          {[25,55,94,131,137].map(r=><Circle key={r} cx={160} cy={160} r={r} opacity={.12} strokeWidth={.7}/>)}
          <Path d={ticks} opacity={.3} strokeWidth={.7}/>
        </G>
        <Path d={'M'+polar(-open,152)+'A152 152 0 1 1 '+polar(open,152)} fill="none" stroke={t.accent} opacity={.2}/>
        <Arc cx={160} cy={160} r={152} fill="none" stroke={t.accent} strokeWidth={1.8} strokeDasharray={[long,whole]}
          strokeDashoffset={hand.interpolate({inputRange:[0,1],outputRange:[long,0]})} transform={'rotate('+(-open-90)+' 160 160)'}/>
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill,{transform:[{rotate:hand.interpolate({inputRange:[0,1],outputRange:[-open+'deg',open+'deg']})}]}]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 320">
          <Circle cx={160} cy={8} r={7} fill={t.accent} opacity={.2}/>
          <Path d={star} transform="translate(160 8)" fill={t.accent}/>
        </Svg>
      </Animated.View>
    </View>
  </View>;
}

// One end of a pair. It can be tapped, or a line drawn from it.
function Point({point,text,lit,pick,miss,locate,swipe,tap}) {
  const t=useTheme();
  const latest=useRef(null);
  latest.current={locate,swipe,point,lit};
  const pulse=useRef(new Animated.Value(1)).current;
  useEffect(()=>{
    if (!lit||t.lessMotion) return;
    const beat=Animated.sequence([
      Animated.timing(pulse,{toValue:1.36,duration:146,easing:Easing.out(Easing.cubic),useNativeDriver}),
      Animated.timing(pulse,{toValue:1,duration:270,useNativeDriver})]);
    beat.start();
    return ()=>{beat.stop();pulse.setValue(1);};
  },[lit,pulse,t.lessMotion]);
  const handlers=useMemo(()=>{
    let origin=null,base=0;
    function move(e,g,end) {
      if (!origin) return;
      const {point,swipe}=latest.current;
      if (g.numberActiveTouches>1) {cancel();return;}
      const touch=e.nativeEvent.changedTouches?.[0]||e.nativeEvent;
      const dx=Number.isFinite(touch.pageX)?touch.pageX-origin.x:g.dx+base;
      const dy=Number.isFinite(touch.pageY)?touch.pageY-origin.y:g.dy;
      swipe({point,x:origin.localX+dx,y:origin.localY+dy},end);
      if (end) origin=null;
    }
    function cancel() {origin=null;latest.current.swipe(null);}
    return PanResponder.create({
      onStartShouldSetPanResponderCapture:e=>{origin=latest.current.locate(e.nativeEvent);return false;},
      onMoveShouldSetPanResponderCapture:(_,g)=>{
        if (!origin||latest.current.lit||g.numberActiveTouches!==1) return false;
        base=g.dx;
        // Two rows down is a steep line. It only has to give way where the page scrolls,
        // and not even there when it begins at the star itself.
        if (origin.free) return Math.hypot(g.dx,g.dy)>6;
        return Math.abs(g.dx)>6&&Math.abs(g.dx)>.7*Math.abs(g.dy);
      },
      onPanResponderGrant:(e,g)=>move(e,g,false),
      onPanResponderMove:(e,g)=>move(e,g,false),
      onPanResponderRelease:(e,g)=>move(e,g,true),
      onPanResponderTerminationRequest:()=>false,
      onPanResponderTerminate:cancel,onPanResponderReject:cancel,
    }).panHandlers;
  },[]);
  const color=miss?alarm(t):lit||pick?t.accent:t.ink;
  // A long word gets smaller letters, it is never broken in the middle.
  const whole=!point.side&&!text.trim().includes(' ');
  return <View {...handlers} style={styles.node}>
    <Pressable accessibilityRole="button" accessibilityLabel={text+(lit?'，已连上，查看词条':'')} accessibilityState={{selected:pick}} onPress={tap}
      style={({pressed})=>[styles.point,point.side===1&&{flexDirection:'row-reverse'},pressed&&{opacity:.62}]}>
      <Label numberOfLines={whole?1:3} adjustsFontSizeToFit={whole} minimumFontScale={.6} style={{flex:1,color,textAlign:point.side?'left':'right',fontWeight:'600',
        fontSize:point.side?16:18,lineHeight:23,fontFamily:point.side?t.body:t.serif}}>{text}</Label>
      <Animated.View pointerEvents="none" style={[styles.dot,{backgroundColor:color+(pick||lit?'29':'0D'),transform:[{scale:pulse}]}]}>
        <Svg width={24} height={24} viewBox="-12 -12 24 24">
          <Circle r={lit||pick?10:8} fill="none" stroke={color} opacity={pick?.95:.38} strokeWidth={.8}/>
          {lit?<Path d={star} transform="scale(2)" fill={color}/>:<Circle r={pick?4.4:3} stroke={color} fill={pick||miss?color:t.paper}/>}
        </Svg>
      </Animated.View>
    </Pressable>
  </View>;
}

// The observatory below them. Its stars light up with the words.
function Horizon({height,progress,shown}) {
  const t=useTheme();
  const fade=useRef(new Animated.Value(1)).current;
  useEffect(()=>{
    const move=Animated.timing(fade,{toValue:shown?1:0,duration:t.lessMotion?0:260,useNativeDriver});
    move.start();
    return ()=>move.stop();
  },[fade,shown,t.lessMotion]);
  return <Animated.View pointerEvents="none" style={[styles.horizon,{height,opacity:fade}]}><StarArt dark={t.dark} progress={progress} scenery/>
    <Wash colors={[t.low,t.low+'00']} locations={[0,.45]}/></Animated.View>;
}

// Four words, their meanings in another order, and the lines between them.
function Sky({map,horizon,last,current,active,done,total,onAnswer,onNext,onDetail,steady}) {
  const t=useTheme();
  const {height}=useWindowDimensions();
  const [game,setGame]=useState(initialSky);
  const live=useRef(game);
  const [rows,setRows]=useState([]);
  const [width,setWidth]=useState(0);
  const [trace,setTrace]=useState(null);
  const [room,setRoom]=useState(0), [tall,setTall]=useState(0);
  const fits=!!room&&tall<=room+1;
  const ends=side=>side?map.right:map.left;
  const solved=map.left.every(({n})=>game.lit.includes(n));
  const next=useRef(onNext);
  next.current=onNext;
  useEffect(()=>{
    // An entry that was opened in the meantime is read first.
    if (!solved||t.reader||!current||!active) return;
    const timer=setTimeout(()=>next.current(),praise);
    return ()=>clearTimeout(timer);
  },[solved,current,active,t.reader]);
  function choose(from,point) {
    const old=live.current, chosen=chooseStar(from,point);
    if (!current||chosen===old) return;
    const card=n=>map.left.find(entry=>entry.n===n).card;
    for (const n of chosen.miss) if (!old.miss.includes(n)) onAnswer(card(n),false);
    const fresh=chosen.lit.find(n=>!old.lit.includes(n));
    if (fresh!=null) onAnswer(card(fresh),true);
    feedback(chosen.wrong?'miss':fresh!=null?'know':'select');
    live.current=chosen;
    setGame(chosen);
  }
  function tap(point) {
    if (live.current.lit.includes(point.n)) onDetail(map.left.find(({n})=>n===point.n).card);
    else choose(live.current,point);
  }
  const middle=i=>rows[i].y+rows[i].height/2;
  const edge=side=>side===0?width*.4-12:width*.6+12;
  const ready=!!width&&map.left.every((_,i)=>rows[i]);
  function swipe(line,end=false) {
    setTrace(end?null:line);
    if (!end||!line) return;
    const {x,y,point}=line, target=1-point.side, row=traceTo(rows,y);
    if (row<0||(target?x<width*.55:x>width*.45)||x<-18||x>width+18) return;
    const other=ends(target)[row];
    if (other&&!live.current.lit.includes(other.n)) choose({...live.current,pick:point,wrong:null},{n:other.n,side:target});
  }
  const start=trace?.point, from=start?ends(start.side).findIndex(({n})=>n===start.n):-1;
  const spacing=Math.max(62,Math.min(104,Math.round((height-400-horizon)/Math.max(3,map.left.length))));
  const hint=game.wrong?'不对，换一个试试':game.pick?'再点对应的'+(game.pick.side?'单词':'意思'):'先点单词，再点意思，也可以直接拉线';
  return <ScrollView style={styles.fill} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} scrollEnabled={!trace&&!fits} bounces={false}
    onLayout={e=>setRoom(e.nativeEvent.layout.height)} onContentSizeChange={(_,h)=>setTall(h)}
    contentContainerStyle={[styles.content,{paddingBottom:horizon||Math.max(t.bottom+8,24)}]}>
    <Label accessibilityLiveRegion="polite" style={[styles.hint,{color:game.wrong?alarm(t):t.muted}]}>{solved?'都连上了':hint}</Label>
    <View style={styles.board}>
      <Dial progress={(done+game.lit.length)/total}/>
      <View onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
        {ready?<View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%">
          {map.left.map(({n},i)=>{
            if (!game.lit.includes(n)) return null;
            const y=middle(i), z=middle(map.right.findIndex(entry=>entry.n===n));
            const d='M'+edge(0)+' '+y+'C'+width*.5+' '+y+' '+width*.5+' '+z+' '+edge(1)+' '+z;
            return <G key={n} fill="none" stroke={t.accent} strokeLinecap="round">
              <Path d={d} strokeWidth={7} opacity={.14}/><Path d={d} strokeWidth={1.8}/></G>;
          })}
          {from>=0?<Path d={'M'+edge(start.side)+' '+middle(from)+'L'+trace.x+' '+trace.y} stroke={t.accent} strokeWidth={2} strokeDasharray={[4,3]}/>:null}
        </Svg></View>:null}
        {map.left.map((_,i)=><View key={i} style={[styles.pair,{minHeight:spacing}]} onLayout={e=>{
          const {y,height}=e.nativeEvent.layout;
          setRows(old=>{
            if (old[i]?.y===y&&old[i]?.height===height) return old;
            const copy=old.slice();copy[i]={y,height};return copy;
          });
        }}>
          {[0,1].map(side=>{
            const entry=ends(side)[i], {n}=entry, same=point=>point?.side===side&&point.n===n;
            const point={side,n};
            return <Point key={side} {...{point,swipe}} pick={same(game.pick)} miss={same(game.wrong)} lit={game.lit.includes(n)}
              text={side?entry.gloss:entry.word} tap={steady(()=>tap(point))} locate={e=>{
                if (!ready) return null;
                const localX=side*width*.6+(e.locationX??width*.2);
                return {x:e.pageX,y:e.pageY,localX,localY:rows[i].y+(e.locationY??rows[i].height/2),free:fits||Math.abs(localX-edge(side))<30};
              }}/>;
          })}
        </View>)}
      </View>
    </View>
    {/* It has its place from the start, so nothing moves when it comes. */}
    <View style={{height:t.reader?54:8}}>{solved&&t.reader?<Action title={last?'完成':'下一组'} primary onPress={steady(onNext)}/>:null}</View>
  </ScrollView>;
}

const mapsOf=cards=>mapsFor(starsFor(cards),1+Math.floor(Math.random()*1e9));

/** Words and what they mean, four at a time. */
export function StarRoom({first,again,retry,cards,onHome,onDetail,onSpeak,busy,active}) {
  const t=useTheme();
  const recent=useRef(new Set()).current;
  const {pages,here,track,turn,steady}=useStrip(()=>({maps:mapsOf(first),index:0,answers:new Map()}));
  const {maps,index,answers}=here, over=index>=maps.length;
  const {width,height}=useWindowDimensions();
  const horizon=height<740?0:Math.round(Math.min(width*134/320,height*.2,222));
  const [lit,setLit]=useState(0);
  const wordsOf=maps=>maps.flatMap(({left})=>left.map(({card})=>card));
  function begin(round) {
    const maps=mapsOf(round);
    if (!maps.length) return;
    feedback('start');
    setLit(0);
    turn({maps,index:0,answers:new Map()});
  }
  function go(to) {
    onSpeak('');
    if (to>=maps.length) {
      for (const {id} of wordsOf(maps)) recent.add(id);
      feedback('complete');
    } else feedback('next');
    turn({maps,index:to,answers});
  }
  // The first try counts.
  const answer=(card,ok)=>{if (ok) setLit(n=>n+1);if (!answers.has(card.id)) answers.set(card.id,ok);};
  // A word alone has nothing to be mistaken for, so others of the round join it.
  function retried(missed) {
    const others=wordsOf(maps).filter(({id})=>!missed.some(card=>card.id===id));
    return [...retry(missed),...others].slice(0,Math.max(4,missed.length));
  }
  useBack(true,steady(onHome));
  return <View style={styles.fill} onAccessibilityEscape={onHome}>
    <RoomBar title={'连词义'+(over||maps.length<2?'':'　'+(index+1)+' / '+maps.length)} onClose={onHome}/>
    {horizon?<Horizon height={horizon} progress={lit/Math.max(1,wordsOf(maps).length)} shown={!over}/>:null}
    <View style={styles.strip}>
      {pages.map(page=>{
        const map=page.maps[page.index];
        return <Page key={page.at} track={track} at={page.at} current={page===here}>
          {map?<Sky {...{map,horizon,steady,onDetail,active}} current={page===here} last={page.index===page.maps.length-1}
            done={page.maps.slice(0,page.index).reduce((sum,{left})=>sum+left.length,0)} total={wordsOf(page.maps).length}
            onAnswer={answer} onNext={()=>go(page.index+1)}/>:
            <Summary items={wordsOf(page.maps)} answers={page.answers} {...{cards,onDetail,onHome,steady,busy}}
              onAgain={()=>begin(again(recent))} onRetry={missed=>begin(retried(missed))}/>}
        </Page>;
      })}
    </View>
  </View>;
}

const styles=StyleSheet.create({
  fill:{flex:1},
  strip:{flex:1,overflow:'hidden'},
  content:{flexGrow:1,paddingHorizontal:18,maxWidth:620,width:'100%',alignSelf:'center'},
  hint:{fontSize:16,lineHeight:23,textAlign:'center',marginTop:10},
  board:{flexGrow:1,justifyContent:'center'},
  horizon:{position:'absolute',left:0,right:0,bottom:0},
  dial:{...StyleSheet.absoluteFill,alignItems:'center',justifyContent:'center'},
  pair:{flexDirection:'row',justifyContent:'space-between'},
  node:{width:'40%',...(Platform.OS==='web'?/** @type {any} */ ({touchAction:'pan-y'}):{})},
  point:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:7,minHeight:62,paddingVertical:9,flex:1},
  dot:{width:24,height:24,borderRadius:12,alignItems:'center',justifyContent:'center'},
});
