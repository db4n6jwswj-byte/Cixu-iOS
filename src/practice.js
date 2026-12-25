'use strict';

// Exercises beside the plan of study. They never change what is due.
const {inflection,normalize,spellingKey} = require('./exampleWords');
const {status} = require('./model');

const size = 10;
const token = /[a-zÀ-ž]+(?:['’][a-zÀ-ž]+)*/gi;
const gap = '______';

function shuffle(items, random = Math.random) {
  const list = items.slice();
  for (let i=list.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1));
    [list[i],list[j]] = [list[j],list[i]];
  }
  return list;
}

// The line without the word, or '' if it has the word in another form, which
// no option would fit into, or would still show it somewhere else.
function blank(line, word) {
  const wanted = normalize(word).split(/[\s-]+/).filter(Boolean);
  if (!wanted.length || !line) return '';
  const words = [...line.matchAll(token)].map(({0:text,index}) => ({key:normalize(text),from:index,to:index+text.length}));
  const spans = [];
  for (let i=0; i<=words.length-wanted.length; i++) {
    const run = words.slice(i,i+wanted.length);
    if (!run.every(({key},n) => key === wanted[n])) continue;
    const {from} = run[0], {to} = run[run.length-1];
    // Part of a longer word, such as "energy" in "energy-saving".
    if (/[-‐‑]/.test(line[from-1] || '') || /[-‐‑]/.test(line[to] || '')) return '';
    if (run.some((part,n) => n && !/^[\s-]+$/.test(line.slice(run[n-1].to,part.from)))) continue;
    spans.push([from,to]);
    i += wanted.length-1;
  }
  if (!spans.length) return '';
  const inside = at => spans.some(([from,to]) => at >= from && at < to);
  const root = inflection(wanted[0]);
  if (words.some(({key,from}) => !inside(from) && wanted.length === 1 &&
    (inflection(key) === root || key.length > 4 && root.length > 4 && key.startsWith(root)))) return '';
  let text = '', end = 0;
  for (const [from,to] of spans) { text += line.slice(end,from) + gap; end = to; }
  return text + line.slice(end);
}

// Which words there are to practise. The answer counts that was given last.
function sources(state, now = Date.now()) {
  const last = new Map(), today = new Date(now).setHours(0,0,0,0);
  for (const event of state.events) last.set(event.cardId,event);
  const own = state.cards.filter(card => !state.homeDeck || card.deck === state.homeDeck);
  const learned = own.filter(card => status(card) !== 'new');
  return {
    // A review can also end with 熟词, which is no answer.
    today:learned.filter(card => Math.max(last.get(card.id)?.time ?? 0,card.familiarLearnedAt ?? 0,card.familiarReviewedAt ?? 0) >= today),
    missed:learned.filter(card => !card.familiar && last.get(card.id)?.grade === 1),
    learned,all:own,
  };
}

// The ones that have any words, with how many.
const names = [['today','今天学的'],['missed','上次不认识的'],['learned','学过的'],['all','整个词库']];
const ranges = found => names.filter(([id]) => found[id].length).map(([id,label]) => [id,label,found[id].length.toLocaleString()+' 词']);

const kinds = {vt:'v',vi:'v',aux:'v',num:'adj',a:'adj',ad:'adv'};
function kindsOf(meaning) {
  const found = new Set([...String(meaning || '').matchAll(/(?:^|[\n;；，,&/])\s*([a-z]+)\./g)].map(([,kind]) => kinds[kind] || kind));
  return [...found].sort().join(' ');
}
// What a meaning says, without the notes in brackets.
function sensesOf(meaning) {
  return String(meaning || '').replace(/[（(【\[][^）)】\]]*[）)】\]]/g,'').split(/[^\u3400-\u9fff]+/)
    .map(sense => sense.replace(/^(?:使|被|把|将|令)(?=..)/,'').replace(/(?<=..)[的地]$/,'')).filter(Boolean);
}
function alike(a, b) {
  return a.some(one => b.some(other => one === other ||
    one.length > 1 && other.length > 1 && (one.includes(other) || other.includes(one))));
}

const vowel = word => /^[aeiou]/i.test(word);
/** One question: a phrase or a sentence with a gap, and four words for it.
 * @typedef {{card:any,answer:string,line:string,text:string,translation:string,options:{word:string,meaning:string}[]}} Question */

// Every option is seen once in a whole round, the answers of other questions
// among them. So neither coming back nor being new tells anything about it.
/** @returns {Question[]} */
function makeRound(cards, {examplesOf, others = [], recent = new Set(), length = size, random = Math.random, collocations = false}) {
  const phrases = require('../assets/collocations.json');
  const seen = new Set(), questions = [];
  for (const card of fresh(cards,recent,random)) {
    if (questions.length === length) break;
    const key = normalize(card.word);
    if (!key || seen.has(spellingKey(key))) continue;
    const own = Object.hasOwn(phrases,key) ? phrases[key] : [];
    const lines = collocations ? shuffle(own,random) : [...shuffle(examplesOf(card).filter(row => row.zh && row.en.length < 150),random).map(row => [row.en,row.zh]),
      ...shuffle(own,random)];
    let text = '';
    const found = lines.find(([en]) => (text = blank(en,card.word)));
    if (!found) continue;
    seen.add(spellingKey(key));
    questions.push({card,answer:card.word.trim(),line:found[0],text,translation:found[1],options:[]});
  }
  // Words this person has met come first, or the only known one would be right.
  const pool = [];
  const met = card => status(card) !== 'new';
  for (const group of [cards.filter(met),others.filter(met),others]) {
    for (const card of shuffle(group,random).slice(0,1500)) {
      const key = spellingKey(card.word);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      pool.push({word:card.word.trim(),meaning:card.meaning,key:normalize(card.word),
        kinds:kindsOf(card.meaning).split(' '),senses:sensesOf(card.meaning)});
    }
  }
  const used = new Set();
  for (const question of questions) {
    const {answer,card,text,translation} = question;
    const key = normalize(answer), own = kindsOf(card.meaning).split(' '), senses = sensesOf(card.meaning), several = key.includes(' ');
    const article = /\b(an?)\s+_/i.exec(text)?.[1].toLowerCase();
    const fits = option => !used.has(option) && !alike(option.senses,senses) &&
      !option.senses.some(sense => sense.length > 1 && translation.includes(sense)) &&
      option.key.slice(0,5) !== key.slice(0,5) && !normalize(question.line).includes(option.key);
    const sounds = option => !article || vowel(option.key) === (article === 'an');
    // From strict to loose: a small list may have nothing better to offer.
    const tests = [
      option => option.kinds.join() === own.join() && option.key.includes(' ') === several && sounds(option),
      option => own.every(kind => option.kinds.includes(kind)) && sounds(option),
      option => option.kinds.some(kind => own.includes(kind)) && sounds(option),
      sounds,
      () => true,
    ];
    const chosen = [];
    for (const suits of tests) for (const option of pool) {
      if (chosen.length === 3) break;
      if (!suits(option) || !fits(option)) continue;
      used.add(option);
      chosen.push({word:option.word,meaning:option.meaning});
    }
    question.options = shuffle([...chosen,{word:answer,meaning:card.meaning}],random);
  }
  return questions.filter(({options}) => options.length > 1);
}

// What was not asked a moment ago comes first.
function fresh(cards, recent, random) {
  const mixed = shuffle(cards,random);
  return recent.size ? [...mixed.filter(card => !recent.has(card.id)),...mixed.filter(card => recent.has(card.id))] : mixed;
}

// The words for one round, each spelling once. "Suits" leaves out those that an
// exercise can do nothing with.
function dictation(cards, {recent = new Set(), length = size, suits = _card => true, random = Math.random} = {}) {
  const seen = new Set(), round = [];
  for (const card of fresh(cards,recent,random)) {
    if (round.length === length) break;
    const key = spellingKey(card.word);
    if (!key || seen.has(key) || !suits(card)) continue;
    seen.add(key);
    round.push(card);
  }
  return round;
}

module.exports = {makeRound,dictation,sources,ranges,blank,shuffle,gap,size};
