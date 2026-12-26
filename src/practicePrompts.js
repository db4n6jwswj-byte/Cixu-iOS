'use strict';
const {normalize}=require('./exampleWords');
const {commonMeaning}=require('./meaningGuide');

const blank='______';
// A context exercise asks for the lemma, but the answer sentence must show
// its exact original spelling (possibly more than one inflection).
function sentenceParts(line,prompt){
  const parts=prompt.split(blank);
  if(parts.length<2||!line.startsWith(parts[0]))return null;
  const out=[parts[0]];
  let cursor=parts[0].length;
  for(let i=1;i<parts.length;i++){
    const next=parts[i];
    if(!next&&i!==parts.length-1)return null;
    const end=next?line.indexOf(next,cursor):line.length;
    if(end<=cursor)return null;
    out.push(line.slice(cursor,end),next);
    cursor=end+next.length;
  }
  return cursor===line.length?out:null;
}
const han=/[\u3400-\u9fff]/;
const token=/[A-Za-zÀ-ž]+(?:[-'’][A-Za-zÀ-ž]+)*/g;
const particles=new Set(('about above across against along among around as at before behind below beneath between beyond by despite during for from in into of off on onto out over through to toward towards under up upon with within without down away back after').split(' '));
const collocationGloss=word=>normalize(word).replace(/\s+/g,' ');
function contains(line,word){
  const text=collocationGloss(line),target=collocationGloss(word);
  if(!text||!target)return false;
  // Avoid treating the 'in' of 'thing' as an answer to a particle question.
  return (' '+text.replace(/[^a-z0-9]+/g,' ')+' ').includes(' '+target.replace(/[^a-z0-9]+/g,' ')+' ');
}

// Give the stable dictionary meaning with the learner's own edits intact.
// Imported entries may put the English answer first or inline, e.g. “rent 租”.
function recallMeaning(card){
  const text=commonMeaning(card).meaning;
  if(!text||!/[a-z]/i.test(card.word)||card.word.length>72)return '';
  const cue=text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).join('  ');
  if(!han.test(cue))return '';
  if(!contains(cue,card.word))return cue;
  const parts=new Set(normalize(card.word).split(/[^a-z]+/));
  const cleaned=cue.replace(/[（(][^()（）]*[)）]/g,part=>contains(part,card.word)?'':part)
    .replace(/[A-Za-zÀ-ž]+/g,part=>parts.has(normalize(part))?'…':part).trim();
  return han.test(cleaned)&&!contains(cleaned,card.word)?cleaned:'';
}

// All targets are observed text. Rules label attested spelling changes only.
// Never inflect a lemma to manufacture a new sentence or infer a tense from
// a suffix alone (e.g. 'restored' can also be a past participle).
const irregular={
  arise:{arose:'过去式',arisen:'过去分词'},
  misunderstand:{misunderstood:'过去式或过去分词'},
  phenomenon:{phenomena:'不规则复数'},leap:{leapt:'过去式或过去分词'},
  swear:{swore:'过去式',sworn:'过去分词'},overtake:{overtaken:'过去分词',overtook:'过去式'},
  craftsman:{craftsmen:'不规则复数'},undergo:{underwent:'过去式',undergone:'过去分词'},
  bind:{bound:'过去式或过去分词'},outgrow:{outgrew:'过去式',outgrown:'过去分词'},
  alga:{algae:'不规则复数'},dwell:{dwelt:'过去式或过去分词'},
  leave:{left:'过去式或过去分词'},take:{took:'过去式',taken:'过去分词'},write:{wrote:'过去式',written:'过去分词'},
  give:{gave:'过去式',given:'过去分词'},child:{children:'不规则复数'},go:{went:'过去式',gone:'过去分词'},
  see:{saw:'过去式',seen:'过去分词'},find:{found:'过去式或过去分词'},do:{did:'过去式',done:'过去分词'},
};
function formNote(base,form){
  const w=normalize(base),v=normalize(form);
  if(!/^[a-z]{2,}$/.test(w)||!/^[a-z]+$/.test(v)||w===v)return '';
  if(Object.hasOwn(irregular,w)&&Object.hasOwn(irregular[w],v))return irregular[w][v];
  if(/[^aeiou]y$/.test(w)){
    for(const tail of ['es','ed','er','est'])if(w.slice(0,-1)+'i'+tail===v)return '把词尾 y 变成 i，再加 '+tail;
  }
  if(w.endsWith('ie')&&w.slice(0,-2)+'ying'===v)return '把词尾 ie 变成 y，再加 ing';
  if(w.endsWith('e')&&w.slice(0,-1)+'ing'===v)return '去掉词尾 e，再加 ing';
  if(w.endsWith('e')&&v===w+'d')return '原词以 e 结尾，只加 d';
  for(const tail of ['ing','ed','es','s','er','est']){
    if(v===w+tail)return '在词尾加 '+tail;
    if(tail!=='s'&&tail!=='es'&&/[^aeiouwxy]$/.test(w)&&v===w+w.at(-1)+tail)return '双写词尾 '+w.at(-1)+'，再加 '+tail;
  }
  if(w.endsWith('f')&&v===w.slice(0,-1)+'ves'||w.endsWith('fe')&&v===w.slice(0,-2)+'ves')return '复数词尾变为 ves';
  return '';
}
function gapAt(line,translation,match){
  const solution=match[0],prompt=line.slice(0,match.index)+blank+line.slice(match.index+solution.length);
  if(contains(prompt,solution)||contains(translation,solution))return null;
  return {line,translation,prompt,solution};
}
function inflectionPrompt(card,rows){
  if(!/^[a-z]{2,}$/i.test(card.word))return null;
  const {isTarget}=require('./dictionary');
  for(const {en,zh} of rows){
    if(!han.test(zh)||!en||en.includes(blank)||en.length>240)continue;
    const terms=Array.from(en.matchAll(token));
    if(terms.length<4)continue;
    const hits=terms.filter(m=>isTarget(m[0],card.word,en,m.index));
    if(hits.length!==1||!formNote(card.word,hits[0][0]))continue;
    const gap=gapAt(en,zh,hits[0]);
    if(gap)return gap;
  }
  return null;
}
function particlePrompt(card,patterns){
  // Prefer a particle immediately after the headword. When a phrase contains
  // several small words, hide exactly one and leave the rest as context.
  const {isTarget}=require('./dictionary');
  let best=null,score=-1;
  for(const [en,zh] of patterns){
    if(!han.test(zh)||!en||en.includes(blank)||en.length>130)continue;
    const terms=Array.from(en.matchAll(token));
    const targets=terms.map(m=>isTarget(m[0],card.word,en,m.index));
    if(!targets.includes(true))continue;
    for(let i=0;i<terms.length;i++){
      const m=terms[i],part=normalize(m[0]);
      if(targets[i]||!particles.has(part))continue;
      const weight=targets[i-1]?3:targets[i+1]?2:1;
      if(weight<=score)continue;
      const gap=gapAt(en,zh,m);
      if(gap){best=gap;score=weight;}
    }
  }
  return best;
}
function validGap(q){
  if(typeof q.solution!=='string'||!/^[a-z]+$/i.test(q.solution)||!han.test(q.translation)||
     q.prompt.split(blank).length!==2||q.prompt.replace(blank,q.solution)!==q.line)return false;
  if(q.mode==='inflect')return !!formNote(q.answer,q.solution);
  return particles.has(normalize(q.solution))&&normalize(q.solution)!==normalize(q.answer);
}
module.exports={recallMeaning,inflectionPrompt,particlePrompt,formNote,validGap,contains,sentenceParts};
