'use strict';

const {festivals,festivalsOn}=require('./festivalPolicy');
const {scenes}=require('./sceneCatalog');
const festivalIds=new Set(festivals.map(f=>f.id));
const selections=new Set(['off',...festivalIds,...scenes.map(s=>s.id)]);
const preference='festivalState';
const version=1;
const dateValue=value=>value instanceof Date?value:new Date(typeof value==='number'&&Number.isFinite(value)?value:NaN);
function civilDay(date){
  const year=date.getFullYear();
  return String(year).padStart(4,'0')+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
}
function validDay(day){
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const date=new Date(day+'T00:00:00Z');
  return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===day;
}
// An occurrence is a continuous run of local civil dates, not a wall-clock
// instant. Christmas and the Dec 31/Jan 1 edition are one occurrence, even
// when traveling between time zones or crossing a calendar year.
/** @param {number|Date} [value] */
function activeOccurrences(value=Date.now()){
  const date=dateValue(value);
  if(!Number.isFinite(date.getTime()))return [];
  return [...new Set(festivalsOn(date))].map(id=>{
    const at=new Date(date);at.setHours(12,0,0,0);
    for(let i=0;i<7;i++){
      const previous=new Date(at);previous.setDate(at.getDate()-1);
      if(!festivalsOn(previous).includes(id)||civilDay(previous)===civilDay(at))break;
      at.setTime(previous.getTime());
    }
    return {id,day:civilDay(at)};
  });
}
function initialState(selection='off',auto=true){
  return {version,selection,auto,handled:{},observedDay:null};
}
function decode(raw){
  try{
    const value=JSON.parse(raw);
    if(!value||value.version!==version||!selections.has(value.selection)||typeof value.auto!=='boolean'||
      !value.handled||Array.isArray(value.handled)||typeof value.handled!=='object'||
      !(value.observedDay===null||validDay(value.observedDay)))return null;
    const handled={};
    for(const [id,day] of Object.entries(value.handled)){
      if(!festivalIds.has(id)||!validDay(day)||!value.observedDay||day>value.observedDay)return null;
      handled[id]=day;
    }
    return {version,selection:value.selection,auto:value.auto,handled,observedDay:value.observedDay};
  }catch{return null;}
}
function newer(raw){
  try{const value=JSON.parse(raw);return Number.isInteger(value?.version)&&value.version>version;}catch{return false;}
}
function fromLegacyAt(raw,seen){
  if(selections.has(raw))return initialState(raw,false);
  return advanceSeen(initialState(),seen);
}
const fromLegacy=(raw,now)=>fromLegacyAt(raw,observation(now));
function consume(state,events,day){
  let handled=state.handled,observedDay=state.observedDay;
  for(const item of events){
    if((handled[item.id]||'')>=item.day)continue;
    if(handled===state.handled)handled={...handled};
    handled[item.id]=item.day;
  }
  if(day&&(!observedDay||day>observedDay))observedDay=day;
  return handled===state.handled&&observedDay===state.observedDay?state:{...state,handled,observedDay};
}
function advanceSeen(state,seen){
  if(!state.auto||!seen.day)return state;
  const today=seen.day;
  // Track every observed foreground day, even a non-holiday. Otherwise a
  // time-zone rollback from an ordinary day could replay a past, missed holiday.
  if(state.observedDay&&today<state.observedDay)return state;
  const observed=consume(state,[],today);
  const event=seen.events[0];
  if(!event||(observed.handled[event.id]||'')>=event.day)return observed;
  return {...consume(observed,[event],today),selection:event.id};
}
const advance=(state,now)=>advanceSeen(state,observation(now));
function observation(now){
  const date=dateValue(now);
  return Number.isFinite(date.getTime())?{events:activeOccurrences(date),day:civilDay(date)}:{events:[],day:null};
}
function markToday(state,seen){
  return consume(state,seen.events,seen.day);
}
function selectAt(state,id,seen){
  if(!selections.has(id))return state;
  // The user's choice wins over any festival already in progress, including
  // a secondary one on an overlap. A future occurrence can still take over.
  const next=state.auto?markToday(state,seen):state;
  return next.selection===id?next:{...next,selection:id};
}
function toggleAt(state,auto,seen){
  if(typeof auto!=='boolean'||state.auto===auto)return state;
  const next={...state,auto};
  // Turning automation on is not a manual selection of today's festival.
  // Keep the currently selected theme until a new occurrence begins.
  return auto?markToday(next,seen):next;
}

const select=(state,id,now)=>selectAt(state,id,observation(now));
const toggle=(state,auto,now)=>toggleAt(state,auto,observation(now));

// Read and write exactly one complete preference. The old key stays intact
// for older installations. Reads can fail independently of writes: never
// overwrite an unknown setting with the fallback just because open failed.
function load(read,seen){
  const raw=read(preference);
  const valid=decode(raw);
  if(valid)return {state:valid,status:'saved',dirty:false};
  if(newer(raw))return {state:initialState(),status:'newer',dirty:false};
  const legacy=read('festival');
  return {state:fromLegacyAt(legacy,seen),status:'saved',dirty:true};
}
function createFestivalController(read,write,now=Date.now){
  let state=initialState(),status='readError',dirty=false,season='',view,intent=[];
  const initialSeen=observation(now());
  function publish(){
    if(!view||view.state!==state||view.status!==status||view.season!==season)view={state,status,season};
    return view;
  }
  function reopen(at){
    try{
      const restored=load(read,initialSeen);
      status=restored.status;
      if(status==='newer')return;
      state=restored.state;dirty=restored.dirty;
      // Replay only explicit session choices made while the preference was
      // unreadable. Do not turn a fallback automatic choice into a command.
      for(const action of intent){
        const next=action.type==='select'?selectAt(state,action.value,action.seen):toggleAt(state,action.value,action.seen);
        if(next!==state){state=next;dirty=true;}
      }
      intent=[];
    }catch{status='readError';}
  }
  function persist(){
    if(status==='readError'||status==='newer'||!dirty)return;
    try{
      const encoded=JSON.stringify(state);
      // A different browser tab or newer app version may have written a
      // format we do not understand. Never overwrite that data.
      if(newer(read(preference))){status='newer';return;}
      write(preference,encoded);
      if(read(preference)!==encoded)throw Error('Theme preference write did not persist');
      dirty=false;status='saved';
    }
    catch{status='writeError';}
  }
  function check(at=now()){
    if(status==='readError'||status==='newer')reopen(at);
    const next=advance(state,at);
    if(next!==state){state=next;dirty=true;}
    season=activeOccurrences(at)[0]?.id||'';
    persist();return publish();
  }
  function action(type,value,at=now()){
    if(type==='select'&&!selections.has(value)||type==='toggle'&&typeof value!=='boolean')return publish();
    const next=type==='select'?select(state,value,at):toggle(state,value,at);
    // Retain the latest choice and auto intent without accumulating timer or
    // lifecycle events. The order of the most recent independent commands is
    // preserved for manual choices on an active holiday.
    if(status==='readError'||status==='newer'){
      intent=intent.filter(item=>item.type!==type).concat({type,value,seen:observation(at)});
    }
    if(next!==state){state=next;dirty=true;}
    season=activeOccurrences(at)[0]?.id||'';
    persist();return publish();
  }
  // React mount initializers only read. A commit/effect calls check to save.
  const at=now();reopen(at);
  const next=advance(state,at);
  if(next!==state){state=next;dirty=true;}
  season=activeOccurrences(at)[0]?.id||'';
  return {current:publish,check,select:(id,at)=>action('select',id,at),toggle:(auto,at)=>action('toggle',auto,at)};
}
module.exports={preference,activeOccurrences,decode,fromLegacy,advance,select,toggle,createFestivalController};
