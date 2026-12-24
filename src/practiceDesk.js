'use strict';
const {normalize,spellingKey}=require('./exampleWords');
const {guideFor,guideExamples,studyRecord}=require('./readingGuide');
const book=require('./readingBook');
const beijing=new Set(book.paperIndex.flatMap((p,i)=>p.group==='real'&&/^\d{4}-beijing$/.test(p.id)?[i]:[]));
const identity=c=>c.id+'\t'+normalize(c.word);
const key=s=>normalize(s).replace(/\s+/g,' ');
function mix(items,random=Math.random) {
  const list=items.slice();
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function sources(state,missed) {
  const errors=new Set(missed);
  const wrong=new Set();
  for (const event of state.events) {
    if (event.grade===1) wrong.add(event.cardId);
    else wrong.delete(event.cardId);
  }
  const groups={all:[],paper:[],priority:[],missed:[],learned:[]};
  for(const card of state.cards){
    if(state.homeDeck&&card.deck!==state.homeDeck) continue;
    groups.all.push(card);
    const stock=studyRecord(card.word);
    if (stock?.papers?.some(i=>beijing.has(i)&&!stock.choicesOnly?.includes(i))) groups.paper.push(card);
    if (card.priorityAt) groups.priority.push(card);
    if (errors.has(identity(card))||wrong.has(card.id)&&!card.familiar) groups.missed.push(card);
    if (card.schedule||card.graduatedAt||card.familiar) groups.learned.push(card);
  }
  return groups;
}
function mask(line,word) {
  const {isTarget}=require('./dictionary');
  const tokens=String(line||'');
  const needle=key(word);
  if(!needle)return '';
  if(needle.includes(' ')){
    const re=new RegExp('(^|[^a-z])'+needle.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+')+'(?=[^a-z]|$)','gi');
    const result=tokens.replace(re,'$1______');
    return result===tokens?'':result;
  }
  let found=false;
  const result=tokens.replace(/[A-Za-zÀ-ž]+(?:[-'’][A-Za-zÀ-ž]+)*/g,(token,index)=>{
    if(!isTarget(token,word,tokens,index)){
      if(!token.includes('-')||needle.includes('-'))return token;
      return token.replace(/[^-]+/g,(part,offset)=>{
        if(!isTarget(part,word,tokens,index+offset))return part;
        found=true;
        return '______';
      });
    }
    found=true;
    return '______';
  });
  return found?result:'';
}
function example(card,random) {
  const {studyExamples}=require('./dictionary');
  return mix(guideExamples(card,studyExamples(card),false),random).find(r=>!!r.zh&&!!mask(r.en,card.word));
}
function makeRound(cards,mode,length,random=Math.random) {
  const selected=new Map();
  const list=mix(cards,random);
  for(const card of list) {
    const id=spellingKey(card.word);
    if(selected.has(id)||!id)continue;
    const guide=guideFor(card.word);
    let line='',translation='',prompt='',answer=card.word;
    if(mode==='pairs'){
      const candidates=mix(guide?.patterns||[],random);
      const pair=candidates.find(p=>mask(p[0],card.word));
      if(!pair)continue;
      [line,translation]=pair;
      prompt=mask(line,card.word);
    }else if(mode==='context'||mode==='repeat'){
      const row=example(card,random);
      if(!row)continue;
      line=row.en;translation=row.zh;
      prompt=mode==='repeat'?line:mask(line,card.word);
    }
    selected.set(id,{card,answer,line,prompt,translation,mode});
    if(selected.size>=length) break;
  }
  const options=mix([...new Map(list.map(c=>[spellingKey(c.word),c])).values()],random);
  const group=[...selected.values()];
  for (const q of group){
    if (!['pairs','context'].includes(mode)) continue;
    const distractors=options.filter(c=>spellingKey(c.word)!==spellingKey(q.answer)&&
      c.meaning!==q.card.meaning&&!key(q.line).includes(key(c.word)));
    const code=c=>c.meaning?.match(/^([a-z]+)\./i)?.[1]||'';
    const near=distractors.filter(c=>code(c)===code(q.card));
    const choices=mix([...near,...distractors.filter(c=>code(c)!==code(q.card))].slice(0,3).map(c=>c.word).concat(q.answer),random);
    q.choices=choices.length>1?choices:null;
  }
  return group;
}
function answerMatches(word,input) {
  return !!input&&spellingKey(key(word))===spellingKey(key(input));
}
function revisedMisses(previous,card,ok) {
  const id=identity(card);
  const saved=previous.filter(k=>k!==id);
  if (!ok)saved.push(id);
  return saved;
}
// Detail screens may edit a card in place, move it, or delete it. Keep the
// current question and score only while they still refer to the same word.
function resumePractice(session,cards,deck) {
  if(!session)return null;
  const live=new Map(cards.map(card=>[card.id,card]));
  const questions=[],trials=[];
  let pos=0,result=null,typed='';
  session.questions.forEach((q,i)=>{
    const card=live.get(q.card.id);
    if(!card||deck&&card.deck!==deck||card.word!==q.answer)return;
    questions.push({...q,card});
    if(i<session.pos)pos++;
    if(session.trials[i])trials.push({...session.trials[i],card});
    if(i===session.pos){result=session.result;typed=session.typed||'';}
  });
  if(!questions.length)return null;
  return {...session,questions,trials,pos,result,typed};
}
function readMistakes(read){
  try {
    const data=JSON.parse(read('studioErrors')??'[]');
    if(Array.isArray(data)&&data.every(i=>typeof i==='string'))return {items:data,blocked:false};
  }catch{}
  return {items:[],blocked:true};
}
function puzzles(word,random=Math.random){
  const items=guideFor(word)?.patterns||[];
  return items.flatMap(([en,zh])=>{
    if(!zh||!mask(en,word))return [];
    const parts=en.trim().split(/\s+/);
    const slots=parts.map((part,index)=>/[A-Za-z]/.test(part)?index:-1).filter(index=>index!==-1);
    if(slots.length<2)return [];
    const answer=slots.map(index=>parts[index]);
    const bag=mix(answer,random);
    if(bag.every((value,i)=>value===answer[i]))bag.push(bag.shift());
    return [{en,zh,bag,answer,parts,slots}];
  });
}
module.exports={makeRound,sources,answerMatches,mask,revisedMisses,resumePractice,readMistakes,puzzles};
