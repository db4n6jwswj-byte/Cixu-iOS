'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),zlib=require('node:zlib');
const {attach,buildPacks,dictionaries}=require('../scripts/resource-packs.cjs');
const {unpack}=require('../src/readResource');
const {resourceChanges,appliedDiff}=require('../src/updatePolicy');
const root=path.resolve(__dirname,'..');
test('compressed release dictionaries preserve every spelling, sense and voice offset',()=>{
  const files=buildPacks(root);
  assert.equal(files.size,dictionaries.length);
  let packed=0,plain=0;
  for(const [source,proxy] of files){
    const raw=fs.readFileSync(source);
    const data=fs.readFileSync(proxy.replace(/\.js$/,'.db'));
    assert.deepEqual(unpack(data,raw.length),JSON.parse(raw.toString('utf8')));
    assert.deepEqual(zlib.gzipSync(raw,{level:9}),data);
    assert.throws(()=>unpack(data.subarray(0,-1),raw.length));
    packed+=data.length;plain+=raw.length;
  }
  assert.ok(packed<plain*.6);
});
test('only production iOS supplementary resources use the asset loader',()=>{
  const fallback=()=>({type:'sourceFile',filePath:'original'});
  const config={resolver:{resolveRequest:fallback}};
  attach(config,root);
  const resolve=(file,platform='ios',dev=false)=>config.resolver.resolveRequest(
    {originModulePath:path.join(root,'src','dictionary.js'),dev},'../assets/'+file+'.json',platform).filePath;
  assert.match(resolve('examples'),/pack-examples\.js$/);
  assert.equal(resolve('examples','ios',true),'original');
  assert.equal(resolve('examples','web'),'original');
  assert.equal(resolve('book'),'original');
  assert.equal(resolve('reading-edition'),'original');
});
test('resource deltas count unique content and never confuse a different patch with the active update',()=>{
  const a={assets:[{hash:'a'},{hash:'b'}]};
  assert.deepEqual(resourceChanges(a,{assets:[{hash:'b'},{hash:'c'},{hash:'c'}]}),{changed:1,unchanged:1});
  assert.deepEqual(resourceChanges(a,a),{changed:0,unchanged:2});
  assert.equal(resourceChanges(a,{}),null);
  assert.equal(resourceChanges(a,{assets:[{}]}),null);
  const logs=[{updateId:'AA',message:'Applied diff for asset xyz'}];
  assert.ok(appliedDiff(logs,'aa'));
  assert.equal(appliedDiff(logs,'bb'),false);
  assert.equal(appliedDiff([{updateId:'aa',message:'Error applying diff'}],'aa'),false);
});
