'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {parseManifest}=require('../src/modelDownloadPolicy');
const {createModelDownloads}=require('../src/modelDownloads');
const file=(path='Text.mlmodelc/coremldata.bin')=>({path,url:'https://models.example.org/m.bin',size:1024,sha256:'b'.repeat(64)});
const manifest=(files=[file()])=>({kind:'voice',version:'v1',apiVersion:1,files});
test('download policy bounds paths, totals, duplicate files and HTTPS URLs',()=>{
  assert.equal(parseManifest(JSON.stringify(manifest())).total,1024);
  for(const f of [file('../escape'),file('/tmp/test'),file('Text.mlmodelc/../bad'),file('Text.mlmodelc//x'),
    {...file(),url:'http://example.org/file'}, {...file(),url:'https://a:b@example.org/x'}, {...file(),size:0},
    {...file(),size:512*1024*1024+1},{...file(),sha256:'bad'}]) {
    assert.throws(()=>parseManifest(JSON.stringify(manifest([f]))));
  }
  assert.throws(()=>parseManifest(JSON.stringify(manifest([file(),file()]))));
  for(const files of [[file('integrity.json/x')],[file('Text.mlmodelc')],
    [file('Text.mlmodelc/p'),file('Text.mlmodelc/P/x')],[file('Text.mlmodelc/P/x'),file('Text.mlmodelc/p')]]){
    assert.throws(()=>parseManifest(JSON.stringify(manifest(files))));
  }
  assert.throws(()=>parseManifest(JSON.stringify(manifest([{...file(),size:512*1024*1024},file('Sound.mlmodelc/test.bin')]))));
  assert.throws(()=>parseManifest(JSON.stringify({...manifest(),version:'active'})));
});
test('unsupported platform refuses all model installation or selection without side effects',async()=>{
  const api=createModelDownloads();
  assert.equal(await api.enabled(),false);
  await assert.rejects(api.install(),/不支持/);
  assert.equal(await api.select(),false);
  assert.deepEqual(await api.versions(),[]);
});
