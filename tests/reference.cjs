'use strict';

const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const {gunzipSync}=require('node:zlib');
const Module=require('node:module');
const book=require('../src/readingBook');
const {guideFor,guideExamples,evidence}=require('../src/readingGuide');
const {cards}=require('../src/model').initialState();

// Keep the real catalog, gzip pages, ranking and cache. Replace only the two
// Expo file handles so a missing reference pack cannot pass via a mock gloss.
function pack(file) {
  const db=new DatabaseSync(require.resolve(file),{readOnly:true});
  after(()=>db.close());
  const manifest=JSON.parse(db.prepare('SELECT manifest FROM catalog').get().manifest);
  const fetch=db.prepare('SELECT payload FROM pages WHERE name=?');
  return async()=>({manifest,read:async key=>JSON.parse(gunzipSync(fetch.get(key).payload).toString('utf8'))});
}
function loadDictionary() {
  const bridge={openDictionary:pack('../assets/dictionary.db'),openReference:pack('../assets/reference.db')};
  const original=Module._load;
  Module._load=function(request,...args) {
    return request==='./dictionaryDb'?bridge:original.call(this,request,...args);
  };
  try { return require('../src/dictionary'); }
  finally { Module._load=original; }
}
const {search,lookup,referenceEntry,notebookEntry}=loadDictionary();
const {commonMeaning}=require('../src/meaningGuide');

test('render has five guided readings and consistent offline lookups from a prior saved word',async()=>{
  const term=await lookup('render',[]);
  const old=Object.freeze({word:'render',id:'old-card',inNotebook:true,meaning:require('../assets/common-meanings.json').render[3]});
  assert.match(old.meaning,/给于/);
  const current=commonMeaning(term);
  assert.equal(current.focus,'使……变得');
  assert.deepEqual(commonMeaning(old),current);
  assert.match(current.meaning,/提供.*翻译.*渲染/);
  assert.match(current.hint,/render it useless/);
  assert.equal((await notebookEntry(term)).meaning,current.meaning);
  assert.equal(commonMeaning({...old,meaning:'自选义：提交'}).meaning,'自选义：提交');
  for(const query of ['使……变得','使变得','渲染'])assert.equal((await search(query,cards))[0].word,'render');
  for(const query of ['renders','rendered']){
    const item=await lookup(query,[]);
    assert.equal((await notebookEntry(item)).word,'render');
    assert.equal(item.rootMeaning,current.meaning);
  }
  assert.equal((await notebookEntry(await lookup('rendering',[]))).word,'rendering');
  const bank=require('../assets/voice/lines.json');
  assert.ok(bank.render);
  for(const item of [old,term]){
    const rows=guideExamples(item,[],item.dictionary);
    assert.equal(new Set(rows.map(row=>row.sense)).size,5);
    for(const row of rows)assert.ok(row.zh&&bank[row.en.toLowerCase()],row.en);
  }
});

test('all book definitions keep one visible learning priority through retries, preserving custom meanings',t=>{
  let covered=0;
  for(const card of cards){
    const result=commonMeaning(card);
    assert.match(result.focus,/[\u3400-\u9fff]/,card.word);
    assert.ok(result.meaning.split('\n')[0].includes(result.focus),card.word);
    assert.doesNotMatch(result.focus,/^[a-z]*\/?[a-z]+\./,card.word);
    assert.deepEqual(commonMeaning({...card,schedule:{reps:6},familiar:true}),result);
    const copy={...card,meaning:'我自己写的解释'};
    assert.deepEqual(commonMeaning(copy),{meaning:copy.meaning,focus:'',hint:''});
    covered++;
  }
  const data=require('../assets/common-meanings.json');
  for(const [word,[focus,meaning,hint,old]] of Object.entries(data)){
    assert.ok(meaning.split('\n')[0].includes(focus)&&hint.trim(),word);
    if(old)assert.equal(commonMeaning({word,id:'notebook',meaning:old,inNotebook:true}).meaning,meaning);
  }
  t.diagnostic(covered+' consistent book glosses, '+Object.keys(data).length+' editorial entries');
});

test('all current study cards have an English definition with a part of speech',async t=>{
  assert.equal(cards.length,3039);
  let senses=0,forms=0,levels=0;
  const missing=[];
  // Read adjacent pages together, without reordering the learner's deck.
  for (const card of [...cards].sort((a,b)=>a.word.localeCompare(b.word))) {
    const entry=await referenceEntry(card);
    if (!entry.senses.some(([pos,definition])=>pos.trim()&&/[a-z]/i.test(definition))) missing.push(card.word);
    senses+=entry.senses.length;
    forms+=Number(entry.forms.length>0);
    levels+=Number(entry.levels.length>0);
  }
  t.diagnostic(`${cards.length-missing.length}/${cards.length} headwords, ${senses} senses, ${forms} with forms, ${levels} with levels`);
  assert.deepEqual(missing,[]);
});

test('paper counts distinguish occurrences in the text from choice-only matches',()=>{
  const unique=new Map();
  for (const {word,papers} of book.cards) {
    const ev=evidence(word);
    assert.ok(ev,word);
    assert.equal(ev.rows.length,new Set(papers).size,word);
    assert.equal(ev.real+ev.mock+ev.only,ev.rows.length,word);
    for (const row of ev.rows) unique.set(row.id,row);
  }
  const rows=[...unique.values()];
  assert.equal(rows.length,609);
  assert.equal(rows.filter(r=>r.real).length,88);
  assert.equal(rows.filter(r=>!r.real).length,521);
  assert.equal(rows.filter(r=>r.bj&&!r.real).length,74);
  assert.deepEqual(rows.filter(r=>r.bj&&r.real).map(r=>r.year).sort(),[2017,2018,2019,2020,2021,2022,2023,2024,2025,2026]);
  // Both Haidian titles omit 北京. A title-only region match misses them.
  assert.ok(unique.get('bj-haidian-2018-1').bj&&unique.get('bj-haidian-2019-1').bj);
  const ev=evidence('illustrate');
  assert.deepEqual([ev.real,ev.mock,ev.only,ev.beijingMock],[5,22,8,5]);
  assert.deepEqual(ev.beijing,[2024]);
  assert.equal(ev.rows.find(r=>r.id==='2026-beijing').only,true);
  assert.equal(evidence('zz-no-such-word'),null);
});

test('each editorial guide has distinct bilingual examples, usage notes and translated patterns',t=>{
  const guides=['academic','brief','polysemy','topics'].flatMap(name=>Object.entries(require('../assets/usage-'+name+'.json')));
  const sentences=new Set();
  let total=0;
  assert.equal(guides.length,297);
  assert.equal(new Set(guides.map(([word])=>word)).size,guides.length);
  for (const [word,guide] of guides) {
    assert.equal(guideFor(word),guide,word);
    assert.match(guide.note,/[\u3400-\u9fff]/,word);
    assert.match(guide.en,/[a-z]/i,word);
    assert.match(guide.zh,/[\u3400-\u9fff]/,word);
    sentences.add(guide.en);
    assert.ok(guide.patterns.length>=2,word);
    for (const [en,zh] of guide.patterns) {
      assert.match(en,/[a-z]/i,word);
      assert.match(zh,/[\u3400-\u9fff]/,word);
      total++;
    }
    const all=guideExamples({word},[{en:guide.en,zh:guide.zh}],true);
    assert.equal(all.filter(r=>r.en===guide.en).length,1,word);
    assert.equal(new Set(all.map(r=>r.en)).size,all.length,word);
  }
  assert.equal(sentences.size,guides.length);
  for (const card of book.cards.filter(c=>c.meaning.length<=6)) assert.ok(guideFor(card.word),card.word);
  t.diagnostic(`${guides.length} guides, ${total} translated patterns`);
});

test('reverse searches and multiword terms open and save the precise headword',async()=>{
  for (const [query,word,meaning,subject] of [
    ['企鹅','penguin',/企鹅/],
    ['光合作用','photosynthesis',/光合作用/,'环境科学'],
    ['机会成本','opportunity cost',/机会成本/,'经济学'],
    [' Standard   deviation ','standard deviation',/标准差/,'统计学'],
    ['account for','account for',/解释/,'阅读表达'],
  ]) {
    const [hit]=await search(query,cards);
    assert.equal(hit.word,word,query);
    assert.match(hit.meaning,meaning,query);
    const entry=await referenceEntry(hit);
    if (subject) assert.equal(entry.subject,subject,query);
    assert.ok(entry.senses.some(([,line])=>/[a-z]/i.test(line)),word);
    const saved=await notebookEntry(hit,cards);
    assert.equal(saved.word,word);
    assert.match(saved.meaning,meaning);
    assert.equal(saved.meaning,(await lookup(word,cards)).meaning);
  }
});

test('collocations reuse the learner’s entry and never change its definition',async()=>{
  const card=Object.freeze({...cards.find(c=>c.word==='illustrate'),meaning:'我的笔记'});
  const [hit]=await search('illustrate a point',[card]);
  assert.equal(hit.id,card.id);
  assert.equal(hit.meaning,card.meaning);
  assert.match(hit.matchedPattern,/illustrate a point/);
  const entry=await referenceEntry(hit);
  assert.match(entry.supplement,/举例说明/);
  assert.ok(entry.forms.some(([label,form])=>label.includes('过去分词')&&form==='illustrated'));
  assert.ok(entry.levels.some(([part,level])=>part==='v.'&&level==='B2'));
  assert.equal(card.meaning,'我的笔记');
  assert.ok(!Object.hasOwn(card,'matchedPattern'));
});

test('technical senses preserve ordinary meanings, standalone words and prefix ordering',async()=>{
  const [population]=await search('population',cards);
  assert.match(population.meaning,/人口/);
  const {resultMeaning}=require('../src/readingGuide');
  assert.match(resultMeaning(population,true),/人口.*统计学.*总体/);
  assert.equal(resultMeaning({id:'self',word:'population',meaning:'我的笔记'},false),'我的笔记');
  const entry=await referenceEntry(population);
  assert.equal(entry.subject,'统计学');
  assert.ok(entry.senses.some(([,en])=>/study|statistic/i.test(en)));
  assert.ok(entry.senses.some(([,en])=>/people|inhabit/i.test(en)));
  const rose=await referenceEntry(await lookup('rose'));
  assert.equal(rose.key,'rose');
  assert.ok(rose.senses.some(([p])=>p==='n.'));
  assert.deepEqual((await search('HeLL',cards,2)).map(row=>row.word),['hell','hello']);
});
