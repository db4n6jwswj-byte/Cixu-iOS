'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs');
// Execute the actual adapter with injected native API shape/file fixtures.
// This is not Core ML inference or iOS runtime verification.
function fixture(natives={}){
  const counts={files:0,lookup:0,deleted:0},files=new Map();
  class File{constructor(root,name){counts.files++;this.uri='cache:///'+name;files.set(this.uri,this);this.created=false;}get exists(){return this.created;}get size(){return this.created?48:0;}delete(){counts.deleted++;this.created=false;}}
  const mocks={expo:{requireOptionalNativeModule:name=>natives[name]??null},'expo-file-system':{File,Paths:{cache:{list:()=>[]}}},'./dictionary':{lookup:async word=>{counts.lookup++;return {phonetic:({hello:'həˈləʊ',world:'wɜːld'})[word]||'wɜːd'};}},'./transcription':require('../src/transcription'),'./voicePhonetic':{voicePhonetic:(w,p)=>p},'./modelRuntime':require('../src/modelRuntime')};
  const out={},code=ts.transpileModule(fs.readFileSync(require.resolve('../src/modelCapabilities.ios.js'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  Function('exports','require',code)(out,name=>{assert.ok(Object.hasOwn(mocks,name),name);return mocks[name];});
  return {out,counts,files};
}
const signal=()=>new AbortController().signal;
test('actual iOS adapter degrades on old IPA and rejects half-installed interfaces',async()=>{
  for(const natives of [{},{CixuVoice:{capability:async()=>true},CixuMeaning:{capability:async()=>true},CixuModelManager:{enabled:async()=>true}},{CixuVoice:{speak:async()=>false,capability:async()=>{throw Error('native unavailable');}},CixuMeaning:{headwords:async()=>{throw Error('native unavailable');},capability:async()=>false},CixuModelManager:{enabled:async()=>{throw Error('native unavailable');}}}]){
    const {out,counts}=fixture(natives);assert.deepEqual(await out.modelCapabilities(),{voice:false,meaning:false,externalModels:false});assert.equal(await out.nativeCompatibility(),null);assert.equal(await out.warmModels(),false);assert.equal(await out.warmMeaning(),false);assert.deepEqual(await out.semanticWords('橘子'),[]);assert.equal(await out.synthesize('hello world',signal()),null);assert.deepEqual(counts,{files:0,lookup:0,deleted:0});await out.releaseModels();
  }
});
test('actual iOS adapter no Voice weights is a zero lookup, zero cache-file fast fallback; Meaning independently works',async()=>{
  let speaks=0,releases=0;const {out,counts}=fixture({CixuVoice:{capability:async()=>false,speak:async()=>{speaks++;return false;}},CixuMeaning:{capability:async()=>true,prepare:async()=>1778085332,headwords:async()=>['orange','orange',null,123,'x'.repeat(151)],release:async()=>{releases++;}}});
  assert.deepEqual(await out.modelCapabilities(),{voice:false,meaning:true,externalModels:false});assert.ok(await out.warmMeaning());assert.deepEqual(await out.semanticWords('橘子'),['orange']);assert.equal(await out.synthesize('hello world',signal()),null);assert.equal(speaks,0);assert.deepEqual(counts,{files:0,lookup:0,deleted:0});await out.releaseModels();assert.equal(releases,1);
});
test('actual adapter handles cancellation during native capability without transcribing or creating files',async()=>{
  let unlock,called=0,speaks=0;const gate=new Promise(r=>unlock=r),controller=new AbortController();const {out,counts}=fixture({CixuVoice:{capability:()=>{called++;return gate;},speak:async()=>{speaks++;return false;}}});const result=out.synthesize('hello world',controller.signal);await new Promise(r=>setImmediate(r));assert.equal(called,1);controller.abort();assert.equal(await result,null);unlock(true);await new Promise(r=>setImmediate(r));assert.deepEqual(counts,{files:0,lookup:0,deleted:0});assert.equal(speaks,0);
});
test('positive native voice adapter hands an existing temporary file to the caller with valid signs',async()=>{
  let f,input;const native={capability:async()=>true,speak:async(signs,uri)=>{input=signs;f.files.get(uri).created=true;return true;}};f=fixture({CixuVoice:native});const result=await f.out.synthesize('hello world',signal());assert(result.exists);assert(input.every(Number.isInteger));assert(input.length>=4);assert(input.every(n=>n>=0&&n<=255));assert.equal(f.counts.lookup,2);assert.equal(f.counts.files,1);result.delete();assert.equal(f.counts.deleted,1);
});

test('meaning cache bridge accepts only bounded settings, hides query data and degrades on old builds',async()=>{
  const sizes=[],queries=[];
  let clears=0;
  const info={api:1,capacity:12,maxCapacity:32,entries:0,hits:0,misses:0,edition:1,warmed:1};
  const {out}=fixture({CixuMeaning:{
    runtimeInfo:async()=>({...info,text:'private'}),setQueryCapacity:async n=>{sizes.push(n);return n;},
    clearQueries:async()=>{clears++;},headwords:async q=>{queries.push(q);return [];}
  }});
  assert.deepEqual(await out.meaningRuntimeInfo(),info);
  for(const n of [-1,33,1.2,NaN,Infinity,'12'])assert.equal(await out.setMeaningCacheSize(n),false);
  for(const n of [0,12,32])assert.equal(await out.setMeaningCacheSize(n),true);
  assert.deepEqual(sizes,[0,12,32]);
  assert.equal(await out.clearMeaningCache(),true);assert.equal(clears,1);
  await out.semanticWords('   ');await out.semanticWords('word',NaN);assert.deepEqual(queries,[]);
  for(const mod of [{},{runtimeInfo:async()=>({api:2}),clearQueries:async()=>{throw Error();}}]){
    const old=fixture({CixuMeaning:mod}).out;
    assert.equal(await old.meaningRuntimeInfo(),null);
    assert.equal(await old.setMeaningCacheSize(12),false);
    assert.equal(await old.clearMeaningCache(),false);
  }
});
