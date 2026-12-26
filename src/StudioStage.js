import {controlEdge} from './controlSpacing';
import React,{memo,useEffect,useId,useMemo,useRef,useState} from 'react';
import {Animated,AppState,Easing,PanResponder,Platform,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Image} from 'expo-image';
import Svg,{Circle,Defs,Ellipse,G,Path,RadialGradient,Stop} from 'react-native-svg';
import {alpha,blend,studioColors} from './glassPalette';
import {getWallpaper} from './wallpapers';
import {festivalPlate} from './Festival';
import {verdantiaPlate} from './VerdantiaArt';
import {Glass,Glyph,IconButton,Label,useTheme} from './ui';
import {PixelGlyph} from './PixelGlyph';
import {PixelSurface} from './PixelSurface';
import {PixelKey} from './PixelKey';
import {PanelScroll} from './PanelScroll';
import {CardReading} from './detailTouch';
import {Wash} from './GlassField';
import {feedback} from './feedback';
import {newDrag,trackDrag} from './pickerDrag';
import {familyFor,formatFor} from './practiceFormats';
import {modes,sizes,sources,wheelTouch,newSwipe,trackSwipe,previewSwipe,previewRail,settleTime,finishSwipe,liftDistance,distance} from './studioWheel';

const native=Platform.OS!=='web';
const art=[require('../assets/studio-book.webp'),require('../assets/studio-pairs.webp'),
  require('../assets/studio-disc.webp'),require('../assets/studio-mic.webp')];
export function studioInk(mode,t){
  return studioColors(t,Math.max(0,modes.findIndex(item=>item.id===familyFor(mode)))).letter;
}
export function StudioObject({mode,size}){
  return <Image source={art[modes.findIndex(m=>m.id===familyFor(mode))]} style={{width:size,height:size}}
    accessible={false} transition={0} contentFit="contain"/>;
}
function layerAt(value,i,jump){
  const delta=jump?.includes(i)?jump[1]-jump[0]:1;
  const inputRange=[i-delta,i,i+delta];
  const map=outputRange=>value.interpolate({inputRange,outputRange,extrapolate:'clamp'});
  const opacity=jump&&i>jump[0]&&i<jump[1]?0:map([0,1,0]);
  return {map,opacity};
}
// Keep a single, unfocused print fixed while the four reflected lights
// follow the carousel. Never sample text or moving controls from the page.
export const StudioLight=memo(/** @param {{index?:number,position?:any,jump?:any}} props */ function StudioLight({index=0,position=null,jump=null}){
  const t=useTheme();
  const {dark,panel,reduceGlass}=t;
  const source=t.festival?festivalPlate(t.festival.id,dark):t.scene?.walk?verdantiaPlate(dark):
    t.scene?null:getWallpaper(t.wallpaper).source;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:panel,overflow:'hidden'}]}>
    {!reduceGlass&&<>
      {!!source&&<Image source={source} blurRadius={position?(native?18:5):(native?44:19)} contentFit="cover" accessible={false} transition={0}
        style={[StyleSheet.absoluteFill,{opacity:position?(dark?.30:.27):.14,transform:[{scale:1.1}]}]}/>}
      <Wash colors={[alpha(panel,.76),alpha(panel,0),alpha(panel,.70),alpha(panel,.57)]} locations={[0,.25,.49,1]}/>
      {modes.map(({id},i)=>{
        if(!position&&index!==i)return null;
        const {glow}=studioColors(t,i);
        return <Animated.View key={id} style={[StyleSheet.absoluteFill,{opacity:position?layerAt(position,i,jump).opacity:.32}]}>
          <Wash angle={152} colors={[alpha(glow,dark?.16:.20),alpha(glow,0),alpha(glow,.09)]} locations={[0,.53,1]}/>
          <Wash angle={218} colors={[alpha(glow,.12),alpha(glow,0),alpha(panel,.38)]} locations={[0,.38,1]}/>
        </Animated.View>;
      })}
    </>}
  </View>;
});
const modeSigns={context:'book',pairs:'link',dictation:'disc',repeat:'waveform',daily:'rectangle.stack',atlas:'stars'};
function Mark({id,ink,size=21}){
  return <PixelGlyph name={modeSigns[id]} color={ink} size={size}/>;
}
// Quantise just the reflections. Keep large objects in full colour and
// render the smaller satellites as three static paths per mode.
const twinkle='M-1 -5H1V-2H2V-1H5V1H2V2H1V5H-1V2H-2V1H-5V-1H-2V-2H-1Z';
function orbit(i){
  const lines=['',''];
  const point=(x,y,dim)=>{
    lines[dim]+='M'+Math.round(x)+' '+Math.round(y)+'h1v1h-1Z';
  };
  for(let j=0;j<2;j++)for(let k=0;k<144;k++){
    const a=k*Math.PI/72;
    const tilt=i===2?.29:-.33;
    const x=Math.cos(a)*([74+j*11,47,65+j*11,0][i])+(i===1?(j?27:-27):0);
    const y=Math.sin(a)*[29+j*9,35,45+j*10,0][i];
    if(i!==3)point(90+x*Math.cos(tilt)-y*Math.sin(tilt),90+x*Math.sin(tilt)+y*Math.cos(tilt),j);
    else if(k%2===0){
      const h=2+Math.round((7+Math.sin(k*.24)*6)*(1+Math.sin(k*.09+j*.5)));
      for(let v=-h;v<=h;v+=2)point(18+k,90+v,j);
    }
  }
  return lines;
}
const orbits=modes.map((_,i)=>orbit(i));
const lights=[[[109,68],[294,109],[66,230],[242,272]],[[74,112],[283,71],[258,256],[91,246]],
  [[60,132],[218,64],[286,249],[97,262]],[[83,100],[246,76],[301,215],[93,257]]];
// Light caustics sit behind the object. They don't add a touch surface or
// animate SVG paths on the JS thread.
const Rings=memo(function Rings({dark,diameter,index}){
  const t=useTheme();
  const shadow=blend(t.panel,'#000000',.65);
  const id='lens'+useId().replace(/[^a-z0-9]/gi,'');
  return <View pointerEvents="none" style={{position:'absolute',width:diameter,height:diameter}}>
    <Svg width="100%" height="100%" viewBox="0 0 360 360" accessible={false}>
      <Defs>
        <RadialGradient id={id+'h'}><Stop offset="0" stopColor="#fff" stopOpacity={dark?.17:.92}/><Stop offset="1" stopColor="#fff" stopOpacity={0}/></RadialGradient>
        <RadialGradient id={id+'s'}><Stop offset="0" stopColor={shadow} stopOpacity={dark?.65:.23}/><Stop offset="1" stopColor={shadow} stopOpacity={0}/></RadialGradient>
      </Defs>
      <Circle cx={180} cy={180} r={166} fill={'url(#'+id+'h)'}/>
      <G scale={2} fill={dark?'#fff':t.accent}>
        <Path d={orbits[index][0]} opacity={dark?.26:.23}/>
        <Path d={orbits[index][1]} opacity={dark?.15:.12}/>
      </G>
      {lights[index].map(([x,y],i)=><G key={i} transform={'translate('+x+' '+y+') scale('+(i%2?1:1.6)+')'}>
        <Path d={twinkle} fill={i===0||i===3?t.accent:dark?'#fff':t.ink} opacity={i===0?.93:.66}/>
        <Path d="M6 -7h2v2H6zM-7 4h1v1h-1z" fill={t.accent} opacity={.85}/>
      </G>)}
      <Ellipse cx={180} cy={276} rx={99} ry={15} fill={'url(#'+id+'s)'}/>
    </Svg>
  </View>;
});

// The same fractional index drives the lighting, object and glass lens. No
// questions are generated or discarded while the user is just looking around.
function useWheel(index,change,reduced){
  const panel=React.useContext(CardReading);
  const position=useRef(new Animated.Value(index)).current;
  const latest=useRef(null);
  const selected=useRef(index);
  const flying=useRef(null);
  const [jump,skip]=useState(null);
  const [rail,setRail]=useState(0);
  const [page,setPage]=useState(0);
  const [hover,setHover]=useState(null);
  const [paging,setPaging]=useState(false);
  function settle(i,ticked=false,dragged=null){
    const previous=selected.current;
    selected.current=i;
    setHover(null);
    skip(!dragged&&Math.abs(i-previous)>1?[Math.min(i,previous),Math.max(i,previous)]:null);
    if(i!==previous){if(!ticked)feedback('detent');change(modes[i].id);}
    position.stopAnimation();
    const duration=dragged?settleTime(dragged,i):i===previous?155:230;
    if(reduced||!duration){position.setValue(i);return;}
    const animation=Animated.timing(position,{toValue:i,duration,
      easing:Easing.out(Easing.cubic),useNativeDriver:native});
    flying.current=animation;
    animation.start(()=>{if(flying.current===animation)flying.current=null;});
  }
  latest.current={rail,page,reduced,settle};
  useEffect(()=>()=>position.stopAnimation(),[position]);
  const handlers=useMemo(()=>{
    let drag=null,touch=null,initial=0,started=0,onRail=false,startIndex=0;
    const stamp=e=>e.nativeEvent.timestamp??e.timeStamp??performance.now();
    function finish(reason){
      touch=null;
      if(!drag)return;
      setPaging(false);
      const end=drag;
      drag=null;
      const next=reason==='cancel'?end.index0:finishSwipe(end,reason==='interrupted');
      latest.current.settle(next,end.ticked,end);
    }
    function cancel(){finish('cancel');}
    function interrupted(e,g){
      // A SwiftUI sheet or UIKit recognizer can cancel the RN responder even
      // when termination was refused. Its cancel event has no reliable x.
      const single=g?.numberActiveTouches<=1&&!(e?.nativeEvent?.touches?.length>1);
      if(single&&Platform.OS==='ios'&&AppState.currentState==='active')finish('interrupted');
      else cancel();
    }
    function draw(){
      if(drag.from==null)return;
      if(latest.current.reduced&&!onRail)return;
      drag.shown=latest.current.reduced?drag.index:onRail?previewRail(drag):previewSwipe(drag);
      position.setValue(drag.shown);
    }
    function sample(dx,time,vx){
      trackSwipe(drag,dx,time,vx);
      if(onRail){
        const point=trackDrag(drag,dx);
        if(point.tick){feedback('detent');setHover(drag.index);}
      }
    }
    const pan=PanResponder.create({
      onStartShouldSetPanResponderCapture:e=>{
        if(drag)return false;
        onRail=false;
        startIndex=selected.current;
        touch=wheelTouch(e.nativeEvent,0,panel?.axis);
        started=stamp(e);
        return false;
      },
      onMoveShouldSetPanResponderCapture:(e,g)=>{
        if(drag||!touch)return false;
        const dx=touch.capture(e.nativeEvent,g);
        if(dx==null)return false;
        initial=dx;
        return !!(onRail?latest.current.rail:latest.current.page);
      },
      onPanResponderGrant:(e,g)=>{
        const {rail,page,reduced}=latest.current;
        setPaging(true);
        drag=newSwipe(selected.current,page,started);
        if(onRail){
          const local=touch.offset-(page-rail)/2;
          const origin=Math.max(0,Math.min(modes.length-1,Math.floor(local*modes.length/rail)));
          Object.assign(drag,newDrag(rail,modes.length,origin,local));
          setHover(origin);
        }
        sample(initial,stamp(e),g.vx);
        skip(null);
        if(!flying.current||reduced){draw();return;}
        // Re-grab an unfinished transition at its visible position. Native
        // stopAnimation can reply after touch-up or even after the next grant.
        const active=drag;
        active.from=null;
        position.stopAnimation(value=>{
          if(drag!==active)return;
          active.from=Number.isFinite(value)?value:active.index0;
          draw();
        });
      },
      onPanResponderStart:(_,g)=>{if(g.numberActiveTouches>1)cancel();},
      onPanResponderMove:(e,g)=>{
        if(!drag)return;
        if((e.nativeEvent.touches?.length??g.numberActiveTouches)!==1){interrupted(e,g);return;}
        sample(distance(e.nativeEvent,touch.offset,initial+g.dx),stamp(e),g.vx);
        draw();
      },
      onPanResponderRelease:(e,g)=>{
        if(!drag)return;
        const dx=distance(e.nativeEvent,touch.offset,drag.dx);
        sample(Platform.OS==='ios'?liftDistance(drag,dx):dx,stamp(e),0);
        finish('release');
      },
      onPanResponderTerminationRequest:()=>!drag,
      onPanResponderTerminate:interrupted,
      onPanResponderReject:cancel,
    }).panHandlers;
    const onTouchCancel=()=>{if(!drag)touch=null;};
    const onTouchEnd=e=>{
      if(panel?.vertical){touch=null;return;}
      if(!touch||drag)return;
      const dx=touch.flick(e.nativeEvent),x=touch.offset+dx;
      touch=null;
      if(!dx||startIndex!==selected.current||AppState.currentState==='background')return;
      const {rail,page}=latest.current;
      if(!page||onRail&&!rail)return;
      const next=onRail?Math.floor((x-(page-rail)/2)*modes.length/rail):
        startIndex-Math.sign(dx);
      if(Number.isFinite(next))latest.current.settle(Math.max(0,Math.min(modes.length-1,next)));
    };
    // Capture runs from the outer surface down to the rail. Only tag the
    // starting control here. One responder above the scroller owns both
    // gestures, even when a finger subsequently travels outside the rail.
    const railHandlers={onStartShouldSetResponderCapture:()=>{
      if(!drag)onRail=true;
      return false;
    }};
    // Pressability dispatches release before the raw touch-end fallback.
    const tap=fn=>e=>{
      if(drag||panel?.vertical||touch?.flick(e?.nativeEvent))return;
      // A fast two-point pull may release a button before onTouchEnd bubbles.
      if(touch?.pulled?.(e?.nativeEvent))return;
      fn();
    };
    return {stageHandlers:{...pan,onTouchEnd,onTouchCancel},railHandlers,tap};
  },[position,panel]);
  return {position,settle,hover,rail,setRail,setPage,jump,paging,...handlers};
}

function Selector({wheel,index,compact,ink}){
  const t=useTheme();
  const {position,rail,hover,setRail,settle,railHandlers}=wheel;
  const current=hover??index;
  const step=rail/4;
  const translateX=useMemo(()=>Animated.multiply(position,step),[position,step]);
  return <View style={s.strip}>
    <View style={[s.line,s.swipe]} onLayout={e=>setRail(e.nativeEvent.layout.width)} {...railHandlers}>
      <Animated.View pointerEvents="none" style={[s.cursor,{width:'25%',transform:[{translateX}]}]}>
        <PixelSurface t={t} tone="selection" tint={ink} compact flat/>
        <View style={{position:'absolute',alignSelf:'center',bottom:3,flexDirection:'row',gap:2}}>
          {[3,10,3].map((width,i)=><View key={i} style={{width,height:3,backgroundColor:ink}}/>)}
        </View>
      </Animated.View>
      {modes.map(({id,name,short},i)=>{
        const active=current===i;
        const color=active?ink:t.muted;
        return <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{selected:i===index}} aria-selected={i===index}
          key={id} onPress={wheel.tap(()=>settle(i))} style={({pressed})=>[s.fill,s.center,s.line,{minHeight:compact?44:49,gap:compact?4:6},pressed&&s.down]}>
          {step>65&&<Mark id={id} ink={color} size={compact?17:20}/>}
          <Label maxFontSizeMultiplier={1.26} style={{color,fontSize:compact?14:15,fontWeight:active?'700':'500'}}>{short}</Label>
        </Pressable>;
      })}
    </View>
  </View>;
}

function StartButton({color,onPress,disabled,small,count,alternative}){
  const t=useTheme();
  const fg=disabled?t.muted:t.buttonInk;
  return <PixelKey t={t} label={alternative||'开始练习'} disabled={disabled} onPress={onPress} ownFeedback
    tone={disabled?'control':'action'} tint={color}
    faceStyle={[s.line,s.center,{gap:10,minHeight:small?51:58,paddingTop:10,paddingBottom:12}]}>
      {!alternative&&<PixelGlyph name="play" size={19} color={fg}/>}
      <Label adjustsFontSizeToFit numberOfLines={1} style={{fontSize:18,color:fg,fontWeight:'600'}}>{alternative||(disabled?'暂无可练单词':'开始练习 · '+count+' 词')}</Label>
  </PixelKey>;
}

function SourceMenu({deck,groups,pool,select,close,ink,size,labels}){
  const t=useTheme();
  const panel=React.useContext(CardReading);
  const shield=()=>{if(panel)panel.current=true;return false;};
  return <View style={[StyleSheet.absoluteFill,s.overlay]} accessibilityViewIsModal onAccessibilityEscape={close}
    onStartShouldSetResponderCapture={shield} onTouchStart={shield}>
    <Pressable accessibilityLabel="收起词源" accessibilityRole="button" onPress={close}
      style={[StyleSheet.absoluteFill,{backgroundColor:alpha(blend(t.panel,'#000000',.68),t.dark?.38:.25)}]}/>
    <Glass tone="popup" radius={32} style={s.popup}>
      <ScrollView contentContainerStyle={{padding:18}} bounces={false}>
        <View style={[s.line,{justifyContent:'space-between',gap:12}]}>
          <Label accessibilityRole="header" numberOfLines={2} style={[s.fill,{fontWeight:'600',fontSize:18,marginLeft:7}]}>{deck||'全部词库'}</Label>
          <IconButton label="关闭" name="xmark" size={17} onPress={close}/>
        </View>
        {Object.entries(labels).map(([id,name])=>{
          const checked=id===pool,count=groups[id].length;
          const color=checked?ink:count?t.ink:t.muted;
          return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={name} accessibilityValue={{text:count+' 词'}}
            accessibilityState={{checked,disabled:!count}} aria-checked={checked} disabled={!count} onPress={()=>select(id)}
            style={({pressed})=>[s.source,s.line,{backgroundColor:checked?t.soft:'transparent'},pressed&&s.down]}>
            <Label style={[s.fill,{color,fontWeight:checked?'700':'400'}]}>{name}</Label>
            <Label style={{color,fontVariant:['tabular-nums']}}>{count}</Label>
            <View style={{width:18}}>{checked&&<Glyph name="checkmark" size={16} color={ink}/>}</View>
          </Pressable>;
        })}
        <Label style={[s.note,{color:t.muted,marginHorizontal:7,marginTop:10}]}>近几天含今天，每轮最多 {size} 词。练习错词在独立答对后移出。薄弱词还包括正式学习时上次选了「不认识」的词，这些词先练。</Label>
      </ScrollView>
    </Glass>
  </View>;
}

function Carousel({wheel,index,diameter,compact}){
  const t=useTheme();
  const {position,settle}=wheel;
  return <View style={[s.center,{alignSelf:'stretch',height:diameter}]}>
    {modes.map(({id},i)=>
      <Animated.View key={'halo-'+id} pointerEvents="none" style={[StyleSheet.absoluteFill,s.center,
        {opacity:layerAt(position,i,wheel.jump).opacity}]}>
        <Rings dark={t.dark} index={i} diameter={diameter*1.46}/>
      </Animated.View>)}
    {modes.map(({id},i)=>{
      // A tap can jump over two modes. Don't flash unrelated objects along the path.
      const {map,opacity}=layerAt(position,i,wheel.jump);
      // Keep neighbouring silhouettes in separate lanes at a half swipe.
      const transform=t.lessMotion?[]:[{translateX:map([diameter*.96,0,-diameter*.96])},
        {rotate:map(['5deg','0deg','-5deg'])},{scale:map([.77,1,.77])}];
      return <Animated.View key={id} pointerEvents="none" style={{position:'absolute',opacity,transform}}>
        <StudioObject mode={id} size={diameter}/>
      </Animated.View>;
    })}
    {[-1,1].map(d=>modes[index+d]&&<Pressable key={d} accessibilityRole="button"
      accessibilityLabel={(d>0?'下一种，':'上一种，')+modes[index+d].name} onPress={wheel.tap(()=>settle(index+d))}
      style={({pressed})=>[s.edge,s.center,{[d===1?'right':'left']:controlEdge},pressed&&s.down]}>
      <Glyph name={'chevron.'+(d===1?'right':'left')} color={t.muted} size={17}/>
    </Pressable>)}
  </View>;
}
function FormatSwitch({mode,wheel,ink,choose,compact,hint}){
  const t=useTheme();
  const family=formatFor(familyFor(mode));
  return <View style={{paddingHorizontal:controlEdge,alignItems:'center'}}>
    <View style={[s.line,{gap:compact?9:16,justifyContent:'center'}]}>
      {[family,family.variant].map(({id,name})=>{
        const active=id===mode;
        return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={name}
          accessibilityState={{checked:active}} aria-checked={active} onPress={wheel.tap(()=>{if(!active){feedback('detent');choose(id);}})}
          style={({pressed})=>[s.center,{minHeight:46,paddingHorizontal:5,flexShrink:1,paddingBottom:6},pressed&&s.down]}>
          <Label maxFontSizeMultiplier={1.35} adjustsFontSizeToFit numberOfLines={1}
            style={{color:active?t.ink:t.muted,fontWeight:active?'700':'500',fontSize:compact?21:25}}>{name}</Label>
          {active&&<View pointerEvents="none" style={[s.line,{position:'absolute',bottom:1,gap:3}]}>
            {[3,19,3].map((width,i)=><View key={i} style={{width,height:3,backgroundColor:ink}}/>)}
          </View>}
        </Pressable>;
      })}
    </View>
    {hint&&<Label accessibilityLiveRegion="polite" style={{color:t.muted,fontSize:compact?14:16,textAlign:'center',marginTop:8}}>{formatFor(mode).hint}</Label>}
  </View>;
}
function Shortcuts({open,compact,tap,missed,pool,setPool}){
  const t=useTheme();
  const previous=useRef('today');
  if(pool!=='practiceMissed')previous.current=pool;
  const returning=pool==='practiceMissed';
  const label=returning?'返回原范围':'练习错词';
  return <View style={[s.line,{flexWrap:'wrap',justifyContent:'space-evenly',minHeight:compact?48:60}]}>
    {(missed>0||returning)&&<Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected:returning}}
      onPress={tap(()=>setPool(returning?previous.current:'practiceMissed'))}
      style={({pressed})=>[s.line,s.center,{gap:5,minHeight:44,paddingHorizontal:5},pressed&&s.down]}>
      <Label style={{color:returning?t.accent:t.ink,fontSize:compact?14:15,fontWeight:'600'}}>{returning?'原范围':'错词 '+missed}</Label>
    </Pressable>}
    {['daily','atlas'].map((id,i)=><Pressable key={id} accessibilityRole="button"
      accessibilityLabel={i?'词汇星图':'今日随手刷'} onPress={tap(()=>open(id))}
      style={({pressed})=>[s.line,s.center,{gap:7,minHeight:44,paddingHorizontal:5},pressed&&s.down]}>
      <Mark id={id} ink={t.ink} size={20}/>
      <Label style={{fontSize:compact?14:15,fontWeight:'500'}}>{i?'词汇星图':'今日随手刷'}</Label>
    </Pressable>)}
  </View>;
}
// Keep the artwork, title and their surrounding space out of UIScrollView.
// Only the lower controls can overflow at large accessibility font sizes.
function WheelSurface({wheel,bottom,hero,children}){
  const [viewport,setViewport]=useState(0);
  const [content,setContent]=useState(0);
  const overflows=viewport>0&&content>viewport+1;
  const body=<View style={[s.body,{paddingBottom:bottom}]} onLayout={e=>setContent(e.nativeEvent.layout.height)}>
    {children}
  </View>;
  return <View collapsable={false} style={s.fill} {...wheel.stageHandlers}>
    {hero}
    <View style={{flexShrink:1,width:'100%',height:content||undefined}}
      onLayout={e=>setViewport(e.nativeEvent.layout.height)}>
      {overflows?<PanelScroll style={s.fill} directionalLockEnabled bounces={false} alwaysBounceVertical={false}
        scrollEnabled={!wheel.paging} disableScrollViewPanResponder showsVerticalScrollIndicator={false}>
        {body}
      </PanelScroll>:body}
    </View>
  </View>;
}

export function StudioStage({mode,deck,groups,pool,size,choose,setPool,setSize,start,back,tapTitle,warning,error,retry,count,hint,filterName}){
  const t=useTheme();
  const win=useWindowDimensions();
  const [box,measure]=useState({width:win.width,height:win.height-t.top});
  const [menu,toggle]=useState(false);
  const index=modes.findIndex(m=>m.id===familyFor(mode));
  const lastModes=useRef({});
  lastModes.current[familyFor(mode)]=mode;
  const wheel=useWheel(index,id=>choose(lastModes.current[id]||id),t.lessMotion);
  const {letter:ink,action}=studioColors(t,index);
  const {width,height}=box;
  const free=height-t.bottom,short=free<670;
  const compact=short||width<366||win.fontScale>1.1;
  const wideType=width/win.fontScale<300;
  const diameter=Math.min(width*.68,296,Math.max(56,Math.min(free*(short?.32:.35),free-(short?443:462))-(win.fontScale-1)*86));
  const inset=controlEdge;
  const labels=groups.selection?{selection:'词库筛选',...sources}:sources;
  const label=labels[pool];
  const available=groups[pool].length;
  // Never silently fill an empty daily selection with unstudied words.
  // Stage another range, show its exact draw, and wait for a second tap.
  const alternate=!available&&pool==='today'&&['days3','days7','days30','all'].find(id=>groups[id].length);
  const origin=(deck||'全部词库')+' · '+(pool==='selection'&&filterName?filterName:label)+' '+available+' 词';
  const reason=available?({
    inflect:'暂无有变形的例句，可切回语境选词。',particle:'没有能填小词的搭配，试试搭配补全。',
    pairs:'没有可练的搭配，请换一种练习。',recall:'需要带中文释义的英文词，可切回听音拼写。',
  }[mode]||'没有合适的双语例句，试试听写。'):
    pool==='today'?'今天还没在本词库学习，可以换个范围。':'这个范围暂时没有词，点上方词源切换。';
  const warn=warning||error;
  return <View style={s.fill} onLayout={({nativeEvent:{layout}})=>{
    const {width:w,height:h}=layout;
    wheel.setPage(w);
    if(width!==w||height!==h)measure({width:w,height:h});
  }}>
    <StudioLight position={wheel.position} jump={wheel.jump}/>
    <View style={s.fill} accessibilityElementsHidden={menu} importantForAccessibility={menu?'no-hide-descendants':'auto'}>
      <View style={[s.line,s.header,{paddingTop:short?8:14,paddingHorizontal:inset}]}>
        <IconButton name="chevron.left" label="返回" size={18} onPress={back} glass/>
        <Pressable onPress={tapTitle} style={[s.center,{minHeight:44,paddingHorizontal:12}]}>
          <Label accessibilityRole="header" style={{fontWeight:'600',fontSize:18}}>练习室</Label>
        </Pressable>
        <View style={{width:44}}/>
      </View>
      <WheelSurface wheel={wheel} bottom={Math.max(8,t.bottom+6)} hero={
        <View collapsable={false} style={[s.center,{flexGrow:1,paddingBottom:short?8:16},Platform.OS==='web'&&{touchAction:'none'}]}>
          {free>376&&<Carousel {...{wheel,index,diameter,compact}}/>}
          <FormatSwitch {...{mode,wheel,ink,choose,compact}} hint={free>565&&width/win.fontScale>328}/>
        </View>
      }>
        <View style={{paddingHorizontal:inset}}>
          <Selector {...{index,wheel,compact,ink}}/>
          <View style={[s.line,{justifyContent:'space-between',flexWrap:'wrap',marginTop:short?7:18,marginBottom:short?5:10}]}>
            <Pressable onPress={wheel.tap(()=>{feedback('select');toggle(true);})} accessibilityRole="button" accessibilityLabel="选择词源"
              accessibilityValue={{text:label+'，'+available+' 词'}} style={({pressed})=>[s.line,{minHeight:46,paddingLeft:6,gap:6},pressed&&s.down]}>
              {!compact&&!wideType&&<Glyph name="books.vertical" color={ink} size={17}/>}
              <Label style={{fontSize:compact?14:15,fontWeight:'500'}}>{label}</Label><Glyph name="chevron.down" color={ink} size={12}/>
            </Pressable>
            <View style={[s.line,{flexWrap:'wrap',justifyContent:'center'}]}>
              {sizes.map(n=><Pressable key={n} accessibilityRole="button" accessibilityState={{selected:n===size}}
                accessibilityLabel={n+' 词'} accessibilityHint={'每轮最多 '+n+' 词'} onPress={wheel.tap(()=>setSize(n))}
                style={({pressed})=>[s.center,{minWidth:compact?48:55,minHeight:46,paddingHorizontal:4},pressed&&s.down]}>
                <Label style={{color:n===size?ink:t.muted,fontWeight:n===size?'700':'400',fontSize:compact?14:15}}>{n} 词</Label>
                {n===size&&<View style={{position:'absolute',bottom:5,width:14,height:3,backgroundColor:ink}}/>}
              </Pressable>)}
            </View>
          </View>
          {!!warn&&<Label accessibilityRole="alert" style={[s.note,{color:t.ink,textAlign:'center',marginBottom:10}]}>{warn}</Label>}
          {!!retry&&<Pressable accessibilityRole="button" style={[s.center,{minHeight:44}]} onPress={wheel.tap(retry)}>
            <Label style={{color:ink,fontWeight:'600'}}>重试保存</Label>
          </Pressable>}
          <View accessible accessibilityLiveRegion="polite" style={{alignItems:'center',gap:3,marginBottom:short?8:13}}>
            <Label numberOfLines={2} style={[s.note,{textAlign:'center',color:t.muted}]}>{origin}</Label>
            <Label style={{color:count?ink:t.ink,fontSize:compact?13:15,lineHeight:20,textAlign:'center',fontWeight:'500'}}>{count?hint:reason}</Label>
          </View>
          <StartButton color={action} onPress={wheel.tap(alternate?()=>setPool(alternate):start)}
            alternative={alternate?'查看'+labels[alternate]+' · '+groups[alternate].length+' 词':''}
            disabled={!count&&!alternate} small={short} count={count}/>
          <Label style={[s.note,{textAlign:'center',color:t.muted,marginTop:short?5:9}]} accessibilityLabel="练习不改变复习计划">练习不改变复习计划</Label>
          <Shortcuts tap={wheel.tap} open={choose} compact={compact} missed={groups.selection?0:groups.practiceMissed.length} {...{pool,setPool}}/>
        </View>
      </WheelSurface>
    </View>
    {menu&&<SourceMenu {...{deck,groups,pool,ink,size,labels}} close={()=>toggle(false)} select={id=>{toggle(false);setPool(id);}}/>}
  </View>;
}
const s=StyleSheet.create({
  swipe:Platform.OS==='web'?{touchAction:'pan-y'}:{},
  fill:{flex:1},line:{flexDirection:'row',alignItems:'center'},center:{alignItems:'center',justifyContent:'center'},
  header:{justifyContent:'space-between',paddingBottom:4},
  body:{alignSelf:'center',width:'100%',maxWidth:530,flexShrink:0},
  edge:{width:46,height:64,position:'absolute'},
  strip:{padding:4},
  cursor:{position:'absolute',left:0,top:0,bottom:0},
  note:{fontSize:13,lineHeight:20},
  down:{opacity:.52},
  overlay:{alignItems:'center',justifyContent:'flex-end',paddingHorizontal:15,paddingVertical:'8%'},
  popup:{width:'100%',maxWidth:410,maxHeight:'96%'},
  source:{minHeight:49,borderRadius:13,paddingHorizontal:9,gap:8},
});
