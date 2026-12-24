import {createContext,useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {dissolve} from './dissolve';
import {festivalFor} from './festivalPolicy';

// Whether the home page is in front. Its picture rests while anything covers it.
export const Moving=createContext(false);

/** The id of the festival of today, or ''. The pictures come and go by themselves.
 * @param {boolean} on */
export function useSeason(on) {
  const [id,setId]=useState(()=>festivalFor(new Date()));
  const shown=useRef(id);
  useEffect(()=>{
    if (!on) return;
    const check=()=>{
      const next=festivalFor(new Date());
      if (next===shown.current) return;
      shown.current=next;
      void dissolve(()=>setId(next)); // At midnight, or back after a few days.
    };
    check();
    const timer=setInterval(check,60000);
    const listener=AppState.addEventListener('change',state=>{if (state==='active') check();});
    return ()=>{clearInterval(timer);listener.remove();};
  },[on]);
  return on?id:'';
}
