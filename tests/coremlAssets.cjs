"use strict";
const {test}=require('node:test'), assert=require('node:assert/strict');
const {readFileSync,existsSync,mkdtempSync,mkdirSync,writeFileSync,cpSync,rmSync}=require('node:fs');
const {join}=require('node:path');
const os=require('node:os');
const {verify}=require('../scripts/verify-native-models.cjs');
const {createHash}=require('node:crypto');
const base=join(__dirname,'../modules/cixu-widgets/ios');
test('PR models match bundled SHA256 manifests and legacy mapping',()=>{
 for(const kind of ['Voice','Meaning']){
   const folder=join(base,kind);
   // Optional privately provided Voice assets are checked if present; the
   // clean distributed source intentionally need not contain them.
   if(kind==='Voice'&&!existsSync(folder))continue;
   const manifest=JSON.parse(readFileSync(join(folder,'integrity.json')));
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


test('archive validator detects flattened/incomplete bundle and stale optional weights without inference',()=>{
 const root=mkdtempSync(join(os.tmpdir(),'cixu-model-qa-'));
 try{
  const source=join(root,'src'),app=join(root,'App.app');mkdirSync(source);mkdirSync(app);
  // A tiny fixture models real bundle layout, not actual Core ML prediction.
  const folder=join(source,'Meaning'),bundle=join(app,'CixuMeaning.bundle');mkdirSync(join(folder,'Meaning.mlmodelc'),{recursive:true});
  const paths=['Meaning.mlmodelc/coremldata.bin','meaning.bin','rank-words.json','characters.txt'],files={};
  for(const key of paths){writeFileSync(join(folder,key),key);files[key]=createHash('sha256').update(key).digest('hex');}
  writeFileSync(join(folder,'integrity.json'),JSON.stringify({source:'fixture',files}));cpSync(folder,bundle,{recursive:true});
  assert.deepEqual(verify(source,app),[{kind:'Meaning',included:true,files:4},{kind:'Voice',included:false}]);
  mkdirSync(join(app,'CixuVoice.bundle'));
  assert.throws(()=>verify(source,app),/stale Voice/);rmSync(join(app,'CixuVoice.bundle'),{recursive:true});
  rmSync(join(bundle,'Meaning.mlmodelc'),{recursive:true});
  assert.throws(()=>verify(source,app));
 }finally{rmSync(root,{recursive:true,force:true});}
 const provided=verify(base);assert.equal(provided.find(x=>x.kind==='Meaning').included,true);
 const notices=require('../assets/notices.json');assert.match(notices.coremlMeaning,/Copyright \(c\) 2022 staoxiao/);assert.match(notices.coremlVoice,/不分发这两份权重/);
 assert.match(readFileSync(join(base,'CixuWidgetBridge.podspec'),'utf8'),/File\.file\?\(File\.join\(voice_root, 'integrity\.json'\)\)/);
});


test('signed quantities, temperature and arithmetic are not silently read as positive values',()=>{
 const {inWords}=require('../src/transcription');
 const words=text=>inWords(text).replace(/\s+/g,' ').trim();
 assert.match(words('It was -5°C.'),/minus five degrees celsius/);
 assert.match(words('It was −5°C.'),/minus five degrees celsius/);
 assert.match(words('pH changed from -0.2 to +0.5'),/minus zero point two to plus zero point five/);
 assert.match(words('5 + 3 = 8'),/five plus three equals eight/);
 assert.match(words('5 - 3 = 2'),/five minus three equals two/);
 assert.match(words('5-3=2'),/five minus three equals two/);
 assert.match(words('5–7 years, well-known and co-worker'),/five to seven years, well-known and co-worker/);
 assert.match(words('Part X'),/Part ten/);
});
