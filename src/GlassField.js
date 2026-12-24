import React,{memo,useContext,useEffect,useRef,useState} from 'react';
import {Animated,Easing,Platform,StyleSheet,useWindowDimensions,View} from 'react-native';
import {Image} from 'expo-image';
import {picture,isFestival} from './wallpapers';
import {FestivalParticles} from './FestivalParticles';
import {sceneFrame} from './festivalFrame';
import {Moving} from './season';

// Core Animation blends this one on the GPU. expo-linear-gradient paints in
// software, and again whenever a sheet makes the window lay itself out.
/** @param {{colors:string[],locations?:number[],angle?:number,style?:import('react-native').StyleProp<import('react-native').ViewStyle>}} props */
export function Wash({colors,locations=undefined,angle=180,style=StyleSheet.absoluteFill}) {
  const stops=colors.map((color,i)=>color+(locations?' '+locations[i]*100+'%':''));
  return <View pointerEvents="none" style={[style,{backgroundImage:'linear-gradient('+[angle+'deg',...stops].join(', ')+')'}]}/>;
}
const alpha=value=>Math.round(value*255).toString(16).padStart(2,'0');

// Where the text of the home page begins when nobody has measured it yet.
export const usualHorizon=height=>height*.53;
// How much of the page's own colour lies over the picture below that line, and
// behind the name of the word list at the top. The picture stays visible.
const veil=[[0,0],[.2,.07],[.42,.27],[.66,.56],[.86,.74],[1,.8]];
const top=[[0,.6],[.5,.5],[.78,.2],[1,0]];
// A festival print has been drawn for text below its horizon: it is calm there,
// and less of the page's colour is enough.
const drawn=.7;

// The picture rises and sinks with what is written below it: more of it can be
// seen once the words of the day are done. Only a layer moves, nothing is drawn.
function HomeLight({paper,horizon,top:above,strength=1}) {
  const {height}=useWindowDimensions();
  const rise=Math.min(200,height*.21), whole=rise+height*1.2, tint=a=>paper+alpha(a*strength);
  return <>
    <Wash colors={top.map(([,a])=>tint(a))} locations={top.map(([at])=>at)}
      style={{position:'absolute',top:0,left:0,right:0,height:above+112}}/>
    <Animated.View style={{position:'absolute',left:0,right:0,top:-rise,height:whole,
      transform:[{translateY:horizon??usualHorizon(height)}]}}>
      <Wash colors={[...veil.map(([,a])=>tint(a)),tint(.8)]}
        locations={[...veil.map(([at])=>at*rise/whole),1]}/>
    </Animated.View>
  </>;
}

// One picture for the whole screen. It has the size of the screen wherever it
// is shown, so it keeps still while a panel is dragged. A small card that lies
// above everything shows a part of it.
function Art({id,dark,kind,paper,still,horizon,onReady}) {
  const window=useWindowDimensions(),{width,height}=window;
  const moving=useContext(Moving);
  const home=kind==='home',card=kind==='raised';
  // The prints have large pixels. On a phone they fill the screen exactly, and
  // what moves in them keeps to the same grid.
  const exact=home&&isFestival(id)&&sceneFrame(window,0).x<.1;
  const live=exact&&!still;
  const {source,shade}=picture(id,dark,!home,live);
  return <>
    <Image source={source} cachePolicy="memory-disk" contentFit={exact?'fill':'cover'} accessible={false}
      contentPosition={card?{top:'17%',left:0}:'top'} onLoad={onReady} onError={onReady}
      style={card?StyleSheet.absoluteFill:{position:'absolute',top:0,left:0,width:'100%',height:exact?height:Math.max(width,height)}}/>
    {live&&<FestivalParticles {...{id,dark,horizon}} top={0} active={moving}/>}
    {shade>0&&<View style={[StyleSheet.absoluteFill,{backgroundColor:paper,opacity:shade}]}/>}
  </>;
}

// Text to read for longer, a panel and a card are calmer than a page, and each
// of them is a step lighter than what it lies on.
const calm={reading:.3,panel:.4,raised:.62};

// Keep the last decoded image until the next one is ready. A rapid change
// unmounts the superseded layer and cancels its completion callback. A layer has
// all that belongs to its look, so no colour jumps while it comes in.
function Layer({look,kind,still,horizon,top:above,entering,commit}) {
  const {id,dark,paper}=look;
  const opacity=useRef(new Animated.Value(entering?0:1)).current;
  const [ready,setReady]=useState(false);
  const arrived=useRef(look);
  arrived.current=look;
  useEffect(()=>{
    if (!entering) {opacity.setValue(1);return;}
    if (!ready) return;
    const fade=Animated.timing(opacity,{toValue:1,duration:320,easing:Easing.inOut(Easing.quad),
      useNativeDriver:Platform.OS!=='web'});
    fade.start(({finished})=>{if (finished) commit(arrived.current);});
    return ()=>fade.stop();
  },[opacity,commit,entering,id,dark,ready]);
  return <Animated.View style={[StyleSheet.absoluteFill,{opacity,backgroundColor:paper}]}>
    <Art {...{id,dark,kind,paper,still,horizon}} onReady={()=>setReady(true)}/>
    {calm[kind]>0&&<View style={[StyleSheet.absoluteFill,{backgroundColor:paper,opacity:calm[kind]}]}/>}
    {kind==='home'&&<HomeLight {...{paper,horizon}} top={above} strength={isFestival(id)?drawn:1}/>}
  </Animated.View>;
}

/** @typedef {'home'|'page'|'reading'|'panel'|'raised'} Kind */
/** @param {{dark:boolean,solid:boolean,kind:Kind,look:string,paper:string,reducedMotion:boolean,still?:boolean,top?:number,
 *   horizon?:import('react-native').Animated.Value}} props `look` is a wallpaper or a festival, `paper` the colour of the page, panel or card. */
function Field({dark,solid,kind,look:id,paper,reducedMotion,still=false,top:above=0,horizon=undefined}) {
  const look={id,dark,paper};
  const [visible,commit]=useState(look);
  const same=visible.id===id&&visible.dark===dark;
  const changing=!same&&!reducedMotion&&!solid;
  useEffect(()=>{
    if (solid||reducedMotion) commit({id,dark,paper});
  },[id,dark,paper,reducedMotion,solid]);
  const props={kind,still,horizon,top:above,commit}, key=({id,dark})=>id+(dark?'-night':'');
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    style={[StyleSheet.absoluteFill,{backgroundColor:changing?visible.paper:paper,overflow:'hidden'}]}>
    {changing&&<Layer key={key(visible)} look={visible} entering={false} {...props}/>}
    {!solid&&<Layer key={key(look)} look={look} entering={changing} {...props}/>}
  </View>;
}
export const GlassField=memo(Field);
