'use strict';
const {refreshSessions}=require('./studyPlan');
const {mark,next,previous,fitRound}=require('./round');

function replaceActive(groups,value) {
  const active=typeof value==='function'?value(groups[0]):value;
  return active?[active,...groups.slice(1)]:groups.slice(1);
}
const notebookAction=type=>['addFromExample','addFromSearch','undoSearchAdd','priority'].includes(type);
// Formal review/regrade/undo transforms the current group in the very same
// transaction. Other groups still undergo the existing supersession checks.
function afterAction(groups, before, after, action, studying, transform=undefined, now=Date.now()) {
  if(transform&&groups[0]){
    const active=fitRound(after,transform(groups[0],after),now,undefined,true);
    const parked=after===before?groups.slice(1):refreshSessions(groups.slice(1),after,action,now);
    return active?[active,...parked]:parked;
  }
  if(after===before)return groups;
  if(studying&&groups[0]&&notebookAction(action.type)){
    const active=action.type==='priority'&&!action.value?fitRound(after,groups[0],now,undefined,true):{...groups[0],revision:after.revision};
    const parked=refreshSessions(groups.slice(1),after,action,now);
    return active?[active,...parked]:parked;
  }
  return refreshSessions(groups,after,action,now);
}
function rateCurrent(round,state,grade) {
  const rated=mark(round,state,grade);
  return grade===0?next(rated):rated;
}
function undoCurrent(round,state) {
  return previous(round,state.revision);
}
module.exports={replaceActive,afterAction,rateCurrent,undoCurrent};
