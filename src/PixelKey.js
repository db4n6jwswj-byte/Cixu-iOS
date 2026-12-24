import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Platform,Pressable} from 'react-native';
import {PixelSurface} from './PixelSurface';
import {keyDown,pressKey} from './feedback';

const native=Platform.OS!=='web';
const down={toValue:1,duration:58,easing:Easing.out(Easing.quad),useNativeDriver:native,isInteraction:false};
const up={toValue:0,mass:.56,stiffness:530,damping:21,restDisplacementThreshold:.003,
  restSpeedThreshold:.08,useNativeDriver:native,isInteraction:false};

// Pressability can deliver a delayed onPressOut on iOS. Settle on the actual
// commit too, and let an exceptionally short tap finish its first few frames.
function useTravel(reduced,disabled){
  const [amount]=useState(()=>new Animated.Value(0));
  const phase=useRef('idle');
  useEffect(()=>{
    phase.current='idle';
    amount.setValue(0);
    return ()=>amount.stopAnimation();
  },[amount,reduced]);
  // A save can disable the action just after release. Do not snap its
  // moving cap back to the top when the busy state arrives.
  useEffect(()=>{if(disabled)release();},[disabled]);
  function lift(){
    phase.current='idle';
    if(reduced)amount.setValue(0);
    else Animated.spring(amount,up).start();
  }
  function push(){
    if(disabled)return;
    if(reduced){
      phase.current='held';
      amount.setValue(1);
      return;
    }
    phase.current='down';
    Animated.timing(amount,down).start(({finished})=>{
      if(!finished)return;
      if(phase.current==='tap')lift();
      else if(phase.current==='down')phase.current='held';
    });
  }
  function release(){
    if(phase.current==='down')phase.current='tap';
    else if(phase.current==='held')lift();
  }
  return {amount,push,release};
}

// Keep the hit target and the underside fixed. Only the cap (including all
// artwork and type) moves. No scale on bitmap glyphs or layout work per frame.
/** @param {{t:any,label:string,hint?:string,disabled?:boolean,onPress:Function,
 * tone?:'action'|'control',tint?:string,compact?:boolean,style?:any,faceStyle?:any,
 * children:any,ownFeedback?:boolean}} props */
export function PixelKey({t,label,hint,disabled=false,onPress,tone='control',tint,
  compact=false,style,faceStyle,children,ownFeedback=false}){
  const reduced=!!t.lessMotion;
  const depth=compact||tone!=='action'?2:3;
  const {amount,push,release}=useTravel(reduced,disabled);
  const stroke=useRef(null);
  function contact(){
    if(disabled)return;
    stroke.current=keyDown();
    push();
  }
  function leave(){
    release();
    // Pressability calls onPressOut for cancellation too. On a held tap it
    // precedes onPress in this same dispatch, on a quick tap it comes later.
    const token=stroke.current;
    if(token)queueMicrotask(()=>{if(stroke.current===token)stroke.current=null;});
  }
  function commit(event){
    const token=stroke.current;
    stroke.current=null;
    release();
    if(!disabled)pressKey(()=>onPress(event),!ownFeedback,token);
  }
  const motion=useMemo(()=>reduced?
    {opacity:amount.interpolate({inputRange:[0,1],outputRange:[1,.78]})}:
    {transform:[{translateY:Animated.multiply(amount,depth)}]},[amount,reduced,depth]);
  const shape={t,tone,tint,compact,depth};
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint}
    accessibilityState={{disabled}} disabled={disabled} style={style}
    onPressIn={contact} onPressOut={leave} onPress={commit}>
    <PixelSurface {...shape} base/>
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[faceStyle,motion]}>
      <PixelSurface {...shape}/>
      {typeof children==='function'?children(reduced?null:amount):children}
    </Animated.View>
  </Pressable>;
}
