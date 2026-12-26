import React,{useEffect,useState} from 'react';
import {Animated,AppState,StyleSheet,View} from 'react-native';
import {sceneById,scenePalette} from './sceneCatalog';
import {festivals} from './festivalPolicy';
import {createFestivalController} from './festivalSelection';
import {FestivalScene} from './Festival';
import {FestivalFilm,FestivalParticles} from './FestivalParticles';
import {readPreference,writePreference} from './preferences';

// The navigation stack keeps the previous home view alive behind study and
// search. Only the foreground home screen opts in, never previews or loading.
export const FestivalMotionContext=React.createContext(false);

export function useFestival(dark) {
  const [controller]=useState(()=>createFestivalController(readPreference,writePreference));
  const [current,setCurrent]=useState(()=>controller.current());
  useEffect(()=>{
    const check=()=>setCurrent(controller.check());
    // Foreground and periodic checks follow the current local civil date.
    // No background timer writes theme preferences on a hidden screen.
    check();
    const timer=setInterval(()=>{if(AppState.currentState!=='background'&&AppState.currentState!=='inactive')check();},60000);
    const handler=AppState.addEventListener('change',state=>{if(state==='active')check();});
    return ()=>{clearInterval(timer);handler.remove();};
  },[controller]);
  const {state,season,status}=current;
  const festivalMode=state.selection;
  const setFestival=id=>setCurrent(controller.select(id));
  const setAutoFestival=enabled=>setCurrent(controller.toggle(enabled));
  const festival=festivals.find(item=>item.id===festivalMode);
  const scene=sceneById(festivalMode);
  const colors=festival?.[dark?'dark':'light'];
  return {scene,...(scene?scenePalette(scene,dark):{}),festival,festivalMode,setFestival,season,autoFestival:state.auto,setAutoFestival,festivalSaveStatus:status,
    festivalName:(scene?.title||festival?.title||'常规外观')+(state.auto?' · 自动':''),
    ...(colors?{...colors,panel:colors.paper,line:colors.ink+'22',pressed:colors.accent+'18'}:{})};
}
export function FestivalBackground({t,home,chrome=undefined}) {
  const visible=React.useContext(FestivalMotionContext);
  const [clock]=useState(()=>new Animated.Value(0));
  const live=!!home&&!t.lessMotion&&!t.reader&&!t.reduceGlass;
  const id=t.festival.id;
  return <View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill,{backgroundColor:t.paper}]}>
    <View style={[StyleSheet.absoluteFill,{opacity:home?1:t.reduceGlass?.08:.41}]}>
      <FestivalScene chrome={chrome} id={id} dark={t.dark} top={t.top} quiet={!home} solid={t.reduceGlass} live={live}
        film={live?<FestivalFilm id={id} dark={t.dark} top={t.top} clock={clock}/>:null}/>
      {live&&<FestivalParticles key={id} id={id} dark={t.dark} top={t.top} clock={clock} active={visible}/>}
    </View>
  </View>;
}
