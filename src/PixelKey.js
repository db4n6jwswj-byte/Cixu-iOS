import React,{useContext,useEffect,useMemo,useRef,useState} from 'react';
import {Animated,Easing,Platform,Pressable} from 'react-native';
import {PixelSurface} from './PixelSurface';
import {keyDown,pressKey} from './feedback';
import {MotionVisibilityContext} from './MotionVisibility';
import {themeMotion,movingAllowed} from './themeMotion';

const native=Platform.OS!=='web';
const down=duration=>({toValue:1,duration,easing:Easing.out(Easing.quad),useNativeDriver:native,isInteraction:false});
const up=duration=>({toValue:0,duration,easing:Easing.out(Easing.cubic),useNativeDriver:native,isInteraction:false});

// Pressability can deliver a delayed onPressOut on iOS. Settle on the actual
// commit too, and let an exceptionally short tap finish its first few frames.
function useTravel(reduced,disabled,active,recipe){
  const [amount]=useState(()=>new Animated.Value(0));
  const phase=useRef('idle'),generation=useRef(0);
  useEffect(()=>{
    generation.current++;
    phase.current='idle';
    amount.stopAnimation?.();
    amount.setValue(0);
    return ()=>{generation.current++;amount.stopAnimation?.();};
  },[amount,reduced,active,recipe]);
  // A save can disable the action just after release. Do not snap its
  // moving cap back to the top when the busy state arrives.
  useEffect(()=>{if(disabled)release();},[disabled]);
  function lift(){
    phase.current='idle';
    if(reduced)amount.setValue(0);
    else Animated.timing(amount,up(recipe.release)).start();
  }
  function push(){
    if(disabled||!active)return;
    if(reduced){
      phase.current='held';
      amount.setValue(1);
      return;
    }
    phase.current='down';
    const token=++generation.current;
    Animated.timing(amount,down(recipe.press)).start(({finished})=>{
      if(!finished||generation.current!==token)return;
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
 * children:any,ownFeedback?:boolean,bare?:boolean}} props */
export function PixelKey({t,label,hint,disabled=false,onPress,tone='control',tint,
  compact=false,style,faceStyle,children,ownFeedback=false,bare=false}){
  const active=useContext(MotionVisibilityContext);
  const recipe=themeMotion(t);
  const reduced=!movingAllowed(t,active);
  const depth=compact||tone!=='action'?2:3;
  const {amount,push,release}=useTravel(reduced,disabled,active,recipe);
  const stroke=useRef(null);
  useEffect(()=>{if(!active)stroke.current=null;},[active]);
  function contact(){
    if(disabled||!active)return;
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
    if(!disabled&&active)pressKey(()=>onPress(event),!ownFeedback,token);
  }
  const motion=useMemo(()=>reduced?
    {opacity:amount.interpolate({inputRange:[0,1],outputRange:[1,.78]})}:
    {transform:[{translateY:Animated.multiply(amount,depth)}]},[amount,reduced,depth]);
  const shape={t,tone,tint,compact,depth};
  const facet=recipe.facet;
  const reflection=facet==='center'?/** @type {const} */({left:'50%',marginLeft:-9,top:2}):facet==='leading'?{top:2,left:12}:
    facet==='flow'?{top:2,right:16}:{top:2,right:12};
  const shift=facet==='leading'?-2:facet==='flow'?3:facet==='center'?0:2;
  const glint=amount.interpolate({inputRange:[0,1],outputRange:[0,.52]});
  const glintShift=amount.interpolate({inputRange:[0,.33,.34,.67,.68,1],outputRange:[0,0,shift,shift,shift*2,shift*2]});
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint}
    accessibilityState={{disabled}} disabled={disabled} style={style}
    onPressIn={contact} onPressOut={leave} onPress={commit}>
    {!bare&&<PixelSurface {...shape} base/>}
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[faceStyle,motion]}>
      {!bare&&<PixelSurface {...shape}/>}
      {typeof children==='function'?children(reduced?null:amount):children}
      {!bare&&!reduced&&!disabled&&<Animated.View pointerEvents="none" accessible={false}
        style={[{position:'absolute',width:18,height:5,opacity:glint,transform:[{translateX:glintShift}]},reflection]}>
        {[0,1,2].map(i=><Animated.View key={i} style={{position:'absolute',width:2,height:2,
          left:3+i*5,top:i===1?0:2,backgroundColor:'#fff',opacity:i===1?1:.62}}/>)}
        <Animated.View style={{position:'absolute',width:2,height:2,left:8,top:2,backgroundColor:'#fff'}}/>
      </Animated.View>}
    </Animated.View>
  </Pressable>;
}
