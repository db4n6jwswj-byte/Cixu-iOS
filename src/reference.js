'use strict';

// What is known about a word beyond its card: set phrases, English definitions,
// inflections and the papers it stood in. None of it becomes part of a card, a
// backup or the study history, and nothing is read before a word asks for it.
const {normalize,spellingKey,inflection}=require('./exampleWords');

let usage,subjects,studyWords,opening;
const pages=new Map();
const own=(rows,key)=>Object.hasOwn(rows,key)?rows[key]:undefined;
function guideFor(word) {
  usage||=require('../assets/usage.json');
  const row=own(usage,normalize(word))||own(usage,spellingKey(word));
  return row&&{patterns:row[0],note:row[1]||''};
}
function topicFor(word) {
  subjects||={...require('../assets/subject-terms.json'),...require('../assets/reading-phrases.json')};
  return own(subjects,normalize(word));
}

const isBeijing=p=>p.province==='北京'||p.region?.startsWith('北京')||/^(?:bj-|beijing-|\d{4}-beijing$)/.test(p.id);
function evidence(word) {
  studyWords||=new Map(require('./readingBook').cards.map(card=>[normalize(card.word),card]));
  const entry=studyWords.get(normalize(word));
  if (!entry?.papers?.length) return null;
  const index=require('./readingBook').paperIndex;
  const rows=Array.from(new Set(entry.papers),i=>{
    const p=index[i];
    return {id:p.id,year:p.year,title:p.title,bj:isBeijing(p),real:p.group==='real',only:entry.choicesOnly?.includes(i)===true};
  }).sort((a,b)=>Number(a.only)-Number(b.only)||Number(b.bj)-Number(a.bj)||Number(b.real)-Number(a.real)||b.year-a.year);
  const body=rows.filter(row=>!row.only), real=body.filter(row=>row.real).length;
  return {rows,real,mock:body.length-real,only:rows.length-body.length};
}

// More sentences, one for each meaning.
function usageExamples(word) {
  return (own(require('../assets/usage-examples.json'),normalize(word))||[]).map(([en,zh,usage])=>({en,zh,usage}));
}

const labels=[['s','复数'],['3','第三人称单数'],['p','过去式'],['d','过去分词'],['i','现在分词'],['r','比较级'],['t','最高级']];
function formGroups(forms) {
  const grouped=new Map();
  for (const [key,label] of labels) {
    const form=forms?.[key];
    if (form) grouped.set(form,[...(grouped.get(form)||[]),label]);
  }
  return [...grouped].map(([form,names])=>[names.join(' / '),form]);
}
function englishFor(key,rows) {
  const topic=topicFor(key), edited=own(require('../assets/reading-english.json'),key);
  if (topic) return [[topic[0].split(' ')[0],topic[1],[]],...(key.includes(' ')?[]:rows||[])];
  return edited?[[...edited,[]]]:rows||[];
}

async function record(key) {
  if (!/^[a-z -]+$/.test(key)) return null;
  const db=await (opening||=require('./dictionaryDb').openReference().catch(error=>{opening=undefined;throw error;}));
  const {ends}=db.manifest;
  let low=0,high=ends.length;
  while (low<high) {
    const middle=(low+high)>>>1;
    if (ends[middle]<key) low=middle+1; else high=middle;
  }
  if (low===ends.length) return null;
  const name='r'+String(low).padStart(4,'0');
  if (!pages.has(name)) {
    pages.set(name,db.read(name).catch(error=>{pages.delete(name);throw error;}));
    if (pages.size>12) pages.delete(pages.keys().next().value);
  }
  return (await pages.get(name)).find(row=>row[0]===key)||null;
}

// A form is explained by its root only if it has no definition of its own:
// "rose" is a flower as well.
async function referenceEntry({word,lemma=''}) {
  const term=normalize(word), info=await record(term);
  const parent=normalize(lemma||inflection(term)||'');
  const root=parent&&parent!==term&&!info?.[1]?.length&&!topicFor(term)?await record(parent):null;
  const key=root?parent:term, data=root||info;
  return {key,forms:formGroups(data?.[2]),levels:data?.[3]||[],senses:englishFor(key,data?.[1])};
}
module.exports={guideFor,topicFor,evidence,usageExamples,formGroups,englishFor,referenceEntry};
