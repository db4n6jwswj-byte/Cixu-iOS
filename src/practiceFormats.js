
'use strict';

// The gesture rail keeps four stable stops. Each artwork contains a second
// exercise, so a small screen never has to fit eight buttons on one line.
const families=[
  {id:'context',short:'语境',name:'语境选词',hint:'Choose the missing word.',
    variant:{id:'inflect',name:'词形填空',hint:'Restore the form in the sentence.'}},
  {id:'pairs',short:'搭配',name:'搭配补全',hint:'Complete the phrase using the clue.',
    variant:{id:'particle',name:'填小词',hint:'Restore the missing preposition or particle.'}},
  {id:'dictation',short:'拼写',name:'听音拼写',hint:'Spell the word you hear.',
    variant:{id:'recall',name:'看义拼写',hint:'Recall the word from its meaning.'}},
  {id:'repeat',short:'跟读',name:'影子跟读',hint:'Listen twice, then read along.',
    variant:{id:'blind',name:'盲听复述',hint:'Repeat the sentence before reading it.'}},
];
const formats=new Map(families.flatMap(f=>[f,f.variant].map(item=>[item.id,{...item,family:f.id}])));
const formatFor=id=>formats.get(id);
const familyFor=id=>formatFor(id)?.family;
const isOral=id=>familyFor(id)==='repeat';
const isGap=id=>id==='inflect'||id==='particle';
const solution=q=>isGap(q.mode)?q.solution:q.answer;

// Store only the preferred exercise. A deep link, filter or resumed group
// is always authoritative. Never carry yesterday's deck, scope or words over.
const preference='studio-format-v1';
function preferredFormat(read,memo){
  if(formatFor(memo?.mode))return memo.mode;
  if(!memo?.source){
    try{const id=read(preference);if(formatFor(id))return id;}catch{}
  }
  return 'context';
}
function rememberFormat(write,mode){
  if(!formatFor(mode))return;
  try{write(preference,mode);}catch{} // Optional, independent of the answer ledger.
}

module.exports={families,formatFor,familyFor,isOral,isGap,solution,preferredFormat,rememberFormat};
