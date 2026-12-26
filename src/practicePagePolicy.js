'use strict';
const {resumePractice,readMistakes,revisedMisses,answerMatches}=require('./practiceDesk');
const {formatFor,isOral,isGap,solution}=require('./practiceFormats');
const {validGap}=require('./practicePrompts');
const key='studio-session-v1';
// Scope prevents a paused recommendation from reopening another word/deck.
function practiceScope(memo,deck){
  return JSON.stringify([memo.source||'studio',deck||'',...(memo.ids||[]).slice().sort()]);
}
function validSession(session){
  if(!session||!formatFor(session.mode)||
    !Array.isArray(session.questions)||session.questions.length<1||session.questions.length>100||
    !Number.isInteger(session.pos)||session.pos<0||session.pos>session.questions.length||
    !Array.isArray(session.trials)||session.trials.length!==session.pos+Number(!!session.result)||
    (session.result!=null&&(typeof session.result.ok!=='boolean'||typeof session.result.value!=='string'))||
    (session.typed!=null&&typeof session.typed!=='string')||
    (session.hint!=null&&typeof session.hint!=='boolean')||
    (session.contextHint!=null&&typeof session.contextHint!=='boolean')||
    (session.run!=null&&(!Number.isSafeInteger(session.run)||session.run<1)))return false;
  if(session.result&&session.pos===session.questions.length)return false;
  const ids=new Set();
  for(const q of session.questions){
    if(!q||typeof q.card?.id!=='string'||!q.card.id||ids.has(q.card.id)||typeof q.answer!=='string'||q.card.word!==q.answer||
       (q.mode!=null&&q.mode!==session.mode)||typeof q.line!=='string'||typeof q.prompt!=='string'||typeof q.translation!=='string')return false;
    ids.add(q.card.id);
    if(q.sense!=null&&typeof q.sense!=='string')return false;
    if(isGap(session.mode)?q.mode!==session.mode||!validGap(q):q.solution!=null)return false;
    if(session.mode==='recall'&&(!q.translation.trim()||(q.contextZh!=null&&typeof q.contextZh!=='string')))return false;
    if(session.mode==='blind'&&!q.line.trim())return false;
    if(q.choiceIds!=null&&(!Array.isArray(q.choiceIds)||q.choiceIds.length!==q.choices?.length||
       q.choiceIds.some(id=>typeof id!=='string')))return false;
    if(q.choices!=null){
      if(!['context','pairs'].includes(session.mode)||!Array.isArray(q.choices)||q.choices.length<2||q.choices.length>4||
        q.choices.some(c=>typeof c!=='string'||!c.trim())||q.choices.filter(c=>answerMatches(q.answer,c)).length!==1||
        q.choices.some((choice,i)=>q.choices.slice(0,i).some(prior=>answerMatches(prior,choice))))return false;
    }
  }
  if(!session.trials.every((trial,i)=>trial?.card?.id===session.questions[i]?.card?.id&&trial.card.word===session.questions[i].card.word&&
    typeof trial.ok==='boolean'&&(trial.assisted==null||typeof trial.assisted==='boolean')&&
    (trial.attempted==null||typeof trial.attempted==='string'&&trial.attempted.length<=64)))return false;
  if(session.result){
    const trial=session.trials[session.pos];
    if(trial.ok!==session.result.ok||session.result.ok!==(isOral(session.mode)||answerMatches(solution(session.questions[session.pos]),session.result.value)))return false;
  }
  return true;
}
function snapshot(session){
  // Save choices and exact answer state but not a second complete wordbook.
  const reference=card=>({id:card.id,word:card.word,...(card.dailyTemporary===true?{dailyTemporary:true}:{})});
  return {...session,questions:session.questions.map(q=>({...q,card:reference(q.card)})),
    trials:session.trials.map(t=>({...t,card:reference(t.card)}))};
}
function readRecord(read){
  const data=read(key);
  if(data==null)return null;
  const saved=JSON.parse(data);
  if(!saved||typeof saved.scope!=='string'||!validSession(saved.session))throw Error('练习位置暂时无法读取');
  return saved;
}
function recoverOther(saved,cards){
  let source,deck,ids;
  try{[source,deck,...ids]=JSON.parse(saved.scope);}catch{return null;}
  if(!['studio','library','recommendation'].includes(source)||typeof deck!=='string'||ids.some(id=>typeof id!=='string'))return null;
  const available=cards.slice();
  if(source==='recommendation'){
    const {dailyCard}=require('./dailyWord');
    for(const item of saved.session.questions){
      const reference=item.card;
      const base='daily-practice:'+reference.word;
      const legacy=reference.dailyTemporary!==true&&reference.id===base;
      const named=reference.dailyTemporary===true&&(reference.id===base||reference.id.startsWith(base+'~')&&/^\d+$/.test(reference.id.slice(base.length+1)));
      if(!(legacy||named)||!ids.includes(reference.id)||available.some(c=>c.id===reference.id))continue;
      try{const card=dailyCard(reference.word);available.push({...card,id:reference.id,dailyTemporary:true});}catch{}
    }
  }
  const session=resumePractice(saved.session,available,source==='recommendation'?'':deck);
  return session?{session,scope:saved.scope,origin:source,blocked:false,otherScope:false}:null;
}
function readPracticeRecord(read,scope,cards,deck,allowAny=false){
  try{
    const saved=readRecord(read);
    if(!saved)return {session:null,blocked:false,otherScope:false};
    if(saved.scope!==scope)return allowAny&&recoverOther(saved,cards)||{session:null,blocked:false,otherScope:true};
    return {session:resumePractice(saved.session,cards,deck),blocked:false,otherScope:false};
  }catch{return {session:null,blocked:true,otherScope:false};}
}
function readPracticeSession(read,scope,cards,deck){return readPracticeRecord(read,scope,cards,deck).session;}
function persistPracticeSession(read,write,scope,session){
  // Read first even when writing a new group. An unavailable/corrupt
  // preference is not an empty one; do not erase unknown paused progress.
  const previous=readRecord(read);
  if(session){
    if(!validSession(session))throw Error('练习位置无效');
    write(key,JSON.stringify({scope,session:snapshot(session)}));
  }else if(previous?.scope===scope)write(key,null);
}
// Explicit user action only: preserve corrupt raw bytes before clearing the
// unusable preference. A readable valid session is never quarantined.
function archiveInvalidPractice(read,write,now=Date.now()){
  const raw=read(key);
  if(raw==null)return false;
  try{readRecord(()=>raw);return false;}catch{}
  const backupKey='studio-session-invalid-v1-'+now;
  if(read(backupKey)!=null)throw Error('已有恢复备份，请稍后重试');
  write(backupKey,raw); // A failed backup must not permit clearing the source.
  write(key,null);
  return true;
}
// Derive the optional mistake ledger from durable answered trials. Replaying
// the same group is idempotent for each word and recovers a crash between
// saving the answer and writing the secondary ledger. Never add temp cards.
function syncPracticeMistakes(read,write,group,cards){
  const current=readMistakes(read);
  if(!group||isOral(group.mode))return {...current,pending:false};
  let items=current.items;
  const byId=new Map(cards.map(card=>[card.id,card]));
  const relevant=group.trials.filter(trial=>{const card=byId.get(trial.card.id);return card?.word===trial.card.word&&trial.card.dailyTemporary!==true;});
  if(!relevant.length)return {...current,pending:false};
  if(current.blocked)return {...current,pending:true};
  // Helped success counts in the summary but cannot retire a past mistake.
  for(const trial of relevant)if(!trial.ok||!trial.assisted)items=revisedMisses(items,byId.get(trial.card.id),trial.ok,cards);
  if(JSON.stringify(items)===JSON.stringify(current.items))return {...current,pending:false};
  try{write('studioErrors',JSON.stringify(items));return {items,blocked:false,pending:false};}
  catch{return {items,blocked:false,pending:true};}
}
function archiveInvalidMistakes(read,write,now=Date.now()){
  const raw=read('studioErrors');
  if(raw==null||!readMistakes(()=>raw).blocked)return false;
  const backupKey='studio-errors-invalid-v1-'+now;
  if(read(backupKey)!=null)throw Error('已有恢复备份，请稍后重试');
  write(backupKey,raw);
  write('studioErrors','[]');
  return true;
}
const practicePresentation=Object.freeze({presentationStyle:'fullScreen',transparent:false,allowSwipeDismissal:false});
module.exports={practiceScope,validSession,readPracticeRecord,readPracticeSession,persistPracticeSession,archiveInvalidPractice,syncPracticeMistakes,archiveInvalidMistakes,practicePresentation};
