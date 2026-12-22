const test=require('node:test');
const assert=require('node:assert/strict');
const {checkManually,runningVersion,updateStatus}=require('../src/updatePolicy');

test('community builds never connect to a private Expo project',async()=>{
  const config=require('../app.json').expo;
  assert.equal(config.owner,undefined);
  assert.equal(config.extra?.eas?.projectId,undefined);
  assert.deepEqual(config.updates,{enabled:false});
  const {setUpdatesConfigAsync}=require('@expo/config-plugins/build/ios/Updates.js');
  const native=await setUpdatesConfigAsync(require('node:path').resolve(__dirname,'..'),
    config,{},require('expo-updates/package.json').version);
  assert.equal(native.EXUpdatesEnabled,false);
  assert.equal(native.EXUpdatesURL,undefined);
  assert.equal(native.EXUpdatesRequestHeaders,undefined);
});

test('no update does not request a download',async()=>{
  const api={checkForUpdateAsync:async()=>({isAvailable:false})};
  assert.equal(await checkManually(api),'current');
});

test('two taps use one check and one fetch, with no automatic restart',async()=>{
  let checks=0,downloads=0;
  const api={
    async checkForUpdateAsync(){checks++;return {isAvailable:true};},
    async fetchUpdateAsync(){downloads++;return {isNew:true};},
  };
  assert.deepEqual(await Promise.all([checkManually(api),checkManually(api)]),['ready','ready']);
  assert.equal(checks,1);assert.equal(downloads,1);
});

test('a failed request releases the lock and a rollback is staged',async()=>{
  await assert.rejects(checkManually({async checkForUpdateAsync(){throw Error('offline');}}),/offline/);
  const rollback=async()=>({isRollBackToEmbedded:true});
  assert.equal(await checkManually({checkForUpdateAsync:rollback,fetchUpdateAsync:rollback}),'ready');
});

test('native download status and pending reload take priority',()=>{
  assert.equal(updateStatus({isStartupProcedureRunning:true},'idle'),'checking');
  assert.equal(updateStatus({isDownloading:true},'checking'),'downloading');
  assert.equal(updateStatus({isUpdatePending:true},'failed'),'ready');
  assert.equal(updateStatus({isUpdatePending:true},'restarting'),'restarting');
});

test('running update number follows Beijing release time, retaining the installed runtime',()=>{
  const active={isEnabled:true,isEmbeddedLaunch:false,runtimeVersion:'2.14.0',
    createdAt:new Date('2026-12-31T16:01:02.433Z'),updateId:'01234567-89ab-cdef-0123-456789abcdef'};
  const project='2.16.0';
  const version={installed:'2.14.0',update:'20270101.000102'};
  assert.deepEqual(runningVersion(active,false,project),version);
  for (const status of [{isChecking:true},{isDownloading:true},{isUpdatePending:true},{isRestarting:true}]) {
    const next={...active,...status,downloadedUpdate:{createdAt:new Date('2027-01-02T12:34:56Z')}};
    assert.deepEqual(runningVersion(next,false,project),version);
  }
  assert.deepEqual(runningVersion({...active,createdAt:new Date('2027-01-02T12:34:56Z')},false,project),
    {installed:'2.14.0',update:'20270102.203456'});
});

test('embedded, disabled and development launches never display a downloaded release number',()=>{
  const api={isEmbeddedLaunch:true,isEnabled:true,runtimeVersion:'2.15.0',createdAt:new Date(),updateId:'01234567-89ab-cdef-0123-456789abcdef'};
  assert.deepEqual(runningVersion(api,false,'2.16.0'),{installed:'2.15.0',update:'内置版'});
  assert.deepEqual(runningVersion({...api,isEnabled:false,isEmbeddedLaunch:false,runtimeVersion:null},false,'2.16.0'),
    {installed:'2.16.0',update:'内置版'});
  assert.deepEqual(runningVersion(api,true,'2.16.0'),{installed:'2.16.0',update:'开发版'});
});

test('missing or invalid launch time falls back to the update ID suffix',()=>{
  const api={runtimeVersion:'2.15.0',createdAt:null,updateId:'01234567-89ab-cdef-0123-456789abcdef'};
  assert.equal(runningVersion(api,false,'2.16.0').update,'ID 89ABCDEF');
  assert.equal(runningVersion({...api,createdAt:new Date(NaN)},false,'2.16.0').update,'ID 89ABCDEF');
  assert.equal(runningVersion({...api,updateId:null},false,'2.16.0').update,'版本未知');
});
