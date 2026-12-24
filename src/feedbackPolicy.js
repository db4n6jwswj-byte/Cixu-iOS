'use strict';

// The two edges of a physical key are independent of animation frames and
// storage. A swipe or a screen reader activation still gets a single cue.
const modes=[
  {id:'off',title:'关闭'},
  {id:'gentle',title:'轻'},
  {id:'standard',title:'标准'},
  {id:'distinct',title:'强'},
];
const defaultMode='distinct';
const normalizedMode=value=>modes.some(m=>m.id===value)?value:defaultMode;
const cues={
  //                     gentle       standard      distinct
  select:                [null,        'selection',  'selection'],
  key:                   ['selection', 'light',      'rigid'],
  listen:                [null,        'selection',  'selection'],
  detent:                ['selection', 'selection',  'light'],
  start:                 ['selection', 'light',      'medium'],
  next:                  [null,        'selection',  'light'],
  know:                  ['selection', 'light',      'rigid'],
  miss:                  ['soft',      'soft',       'soft'],
  familiar:              ['light',     'medium',     'heavy'],
  change:                ['selection', 'light',      'medium'],
  undo:                  ['selection', 'soft',       'medium'],
  save:                  ['selection', 'light',      'rigid'],
  complete:              ['light',     'medium',     'success'],
};
const samples=['know','miss','complete'];
const downstroke=['light','medium','rigid'];
const rebound=['selection','selection','light'];
const keyGap=48; // ms between edges of a very short tap

function ratingCue(grade,correcting,last) {
  if (grade===0) return last?'complete':'familiar';
  if (correcting) return 'change';
  return grade===3?'know':'miss';
}

function createFeedback(driver,isActive,now,timers={setTimeout,clearTimeout}) {
  let mode=defaultMode,last='',at=-Infinity,recentTicks=0;
  let key=null,stroke=null,waiting=null;
  const strength=()=>modes.findIndex(m=>m.id===mode)-1;
  function emit(event,pulse,time){
    at=time;
    last=event;
    try {
      const result=pulse==='selection'?driver.selectionAsync():
        pulse==='success'?driver.notificationAsync('success'):driver.impactAsync(pulse);
      result?.catch(()=>{});
    } catch {
      // An unavailable generator must never eat a tap.
    }
  }
  function interrupt(){
    stroke=null;
    if(waiting!==null)timers.clearTimeout(waiting);
    waiting=null;
  }
  function keyDown(){
    interrupt();
    const token={time:now()};
    if(mode!=='off'&&isActive()){
      stroke=token;
      recentTicks=0;
      emit('down',downstroke[strength()],token.time);
    }
    return token;
  }
  function lift(token,cue){
    if(stroke!==token||waiting!==null)return;
    const due=token.time+keyGap;
    function fire(){
      if(stroke!==token)return;
      const time=now();
      // A busy JS thread must not produce a stray vibration long after the
      // cap returned. A deliberately held key has no such expiry.
      const stale=waiting!==null&&time>due+35;
      waiting=null;
      stroke=null;
      if(stale||mode==='off'||!isActive())return;
      const pulse=cue==='miss'?'soft':rebound[strength()];
      emit(cue==='complete'?'complete':'up',pulse,time);
    }
    const delay=due-now();
    if(delay>0)waiting=timers.setTimeout(fire,Math.ceil(delay));
    else fire();
  }
  // Bind only synchronous feedback to this action. A result supplies the
  // release texture instead of adding a third click to the same gesture.
  function press(action,fallback=true,token=null){
    if(key)return action();
    key={token,cue:null};
    try{
      const result=action();
      if(result!==false&&(fallback||key.cue)){
        if(token)lift(token,key.cue);
        else if(!key.cue)play('key');
      }
      return result;
    }finally{key=null;}
  }
  function play(event='select',preview=false) {
    if (mode==='off'||!Object.hasOwn(cues,event)||!isActive()) return;
    if(key&&!preview){
      if(!key.cue||event==='miss'||event==='complete')key.cue=event;
      if(key.token)return;
      if(event==='select'||event==='next')event='key';
    }
    const pulse=cues[event][strength()];
    if (!pulse) return;
    interrupt();
    const time=now(),elapsed=time-at;
    const threshold=last==='detent' && ['know','miss','select','key'].includes(event);
    const tick=event==='select'||event==='detent'||event==='listen';
    if (!tick||elapsed>310||elapsed<0) recentTicks=0;
    // Reduce the density of a continuous stream of slider ticks. Never queue
    // an impact after the finger has stopped moving.
    const guard=preview?75:last==='complete'?245:event==='complete'?65:threshold?135:
      event==='listen'?180:tick&&recentTicks>=3?126:event==='detent'?70:event===last?92:55;
    if (elapsed>=0 && elapsed<guard) return;
    if (tick) recentTicks++;
    emit(event,pulse,time);
  }
  function configure(value,preview=false) {
    const next=normalizedMode(value);
    if (next===mode) return;
    interrupt();
    mode=next;
    if (preview) play('know',true);
  }
  return {play,configure,press,keyDown,interrupt};
}
module.exports={createFeedback,normalizedMode,modes,defaultMode,ratingCue,samples};
