'use strict';

const {normalize,notebookFields} = require('./exampleWords');
const key = 'searchHistory';
const han = /[\u3400-\u9fff]/;
const most = 100;

function clean(value) {
  if (typeof value !== 'string' || value.length > 80 || /[\x00-\x1f]/.test(value)) return '';
  return value.trim().replace(/\s+/g,' ');
}

// What is kept is the word that was found, never the letters typed on the way
// to it, and nothing of its entry. A Chinese query is kept too, to ask it again.
function entry(card, query) {
  const word = clean(card?.word);
  if (!word) return null;
  const item = {word}, asked = clean(query);
  if (han.test(asked) && asked !== word) item.query = asked;
  const lemma = clean(card.inferredForm ? card.lemma : notebookFields(card,word).word);
  if (lemma && normalize(lemma) !== normalize(word)) Object.assign(item,{lemma,inferredForm:true});
  return item;
}

// To read a result and swipe the panel away is a lookup as well. Suggestions
// for a word that is still being typed are not.
function viewedLookup(query, first) {
  const term = clean(query);
  return term && first && (normalize(first.word) === normalize(term) || han.test(term)) ? entry(first,term) : null;
}

// What is pinned stays at the top. Everything else is the newest first.
const arrange = rows => [...rows.filter(row => row.pinned),...rows.filter(row => !row.pinned)].slice(0,most);
const sameWord = (a,b) => normalize(a.word) === normalize(b.word);

function decode(raw) {
  let rows;
  try { rows = JSON.parse(raw || '[]'); } catch { return []; }
  if (!Array.isArray(rows)) return [];
  const items = new Map();
  for (const row of rows) {
    const item = entry(row && {word:row.word,lemma:row.lemma,inferredForm:row.inferredForm === true},row?.query);
    if (item && row.pinned === true) item.pinned = true;
    if (item && !items.has(normalize(item.word))) items.set(normalize(item.word),item);
  }
  return arrange([...items.values()]);
}

function createSearchHistory(preferences) {
  let items, readable = true;
  const listeners = new Set();
  function getSnapshot() {
    if (items) return items;
    try {
      preferences ||= require('./preferences');
      items = decode(preferences.readPreference(key));
    } catch { items = []; readable = false; }
    return items;
  }
  function save(next) {
    items = next;
    // What could not be read is not lost yet, so nothing is written over it.
    if (readable) try { preferences.writePreference(key,next.length ? JSON.stringify(next) : null); } catch { /* It lasts until the app is closed. */ }
    listeners.forEach(listener => listener());
  }
  return {
    getSnapshot,
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    remember(card, query = '') {
      const item = entry(card,query), rows = getSnapshot();
      if (!item) return;
      const old = rows.find(row => sameWord(row,item));
      if (old?.pinned) item.pinned = true;
      if (JSON.stringify(item) === JSON.stringify(old?.pinned ? old : rows.find(row => !row.pinned))) return;
      save(old?.pinned ? rows.map(row => row === old ? item : row) : arrange([item,...rows.filter(row => row !== old)]));
    },
    pin(card, value) {
      const rows = getSnapshot(), old = rows.find(row => sameWord(row,card));
      if (!old || !!old.pinned === value) return;
      const {pinned,...rest} = old;
      save(arrange([value ? {...rest,pinned:true} : rest,...rows.filter(row => row !== old)]));
    },
    remove(card) {
      const rows = getSnapshot(), left = rows.filter(row => !sameWord(row,card));
      if (left.length < rows.length) save(left);
    },
    clear() { if (getSnapshot().length) save([]); },
  };
}

module.exports = {createSearchHistory,viewedLookup,searchHistory:createSearchHistory()};
