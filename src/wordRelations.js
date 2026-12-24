'use strict';

const {normalize}=require('./exampleWords');
const kinds=['sense','phrase','form','paper'];
const paperLimit=24;
const pageSize=8;
const start=card=>({card,filter:'all',page:0,picked:''});

// Only unsaved dictionary results use a spelling as their identity. Learners
// can keep the same spelling in several decks with independent schedules.
function visitWord(trail,item) {
  const index=trail.findIndex(({card})=>card.id||item.id
    ? card.id===item.id
    : normalize(card.word)===normalize(item.word));
  if (index<0) return [...trail,start(item)];
  return [...trail.slice(0,index),{...trail[index],card:item}];
}

// SheetStage unmounts the atlas while a detail or editor is above it. Resolve
// every saved id again, including earlier stops that can still be revisited.
/** @param {any[]|null|undefined} saved @param {any[]} cards @param {any} [initial] */
function restoreTrail(saved,cards,initial) {
  /** @type {any[]} */
  const trail=[];
  for (const frame of saved?.length?saved:initial?[start(initial)]:[]) {
    const old=frame.card;
    const card=old.id?cards.find(item=>item.id===old.id):old;
    if (!card) continue;
    if (normalize(card.word)!==normalize(old.word)) {
      trail.push(start(card));
      break;
    }
    trail.push({...frame,card});
  }
  return trail.length?trail:[start(cards[0]||{word:'illustrate',dictionary:true})];
}

const stop=new Set(('the this that these those have has had get got should would could some any our their his her '+
  'into from with without over under where when what why whom who whose how through about onto off than and but '+
  'not nor for its was are will were been being your you one ones two done doing did does make take sth somebody '+
  'something someone really very all only also such other another oneself himself herself them myself can may must').split(' '));
const keywords=text=>new Set([...normalize(text).match(/[a-z]+(?:-[a-z]+)*/g)||[]].filter(w=>w.length>2&&!stop.has(w)));
const isBeijing=p=>p.province==='北京'||p.region?.startsWith('北京')||/^(?:bj-|beijing-|\d{4}-beijing$)/.test(p.id);

// The book, never the learner's cards, is the source of exam and usage evidence.
// Build the reverse index lazily and yield periodically on the JS thread.
async function buildIndex(book,guideFor,pause) {
  const words=new Map(),phrases=new Map();
  const papers=book.paperIndex.map(p=>({title:p.title,bj:isBeijing(p),year:p.year,real:p.group==='real',words:[]}));
  let started=Date.now();
  for (const card of book.cards) {
    const key=normalize(card.word);
    const row={key,papers:[],phrases:new Map()};
    words.set(key,row);
    for (const id of new Set(card.papers)) {
      if (!papers[id]||card.choicesOnly?.includes(id)) continue;
      papers[id].words.push(row);
      row.papers.push(id);
    }
    for (const pair of guideFor(key)?.patterns||[]) {
      for (const token of keywords(pair[0])) {
        if (token===key||row.phrases.has(token)) continue;
        row.phrases.set(token,pair);
        if (!phrases.has(token)) phrases.set(token,[]);
        phrases.get(token).push(row);
      }
    }
    if (pause&&Date.now()-started>=5) {await pause();started=Date.now();}
  }
  return {words,phrases,papers};
}

let pending;
function atlasIndex() {
  if (!pending) pending=buildIndex(require('./readingBook'),require('./reference').guideFor,
    ()=>new Promise(resolve=>setTimeout(resolve,0))).catch(error=>{pending=null;throw error;});
  return pending;
}

// Compare body matches only. Give Beijing papers precedence, then prefer
// repeated intersections over ubiquitous words that occur in almost every paper.
function paperPeers(index,key) {
  const list=index.words.get(key)?.papers;
  if (!list?.length) return [];
  const matches=new Map();
  for (const id of list) {
    const p=index.papers[id];
    const weight=(p.bj?4:0)+(p.real?2:1);
    for (const row of p.words) {
      if (row.key===key) continue;
      let m=matches.get(row.key);
      if (!m) {
        m={word:row.key,id,weight,count:0,bj:0,score:0,total:row.papers.length};
        matches.set(row.key,m);
      }
      if (weight>m.weight||weight===m.weight&&p.year>index.papers[m.id].year) {
        m.id=id;m.weight=weight;
      }
      m.count++;
      if (p.bj) m.bj++;
      m.score+=weight;
    }
  }
  for (const m of matches.values()) m.score/=Math.sqrt(m.total+4);
  return [...matches.values()].sort((a,b)=>b.weight-a.weight||b.score-a.score||b.count-a.count).slice(0,paperLimit);
}

function wordRelations(index,word,info={}) {
  const key=normalize(word),base=normalize(info.key)||key;
  const byWord=new Map();
  function add(raw,kind,group,title,detail) {
    if (typeof raw!=='string') return;
    const name=raw.replace(/_/g,' ').trim(),id=normalize(name);
    if (!id||id===key||(kind==='sense'&&id===base)) return;
    if (!byWord.has(id)) byWord.set(id,{key:id,word:name,links:[]});
    const node=byWord.get(id);
    if (!node.links.some(link=>link.kind===kind)) node.links.push({kind,group,title,detail});
  }

  // A thesaurus neighbor is licensed by ONE particular English definition.
  for (const [pos,definition,near] of info.senses||[]) {
    for (const peer of near||[]) add(peer,'sense',pos+' '+definition,'对应 '+base+' 的义项',pos+'  '+definition);
  }
  if (base!==key) add(base,'form',base,'参考词典中的原形',word+' → '+base);
  for (const [label,form] of info.forms||[]) add(form,'form',base,base+' 的'+label,base+' → '+form);

  // Only literal whole-word matches. There is no inferred etymology here.
  const row=index.words.get(key);
  const phrase=pair=>pair.join('  ·  ');
  const self=new Set([base,...(info.forms||[]).map(([,form])=>normalize(form))]);
  for (const [token,pair] of row?.phrases||[]) {
    if (!self.has(token)) add(token,'phrase',pair[0],'出现在 '+word+' 的搭配中',phrase(pair));
  }
  for (const peer of index.phrases.get(key)||[]) {
    const pair=peer.phrases.get(key);
    add(peer.key,'phrase',pair[0],word+' 出现在这个词的搭配中',phrase(pair));
  }
  for (const [token,pair] of row?.phrases||[]) {
    if (self.has(token)) continue;
    const peers=index.phrases.get(token);
    if (!peers||peers.length>24) continue;
    for (const peer of peers) add(peer.key,'phrase','token:'+token,'两组搭配都用到了 '+token,
      phrase(pair)+'\n'+phrase(peer.phrases.get(token)));
  }
  for (const m of paperPeers(index,key)) {
    const p=index.papers[m.id];
    add(m.word,'paper',m.id,'同见于 '+m.count+' 份试卷正文'+(m.bj?'，北京卷 '+m.bj+' 份':''),
      p.title+' · '+(p.real?'真题':'模拟')+'。同卷不一定同篇或近义。');
  }
  return [...byWord.values()];
}

// Interleave the available relation types. A word with several reasons has
// one visible node but is available in each matching filter.
function selectNodes(nodes,filter='all') {
  const order=filter==='all'?kinds:[filter];
  const groups=order.map(kind=>nodes.filter(n=>n.links.some(l=>l.kind===kind)));
  const seen=new Set(),rows=[];
  const positions=groups.map(()=>0);
  for (;;) {
    const before=rows.length;
    groups.forEach((group,i)=>{
      while (positions[i]<group.length&&seen.has(group[positions[i]].key)) positions[i]++;
      const n=group[positions[i]++];
      if (!n) return;
      const link=n.links.find(l=>l.kind===order[i]);
      rows.push({...n,link});seen.add(n.key);
    });
    if (rows.length===before) return rows;
  }
}

function sameEvidence(a,b) {
  return a.link.kind===b.link.kind&&a.link.group===b.link.group;
}

// Two empty central channels carry the long arcs. No label has to be measured
// before the first paint, and all tap targets remain disjoint at 320 points.
function starLayout(w,h,count) {
  const slots=[
    [.270,.091,.336,.177,.438],[.730,.909,.664,.823,.438],
    [.821,.298,.642,.312,.350],[.179,.702,.358,.688,.350],
    [.730,.091,.664,.177,.438],[.270,.909,.336,.823,.438],
    [.179,.298,.358,.312,.350],[.821,.702,.642,.688,.350],
  ];
  if (count<=4) {
    for (const i of [0,1,4,5]) {
      slots[i][1]=i%2?.79:.21;
      slots[i][3]=i%2?.70:.30;
    }
  }
  const which=count<=4?[0,1,4,5]:[0,1,2,3,4,5,6,7];
  return which.slice(0,count).map(i=>{
    const [x,y,px,py,width]=slots[i];
    return {left:(x-width/2)*w,top:y*h-24,width:width*w,height:48,x:px*w,y:py*h};
  });
}
module.exports={atlasIndex,buildIndex,wordRelations,selectNodes,sameEvidence,starLayout,kinds,pageSize,paperLimit,
  visitWord,restoreTrail};
