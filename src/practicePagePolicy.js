'use strict';
const {resumePractice}=require('./practiceDesk');
const key='studio-session-v1';
// Scope prevents a paused recommendation from reopening another word/deck.
function practiceScope(memo,deck){
  return JSON.stringify([memo.source||'studio',deck||'',...(memo.ids||[]).slice().sort()]);
}
function validSession(session){
  if(!session||!['context','pairs','dictation','repeat'].includes(session.mode)||
    !Array.isArray(session.questions)||session.questions.length<1||session.questions.length>100||
    !Number.isInteger(session.pos)||session.pos<0||session.pos>session.questions.length||
    !Array.isArray(session.trials)||session.trials.length!==session.pos+Number(!!session.result)||
    (session.result!=null&&(typeof session.result.ok!=='boolean'||typeof session.result.value!=='string'))||
    (session.typed!=null&&typeof session.typed!=='string'))return false;
  if(session.result&&session.pos===session.questions.length)return false;
  const ids=new Set();
  return session.questions.every(q=>q&&typeof q.card?.id==='string'&&
    !ids.has(q.card.id)&&ids.add(q.card.id)&&typeof q.answer==='string'&&
    typeof q.line==='string'&&typeof q.prompt==='string'&&typeof q.translation==='string'&&
    (q.choices==null||Array.isArray(q.choices)&&q.choices.every(a=>typeof a==='string'))) &&
    session.trials.every((trial,i)=>trial?.card?.id===session.questions[i]?.card?.id&&typeof trial.ok==='boolean');
}
function snapshot(session){
  // Save choices and exact answer state but not a second complete wordbook.
  const reference=card=>({id:card.id,word:card.word});
  return {...session,questions:session.questions.map(q=>({...q,card:reference(q.card)})),
    trials:session.trials.map(t=>({...t,card:reference(t.card)}))};
}
function readPracticeSession(read,scope,cards,deck){
  try{
    const saved=JSON.parse(read(key)||'null');
    if(saved?.scope!==scope||!validSession(saved.session))return null;
    return resumePractice(saved.session,cards,deck);
  }catch{return null;}
}
function persistPracticeSession(read,write,scope,session){
  if(session){
    if(!validSession(session))throw Error('练习位置无效');
    write(key,JSON.stringify({scope,session:snapshot(session)}));
  }else{
    // Do not erase a different exercise from another scope.
    const previous=JSON.parse(read(key)||'null');
    if(previous?.scope===scope)write(key,null);
  }
}
const practicePresentation=Object.freeze({presentationStyle:'fullScreen',transparent:false,allowSwipeDismissal:false});
module.exports={practiceScope,validSession,readPracticeSession,persistPracticeSession,practicePresentation};
