'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createModelRuntime}=require('../src/modelRuntime');
const {awaitResource}=require('../src/asyncResource');
const {createModelDownloadService}=require('../src/modelDownloadService');
const defer=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('model transition invalidates prior lane results and serializes activation, releases after errors',async()=>{
  const runtime=createModelRuntime(), inference=defer(), changing=defer(), discarded=[],events=[];
  const old=runtime.run('voice',()=>inference.promise,null,value=>discarded.push(value));
  await tick();
  const search=runtime.run('meaning',async()=>['found'],[]);
  assert.deepEqual(await search,['found']);
  assert.equal(await runtime.run('voice',()=>42,null),null);
  const first=runtime.transition(async()=>{events.push('first');await changing.promise;throw Error('invalid model');});
  const expected=assert.rejects(first,/invalid model/);
  const second=runtime.transition(async()=>{events.push('second');return true;});
  await tick();assert.deepEqual(events,['first']);
  assert.deepEqual(await runtime.run('meaning',()=>['unexpected'],[]),[]);
  inference.resolve('old.wav');assert.equal(await old,null);await tick();
  assert.deepEqual(discarded,['old.wav']);
  changing.resolve();await expected;assert.equal(await second,true);
  assert.deepEqual(events,['first','second']);
  assert.equal(await runtime.run('voice',()=>7,null),7);
  assert.equal(await runtime.run('voice',()=>{throw Error('constructor');},null),null);
  assert.equal(await runtime.run('voice',()=>8,null),8);
});

test('cancelled or timed out native resources cannot publish and clean late files once',async()=>{
  const late=defer(), disposed=[],source=new AbortController();
  let child;
  const result=awaitResource(signal=>{child=signal;return late.promise;},{signal:source.signal,timeout:1000,dispose:v=>disposed.push(v)});
  await tick(); source.abort();assert.equal(await result,null);assert.equal(child.aborted,true);
  late.resolve('late.wav');await tick();assert.deepEqual(disposed,['late.wav']);
  const next=defer();
  const timed=awaitResource(signal=>{child=signal;return next.promise;},{signal:new AbortController().signal,timeout:5,dispose:v=>disposed.push(v)});
  assert.equal(await timed,null);assert.equal(child.aborted,true);
  next.resolve('timeout.wav');await tick();assert.deepEqual(disposed,['late.wav','timeout.wav']);
  assert.equal(await awaitResource(()=>Promise.resolve('kept.wav'),{signal:new AbortController().signal,timeout:100,dispose:v=>disposed.push(v)}),'kept.wav');
  assert.equal(disposed.length,2);
});

function fixture(options={}){
  const data=new Map(),writes=[],progress=[],tasks=[],verified=new Set(),activations=[];
  const hooks={};
  const manager={
    enabled:async()=>true,validate:async()=>hooks.validate?hooks.validate.promise:true,
    checkFile:async(json,sig,path)=>verified.has(path),
    install:async()=>{activations.push('install');return hooks.activate?hooks.activate.promise:true;},
    select:async(kind,version)=>{activations.push('select '+version);return hooks.select?hooks.select.promise:true;},
  };
  const fs={
    cacheDirectory:'cache:///',
    getInfoAsync:async path=>({exists:data.has(path)}),
    readAsStringAsync:async path=>data.get(path),
    writeAsStringAsync:async(path,text)=>{if(hooks.write)await hooks.write.promise;writes.push([path,text]);data.set(path,text);},
    makeDirectoryAsync:async path=>{if(hooks.mkdir)await hooks.mkdir.promise;},
    getFreeDiskStorageAsync:async()=>1e9,
    deleteAsync:async path=>{if(hooks.delete)await hooks.delete(path);data.delete(path);},
    createDownloadResumable(url,dest,opts,callback,partial){
      const transfer=defer(),paused=defer();
      const task={url,dest,partial,callback,transfer,paused,cancelled:0,
        downloadAsync:()=>transfer.promise,resumeAsync:()=>transfer.promise,pauseAsync:()=>paused.promise,savable:()=>({resumeData:partial}),
        cancelAsync:async()=>{task.cancelled++;transfer.resolve(undefined);}};
      tasks.push(task);return task;
    }
  };
  const service=createModelDownloadService({manager,fs,transition:fn=>fn(),...options});
  const file={path:'Text.mlmodelc/coremldata.bin',url:'https://models.example.org/file',size:1024,sha256:'a'.repeat(64)};
  const json=JSON.stringify({kind:'voice',version:'v1',apiVersion:1,files:[file]});
  return {service,manager,fs,file,json,writes,progress,tasks,verified,activations,hooks,data};
}
test('pause holds ownership until resume metadata saved; stale progress suppressed and retry resumes exact signed job',async()=>{
  const f=fixture(),s=f.service;
  const first=s.install(f.json,'signature',p=>f.progress.push(p));
  await tick();assert.equal(f.tasks.length,1);
  const active=f.tasks[0];
  active.callback({totalBytesWritten:80});assert.equal(f.progress.length,1);
  f.hooks.write=defer();
  const pause=s.pause();
  active.transfer.resolve(undefined);active.paused.resolve({resumeData:'resume-one'});
  await tick();
  active.callback({totalBytesWritten:90});assert.equal(f.progress.length,1);
  assert.equal(await s.select('voice','old'),false);
  await assert.rejects(s.install(f.json,'signature'),/已有模型任务/);
  f.hooks.write.resolve();await pause;assert.equal(await first,false);
  assert.equal(f.writes.length,1);
  const resume=JSON.parse(f.writes[0][1]);assert.equal(resume.signature,'signature');
  const second=s.install(f.json,'signature');await tick();
  assert.equal(f.tasks.length,2);assert.equal(f.tasks[1].partial,'resume-one');
  f.verified.add(f.file.path);f.tasks[1].transfer.resolve({status:200});
  assert.equal(await second,true);assert.deepEqual(f.activations,['install']);
});
test('pause during preflight prevents any network task; selection owns the gate through completion',async()=>{
  const f=fixture(),s=f.service;f.hooks.mkdir=defer();
  const install=s.install(f.json,'sig');await tick();assert.equal(f.tasks.length,0);
  assert.equal(await s.pause(),true);f.hooks.mkdir.resolve();assert.equal(await install,false);
  assert.equal(f.tasks.length,0);
  f.hooks.select=defer();const select=s.select('voice','old');await tick();
  assert.equal(await s.pause(),false);await assert.rejects(s.install(f.json,'sig'),/已有模型任务/);
  assert.equal(await s.select('meaning','new'),false);
  f.hooks.select.resolve(true);assert.equal(await select,true);
});
test('atomic commit cannot be cancelled or overlapped; a verification failure does not activate',async()=>{
  const f=fixture(),s=f.service;
  const wrong=s.install(f.json,'sig');const rejected=assert.rejects(wrong,/验证失败/);
  await tick();f.tasks[0].transfer.resolve({status:200});await rejected;
  assert.deepEqual(f.activations,[]);
  const good=s.install(f.json,'sig');await tick();f.verified.add(f.file.path);
  f.hooks.activate=defer();f.tasks[1].transfer.resolve({status:200});await tick();
  assert.equal(await s.pause(),false);
  assert.equal(await s.select('voice','other'),false);
  f.hooks.activate.resolve(true);assert.equal(await good,true);
  assert.deepEqual(f.activations,['install']);
});


test('a warm lane cannot discard the newest interactive query, superseded query stays cancelled',async()=>{
  const runtime=createModelRuntime(),warm=defer(),first=defer(),seen=[],disposed=[];
  const loading=runtime.run('meaning',()=>warm.promise,false);
  await tick();
  const a=runtime.run('meaning',async()=>{seen.push('A');return ['A'];},[],undefined,{mode:'latest'});
  const b=runtime.run('meaning',async()=>{seen.push('B');return first.promise;},[],value=>disposed.push(value),{mode:'latest'});
  assert.deepEqual(await a,[]);assert.deepEqual(seen,[]);
  warm.resolve(true);assert.equal(await loading,true);await tick();
  assert.deepEqual(seen,['B']);
  const newest=runtime.run('meaning',async()=>{seen.push('C');return ['C'];},[],undefined,{mode:'latest'});
  assert.deepEqual(await b,[]);first.resolve(['B']);
  assert.deepEqual(await newest,['C']);
  assert.deepEqual(seen,['B','C']);assert.deepEqual(disposed,[['B']]);
  const busy=defer(),controller=new AbortController();
  const warming=runtime.run('voice',()=>busy.promise,false);
  const waiting=runtime.run('voice',()=>{throw Error('must not run after abort');},null,undefined,{mode:'latest',signal:controller.signal});
  controller.abort();assert.equal(await waiting,null);busy.resolve(true);await warming;
  assert.equal(await runtime.run('voice',()=>1,null),1);
});


test('failed stale resume performs one fresh transfer; success survives cleanup failure',async()=>{
  const f=fixture(),path='cache:///CixuResume-voice-v1.json';
  f.data.set(path,JSON.stringify({json:f.json,signature:'sig',path:f.file.path,resumeData:'expired'}));
  const task=f.service.install(f.json,'sig');await tick();
  assert.equal(f.tasks[0].partial,'expired');f.tasks[0].transfer.reject(Error('expired token'));await tick();
  assert.equal(f.tasks.length,2);assert.equal(f.tasks[1].partial,undefined);
  f.verified.add(f.file.path);f.hooks.delete=async()=>{if(f.activations.length)throw Error('cache cleanup denied');};
  f.tasks[1].transfer.resolve({status:200});assert.equal(await task,true);
  assert.deepEqual(f.activations,['install']);assert.ok(f.tasks.every(t=>t.cancelled>=1));
});

test('oversize and idle downloads cancel with no activation or stale progress',async()=>{
  const f=fixture(),bad=f.service.install(f.json,'sig');
  const rejected=assert.rejects(bad,/超过签名清单大小/);await tick();
  f.tasks[0].callback({totalBytesWritten:f.file.size+1,totalBytesExpectedToWrite:f.file.size+1});
  await rejected;assert.deepEqual(f.activations,[]);assert.ok(f.tasks[0].cancelled>=1);
  const idle=fixture({idleTimeout:10});
  await assert.rejects(idle.service.install(idle.json,'sig'),/长时间无进度/);
  assert.deepEqual(idle.activations,[]);assert.ok(idle.tasks[0].cancelled>=1);
});


test('resource produced immediately before transition or abort is disposed before lane reuse',async()=>{
  for(const type of ['switch','abort']){
    const runtime=createModelRuntime(),deferred=defer(),disposed=[],controller=new AbortController();
    const job=runtime.run('voice',()=>deferred.promise,null,value=>disposed.push(value),{mode:'latest',signal:controller.signal});
    await tick();deferred.resolve('late.wav');await Promise.resolve();
    if(type==='switch')await runtime.transition(async()=>{});else controller.abort();
    await tick();assert.equal(await job,null);assert.deepEqual(disposed,['late.wav']);
    assert.equal(await runtime.run('voice',()=>1,null),1);
  }
});


test('native pause failure cancels the transfer, then frees download ownership',async()=>{
  const f=fixture(),running=f.service.install(f.json,'sig');await tick();
  const pause=f.service.pause();f.tasks[0].paused.reject(Error('native pause failed'));
  assert.equal(await pause,true);assert.equal(await running,false);
  assert.ok(f.tasks[0].cancelled>=1);assert.equal(await f.service.select('voice','prior'),true);
});


test('existing verified staged bytes are reported before successful installation',async()=>{
  const f=fixture();f.verified.add(f.file.path);
  assert.equal(await f.service.install(f.json,'sig',p=>f.progress.push(p)),true);
  assert.deepEqual(f.progress,[{received:f.file.size,total:f.file.size,path:''}]);assert.equal(f.tasks.length,0);
});
