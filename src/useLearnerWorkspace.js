import {useCallback,useRef,useState} from 'react';
import {loadWorkspace,dispatchWorkspace,saveWorkspace} from './storage';
import {readPreference,writePreference} from './preferences';
import {needsReadingUpgrade} from './readingUpgrade';
import {afterAction} from './workspaceSessions';
import {warmup} from './dictionary';

// React only displays snapshots acknowledged by the serial data layer.
// Each operation checks both the learner revision and the session generation.
export function useLearnerWorkspace({notify,report,setNow,setError,onRecovered}){
  const [workspace,setWorkspace]=useState(null);
  const [loadError,setLoadError]=useState('');
  const [busy,setBusy]=useState(false);
  const writing=useRef(false);
  const newest=useRef(null);
  const adopt=useCallback(value=>{
    newest.current=value;setWorkspace(value);setNow(Date.now());
  },[setNow]);
  const initialize=useCallback(async()=>{
    if(writing.current)return;
    writing.current=true;setLoadError('');
    try{
      let legacy;
      try{legacy=readPreference('round')??null;}catch{notify('本组位置无法读取，已答过的词仍保留学习记录。');}
      let loaded=await loadWorkspace(legacy);
      if(loaded.invalid)notify('旧学习位置无法恢复，已答过的词仍保留学习记录。');
      if(loaded.legacyMigrated&&!loaded.invalid){
        // The DB row is the migration marker. A crash before removal is safe.
        try{writePreference('round',null);}catch{}
      }
      if(needsReadingUpgrade(loaded.state)){
        try{
          const before=loaded;
          loaded=await dispatchWorkspace({type:'upgradeReading',expectedRevision:before.state.revision,
            protectedIds:before.sessions.flatMap(r=>r.items.map(item=>item.id))},
            before.generation,(_previous,after)=>before.sessions.map(r=>({...r,revision:after.revision})));
        }catch{
          loaded=await loadWorkspace();
          if(needsReadingUpgrade(loaded.state))notify('词库更新未完成，保留原词库，下次启动重试。');
        }
      }
      adopt(loaded);void warmup().catch(()=>{});
    }catch(e){setLoadError(e.message||'无法读取本机词库');}
    finally{writing.current=false;}
  },[adopt,notify]);
  async function perform(operation,onSaved){
    // Use identity as well as version numbers: a stale render cannot advance
    // a second card while React catches up to a just-committed operation.
    if(!workspace||writing.current||newest.current!==workspace)return false;
    writing.current=true;setError('');
    const slow=setTimeout(()=>setBusy(true),250);
    try{
      let result;
      try{result=await operation(workspace);}
      catch(e){
        // Some drivers can surface an error after committing. Reload both
        // the records and the cursor, never replay a rating to guess outcome.
        const stored=await loadWorkspace().catch(()=>null);
        if(stored&&(stored.state.revision!==workspace.state.revision||stored.generation!==workspace.generation)){
          adopt(stored);onRecovered();report('学习记录和本组位置已重新载入，请继续。');
        }else report(e.message||'暂时无法保存');
        return false;
      }
      adopt(result);
      try{onSaved?.(result.state,result.sessions);}
      catch(e){report('学习记录已保存，请重新打开本组。');}
      return true;
    }finally{clearTimeout(slow);writing.current=false;setBusy(false);}
  }
  function writeAction(action,onSaved,studying=false,transform=undefined){
    return perform(before=>dispatchWorkspace({...action,expectedRevision:before.state.revision},
      before.generation,(old,updated)=>afterAction(before.sessions,old,updated,action,studying,transform)),onSaved);
  }
  function saveGroups(transform,onSaved){
    return perform(before=>saveWorkspace(before.state.revision,before.generation,transform(before.sessions)),onSaved);
  }
  return {state:workspace?.state??null,sessions:workspace?.sessions??[],writing,busy,loadError,initialize,writeAction,saveGroups};
}
