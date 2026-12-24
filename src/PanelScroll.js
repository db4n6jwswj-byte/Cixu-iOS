import React,{useContext,useImperativeHandle,useMemo,useRef,useState} from 'react';
import {ScrollView} from 'react-native';
import {CardReading,detailScroll} from './detailTouch';

// A sheet can take a downward drag only if this reader began at the top.
// Expose the real scroll view to callers that reset it between questions.
/** @param {import('react-native').ScrollViewProps} props
 * @param {React.ForwardedRef<ScrollView>} forwarded */
function Reader(props,forwarded){
  const panel=useContext(CardReading);
  const scroll=useRef(null);
  useImperativeHandle(forwarded,()=>scroll.current,[]);
  const [frozen,setFrozen]=useState(false);
  const reader=useMemo(()=>detailScroll(scroll,setFrozen),[]);
  if(!panel||props.horizontal)return <ScrollView {...props} ref={scroll}/>;
  return <ScrollView {...props} ref={scroll} bounces={false} alwaysBounceVertical={false}
    directionalLockEnabled scrollEventThrottle={16}
    scrollEnabled={!frozen&&props.scrollEnabled!==false}
    contentInsetAdjustmentBehavior={props.contentInsetAdjustmentBehavior??'never'}
    disableScrollViewPanResponder
    onTouchStart={event=>{
      if(panel.current!==true&&!(event.nativeEvent.touches?.length>1))panel.current=reader.start();
      props.onTouchStart?.(event);
    }}
    onScroll={event=>{
      reader.onScroll(event);
      props.onScroll?.(event);
    }}/>;
}

export const PanelScroll=React.forwardRef(Reader);
