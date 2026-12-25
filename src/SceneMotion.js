import React,{useContext,useEffect,useRef,useState} from 'react';
import {Animated,AppState,Easing,Platform} from 'react-native';
import {FestivalMotionContext} from './seasonal';

// No scene runs animation while hidden, in the background, in reader mode,
// or with Reduce Motion enabled. Room callers supply their actual visibility;
// homepage callers use the parent-provided visibility context.
export function useSceneActive(t,active){
  const home=useContext(FestivalMotionContext);
  const [foreground,setForeground]=useState(()=>AppState.currentState==null||AppState.currentState==='active');
  useEffect(()=>{
    const sub=AppState.addEventListener('change',state=>setForeground(state==='active'));
    return ()=>sub.remove();
  },[]);
  return (active===undefined?home:active)&&foreground&&!t.lessMotion&&!t.reader;
}
export function scenePulseProfile(id){
  switch(id){
    case 'radio':return {x:3,y:0,scale:1.012,opacity:.82,duration:190};
    case 'stars':return {x:0,y:-2,scale:1.035,opacity:.78,duration:300};
    case 'press':return {x:0,y:2,scale:.978,opacity:.8,duration:230};
    case 'cape':return {x:3,y:0,scale:1.008,opacity:.88,duration:300};
    case 'folio':return {x:0,y:-1,scale:1.016,opacity:.8,duration:260};
    default:return {x:2,y:0,scale:1.008,opacity:.86,duration:250};
  }
}
// Finite, interruptible native-driver feedback for an actual changed value.
// Do not replay past events on mount, resume or a reduced-motion toggle.
export function SceneResponse({id,event,enabled,children,style=undefined}){
  const value=useRef(new Animated.Value(0)).current;
  const previous=useRef({event,enabled});
  const profile=scenePulseProfile(id);
  useEffect(()=>{
    const old=previous.current;
    previous.current={event,enabled};
    value.stopAnimation();value.setValue(0);
    if(!enabled||!old.enabled||Object.is(old.event,event))return;
    const animation=Animated.sequence([
      Animated.timing(value,{toValue:1,duration:Math.max(60,Math.round(profile.duration*.3)),easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web',isInteraction:false}),
      Animated.timing(value,{toValue:0,duration:profile.duration,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web',isInteraction:false}),
    ]);
    animation.start();
    return ()=>{animation.stop();value.setValue(0);};
  },[enabled,event,id,value]);
  return <Animated.View style={[style,{opacity:value.interpolate({inputRange:[0,1],outputRange:[1,profile.opacity]}),transform:[
    {translateX:value.interpolate({inputRange:[0,1],outputRange:[0,profile.x]})},
    {translateY:value.interpolate({inputRange:[0,1],outputRange:[0,profile.y]})},
    {scale:value.interpolate({inputRange:[0,1],outputRange:[1,profile.scale]})}
  ]}]}>{children}</Animated.View>;
}
// The audio request drives the icon. A superseded promise cannot clear a
// newer request; background/cover/unmount invalidates pending UI ownership.
export function useSceneListening(enabled,key=undefined){
  const [event,setEvent]=useState(0);
  const [pending,setPending]=useState(false);
  const serial=useRef(0);
  useEffect(()=>{
    serial.current++;setPending(false);
    return ()=>{serial.current++;};
  },[enabled,key]);
  async function listen(speak,word,options){
    const owner=++serial.current;
    if(enabled){setEvent(n=>n+1);setPending(true);}
    try{return await speak(word,options);}
    finally{if(owner===serial.current){setPending(false);}}
  }
  return {event,pending:enabled&&pending,listen};
}
