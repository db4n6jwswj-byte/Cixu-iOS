'use strict';
const {parseManifest}=require('./modelDownloadPolicy');
// One shared coordinator belongs to the iOS adapter, regardless of how many
// settings screens exist. Each owner has its own task/context/manifest.
function createModelDownloadService({manager,fs,transition=fn=>fn(),idleTimeout=90000}){
  let owner=null;
  const exists=async path=>(await fs.getInfoAsync(path)).exists;
  const deleteSafe=path=>fs.deleteAsync(path,{idempotent:true});
  const alive=job=>owner===job&&!job.paused;
  function acquire(phase){
    if(owner)return null;
    return owner={phase,paused:false,task:null,context:null,resumePath:null,pausePromise:null};
  }
  async function release(job){
    if(job.pausePromise)await job.pausePromise.catch(()=>{});
    if(owner===job)owner=null;
  }
  async function install(json,signature,onProgress=(_progress)=>{}){
    const job=acquire('validating');
    if(!job)throw Error('已有模型任务');
    try{
      if(!manager?.enabled||!await manager.enabled()||!await manager.validate(json,signature))throw Error('签名或发布者公钥不可用');
      if(!alive(job))return false;
      const m=parseManifest(json);
      if(!fs.cacheDirectory)throw Error('模型缓存不可用');
      const stage=fs.cacheDirectory+'CixuStage-'+m.kind+'-'+m.version+'/';
      const resumePath=job.resumePath=fs.cacheDirectory+'CixuResume-'+m.kind+'-'+m.version+'.json';
      await fs.makeDirectoryAsync(stage,{intermediates:true});
      if(!alive(job))return false;
      let saved=null;
      try{if(await exists(resumePath))saved=JSON.parse(await fs.readAsStringAsync(resumePath));}catch{}
      let completed=0,needed=0;
      const valid=new Set();
      for(const f of m.files){
        if(!alive(job))return false;
        let ok=false;try{ok=await manager.checkFile(json,signature,f.path);}catch{}
        if(ok){valid.add(f.path);completed+=f.size;}else needed+=f.size;
      }
      if(!alive(job))return false;
      if(await fs.getFreeDiskStorageAsync()<needed+32*1024*1024)throw Error('可用空间不足');
      const report=progress=>{if(alive(job))try{onProgress(progress);}catch{}};
      if(completed>0)report({received:completed,total:m.total,path:''});
      for(const f of m.files){
        if(!alive(job))return false;
        if(valid.has(f.path))continue;
        const dest=stage+f.path;
        await fs.makeDirectoryAsync(dest.slice(0,dest.lastIndexOf('/')),{intermediates:true});
        if(!alive(job))return false;
        let partial=saved?.json===json&&saved?.signature===signature&&saved?.path===f.path&&typeof saved?.resumeData==='string'?saved.resumeData:undefined;
        let result;
        // A resume token may have expired or become unusable across an OS
        // restart. At most one bounded fallback starts a clean transfer.
        for(let attempt=0;attempt<2;attempt++){
          if(!partial)await deleteSafe(dest);
          if(!alive(job))return false;
          job.phase='downloading';
          let failure=null,timer,cancelling=null;
          const stop=error=>{
            if(failure||job.paused)return;
            failure=error;
            cancelling=Promise.resolve().then(()=>task?.cancelAsync?.()).catch(()=>{});
          };
          const resetTimer=()=>{clearTimeout(timer);timer=setTimeout(()=>stop(Error('模型下载长时间无进度')),idleTimeout);};
          const progress=p=>{
            if(job.task!==task||job.phase!=='downloading'||job.context?.path!==f.path||failure||!alive(job))return;
            if(p.totalBytesWritten>f.size||p.totalBytesExpectedToWrite>f.size){stop(Error('模型下载超过签名清单大小'));return;}
            resetTimer();
            report({received:completed+Math.min(p.totalBytesWritten,f.size),total:m.total,path:f.path});
          };
          job.context={json,signature,path:f.path};
          const task=job.task=fs.createDownloadResumable(f.url,dest,{sessionType:fs.FileSystemSessionType?.FOREGROUND??1},progress,partial);
          resetTimer();
          try{
            result=partial?await task.resumeAsync():await task.downloadAsync();
            if(failure)throw failure;
            // A failed resume may resolve undefined, not just reject.
            if(!result&&partial&&!job.paused)throw Error('模型断点失效');
            break;
          }catch(error){
            if(job.paused)return false;
            await deleteSafe(resumePath);
            if(failure){await deleteSafe(dest);throw failure;}
            if(partial&&attempt===0){partial=undefined;continue;}
            throw error;
          }finally{
            clearTimeout(timer);
            if(job.pausePromise)await job.pausePromise.catch(()=>{});
            if(cancelling)await cancelling;
            // Expo's resumable tasks retain subscriptions on the normal
            // completion path; their cancel API removes the listener.
            try{await task.cancelAsync?.();}catch{}
            job.task=null;job.phase='verifying';
          }
        }
        if(!alive(job))return false;
        if(!result)throw Error('模型下载未完成');
        if(result.status<200||result.status>=300||!await manager.checkFile(json,signature,f.path)){
          if(!alive(job))return false;
          await deleteSafe(dest);await deleteSafe(resumePath);throw Error('模型文件验证失败');
        }
        if(!alive(job))return false;
        completed+=f.size;await deleteSafe(resumePath);
        report({received:completed,total:m.total,path:f.path});
      }
      if(!alive(job))return false;
      // Commit/activation is intentionally non-cancellable: native install
      // validates again, atomically selects only the installed complete pack.
      job.phase='committing';
      const done=await transition(()=>manager.install(json,signature));
      // Cleanup cannot turn an already-successful native activation into a
      // reported failure. Any stale resume is reverified on the next install.
      try{await deleteSafe(resumePath);}catch{}
      return !!done;
    }finally{await release(job);}
  }
  function pause(){
    const job=owner;
    if(!job||job.phase==='committing'||job.phase==='selecting')return Promise.resolve(false);
    if(job.pausePromise)return job.pausePromise;
    job.paused=true;
    const active=job.task,context=job.context,path=job.resumePath;
    if(!active||!path)return Promise.resolve(true);
    // Capture the actual task and hold ownership until resume data persistence
    // has settled. Neither install nor select can start during this barrier.
    job.pausePromise=(async()=>{
      try{
        const saved=await active.pauseAsync();
        if(owner===job&&saved?.resumeData&&context)await fs.writeAsStringAsync(path,JSON.stringify({...context,resumeData:saved.resumeData}));
      }catch{
        // A native pause failure does not imply the transfer has stopped.
        // Force cancellation, retaining the ownership barrier until the
        // transfer promise settles. Never report a saved resume token.
        try{await active.cancelAsync?.();}catch{return false;}
        try{await deleteSafe(path);}catch{}
      }
      return true;
    })();
    return job.pausePromise;
  }
  async function select(kind,version){
    const job=acquire('selecting');
    if(!job)return false;
    try{return !!(manager?.select&&await transition(()=>manager.select(kind,version)));}
    finally{await release(job);}
  }
  return {
    enabled:async()=>{try{return !!await manager?.enabled?.();}catch{return false;}},
    install,pause,select,
    versions:async kind=>{try{return await manager?.versions?.(kind)||[];}catch{return [];}},
  };
}
module.exports={createModelDownloadService};
