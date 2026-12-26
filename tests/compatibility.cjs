'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {RUNTIME,matrix,checkSchema,acceptsManifest}=require('../src/compatibility');
const {checkManually,runningVersion}=require('../src/updatePolicy');

test('public runtime, JS binary/DB/model matrix and package versions agree',()=>{
  const config=require('../app.json').expo;
  assert.equal(config.runtimeVersion,RUNTIME);
  assert.deepEqual(config.extra.cixuCompatibility,matrix);
  assert.equal(config.version,require('../package.json').version);
  assert.equal(config.version,require('../package-lock.json').version);
  const bridge=require('node:fs').readFileSync(require.resolve('../modules/cixu-widgets/ios/CixuModelManagerModule.swift'),'utf8');
  assert.ok(bridge.includes('"runtime":"'+RUNTIME+'"'));
  for(const [key,version] of Object.entries(matrix))assert.ok(bridge.includes('"'+key+'":"'+version+'"'));
  assert.deepEqual(config.updates,{enabled:false});
  for(const value of [0,1,2,3])assert.doesNotThrow(()=>checkSchema(value));
  for(const value of [4,-1,undefined,NaN,3.5])assert.throws(()=>checkSchema(value),error=>error.code==='SCHEMA_INCOMPATIBLE');
});

test('new runtime rejects undeclared, mismatched or wrong-schema manual updates before fetch',async()=>{
  let downloads=0;
  const attempts=[
    {},{runtimeVersion:'2.17.0',extra:{cixuCompatibility:matrix}},
    {runtimeVersion:RUNTIME,extra:{expoClient:{extra:{cixuCompatibility:{...matrix,learnerSchema:4}}}}},
  ];
  for(const manifest of attempts){
    assert.equal(acceptsManifest(manifest,RUNTIME),false);
    await assert.rejects(checkManually({runtimeVersion:RUNTIME,checkForUpdateAsync:async()=>({isAvailable:true,manifest}),fetchUpdateAsync:async()=>{downloads++;return {isNew:true};}}),/不兼容/);
  }
  assert.equal(downloads,0);
  const manifest={runtimeVersion:RUNTIME,extra:{expoClient:{extra:{cixuCompatibility:matrix}}}};
  assert.equal(await checkManually({runtimeVersion:RUNTIME,checkForUpdateAsync:async()=>({isAvailable:true,manifest}),fetchUpdateAsync:async()=>{downloads++;return {isNew:true};}}),'ready');
  assert.equal(downloads,1);
});

test('installed IPA version remains independent from JS feature version and runtime label',()=>{
  const active={runtimeVersion:RUNTIME,isEnabled:true,isEmbeddedLaunch:false,createdAt:new Date('2026-12-31T16:01:02Z')};
  assert.deepEqual(runningVersion(active,false,'2.18.0',{installed:'2.17.1',build:'6'}),{installed:'2.17.1',update:'20270101.000102'});
  assert.equal(runningVersion(active,false,'2.18.0').installed,'未知');
});
