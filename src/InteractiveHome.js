import {homeControlInset} from './controlSpacing';
import {themeMotion} from './themeMotion';
import React from 'react';
import {Animated,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{Circle,Ellipse,G,Path,Rect} from 'react-native-svg';
import {Glyph,Label,feedback,pressedText,useTheme,fittedHeading} from './ui';
import {TodayLink} from './PracticeLinks';
import {PracticeAdjacent} from './HomePractice';
import {Airwaves,InkInitial,Planet,Record} from './HomePrints';
import {StarArt} from './StarRoom';
import {Wash} from './GlassField';
import {SceneResponse,useSceneActive,useSceneListening} from './SceneMotion';

const mono=Platform.OS==='ios'?'Menlo':'monospace';
const book=Platform.OS==='ios'?'Georgia':'Georgia, serif';
const tunerStyle=({pressed})=>[{minHeight:44},pressed&&pressedText];
const two=n=>String(n).padStart(2,'0');

function Word({p,face,size,center=false,weight='700',color=p.t.ink}){
  const {first,empty,content}=p;
  const value=first?.word||empty;
  const max=first?size:26;
  const fitted=Platform.OS==='web'?fittedHeading(value,content-10,max,face):max;
  return <Label accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.35}
    maxFontSizeMultiplier={1.16} style={{fontFamily:first?face:p.t.body,fontSize:fitted,color,fontWeight:weight,
      letterSpacing:first?(center?-1:-1.65):0,textAlign:center?'center':'left'}}>{value}</Label>;
}
function Listen({p,center=false}){
  const {t,first,onSpeak}=p;
  const audio=useSceneListening(p.motion,first?.id);
  if(!first)return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={'朗读单词 '+first.word} accessibilityHint="长按慢速朗读"
    style={({pressed})=>[s.row,{gap:9,minHeight:44,alignSelf:center?'center':'flex-start',flexShrink:1},pressed&&pressedText]}
    onPress={()=>{feedback('listen');void audio.listen(onSpeak,first.word);}} onLongPress={()=>{feedback('listen');void audio.listen(onSpeak,first.word,{rate:.75});}}>
    <Label numberOfLines={1} maxFontSizeMultiplier={1.3} adjustsFontSizeToFit style={{fontSize:17,color:t.muted,flexShrink:1,fontFamily:first.phonetic?t.system:t.body}}>{first.phonetic||'朗读'}</Label>
    <SceneResponse id={t.scene.id} enabled={p.motion} event={audio.event+':'+audio.pending}><Glyph name="speaker.wave.2.fill" size={18} color={t.accent}/></SceneResponse>
  </Pressable>;
}
function Launch({p,shape,style=undefined}){
  const {t,launch,primaryTitle,small,other}=p;
  const paper=shape==='press',sky=shape==='stars',radio=shape==='radio';
  const color=t.accent;
  const inlineRadio=radio&&p.width>=360;
  const radioSize=Math.max(15,Math.min(22,Math.floor((p.content-(inlineRadio?171:44))/Math.max(1,primaryTitle.length))));
  return <View style={[{gap:4},style]}>
    <PracticeAdjacent onPractice={p.onPractice} placement={p.practicePosition} theme={t}>
    <Pressable accessibilityRole="button" accessibilityLabel={primaryTitle} onPress={launch}
      style={({pressed})=>[s.row,{gap:small||radio?7:12,minHeight:small?48:62,flexShrink:1,flexGrow:sky?0:1,justifyContent:sky?'center':'flex-start'},pressed&&pressedText]}>
      {radio&&<Svg width={small?18:21} height={32} viewBox="0 0 27 32"><Path d="M1 0L27 16 1 32Z" fill={color}/></Svg>}
      {sky&&<Svg width={small?24:37} height={40} viewBox="0 0 40 40"><Path d="M20 0Q22 18 40 20Q22 22 20 40Q18 22 0 20Q18 18 20 0Z" fill={color}/></Svg>}
      <View style={{flexShrink:1}}>
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4} minimumFontScale={.55}
          style={{fontSize:radio?radioSize:small?(other?19:22):paper?29:26,color:paper?t.ink:color,fontWeight:sky?'600':'800',letterSpacing:paper?1:0}}>{primaryTitle}</Label>
        {paper&&<Svg width="100%" height={7} viewBox="0 0 135 7" preserveAspectRatio="none"><Path d="M1 4L134 0 130 3 74 4 85 5 5 7 10 5Z" fill={color}/></Svg>}
      </View>
      {radio&&!other?<View style={{flex:1,marginLeft:9}}><Airwaves ink={color}/></View>:!radio&&
        <Glyph name="arrow.right" color={color} size={small?17:23}/>}
    </Pressable>
    </PracticeAdjacent>
    {other&&<Pressable accessibilityRole="button" accessibilityLabel={other.title} onPress={other.launch}
      style={({pressed})=>[s.row,{minHeight:48,gap:4,justifyContent:'flex-end'},pressed&&pressedText]}>
      <Label numberOfLines={1} adjustsFontSizeToFit style={{fontSize:small?15:17,color:t.muted,fontWeight:'600',flexShrink:1}}>{other.title}</Label>
      <Glyph name="chevron.right" size={14} color={t.muted}/>
    </Pressable>}
    {paper&&!other&&!small&&<Svg width={65} height={20} viewBox="0 0 65 32" accessible={false}>
      <Path fill={color} d="M2 3h2v26H2zm5 0h4v26H7zm6 0h1v26h-1zm4 0h3v26h-3zm7 0h1v26h-1zm3 0h6v26h-6zm9 0h1v26h-1zm4 0h3v26h-3zm6 0h1v26h-1zm4 0h5v26h-5zm8 0h2v26h-2zm4 0h2v26h-2z"/>
    </Svg>}
  </View>;
}
function Daily({p}){
  return p.hasDay?<TodayLink t={p.t} onDaily={p.onDaily}/>:null;
}
function Tuner({p}){
  const {t,learn,goal,due,progress}=p;
  return <Pressable {...p.stats} style={tunerStyle}>
    <View style={[s.between,{paddingBottom:p.compact?4:7}]}>
      <Label maxFontSizeMultiplier={1.2} numberOfLines={1} style={[s.digits,{color:t.muted}]}>新词 {two(learn)} / {two(goal)}</Label>
      <Label maxFontSizeMultiplier={1.2} numberOfLines={1} style={[s.digits,{color:t.muted}]}>待复习 {two(due)}</Label>
    </View>
    <Svg width="100%" height={p.compact?25:32} viewBox="0 0 320 32" preserveAspectRatio="none" accessible={false}>
      <Rect x={1} y={23} width={318} height={1} fill={t.muted} opacity={.45}/>
      {Array.from({length:61},(_,n)=>{
        const h=n%6===0?17:n%3===0?11:6;
        return <Rect key={n} x={2+n*5.24} y={21-h} width={1.5} height={h} fill={n<=progress*60?t.accent:t.muted} opacity={n<=progress*60?1:.52}/>;
      })}
      <Path d="M0 0h8L5 5v22H3V5Z" transform={'translate('+(progress*312)+' 0)'} fill={t.accent}/>
    </Svg>
  </Pressable>;
}
function RadioHome({p}){
  const {t,small,shortDate,example,transition,play}=p;
  const dark=t.dark;
  const dial=Math.min(p.width,640);
  return <View style={[s.page,{paddingTop:p.compact?6:small?10:25}]}>
    <Tuner p={p}/>
    <Animated.View style={[s.stretch,transition,{paddingVertical:small?6:18}]}>
      <View style={[s.between,{gap:3,marginBottom:small?1:6}]}>
        <View style={[s.row,{gap:8}]}>
          <View style={{width:8,height:8,borderRadius:4,backgroundColor:t.accent}}/>
          <Label maxFontSizeMultiplier={1.25} style={[s.code,{color:t.accent}]}>WORD FM</Label>
        </View>
        <Label maxFontSizeMultiplier={1.25} style={{color:t.muted,fontSize:13}}>{shortDate}</Label>
      </View>
      <Word p={p} face={t.latin} size={small?44:61} weight="800"/>
      <View style={s.between}><Listen p={p}/><Daily p={p}/></View>
      {example}
    </Animated.View>
    <Launch p={p} shape="radio" style={{marginVertical:small?4:12}}/>
    <Pressable {...play} style={({pressed})=>[s.row,{alignSelf:'center',width:dial,minHeight:p.compact?68:small?85:135,flexShrink:1,paddingLeft:Math.max(p.inset,(dial-p.content)/2)},pressed&&pressedText]}>
      <View style={{flex:1,alignItems:'flex-start',gap:small?4:8}}>
        <Label maxFontSizeMultiplier={1.25} style={[s.code,{color:t.accent}]}>{'FM  /  01'}</Label>
        <Label maxFontSizeMultiplier={1.25} adjustsFontSizeToFit numberOfLines={1} style={{fontSize:small?21:28,fontWeight:'900',letterSpacing:-1}}>词频电台</Label>
        <View style={[s.row,{gap:7}]}>
          <Label maxFontSizeMultiplier={1.25} style={{color:t.accent,fontSize:15,fontWeight:'700'}}>打开电台</Label>
          <Glyph name="arrow.right" size={16} color={t.accent}/>
        </View>
      </View>
      <View pointerEvents="none" style={{width:small?'55%':'61%',height:p.compact?Math.max(68,Math.min(94,p.room-299)):small?105:Math.min(176,p.room-442)}}>
        <SceneResponse id="radio" enabled={p.motion} event={p.learn} style={{flex:1}}><Record dark={dark} progress={p.progress}/></SceneResponse>
      </View>
    </Pressable>
  </View>;
}
function Orbital({p}){
  const color=p.t.accent;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{overflow:'hidden'}]}>
    <Svg width="100%" height="100%" viewBox="0 0 380 288" preserveAspectRatio="xMidYMid slice" accessible={false}>
      <G fill="none" stroke={color} strokeWidth={.6} transform="rotate(-17 190 144)">
        {[0,1,2].map(i=><Ellipse key={i} cx={190} cy={144} rx={162+i*20} ry={98+i*13} opacity={.12-i*.018} strokeDasharray={i===1?[2,4]:undefined}/>)}
      </G>
      {Array.from({length:50},(_,i)=><Circle key={i} fill={color} cx={(i*117)%379} cy={(i*i*61+12)%283} r={i%4?.69:1.27} opacity={.26}/>)}
      {[[49,116],[287,37],[334,186],[100,257]].map(([x,y])=><Path key={x} d={'M'+x+' '+y+'l1 4 4 1-4 1-1 5-1-5-4-1 4-1z'} fill={color} opacity={.57}/>)}
    </Svg>
  </View>;
}
function StarHome({p}){
  const {t,small,learn,goal,due,progress,transition,example,play,width}=p;
  const sky=Math.min(640,width);
  return <View style={[s.page,{paddingTop:small?3:14}]}>
    <View style={[s.between,{justifyContent:p.hasDay?'space-between':'center'}]}>
      <Pressable {...p.stats} style={({pressed})=>[s.row,{minHeight:44,gap:8},pressed&&pressedText]}>
        <Label maxFontSizeMultiplier={1.2} numberOfLines={1} style={[s.digits,{color:t.muted}]}>新词 {learn}/{goal}</Label>
        <Label style={{color:t.accent,fontSize:12}}>✦</Label>
        <Label maxFontSizeMultiplier={1.2} numberOfLines={1} style={[s.digits,{color:t.muted}]}>待复习 {due}</Label>
      </Pressable>
      <Daily p={p}/>
    </View>
    <View style={[s.stretch,{minHeight:small?115:210,paddingVertical:p.compact?1:small?4:12}]}>
      {!t.reduceGlass&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,{left:-p.inset,right:-p.inset,top:0,bottom:-30}]}><Orbital p={p}/></View>}
      <View pointerEvents="none" style={{width:'100%',height:Math.min(small?58:113,Math.max(0,(p.room-(small?312:380))*.38)),marginBottom:small?3:9}}>
        <Planet dark={t.dark}/>
      </View>
      <Animated.View style={transition}>
        <Word p={p} face={book} weight="400" size={small?47:64} center/>
        <Listen p={p} center/>
        {example}
      </Animated.View>
    </View>
    <Launch shape="stars" p={p} style={{marginVertical:small?4:13}}/>
    <Pressable {...play} style={({pressed})=>[{width:sky,alignSelf:'center',height:Math.min(sky*.47,small?112:198),flexShrink:1,minHeight:62},pressed&&pressedText]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill,{overflow:'hidden'}]}>
        <SceneResponse id="stars" enabled={p.motion} event={learn} style={{flex:1}}><StarArt dark={t.dark} scenery progress={progress}/></SceneResponse>
        <Wash colors={[t.paper,t.paper+'00',t.paper+'00',t.paper]} locations={[0,.42,.83,1]}/>
      </View>
      <View style={[s.row,{alignSelf:'flex-start',marginLeft:Math.max(p.inset,(sky-p.content)/2),gap:8,minHeight:44}]}>
        <Label maxFontSizeMultiplier={1.25} style={{fontSize:small?15:18,fontWeight:'700',color:t.ink}}>开始连星</Label>
        <Glyph name="arrow.right" size={17} color={t.ink}/>
      </View>
    </Pressable>
  </View>;
}
function PressHome({p}){
  const {t,small,learn,goal,due,example,shortDate,transition,play}=p;
  return <View style={[s.page,{paddingTop:p.compact?4:small?12:23}]}>
    <Animated.View style={[s.stretch,transition,{paddingVertical:p.compact?3:small?8:16}]}>
      <Word p={p} face={book} size={small?45:65}/>
      <Listen p={p}/>
      {example&&<View style={{borderLeftWidth:3,borderColor:t.accent,paddingLeft:14,marginTop:small?4:15}}>{example}</View>}
    </Animated.View>
    <Launch p={p} shape="press" style={{marginVertical:small?5:10}}/>
    <Pressable {...play} style={({pressed})=>[s.between,{alignItems:'center'},pressed&&pressedText]}>
      <View style={{gap:small?5:10,flex:1,alignItems:'flex-start'}}>
        <Label maxFontSizeMultiplier={1.25} style={[s.code,{color:t.muted,letterSpacing:1}]} numberOfLines={1} adjustsFontSizeToFit>{'CIXU  PRESS  /  '+shortDate}</Label>
        <Label maxFontSizeMultiplier={1.25} style={{fontSize:p.compact?24:small?28:39,letterSpacing:-1,fontWeight:'900'}} numberOfLines={1} adjustsFontSizeToFit>活字工坊</Label>
        <View style={[s.row,{gap:8}]}>
          <Label maxFontSizeMultiplier={1.25} style={{fontSize:small?15:17,color:t.accent,fontWeight:'700'}}>排一版字</Label><Glyph name="arrow.right" size={17} color={t.accent}/>
        </View>
      </View>
      <SceneResponse id="press" enabled={p.motion} event={p.first?.id}><InkInitial word={p.first?.word} dark={t.dark} size={p.compact?80:small?106:Math.min(166,p.content*.47)}/></SceneResponse>
    </Pressable>
    <View style={[s.between,{paddingVertical:small?2:9}]}>
      <Pressable {...p.stats} style={({pressed})=>[s.row,{gap:12,minHeight:48},pressed&&pressedText]}>
        {[[learn+'/'+goal,'新词'],[due,'待复习']].map(([n,name],i)=><View key={name}
          style={i?{borderLeftWidth:1,borderColor:t.line,paddingLeft:14}:undefined}>
          <Label maxFontSizeMultiplier={1.24} style={{fontSize:12,color:t.muted}}>{name}</Label>
          <Label maxFontSizeMultiplier={1.24} style={{fontFamily:book,fontSize:20,fontWeight:'700'}}>{n}</Label>
        </View>)}
      </Pressable>
      <Daily p={p}/>
    </View>
  </View>;
}
const layouts={radio:RadioHome,stars:StarHome,press:PressHome};
export function InteractiveHome(props){
  const t=useTheme(),{width,fontScale}=useWindowDimensions();
  const {goal,learn,due,onRoute,onAbout,shift,practice,onEndPractice,room}=props;
  const inset=homeControlInset(width);
  const small=room<602||width<365||fontScale>1.16;
  const Layout=layouts[t.scene.id];
  const motion=useSceneActive(t);
  const p={...props,t,inset,width,small,motion,compact:room<425||fontScale>1.4,content:Math.min(520,width-2*inset),progress:Math.min(1,learn/goal),
    stats:{accessibilityRole:'button',accessibilityLabel:'查看今天的统计',accessibilityValue:{text:'新词 '+learn+' / '+goal+'，待复习 '+due},onPress:()=>onRoute(2)},
    play:{accessibilityRole:'button',accessibilityLabel:t.scene.action,onPress:()=>onAbout(t.scene.id)},
    transition:{transform:[{translateX:Animated.multiply(shift,themeMotion(t).shift)}],opacity:shift.interpolate({inputRange:[-1,0,1],outputRange:[.4,1,.4]})}};
  return <View style={{width:'100%',maxWidth:520,alignSelf:'center',flex:1,paddingBottom:5}}>
    <Layout p={p}/>
    {practice&&<Pressable accessibilityRole="button" onPress={()=>onEndPractice(practice)} style={({pressed})=>[s.center,pressed&&pressedText]}>
      <Label style={{color:t.accent,fontSize:15}}>结束重练</Label>
    </Pressable>}
  </View>;
}
const s=StyleSheet.create({
  page:{flex:1},stretch:{flexGrow:1,justifyContent:'center'},
  row:{flexDirection:'row',alignItems:'center'},between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  center:{minHeight:44,alignItems:'center',justifyContent:'center'},
  digits:{fontSize:13,fontVariant:['tabular-nums'],fontWeight:'500'},
  code:{fontFamily:mono,fontSize:12,letterSpacing:1.7,fontWeight:'600'},
});
