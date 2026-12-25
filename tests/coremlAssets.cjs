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

test('fork pronunciation rules support abbreviations, heteronyms and optional undisplayed guesses',async()=>{
 const {read,signs,shown,inWords}=require('../src/transcription');
 const {voicePhonetic}=require('../src/voicePhonetic');
 const sounds={she:'ʃi',had:'hæd',it:'ɪt',twice:'twaɪs',read:'riːd',they:'ðeɪ',record:'ˈrekɔːd',the:'ðə',footsteps:'ˈfʊtsteps',he:'hi',broke:'brəʊk'};
 const find=async word=>sounds[word]||'';
 const from=async(text,word)=>(await read(text,find)).find(item=>item.word===word).sound;
 assert.equal(await from('She had read it twice.','read'),'red');
 assert.equal(await from('They record the footsteps.','record'),'rɪˈkɔːd');
 assert.equal(await from('He broke the record.','record'),'ˈrekɔːd');
 assert.match(inWords('at 9 a.m. and 10°C').replace(/\s+/g,' '),/nine a-m and ten degrees celsius/);
 assert.equal(await read('Siminoff',find),null);
 const guessed=await read('Siminoff',find,{guessUnknown:true});
 assert.equal(guessed[0].unsure,true);assert.equal(shown(guessed),'');assert.ok(signs(guessed).length>4);
 assert.equal(await read('read 中文',find,{guessUnknown:true}),null);
 assert.equal(voicePhonetic('empathy',''),'ˈempəθi');
 assert.deepEqual(signs([{sound:'ˈteɪbl',light:false,stop:''}]),[1,0,32,0,120,0,164,0,15,0,59,0,24,0,10,0,2]);
});
