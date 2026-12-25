'use strict';

const {queue}=require('./model');
const {cardById}=require('./learningIndex');
const {fitRound,restoreRound,startRound}=require('./round');

function unfinished(round) {
  return !!round?.items[round.position];
}
function lane(round) {
  if (round.mode!=='mix') return round.mode;
  // Pre-update mixed sessions keep their exact order until finished.
  return round.items[0].context?'review':'learn';
}
function sameLane(a,b) {
  return a.deck===b.deck && lane(a)===lane(b);
}

// Preserve the original round serialization shape for the one-time
// preference migration and the durable learner session record.
function saveSessions(sessions) {
  const [active,...parked]=sessions.filter(unfinished);
  if (!active) return null;
  return JSON.stringify(parked.length?{...active,parked}:active);
}
function loadSessions(state,saved,now=Date.now()) {
  if (!saved || typeof saved!=='object') return [];
  const {parked,...active}=saved;
  const result=[];
  for (const entry of [active,...(Array.isArray(parked)?parked:[])]) {
    // Old bookmarks can still list an early review after its pin was removed.
    const session=fitRound(state,restoreRound(state,entry),now);
    if (session&&!result.some(other=>sameLane(other,session))) result.push(session);
  }
  return result;
}

// Rebind untouched groups to the new revision. Never undo an event already
// superseded from another group (for example via All Decks).
function refreshSessions(sessions,state,action,now=Date.now()) {
  if (!sessions.length || action.type==='restore') return [];
  // A priority request affects the next group only. Keep both an answer
  // still on screen and suspended groups, even if they contain this word.
  if (action.type==='priority' && action.value) {
    return sessions.filter(unfinished).map(round=>({...round,revision:state.revision}));
  }
  const id=action.id??action.card?.id;
  const edited=action.type==='edit'&&cardById(state,id);
  const result=[];
  for (const round of sessions) {
    if (!unfinished(round)) continue;
    const preserve=action.type==='priority'||(edited&&(!round.deck||edited.deck===round.deck));
    const fitted=fitRound(state,round,now,preserve?undefined:id);
    if (fitted) result.push(fitted);
  }
  return result;
}

function studyPlan(state,sessions,now=Date.now()) {
  const deck=state.homeDeck;
  const active=sessions.filter(r=>r.deck===deck&&unfinished(r));
  function option(mode) {
    const remaining=queue(state,mode,deck,now);
    const saved=active.find(r=>lane(r)===mode);
    const item=saved?.items[saved.position];
    const first=item?cardById(state,item.id):remaining[0];
    return {mode,saved,first,left:remaining.length,size:Math.min(state.settings.groupSize??10,remaining.length),
      context:item?.context??first?.schedule?.reps??0};
  }
  const review=option('review'),learn=option('learn');
  const preferred=active.length?lane(active[0]):review.left?'review':'learn';
  return {deck,review,learn,preferred};
}

function beginSession(state,sessions,requested,now=Date.now()) {
  const deck=state.homeDeck;
  const mode=requested||studyPlan(state,sessions,now).preferred;
  const paused=sessions.find(r=>unfinished(r)&&r.deck===deck&&lane(r)===mode);
  const group=fitRound(state,paused,now)||startRound(state,mode,deck,now);
  if (!group) return null;
  return [group,...sessions.filter(r=>unfinished(r)&&!sameLane(group,r))];
}

function nextOption(plan,round) {
  const mode=lane(round);
  if (plan[mode].first) return plan[mode];
  const other=plan[mode==='review'?'learn':'review'];
  return other.first?other:null;
}
function actionTitle(option) {
  const {mode,saved,size}=option;
  if (saved) {
    if (saved.items[saved.position].practice) return '继续练错词';
    if (saved.mode==='mix') return '继续上次练习';
    return mode==='review'?'继续复习':'继续学新词';
  }
  return (mode==='review'?'复习':'学新词')+' · '+size+' 词';
}

module.exports={studyPlan,beginSession,loadSessions,saveSessions,refreshSessions,nextOption,actionTitle};
