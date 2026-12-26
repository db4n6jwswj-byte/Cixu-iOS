'use strict';

// Keep immutable selectors/indexes and genuine FSRS policy in pure domain modules.
const {status,readyForReview,compareEvents,daily,queue,getLatest,history,priorRatings,noteAppend,cardById,replaceCardEvents}=require('./learningIndex');
const {advance,engineState,scheduler,migrationRatings,preview,retrievability,replayGraduation}=require('./learningSchedule');
const {validDayKey}=require('./dailyPolicy');
require('../shared/importer');
const book = require('./readingBook');
const {upgradeReading} = require('./readingUpgrade');
const {existingWord,isNotebookWord,normalize} = require('./exampleWords');
const importer = globalThis.WordImporter;
const defaults = {goal:20,groupSize:10,retention:.9,ratingMode:"simple",readingEdition:book.edition};
const intervals = [1,3,7,14];

let sequence = 0;
function identifier() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  // IDs distinguish local records only. Hermes may not supply Web Crypto.
  sequence++;
  return Date.now().toString(36) + '-' + sequence.toString(36) + '-' + Math.random().toString(36).slice(2);
}

function fields(input, deck) {
  if (typeof input?.word !== 'string' || !input.word.trim() ||
      typeof input.meaning !== 'string' || !input.meaning.trim()) throw new Error('请填写单词和释义。');
  if (typeof deck !== 'string' || !deck.trim()) throw new Error('请填写词库名。');
  if ((input.phonetic != null && typeof input.phonetic !== 'string') ||
      (input.example != null && typeof input.example !== 'string')) throw new Error('音标和例句须为文本。');
  const result = {
    word:input.word.trim(),meaning:input.meaning.trim(),deck:deck.trim(),
    phonetic:input.phonetic?.trim() || '',example:input.example?.trim() || '',
  };
  if (input.examples != null) {
    result.examples = importer.normalizeExamples(input.examples);
    if (!result.example) result.example = result.examples[0]?.en || '';
  }
  return result;
}

function initialState(now = Date.now()) {
  if (!book.deck || !book.cards?.length || book.cards.length !== book.count) throw new Error('内置高考词库数据不完整。');
  const cards = book.cards.map(row => ({
    ...fields(row,book.deck),id:row.id, created:now, schedule:null,
  }));
  return {revision:1,cards,events:[],settings:{...defaults},homeDeck:book.deck};
}

function withSchedule(card,schedule) {
  const next = {...card,schedule};
  if (schedule && schedule.due == null) {
    next.graduatedAt = schedule.lastReview;
    delete next.priorityAt;
  }
  else delete next.graduatedAt;
  return next;
}

function reactivateLegacyGraduations(state){
  let changed=false;
  const cards=state.cards.map(card=>{
    if(card.schedule?.kind!=='steps'||card.schedule.due!==null)return card;
    const schedule=replayGraduation(card.schedule,priorRatings(state,card.id));
    if(!schedule)return card;
    changed=true;
    // Preserve explicit familiar/flags. Only the old terminal schedule is
    // replaced; the original ratings and every event ID stay unchanged.
    return withSchedule(card,schedule);
  });
  return changed?{...state,cards}:state;
}
function importedSchedule(before,time,due) {
  return {kind:'steps',level:0,due,reps:(before?.reps || 0)+1,lastReview:time};
}

function updateCard(state, card, events = state.events) {
  return {...state,cards:state.cards.map(old => old.id === card.id ? card : old),events};
}
function resume(card) {
  const {familiar,familiarMark,familiarLearnedAt,familiarReviewedAt,familiarPriorityAt,...rest} = card;
  if (familiarPriorityAt != null && rest.graduatedAt == null) rest.priorityAt = familiarPriorityAt;
  return rest;
}
function rate(state, card, grade, now) {
  if (card.familiar) throw new Error('请先将熟词恢复学习。');
  if (card.graduatedAt != null) throw new Error('这个词已完成练习。');
  // A restored backup or a device clock correction can place the last real
  // review in the future. Never fabricate its timestamp to accept a grade.
  if(!Number.isFinite(now)||card.schedule?.lastReview>now)throw Object.assign(Error('本机时间早于上次真实评分，请校准时间后再记录。原学习记录未更改。'),{code:'CLOCK_BEFORE_REVIEW'});
  const time=now;
  const schedule = advance(card.schedule,grade,time,state.settings.retention,migrationRatings(state,card));
  const event = {id:identifier(),cardId:card.id,time,grade,first:!card.schedule,before:card.schedule,retention:state.settings.retention??.9};
  const answered = withSchedule(card,schedule);
  // Keep only an undo snapshot on the answer. A subsequent correction is
  // still the same answer and must not requeue the card.
  if (card.priorityAt != null) {
    event.priorityAt = card.priorityAt;
    delete answered.priorityAt;
  }
  const events = state.events.concat(event);
  if (events.length > 1 && compareEvents(events[events.length-2],event)>0) events.sort(compareEvents);
  else noteAppend(state.events,events,event);
  return updateCard(state,answered,events);
}

function stale() {
  return Object.assign(new Error('学习记录已变动，请重新打开后再试。'),{code:'STALE_REVIEW'});
}

// A past correction replays only the suffix of that word. Unchanged imported
// ratings preserve their original dates and never award an iOS graduation.
function correct(state, card, action) {
  const {type,eventId,grade} = action;
  const undo = type === 'undo';
  if (card.familiar && (eventId === card.familiarMark || (undo && eventId == null))) {
    if (undo) return updateCard(state,resume(card));
    const time=card.familiarLearnedAt??card.familiarReviewedAt;
    if (time != null) {
      // Correcting an earlier miss may have graduated the underlying word.
      // This action edits an existing later mark, not a new practice attempt.
      const prior=resume(card);
      delete prior.graduatedAt;
      return rate(state,prior,grade,time);
    }
    throw stale();
  }
  const rows = priorRatings(state,card.id);
  const index = eventId == null ? rows.length-1 : rows.findIndex(e => e.id === eventId);
  if (index < 0) throw stale();
  if (!undo && rows[index].grade === grade && !rows[index].legacy) return state;
  let schedule = rows[index].before;
  const replacements = new Map();
  const prior=rows.slice(0,index);
  for (let i=index; i<rows.length; i++) {
    const row = rows[i];
    if (i === index && undo) continue;
    const updated = {...row,before:schedule,first:!schedule};
    if (i === index) {
      updated.grade = grade;
      delete updated.legacy;
      delete updated.legacyDue;
    }
    schedule = updated.legacy ? importedSchedule(schedule,updated.time,updated.legacyDue)
      : advance(schedule,updated.grade,updated.time,updated.retention??.9,prior);
    prior.push(updated);
    replacements.set(row.id,updated);
  }
  const events=replaceCardEvents(state.events,card.id,replacements,undo?rows[index].id:null);
  const corrected=withSchedule(card,schedule);
  // Undoing older history must not revive a request already followed by
  // another answer or overwrite one made after this answer.
  if (undo && index === rows.length-1 && rows[index].priorityAt != null &&
      !corrected.familiar && corrected.graduatedAt == null && corrected.priorityAt == null) {
    corrected.priorityAt = rows[index].priorityAt;
  }
  if (!schedule && corrected.familiarReviewedAt!=null) {
    corrected.familiarLearnedAt=corrected.familiarReviewedAt;
    delete corrected.familiarReviewedAt;
  }
  return updateCard(state,corrected,events);
}

function settingsFrom(settings) {
  if (!Number.isInteger(settings?.goal) || settings.goal < 1 || settings.goal > 200) {
    throw new Error('每日新词数应为 1 至 200 之间的整数。');
  }
  const {goal,readingEdition,groupSize=10,retention=.9,ratingMode='simple'} = settings;
  if (!Number.isInteger(groupSize)||groupSize<5||groupSize>100) throw new Error('每组应为 5 至 100 个词。');
  if (!Number.isFinite(retention)||retention<.7||retention>.99) throw new Error('目标保持率应为 70% 至 99%。');
  if (!['simple','detailed'].includes(ratingMode)) throw new Error('评分模式无效。');
  const result={goal,groupSize,retention,ratingMode};
  return Number.isSafeInteger(readingEdition) && readingEdition>0 ? {...result,readingEdition} : result;
}

function backupOf(state) {
  const {cards,events,settings,homeDeck} = state;
  return {format:'lexiloop-backup',version:2,cards,events,settings,homeDeck};
}

function convertAndroid(data) {
  // This reads existing records only. No new score uses the old scheduler.
  require('../shared/scheduler');
  require('../shared/storage');
  const cards = Array.isArray(data.cards) ? data.cards.map(card =>
    card?.familiar && !(typeof card.familiarMark === 'string' && card.familiarMark)
      ? {...card,familiarMark:identifier()} : card) : data.cards;
  const checked = globalThis.Store.validateBackup({...data,cards});
  const active = new Map(checked.cards.map(card => [card.id,card]));
  const following = new Map();
  const events = checked.events.sort(compareEvents);
  // An older export may omit a "before" field. In that case only the time of
  // the next actual review is known. Restore the exact current due in all cases.
  for (let i=events.length-1; i>=0; i--) {
    const item = events[i], next = following.get(item.cardId);
    item.legacyDue = next ? next.before?.due ?? next.time : active.get(item.cardId).schedule.due;
    following.set(item.cardId,item);
  }
  const latest = new Map();
  const converted = events.map(({id,cardId,time,grade,legacyDue}) => {
    const before = latest.get(cardId) || null;
    latest.set(cardId,importedSchedule(before,time,legacyDue));
    return {id,cardId,time,grade,first:before == null,before,legacy:true,legacyDue};
  });
  return backupOf({
    cards:checked.cards.map(card => ({...card,schedule:latest.get(card.id) || null})),
    events:converted,settings:settingsFrom(checked.settings),homeDeck:data.homeDeck,
  });
}

function timestamp(value) {
  return Number.isSafeInteger(value) && Math.abs(value) <= 8.64e15;
}
function priorityTime(value) {
  if (!timestamp(value) || value <= 0) throw new Error('优先学习时间无效。');
  return value;
}
function validId(value) {
  return typeof value === 'string' && !!value.trim();
}
function checkSchedule(schedule) {
  if (schedule === null) return null;
  if (schedule?.kind==='fsrs') {
    const {due,fsrsDue,kind,dueDay,earlyReview}=schedule;
    if(dueDay!=null&&!validDayKey(dueDay)||earlyReview!=null&&typeof earlyReview!=='boolean')throw Error('备份中的复习日期无效。');
    const engine=engineState(schedule);
    if (!timestamp(due)||due<schedule.lastReview||!scheduler.isValidState(engine)) throw new Error('备份中的 FSRS 进度无效。');
    const {stability,stabilityFast,difficulty,learningStep,scheduledDays,reps,lapses,state,lastReview}=engine;
    return {stability,stabilityFast,difficulty,learningStep,scheduledDays,reps,lapses,state,due,lastReview,kind,fsrsDue,...(dueDay!=null?{dueDay}:{}),...(earlyReview===true?{earlyReview:true}:{})};
  }
  if (schedule?.kind !== 'steps' || !Number.isInteger(schedule.level) ||
      schedule.level < 0 || schedule.level > intervals.length ||
      !Number.isSafeInteger(schedule.reps) || schedule.reps < 1 || schedule.level > schedule.reps ||
      !timestamp(schedule.lastReview) ||
      !(schedule.due === null ? schedule.level === intervals.length && schedule.reps > intervals.length :
        timestamp(schedule.due) && schedule.due >= schedule.lastReview)) {
    throw new Error('备份中的练习进度无效。');
  }
  const {level,due,reps,lastReview} = schedule;
  return {kind:'steps',level,due,reps,lastReview};
}

function validateBackup(input) {
  if (input?.format !== 'lexiloop-backup' || ![1,2].includes(input.version)) {
    throw new Error('请选择词序导出的完整备份。');
  }
  const data = input.version === 1 ? convertAndroid(input) : input;
  if (!Array.isArray(data.cards) || !Array.isArray(data.events)) throw new Error('备份缺少词条或学习记录。');
  const settings = settingsFrom(data.settings);
  const words = new Set(), latest = new Map(), eventIds = new Set();
  // An undo finds a mark by its id, so no two records may share one.
  const marks = new Set(data.events.map(row => row?.id));
  const cards = data.cards.map(row => {
    const clean = fields(row,row?.deck);
    const key = JSON.stringify([clean.deck,clean.word.toLowerCase()]);
    if (!validId(row.id) || latest.has(row.id) || words.has(key) || !timestamp(row.created)) {
      throw new Error('备份中的词条编号、单词或创建日期无效。');
    }
    words.add(key);
    latest.set(row.id,null);
    const card = withSchedule({...clean,id:row.id,created:row.created},checkSchedule(row.schedule));
    if (row.fromExample === true) card.fromExample=true;
    if (row.inNotebook === true) card.inNotebook=true;
    if (card.graduatedAt !== row.graduatedAt) throw new Error('备份中的毕业时间无效。');
    if (row.familiar != null && typeof row.familiar !== 'boolean') throw new Error('熟词标记无效。');
    if (row.familiar) {
      card.familiar = true;
      card.familiarMark = validId(row.familiarMark) && !marks.has(row.familiarMark) ? row.familiarMark : identifier();
      marks.add(card.familiarMark);
    }
    if (row.priorityAt != null) {
      if (card.familiar || card.graduatedAt != null) throw new Error('熟词或已掌握的词不能排入优先学习。');
      card.priorityAt = priorityTime(row.priorityAt);
    }
    if (row.familiarPriorityAt != null) {
      if (!card.familiar) throw new Error('熟词的优先学习记录无效。');
      card.familiarPriorityAt = priorityTime(row.familiarPriorityAt);
    }
    if (row.familiarLearnedAt != null) {
      if (!row.familiar || row.schedule || !timestamp(row.familiarLearnedAt)) throw new Error('熟词的首次学习时间无效。');
      card.familiarLearnedAt = row.familiarLearnedAt;
    }
    if (row.familiarReviewedAt != null) {
      if (!row.familiar || !row.schedule || !timestamp(row.familiarReviewedAt) ||
          row.familiarReviewedAt<row.schedule.lastReview) throw new Error('熟词的复习时间无效。');
      card.familiarReviewedAt=row.familiarReviewedAt;
    }
    return card;
  });
  const events = data.events.map(row => {
    if (!validId(row?.id) || eventIds.has(row.id) || !latest.has(row.cardId) ||
        !timestamp(row.time) || typeof row.first !== 'boolean' ||
        (row.legacy != null && typeof row.legacy !== 'boolean') ||
        ![1,2,3,4].includes(row.grade)) {
      throw new Error('备份中的评分、日期或词条编号无效。');
    }
    eventIds.add(row.id);
    const {id,cardId,time,grade,first} = row;
    const event = {id,cardId,time,grade,first,before:checkSchedule(row.before)};
    if (row.priorityAt != null) event.priorityAt = priorityTime(row.priorityAt);
    if (row.retention != null) {
      if (!Number.isFinite(row.retention)||row.retention<.7||row.retention>.99) throw new Error('历史目标保持率无效。');
      event.retention=row.retention;
    }
    if (row.legacy) {
      if (!timestamp(row.legacyDue) || row.legacyDue < row.time) throw new Error('导入的练习日期无效。');
      event.legacy = true;
      event.legacyDue = row.legacyDue;
    }
    return event;
  }).sort(compareEvents);
  for (const event of events) {
    const prev = latest.get(event.cardId), before = event.before;
    if (event.first !== !prev || event.first !== !before ||
        (prev && (prev.time !== before.lastReview || prev.reps !== before.reps || prev.time > event.time))) {
      throw new Error('练习记录无法对应到原来的练习进度。');
    }
    latest.set(event.cardId,{time:event.time,reps:(prev?.reps || 0)+1});
  }
  for (const card of cards) {
    const final = latest.get(card.id);
    if ((final?.reps || 0) !== (card.schedule?.reps || 0) || final?.time !== card.schedule?.lastReview) {
      throw new Error('“'+card.word+'”的练习进度和记录不一致。');
    }
  }
  cards.sort((a,b) => a.created-b.created || a.id.localeCompare(b.id));
  const homeDeck = typeof data.homeDeck === 'string' ? data.homeDeck : undefined;
  return backupOf({cards,events,settings,homeDeck});
}

function hydrate(snapshot) {
  const checked = validateBackup(backupOf(snapshot));
  const {cards,events,settings,homeDeck} = checked;
  return {cards,events,settings,homeDeck:homeDeck ?? '',revision:snapshot.revision};
}

function importWords(state, action, now) {
  const deck = action.deck?.trim();
  if (!deck || !Array.isArray(action.cards) || !action.cards.length) throw new Error('请填写词库名并选择有效词条。');
  const known = new Set(state.cards.filter(c => c.deck === deck).map(c => c.word.toLowerCase()));
  const batch = identifier(), additions = [];
  for (const item of action.cards) {
    const row = fields(item,deck), key = row.word.toLowerCase();
    if (known.has(key)) continue;
    known.add(key);
    const id = batch + '-' + String(additions.length).padStart(8,'0');
    additions.push({...row,id,created:now,schedule:null});
  }
  if (!additions.length) return state;
  return {...state,cards:state.cards.concat(additions),homeDeck:deck};
}

// Only a newly created, untouched card carries this mark. It is deliberately
// non-enumerable: copying a card for an edit/grade, backing it up, or reading
// SQLite cannot transfer the right to undo to another instance.
const searchAddition=Symbol('search addition');
function canUndoSearchAdd(session,card,token) {
  const mark=card?.[searchAddition];
  return !!mark && mark.session===session && mark.token===normalize(token) &&
    card.inNotebook===true && status(card)==='new' && !card.familiarMark &&
    card.familiarLearnedAt==null;
}

function change(state, action, now) {
  if (action.type==='recommendation') {
    // Practice-only recommendations never mutate formal learner data.
    if(!action.learn) return state;
    const row=fields(action.card,action.deck);
    const existing=existingWord(state.cards,row.word,row.word,row.deck);
    if (existing) {
      // Never reset an existing schedule or add a duplicate to another deck.
      if (status(existing)!=='new'||existing.priorityAt!=null) return state;
      return change(state,{type:'priority',id:existing.id,value:true},now);
    }
    const newCard={...row,id:identifier(),created:now,schedule:null,inNotebook:true};
    let time=Math.max(1,now);
    for(const other of state.cards) if(other.priorityAt>=time) time=other.priorityAt+1;
    return {...state,cards:state.cards.concat({...newCard,priorityAt:priorityTime(time)})};
  }
  if(action.type==='migrateLegacyGraduations')return reactivateLegacyGraduations(state);
  if (action.type==='upgradeReading') return upgradeReading(state,action.protectedIds,now);
  if (action.type === 'addFromExample'||action.type === 'addFromSearch') {
    const row=fields(action.card,action.deck);
    if (existingWord(state.cards,row.word,action.token,action.deck)) return state;
    const origin=action.type==='addFromExample'?{fromExample:true}:{inNotebook:true};
    const card={...row,id:identifier(),created:now,schedule:null,...origin};
    if (action.type==='addFromSearch' && action.session && normalize(action.token)) {
      Object.defineProperty(card,searchAddition,{value:{session:action.session,token:normalize(action.token)}});
    }
    return {...state,cards:state.cards.concat(card)};
  }
  if (action.type==='undoSearchAdd') {
    const {card,session,token}=action;
    if (!canUndoSearchAdd(session,card,token) || !state.cards.includes(card) ||
        state.events.some(event=>event.cardId===card.id)) return state;
    // No word-based delete, no rewriting history, and no fallthrough to
    // the general delete action even if the incoming request is stale.
    return {...state,cards:state.cards.filter(row=>row!==card)};
  }
  if (action.type === 'settings') {
    return {...state,settings:settingsFrom({...state.settings,...action.settings})};
  }
  if (action.type === 'homeDeck') {
    if (typeof action.deck !== 'string' || (action.deck && !state.cards.some(c => c.deck === action.deck))) {
      throw new Error('词库已不存在。');
    }
    return {...state,homeDeck:action.deck};
  }
  if (action.type === 'import') return importWords(state,action,now);
  if (action.type === 'restore') {
    const data = validateBackup(action.backup);
    return upgradeReading(reactivateLegacyGraduations({cards:data.cards,events:data.events,settings:data.settings,homeDeck:data.homeDeck ?? state.homeDeck}),[],now);
  }
  const id = action.id ?? action.card?.id;
  const card = cardById(state,id);
  if (!card) throw new Error('该词条已被删除。');
  switch (action.type) {
    case 'priority': {
      if (typeof action.value !== 'boolean') throw new Error('优先学习状态无效。');
      if (action.value && (card.familiar || card.graduatedAt != null)) {
        throw new Error('请先将这个词恢复学习。');
      }
      if ((card.priorityAt != null) === action.value) return state;
      const next = {...card};
      if (action.value) {
        // Keep the newest tap first even within one millisecond.
        let time = Math.max(1,now);
        for (const other of state.cards) {
          if (other.priorityAt >= time) time = other.priorityAt+1;
        }
        next.priorityAt = priorityTime(time);
      } else delete next.priorityAt;
      return updateCard(state,next);
    }
    case 'rate': return rate(state,card,action.grade,now);
    case 'undo':
    case 'regrade': return correct(state,card,action);
    case 'familiar': {
      if (typeof action.value !== 'boolean') throw new Error('熟词状态无效。');
      // Marking a revealed card replaces just its pending answer. Keeping the
      // pre-answer snapshot lets both "上一词" and a later unmark resume it.
      const pending = action.replaceEventId == null ? null : getLatest(state,id);
      if (action.replaceEventId != null && (!action.value || !action.learning || card.familiar ||
          pending?.id !== action.replaceEventId || pending.legacy)) throw stale();
      if (!!card.familiar === action.value) return state;
      if (!action.value) return updateCard(state,resume(card));
      const before = pending ? withSchedule(card,pending.before) : card;
      if(action.learning&&!pending&&before.schedule?.lastReview>now)throw Object.assign(Error('本机时间早于上次真实评分，请校准时间后再记录。'),{code:'CLOCK_BEFORE_REVIEW'});
      const marked = {...before,familiar:true,familiarMark:identifier()};
      const priorityAt = card.priorityAt ?? pending?.priorityAt;
      if (priorityAt != null) {
        marked.familiarPriorityAt = priorityAt;
        delete marked.priorityAt;
      }
      if (action.learning && !before.schedule) marked.familiarLearnedAt = pending?.time ?? now;
      if (action.learning && before.schedule) marked.familiarReviewedAt = pending?.time ?? now;
      const events = pending ? state.events.filter(event => event.id !== pending.id) : state.events;
      return updateCard(state,marked,events);
    }
    case 'reset':
      return updateCard(state,withSchedule(resume(card),null),state.events.filter(e => e.cardId !== id));
    case 'due': {
      if (status(card) !== 'learning') throw new Error('仅学习中的词可以提前复习。');
      return updateCard(state,{...card,schedule:{...card.schedule,due:Math.max(now,card.schedule.lastReview),...(card.schedule.kind==='fsrs'?{earlyReview:true}:{})}});
    }
    case 'delete':
      return {...state,cards:state.cards.filter(c => c.id !== id),events:state.events.filter(e => e.cardId !== id)};
    case 'edit': {
      const next = fields({...card,...action.card},action.card.deck ?? card.deck);
      const wordKey = next.word.toLowerCase();
      if (state.cards.some(c => c.id !== id && c.deck === next.deck && c.word.toLowerCase() === wordKey)) {
        throw new Error('这个词库已有相同的单词。');
      }
      return updateCard(state,{...card,...next});
    }
    default: throw new Error('未知的学习操作。');
  }
}

function reduce(state, action, now = Date.now()) {
  if (action.expectedRevision != null && action.expectedRevision !== state.revision) throw stale();
  const next = change(state,action,now);
  if (next === state) return state;
  const homeDeck = next.homeDeck && next.cards.some(c => c.deck === next.homeDeck) ? next.homeDeck : '';
  return {...next,homeDeck,revision:state.revision + 1};
}

module.exports = {initialState, reduce, queue, preview, retrievability, daily, history, getLatest, status, readyForReview, validateBackup, backupOf, hydrate,canUndoSearchAdd};
