import {controlEdge} from './controlSpacing';
import {SceneResponse,useSceneActive} from './SceneMotion';
import React,{memo as memoize,useEffect,useId,useMemo,useRef,useState} from 'react';
import {Animated,AppState,Easing,Platform,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {PanelScroll} from './PanelScroll';
import Svg,{Circle,Defs,G,LinearGradient,Path,Rect,Stop} from 'react-native-svg';
import {Glyph,Label,pressedText,useTheme,feedback} from './ui';
import {observeTouchAxis} from './gestureAxis';
import {studyExamples} from './dictionary';
import {guideExamples} from './readingGuide';
import {stopVoice} from './pronunciation';
import {radioCues,radioPlayer} from './radioQueue';

const native=Platform.OS!=='web';
const skyline=Array.from({length:32},(_,i)=>({x:i*10,y:66+(i*19+i*i*7)%27}));
const Stamp=memoize(function Stamp(/** @type {{dark:boolean}} */ {dark}){
  const key='tower'+useId().replace(/[^a-z0-9]/gi,'');
  const sky=dark?['#222444','#763E56','#FC9059']:['#EB855A','#FFBC79','#FFDB94'];
  const ink=dark?'#231F31':'#773B38';
  return <Svg width="100%" height="100%" viewBox="0 0 320 134" preserveAspectRatio="xMidYMid slice">
    <Defs><LinearGradient id={key} x1="0%" x2="0%" y1="0%" y2="100%">
      <Stop offset="0" stopColor={sky[0]}/><Stop offset=".52" stopColor={sky[1]}/><Stop offset="1" stopColor={sky[2]}/>
    </LinearGradient></Defs>
    <Rect width="320" height="134" fill={'url(#'+key+')'}/>
    <Path fill={dark?'#FFDE9F':'#FFF3C2'} d="M29 26h16v2h6v4h4v5h3v16h-3v5h-4v4h-6v2H29v-2h-6v-4h-4v-5h-3V37h3v-5h4v-4h6z"/>
    <Path fill={sky[1]} d="M14 51h31v2H14zm8 7h31v2H22z"/>
    <Path fill="#FFE6C4" opacity={dark?.33:.74} d="M0 41h9v-4h19v3h12v2H0zm60-21h16v-4h9v-3h18v4h10v3h19v2H60zm132-6h36v2h-36zm52 31h16v-4h11v-3h13v3h7v3h29v3h-76z"/>
    {[[15,17],[56,9],[303,56],[238,29],[151,15],[288,9],[265,24],[66,39],[312,30]].map(([x,y])=>
      <Path key={x} fill="#FFFAD5" d={`M${x} ${y}h2v2h-2z`}/>)}
    <G fill={ink}>
      {skyline.map(({x,y},i)=><G key={i}><Rect x={x} y={y} width={11} height={116-y} opacity={i%3===1?.69:.42}/>
        <Path d={`M${x+1} ${y+4}h2v2h-2zm4 0h2v2h-2zm0 6h2v2h-2z`} fill="#FFD18A"/></G>)}
      <Path d="M0 82h19v6h11V73h17v15h15v8h200V80h15v13h22V78h12v10h9v46H0z"/>
      <Path d="M280 19l-11 76h4l7-58 7 58h4zM279 9h2v23h-2zm-6 24h14v4h-14zm0 23h14v3h-14zm-4 18h22v3h-22z"/>
      <Path d="M277 39l8 17-12 20m10-37-8 17 12 20" stroke={ink} strokeWidth="1.5" fill="none"/>
      <Rect x="278" y="12" width="4" height="5" fill="#FFF0A4"/>
      <Path d="M263 8l-5 7 5 7m34-14 5 7-5 7M270 11l-3 4 3 4m20-8 3 4-3 4" stroke="#FFF3D2" strokeWidth="1.7" fill="none"/>
      <Path fill="#FFAC56" d="M4 88h4v4H4zm8 0h4v4h-4zm22-10h4v6h-4zm6 0h4v6h-4zm264 8h4v4h-4zm-18 15h6v4h-6z"/>
    </G>
    <Path fill="#EC8351" opacity=".6" d="M0 112h320v22H0z"/>
    <Path fill={ink} d="M0 117h320v4H0zm0 8h110v2H0zm246 2h74v2h-74z"/>
  </Svg>;
});
function Spool({spin,left}){
  return <Animated.View style={{position:'absolute',left,top:'34%',width:'14%',aspectRatio:1,transform:[{rotate:spin}]}}>
    <Svg width="100%" height="100%" viewBox="0 0 26 26">
      <Circle cx={13} cy={13} r={12} fill="#FDE1AC"/>
      <Circle cx={13} cy={13} r={7} fill="#34232A"/>
      {[0,60,120,180,240,300].map(a=><Rect key={a} x={11.6} y={4} width={2.8} height={5}
        fill="#FDE1AC" transform={'rotate('+a+' 13 13)'}/>)}
    </Svg>
  </Animated.View>;
}
export function RadioArt({dark,compact=false,playing=false,progress=0}){
  const tape=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(!playing||compact)return;
    const run=Animated.loop(Animated.timing(tape,{toValue:1,duration:2900,easing:Easing.linear,
      isInteraction:false,useNativeDriver:native}));
    run.start();
    return ()=>run.stop();
  },[playing,compact,tape]);
  const spin=tape.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']});
  const p=Math.min(1,Math.max(0,progress));
  return <View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill,{alignItems:'center',justifyContent:'center',overflow:'hidden'}]}>
    <View style={StyleSheet.absoluteFill}><Stamp dark={dark}/></View>
    <View style={{width:'55%',aspectRatio:1.76,top:'4%'}}>
      <Svg width="100%" height="100%" viewBox="0 0 176 100">
        <Rect x={2} y={5} width={174} height={95} rx={7} fill="#24212A"/>
        <Rect width={174} height={95} rx={7} fill="#CA6440"/>
        <Rect width={174} height={91} rx={7} fill="#FFEDBE"/>
        <Rect x={9} y={8} width={156} height={65} rx={4} fill="#662F30"/>
        <Path fill="#FFA640" d="M9 18h156v9H9z"/><Path fill="#F2672F" d="M9 27h156v13H9z"/>
        <Path fill="#BD3522" d="M9 40h156v11H9z"/><Path fill="#E57A46" d="M9 67h156v3H9z"/>
        <Path fill="#FFE1A2" d="M13 12h21v2H13zm26 0h4v2h-4zm96 0h26v2h-26z"/>
        <Rect x={27} y={24} width={120} height={45} rx={22} fill="#231F2A"/>
        <Circle cx={49} cy={46.4} r={20-5*p} fill="#855342"/>
        <Circle cx={125} cy={46.4} r={15+5*p} fill="#855342"/>
        <Rect x={73} y={39} width={28} height={14} rx={2} fill="#DEAC70"/>
        <Rect x={75+22*p} y={39} width={2.3} height={14} fill="#E34619"/>
        <Path fill="#E3A35F" d="M31 91l6-15h100l6 15z"/>
        {[7,167].map(x=><G key={x}>{[6,85].map(y=><Circle key={y} cx={x} cy={y} r={2} fill="#7E493B"/>)}</G>)}
        <Circle cx={48} cy={85} r={3.5} fill="#231F2A"/><Circle cx={126} cy={85} r={3.5} fill="#231F2A"/>
        <Rect x={62} y={82} width={9} height={6} rx={1} fill="#231F2A"/><Rect x={103} y={82} width={9} height={6} rx={1} fill="#231F2A"/>
      </Svg>
      <Spool spin={spin} left="21%"/><Spool spin={spin} left="64%"/>
    </View>
  </View>;
}

const light={paper:'#FFF1D3',ink:'#211F1C',muted:'#674C3D',accent:'#A53912',dial:'#DCA77C',flare:'#EA4814'};
const night={paper:'#282026',ink:'#FFF1D7',muted:'#DBBCA3',accent:'#FFAC77',dial:'#744939',flare:'#FF804B'};
const modes=[.8,1,1.2];
const symbols={
  prev:'M4 4h3v16H4z M20 4L8 12l12 8z',next:'M17 4h3v16h-3z M4 4l12 8L4 20z',
  play:'M5 3l15 9L5 21z',stop:'M5 5h14v14H5z',
};
const mono=Platform.OS==='ios'?'Menlo':'monospace';
const stationWidth=66;
function Button({name,icon,press,c,large=false,disabled=false}){
  const size=large?55:30;
  return <Pressable accessibilityRole="button" accessibilityLabel={name} disabled={disabled} accessibilityState={{disabled}}
    onPress={press} style={({pressed})=>[s.transport,{opacity:disabled?.26:pressed?.5:1}]}>
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={large?c.flare:c.ink} d={symbols[icon]}/>
    </Svg>
  </Pressable>;
}

// The two winds of tape share a single transport. The same belt follows the
// changing diameters, while the spindles rotate independently of the lettering.
function Drive({playing,progress,c}){
  const tape=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(!playing)return;
    const run=Animated.loop(Animated.timing(tape,{toValue:1,duration:3000,easing:Easing.linear,
      isInteraction:false,useNativeDriver:native}));
    run.start();
    return ()=>run.stop();
  },[playing,tape]);
  const spin=tape.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']});
  const left=46-progress*13,right=79-left;
  return <View style={{width:'100%',aspectRatio:2}}>
    <Svg width="100%" height="100%" viewBox="0 0 200 100">
      <Path d={`M${50-left} 48 Q${50-left} 72 17 92 L183 92 Q${150+right} 72 ${150+right} 48`}
        strokeWidth={2} stroke={c.ink} fill="none"/>
      {[[50,left],[150,right]].map(([x,r])=><G key={x}>
        <Circle cx={x} cy={48} r={r} fill={c.ink}/>
        <Circle cx={x} cy={48} r={r-4} fill="none" stroke={c.paper} opacity={.25}/>
        <Circle cx={x} cy={48} r={r-7} fill="none" stroke={c.paper} opacity={.16}/>
        <Circle cx={x} cy={48} r={24} fill={c.paper}/>
        <Circle cx={x} cy={48} r={10} fill={c.ink}/>
        <Circle cx={x} cy={48} r={4} fill={c.flare}/>
      </G>)}
      <Path fill={c.flare} d="M81 85h38v12H81z"/>
      <Path fill={c.ink} d="M85 85h3v12h-3zm26 0h3v12h-3z"/>
      <Circle cx={18} cy={88} r={4} fill={c.ink}/><Circle cx={182} cy={88} r={4} fill={c.ink}/>
    </Svg>
    {['12%','62%'].map((left,i)=><Animated.View key={left}
      style={{position:'absolute',left:i?'62%':'12%',top:'22%',width:'26%',aspectRatio:1,transform:[{rotate:spin}]}}>
      <Svg width="100%" height="100%" viewBox="0 0 52 52">
        {[0,120,240].map(angle=><Path key={angle} transform={'rotate('+(angle+i*60)+' 26 26)'}
          d="M19 7Q26 4 33 7L29 14H23z" fill={c.ink}/>)}
      </Svg>
    </Animated.View>)}
  </View>;
}
function Grille({c}){
  return <View accessible={false} pointerEvents="none" style={{flex:1,aspectRatio:1.16}}>
    <Svg width="100%" height="100%" viewBox="0 0 116 100">
      {Array.from({length:15},(_,i)=><Path key={i}
        d={`M${4+Math.floor(Math.abs(i-7)**1.7)} ${8+i*6} H${112-Math.floor(Math.abs(i-7)**1.7)}`}
        stroke={c.ink} strokeWidth={3.5} strokeDasharray="3.5 3.5"/>)}
    </Svg>
  </View>;
}
function Ticks({selected=false,c}){
  return <View style={{flexDirection:'row',alignItems:'flex-end',height:52}}>
    {[13,20,13,19,13,37,13,19,13,20,13].map((length,i)=>
      <View key={i} style={{width:6,alignItems:'center'}}>
        <View style={{height:i===5&&selected?52:length,width:i===5?(selected?4:2):1,
          backgroundColor:i===5&&selected?c.flare:c.ink}}/>
      </View>)}
  </View>;
}

export function RadioRoom({cards,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher=null,active=true}){
  const key=JSON.stringify(cards.map(x=>[x.id,x.word,x.example]));
  if(!cards.length)return null;
  return <Player key={key} {...{cards,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher,active}}/>;
}
function Player({cards,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher,active}){
  const t=useTheme(),c=t.dark?night:light;
  const motion=useSceneActive(t,active);
  const {height,width}=useWindowDimensions();
  const small=height<740;
  const items=useMemo(()=>cards.map(card=>({card,line:guideExamples(card,studyExamples(card),false)[0]})),[cards]);
  const saved=memo?.radio||{};
  const [index,setIndex]=useState(()=>Math.max(0,cards.findIndex(v=>v.id===saved.id)));
  const [opts,settings]=useState({examples:true,continuous:true,rate:1,blind:false,shadow:false,...saved.options});
  const [pass,setPass]=useState(1);
  const [reveal,show]=useState(false);
  const [status,setStatus]=useState('idle');
  const [lineLive,highlight]=useState(false);
  const player=useMemo(()=>radioPlayer(stopVoice),[]);
  const current=useRef(index);
  const queue=useRef(null);
  const row=items[index],n=items.length;
  const playing=status==='playing';
  const visible=!opts.blind||reveal;
  const [deckWidth,setDeckWidth]=useState(0);
  const [axis,setAxis]=useState(null);
  const tuneTouch=useMemo(()=>observeTouchAxis(setAxis),[]);
  useEffect(()=>{tuneTouch.onTouchCancel();},[active,tuneTouch]);
  const inset=width<365?controlEdge:26;
  const padding=Math.max(0,(deckWidth-n*stationWidth)/2);
  const scrollTo=i=>queue.current?.scrollTo({x:Math.max(0,(i+.5)*stationWidth-deckWidth/2),animated:!t.lessMotion});
  useEffect(()=>{scrollTo(index);},[index,deckWidth,t.lessMotion]);
  useEffect(()=>{
    if(memo)memo.radio={id:row.card.id,options:opts};
  },[row.card.id,opts,memo]);
  useEffect(()=>{
    if(!active)stop();
    const sub=AppState.addEventListener('change',s=>{if(s!=='active')stop();});
    return ()=>{sub.remove();player.stop();};
  },[player,active]);
  function stop(){
    player.stop();setStatus('idle');highlight(false);
  }
  function tune(i){
    if(current.current!==i){current.current=i;show(false);setIndex(i);}
  }
  function play(i,config=opts){
    if(!active)return;
    tune(i);highlight(false);setStatus('playing');
    setPass(1);
    const plan=radioCues(items,i,config.examples,config.continuous,config.shadow);
    void player.play(plan,config.rate,onSpeak,cue=>{
      tune(cue.index);highlight(cue.example);setPass(cue.pass||1);
    },ok=>{highlight(false);setStatus(ok?(config.continuous?'finished':'done'):'failed');});
  }
  function change(key,value){
    feedback('select');
    const newOpts={...opts,[key]:value};settings(newOpts);
    if(key==='blind'){show(false);return;}
    if(playing)play(current.current,newOpts);
    else setStatus('idle');
  }
  function seek(i){
    if(i<0||i>=n)return;
    feedback('detent');
    if(playing)play(i);
    else {tune(i);setStatus('idle');}
  }
  const end=status==='finished';
  const playLabel=playing?'停止播放':end?'从头播放':status==='failed'?'重新播放':status==='done'?'重听当前词':'开始播放';
  const word=row.card.word;
  const line=opts.examples&&row.line;
  return <View style={{flex:1,backgroundColor:c.paper}}>
    <View style={[s.row,{paddingHorizontal:controlEdge,minHeight:58}]}>
      <Pressable onPress={()=>{stop();onClose();}} accessibilityRole="button" accessibilityLabel="返回" style={s.key}>
        <Glyph name="chevron.left" size={19} color={c.ink}/>
      </Pressable>
      <Label accessibilityRole="header" style={{fontSize:18,fontWeight:'700',color:c.ink}}>词频电台</Label>
      {switcher}
    </View>
    <PanelScroll directionalLockEnabled scrollEnabled={axis!=='x'} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:t.bottom+20}}>
      <View style={{width:'100%',alignSelf:'center',maxWidth:600}}>
        <View style={[s.row,{gap:10,paddingHorizontal:inset,marginTop:small?0:10}]}>
          <Pressable accessibilityRole="button" accessibilityLabel="切换词源" onPress={()=>{stop();onSource();}}
            style={({pressed})=>[s.source,pressed&&pressedText]}>
            <Label numberOfLines={1} style={{flexShrink:1,fontSize:15,color:c.accent,fontWeight:'700'}}>{sourceLabel}</Label>
            <Glyph name="chevron.down" size={13} color={c.accent}/>
          </Pressable>
          <Label style={{fontFamily:mono,color:c.ink,fontSize:15,fontWeight:'700',fontVariant:['tabular-nums']}}>{index+1} / {n} 轨</Label>
        </View>
        <View style={{justifyContent:'center',minHeight:small?69:91,paddingHorizontal:inset-3}}>
          {visible?<Label testID="radio-current-word" selectable numberOfLines={word.length>18?2:1}
            adjustsFontSizeToFit minimumFontScale={.4} style={{fontFamily:Platform.OS==='ios'?'HelveticaNeue-CondensedBlack':undefined,
            color:c.ink,fontSize:Math.min(small?62:80,Math.max(22,(Math.min(width,600)-2*inset)/(Math.min(word.length,18)*.55))),
            letterSpacing:word.length>12?-.8:-1.9,fontWeight:Platform.OS==='ios'?'normal':'900'}}>{word}</Label>:
            <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
              {[4,12,20,12,22,34,21,15,22,7,10,22,36,28,10,25,8,5,14,12,24,34,16,29,17,4,6].map((h,i)=>
                <View key={i} style={{height:h*1.6,width:5,backgroundColor:c.flare,opacity:playing?1:.65}}/>)}
            </View>}
        </View>
        <ScrollView horizontal ref={queue} directionalLockEnabled alwaysBounceVertical={false}
          {...tuneTouch} scrollEnabled={axis!=='y'} showsHorizontalScrollIndicator={false} onLayout={e=>setDeckWidth(e.nativeEvent.layout.width)}
          style={{flexGrow:0,marginTop:small?5:9}} contentContainerStyle={{alignItems:'flex-start'}}>
          {padding>0&&<View pointerEvents="none" style={{width:padding,flexDirection:'row-reverse',overflow:'hidden'}}>
            {Array.from({length:5},(_,i)=><Ticks key={i} c={c}/>)}
          </View>}
          {items.map((item,i)=><Pressable accessibilityRole="button" key={i} accessibilityLabel={'跳到第 '+(i+1)+' 轨'}
            accessibilityState={{selected:i===index}} style={({pressed})=>[s.station,pressed&&pressedText]} onPress={()=>seek(i)}>
            <SceneResponse id="radio" enabled={motion&&i===index} event={index+':'+lineLive+':'+pass}><Ticks selected={i===index} c={c}/></SceneResponse>
            <Label style={{color:i===index?c.accent:c.ink,fontSize:18,fontFamily:mono,fontWeight:i===index?'800':'400'}}>
              {String(i+1).padStart(2,'0')}
            </Label>
          </Pressable>)}
          {padding>0&&<View pointerEvents="none" style={{width:padding,flexDirection:'row',overflow:'hidden'}}>
            {Array.from({length:5},(_,i)=><Ticks key={i} c={c}/>)}
          </View>}
        </ScrollView>
        <View style={{paddingHorizontal:inset}}>
          <View style={[s.row,{gap:small?16:23,marginTop:small?12:22}]}>
            <Pressable onPress={()=>{feedback('listen');play(index,{...opts,continuous:false});}} accessibilityRole="button"
              accessibilityLabel="重听这一轨" style={({pressed})=>[{width:'60%'},pressed&&pressedText]}>
              <Drive c={c} playing={playing&&motion} progress={n===1?0:index/(n-1)}/>
            </Pressable>
            <SceneResponse id="radio" enabled={motion} event={index+':'+lineLive+':'+status} style={{flex:1}}><Grille c={c}/></SceneResponse>
          </View>
          <View style={[s.row,{gap:small?16:23,marginTop:small?4:10}]}>
            <View style={[s.row,{width:'60%'}]}>
              <Button c={c} name="上一词" icon="prev" disabled={!index} press={()=>seek(index-1)}/>
              <Button c={c} name={playLabel} large icon={playing?'stop':'play'} press={()=>{
                feedback('listen');if(playing)stop();else play(end?0:index);
              }}/>
              <Button c={c} name="下一词" icon="next" disabled={index===n-1} press={()=>seek(index+1)}/>
            </View>
            <View style={{flex:1}}>
              <Label style={{color:c.accent,fontSize:18,fontFamily:mono,fontWeight:'800',letterSpacing:1}}>CX/FM</Label>
              <Label accessibilityLiveRegion="polite" style={{color:c.muted,fontSize:13,lineHeight:18,marginTop:4}}>
                {status==='failed'?'播放中断，点播放重试':playing?
                  (opts.shadow?(lineLive?'例句 ':'单词 ')+pass+' / 2 遍':lineLive?'正在读例句':'正在读单词'):
                  end?'本组已播完':opts.shadow?'间隔 2.8 秒':'点卷轴重听'}
              </Label>
            </View>
          </View>
        </View>
        <View style={[s.row,{flexWrap:'wrap',justifyContent:'space-between',paddingHorizontal:inset,paddingTop:small?6:12,paddingBottom:small?12:22}]}>
          {[['continuous',opts.continuous?'连播':'单词'],['examples','例句'],['blind','盲听'],['shadow','跟读'],['rate',opts.rate+'×']].map(([key,label])=>
            <Pressable key={key} accessibilityRole="button" accessibilityLabel={key==='rate'?'语速 '+label:key==='continuous'?(opts.continuous?'切到单词播放':'切到连续播放'):label}
              accessibilityHint={key==='shadow'?'开启后每个单词和例句读两遍，中间留出 2.8 秒跟读':undefined}
              accessibilityState={key==='rate'?{}:{selected:!!opts[key]}} onPress={()=>change(key,key==='rate'?modes[(modes.indexOf(opts.rate)+1)%modes.length]:!opts[key])}
              style={({pressed})=>[s.option,pressed&&pressedText]}>
              <View style={{width:6,height:6,backgroundColor:opts[key]?c.accent:c.dial}}/>
              <Label style={{fontSize:15,color:opts[key]?c.accent:c.muted,fontWeight:opts[key]?'700':'400'}}>{label}</Label>
            </Pressable>)}
        </View>
        <View style={{paddingHorizontal:inset}}>
          {visible?<View style={{gap:10}}>
            <Label style={{fontSize:18,lineHeight:27,color:c.ink,fontWeight:'600'}}>{row.card.meaning}</Label>
            {line&&<Label style={{fontSize:20,fontFamily:t.serif,lineHeight:28,marginTop:4,color:lineLive?c.accent:c.ink}}>{line.en}</Label>}
            {!!line?.zh&&<Label style={{fontSize:16,lineHeight:24,color:c.muted}}>{line.zh}</Label>}
            <Pressable accessibilityRole="button" accessibilityLabel="查看词条" onPress={()=>{stop();onDetail(row.card);}} style={s.link}>
              <Label style={{fontSize:15,color:c.accent}}>查看词条</Label><Glyph name="arrow.right" color={c.accent} size={15}/>
            </Pressable>
          </View>:<Pressable accessibilityRole="button" style={[s.link,{minHeight:64}]} onPress={()=>{feedback('select');show(true);}}>
            <Label style={{fontSize:18,fontWeight:'600',color:c.accent}}>揭晓这一词</Label>
          </Pressable>}
        </View>
      </View>
    </PanelScroll>
  </View>;
}
const s=StyleSheet.create({
  transport:{minHeight:58,minWidth:44,alignItems:'center',justifyContent:'center'},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  option:{minHeight:46,minWidth:50,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},
  source:{flexDirection:'row',alignItems:'center',gap:6,minHeight:44,flexShrink:1},
  key:{width:52,height:52,justifyContent:'center',alignItems:'center'},
  link:{minHeight:44,alignItems:'center',flexDirection:'row',gap:9,alignSelf:'flex-start'},
  station:{width:stationWidth,minHeight:49,alignItems:'center',justifyContent:'center',gap:6,paddingBottom:7},
});
