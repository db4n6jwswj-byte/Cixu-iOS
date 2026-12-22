'use strict';

const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const {gunzipSync}=require('node:zlib');
const Module=require('node:module');
const {existingWord,exampleEntry,exampleDeck,inLibraryFilter}=require('../src/exampleWords');
const {status}=require('../src/model');

const sqlite=new DatabaseSync(require.resolve('../assets/dictionary.db'),{readOnly:true});
after(()=>sqlite.close());
const original=Module._load;
Module._load=function(request,...args) {
  if(request==='./dictionaryDb') return {async openDictionary(){
    return {
      manifest:JSON.parse(sqlite.prepare('SELECT manifest FROM catalog').get().manifest),
      async read(page) {
        const data=sqlite.prepare('SELECT payload FROM pages WHERE name=?').get(page);
        return JSON.parse(gunzipSync(data.payload).toString('utf8'));
      }
    };
  }};
  return original.call(this,request,...args);
};
const {lookup,concealedMatch,readingExamples}=require('../src/dictionary');
Module._load=original;

const row={en:'They believed the account.',zh:'他们相信了这一说法。',source:{kind:'text',label:'自编'},
  sense:'账目',usage:'account 的用法'};
test('a known inflection uses the dictionary headword, its IPA and the tapped context exactly once',async()=>{
  const word=await lookup('Believed');
  const entry=exampleEntry(word,'Believed',row);
  const root=await lookup('believe');
  assert.equal(entry.word,'believe');
  assert.equal(entry.meaning,root.meaning);
  assert.equal(entry.phonetic,root.phonetic);
  assert.deepEqual(readingExamples(entry),[{en:row.en,zh:row.zh,usage:'',source:row.source}]);
  const original={...entry,word:'BELIEVE',deck:'A',familiar:true};
  const other={...entry,deck:'B'};
  assert.equal(existingWord([original],entry.word,'believed','B'),original);
  assert.equal(existingWord([original,other],entry.word,'believed','B'),other);
  assert.equal(existingWord([{word:'Believed',deck:'B'}],entry.word,'believed','B').word,'Believed');
});
test('offline dictionary: ambiguous senses keep their surface form and unknown words need a real definition',async()=>{
  for(const name of ['leaves','saw','found']){
    const item=await lookup(name);
    const entry=exampleEntry(item,name,row);
    assert.equal(entry.word,name);
    assert.equal(entry.meaning,item.meaning);
  }
  const unknown=exampleEntry(null,'Chloroluma',row);
  assert.equal(unknown.word,'Chloroluma');
  assert.equal(unknown.meaning,'');
  assert.equal(unknown.examples[0].zh,row.zh);
});
test('a hidden answer cannot be saved or revealed by tapping another spelling',()=>{
  for(const [token,answer] of [['illustrated','illustrate'],['fulfilled','fulfill'],['newly-preserved','preserve']]) {
    assert.ok(concealedMatch(token,answer,token,0));
    assert.ok(!concealedMatch(token,'',token,0));
  }
  assert.ok(!concealedMatch('workflow','illustrate','The workflow is illustrated.',4));
});
test('the notebook is a filter, and saving to all decks never changes the active deck',()=>{
  assert.equal(exampleDeck('高考','复习本'),'复习本');
  assert.equal(exampleDeck('高考',undefined),'高考');
  assert.equal(exampleDeck('高考',''),'我的词库');
  assert.equal(exampleDeck('',undefined),'我的词库');
  assert.ok(inLibraryFilter({fromExample:true,familiar:true},'notebook',status));
  assert.ok(inLibraryFilter({fromExample:true},'new',status));
  assert.ok(!inLibraryFilter({fromExample:true,familiar:true},'new',status));
  assert.ok(!inLibraryFilter({word:'old'},'notebook',status));
});
