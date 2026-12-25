'use strict';
const {test,after}=require('node:test'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite'),{gunzipSync}=require('node:zlib'),Module=require('node:module');
const {createModelRuntime}=require('../src/modelRuntime');
let release=[],delaying=true;
function pack(file){
  const db=new DatabaseSync(require.resolve(file),{readOnly:true});after(()=>db.close());
  const manifest=JSON.parse(db.prepare('SELECT manifest FROM catalog').get().manifest),fetch=db.prepare('SELECT payload FROM pages WHERE name=?');
  return async()=>({manifest,read:async key=>{
    if(delaying&&key==='z'+String('虚'.charCodeAt(0)%manifest.buckets).padStart(3,'0'))await new Promise(r=>release.push(r));
    return JSON.parse(gunzipSync(fetch.get(key).payload).toString('utf8'));
  }});
}
const tick=()=>new Promise(r=>setImmediate(r));
test('real dictionary reverse-page lag never lets cancelled input supersede latest semantics',async()=>{
  const bridge={openDictionary:pack('../assets/dictionary.db'),openReference:pack('../assets/reference.db')};
  const runtime=createModelRuntime(),calls=[];
  let startedB,resolveB,unavailable=false;const bStarted=new Promise(r=>startedB=r);
  const original=Module._load;
  Module._load=function(request,...args){
    if(request==='./dictionaryDb')return bridge;
    if(request==='./modelCapabilities')return {semanticWords:(term,limit,signal)=>runtime.run('meaning',()=>{
      calls.push(term);if(unavailable)throw Error('Native ABI unavailable');
      if(term==='橘子'){startedB();return new Promise(r=>resolveB=r);}return ['orange'];
    },[],undefined,{mode:'latest',signal})};
    return original.call(this,request,...args);
  };
  try{
    const {search}=require('../src/dictionary');
    const controller=new AbortController();
    const old=search('虚构罕见查询',[],30,{signal:controller.signal});
    await tick();assert.ok(release.length>0);controller.abort();
    const next=search('橘子',[],30);await bStarted;delaying=false;release.forEach(r=>r());
    assert.deepEqual(await old,[]);resolveB(['orange','不存在','orange']);
    const matches=await next;assert.equal(matches.filter(c=>c.word==='orange').length,1);assert.deepEqual(calls,['橘子']);
    unavailable=true;const fallback=await search('橘子',[],30);
    assert.ok(fallback.some(c=>c.word==='orange juice'));assert.ok(!fallback.some(c=>c.word==='orange'));
  }finally{delaying=false;release.forEach(r=>r());Module._load=original;}
});
