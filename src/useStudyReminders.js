import {useEffect,useRef,useState} from 'react';
import {Linking} from 'react-native';
import {notificationDriver as driver} from './notificationDriver';
import {readPreference,writePreference} from './preferences';
import {widgetRound,recentWords} from './widgetSnapshot';
import {localDayKey} from './dailyPolicy';
import {authorized,normalizeReminder,readReminder,reminderKey,reminderPlan,workload,
  previewNotification,reminderWriter} from './reminderPlan';

export function useStudyReminders({state,sessions,now,foreground}){
  const [settings,save]=useState(()=>readReminder(readPreference));
  const [status,setStatus]=useState({permission:driver?'off':'unavailable',next:null,count:0});
  const [notice,report]=useState('');
  const [busy,setBusy]=useState(false);
  const [refresh,retry]=useState(0);
  const lock=useRef(false),writer=useRef(null);
  if(driver&&!writer.current)writer.current=reminderWriter(driver);
  const day=localDayKey(now)+':'+new Date(now).getTimezoneOffset();
  const loaded=!!state;
  const watchedState=settings.enabled?state:null;
  const watchedRounds=settings.enabled&&settings.word?sessions:null;
  const waking=settings.enabled&&foreground;
  const local=new Date(now),minute=local.getHours()*60+local.getMinutes();
  const clock=settings.enabled?day+':'+settings.times.filter(m=>m<=minute).length:'';
  useEffect(()=>{
    if(!driver||!loaded)return;
    let live=true;
    const refreshPlan=()=>{
      writer.current.update(settings,time=>{
        const words=settings.word?recentWords(watchedState,widgetRound(watchedRounds),time):[];
        const counts=workload(watchedState,time);
        return {plan:reminderPlan(watchedState,settings,words,time),
          done:!counts.learn&&!counts.due,visible:words.map(w=>w.id)};
      }).then(value=>{
        if(live&&value)setStatus(value);
      }).catch(()=>{
        if(live)setStatus({permission:'error',next:null,count:0});
      });
    };
    // Coalesce a burst of answers; always flush the last state on background.
    const timer=waking?setTimeout(refreshPlan,650):null;
    if(!timer)refreshPlan();
    return ()=>{live=false;clearTimeout(timer);writer.current.stop();};
  },[loaded,watchedState,watchedRounds,settings,waking,clock,refresh]);

  function change(patch){
    const next=normalizeReminder({...settings,...patch});
    try{
      writePreference(reminderKey,JSON.stringify(next));
      report('');
      setStatus({permission:!driver?'unavailable':next.enabled?'saving':'off',next:null,count:0});
      save(next);
    }catch{report('设置未能保存，请重试。');}
  }
  async function request(test=false){
    if(!driver||lock.current)return;
    lock.current=true;setBusy(true);report('');
    try{
      const permission=await driver.permission(true);
      if(!authorized(permission)){
        setStatus({permission,next:null,count:0});
        return;
      }
      if(!test)change({enabled:true});
      else{
        await driver.schedule(previewNotification(settings));
        report('已安排 3 秒后发送测试通知。');
      }
    }catch{report('无法设置通知，请检查系统权限后重试。');}
    finally{lock.current=false;setBusy(false);}
  }
  return {settings,status,notice,busy,available:!!driver,change,
    toggle:value=>value?request():change({enabled:false}),
    test:()=>request(true),retry:()=>retry(n=>n+1),
    system:()=>Linking.openSettings().catch(()=>report('请在 iPhone 设置中打开「通知 → 词序」。'))};
}
