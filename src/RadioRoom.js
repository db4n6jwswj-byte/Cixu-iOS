import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Animated, AppState, Easing, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import Svg, {Circle, G, Path} from 'react-native-svg';
import {Glyph, Label, pressedText, useTheme} from './ui';
import {PixelSurface} from './PixelSurface';
import {RoomBar} from './Room';
import {useNativeDriver} from './Strip';
import {feedback} from './feedback';
import {stopVoice} from './pronunciation';
import {studyExamples} from './dictionary';
import {useBack} from './back';
import {useAwake} from './awake';
import {radioCues, radioPlayer} from './radioQueue';

const symbols={
  prev:'M4 4h3v16H4z M20 4L8 12l12 8z',next:'M17 4h3v16h-3z M4 4l12 8L4 20z',
  play:'M5 3l15 9L5 21z',stop:'M5 5h14v14H5z',
};
const station=66;
const marks=[13,20,13,19,13,37,13,19,13,20,13];

function Button({name,icon,onPress,large=false,disabled=false}) {
  const t=useTheme(), size=large?58:30;
  return <Pressable accessibilityRole="button" accessibilityLabel={name} disabled={disabled} accessibilityState={{disabled}}
    onPress={onPress} style={({pressed})=>[styles.transport,{opacity:disabled?.26:1},pressed&&pressedText]}>
    <Svg width={size} height={size} viewBox="0 0 24 24"><Path fill={large?t.flare:t.ink} d={symbols[icon]}/></Svg>
  </Pressable>;
}

// The tape leaves the edge of a reel in a straight line, turns around the small
// roller below it and runs through the head. Both ends touch, whatever the size
// of the reel. `side` is -1 on the left and 1 on the right.
const axle=44, roller={x:32,y:88,r:4};
function run(radius,side) {
  // The middle of the tape lies inside the edge, so that the outsides meet.
  const r=radius-1, down=roller.y-axle;
  const turn=Math.atan2(down,roller.x)-Math.acos((r-roller.r)/Math.hypot(roller.x,down));
  const at=(x,y,r)=>(100+side*(50+x+r*Math.cos(turn))).toFixed(2)+' '+(y+r*Math.sin(turn)).toFixed(2);
  return {reel:at(0,axle,r),bend:at(roller.x,roller.y,roller.r),end:100+side*(50+roller.x)+' '+(roller.y+roller.r)};
}

// The tape goes from one reel to the other as the group is read.
function Tape({playing,progress}) {
  const t=useTheme();
  const reel=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if (!playing) return;
    const spin=Animated.loop(Animated.timing(reel,{toValue:1,duration:3000,easing:Easing.linear,isInteraction:false,useNativeDriver}));
    spin.start();
    return ()=>spin.stop();
  },[playing,reel]);
  const rotate=reel.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']});
  // Even the full reel stays above the tape at the bottom.
  const left=42-progress*10, right=74-left;
  const from=run(left,-1), to=run(right,1), bend='A'+roller.r+' '+roller.r+' 0 0 0 ';
  return <View style={{width:'100%',aspectRatio:2}}>
    <Svg width="100%" height="100%" viewBox="0 0 200 100">
      <Path d={'M'+from.reel+'L'+from.bend+bend+from.end+'L'+to.end+bend+to.bend+'L'+to.reel} strokeWidth={2} stroke={t.ink} fill="none"/>
      {[[50,left],[150,right]].map(([x,r])=><G key={x}>
        <Circle cx={x} cy={axle} r={r} fill={t.ink}/>
        <Circle cx={x} cy={axle} r={r-3} fill="none" stroke={t.paper} opacity={.25}/>
        <Circle cx={x} cy={axle} r={r-6} fill="none" stroke={t.paper} opacity={.16}/>
        <Circle cx={x} cy={axle} r={24} fill={t.raised}/>
        <Circle cx={x} cy={axle} r={10} fill={t.ink}/>
        <Circle cx={x} cy={axle} r={4} fill={t.flare}/>
      </G>)}
      <Path fill={t.flare} d="M81 86h38v12H81z"/>
      <Path fill={t.ink} d="M85 86h3v12h-3zm27 0h3v12h-3z"/>
      {[-1,1].map(side=><Circle key={side} cx={100+side*(50+roller.x)} cy={roller.y} r={roller.r} fill={t.ink}/>)}
    </Svg>
    {/** @type {const} */ (['12%','62%']).map((left,i)=><Animated.View key={left} style={[styles.spokes,{left,transform:[{rotate}]}]}>
      <Svg width="100%" height="100%" viewBox="0 0 52 52">
        {[0,120,240].map(angle=><Path key={angle} transform={'rotate('+(angle+i*60)+' 26 26)'} d="M19 7Q26 4 33 7L29 14H23z" fill={t.ink}/>)}
      </Svg>
    </Animated.View>)}
  </View>;
}

// Holes in rows, fewer of them towards the top and the bottom.
const speaker=Array.from({length:13},(_,row)=>{
  const side=8-Math.floor(Math.abs(row-6)**1.7/7+.3);
  return Array.from({length:side*2-1},(_,i)=>'M'+((i-side+1)*7+56)+' '+(8+row*7)+'h4').join('');
}).join('');
function Ticks({selected=false}) {
  const t=useTheme();
  return <View style={styles.ticks}>
    {marks.map((length,i)=>{
      const needle=i===5&&selected;
      return <View key={i} style={{width:6,alignItems:'center'}}>
        <View style={{height:needle?52:length,width:i===5?(needle?4:2):1,backgroundColor:needle?t.flare:t.ink,opacity:needle?1:.55}}/></View>;
    })}
  </View>;
}

const choices=/** @type {const} */ ([['continuous','连播'],['examples','例句'],['blind','盲听'],['slow','慢速']]);

/** Reads words and their sentences one after the other, like a radio. To speak
 * along, everything comes twice, with time after it. */
export function RadioRoom({mode,first,again,onHome,onDetail,onSequence,active}) {
  const recent=useRef(new Set()).current;
  const [{round,at},setRound]=useState({round:first,at:0});
  return <Player key={at} {...{round,shadow:mode==='shadow',onHome,onDetail,onSequence,active}} onAgain={()=>{
    for (const {id} of round) recent.add(id);
    const next=again(recent);
    if (next.length) setRound({round:next,at:at+1});
  }}/>;
}

function Player({round,shadow,onHome,onDetail,onSequence,active,onAgain}) {
  const t=useTheme();
  const {height,width}=useWindowDimensions();
  const small=height<740, inset=24, count=round.length;
  const items=useMemo(()=>round.map(card=>({card,line:studyExamples(card)[0]})),[round]);
  const [index,setIndex]=useState(0);
  const [options,setOptions]=useState({continuous:true,examples:true,blind:false,slow:false});
  const [status,setStatus]=useState('idle');
  const [step,setStep]=useState({example:false,pass:1});
  const [shown,setShown]=useState(false);
  const player=useMemo(()=>radioPlayer(stopVoice),[]);
  const current=useRef(index);
  const {card,line}=items[index], playing=status==='playing', visible=!options.blind||shown;
  const strip=useRef(null);
  const [room,setRoom]=useState(0);
  const padding=Math.max(0,room/2-station/2);
  useEffect(()=>{
    if (room) strip.current?.scrollTo({x:index*station,animated:!t.lessMotion});
  },[index,room,t.lessMotion]);
  function stop() {player.stop();setStatus('idle');setStep({example:false,pass:1});}
  useEffect(()=>{
    if (!active) stop();
    const sub=AppState.addEventListener('change',state=>{if (state!=='active') stop();});
    return ()=>{sub.remove();player.stop();};
  },[player,active]);
  function tune(to) {
    if (current.current===to) return;
    current.current=to;setShown(false);setIndex(to);
  }
  function play(from,config=options) {
    if (!active) return;
    tune(from);setStatus('playing');setStep({example:false,pass:1});
    void player.play(radioCues(items,from,config.examples,config.continuous,shadow),config.slow,onSequence,cue=>{
      tune(cue.index);setStep({example:cue.example,pass:cue.pass||1});
    },ok=>{setStep({example:false,pass:1});setStatus(ok&&config.continuous?'finished':'idle');});
  }
  function change(key) {
    feedback('select');
    const next={...options,[key]:!options[key]};
    setOptions(next);
    if (key==='blind') setShown(false);else if (playing) play(current.current,next);
  }
  function seek(to) {
    if (to<0||to>=count) return;
    feedback('detent');
    if (playing) play(to);else {tune(to);setStatus('idle');}
  }
  const finished=status==='finished';
  useAwake(playing);
  const close=()=>{stop();onHome();};
  useBack(true,close);
  const said=finished?'这组听完了':!playing?(shadow?'每句两遍，留出跟读的时间':'点播放，一个接一个地听'):
    (step.example?'例句':'单词')+(shadow?' · 第 '+step.pass+' 遍':'');
  const word=card.word;
  return <View style={styles.fill} onAccessibilityEscape={close}>
    <RoomBar title={(shadow?'跟读　':'听单词　')+(index+1)+' / '+count} onClose={close} thing={shadow?'shadow':''}/>
    <ScrollView style={styles.fill} contentInsetAdjustmentBehavior="never" directionalLockEnabled bounces={false} showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content,{paddingBottom:Math.max(t.bottom+8,24)}]}>
      <View style={[styles.word,{minHeight:small?74:104,paddingHorizontal:inset}]}>
        {visible?<Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.3} style={{fontFamily:Platform.OS==='ios'?'HelveticaNeue-CondensedBlack':undefined,
          fontWeight:Platform.OS==='ios'?'normal':'900',fontSize:small?60:78,letterSpacing:-1.2}}>{word}</Label>:
          <View style={styles.wave} accessible accessibilityLabel="单词已隐藏">
            {[4,12,20,12,22,34,21,15,22,7,10,22,36,28,10,25,8,5,14,12,24,34,16,29,17,4,6].map((h,i)=>
              <View key={i} style={{height:h*1.6,width:5,borderRadius:2.5,backgroundColor:t.flare,opacity:playing?1:.6}}/>)}
          </View>}
      </View>
      <ScrollView horizontal ref={strip} showsHorizontalScrollIndicator={false} onLayout={e=>setRoom(e.nativeEvent.layout.width)} style={{flexGrow:0,marginTop:4}}
        contentContainerStyle={{alignItems:'flex-start'}}>
        <View pointerEvents="none" style={[styles.margin,{width:padding,flexDirection:'row-reverse'}]}>{[0,1,2].map(i=><Ticks key={i}/>)}</View>
        {items.map((item,i)=><Pressable accessibilityRole="button" key={i} accessibilityLabel={'第 '+(i+1)+' 个'} accessibilityState={{selected:i===index}}
          style={({pressed})=>[styles.station,pressed&&pressedText]} onPress={()=>seek(i)}>
          <Ticks selected={i===index}/>
          <Label maxFontSizeMultiplier={1.3} style={{color:i===index?t.accent:t.muted,fontSize:15,fontVariant:['tabular-nums'],fontWeight:i===index?'700':'400'}}>{i+1}</Label>
        </Pressable>)}
        <View pointerEvents="none" style={[styles.margin,{width:padding,flexDirection:'row'}]}>{[0,1,2].map(i=><Ticks key={i}/>)}</View>
      </ScrollView>
      <View style={{paddingHorizontal:inset}}>
        <View style={[styles.row,{gap:22,marginTop:small?10:20}]}>
          <Pressable onPress={()=>{feedback('select');play(index,{...options,continuous:false});}} accessibilityRole="button"
            accessibilityLabel="重听这个词" style={({pressed})=>[{width:'62%'},pressed&&pressedText]}>
            <Tape playing={playing&&!t.lessMotion&&!t.reader} progress={count===1?0:index/(count-1)}/>
          </Pressable>
          <View accessible={false} pointerEvents="none" style={{flex:1,aspectRatio:1.16}}>
            <Svg width="100%" height="100%" viewBox="0 0 116 100"><Path d={speaker} stroke={t.ink} opacity={.7} strokeWidth={4}/></Svg>
          </View>
        </View>
        <View style={[styles.row,styles.controls]}>
          <Button name="上一个" icon="prev" disabled={!index} onPress={()=>seek(index-1)}/>
          <Button name={playing?'停止播放':'播放'} large icon={playing?'stop':'play'}
            onPress={()=>{feedback('select');if (playing) stop();else play(finished?0:index);}}/>
          <Button name="下一个" icon="next" disabled={index===count-1} onPress={()=>seek(index+1)}/>
        </View>
        <Label accessibilityLiveRegion="polite" style={[styles.said,{color:t.muted}]}>{said}</Label>
        <View style={styles.choices}>
          {choices.filter(([key])=>!shadow||key!=='examples').map(([key,label])=><Pressable key={key} accessibilityRole="switch" accessibilityState={{checked:options[key]}} accessibilityLabel={label}
            onPress={()=>change(key)} style={({pressed})=>[styles.choice,pressed&&pressedText]}>
            {options[key]?<PixelSurface t={t} tone="action" compact flat/>:null}
            <Label maxFontSizeMultiplier={1.25} numberOfLines={1} style={{fontSize:15,color:options[key]?t.buttonInk:t.muted,fontWeight:options[key]?'600':'400'}}>{label}</Label>
          </Pressable>)}
        </View>
        {visible?<Pressable accessibilityRole="button" accessibilityHint="查看词条" onPress={()=>{stop();onDetail(card);}}
          style={({pressed})=>[{gap:9},pressed&&pressedText]}>
          <View style={[styles.row,{alignItems:'flex-start',gap:10}]}>
            <Label style={{flex:1,fontSize:18,lineHeight:27,fontWeight:'600'}}>{card.meaning}</Label>
            <Glyph name="chevron.right" color={t.muted} size={13} style={{marginTop:7}}/>
          </View>
          {line?<Label style={{fontSize:19,lineHeight:28,fontFamily:t.serif,color:step.example?t.accent:t.ink}}>{line.en}</Label>:null}
          {line?.zh?<Label style={{fontSize:16,lineHeight:24,color:t.muted}}>{line.zh}</Label>:null}
        </Pressable>:<Pressable accessibilityRole="button" style={({pressed})=>[styles.link,pressed&&pressedText]} onPress={()=>{feedback('select');setShown(true);}}>
          <Label style={{fontSize:17,fontWeight:'600',color:t.accent}}>看看是什么词</Label>
        </Pressable>}
        {finished?<Pressable accessibilityRole="button" style={({pressed})=>[styles.link,pressed&&pressedText]} onPress={()=>{feedback('start');onAgain();}}>
          <Label style={{fontSize:17,fontWeight:'600',color:t.accent}}>换一组</Label></Pressable>:null}
      </View>
    </ScrollView>
  </View>;
}

const styles=StyleSheet.create({
  fill:{flex:1},
  content:{flexGrow:1,maxWidth:620,width:'100%',alignSelf:'center'},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  word:{justifyContent:'center'},
  wave:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  ticks:{width:66,flexShrink:0,flexDirection:'row',alignItems:'flex-end',height:52},
  margin:{overflow:'hidden'},
  station:{width:station,alignItems:'center',gap:6,paddingBottom:7},
  spokes:{position:'absolute',top:'18%',width:'26%',aspectRatio:1},
  transport:{minHeight:62,minWidth:62,alignItems:'center',justifyContent:'center'},
  controls:{justifyContent:'center',gap:26,marginTop:10},
  said:{fontSize:14,textAlign:'center',marginTop:2},
  choices:{flexDirection:'row',gap:7,marginTop:16,marginBottom:20},
  choice:{flex:1,minHeight:40,alignItems:'center',justifyContent:'center'},
  link:{minHeight:48,justifyContent:'center',alignSelf:'flex-start'},
});
