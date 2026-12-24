import React,{memo,useEffect,useId,useMemo,useRef,useState} from 'react';
import {Animated,PanResponder,Platform,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Image} from 'expo-image';
import Svg,{Circle,Defs,Ellipse,G,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import {GlassView,isLiquidGlassAvailable} from 'expo-glass-effect';
import {Glass,Glyph,IconButton,Label,useTheme} from './ui';
import {Wash} from './GlassField';
import {feedback} from './feedback';
import {newDrag,trackDrag,settleDrag} from './pickerDrag';
import {modes,sizes,sources,swipeIndex,distance} from './studioWheel';

const native=Platform.OS!=='web';
const liquid=Platform.OS==='ios'&&isLiquidGlassAvailable();
const art=[require('../assets/studio-book.webp'),require('../assets/studio-pairs.webp'),
  require('../assets/studio-disc.webp'),require('../assets/studio-mic.webp')];
// Each object has one reflected colour and a warm/cool fill on the other side.
const sets=[
  ['#1755B0','#9AC7FF','#2364D2','#90CDFE','#CFCCFF','#224872','#313666'],
  ['#9E3E18','#FFBB92','#BF451C','#FFC483','#FFACA8','#663E21','#673445'],
  ['#00675D','#76E2D1','#00776C','#73DFCE','#9ACDF7','#155754','#1D4361'],
  ['#6340AE','#D5BBFF','#6D4CC9','#C5A8FF','#FFB9D9','#483377','#5D355A']
];
export function studioInk(mode,dark){
  const i=modes.findIndex(item=>item.id===mode);
  return sets[Math.max(0,i)][dark?1:0];
}
export function StudioObject({mode,size}){
  return <Image source={art[modes.findIndex(m=>m.id===mode)]} style={{width:size,height:size}}
    accessible={false} transition={0} contentFit="contain"/>;
}
function layerAt(value,i,jump){
  const delta=jump?.includes(i)?jump[1]-jump[0]:1;
  const inputRange=[i-delta,i,i+delta];
  const map=outputRange=>value.interpolate({inputRange,outputRange,extrapolate:'clamp'});
  const opacity=jump&&i>jump[0]&&i<jump[1]?0:map([0,1,0]);
  return {map,opacity};
}
const stageBase=dark=>dark?'#1B2537':'#F5F8FF';
export const StudioLight=memo(function StudioLight({dark,index=0,position=null,jump=null}){
  const base=stageBase(dark);
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:base}]}>
    {sets.map((colors,i)=>{
      if(!position&&index!==i)return null;
      const a=colors[dark?5:3],b=colors[dark?6:4];
      return <Animated.View key={i} style={[StyleSheet.absoluteFill,{opacity:position?layerAt(position,i,jump).opacity:.35}]}>
        <Wash angle={152} colors={[a,base+'00',b+'68']} locations={[0,.56,1]}/>
        <Wash angle={211} colors={[b+'BD',base+'00',a+'78']} locations={[0,.56,1]}/>
        <Wash colors={[base+'77',base+'00',base+'CB',base+'00']} locations={[0,.27,.56,1]}/>
      </Animated.View>;
    })}
  </View>;
});
function Mark({id,ink,size=21}){
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
    <G fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}>
      {id==='context'?<Path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>:
       id==='pairs'?<Path d="M9 10l-4 4a4 4 0 0 0 6 6l4-4M15 14l4-4a4 4 0 0 0-6-6L9 8M8.5 15.5l7-7"/>:
       id==='dictation'?<><Circle cx={12} cy={12} r={9.6}/><Circle cx={12} cy={12} r={2.7}/><Path d="M5.7 11Q6.4 6.6 11 5.7M18.3 13Q17.6 17.4 13 18.3"/></>:
       id==='repeat'?<Path d="M2 10v4m4-8v12m4-16v20m4-15v10m4-12v14m4-10v6"/>:
       id==='daily'?<><Rect x={3} y={8} width={18} height={13} rx={3}/><Path d="M6 5h12M9 2h6M11 12l4 2.5-4 2.5z" fill={ink}/></>:
       <><Path d="M4 16l4-9 8 10 4-12M8 7l12-2"/>
         {[[4,16],[8,7],[16,17],[20,5]].map(([x,y])=><Circle key={x} cx={x} cy={y} r={2.1} fill={ink}/>)}</>}
    </G>
  </Svg>;
}
// Light caustics sit behind the object. They don't add a touch surface or
// animate SVG paths on the JS thread.
const Rings=memo(function Rings({dark,diameter,index}){
  const id='lens'+useId().replace(/[^a-z0-9]/gi,'');
  return <View pointerEvents="none" style={{position:'absolute',width:diameter,height:diameter}}>
    <Svg width="100%" height="100%" viewBox="0 0 360 360" accessible={false}>
      <Defs>
        <RadialGradient id={id+'h'}><Stop offset="0" stopColor="#fff" stopOpacity={dark?.17:.92}/><Stop offset="1" stopColor="#fff" stopOpacity={0}/></RadialGradient>
        <RadialGradient id={id+'s'}><Stop offset="0" stopColor="#101D38" stopOpacity={dark?.65:.23}/><Stop offset="1" stopColor="#15234A" stopOpacity={0}/></RadialGradient>
      </Defs>
      <Circle cx={180} cy={180} r={166} fill={'url(#'+id+'h)'}/>
      <G fill="none" stroke="#FFFFFF" opacity={dark?.22:.7} strokeLinecap="round">
        {index===3?[0,1,2].map(i=><Path key={i} strokeWidth={1.4-i*.35}
          opacity={1-i*.25} transform={'translate(0 '+(i-1)*8+')'}
          d="M30 180C58 180 61 141 79 164S108 233 134 182 170 100 202 165 231 232 251 172 289 171 330 177"/>):
          index===2?[0,1,2].map(i=><Ellipse key={i} cx={175} cy={177} rx={125+i*15} ry={101+i*12}
            transform="rotate(17 175 177)" strokeWidth={1.2-i*.28} opacity={1-i*.25}/>):
          index===1?[-1,1].map(i=><Ellipse key={i} cx={180+i*54} cy={180} rx={104} ry={72}
            transform="rotate(-29 180 180)" strokeWidth={1.3}/>):
          <G transform="rotate(-19 180 180)">
            <Ellipse cx={180} cy={180} rx={152} ry={63} strokeWidth={1.2}/>
            <Ellipse cx={180} cy={180} rx={175} ry={78} strokeWidth={.7}/>
            <Circle cx={62} cy={140} r={3} fill="white"/>
            <Circle cx={344} cy={207} r={2} fill="white"/>
          </G>}
      </G>
      <Ellipse cx={180} cy={276} rx={99} ry={15} fill={'url(#'+id+'s)'}/>
    </Svg>
  </View>;
});

// The same fractional index drives the lighting, object and glass lens. No
// questions are generated or discarded while the user is just looking around.
function useWheel(index,change,reduced){
  const position=useRef(new Animated.Value(index)).current;
  const latest=useRef(null);
  const [jump,skip]=useState(null);
  const [rail,setRail]=useState(0);
  const [page,setPage]=useState(0);
  const [hover,setHover]=useState(null);
  function settle(i,ticked=false,dragged=false){
    setHover(null);
    skip(!dragged&&Math.abs(i-index)>1?[Math.min(i,index),Math.max(i,index)]:null);
    if(i!==index){if(!ticked)feedback('detent');change(modes[i].id);}
    position.stopAnimation();
    if(reduced){position.setValue(i);return;}
    Animated.spring(position,{toValue:i,stiffness:274,damping:31,mass:.9,overshootClamping:true,
      restDisplacementThreshold:.002,restSpeedThreshold:.01,useNativeDriver:native}).start();
  }
  latest.current={index,rail,page,reduced,settle};
  useEffect(()=>()=>position.stopAnimation(),[position]);
  const handlers=useMemo(()=>[false,true].map(onRail=>{
    let drag=null,initial=0,offset=0;
    function cancel(){if(drag)latest.current.settle(drag.index0,true);drag=null;}
    function move(dx){
      if(!drag)return;
      const {reduced}=latest.current;
      if(onRail){
        const sample=trackDrag(drag,dx);
        if(sample.tick){feedback('detent');setHover(drag.index);}
        position.setValue(reduced?drag.index:sample.x/drag.step);
      }else if(!reduced){
        position.setValue(swipeIndex(drag.index0,dx,drag.page));
      }
    }
    return PanResponder.create({
      onStartShouldSetPanResponderCapture:e=>{offset=e.nativeEvent.pageX;return false;},
      onMoveShouldSetPanResponderCapture:(_,g)=>{
        if(g.numberActiveTouches!==1||offset<23||Math.abs(g.dx)<=5||Math.abs(g.dx)<=Math.abs(g.dy)*1.3)return false;
        initial=g.dx;return !!(onRail?latest.current.rail:latest.current.page);
      },
      onPanResponderGrant:()=>{
        position.stopAnimation();
        skip(null);
        const {index,rail,page}=latest.current;
        const local=offset-(page-rail)/2;
        const origin=Math.max(0,Math.min(3,Math.floor(local*4/rail)));
        drag={index0:index,page,...onRail?newDrag(rail,4,origin,local):{}};
        if(onRail)setHover(origin);
        move(initial);
      },
      onPanResponderStart:(_,g)=>{if(g.numberActiveTouches>1)cancel();},
      onPanResponderMove:(e,g)=>g.numberActiveTouches===1?move(distance(e.nativeEvent,offset,initial+g.dx)):cancel(),
      onPanResponderRelease:(e,g)=>{
        if(!drag)return;
        const dx=distance(e.nativeEvent,offset,initial+g.dx);
        const next=onRail?settleDrag(drag,dx,drag.index0):swipeIndex(drag.index0,dx,drag.page,g.vx,true);
        latest.current.settle(next,drag.ticked,true);drag=null;
      },
      onPanResponderTerminate:cancel,
    }).panHandlers;
  }),[position]);
  return {position,settle,hover,rail,setRail,setPage,jump,stageHandlers:handlers[0],railHandlers:handlers[1]};
}

function Selector({wheel,index,compact,ink}){
  const t=useTheme();
  const {position,rail,hover,setRail,settle,railHandlers}=wheel;
  const current=hover??index;
  const step=rail/4;
  return <View style={[s.strip,{backgroundColor:t.dark?'#020E254A':'#43598116'}]}>
    <View style={[s.line,s.swipe]} onLayout={e=>setRail(e.nativeEvent.layout.width)} {...railHandlers}>
      <Animated.View pointerEvents="none" style={[s.cursor,{width:'25%',transform:[{translateX:Animated.multiply(position,step)}]}]}>
        <Glass style={s.fill} radius={29}/>
      </Animated.View>
      {modes.map(({id,name,short},i)=>{
        const active=current===i;
        const color=active?ink:t.muted;
        return <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{selected:i===index}}
          key={id} onPress={()=>settle(i)} style={({pressed})=>[s.fill,s.center,s.line,{minHeight:compact?44:49,gap:compact?4:6},pressed&&s.down]}>
          {step>65&&<Mark id={id} ink={color} size={compact?17:20}/>}
          <Label maxFontSizeMultiplier={1.26} style={{color,fontSize:compact?14:15,fontWeight:active?'700':'500'}}>{short}</Label>
        </Pressable>;
      })}
    </View>
  </View>;
}

function StartButton({color,onPress,disabled,small}){
  const t=useTheme();
  const glass=liquid&&!t.reduceGlass&&!disabled;
  const fill=disabled?t.muted:color;
  return <Pressable accessibilityRole="button" accessibilityLabel="开始练习" accessibilityState={{disabled}} disabled={disabled}
    onPress={onPress} style={({pressed})=>[s.start,s.line,s.center,{minHeight:small?51:58,backgroundColor:fill},
      pressed&&{transform:[{scale:t.lessMotion?1:.982}]}]}>
    {glass?<GlassView pointerEvents="none" colorScheme="dark" glassEffectStyle="regular" tintColor={fill+'CC'}
      style={[StyleSheet.absoluteFill,s.round]}/>:!t.reduceGlass&&<Wash colors={['#FFFFFF2A','#FFFFFF00','#08194318']}/>}
    <Svg width={16} height={18} viewBox="0 0 16 18" accessible={false}>
      <Path d="M1.5 3Q1.5 .4 4 1.8L14 7.6Q16.4 9 14 10.4L4 16.2Q1.5 17.6 1.5 15Z" fill="white"/>
    </Svg>
    <Label style={{fontSize:18,color:'white',fontWeight:'600'}}>{disabled?'暂无可练单词':'开始练习'}</Label>
  </Pressable>;
}

function SourceMenu({deck,groups,pool,select,close,ink,size}){
  const t=useTheme();
  return <View style={[StyleSheet.absoluteFill,s.overlay]} accessibilityViewIsModal onAccessibilityEscape={close}>
    <Pressable accessibilityLabel="收起词源" accessibilityRole="button" onPress={close}
      style={[StyleSheet.absoluteFill,{backgroundColor:t.dark?'#00091F62':'#18284237'}]}/>
    <Glass radius={32} style={s.popup}>
      <ScrollView contentContainerStyle={{padding:18}} bounces={false}>
        <View style={[s.line,{justifyContent:'space-between',gap:12}]}>
          <Label accessibilityRole="header" numberOfLines={2} style={[s.fill,{fontWeight:'600',fontSize:18,marginLeft:7}]}>{deck||'全部词库'}</Label>
          <IconButton label="关闭" name="xmark" size={17} onPress={close}/>
        </View>
        {Object.entries(sources).map(([id,name])=>{
          const checked=id===pool,count=groups[id].length;
          const color=checked?ink:count?t.ink:t.muted;
          return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={name} accessibilityValue={{text:count+' 词'}}
            accessibilityState={{checked,disabled:!count}} disabled={!count} onPress={()=>select(id)}
            style={({pressed})=>[s.source,s.line,{backgroundColor:checked?t.soft:'transparent'},pressed&&s.down]}>
            <Label style={[s.fill,{color,fontWeight:checked?'700':'400'}]}>{name}</Label>
            <Label style={{color,fontVariant:['tabular-nums']}}>{count}</Label>
            <View style={{width:18}}>{checked&&<Glyph name="checkmark" size={16} color={ink}/>}</View>
          </Pressable>;
        })}
        <Label style={[s.note,{color:t.muted,marginHorizontal:7,marginTop:10}]}>错词包括上次选了“不认识”的词和练习中答错的词。本轮按现有材料出题，最多 {size} 词。</Label>
      </ScrollView>
    </Glass>
  </View>;
}

function Carousel({wheel,index,diameter,compact}){
  const t=useTheme();
  const {position,settle,stageHandlers}=wheel;
  return <View {...stageHandlers} style={[s.center,s.swipe,{alignSelf:'stretch',height:diameter}]}>
    <Rings dark={t.dark} index={index} diameter={diameter*1.46}/>
    {modes.map(({id},i)=>{
      // A tap can jump over two modes. Don't flash unrelated objects along the path.
      const {map,opacity}=layerAt(position,i,wheel.jump);
      const transform=t.lessMotion?[]:[{translateX:map([diameter*.65,0,-diameter*.65])},
        {rotate:map(['14deg','0deg','-14deg'])},{scale:map([.68,1,.68])}];
      return <Animated.View key={id} pointerEvents="none" style={{position:'absolute',opacity,transform}}>
        <StudioObject mode={id} size={diameter}/>
      </Animated.View>;
    })}
    {[-1,1].map(d=>modes[index+d]&&<Pressable key={d} accessibilityRole="button"
      accessibilityLabel={(d>0?'下一种，':'上一种，')+modes[index+d].name} onPress={()=>settle(index+d)}
      style={({pressed})=>[s.edge,s.center,{[d===1?'right':'left']:compact?0:4},pressed&&s.down]}>
      <Glyph name={'chevron.'+(d===1?'right':'left')} color={t.muted} size={17}/>
    </Pressable>)}
  </View>;
}
function Shortcuts({open,compact}){
  const t=useTheme();
  return <View style={[s.line,{flexWrap:'wrap',justifyContent:'space-evenly',minHeight:compact?48:60}]}>
    {['daily','atlas'].map((id,i)=><Pressable key={id} accessibilityRole="button"
      accessibilityLabel={i?'词汇星图':'今日随手刷'} onPress={()=>open(id)}
      style={({pressed})=>[s.line,s.center,{gap:7,minHeight:44,paddingHorizontal:5},pressed&&s.down]}>
      <Mark id={id} ink={t.ink} size={20}/>
      <Label style={{fontSize:compact?14:15,fontWeight:'500'}}>{i?'词汇星图':'今日随手刷'}</Label>
    </Pressable>)}
  </View>;
}
export function StudioStage({mode,deck,groups,pool,size,choose,setPool,setSize,start,back,tapTitle,warning,error,retry}){
  const t=useTheme();
  const win=useWindowDimensions();
  const [box,measure]=useState({width:win.width,height:win.height-t.top});
  const [menu,toggle]=useState(false);
  const index=modes.findIndex(m=>m.id===mode);
  const wheel=useWheel(index,choose,t.lessMotion);
  const ink=studioInk(mode,t.dark);
  const {width,height}=box;
  const free=height-t.bottom,short=free<670;
  const compact=short||width<366||win.fontScale>1.1;
  const wideType=width/win.fontScale<300;
  const diameter=Math.min(width*.68,296,Math.max(130,free*(short?.32:.35)-(win.fontScale-1)*86));
  const inset=width<360?16:24;
  const label=sources[pool];
  const available=groups[pool].length;
  const warn=warning||error||(!available?'当前词库还没有单词，添加后就能开始练习。':'');
  return <View style={s.fill} onLayout={({nativeEvent:{layout}})=>{
    const {width:w,height:h}=layout;
    wheel.setPage(w);
    if(width!==w||height!==h)measure({width:w,height:h});
  }}>
    <StudioLight dark={t.dark} position={wheel.position} jump={wheel.jump}/>
    <View style={s.fill} accessibilityElementsHidden={menu} importantForAccessibility={menu?'no-hide-descendants':'auto'}>
      <View style={[s.line,s.header,{paddingTop:short?8:14,paddingHorizontal:inset-2}]}>
        <IconButton name="chevron.left" label="返回" size={18} onPress={back} glass/>
        <Pressable onPress={tapTitle} style={[s.center,{minHeight:44,paddingHorizontal:12}]}>
          <Label accessibilityRole="header" style={{fontWeight:'600',fontSize:18}}>练习室</Label>
        </Pressable>
        <View style={{width:44}}/>
      </View>
      <ScrollView style={s.fill} showsVerticalScrollIndicator={false} contentContainerStyle={[s.body,{paddingBottom:Math.max(8,t.bottom+6)}]}>
        <View style={[s.center,{flexGrow:1,justifyContent:'center'}]}>
          <Carousel {...{wheel,index,diameter,compact}}/>
          <View accessible accessibilityLiveRegion="polite" style={{paddingHorizontal:inset,alignItems:'center'}}>
            <Label accessibilityRole="header" style={{fontWeight:'700',fontSize:short?28:34,letterSpacing:.5}}>{modes[index].name}</Label>
            <Label style={{color:t.muted,fontSize:compact?14:16,textAlign:'center',marginTop:short?5:9}}>{modes[index].hint}</Label>
          </View>
        </View>
        <View style={{paddingHorizontal:inset,paddingTop:short?14:24}}>
          <Selector {...{index,wheel,compact,ink}}/>
          <View style={[s.line,{justifyContent:'space-between',flexWrap:'wrap',marginTop:short?7:18,marginBottom:short?5:10}]}>
            <Pressable onPress={()=>{feedback('select');toggle(true);}} accessibilityRole="button" accessibilityLabel="选择词源"
              accessibilityValue={{text:label+'，'+available+' 词'}} style={({pressed})=>[s.line,{minHeight:46,paddingLeft:6,gap:6},pressed&&s.down]}>
              {!compact&&!wideType&&<Glyph name="books.vertical" color={ink} size={17}/>}
              <Label style={{fontSize:compact?14:15,fontWeight:'500'}}>{label}</Label><Glyph name="chevron.down" color={ink} size={12}/>
            </Pressable>
            <View style={[s.line,{flexWrap:'wrap',justifyContent:'center'}]}>
              {sizes.map(n=><Pressable key={n} accessibilityRole="button" accessibilityState={{selected:n===size}}
                accessibilityLabel={n+' 词'} accessibilityHint={'每轮最多 '+n+' 词'} onPress={()=>setSize(n)}
                style={({pressed})=>[s.center,{minWidth:compact?48:55,minHeight:46,paddingHorizontal:4},pressed&&s.down]}>
                <Label style={{color:n===size?ink:t.muted,fontWeight:n===size?'700':'400',fontSize:compact?14:15}}>{n} 词</Label>
                {n===size&&<View style={{position:'absolute',bottom:5,width:14,height:3,borderRadius:2,backgroundColor:ink}}/>}
              </Pressable>)}
            </View>
          </View>
          {!!warn&&<Label accessibilityRole="alert" style={[s.note,{color:t.ink,textAlign:'center',marginBottom:10}]}>{warn}</Label>}
          {!!retry&&<Pressable accessibilityRole="button" style={[s.center,{minHeight:44}]} onPress={retry}>
            <Label style={{color:ink,fontWeight:'600'}}>重试保存</Label>
          </Pressable>}
          <StartButton color={sets[index][2]} onPress={start} disabled={!available} small={short}/>
          <Label style={[s.note,{textAlign:'center',color:t.muted,marginVertical:short?5:12}]}>练习不改变复习计划</Label>
          <Shortcuts open={choose} compact={compact}/>
        </View>
      </ScrollView>
    </View>
    {menu&&<SourceMenu {...{deck,groups,pool,ink,size}} close={()=>toggle(false)} select={id=>{toggle(false);setPool(id);}}/>}
  </View>;
}
const s=StyleSheet.create({
  swipe:Platform.OS==='web'?{touchAction:'pan-y'}:{},
  fill:{flex:1},line:{flexDirection:'row',alignItems:'center'},center:{alignItems:'center',justifyContent:'center'},
  header:{justifyContent:'space-between',paddingBottom:4},
  body:{alignSelf:'center',width:'100%',maxWidth:530,flexGrow:1},
  edge:{width:46,height:64,position:'absolute'},
  strip:{padding:4,borderRadius:34,borderCurve:'continuous'},
  cursor:{position:'absolute',left:0,top:0,bottom:0},
  round:{borderRadius:32,borderCurve:'continuous'},
  start:{gap:10,paddingVertical:11,borderRadius:32,borderCurve:'continuous',overflow:'hidden'},
  note:{fontSize:13,lineHeight:20},
  down:{opacity:.52},
  overlay:{alignItems:'center',justifyContent:'flex-end',paddingHorizontal:15,paddingVertical:'8%'},
  popup:{width:'100%',maxWidth:410,maxHeight:'96%'},
  source:{minHeight:49,borderRadius:13,paddingHorizontal:9,gap:8},
});
