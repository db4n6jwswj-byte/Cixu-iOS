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
  inference.resolve('old.wav');assert.equal(await old,null);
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

function fixture(){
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
    deleteAsync:async path=>data.delete(path),
    createDownloadResumable(url,dest,opts,callback,partial){
      const transfer=defer(),paused=defer();
      const task={url,dest,partial,callback,transfer,paused,
        downloadAsync:()=>transfer.promise,resumeAsync:()=>transfer.promise,pauseAsync:()=>paused.promise,savable:()=>({})};
      tasks.push(task);return task;
    }
  };
  const service=createModelDownloadService({manager,fs,transition:fn=>fn()});
  const file={path:'Text.mlmodelc/coremldata.bin',url:'https://models.example.org/file',size:1024,sha256:'a'.repeat(64)};
  const json=JSON.stringify({kind:'voice',version:'v1',apiVersion:1,files:[file]});
  return {service,manager,fs,file,json,writes,progress,tasks,verified,activations,hooks};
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
