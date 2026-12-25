'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {generateKeyPairSync,sign,verify,createHash}=require('node:crypto');
const {createModelDownloadService}=require('../src/modelDownloadService');
const {parseManifest}=require('../src/modelDownloadPolicy');

// Actual downloader + parser with in-memory transport and native boundary
// simulator. Ed25519 signs raw bytes here; this does not execute CryptoKit,
// Core ML compilation, the iOS filesystem, or a real network download.
function signedFixture(){
  const keys=generateKeyPairSync('ed25519');
  const source=new Map([
    ['Text.mlmodelc/coremldata.bin',Buffer.from('synthetic model data, text')],
    ['Sound.mlmodelc/coremldata.bin',Buffer.from('synthetic model data, sound')],
    ['integrity.json',Buffer.from('synthetic metadata')]
  ]);
  const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
  const manifest={kind:'voice',version:'test-v2',apiVersion:1,files:[...source].map(([path,bytes],i)=>({
    path,url:'https://models.example.org/asset-'+i,size:bytes.length,sha256:digest(bytes)
  }))};
  const json=JSON.stringify(manifest),signature=sign(null,Buffer.from(json),keys.privateKey).toString('base64');
  const disk=new Map(),network=new Map(manifest.files.map(f=>[f.url,Buffer.from(source.get(f.path))]));
  const requests=[],progress=[],choices=[];
  const status={key:true,free:1e9,smoke:true,active:'preinstalled',attempts:0};
  const stage='cache:///CixuStage-voice-test-v2/';
  const authenticate=(raw,sig)=>status.key&&verify(null,Buffer.from(raw),keys.publicKey,Buffer.from(sig,'base64'));
  const match=(raw,sig,path)=>{
    if(!authenticate(raw,sig))return false;
    const f=parseManifest(raw).files.find(f=>f.path===path),bytes=disk.get(stage+path);
    return !!(f&&Buffer.isBuffer(bytes)&&bytes.length===f.size&&digest(bytes)===f.sha256);
  };
  const manager={enabled:async()=>status.key,validate:async(raw,sig)=>authenticate(raw,sig),
    checkFile:async(raw,sig,path)=>match(raw,sig,path),
    install:async(raw,sig)=>{
      status.attempts++;
      const candidate=parseManifest(raw);
      if(!authenticate(raw,sig)||!candidate.files.every(f=>match(raw,sig,f.path))||!status.smoke)return false;
      status.active=candidate.version;choices.push(candidate.version);return true;
    },
    select:async(kind,version)=>{if(kind!=='voice'||!['preinstalled',manifest.version].includes(version))return false;status.active=version;return true;}
  };
  const fs={cacheDirectory:'cache:///',getInfoAsync:async path=>({exists:disk.has(path)}),
    readAsStringAsync:async path=>disk.get(path),
    writeAsStringAsync:async(path,value)=>disk.set(path,value),makeDirectoryAsync:async()=>{},
    getFreeDiskStorageAsync:async()=>status.free,deleteAsync:async path=>disk.delete(path),
    createDownloadResumable(url,dest,options,callback){
      assert.equal(options.sessionType,1);requests.push(url);
      const download=async()=>{const bytes=network.get(url);assert.ok(bytes);disk.set(dest,bytes);
        callback({totalBytesWritten:bytes.length,totalBytesExpectedToWrite:bytes.length});
        return {status:200};};
      return {downloadAsync:download,resumeAsync:download,cancelAsync:async()=>{}};
    }
  };
  const service=createModelDownloadService({manager,fs});
  const install=()=>service.install(json,signature,p=>progress.push(p));
  return {service,source,manifest,json,signature,disk,network,requests,progress,choices,status,stage,install};
}

test('signed model flow rejects missing publisher, altered raw JSON, wrong signature and insufficient disk before transfer',async()=>{
  const f=signedFixture(),{status,service,json,signature}=f;
  status.key=false;await assert.rejects(f.install(),/签名或发布者公钥/);
  status.key=true;await assert.rejects(service.install(json+'\n',signature),/签名或发布者公钥/);
  const wrong=Buffer.from(signature,'base64');wrong[0]^=1;
  await assert.rejects(service.install(json,wrong.toString('base64')),/签名或发布者公钥/);
  status.free=1;await assert.rejects(f.install(),/可用空间不足/);
  assert.equal(f.requests.length,0);assert.equal(status.attempts,0);assert.equal(status.active,'preinstalled');
});

test('signed manifest does not authorize altered bytes; verified partial retry survives failed smoke and switches atomically',async()=>{
  const f=signedFixture(),{status,manifest,disk,stage,network,requests,progress}=f,[first,second,third]=manifest.files;
  // Deliberately use same-length corrupted bytes so size alone cannot pass.
  const tampered=Buffer.from(network.get(second.url));tampered[0]^=1;network.set(second.url,tampered);
  await assert.rejects(f.install(),/文件验证失败/);
  assert.deepEqual(requests,[first.url,second.url]);assert.ok(disk.has(stage+first.path));assert.equal(disk.has(stage+second.path),false);
  assert.equal(status.active,'preinstalled');assert.equal(status.attempts,0);
  network.set(second.url,f.source.get(second.path));
  status.smoke=false;assert.equal(await f.install(),false);
  assert.deepEqual(requests,[first.url,second.url,second.url,third.url]);
  assert.equal(status.active,'preinstalled');assert.equal(status.attempts,1);assert.equal(f.choices.length,0);
  status.smoke=true;progress.length=0;assert.equal(await f.install(),true);
  const total=manifest.files.reduce((sum,file)=>sum+file.size,0);
  assert.deepEqual(progress,[{received:total,total,path:''}]);
  assert.equal(requests.length,4);assert.deepEqual(f.choices,[manifest.version]);assert.equal(status.active,manifest.version);
  assert.equal(await f.service.select('voice','preinstalled'),true);assert.equal(status.active,'preinstalled');
});
