import React, {createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  AccessibilityInfo, Animated, Appearance, Easing, PanResponder, Platform, Pressable, StyleSheet, Text,
  useColorScheme, View,
} from 'react-native';
import {useFonts} from 'expo-font';
import {labelFace,pixelName,typefaces} from './typography';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {GlassField,Wash} from './GlassField';
import {alpha,blend,glassRecipe,panelPalette} from './glassPalette';
import {getWallpaper} from './wallpapers';
import {createAxisLock} from './gestureAxis';
import {VerdantiaBackdrop} from './VerdantiaArt';
import {SceneLight} from './SceneLight';
import {GlassView, isLiquidGlassAvailable} from 'expo-glass-effect';
import {BlurView} from 'expo-blur';
import {PixelGlyph,PixelShine} from './PixelGlyph';
import {PixelKey} from './PixelKey';
import {MotionVisibilityContext} from './MotionVisibility';
import {themeMotion,movingAllowed} from './themeMotion';
import {pixelMark} from './pixelMarks';
import {SvgXml} from 'react-native-svg';
import {feedback,setFeedbackMode} from './feedback';
import {newDrag,trackDrag,settleDrag} from './pickerDrag';
import {readAppearance,palette} from './appearance';
import {useFestival,FestivalBackground} from './seasonal';
import {readPreference, writePreference} from './preferences';
import {apple} from './Apple';
import paths from '../assets/icons.json';

const Theme = createContext(null);
const ios = Platform.OS === 'ios';
const web = Platform.OS === 'web';
const localFonts={[pixelName]:require('../assets/fonts/CixuPixel12-Quill.ttf')};
const hasGlass = ios && isLiquidGlassAvailable();
export const useTheme = () => useContext(Theme);

function loadAppearance() {
  try { return readAppearance(JSON.parse(readPreference('appearance')||'{}')); }
  catch { return readAppearance(null); }
}

export function ThemeProvider({children}) {
  const [appearance,setAppearance]=useState(loadAppearance);
  const [lessMotion,setLessMotion]=useState(false);
  const [reduceGlass,setReduceGlass]=useState(false);
  const [reader,setReader]=useState(false);
  const [fontsReady]=useFonts(localFonts);
  const faces=useMemo(()=>typefaces(Platform.OS,fontsReady,reader),[fontsReady,reader]);
  const scheme=useColorScheme();
  const insets=useSafeAreaInsets();
  const dark=appearance.scheme==='auto'?scheme==='dark':appearance.scheme==='dark';
  useLayoutEffect(()=>setFeedbackMode(appearance.haptics),[appearance.haptics]);
  // Panels, menus and the keyboard belong to UIKit. Tell it too, or a panel
  // hardly dims a page that is dark while the system is light.
  useLayoutEffect(()=>{
    if (!web) Appearance.setColorScheme(appearance.scheme==='auto'?'unspecified':appearance.scheme);
  },[appearance.scheme]);
  const setOption=(key,value)=>{
    if (key==='haptics') setFeedbackMode(value,true);
    setAppearance(prev=>!Object.hasOwn(prev,key)||prev[key]===value?prev:readAppearance({...prev,[key]:value}));
  };
  useEffect(()=>{
    try {
      const current=readPreference('appearance');
      const saved=JSON.stringify(appearance);
      if (current!==saved) writePreference('appearance',saved);
    } catch { /* Preference storage may be temporarily unavailable. */ }
  },[appearance]);
  useEffect(()=>{
    if (web) {
      const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
      const transparency=globalThis.matchMedia?.('(prefers-reduced-transparency: reduce)');
      const sync=()=>{setLessMotion(!!motion?.matches);setReduceGlass(!!transparency?.matches);};
      sync();
      motion?.addEventListener?.('change',sync);
      transparency?.addEventListener?.('change',sync);
      return ()=>{
        motion?.removeEventListener?.('change',sync);
        transparency?.removeEventListener?.('change',sync);
      };
    }
    const subs=[];
    const preferences=/** @type {const} */ ([
      ['isReduceMotionEnabled','reduceMotionChanged',setLessMotion],
      ['isReduceTransparencyEnabled','reduceTransparencyChanged',setReduceGlass],
      ['isScreenReaderEnabled','screenReaderChanged',setReader],
    ]);
    for(const [query,event,update] of preferences) {
      if (!AccessibilityInfo[query]) continue;
      AccessibilityInfo[query]().then(update).catch(()=>{});
      subs.push(AccessibilityInfo.addEventListener(event,update));
    }
    return ()=>subs.forEach(sub=>sub.remove());
  },[]);
  const season=useFestival(dark);
  const colors={...palette(dark),...season,dark};
  const surfaces=panelPalette(colors,getWallpaper(appearance.wallpaper)[dark?'dark':'light']);
  const value={...appearance, setOption,dark,top:insets.top,bottom:insets.bottom,lessMotion,reduceGlass,reader,
    ...colors,...surfaces,...faces};
  return <Theme.Provider value={value}>{children}</Theme.Provider>;
}

export {feedback};

// Everything in a panel stands on the panel, not on the page behind it.
export function OnPanel({children}) {
  const t=useTheme();
  const value=useMemo(()=>({...t,paper:t.panel,card:t.panelCard}),[t]);
  return <Theme.Provider value={value}>{children}</Theme.Provider>;
}

// Keep system controls and definition emphasis in the local exercise colour.
export function WithAccent({accent,children}) {
  const t=useTheme();
  const value=useMemo(()=>({...t,accent}),[t,accent]);
  return <Theme.Provider value={value}>{children}</Theme.Provider>;
}

// A definition or toast can sit above running text. Use the densest
// neutral material here so the letters never share a contrast layer.
export function Raised({children,style=undefined}) {
  return <Glass tone="popup" radius={22} style={style}>{children}</Glass>;
}

// Text that scrolls fades at the edge of its area. Cut off, it would look like
// it slides below something that nobody can see.
export function Fade({edge,color,height}) {
  return <Wash angle={edge==='top'?180:0} colors={[color,color+'00']}
    style={{position:'absolute',left:0,right:0,height,[edge]:0}}/>;
}

// What is being pressed looks the same everywhere: text and rows, or a picture.
export const pressedText={opacity:.5};
const pressedTile={opacity:.7};

// A picture to choose in a list of SwiftUI. Such a list does not take a touch
// away from React Native when it starts to scroll, so a finger that has moved
// has chosen nothing.
export function Tile({onPress,style=undefined,...props}) {
  const start=useRef(null);
  return <Pressable {...props} style={({pressed})=>[style,pressed&&pressedTile]}
    onPressIn={event=>{start.current=event.nativeEvent;}} onPress={({nativeEvent:end})=>{
      const from=start.current;
      start.current=null;
      if (!from||!(Math.hypot(end.pageX-from.pageX,end.pageY-from.pageY)>9)) onPress();
    }}/>;
}

// Most waits are over before anyone could read about them. A sign that appears
// at once would only flicker.
export function Late({children}) {
  const [due,setDue]=useState(false);
  useEffect(()=>{
    const timer=setTimeout(()=>setDue(true),600);
    return ()=>clearTimeout(timer);
  },[]);
  return due?children:null;
}

// A mark that shows what was chosen. With Reduce Motion it only fades.
export function Appear({shown,style=undefined,children=null}) {
  const {lessMotion}=useTheme();
  const stage=useRef(new Animated.Value(shown?1:0)).current;
  useEffect(()=>{
    const motion=Animated.timing(stage,{toValue:shown?1:0,duration:160,easing:Easing.out(Easing.cubic),useNativeDriver:!web});
    motion.start();
    return ()=>motion.stop();
  },[stage,shown]);
  return <Animated.View pointerEvents="none" style={[style,{opacity:stage,
    transform:[{scale:lessMotion?1:stage.interpolate({inputRange:[0,1],outputRange:[.94,1]})}]}]}>{children}</Animated.View>;
}

const icons={'sunrise':'sunrise','sun.max':'sun','chart.bar':'chart','chart.xyaxis.line':'activity','book':'book',
  'slider.horizontal.3':'tune','gearshape':'tune','magnifyingglass':'search','speaker.wave.2':'volume',
  'arrow.down.doc':'download','arrow.up.doc':'upload','square.and.arrow.up':'upload','square.and.arrow.down':'download',
  'arrow.uturn.backward':'refresh','arrow.counterclockwise':'refresh','arrow.clockwise':'refresh','xmark':'close','xmark.circle':'close','arrow.down.circle':'download',
  'checkmark':'check','checkmark.circle':'check','plus':'plus','chevron.right':'right','chevron.left':'right',
  'chevron.down':'right','chevron.up':'right','arrow.right':'arrow','ellipsis':'grid','pencil':'edit',
  'info.circle':'info','calendar':'calendar','books.vertical':'book','doc.text':'cards',
  'leaf':'leaf','clock':'clock','waveform':'volume','rectangle.stack':'cards','square.grid.2x2':'grid','tray':'archiveBox','scope':'target',
  'bookmark':'badge','arrow.up.right':'arrow','arrow.triangle.2.circlepath':'refresh','square.and.pencil':'edit',
  'clock.arrow.circlepath':'clock','arrow.up.left':'arrow','book.closed':'book',
  'plus.circle':'plus','hand.tap':'target','line.3.horizontal.decrease':'tune','paintpalette':'leaf'};
/** @param {{name:any,size?:number,color?:string,weight?:import('expo-symbols').SymbolWeight,style?:any}} props */
export function Glyph({name,size=22,color,weight='regular',style=undefined}) {
  const t=useTheme(), {ink}=t;
  if (pixelMark(name))return <PixelGlyph name={name} size={size} color={color||ink} style={style}/>;
  if (apple) return <apple.Mark {...{t,name,size,weight,style}} color={color||ink}/>;
  const base=name.replace(/\.fill$/,'');
  const rotate={'chevron.left':'180deg','chevron.down':'90deg','chevron.up':'-90deg','arrow.up.right':'-45deg','arrow.up.left':'-135deg'}[base];
  const drawing=base==='paintpalette'
    ?'<path d="M12 2.5a9.5 9.5 0 1 0 0 19c3 0 .1-4.4 2.6-5.7 1.9-.9 6.9.6 6.9-5.3 0-4.4-4.3-8-9.5-8Z"/><path d="M7 10h.1M11 6.8h.1M16.3 8.6h.1M6.9 15h.1" stroke-width="2.8"/>'
    :base==='play'?'<path d="M6 3v18l15-9Z" fill="'+(color||ink)+'"/>'
    :base==='questionmark.circle'
    ?'<circle cx="12" cy="12" r="9.3"/><path d="M9 9a3.1 3.1 0 1 1 4.7 2.6Q12 12.6 12 14m0 2.7v.03"/>'
    :base==='trash'?'<path d="M3 6h18m-13 0 1-3h6l1 3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>'
    :paths[icons[base]]||paths[base]||paths.info;
  const xml='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="'+(color||ink)+'" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">'+drawing+'</svg>';
  return <View style={[{width:size,height:size},rotate && {transform:[{rotate}]},style]}>
    <SvgXml xml={xml} width={size} height={size}/></View>;
}

// Keep refraction behind the content. No material can intercept a touch
// or reduce the opacity of text. iOS supplies its own highlights.
function frost(t,recipe,action) {
  const rim=t.dark?'#fff8fa4a':'#ffffffdc';
  const shadow=alpha(t.dark?'#08050d':t.ink,action?.13:.085);
  return {
    backdropFilter:'blur('+recipe.radius+'px) saturate(135%)',
    backgroundColor:recipe.back,
    backgroundImage:action?'linear-gradient(160deg,#ffffff27,#ffffff00 46%,#00000010 90%,#ffffff1d)':
      'linear-gradient(156deg,'+(t.dark?'#ffffff12':'#ffffff65')+',#ffffff00 42%,#00000004 80%,#ffffff12)',
    boxShadow:'inset 0 1px 1px '+rim+', inset 0 -1px 1px #ffffff25, 0 4px 14px '+shadow,
  };
}
export function Glass({children=null,style=undefined,radius=25,tint=undefined,tone=tint?'action':'control'}) {
  const t=useTheme();
  const shape=/** @type {const} */ ({borderRadius:radius,borderCurve:'continuous'});
  const recipe=glassRecipe(t,tone,tint);
  const action=tone==='action';
  const surface=[StyleSheet.absoluteFill,shape];
  return <View style={[shape,style]}>
    {t.reduceGlass ? <View pointerEvents="none" style={[surface,{backgroundColor:recipe.color}]} /> :
      web ? <View pointerEvents="none" style={[surface,frost(t,recipe,action)]}/> :
      hasGlass ? <GlassView pointerEvents="none" colorScheme={t.dark?'dark':'light'} glassEffectStyle="regular"
        tintColor={recipe.native} style={surface}/> :
      <BlurView pointerEvents="none" tint={t.dark?'systemThinMaterialDark':'systemThinMaterialLight'} intensity={recipe.blur}
        style={[surface,{overflow:'hidden',backgroundColor:recipe.back}]}/>}
    {!t.reduceGlass&&radius>=18&&['action','field','lens','control'].includes(tone)&&<PixelShine field={tone==='field'} compact={tone==='lens'||tone==='control'}/>}
    {children}
  </View>;
}
export function IconButton({name,label,onPress,disabled=false,size=20,glass=false,color=undefined,style=undefined}) {
  const t=useTheme();
  if (apple) return <apple.IconButton {...{t,name,label,onPress,disabled,size,glass,color,style}}/>;
  const glyph=<Glyph name={name} size={size} color={color||t.ink}/>;
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
    style={({pressed})=>[styles.hit,style,{opacity:disabled?.38:1},pressed&&pressedText]}>
    {glass?<Glass tone="lens" style={styles.hit} radius={23}>{glyph}</Glass>:glyph}
  </Pressable>;
}
export function Action({title,onPress,disabled=false,primary=false,style=undefined,icon=undefined,accessibilityLabel=title,ownFeedback=false}) {
  const t=useTheme();
  if (apple) return <apple.Action {...{t,title,onPress,disabled,primary,style,icon,accessibilityLabel,ownFeedback}}/>;
  const color=primary&&!disabled?t.buttonInk:t.ink;
  return <PixelKey t={t} label={accessibilityLabel||title} disabled={disabled} ownFeedback={ownFeedback}
    onPress={onPress} tone={primary&&!disabled?'action':'control'} style={[disabled&&{opacity:.58},style]}
    faceStyle={[styles.button,{minHeight:StyleSheet.flatten(style)?.minHeight||54}]}>
    {icon && <Glyph name={icon} size={19} color={color}/>}
    <Label adjustsFontSizeToFit numberOfLines={1} style={{fontWeight:'600',fontSize:17,color}}>{title}</Label>
  </PixelKey>;
}
export function fittedHeading(word,width,maximum,family) {
  const mono=/mono|menlo/i.test(family);
  const units=Array.from(word).reduce((sum,letter)=>
    sum+(/[^\x00-\x7f]/.test(letter)?1:mono?.61:/[mwA-Z]/.test(letter)?.84:/[iljtfr]/.test(letter)?.38:.56),0);
  return Math.min(maximum,Math.max(24,width/Math.max(1,units)));
}

export function Label({children,style=undefined,...rest}) {
  const t=useTheme();
  const face=labelFace(t,children,StyleSheet.flatten(style)?.fontFamily);
  return <Text {...rest} style={[{fontFamily:t.body,color:t.ink,fontSize:16},style,face]}>{children}</Text>;
}
export function SectionTitle({children,style=undefined}) {
  return <Label accessibilityRole="header" style={[{fontSize:20,fontWeight:'600',letterSpacing:-.35,marginBottom:13},style]}>{children}</Label>;
}
export function Row({label,detail=undefined,onPress=undefined,icon=undefined,children=null,style=undefined,disabled=false}) {
  const t=useTheme();
  if (apple&&!children) return <apple.Row {...{t,label,detail,onPress,icon,style,disabled}}/>;
  const Wrapper=onPress?Pressable:View;
  return <Wrapper onPress={onPress} disabled={disabled} accessibilityRole={onPress?'button':undefined} style={[styles.row,style]}>
    {icon&&<Glyph name={icon} size={19} color={t.muted}/>}
    <Label style={{flex:1,fontSize:16}}>{label}</Label>
    {detail!=null&&<Label numberOfLines={1} style={{color:t.muted,fontSize:14,maxWidth:'57%'}}>{detail}</Label>}
    {children}
    {!!onPress&&<Glyph name="chevron.right" size={14} color={t.muted}/>}
  </Wrapper>;
}

// The background of a page. Only the first page shows the whole picture.
export function Scene({home=false,readingList=false,route=0}) {
  const t=useTheme();
  if(t.scene?.walk)return <VerdantiaBackdrop {...{t,route,home}}/>;
  if(t.scene)return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:t.paper}]}>
    {!t.reduceGlass&&<SceneLight id={t.scene.id} dark={t.dark} bottom={t.bottom} home={home} glow={t.glow}/>}
  </View>;
  const backdrop=t.festival?<FestivalBackground {...{t,home}}/>:
    <GlassField dark={t.dark} solid={t.reduceGlass} home={home} wallpaper={t.wallpaper} reducedMotion={t.lessMotion}/>;
  const reflected=readingList||route===3;
  if (!reflected||t.reduceGlass) return backdrop;
  // A single fixed reflection reaches below the last row and behind the tab
  // bar. Tying its stops to cells would restart the gradient as they recycle.
  const hue=t.festival?t.accent:getWallpaper(t.wallpaper)[t.dark?'dark':'light'];
  const alpha=t.festival?(t.dark?['00','03','0e','18','1b']:['00','02','0a','11','13']):
    ['00','05','18','2b','32'];
  return <>{backdrop}<Wash colors={alpha.map(a=>hue+a)} locations={[.29,.45,.67,.87,1]}/></>;
}

export function Progress({value,label}) {
  const t=useTheme(),visible=useContext(MotionVisibilityContext),recipe=themeMotion(t);
  const level=Math.max(0,Math.min(1,Number.isFinite(value)?value:0));
  const amount=useRef(new Animated.Value(1)).current,previous=useRef(level);
  const active=movingAllowed(t,visible);
  useEffect(()=>{
    const changed=level>previous.current;previous.current=level;
    amount.stopAnimation?.();amount.setValue(1);
    // Only a real rise in the committed daily count gets this restrained
    // light acknowledgement. It cannot replay when a covered page returns.
    if(!active||!changed)return;
    amount.setValue(.82);
    const pulse=Animated.timing(amount,{toValue:1,duration:recipe.progress,
      easing:Easing.out(Easing.cubic),useNativeDriver:!web,isInteraction:false});
    pulse.start();
    return ()=>pulse.stop();
  },[amount,level,active,recipe]);
  if (apple) return <Animated.View style={{flex:1,height:18,opacity:amount}}><apple.Progress {...{t,value:level,label}}/></Animated.View>;
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min:0,max:100,now:Math.round(level*100)}}
    style={{flex:1,height:3,backgroundColor:t.subtle,borderRadius:3}}>
    <Animated.View style={{height:3,backgroundColor:t.accent,borderRadius:3,width:(level*100)+'%',opacity:amount}}/>
  </View>;
}

export function SlidePicker(props) {
  const t=useTheme();
  if (apple) return <apple.SlidePicker t={t} {...props}/>;
  return <VisualPicker {...props}/>;
}
function VisualPicker({items,value,onChange,style,accessibilityLabel}) {
  const t=useTheme();
  const width=useRef(1);
  const [size,setSize]=useState(0);
  const [hover,setHover]=useState(null);
  const x=useRef(new Animated.Value(0)).current;
  const lastWidth=useRef(0);
  const latest=useRef(null);
  const start=useRef({i:0,offset:0});
  const selected=Math.max(0,items.findIndex(i=>i.id===value));
  const current=hover??selected;
  latest.current={items,onChange,selected,reduced:t.lessMotion};
  const responder=React.useMemo(()=>{
    const intent=createAxisLock();
    let drag=null,initial=0;
    function cancel(){
      drag=null;
      setHover(null);
    }
    function move(dx){
      if (!drag) return;
      const sample=trackDrag(drag,dx);
      if (sample.tick) {feedback('detent');setHover(drag.index);}
      x.setValue(latest.current.reduced?drag.index*drag.step:sample.x);
    }
    return PanResponder.create({
      onStartShouldSetPanResponderCapture:()=>{intent.reset();return false;},
      onMoveShouldSetPanResponderCapture:(_,g)=>{
        if(g.numberActiveTouches!==1||intent.update(g.dx,g.dy)!=='x'||Math.abs(g.dx)<6)return false;
        initial=g.dx;
        return true;
      },
      onPanResponderGrant:()=>{
        const {i,offset}=start.current;
        const {items}=latest.current;
        drag=newDrag(width.current,items.length,i,offset);
        setHover(i);
        move(initial);
      },
      onPanResponderStart:(_,g)=>{if (g.numberActiveTouches>1) cancel();},
      onPanResponderMove:(_,g)=>{
        if(g.numberActiveTouches!==1){cancel();return;}
        move(initial+g.dx);
      },
      onPanResponderRelease:(_,g)=>{
        if(!drag)return;
        const {items,onChange,selected}=latest.current;
        const ticked=drag.ticked;
        const i=settleDrag(drag,initial+g.dx,selected);
        cancel();
        if (items[i]&&i!==selected) {
          if (!ticked) feedback('select');
          onChange(items[i].id);
        }
      },
      onPanResponderTerminationRequest:()=>!drag,
      onPanResponderReject:cancel,
      onPanResponderTerminate:cancel,
    });
  },[x]);
  useLayoutEffect(()=>{
    if(!size||hover!=null)return;
    const target=selected*size/items.length;
    const resized=lastWidth.current!==size;
    lastWidth.current=size;
    if (t.lessMotion||resized) {x.setValue(target);return;}
    const release=Animated.spring(x,{toValue:target,mass:.72,stiffness:535,damping:34,
      useNativeDriver:!web,overshootClamping:true});
    release.start();
    return ()=>release.stop();
  },[selected,size,items.length,t.lessMotion,hover,x]);
  return <View collapsable={false} style={[styles.picker,{backgroundColor:t.soft},style]} accessibilityLabel={accessibilityLabel}
    onLayout={e=>{const w=e.nativeEvent.layout.width;width.current=Math.max(1,w);setSize(w);}} {...responder.panHandlers}>
    {size>0&&<Animated.View pointerEvents="none" style={{position:'absolute',left:3,top:3,bottom:3,
      width:size/items.length-6,transform:[{translateX:x}]}}><View style={{flex:1,borderRadius:17,borderCurve:'continuous',backgroundColor:t.dark?blend(t.raised,t.accent,.13):t.raised}}/></Animated.View>}
    {items.map((item,i)=><Pressable key={item.id} accessibilityRole="radio" accessibilityState={{checked:value===item.id}}
      accessibilityLabel={item.title} style={[styles.choice,{width:`${100/items.length}%`}]}
      onTouchStart={({nativeEvent:{locationX}})=>{
        // Embedded SwiftUI rows can have a different window origin. Keep
        // the entire gesture in the touched segment's coordinate space.
        const step=width.current/items.length;
        start.current={i,offset:i*step+(Number.isFinite(locationX)?Math.min(step,Math.max(0,locationX)):step/2)};
      }}
      onPress={()=>{if(value!==item.id){feedback('select');onChange(item.id);}}}>
      <View pointerEvents="none" style={{alignItems:'center',width:'100%'}}>
        <Label numberOfLines={1} adjustsFontSizeToFit style={{fontSize:14,color:i===current?t.ink:t.muted,fontWeight:i===current?'600':'400'}}>{item.title}</Label>
      </View>
    </Pressable>)}
  </View>;
}
const styles=StyleSheet.create({
  button:{minHeight:54,paddingHorizontal:18,paddingTop:11,paddingBottom:13,
    flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},
  hit:{height:44,width:44,justifyContent:'center',alignItems:'center'},
  row:{flexDirection:'row',minHeight:53,alignItems:'center',gap:11},
  picker:{flexDirection:'row',borderRadius:20,borderCurve:'continuous',minHeight:45,alignItems:'stretch'},
  choice:{minWidth:0,flexGrow:0,flexShrink:0,alignItems:'center',justifyContent:'center',minHeight:45,paddingVertical:5},
});
