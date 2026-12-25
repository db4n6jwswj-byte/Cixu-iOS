'use strict';
const {latestActualAnswers}=require('./learningIndex');

// Count a revisited spelling once, according to the latest activity.
// A direct 熟 mark wins over an answer with the same timestamp.
function studyKinds(state,now) {
  const times=new Map(),kinds=new Map();
  function note(id,time,first){
    if(!Number.isFinite(time)||time>now||time<times.get(id))return;
    times.set(id,time);
    kinds.set(id,first?'learn':'review');
  }
  for(const e of latestActualAnswers(state.events,now).values())note(e.cardId,e.time,e.first);
  for(const c of state.cards)if(c.familiar){
    note(c.id,c.familiarLearnedAt,true);
    note(c.id,c.familiarReviewedAt,false);
  }
  return kinds;
}

function previewCounts(questions, kinds, priority) {
  const countedIds = new Set();
  let learn = 0, review = 0, weak = 0, total = 0;

  for (const q of questions) {
    if (!q || !q.card || !q.card.id) continue;
    const id = q.card.id;
    if (countedIds.has(id)) continue;
    countedIds.add(id);

    const kind = kinds.get(id);
    if (kind === 'learn') learn++;
    else if (kind === 'review') review++;
    if (priority?.has(id)) weak++;

    total++;
  }

  return {learn, review, weak, total};
}

function sourceHint(pool, counts) {
  if (!pool || !counts?.total) return '';
  const {learn, review, weak, total} = counts;
  const parts = [];
  if (pool === 'today' || pool === 'days3' || pool === 'days7' || pool === 'days30') {
    if (learn > 0) parts.push(`新学 ${learn}`);
    if (review > 0) parts.push(`复习 ${review}`);
  } else parts.push(`本轮 ${total} 词`);
  if (weak > 0) parts.push(`先练没记牢的 ${weak} 词`);
  return parts.join(' · ');
}

module.exports = {studyKinds,previewCounts,sourceHint};
