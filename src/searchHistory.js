'use strict';

const {normalize,notebookFields}=require('./exampleWords');
const key='searchHistory';
const han=/[\u3400-\u9fff]/;

function clean(value) {
  if (typeof value!=='string'||value.length>80||/[\x00-\x1f]/.test(value)) return '';
  return value.trim().replace(/\s+/g,' ');
}

// A selected result is the headword, never the prefix used to find it.
// Retain a reverse lookup so it can be repeated in the original language.
function entry(card,query) {
  const word=clean(card?.word);
  if (!word) return null;
  const item={word};
  const reverse=clean(query);
  if (han.test(reverse)&&reverse!==word) item.query=reverse;
  const lemma=clean(card.inferredForm?card.lemma:notebookFields(card,word).word);
  if (lemma&&normalize(lemma)!==normalize(word)) {
    item.lemma=lemma;
    item.inferredForm=true;
  }
  return item;
}

// Reading a result and swiping away is a lookup too. Ignore suggestions,
// transient prefixes, unfinished IME input and unsuccessful requests.
function viewedLookup(query,first) {
  const term=clean(query);
  return term&&first&&(normalize(first.word)===normalize(term)||han.test(term))?entry(first,term):null;
}

function decode(raw) {
  if (!raw) return [];
  let data;
  try {data=JSON.parse(raw);} catch {return [];}
  if (!Array.isArray(data)) return [];
  const seen=new Set();
  const items=[];
  for (const row of data) {
    const word=clean(row?.word);
    const id=normalize(word);
    if (!id||seen.has(id)) continue;
    seen.add(id);
    items.push(entry({word,lemma:row.lemma,inferredForm:row.inferredForm===true},row.query));
  }
  return items;
}

function createSearchHistory(preferences) {
  let snapshot;
  const unreadable={items:[],failed:true};
  const listeners=new Set();
  function getSnapshot() {
    if (!snapshot) {
      try {
        preferences ||= require('./preferences');
        snapshot={items:decode(preferences.readPreference(key)),failed:false};
      } catch {snapshot=unreadable;}
    }
    return snapshot;
  }
  function save(items) {
    // Never replace an unreadable preference with a partial list.
    if (snapshot===unreadable) return;
    try {
      preferences.writePreference(key,items.length?JSON.stringify(items):null);
      snapshot={items,failed:false};
    } catch {
      snapshot={items:snapshot.items,failed:true};
    }
    listeners.forEach(listener=>listener());
  }
  function remember(card,query) {
    const item=entry(card,query);
    if (!item) return;
    const {items,failed}=getSnapshot();
    const id=normalize(item.word);
    if (!failed&&items[0]&&JSON.stringify(item)===JSON.stringify(items[0])) return;
    save([item,...items.filter(row=>normalize(row.word)!==id)]);
  }
  return {
    getSnapshot,remember,
    subscribe(listener) {listeners.add(listener);return ()=>listeners.delete(listener);},
    remove(item) {save(getSnapshot().items.filter(row=>normalize(row.word)!==normalize(item.word)));},
    clear() {getSnapshot();save([]);},
  };
}

const searchHistory=createSearchHistory();
module.exports={createSearchHistory,searchHistory,rememberLookup:searchHistory.remember,viewedLookup};
