'use strict';
const {normalize,spellingKey}=require('./exampleWords');
const {guideFor,guideExamples,studyRecord}=require('./readingGuide');
const {dayAlbum,dayRows,localDay}=require('./dayCardsData');
const {latestActualAnswers}=require('./learningIndex');
const {formatFor,isOral}=require('./practiceFormats');
const {recallMeaning,inflectionPrompt,particlePrompt,contains}=require('./practicePrompts');
const book=require('./readingBook');
const beijing=new Set(book.paperIndex.flatMap((p,i)=>p.group==='real'&&/^\d{4}-beijing$/.test(p.id)?[i]:[]));
const legacyIdentity=c=>c.id+'\t'+normalize(c.word);
// The old delimiter key is unambiguous for ordinary IDs. Imported opaque IDs
// or words containing a tab need structured encoding; never rename user IDs.
const identity=c=>c.id.includes('\t')||normalize(c.word).includes('\t')?'v2:'+JSON.stringify([c.id,normalize(c.word)]):legacyIdentity(c);
// A delimiter key containing multiple tabs cannot be proven unambiguous
// historically even when only one matching card remains after deletions.
// Retain such old raw markers but never infer an owner; fresh answers use v2.
function isMissed(errors,card,_cards){return errors.has(identity(card));}
const key=s=>normalize(s).replace(/\s+/g,' ');
const answerKey=s=>spellingKey(s).replace(/\s+/g,' ');
const pos=c=>c.meaning?.match(/^([a-z]+)\./i)?.[1]||'';
function mix(items,random=Math.random) {
  const list=items.slice();
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
// Practice mistakes have their own source. Only a formal learning or review
// answer changes which words go first, as in the daily reader.
function latestAnswers(state,now){return latestActualAnswers(state.events,now);}
function priorityIds(state,_missed,now=Date.now()){
  const last=latestAnswers(state,now);
  return new Set(state.cards.filter(c=>(!state.homeDeck||c.deck===state.homeDeck)&&
    !c.familiar&&last.get(c.id)?.grade===1).map(c=>c.id));
}
function sources(state,missed,now=Date.now()) {
  const errors=new Set(missed);
  const last=latestAnswers(state,now);
  const groups={today:[],days3:[],days7:[],days30:[],all:[],paper:[],priority:[],missed:[],practiceMissed:[],learned:[]};
  for(const card of state.cards){
    if(state.homeDeck&&card.deck!==state.homeDeck) continue;
    groups.all.push(card);
    const stock=studyRecord(card.word);
    if (stock?.papers?.some(i=>beijing.has(i)&&!stock.choicesOnly?.includes(i))) groups.paper.push(card);
    if (card.priorityAt) groups.priority.push(card);
    const practiceMiss=isMissed(errors,card,state.cards);
    if (practiceMiss)groups.practiceMissed.push(card);
    if (practiceMiss||last.get(card.id)?.grade===1&&!card.familiar) groups.missed.push(card);
    if (card.schedule||card.graduatedAt||card.familiar) groups.learned.push(card);
  }
  // Include today in every window. Civil dates can span 23 or 25 hours.
  const today=localDay(now);
  function start(n){
    const d=new Date(today);
    return d.setDate(d.getDate()+1-n);
  }
  const third=start(3),seventh=start(7),month=start(30);
  const album=dayAlbum({cards:groups.all,events:state.events.filter(e=>e.time>=month)},now);
  const seen=new Set();
  for(const day of album.dates){
    if(day<month)break;
    // Reuse the daily reader's direct 熟 marks and spelling/timestamp rules.
    for(const [spelling,{card}] of dayRows(album,day)){
      if(seen.has(spelling))continue;
      seen.add(spelling);
      if(day===today)groups.today.push(card);
      if(day>=third)groups.days3.push(card);
      if(day>=seventh)groups.days7.push(card);
      groups.days30.push(card);
    }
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
function exampleRows(card,random) {
  const {studyExamples}=require('./dictionary');
  return mix(guideExamples(card,studyExamples(card),false),random);
}
function example(card,random) {
  return exampleRows(card,random).find(r=>!!r.zh&&!!mask(r.en,card.word));
}
function makeRound(cards,mode,length,random=Math.random,priority=undefined) {
  if(!(length>0)||!formatFor(mode))return [];
  const selected=new Map();
  const list=mix(cards,random);
  // Shuffle once, then partition. Keep distractors drawn from the original
  // selection, including when the priority group fills the entire round.
  const ordered=priority?.size?
    list.filter(c=>priority.has(c.id)).concat(list.filter(c=>!priority.has(c.id))):list;
  for(const card of ordered) {
    const id=answerKey(card.word);
    if(selected.has(id)||!id)continue;
    let line='',translation='',prompt='',answer=card.word,contextZh='',sense='';
    if(mode==='inflect'||mode==='particle'){
      const gap=mode==='inflect'?
        inflectionPrompt(card,exampleRows(card,random)):
        particlePrompt(card,mix(guideFor(card.word)?.patterns||[],random));
      if(gap)selected.set(id,{card,answer,mode,...gap});
      if(selected.size>=length)break;
      continue;
    }else if(mode==='recall'){
      translation=recallMeaning(card);
      if(!translation)continue;
      // A masked context is an optional hint. A personal card with just a
      // meaning must also be usable without a dictionary or sound.
      if(card.example||card.examples?.length||card.inNotebook||studyRecord(card.word)?.id===card.id){
        const row=example(card,random);
        if(row&&!row.en.includes('______')){
          const cue=mask(row.en,card.word);
          if(!contains(cue,card.word)){line=row.en;prompt=cue;contextZh=row.zh;sense=row.sense;}
        }
      }
    }else if(mode==='pairs'){
      const candidates=mix(guideFor(card.word)?.patterns||[],random);
      const pair=candidates.find(p=>mask(p[0],card.word));
      if(!pair)continue;
      [line,translation]=pair;
      prompt=mask(line,card.word);
    }else if(mode==='context'||isOral(mode)){
      const row=example(card,random);
      if(!row)continue;
      line=row.en;translation=row.zh;
      if(mode==='context')sense=row.sense;
      prompt=mode==='context'?mask(line,card.word):mode==='blind'?'':line;
    }
    selected.set(id,{card,answer,line,prompt,translation,mode,...(contextZh?{contextZh}:{}),
      ...(typeof sense==='string'&&sense?{sense}:{})});
    if(selected.size>=length) break;
  }
  const group=[...selected.values()];
  if(!group.length||!['pairs','context'].includes(mode))return group;
  // Normalize each potential choice once per round. The same spelling rules
  // must govern both deduplication and scoring, including multiword entries.
  const options=new Map();
  for(const card of list){
    const id=answerKey(card.word);
    if(id&&!options.has(id))options.set(id,{card,word:key(card.word),kind:pos(card)});
  }
  const pool=mix([...options],random);
  let start=0;
  for(const [answer,q] of selected){
    const line=key(q.line),kind=pos(q.card);
    const near=[],other=[];
    // Walk the shuffled pool in rotation so questions with the same part of
    // speech don't keep revealing the same three distractors.
    for(let i=0;i<pool.length;i++){
      const [id,c]=pool[start];
      start=(start+1)%pool.length;
      if(id===answer||c.card.meaning===q.card.meaning||line.includes(c.word))continue;
      if(c.kind===kind)near.push(c.card.word);
      else if(other.length<3)other.push(c.card.word);
      if(near.length===3)break;
    }
    const choices=mix([...near,...other].slice(0,3).concat(q.answer),random);
    q.choices=choices.length>1?choices:null;
    if(q.choices)q.choiceIds=q.choices.map(word=>options.get(answerKey(word)).card.id);
  }
  return group;
}
// Revisit the actual missed material, even if a word has several meanings.
// A single wrong choice must not turn into a different, free-text exercise.
function retryRound(session,cards,random=Math.random){
  const ids=new Set(cards.map(c=>c.id));
  const questions=mix(session.questions.filter(q=>ids.has(q.card.id)),random);
  if(questions.length>1&&questions[0]===session.questions.at(-1))questions.push(questions.shift());
  return questions.map(q=>{
    if(!q.choices)return {...q};
    const order=mix(q.choices.map((_,i)=>i),random);
    const old=q.choices.findIndex(word=>answerMatches(word,q.answer));
    if(order[old]===old)order.push(order.shift());
    return {...q,choices:order.map(i=>q.choices[i]),...(q.choiceIds?{choiceIds:order.map(i=>q.choiceIds[i])}:{})};
  });
}
function answerMatches(word,input) {
  const entered=answerKey(input);
  return !!entered&&answerKey(word)===entered;
}
function revisedMisses(previous,card,ok,cards=undefined) {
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
  let pos=0,result=null,typed='',hint=false,contextHint=false;
  session.questions.forEach((q,i)=>{
    const card=live.get(q.card.id);
    if(!card||deck&&card.deck!==deck||card.word!==q.answer||q.card.dailyTemporary===true&&card.dailyTemporary!==true)return;
    questions.push({...q,card});
    if(i<session.pos)pos++;
    if(session.trials[i])trials.push({...session.trials[i],card});
    if(i===session.pos){result=session.result;typed=session.typed||'';hint=!!session.hint;contextHint=!!session.contextHint;}
  });
  if(!questions.length)return null;
  const resumed={...session,questions,trials,pos,result,typed};
  if('hint' in session)resumed.hint=hint;
  if('contextHint' in session)resumed.contextHint=contextHint;
  return resumed;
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
module.exports={makeRound,retryRound,sources,priorityIds,answerMatches,mask,revisedMisses,resumePractice,readMistakes,puzzles};
