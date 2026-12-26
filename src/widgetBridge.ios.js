import {useEffect,useRef,useState} from 'react';
import {Linking} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import {widgetPayload} from './widgetSnapshot';
import {widgetLink} from './widgetLinks';
import {notificationDriver} from './notificationDriver';
import {readPreference,writePreference} from './preferences';

const bridge=requireOptionalNativeModule('CixuWidgets');
const wordsKey='widgets.words';

export function useHomeWidgets({state,sessions,now,foreground,onOpen,busy}) {
  const [request,setRequest]=useState(null);
  const [status,setStatus]=useState(bridge?.status?'checking':bridge?'legacy':'unavailable');
  const [showWords,setShowWords]=useState(()=>{
    try{return readPreference(wordsKey)!=='hide';}catch{return false;}
  });
  const last=useRef(''),writing=useRef(Promise.resolve(true)),enabled=useRef(showWords);
  const date=new Date(now);
  const day=date.toDateString()+':'+date.getTimezoneOffset();
  useEffect(()=>{
    let live=true,received=false;
    function receive(link) {
      if(link&&live){received=true;setRequest(link);}
    }
    // Local reminders are also available in an IPA stripped of extensions.
    const stop=notificationDriver?.watch(receive);
    const sub=Linking.addEventListener('url',e=>receive(widgetLink(e.url)));
    Linking.getInitialURL().then(url=>{if(!received)receive(widgetLink(url));}).catch(()=>{});
    return ()=>{live=false;stop?.();sub.remove();};
  },[]);
  useEffect(()=>{
    if(!request||!state||!foreground||busy)return;
    setRequest(null);
    onOpen(request);
  },[request,state,foreground,busy,onOpen]);

  useEffect(()=>{
    if(!foreground||!bridge?.status)return;
    let live=true;
    bridge.status().then(value=>{if(live)setStatus(value);}).catch(()=>{if(live)setStatus('error');});
    return ()=>{live=false;};
  },[foreground]);

  function send(visible,manual=false) {
    // Serialize the native calls. A delayed write must not bring an old
    // answer back after the user has removed it or hidden word previews.
    const job=writing.current.then(async()=>{
      if(!state||!bridge||visible!==enabled.current)return false;
      const json=JSON.stringify(widgetPayload(state,sessions,visible));
      if(last.current===json&&!manual)return true;
      const ok=manual&&bridge.refresh?await bridge.refresh(json):await bridge.sync(json);
      if(!ok){last.current='';return false;}
      last.current=json;
      return true;
    }).catch(()=>{last.current='';return false;});
    writing.current=job;
    return job;
  }
  const connected=status==='ready'||status==='legacy';
  useEffect(()=>{
    if(!connected||!state)return;
    const sync=()=>send(showWords).then(ok=>{if(!ok&&enabled.current===showWords)setStatus('error');});
    if(!foreground){void sync();return;}
    const timer=setTimeout(sync,1500);
    return ()=>clearTimeout(timer);
  },[state,sessions,day,foreground,showWords,connected]);

  async function refresh(){
    if(!bridge?.status)return false;
    const next=await bridge.status().catch(()=>'error');
    const ok=next==='ready'&&await send(enabled.current,true);
    setStatus(next==='ready'&&!ok?'error':next);
    return ok;
  }
  async function toggle(value) {
    writePreference(wordsKey,value?'show':'hide');
    enabled.current=value;
    setShowWords(value);
    return refresh();
  }
  return {status,showWords,refresh,toggle};
}
