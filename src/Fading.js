import React,{cloneElement,useRef,useState} from 'react';
import {Platform,View} from 'react-native';
import {requireNativeView,requireOptionalNativeModule} from 'expo';

const Native=Platform.OS==='ios'&&requireOptionalNativeModule('CixuWarmup')?requireNativeView('CixuWarmup'):null;

// Android fades its lists by itself, but always, also where they have reached
// their end. The first line of a page would then be pale for no reason.
function AndroidFading({top,bottom,style,children}) {
  const {onScroll,onLayout,onContentSizeChange,scrollEventThrottle=16}=children.props;
  const [length,setLength]=useState({start:0,end:bottom});
  const at=useRef({y:0,box:0,content:0});
  function follow(change) {
    const {y,box,content}=Object.assign(at.current,change);
    const start=Math.round(Math.max(0,Math.min(top,y)));
    const end=box&&content?Math.round(Math.max(0,Math.min(bottom,content-box-y))):bottom;
    setLength(old=>old.start===start&&old.end===end?old:{start,end});
  }
  return <View style={style}>{cloneElement(children,{fadingEdgeLength:length,scrollEventThrottle,
    onScroll:e=>{follow({y:e.nativeEvent.contentOffset.y});onScroll?.(e);},
    onLayout:e=>{follow({box:e.nativeEvent.layout.height});onLayout?.(e);},
    onContentSizeChange:(width,content)=>{follow({content});onContentSizeChange?.(width,content);},
  })}</View>;
}

// What scrolls in here fades at the edges of its area. Cut off, it would look
// as if it went on below something that nobody can see.
/** @param {{top?:number,bottom?:number,style?:any,children:any}} props */
export function Fading({top=0,bottom=0,style=undefined,children}) {
  if (Native) return <Native {...{top,bottom,style}}>{children}</Native>;
  if (Platform.OS==='android') return <AndroidFading {...{top,bottom,style}}>{children}</AndroidFading>;
  const mask='linear-gradient(180deg, transparent, #000 '+top+'px, #000 calc(100% - '+bottom+'px), transparent)';
  return <View style={[style,Platform.OS==='web'&&{maskImage:mask}]}>{children}</View>;
}
