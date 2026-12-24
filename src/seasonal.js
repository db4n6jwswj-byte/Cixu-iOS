import React,{useEffect,useState} from 'react';
import {AppState,StyleSheet,View} from 'react-native';
import {sceneById,scenePalette} from './sceneCatalog';
import {festivals,festivalFor} from './festivalPolicy';
import {FestivalScene} from './Festival';
import {FestivalParticles} from './FestivalParticles';
import {readPreference,writePreference} from './preferences';

// The navigation stack keeps the previous home view alive behind study and
// search. Only the foreground home screen opts in, never previews or loading.
export const FestivalMotionContext=React.createContext(false);

export function useFestival(dark) {
  const [festivalMode,setMode]=useState(()=>{
    try{const id=readPreference('festival');return id==='off'||sceneById(id)||festivals.some(x=>x.id===id)?id:'auto';}catch{return 'auto';}
  });
  const [season,setSeason]=useState(()=>festivalFor(new Date()));
  useEffect(()=>{
    const check=()=>setSeason(festivalFor(new Date()));
    const timer=setInterval(check,60000);
    const handler=AppState.addEventListener('change',state=>{if(state==='active')check();});
    return ()=>{clearInterval(timer);handler.remove();};
  },[]);
  function setFestival(id){
    setMode(id);
    try{writePreference('festival',id);}catch{}
  }
  const festival=festivals.find(item=>item.id===(festivalMode==='auto'?season:festivalMode));
  const scene=sceneById(festivalMode);
  const colors=festival?.[dark?'dark':'light'];
  return {scene,...(scene?scenePalette(scene,dark):{}),festival,festivalMode,setFestival,season,
    festivalName:festivalMode==='auto'?'随节日'+(festival?' · '+festival.title:''):scene?.title||festival?.title||'常规外观',
    ...(colors?{...colors,panel:colors.paper,line:colors.ink+'22',pressed:colors.accent+'18'}:{})};
}
export function FestivalBackground({t,home}) {
  const visible=React.useContext(FestivalMotionContext);
  const live=!!home&&!t.lessMotion&&!t.reader&&!t.reduceGlass;
  const id=t.festival.id;
  return <View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill,{backgroundColor:t.paper}]}>
    <View style={[StyleSheet.absoluteFill,{opacity:home?1:t.reduceGlass?.08:.41}]}>
      <FestivalScene id={id} dark={t.dark} top={t.top} quiet={!home} solid={t.reduceGlass} live={live}/>
      {live&&<FestivalParticles key={id} id={id} dark={t.dark} top={t.top} active={visible}/>}
    </View>
  </View>;
}
