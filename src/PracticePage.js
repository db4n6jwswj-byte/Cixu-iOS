import React,{useEffect,useLayoutEffect,useRef} from 'react';
import {Modal,Platform,StyleSheet,View} from 'react-native';
import {CardReading} from './detailTouch';
import {useTheme} from './ui';
import {practicePresentation} from './practicePagePolicy';

// One independent native full-screen controller, without sheet drag capture.
// The ordinary setup/details panel remains mounted below it. ScrollViews inside
// this page scroll long questions normally; they cannot dismiss the page.
export function PracticePage({visible,onBack,onDismiss,children}){
  const t=useTheme(),presentation=useRef({visible:false,epoch:0,pending:false}),latest=useRef(onDismiss);
  const current=presentation.current;
  const epoch=visible&&!current.visible?current.epoch+1:current.epoch;
  // Commit the presentation generation only after React commits the view,
  // not during a speculative/discarded render.
  useLayoutEffect(()=>{
    latest.current=onDismiss;
    const active=presentation.current;
    if(visible&&!active.visible){active.epoch=epoch;active.pending=true;}
    active.visible=visible;
  },[visible,epoch,onDismiss]);
  function dismissed(){
    const active=presentation.current;
    if(active.visible||!active.pending||active.epoch!==epoch)return;
    active.pending=false;latest.current?.();
  }
  useEffect(()=>{
    if(visible||!presentation.current.pending)return;
    // Native iOS dismissal normally signals completion. A bounded fallback
    // covers missed callbacks while the setup keeps reopening locked.
    const timer=setTimeout(dismissed,Platform.OS==='ios'?(t.lessMotion?180:1000):0);
    return ()=>clearTimeout(timer);
  },[visible,epoch,t.lessMotion]);
  return <Modal visible={visible} {...practicePresentation}
    animationType={t.lessMotion?'none':'slide'} onRequestClose={onBack} onDismiss={dismissed}>
    <CardReading.Provider value={null}>
      <View style={[styles.page,{backgroundColor:t.panel,paddingTop:t.top}]}
        accessibilityViewIsModal onAccessibilityEscape={onBack}>
        {visible?children:null}
      </View>
    </CardReading.Provider>
  </Modal>;
}
const styles=StyleSheet.create({page:{flex:1,width:'100%'}});
