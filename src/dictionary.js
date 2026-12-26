'use strict';

const { openDictionary, openReference } = require('./dictionaryDb');
const {commonMeaning,editorial,translatedWords}=require('./meaningGuide');
const { normalize, inflection, notebookFields, spellingKey } = require('./exampleWords');
const {guideFor,topicFor,matches,relatedTerms,studyRecord,englishFor,formGroups}=require('./readingGuide');
const {phraseExact,phraseMatches,spokenSense}=require('./phraseGuide');
const {spellingCost,allowed,alike}=require('./fuzzy');
const {tokens,phraseSpellings}=require('./phrases');
const book = require('../assets/book.json');
const edition = require('../assets/reading-edition.json');
const dictionaryName = '离线英汉词典';
const cachedPages = new Map();
let opening;
let supplement;
const referencePages = new Map();
function reference() {
  if (!openReference) return Promise.resolve(null);
  return supplement ||= openReference().catch(()=>{supplement=undefined;return null;});
}
let originalExamples;
let stockMeanings;
let indexedCards;
let localIndex;
let localByWord;

function dictionary() {
  if (!opening) {
    opening = openDictionary().catch(error => {
      opening = undefined;
      throw error;
    });
  }
  return opening;
}

async function warmup() {
  try { return Boolean(await dictionary()); }
  catch { return false; }
}

function page(db, kind, number, cache=cachedPages) {
  const name = kind + String(number).padStart(kind === 'e'||kind==='r' ? 4 : 3, '0');
  let task = cache.get(name);
  if (task) cache.delete(name);
  else {
    task = db.read(name).then(rows => {
      if (kind === 'c') for (const row of rows) row.push(normalize(row[0]));
      return rows;
    }).catch(error => {
      if (cache.get(name) === task) cache.delete(name);
      throw error;
    });
  }
  cache.set(name, task);
  if (cache.size > 12) cache.delete(cache.keys().next().value);
  return task;
}

function lowerBound(rows, term, key = value => value) {
  let left = 0, right = rows.length;
  while (left < right) {
    const mid = (left + right) >>> 1;
    if (key(rows[mid]) < term) left = mid + 1;
    else right = mid;
  }
  return left;
}

const readings={render:'ˈren.də',renders:'ˈren.dəz',rendered:'ˈren.dəd',rendering:'ˈren.dər.ɪŋ'};
const multiword=word=>/[\s-]/.test(word);
function phraseGloss(word,fallback) {
  if (!multiword(word)) return fallback;
  const pair=phraseExact(word);
  if (!pair) return fallback;
  return /^phr\./i.test(pair[1])?pair[1]:'phr. '+pair[1];
}
function fromRow([word, phonetic, meaning = '', partCode = '', lemma = '']) {
  const topic=topicFor(word);
  const general=/^(population|median|register|inflation|outlier|correlation|wavelength)$/i.test(word);
  const gloss=editorial(word)?.[1]||(topic && !(general&&meaning) ? topic[0] : phraseGloss(word,meaning));
  const form=lemma==='render'&&/^(renders|rendered)$/.test(word);
  return { word, phonetic:Object.hasOwn(readings,word)?readings[word]:phonetic, meaning:gloss, partCode, lemma, deck: dictionaryName, dictionary: true,
    ...(form?{inferredForm:true}:{}) };
}

// Only use a colloquial definition as the primary one if the dictionary has
// no such headword. Existing words keep their ordinary senses (slay, ate).
function additionalEntry(term) {
  if (topicFor(term)||multiword(term)&&phraseExact(term)) return fromRow([term,'']);
  const slang=/^[a-z][a-z'-]*$/.test(term)&&spokenSense(term);
  return slang?fromRow([term,'',slang[0]]):null;
}

async function extraRow(key) {
  const db=await reference();
  if (!db || !/^[a-z -]+$/.test(key)) return null;
  const at=lowerBound(db.manifest.ends,key);
  if (at===db.manifest.ends.length) return null;
  const rows=await page(db,'r',at,referencePages);
  const row=rows[lowerBound(rows,key,item=>item[0])];
  return row?.[0]===key?row:null;
}

// Look up the reference separately, even for cards with personal meanings.
// Never substitute an inflection's parent for an independent word like "rose".
async function referenceEntry(card) {
  const term=normalize(card.word);
  const [entry,info]=await Promise.all([
    dictionary().then(db=>exact(db,term)).catch(()=>null),extraRow(term).catch(()=>null),
  ]);
  const parent=normalize(card.lemma||entry?.lemma||inflection(term));
  const useParent=!info?.[1]?.length && !topicFor(term) && !englishFor(term,[]).length &&
    parent && parent!==term;
  const root=useParent?await extraRow(parent).catch(()=>null):null;
  const key=root?parent:term;
  const data=root||info;
  const stock=studyRecord(term);
  const extra=stock?.meaning && card.meaning!==stock.meaning ? commonMeaning(stock).meaning : '';
  return {key,forms:formGroups(data?.[2]),levels:data?.[3]||[],
    senses:englishFor(key,data?.[1]),guide:guideFor(key),subject:topicFor(key)?.[2],
    supplement:extra, dictionaryMeaning:entry?.meaning||'',
    phonetic:card.phonetic||stock?.phonetic||entry?.phonetic||''};
}

const recordKey = row => normalize(row[0]);
async function exact(db, term) {
  if (!db) return null;
  const { ends } = db.manifest;
  const number = lowerBound(ends, term);
  if (number === ends.length) return null;
  const rows = await page(db, 'e', number);
  const start = lowerBound(rows, term, recordKey);
  let first;
  for (let i = start; i < rows.length && recordKey(rows[i]) === term; i++) {
    if (rows[i][0] === term) return fromRow(rows[i]);
    first ||= rows[i];
  }
  return first ? fromRow(first) : null;
}

function indexCards(cards) {
  if (indexedCards === cards) return;
  indexedCards = cards;
  localByWord = new Map();
  localIndex = cards.map(card => {
    const word = normalize(card.word);
    const previous = localByWord.get(word);
    if (!previous || (previous.deck === book.deck && card.deck !== book.deck)) localByWord.set(word, card);
    const active=commonMeaning(card).meaning;
    return { card, word, meaning: normalize(active===card.meaning?active:active+'\n'+card.meaning) };
  });
}

function localBuckets(term, cards) {
  indexCards(cards);
  const buckets = [[], [], [], []];
  for (const entry of localIndex) {
    if (entry.word === term) buckets[0].push(entry.card);
    else if (entry.word.startsWith(term)) buckets[1].push(entry.card);
    else if (entry.word.includes(term)) buckets[2].push(entry.card);
    else if (entry.meaning.includes(term)) buckets[3].push(entry.card);
  }
  buckets[0].sort((a, b) => Number(a.deck === book.deck) - Number(b.deck === book.deck));
  return buckets;
}

// Pasted text often includes the final punctuation or CJK quotation marks.
// Clean only the query, never personal headwords, saved spellings or sentence
// tokens. A literal entry in the user's collection always takes precedence.
function searchTerm(value,cards=[]) {
  const literal=normalize(value);
  let term=literal.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))
    .replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').replace(/‘/g,"'");
  // A period can sit outside the quotation marks or inside them. Leave
  // dotted abbreviations, possessives and contractions intact.
  for(let pass=0;pass<2;pass++){
    term=term.replace(/^[\s“"「『《【(\[{]+/,'').replace(/[\s”"」』》】)\]},、。!?;:]+$/,'');
    if(term.startsWith("'")&&term.endsWith("'")&&term.length>2)term=term.slice(1,-1).trim();
    if(term.endsWith('.')&&!/(?:\b[a-z]\.){2,}$|^(?:[a-z]|mr|mrs|ms|dr|prof|st|jr|sr|etc|no|vs|fig)\.$/.test(term))
      term=term.replace(/\.+$/,'').trimEnd();
  }
  term=term.replace(/([\u3400-\u9fff]) (?=[\u3400-\u9fff])/g,'$1');
  if(!term||term===literal)return literal;
  indexCards(cards);
  return localByWord.has(literal)?literal:term;
}

function searchLocal(value, cards = [], limit = 30) {
  const term = searchTerm(value,cards);
  return term && limit > 0 ? localBuckets(term, cards).flat().slice(0, limit) : [];
}

const names = {
  n: '名词', v: '动词', vt: '及物动词', vi: '不及物动词', adj: '形容词', a: '形容词',
  adv: '副词', ad: '副词', pron: '代词', prep: '介词', conj: '连词', det: '限定词',
  art: '冠词', num: '数词', int: '感叹词', interj: '感叹词', aux: '助动词', modal: '情态动词',
  abbr: '缩写', phr: '短语', pl: '名词复数',
};
const codeNames = {
  n: '名词', v: '动词', j: '形容词', r: '副词', i: '介词', p: '代词', c: '连词',
  d: '限定词', m: '数词', u: '感叹词', a: '冠词', e: '存在句', t: '不定式标记', x: '否定词',
};

function partsOfSpeech(card) {
  if (!card) return '';
  if (card.partOfSpeech) return card.partOfSpeech;
  const labels = new Set();
  const pattern = /(?:^|[\s;；,，/])(adj|adv|pron|prep|conj|det|art|num|interj|int|aux|modal|abbr|phr|pl|vt|vi|ad|a|n|v)\.(?=[\s/\u3400-\u9fff]|$)/gi;
  for (const match of commonMeaning(card).meaning.matchAll(pattern)) labels.add(names[match[1].toLowerCase()]);
  if (!labels.size && /的(?:过去式|过去分词|现在分词|第三人称单数)/.test(card.meaning)) labels.add('动词');
  if (!labels.size && /的复数(?:形式)?(?:[\s）),，;；。]|$)/.test(card.meaning)) labels.add('名词');
  if (!labels.size && /的(?:缩写|缩约形式|缩略形式)/.test(card.meaning)) labels.add('缩写');
  if (!labels.size) for (const part of (card.partCode || '').split('/')) {
    const label = codeNames[part.split(':')[0]];
    if (label) labels.add(label);
  }
  return [...labels].join(' · ');
}

function roots(term) {
  const options = [inflection(term)];
  if (term.endsWith("'s")) options.push(term.slice(0, -2));
  if (term.endsWith("'")) options.push(term.slice(0, -1));
  if (/i(?:es|ed)$/.test(term)) options.push(term.slice(0, -3) + 'y');
  if (term.endsWith('es')) options.push(term.slice(0, -2));
  if (term.endsWith('s') && !term.endsWith('ss')) options.push(term.slice(0, -1));
  const stem = term.endsWith('ing') ? term.slice(0, -3) : term.endsWith('ed') ? term.slice(0, -2) : '';
  if (stem) {
    options.push(stem, stem + 'e');
    if (/([^aeiou])\1$/.test(stem)) options.push(stem.slice(0, -1));
  }
  return [...new Set(options.filter(word => word.length > 1 && word !== term))];
}

async function lookup(word, cards = []) {
  const term = normalize(word);
  if (!term) return null;
  indexCards(cards);
  // Take the index reference before awaiting I/O. A later search may use a new deck.
  const personal = localByWord;
  const own = personal.get(term) || personal.get(spellingKey(term));
  if (own && partsOfSpeech(own)) return own;
  let failure;
  const db = await dictionary().catch(error => {
    failure = error;
    return null;
  });
  const found = await exact(db, term)||additionalEntry(term);
  if (own) return { ...own, partOfSpeech: partsOfSpeech(found) };
  if (found&&!db) return found;
  const candidates = found?.lemma ? [normalize(found.lemma)] : !found ? roots(term) : [];
  for (const key of candidates) {
    if (key === term) continue;
    const base = personal.get(key) || await exact(db, key);
    if (!base?.meaning) continue;
    return {
      ...(found || { word, phonetic: '', dictionary: true, deck: base.deck, inferredForm:true }),
      lemma:base.word, rootMeaning:commonMeaning(base).meaning, rootPhonetic:base.phonetic || '', meaning:found?.meaning || commonMeaning(base).meaning,
      partOfSpeech: partsOfSpeech(found) || partsOfSpeech(base),
    };
  }
  if (failure) throw failure;
  return found;
}

// Prefix and Chinese candidates carry only a short gloss. Resolve the row
// that was tapped, even if the user has continued typing in the meantime.
async function notebookEntry(result,cards=[]) {
  if (!result?.word?.trim()) throw Error('缺少单词');
  if (result.id) return result;
  const item=await lookup(result.word,cards);
  if (item?.id) return item;
  const entry=notebookFields(item||result,result.word);
  if (!entry.meaning) throw Error('没有可保存的释义');
  return entry;
}

async function reverse(db, term, seen, limit, cache=cachedPages) {
  const rows = await page(db, 'z', term.charCodeAt(0) % db.manifest.buckets,cache);
  const start = lowerBound(rows, term, row => row[0]);
  const results = [];
  for (let i = start; i < rows.length && rows[i][0].startsWith(term); i++) {
    for (const word of rows[i][1]) {
      const key = normalize(word);
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({ word, meaning: topicFor(word)?.[0]||phraseGloss(word,rows[i][0]), reverse:rows[i][0], dictionary: true, deck: dictionaryName });
      if (results.length >= limit) return results;
    }
  }
  return results;
}

function curated(term,personal) {
  const result=new Map();
  for(const word of translatedWords(term)){
    const item=personal.get(word);
    if(item&&!commonMeaning(item).focus)continue;
    result.set(word,item||fromRow([word,'']));
  }
  for (const word of relatedTerms(term)) {
    const item=personal.get(word)||fromRow([word,'']);
    result.set(word,item);
  }
  for (const {word,en,zh} of matches(term)) {
    if (result.has(word)) continue;
    const item=personal.get(word)||studyRecord(word);
    // A book row not in the user's collection must have no persisted id.
    const card=personal.get(word)||{word,meaning:item?.meaning||zh,phonetic:item?.phonetic||'',
      dictionary:true,deck:dictionaryName};
    result.set(word,{...card,matchedPattern:en+' · '+zh});
  }
  return [...result.values()];
}

function mergeMatches(groups,limit) {
  const seen=new Set(),list=[];
  for (const group of groups) for (const card of group) {
    const key=card.id?'id:'+card.id:'word:'+normalize(card.word);
    if (seen.has(key)) continue;
    seen.add(key);list.push(card);
    if (list.length===limit) return list;
  }
  return list;
}

// Only compare the common first-letter page and the learner's own vocabulary.
// Skip the DP entirely when the existing prefix search already fills the list.
async function misspelled(db,term,personal,seen,limit) {
  const most=allowed(term);
  if (!most||limit<=0||!/^[a-z]+$/.test(term)) return [];
  const near=new Map(),distance=spellingCost(term);
  function compare(key,word,meaning) {
    if (seen.has(key)||near.has(key)||!/^[a-z]+$/.test(key)) return;
    const cost=distance(key);
    if (cost<Infinity) near.set(key,{cost,card:personal.get(key)||
      {word,meaning:editorial(word)?.[1]||meaning,dictionary:true,deck:dictionaryName}});
  }
  const letters=[term[0]];
  for (const letter of letters) {
    for (const [word,meaning,key] of await page(db,'c',letter.charCodeAt(0)-97))
      compare(key,word,meaning);
    // fotography → photography; nowledge → knowledge
    if (!near.size&&letter===term[0]) letters.push(...(alike[letter]||''));
  }
  for (const [key,card] of personal) compare(key,card.word,card.meaning);
  return [...near.values()].sort((a,b)=>a.cost-b.cost).slice(0,Math.min(8,limit)).map(row=>row.card);
}

// Only search offers guesses. lookup() and adding a word always use the actual
// tapped headword; an approximate match must never redefine a learner's card.
async function otherPhrases(db,term,personal) {
  const words=tokens(term);
  if (words.length<2) return [];
  // Outside the core phrase list, try a small number of inflection spellings.
  for (const spelling of phraseSpellings(term,5)) {
    const entry=personal.get(spelling)||await exact(db,spelling);
    if (entry?.meaning) return [entry];
  }
  if (words.length>7) return [];
  for (const [i,word] of words.entries()) {
    if (!allowed(word)||!/^[a-z]+$/.test(word)||inflection(word)!==word||personal.has(word)) continue;
    const common=await page(db,'c',word.charCodeAt(0)-97);
    if (common.some(row=>row[2]===word)) continue;
    for (const card of await misspelled(db,word,personal,new Set([word]),6)) {
      const fixed=words.map((value,at)=>at===i?normalize(card.word):value).join(' ');
      const pairs=phraseMatches(fixed,2);
      if (pairs.length) return pairs.map(([en,zh])=>personal.get(normalize(en))||fromRow([en,'',zh]));
    }
    break;
  }
  return [];
}

async function search(value, cards = [], limit = 30, options={signal:undefined}) {
  const signal=options.signal;
  if(signal?.aborted)return [];
  const term = searchTerm(value,cards);
  if (!term || limit <= 0) return [];
  const buckets = localBuckets(term, cards);
  const [exactLocal, prefixes, contains, meanings] = buckets;
  if (exactLocal.length >= limit) return exactLocal.slice(0, limit);
  const local = buckets.flat();
  // Another search can re-index a different deck while this one is awaiting I/O.
  const personal=localByWord;
  const suggested=curated(term,personal);
  const chinese=/^[\u3400-\u9fff]/.test(term);
  const phrases=multiword(term)||chinese&&term.length>1?
    phraseMatches(term).map(([en,zh])=>personal.get(normalize(en))||fromRow([en,'',zh])):[];
  const fallback=()=>mergeMatches([exactLocal,suggested,phrases,prefixes,contains,meanings],limit);
  const seen = new Set(local.map(card => normalize(card.word)));
  try {
    const db = await dictionary();
    if (!db) return fallback();
    if (chinese) {
      // The keyboard asks for one row; the list asks for a page. Both need
      // the same exact reverse matches before incidental local substrings.
      const candidates=Math.max(32,limit);
      const [primary,more]=await Promise.all([
        reverse(db,term,new Set(),candidates),
        term.length<2?[]:reference().then(ref=>ref?reverse(ref,term,new Set(),candidates,referencePages):[]).catch(()=>[]),
      ]);
      const direct=[...primary,...more].filter(c=>c.reverse===term);
      const precise=new Set(direct.map(c=>normalize(c.word)));
      const whole=c=>precise.has(normalize(c.word))||
        c.meaning.split(/[;；、，,\n]/).some(line=>line.replace(/^\s*[a-z]+\.\s*/i,'').trim()===term);
      const foreign=c=>!seen.has(normalize(c.word));
      const revised=translatedWords(term);
      const specific=suggested.filter(c=>revised.includes(normalize(c.word))||
        topicFor(c.word)?.[0].split(' ')[1]?.split(/[，；]/)[0]===term);
      const ordinary=mergeMatches([exactLocal,specific,local.filter(whole),direct.filter(foreign),
        suggested,phrases,local,primary.filter(foreign),more.filter(foreign)],limit);
      // Preserve exact matching and all present results. The legacy semantic
      // index is mapped to headwords, then re-resolved against the current DB.
      // A previous input may have spent longer loading ordinary reverse
      // dictionary pages. It must not supersede a newer model query.
      if(signal?.aborted)return [];
      if(ordinary.length>=limit||term.length<2)return ordinary;
      try{
        const {semanticWords}=require('./modelCapabilities');
        const controller=new AbortController();
        const abort=()=>controller.abort();
        signal?.addEventListener('abort',abort,{once:true});
        if(signal?.aborted)abort();
        let timer;
        const headwords=await Promise.race([semanticWords(term,Math.min(30,limit*2),controller.signal),
          new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve([]);},1800);})]).finally(()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);});
        if(signal?.aborted)return [];
        const hits=await Promise.all(headwords.map(async word=>personal.get(normalize(word))||await exact(db,normalize(word))));
        return mergeMatches([ordinary,hits.filter(Boolean)],limit);
      }catch{return ordinary;}
    }
    const [head, common] = await Promise.all([
      exactLocal.length ? null : exact(db, term).then(hit=>hit||additionalEntry(term)),
      /^[a-z]/.test(term) ? page(db, 'c', term.charCodeAt(0) - 97) : [],
    ]);
    const list = [...exactLocal];
    if (head) list.push(head);
    seen.add(term);
    const included=new Set([term]);
    if (multiword(term)) {
      if (!list.length&&!suggested.length&&!phrases.length)
        phrases.push(...await otherPhrases(db,term,personal));
      for (const row of [...suggested,...phrases]) {
        const key=normalize(row.word);
        if (included.has(key)) continue;
        list.push(row);seen.add(key);included.add(key);
      }
    }
    const byPrefix = new Map();
    for (const card of [...prefixes,...suggested.filter(s=>!s.id&&!seen.has(normalize(s.word)))]) {
      const key = normalize(card.word);
      if (included.has(key)) continue;
      seen.add(key);
      if (!byPrefix.has(key)) byPrefix.set(key, []);
      byPrefix.get(key).push(card);
    }
    // Rank across the entire letter before falling back to alphabetical order.
    // A saved word takes the frequency slot, keeping its own gloss and deck.
    for (const [word, meaning, key] of common) {
      if (!key.startsWith(term)) continue;
      if (byPrefix.has(key)) {
        list.push(...byPrefix.get(key));
        byPrefix.delete(key);
      } else if (!seen.has(key)) {
        list.push({ word, meaning:editorial(word)?.[1]||phraseGloss(word,meaning), dictionary: true, deck: dictionaryName });
        seen.add(key);
      }
      if (list.length >= limit) return list.slice(0, limit);
    }
    for (const group of byPrefix.values()) list.push(...group);
    if (list.length >= limit) return list.slice(0, limit);
    if (!exactLocal.length&&!multiword(term)&&list.length<6) {
      const lemma=normalize(head?.lemma)||inflection(term);
      const bases=lemma!==term?[lemma]:!list.length&&/(?:s'|'s|ies|es|s|ing|ed)$/.test(term)?roots(term):[];
      let resolved=false;
      for (const base of bases) {
        const form=personal.get(base)||await exact(db,base);
        if (!form?.meaning) continue;
        if (!list.some(card=>normalize(card.word)===base)) list.push(form);
        seen.add(base);
        resolved=true;
        break;
      }
      if (!resolved&&!common.some(row=>row[2]===term)) {
        for (const card of await misspelled(db,term,personal,seen,limit-list.length)) {
          list.push(card);
          seen.add(normalize(card.word));
        }
      }
      if (list.length>=limit) return list.slice(0,limit);
    }
    const { ends } = db.manifest;
    pages: for (let n = lowerBound(ends, term); n < ends.length; n++) {
      const records = await page(db, 'e', n);
      for (let i = lowerBound(records, term, recordKey); i < records.length; i++) {
        const key = recordKey(records[i]);
        if (!key.startsWith(term)) break pages;
        if (seen.has(key)) continue;
        seen.add(key);
        list.push(fromRow(records[i]));
        if (list.length >= limit) return list;
      }
    }
    return mergeMatches([list,contains,meanings],limit);
  } catch {
    return fallback();
  }
}

const clean = text => typeof text === 'string' ? text.trim() : '';
const sentenceKey = text => clean(text).replace(/\s+/g, ' ');

function legacyPair(value) {
  const text = clean(value);
  const split = /\s*(?:译文|中文|翻译)\s*[:：]\s*|\r?\n[ \t]*(?=[\u3400-\u9fff《“「])|[.!?]\s+(?=[\u3400-\u9fff])/.exec(text);
  if (!split || !split.index || !/[A-Za-z]/.test(text.slice(0, split.index))) return { en: text, zh: '' };
  const end = split.index + Number(/^[.!?]/.test(split[0]));
  return { en: text.slice(0, end).trim(), zh: text.slice(split.index + split[0].length).trim() };
}

function examples(card) {
  if (!card) return [];
  const result = [];
  function add(item) {
    const row = typeof item === 'string' ? legacyPair(item) : item;
    if (!row || !clean(row.en)) return;
    const en = clean(row.en), zh = clean(row.zh), usage = clean(row.usage);
    const match = result.find(old => sentenceKey(old.en) === sentenceKey(en) &&
      (!old.zh || !zh || old.zh === zh) && (!old.usage || !usage || old.usage === usage));
    if (!match) {
      result.push({ en, zh, usage, ...(row.source ? { source: row.source } : {}) });
      return;
    }
    if (!match.zh) match.zh = zh;
    if (!match.usage) match.usage = usage;
    if (!match.source && row.source) match.source = row.source;
  }
  if (Array.isArray(card.examples)) {
    add(card.example);
    card.examples.forEach(add);
    return result;
  }
  const word = clean(card.word).toLowerCase();
  const pairs = card.deck === book.deck && (Object.hasOwn(edition.examples,word)
    ? edition.examples[word] : require('../assets/examples.json')[word]);
  if (Array.isArray(pairs) && pairs.length) {
    originalExamples ||= new Map([...book.cards,...edition.additions].map(entry => [entry.word.toLowerCase(), sentenceKey(entry.example)]));
    if (sentenceKey(card.example) !== originalExamples.get(word)) add(card.example);
    pairs.forEach(add);
  }
  add(card.example);
  return result;
}

// Corrections are applied to exact source sentences only, never to a user's
// own examples. Attribution stays attached when a translation is revised.
function readingExamples(card) {
  const rows = examples(card);
  if (card?.deck !== book.deck || card.examples) return rows;
  const word = clean(card.word).toLowerCase();
  const notes = Object.hasOwn(edition.notes,word) ? edition.notes[word] : {};
  stockMeanings ||= new Map(require('./readingBook').cards.map(entry=>[entry.word.toLowerCase(),entry.meaning.trim()]));
  const edited = card.meaning && stockMeanings.has(word) && card.meaning.trim()!==stockMeanings.get(word);
  const supplied = sentenceKey(card.example);
  const custom = supplied && supplied !== originalExamples?.get(word);
  return rows.map(row => {
    if (custom && sentenceKey(row.en)===supplied) return row;
    const note = Object.prototype.hasOwnProperty.call(notes,row.en) && notes[row.en];
    // The previous dictionary's generated labels repeat short, sometimes
    // unrelated fragments. Only show verified expressions or context notes.
    const usage = row.usage.startsWith('此处用义 · ') ? '' : row.usage;
    if (!note) return usage===row.usage ? row : {...row,usage};
    const source = note.zh && row.source ? {...row.source,zhEdited:true} : row.source;
    const result = {...row,usage,...note,source};
    if (edited) delete result.sense;
    return result;
  });
}

// Keep the source order in details and in user-authored word lists. On the
// first encounter with a built-in word, prefer a short complete context.
function studyExamples(card) {
  const rows = readingExamples(card);
  const chosen = rows.find(row => row.priority);
  if (chosen) return [chosen,...rows.filter(row => row !== chosen)];
  if (card?.deck !== book.deck || card.examples || rows.length < 2 ||
      !rows[0].source || rows[0].en.length <= 90) return rows;
  const score = row => Math.abs(row.en.length - 64) + (row.zh ? 0 : 120) - (row.usage ? 9 : 0);
  const best = rows.reduce((a,b) => score(b) < score(a) ? b : a);
  return best === rows[0] ? rows : [best, ...rows.filter(row => row !== best)];
}

const alternateLemmas = {
  findings:['finding'], weeds:['weed'], bookings:['booking'], warnings:['warning'], savings:['saving'], settings:['setting'],
  enrolled:['enroll','enrol'], enrolling:['enroll','enrol'], fulfilled:['fulfill','fulfil'], fulfilling:['fulfill','fulfil'],
  endeavored:['endeavor'], endeavoured:['endeavour','endeavor'], buzzed:['buzz'], buzzing:['buzz'],
  vacuumed:['vacuum'], avalanches:['avalanche'], anchored:['anchor'], outshone:['outshine'], antennae:['antenna'],
  leaves: ['leaf', 'leave'], lives: ['life', 'live'], axes: ['ax', 'axe', 'axis'], bases: ['base', 'basis'],
  does: ['do', 'doe'], better: ['good', 'well'], best: ['good', 'well'], worse: ['bad', 'ill'], worst: ['bad', 'ill'],
};
const particles = new Set('a an the of at to by in on off up down out into with without for from over under as after before about through back away along around across and or is are be'.split(' '));

function sameFamily(actual, target) {
  if (actual === target || inflection(actual) === inflection(target)) return true;
  if (/^(?:optim|priorit)i[sz](?:e[ds]?|ing)$|^s[ck]eptical$/.test(actual) &&
      spellingKey(actual.replace(/i[sz](?:e[ds]?|ing)$/,'ize')) === spellingKey(target)) return true;
  if (Object.hasOwn(alternateLemmas, actual) && alternateLemmas[actual].includes(target)) return true;
  if (Object.hasOwn(alternateLemmas, target) && alternateLemmas[target].includes(actual)) return true;
  return actual !== 'news' && actual === inflection(actual) && roots(actual).includes(target);
}

function inPhrase(parts, sentence, offset) {
  const tokens = [...sentence.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)];
  const at = tokens.findIndex(token => token.index === offset);
  if (at === -1) return true;
  const wordAt = i => normalize(tokens[i][0]);
  function contiguous(start, end) {
    for (let i = start; i < end; i++) {
      const between = sentence.slice(tokens[i].index + tokens[i][0].length, tokens[i + 1].index);
      if (/[^\s‐‑-]/.test(between)) return false;
    }
    return true;
  }
  for (let i = 0; i < parts.length; i++) {
    const start = at - i;
    if (start < 0 || start + parts.length > tokens.length) continue;
    if (parts.every((part, j) => sameFamily(wordAt(start + j), part)) && contiguous(start, start + parts.length - 1)) return true;
  }
  if (parts.length === 2 && parts[1] === wordAt(at)) {
    for (let gap = 1; gap <= 3; gap++) {
      const start = at - gap - 1;
      if (start < 0 || !sameFamily(wordAt(start), parts[0]) || !contiguous(start, at)) continue;
      const object = wordAt(start + 1);
      if (gap === 1 && /^(it|him|her|them|me|us|you|this|that)$/.test(object)) return true;
      if (gap > 1 && /^(a|an|the|this|that|these|those|my|your|his|her|its|our|their)$/.test(object) &&
          tokens.slice(start + 2, at).every(token => !particles.has(normalize(token[0])))) return true;
    }
  }
  return false;
}

function isTarget(token, word, sentence, offset) {
  const term = normalize(token).replace(/'s$|'$/, '');
  const target = normalize(word);
  if (!term || !target) return false;
  if (term === target) return true;
  const parts = target.split(/[-\s]+/);
  if (parts.length > 1 && parts.includes(term) && particles.has(term) &&
      typeof sentence === 'string' && Number.isInteger(offset)) return inPhrase(parts, sentence, offset);
  const actual = term.split(/[-\s]+/);
  if (actual.length > 1) return actual.length === parts.length && actual.every((part, i) => sameFamily(part, parts[i]));
  return parts.some(part => sameFamily(term, part));
}

function concealedMatch(token, hidden, sentence, offset) {
  if (!hidden) return false;
  if (isTarget(token,hidden,sentence,offset)) return true;
  const target=normalize(hidden);
  const parts=normalize(token).split('-');
  return parts.some(part=>(parts.length>1 && isTarget(part,hidden,sentence,offset)) ||
    (target==='fulfill'||target==='fulfil') && /^fulfil(?:l|led|ling|s|ls)?$/.test(part));
}

module.exports = { search, searchLocal, searchTerm, lookup, notebookEntry, partsOfSpeech, examples, readingExamples, studyExamples, normalize, isTarget, concealedMatch, warmup, referenceEntry };
