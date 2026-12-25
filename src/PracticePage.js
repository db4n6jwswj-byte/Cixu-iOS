import React,{useEffect,useRef} from 'react';
import {Modal,Platform,StyleSheet,View} from 'react-native';
import {CardReading} from './detailTouch';
import {useTheme} from './ui';
import {practicePresentation} from './practicePagePolicy';

// One independent native full-screen controller, without sheet drag capture.
// The ordinary setup/details panel remains mounted below it. ScrollViews inside
// this page scroll long questions normally; they cannot dismiss the page.
export function PracticePage({visible,onBack,onDismiss,children}){
  const t=useTheme(),pending=useRef(false),latest=useRef(onDismiss);
  latest.current=onDismiss;
  function dismissed(){
    if(!pending.current)return;
    pending.current=false;latest.current?.();
  }
  useEffect(()=>{
    if(visible){pending.current=true;return;}
    if(!pending.current)return;
    // RN web/Android may not report an iOS presentation dismissal.
    const timer=setTimeout(dismissed,t.lessMotion||Platform.OS==='web'?0:700);
    return ()=>clearTimeout(timer);
  },[visible,t.lessMotion]);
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
