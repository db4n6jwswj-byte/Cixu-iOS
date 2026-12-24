'use strict';

const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const {gunzipSync,crc32}=require('node:zlib');
const {readFileSync,statSync}=require('node:fs');
const Module=require('node:module');
const {libraryIndex}=require('../src/libraryData');

const db=new DatabaseSync(require.resolve('../assets/dictionary.db'),{readOnly:true});
after(()=>db.close());
const folder=require('node:path').join(__dirname,'../modules/cixu-widgets/ios/Meaning/');
const manifest=JSON.parse(db.prepare('SELECT manifest FROM catalog').get().manifest);
const page=db.prepare('SELECT payload FROM pages WHERE name=?');
const rankOf=word=>db.prepare('SELECT rank FROM words WHERE word=?').get(word).rank;
const words=cards=>cards.map(card=>card.word);

// The app's own code with another file in place of one or two of its own.
function load(file,replace) {
  const original=Module._load, name=require.resolve(file);
  delete require.cache[name];
  Module._load=function(request,...args) {
    return request in replace ? replace[request] : original.call(this,request,...args);
  };
  try { return require(name); }
  finally { Module._load=original; delete require.cache[name]; }
}
const dictionary=nearest=>load('../src/dictionary',{'./meaning':{nearest,prepare:async()=>!!nearest},'./dictionaryDb':{openDictionary:async()=>({
  manifest,read:async name=>JSON.parse(gunzipSync(page.get(name).payload).toString('utf8')),all:async(sql,params)=>db.prepare(sql).all(...params),
})}});
// What the model could answer: a word and how close it comes. A word that the
// search asks about and that is not in the list is far away.
const model=known=>async(text,limit,others=[])=>new Map([
  ...others.map(rank=>[rank,{place:0,value:.1}]),...Object.entries(known).map(([word,value])=>[rankOf(word),{place:0,value}]),
]);

test('the rows of numbers belong to this edition of the dictionary',()=>{
  const file=readFileSync(folder+'meaning.bin'), {edition}=require('../assets/meaning.json');
  const rows=db.prepare('SELECT rank, word, senses FROM words ORDER BY rank').all();
  const [magic,made,width,meanings,count,pairs]=Array.from({length:6},(_,i)=>file.readInt32LE(i*4));
  assert.equal(magic,0x314d5843);
  assert.equal(made,edition);
  assert.equal(edition,crc32(rows.map(row=>[row.rank,row.word,row.senses].join('\t')).join('\n'))&0x7fffffff,'run scripts/build-meaning.py again');
  assert.equal(count,rows.length);
  assert.equal(file.length,32+count*4+(count+1)*4+pairs*4+count*4+(meanings+count)*width/2);
  const starts=32+count*4, senses=rows.map(row=>row.senses.slice(1,-1).split(';').filter(Boolean).length);
  rows.forEach((row,i)=>{
    assert.equal(file.readInt32LE(32+i*4),row.rank);
    assert.equal(file.readInt32LE(starts+(i+1)*4)-file.readInt32LE(starts+i*4),senses[i],row.word);
  });
  const characters=Array.from(readFileSync(folder+'characters.txt','utf8'));
  assert.equal(new Set(characters).size,characters.length);
  for (const c of '抠门社恐熬夜橘子a1') assert.ok(characters.includes(c),c);
  assert.ok(statSync(folder+'Meaning.mlmodelc/weights/weight.bin').size>5e6);
});

test('a word that nobody wrote into the dictionary finds what it means',async()=>{
  const {search}=dictionary(model({stingy:.62,miserly:.6,thrift:.5,door:.2}));
  const found=words(await search('抠搜'));
  assert.deepEqual(found.slice(0,3),['stingy','miserly','thrift']);
  assert.ok(!found.includes('door'));
  assert.deepEqual(await dictionary(null).search('抠搜'),[]);
});

test('common expressions lead with full entries even when the model misses them',async()=>{
  // The device model scored hello below the threshold for 你好.
  const {search,lookup,notebookEntry}=dictionary(model({hello:.376,hi:.287,condition:.43,'good day':.461}));
  const matches=await search('你好');
  assert.deepEqual(words(matches.slice(0,2)),['hello','hi']);
  assert.ok(!words(matches).includes('condition'));
  assert.ok(!words(matches).includes('good luck'));
  assert.ok(words(await search('加油')).includes('gas station'));
  assert.ok(words(matches).includes('good day'));
  assert.equal(words(matches).filter(word=>word==='hello').length,1);
  const [first]=await search('  你好！ ',[],1);
  assert.equal(first.word,'hello');
  assert.match(first.meaning,/你好.*喂/);
  assert.ok(first.phonetic);
  assert.equal(first.meaning,(await lookup('Hello')).meaning);
  assert.equal(first.meaning,(await notebookEntry(first)).meaning);
  assert.match((await search('hell')).find(card=>card.word==='hello').meaning,/你好/);
  assert.equal((await search('祝你好运'))[0].word,'good luck');
});

test('everyday translations also work offline without semantic search',async()=>{
  const {search}=dictionary(null);
  for (const [query,word] of [
    ['你好','hello'],['您好','hello'],['嗨','hi'],['你好吗？','how are you'],
    ['谢谢','thank you'],['谢谢你！','thank you'],['再见','goodbye'],['拜拜','bye'],
    ['早上好','good morning'],['晚安','good night'],['对不起','sorry'],['不客气',"you're welcome"],
  ]) {
    const [first]=await search(query,[],1);
    assert.equal(first?.word.toLowerCase(),word,query);
  }
  assert.deepEqual(words((await search('谢谢')).slice(0,2)),['thank you','thanks']);
  assert.deepEqual(words((await search('再见')).slice(0,3)),['goodbye','bye','see you']);
});

test('old personal cards keep their text and deck when matched by translation',async()=>{
  const {search,searchLocal}=dictionary(null);
  const hello={id:'1',word:'Hello',meaning:'喂（接电话）',deck:'我的'};
  const hi={id:'2',word:'hi',meaning:'喂',deck:'其他'};
  const cards=[hi,hello];
  assert.deepEqual(searchLocal('你好',cards),[hello,hi]);
  const results=await search('你好',cards);
  assert.equal(results[0],hello);
  assert.equal(results[1],hi);
  assert.equal(results.filter(card=>card.word.toLowerCase()==='hello').length,1);
  assert.equal(hello.meaning,'喂（接电话）');
  assert.deepEqual(libraryIndex(cards,'我的')('all','你好',new Map([['hello',.376]])),[hello]);
  assert.deepEqual(libraryIndex(cards,'其他')('all','你好！'),[hi]);
  assert.deepEqual(libraryIndex(cards,'我的')('all','祝你好运'),[]);
});

test('what is called exactly like this stays first, and similar characters alone do not count',async()=>{
  const {search}=dictionary(model({orange:.6,tangerine:.58,citrus:.5,silent:.61}));
  const found=words(await search('橘子'));
  assert.ok(found.indexOf('orange')<2&&found.indexOf('tangerine')<3,found.slice(0,4).join());
  assert.ok(found.indexOf('citrus')>0);
  const quiet=words(await dictionary(model({taciturn:.6,reticent:.58})).search('不爱说话'));
  assert.deepEqual(quiet.slice(0,2),['taciturn','reticent']);
});

test('a word of my own list keeps its meaning and is not shown twice',async()=>{
  const mine={id:'1',word:'stingy',meaning:'adj. 小气的（我自己写的）',deck:'我的',progress:null};
  const found=await dictionary(model({stingy:.62,miserly:.6})).search('抠门',[mine]);
  assert.equal(found[0],mine);
  assert.equal(words(found).filter(word=>word==='stingy').length,1);
});

test('without the model, or when it fails, the characters decide',async()=>{
  const plain=words(await dictionary(null).search('橘子'));
  assert.ok(plain.includes('orange')&&plain.includes('tangerine'));
  assert.deepEqual(words(await dictionary(async()=>{throw Error('no memory');}).search('橘子')),plain);
  assert.deepEqual(words(await dictionary(async()=>null).search('橘子')),plain);
  assert.equal(await dictionary(null).related('橘子'),null);
});

test('the lists of the library show what means the same',async()=>{
  const {related}=dictionary(model({stingy:.62,miserly:.6,thrift:.5,door:.2}));
  const close=await related('抠门');
  assert.equal(close.get('stingy'),.62);
  const cards=[['door','n. 门'],['thrift','n. 节俭'],['stingy','adj. 小气的'],['handle','n. 门把手']].map(([word,meaning],i)=>({id:String(i),word,meaning,deck:'a'}));
  const select=libraryIndex(cards,'a');
  assert.deepEqual(words(select('all','抠门',close)),['stingy','thrift']);
  assert.deepEqual(select('all','抠门'),[]);
  // As soon as the closest are known, 门 alone does not lead to the top.
  assert.deepEqual(words(select('all','节俭',new Map([['stingy',.5],['thrift',.7]]))),['thrift']);
  assert.deepEqual(words(select('all','节俭',new Map([['stingy',.6],['thrift',.7]]))),['thrift','stingy']);
});

test('an app or a dictionary of another edition does without the model',async()=>{
  const {edition}=require('../assets/meaning.json');
  const app=native=>load('../src/meaning.native.js',{expo:{requireOptionalNativeModule:()=>native}});
  assert.equal(app(null).nearest,null);
  assert.equal(await app(null).prepare(),false);
  const answers=[7,2,.5,9,0,.25];
  const fits=app({prepare:async()=>edition,nearest:async()=>answers});
  assert.deepEqual([...await fits.nearest('好',2)],[[7,{place:2,value:.5}],[9,{place:0,value:.25}]]);
  assert.equal(await app({prepare:async()=>edition+1,nearest:async()=>answers}).nearest('好',2),null);
  assert.equal(await app({prepare:async()=>{throw Error('damaged');},nearest:async()=>answers}).nearest('好',2),null);
});
