"use strict";
const {test}=require('node:test'), assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const base=join(__dirname,'../modules/cixu-widgets/ios');
test('PR models match bundled SHA256 manifests and legacy mapping',()=>{
 for(const kind of ['Voice','Meaning']){
   const folder=join(base,kind), manifest=JSON.parse(readFileSync(join(folder,'integrity.json')));
   for(const [name,hash] of Object.entries(manifest.files)){
     assert.equal(createHash('sha256').update(readFileSync(join(folder,name))).digest('hex'),hash);
   }
 }
 const folder=join(base,'Meaning'), index=readFileSync(join(folder,'meaning.bin'));
 const map=JSON.parse(readFileSync(join(folder,'rank-words.json')));
 assert.equal(index.readUInt32LE(),0x314d5843);
 assert.equal(index.readInt32LE(4),map.edition);
 const count=index.readInt32LE(16);assert.equal(Object.keys(map.words).length,count);
 for(let i=0;i<count;i++){assert.equal(typeof map.words[String(index.readInt32LE(32+i*4))],'string');}
});
test('voice transcription composes valid source model signs',async()=>{
 const {read,signs}=require('../src/transcription');
 const sample=await read('hello world',async w=>({hello:'həˈləʊ',world:'wɜːld'}[w]||''));
 const input=signs(sample);assert.ok(input.length>4);assert.ok(input.every(n=>Number.isInteger(n)&&n>=0&&n<=255));
 assert.equal(await read('nonexistent',async()=>''),null);
});
