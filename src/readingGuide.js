'use strict';

// These overlays never become part of a learner's cards, backup or rating history.
// Load once on demand, not while the initial study queue is being constructed.
const {normalize,spellingKey}=require('./exampleWords');
const {commonMeaning}=require('./meaningGuide');
let usage, subjects, studyWords, patternIndex;
function notes() {
  return usage ||= Object.assign(Object.create(null),require('../assets/usage-core.json'),require('../assets/usage-academic.json'),
    require('../assets/usage-brief.json'),require('../assets/usage-polysemy.json'),require('../assets/usage-topics.json'),
    require('../assets/usage-render.json'));
}
function terms() {
  return subjects ||= Object.assign(Object.create(null),require('../assets/subject-terms.json'),require('../assets/reading-phrases.json'));
}
function guideFor(word) {return notes()[normalize(word)]||notes()[spellingKey(word)];}
function topicFor(word) {return terms()[normalize(word)];}
function resultMeaning(card,exact) {
  if (card.matchedPattern) return card.matchedPattern;
  const gloss=commonMeaning(card).meaning.replace(/\s+/g,' ').trim();
  const topic=topicFor(card.word);
  if (!topic || (card.id&&!exact)) return gloss;
  if (!gloss||gloss===topic[0]) return topic[2]+' · '+topic[0];
  // A specialist sense should not hide a common meaning or a personal gloss.
  if (!exact) return gloss;
  const ordinary=gloss.split(/[，,；;]/)[0];
  const field=topic[0].replace(/^[a-z]+\.\s*/i,'').split(/[，；]/)[0];
  return ordinary.includes(field)?gloss:ordinary+'　'+topic[2]+' · '+field;
}
function studyRecord(word) {
  if (!studyWords) studyWords=new Map(require('./readingBook').cards.map(card=>[normalize(card.word),card]));
  return studyWords.get(normalize(word));
}

function evidence(word) {
  const entry=studyRecord(word);
  if (!entry?.papers?.length) return null;
  const index=require('./readingBook').paperIndex;
  const rows=Array.from(new Set(entry.papers),i=>{
    const p=index[i];
    const bj=p.province==='北京'||p.region?.startsWith('北京')||/^(?:bj-|beijing-|\d{4}-beijing$)/.test(p.id);
    return {id:p.id,year:p.year,title:p.title,bj:!!bj,real:p.group==='real',
      only:entry.choicesOnly?.includes(i)===true};
  }).sort((a,b)=>Number(b.bj)-Number(a.bj)||Number(b.real)-Number(a.real)||b.year-a.year);
  const body=rows.filter(r=>!r.only);
  const real=body.filter(r=>r.real);
  return {rows,real:real.length,mock:body.length-real.length,only:rows.length-body.length,
    beijing:real.filter(r=>r.bj).map(r=>r.year),beijingMock:body.filter(r=>r.bj&&!r.real).length};
}

// Patterns are searchable without storing them in a word's editable definition.
function matches(term) {
  if (term.length<2) return [];
  const chinese=/[\u3400-\u9fff]/.test(term);
  if (!chinese&&!term.includes(' ')) return [];
  patternIndex ||= Object.entries(notes()).flatMap(([word,item])=>item.patterns.map(([en,zh])=>({
    word,en,zh,key:normalize(en).replace(/(?:\s*…+|[.]+$)/g,'').trim(),
  })));
  return patternIndex.filter(p=>chinese?p.zh.includes(term):p.key.includes(term))
    .sort((a,b)=>a.en.length-b.en.length);
}

function relatedTerms(term) {
  if (term.length<2) return [];
  const chinese=/[\u3400-\u9fff]/.test(term);
  return Object.keys(terms()).filter(word=>chinese?terms()[word][0].includes(term):word.startsWith(term))
    .sort((a,b)=>chinese?terms()[a][0].indexOf(term)-terms()[b][0].indexOf(term)||a.length-b.length:a.length-b.length);
}

const labels=[['s','复数'],['3','第三人称单数'],['p','过去式'],['d','过去分词'],
  ['i','现在分词'],['r','比较级'],['t','最高级']];
function formGroups(forms) {
  const grouped=new Map();
  for (const [key,label] of labels) {
    const form=forms?.[key];
    if (!form) continue;
    if (!grouped.has(form)) grouped.set(form,[]);
    grouped.get(form).push(label);
  }
  return [...grouped].map(([form,names])=>[names.join(' / '),form]);
}

function englishFor(key,rows) {
  const editorial=require('../assets/reading-english.json');
  const topic=topicFor(key);
  if (topic) return [[topic[0].split(' ')[0],topic[1],[]],...(key.includes(' ')?[]:rows||[])];
  if (Object.hasOwn(editorial,key)) return [[...editorial[key],[]]];
  return rows||[];
}

function guideExamples(card,rows,detail) {
  const stock=studyRecord(card.word);
  const native=stock?.id===card.id&&!!stock&&!card.examples&&card.meaning===stock.meaning&&card.example===stock.example;
  const enrich=normalize(card.word)==='render'&&!!commonMeaning(card).focus;
  if (!detail && !native && !enrich && (rows.length || !card.inNotebook)) return rows;
  const guide=guideFor(card.word);
  const extra=require('../assets/sense-extra.json');
  const edited=require('../assets/usage-examples.json');
  const key=normalize(card.word);
  const more=Object.hasOwn(extra,key)?[...extra[key]]:[];
  if(guide?.examples&&(detail||enrich))more.push(...guide.examples);
  if(Object.hasOwn(edited,key))more.push(...edited[key]);
  if(detail){
    const spoken=require('./phraseGuide').spokenSense(key);
    if(spoken?.[1]&&spoken[2])more.push({en:spoken[1],zh:spoken[2],usage:'口语 · '+spoken[0]});
  }
  if(native){
    // New sentences replace incorrect examples only in the stock view.
    if(key==='witness')rows=rows.map(row=>row.en.startsWith('We speak that we do know')?{
      en:'The town has witnessed a sharp decline in traffic since the new railway opened.',
      zh:'新铁路通车后，这座小镇的车流量大幅下降。',usage:'witness a sharp decline · 见证大幅下降',
    }:row);
    const replacements={
      hesitate:['hesitating from','She hesitated to enter the room until she heard a familiar voice.','她犹豫着不敢进屋，直到听见一个熟悉的声音。','hesitate to enter','犹豫着不敢进去'],
      mainland:['mainland of','A ferry connects the island with the mainland of Scotland.','一条轮渡航线把这座岛和苏格兰本土连接起来。','the mainland of Scotland','苏格兰本土'],
      setting:['setting on','The director chose a fishing village as the setting for the film.','导演选了一个渔村作为影片的故事背景。','the setting for a film','电影的故事背景'],
      attendant:['attendants to','A flight attendant helped the passenger find her seat.','一名乘务员帮那位乘客找到了座位。','a flight attendant','空乘人员'],
    };
    const replacement=replacements[key];
    if(Array.isArray(replacement)){
      const [tag,en,zh,phrase,gloss]=replacement;
      rows=rows.map(row=>row.usage===tag?{en,zh,usage:phrase+' · '+gloss}:row);
    }
    // Fix only the original published lines. Never edit a learner's own pair.
    if(key==='finding'||key==='refine'||key==='breakdown'||key==='recognition')rows=[];
    if(key==='subtract')rows=rows.filter(r=>!r.en.startsWith('Subtract two from ten'));
    if(key==='diagnose')rows=rows.filter(r=>!r.en.includes('customer diagnoses'));
    if(key==='avalanche')rows=rows.filter(r=>!r.en.includes('so much slow'));
    if(key==='buzz')rows=rows.filter(r=>!r.en.includes('plug a pickle'));
    const correction={
      neglect:['They used the Internet too much','他们本就面临一些问题，既因此过度上网，也因此疏于照料孩子。'],
      minimum:['For those willing to sacrifice comfort','如果你愿意牺牲舒适度、时间和行程的可预见性来把开销降到接近零，请参阅《最低预算旅行攻略》。'],
      corridor:['For those who enjoy outdoor activities','喜欢户外活动的人一定要沿着海天走廊徒步旅行一次。'],
    };
    const fix=correction[key];
    if(Array.isArray(fix))rows=rows.map(row=>row.en.startsWith(fix[0])?
      {...row,zh:fix[1],source:row.source?{...row.source,zhEdited:true}:undefined}:row);
  }
  if (guide?.en&&guide.zh) more.push({en:guide.en,zh:guide.zh,usage:'用法例句'});
  if (!more.length) return rows;
  const seen=new Set(rows.map(row=>normalize(row.en)));
  return rows.concat(more.filter(row=>{
    const id=normalize(row.en);
    if (!id||seen.has(id)) return false;
    seen.add(id);
    return true;
  }));
}
module.exports={guideFor,topicFor,resultMeaning,studyRecord,evidence,matches,relatedTerms,formGroups,englishFor,guideExamples};
