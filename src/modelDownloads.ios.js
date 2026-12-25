import {requireOptionalNativeModule} from 'expo';
import * as FS from 'expo-file-system/legacy';
import {parseManifest} from './modelDownloadPolicy';
import {releaseModels} from './modelCapabilities';
const module=requireOptionalNativeModule('CixuModelManager');
let busy=false, task=null, pauseRequested=false, resumePath=null;
const exists=async path=>(await FS.getInfoAsync(path)).exists;
const deleteSafe=path=>FS.deleteAsync(path,{idempotent:true});
export function createModelDownloads(){
  return {
    enabled:async()=>{try{return !!await module?.enabled?.();}catch{return false;}},
    install:async(json,signature,onProgress=(_progress)=>{})=>{
      if(busy)throw Error('已有模型任务');
      busy=true;pauseRequested=false;
      try{
        if(!module?.enabled||!await module.enabled()||!await module.validate(json,signature))throw Error('签名或发布者公钥不可用');
        const m=parseManifest(json);
        if(!FS.cacheDirectory)throw Error('模型缓存不可用');
        const stage=FS.cacheDirectory+'CixuStage-'+m.kind+'-'+m.version+'/';
        resumePath=FS.cacheDirectory+'CixuResume-'+m.kind+'-'+m.version+'.json';
        await FS.makeDirectoryAsync(stage,{intermediates:true});
        let saved=null;
        try{if(await exists(resumePath))saved=JSON.parse(await FS.readAsStringAsync(resumePath));}catch{}
        let completed=0,needed=0;
        const valid=new Set();
        for(const f of m.files){
          let ok=false;try{ok=await module.checkFile(json,signature,f.path);}catch{}
          if(ok){valid.add(f.path);completed+=f.size;}else needed+=f.size;
        }
        if(await FS.getFreeDiskStorageAsync()<needed+32*1024*1024)throw Error('可用空间不足');
        for(const f of m.files){
          if(valid.has(f.path))continue;
          if(pauseRequested)return false;
          const dest=stage+f.path;
          const prefix=dest.slice(0,dest.lastIndexOf('/'));
          await FS.makeDirectoryAsync(prefix,{intermediates:true});
          const partial=saved?.json===json&&saved?.path===f.path&&typeof saved?.resumeData==='string'?saved.resumeData:undefined;
          if(!partial)await deleteSafe(dest);
          const progress=p=>onProgress({received:completed+Math.min(p.totalBytesWritten,f.size),total:m.total,path:f.path});
          pauseContext={json,path:f.path};
          task=FS.createDownloadResumable(f.url,dest,{},progress,partial);
          let result;
          try{result=partial?await task.resumeAsync():await task.downloadAsync();}
          catch(error){
            // Preserve any resumable state Expo supplied; a later retry also
            // skips already SHA-verified complete files.
            const data=task.savable().resumeData;
            if(data&&!pauseRequested)await FS.writeAsStringAsync(resumePath,JSON.stringify({json,path:f.path,resumeData:data}));
            else if(!pauseRequested)await deleteSafe(resumePath);
            throw error;
          }finally{task=null;}
          if(pauseRequested||!result)return false;
          if(result.status<200||result.status>=300||!await module.checkFile(json,signature,f.path)){
            await deleteSafe(dest);await deleteSafe(resumePath);throw Error('模型文件验证失败');
          }
          completed+=f.size;await deleteSafe(resumePath);onProgress({received:completed,total:m.total,path:f.path});
        }
        if(pauseRequested)return false;
        const done=await module.install(json,signature);
        if(done)await releaseModels();
        await deleteSafe(resumePath);return !!done;
      }finally{busy=false;task=null;resumePath=null;pauseContext=null;}
    },
    pause:async()=>{
      if(!busy)return false;
      pauseRequested=true;
      const active=task, context=pauseContext, path=resumePath;
      if(!active||!path)return true;
      try{
        const saved=await active.pauseAsync();
        // The install owner stores manifest/path in the pause context below.
        if(saved.resumeData&&context)await FS.writeAsStringAsync(path,JSON.stringify({...context,resumeData:saved.resumeData}));
      }catch{}
      return true;
    },
    select:async(kind,version)=>{
      if(busy||!module?.select)return false;
      const ok=await module.select(kind,version);
      if(ok)await releaseModels();
      return !!ok;
    },
    versions:async kind=>{try{return await module?.versions?.(kind)||[];}catch{return [];}},
  };
}
let pauseContext=null;
