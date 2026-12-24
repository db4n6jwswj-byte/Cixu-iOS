'use strict';

const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const {gunzipSync}=require('node:zlib');
const Module=require('node:module');
const {phraseKey,phraseKeys}=require('../src/phrases');
const {slips}=require('../src/fuzzy');
const {phraseExact}=require('../src/phraseGuide');

// Exercise the same read-only compressed pages as the app. No additional
// native SQL tables, development builds or network service are required.
const db=new DatabaseSync(require.resolve('../assets/dictionary.db'),{readOnly:true});
after(()=>db.close());
const manifest=JSON.parse(db.prepare('SELECT manifest FROM catalog').get().manifest);
const fetch=db.prepare('SELECT payload FROM pages WHERE name=?');
const original=Module._load;
function loadDictionary() {
  Module._load=function(request,...args) {
    if (request==='./dictionaryDb') return {openDictionary:async()=>({
      manifest,read:async key=>JSON.parse(gunzipSync(fetch.get(key).payload).toString('utf8')),
    })};
    return original.call(this,request,...args);
  };
  try { return require('../src/dictionary'); }
  finally { Module._load=original; }
}
const {lookup,search,searchLocal,searchTerm,notebookEntry,concealedMatch}=loadDictionary();
const {cards}=require('../src/model').initialState();

test('one-row submissions and longer lists rank precise reverse matches before incidental Chinese substrings',async()=>{
  for(const [term,word] of Object.entries({雪:'snow',火:'fire',书:'book',水:'water',爱:'love',树:'tree'})){
    for(const limit of [1,31,61]){
      assert.equal((await search(term,cards,limit))[0]?.word,word,term+' '+limit);
    }
  }
});

test('copying quoted or full-width words works without rewriting literal notebook entries or abbreviations',async()=>{
  for(const [query,word] of Object.entries({
    '“Ｈｅｌｌｏ！”':'hello','‘hello’.':'hello','【你 好】':'hello','hello。':'hello',
    'ｃａｎ＇ｔ.':"can't",'“give  up!”':'give up','「雪」':'snow','U.S.':'U.S.','i.e.':'i.e.',
  })){
    const [hit]=await search(query,cards,1);
    assert.equal(hit?.word,word,query);
    assert.equal((await notebookEntry(hit,cards)).word,word,query);
  }
  const literal={id:'literal',word:'Hello!',meaning:'专用词条',deck:'我的词库'};
  const mine={id:'mine',word:'hello',meaning:'我的注释',deck:'我的词库'};
  assert.equal((await search('Hello!',[mine,literal],1))[0],literal);
  assert.equal(searchLocal('“hello!”',[mine],1)[0],mine);
  assert.equal(searchTerm("workers’"),"workers'");
  assert.equal(searchTerm('look\tforward　 to'),'look forward to');
  assert.equal(searchTerm('e-mail'),'e-mail');
  assert.equal(searchTerm('C++'),'c++');
});

test('corrected English words precede obscure prefixes, preserving exact and common hits',async()=>{
  assert.ok(slips('recieve','receive',1)<slips('recieve','relieve',1));
  assert.equal(slips('cat','dog',1),Infinity);
  for (const [asked,word] of Object.entries({
    recieve:'receive',enviroment:'environment',fotography:'photography',definately:'definitely',
    tommorow:'tomorrow',nowledge:'knowledge',seperate:'separate',beatiful:'beautiful',
    witeness:'witness',slayed:'slay',
  })) {
    const rows=await search(asked,cards);
    assert.ok(rows.slice(0,3).some(row=>row.word===word),asked);
    assert.equal((await search(asked,cards,1))[0].word,rows[0].word);
  }
  assert.deepEqual((await search('hell',cards,2)).map(row=>row.word),['hell','hello']);
  assert.deepEqual((await search('believed',cards,2)).map(row=>row.word),['believed','believe']);
  assert.equal(await lookup('enviornment',cards),null);
  assert.ok(concealedMatch('witnessed','witness'));
});

test('inflected, separated and misspelt phrases open and save their own bilingual entry',async()=>{
  for (const [asked,word] of Object.entries({
    'Lies in':'lie in','lying in':'lie in','cut me some slack':'cut sb some slack',
    'spilling the tea':'spill the tea','gave up':'give up','whats up':"what's up",
    'he kicked the bucket':'kick the bucket','in long run':'in the long run',
    'turn the lights off':'turn off','took it for granted':'take it for granted',
    'you win some you lose some':'you win some, you lose some','dont mention it':"don't mention it",
    'getting on my nerves':"get on sb's nerves",'loking forward to':'look forward to',
    'taken into consideration':'take into consideration',
  })) {
    const rows=await search(asked,cards);
    const first=rows[0];
    assert.equal(first?.word,word,asked);
    assert.equal(rows.filter(row=>row.word===word).length,1,asked);
    const full=await lookup(word,cards);
    assert.equal(first.meaning,full.meaning,asked);
    assert.match(first.meaning,/[\u3400-\u9fff]/);
    const saved=await notebookEntry(first,cards);
    assert.equal(saved.word,word,asked);
    assert.equal(saved.meaning,first.meaning,asked);
  }
  assert.match((await lookup('lie in')).meaning,/在于/);
  assert.match((await lookup('give up')).meaning,/放弃/);
  assert.equal((await search('睡懒觉',cards))[0].word,'lie in');
  assert.equal(phraseExact('gave up'),null);
});

test('concurrent corrections use the original deck and keep existing definitions unchanged',async()=>{
  const entry=(word,id)=>Object.freeze({id,word,deck:'我的词库',meaning:'我的笔记 '+id});
  const a=entry('lie in','a'),b=entry('lie in','b'),own=entry('receive','c'),literal=entry('recieve','d');
  const [first,second,third,fourth]=await Promise.all([
    search('lies in',[a]),search('lies in',[b]),search('recieve',[own]),search('recieve',[own,literal]),
  ]);
  assert.equal(first[0],a);
  assert.equal(second[0],b);
  assert.equal(third[0],own);
  assert.equal(fourth[0],literal);
  assert.equal((await lookup('lie in',[a])).meaning,'我的笔记 a');
  assert.equal(await notebookEntry(first[0],[a]),a);
});

test('missing slang headwords work offline, and existing ordinary meanings take precedence',async()=>{
  const user={word:'rizz',meaning:'我的解释',deck:'笔记',id:'keep'};
  for(const [word,expected] of [['rizz',/魅力/],['doomscrolling',/负面新闻/],['slay',/杀害/],['ate',/过去式/]]) {
    const [hit]=await search(word,cards);
    assert.equal(hit.word,word);
    assert.match(hit.meaning,expected);
    assert.equal(hit.meaning,(await lookup(word,cards)).meaning);
  }
  assert.equal((await search('rizz',[user]))[0],user);
  assert.equal((await lookup('rizz',[user])).meaning,'我的解释');
});

test('phrase variants are bounded, and unrelated inputs do not produce invented entries',async()=>{
  assert.ok(phraseKeys('lies in').keys.includes(phraseKey('lie in')));
  assert.equal(phraseKeys('turn the lights off').apart,phraseKey('turn off'));
  assert.deepEqual(phraseKeys('his '.repeat(5000)).keys,[]);
  assert.ok(phraseKeys('his '.repeat(12)).keys.length<=40);
  for (const text of ['xqzzt foo','sbgjshznwbnx','me '.repeat(1000)]) {
    assert.deepEqual(await search(text,cards),[],text.slice(0,25));
  }
});
