import React,{useEffect,useState} from 'react';
import {AppState,Platform,StyleSheet,View} from 'react-native';
import {festivals,festivalFor} from './festivalPolicy';
import {FestivalScene} from './Festival';
import {FestivalParticles} from './FestivalParticles';
import {readPreference,writePreference} from './preferences';

// The navigation stack keeps the previous home view alive behind study and
// search. Only the foreground home screen opts in, never previews or loading.
export const FestivalMotionContext=React.createContext(false);

export function useFestival(dark) {
  const [festivalMode,setMode]=useState(()=>{
    try{const id=readPreference('festival');return id==='off'||festivals.some(x=>x.id===id)?id:'auto';}catch{return 'auto';}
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
  const colors=festival?.[dark?'dark':'light'];
  const family=festival?.id==='dragon'?'Avenir Next':festival?.id==='christmas'?'Palatino':festival?.id==='moon'?'Baskerville':'Georgia';
  return {festival,festivalMode,setFestival,season,
    festivalName:festivalMode==='auto'?'随节日'+(festival?' · '+festival.title:''):festival?.title||'关闭',
    ...(colors?{...colors,serif:Platform.OS==='ios'?family:'Georgia, serif',panel:colors.paper,line:colors.ink+'22',pressed:colors.accent+'18'}:{})};
}
export function FestivalBackground({t,home}) {
  const visible=React.useContext(FestivalMotionContext);
  const animate=home&&visible&&!t.lessMotion&&!t.reader&&!t.reduceGlass;
  return <View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill,{backgroundColor:t.paper}]}>
    <View style={[StyleSheet.absoluteFill,{opacity:home?1:t.reduceGlass?.08:.23}]}>
      <FestivalScene id={t.festival.id} dark={t.dark}/>
      {animate&&<FestivalParticles key={t.festival.id} id={t.festival.id} dark={t.dark} top={t.top}/>}
    </View>
  </View>;
}
