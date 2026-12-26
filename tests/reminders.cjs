'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {initialState,reduce,queue}=require('../src/model');
const {localDayKey}=require('../src/dailyPolicy');
const {prefix,testID,category,everyDay,readReminder,normalizeReminder,clockText,workload,message,
  previewNotification,reminderPlan,reconcileReminders,reminderDestination,reminderWriter}=require('../src/reminderPlan');

const at=(delta=0,h=7,m=0)=>+new Date(2026,11,26+delta,h,m);
const now=at();
const config={enabled:true,days:everyDay,times:[480,1200],sound:true,word:false};
function tiny(){
  return reduce(initialState(now),{type:'import',deck:'Private deck',cards:[
    {word:'alphabet',meaning:'字母表'},{word:'retrospect',meaning:'回顾'}
  ]},now);
}
function fake(initial=[],permission='allowed'){
  const scheduled=new Map(initial.map(v=>[v.identifier,v]));
  const calls=[];
  return {scheduled,calls,permission:async()=>permission,register:async()=>{},
    pending:async()=>[...scheduled.values()],
    schedule:async value=>{scheduled.set(value.identifier,value);calls.push('add '+value.identifier);},
    cancel:async id=>{scheduled.delete(id);calls.push('remove '+id);},
    dismissIf:async()=>{},
  };
}

test('new and malformed preferences cannot silently enable alerts',()=>{
  for(const v of ['null','no json','{}','{"enabled":"yes"}','{"enabled":true,"times":[1440],"days":[1]}']){
    assert.equal(readReminder(()=>v).enabled,false);
  }
  assert.equal(readReminder(()=>{throw Error();}).enabled,false);
  assert.deepEqual(normalizeReminder({...config,days:[6,0,0,13,1],times:[-3,0,0,1439,32]}),
    {...config,days:[1,6,0],times:[0,1439]});
  assert.equal(clockText(0),'00:00');
  assert.equal(clockText(1439),'23:59');
  assert.equal(previewNotification(config,now).at,now+3000);
  assert.deepEqual(reminderPlan(tiny(),{...config,enabled:false}),[]);
});

test('only future selected local instants, sorted even when the second time is earlier, never more than 56',()=>{
  const state=tiny();
  const records=reminderPlan(state,{...config,times:[1200,480]},[],now);
  assert.equal(records.length,56);
  assert.equal(records[0].at,at(0,8));
  assert.equal(records.at(-1).at,at(27,20));
  assert.equal(new Set(records.map(r=>r.identifier)).size,56);
  assert.equal(reminderPlan(state,config,[],at(0,8))[0].at,at(0,20));
  const monday=reminderPlan(state,{...config,days:[1]},[],now);
  assert.equal(monday.length,8);
  for(const slot of monday){
    assert.equal(new Date(slot.at).getDay(),1);
    assert.equal(slot.content.data.day,localDayKey(slot.at));
    assert.equal(slot.content.categoryIdentifier,category);
  }
});

test('remaining counts use Home queues, completing a deck skips today and undo restores it',()=>{
  let state=tiny();
  const [a,b]=state.cards.slice(-2);
  assert.deepEqual(workload(state,now),{learn:2,due:0});
  state=reduce(state,{type:'rate',id:a.id,grade:1},now);
  state=reduce(state,{type:'rate',id:b.id,grade:1},now);
  const plan=reminderPlan(state,config,[],now);
  assert.equal(plan[0].at,at(1,8));
  assert.match(plan[0].content.body,/待复习 2/);
  assert.equal(workload(state,at(0,8)).due,queue(state,'review',state.homeDeck,at(0,8)).length);
  const before=JSON.stringify(state);
  const other=reduce(state,{type:'homeDeck',deck:''},now);
  assert.match(reminderPlan(other,config,[],now)[0].content.body,/待学 18/);
  assert.equal(JSON.stringify(state),before);
  state=reduce(state,{type:'undo',id:b.id},now);
  assert.equal(reminderPlan(state,config,[],now)[0].at,at(0,8));
  assert.match(reminderPlan(state,config,[],now)[0].content.body,/待学 1/);
});

test('private by default, optional learned word, fallback text and compact preview',()=>{
  const state=tiny(),word={id:'custom1',word:'glimpse',meaning:'瞥见',phonetic:'/ɡlɪmps/',example:'private sentence'};
  const plain=reminderPlan(state,config,[word],now);
  assert.doesNotMatch(JSON.stringify(plain),/Private deck|glimpse|瞥见|custom1|private sentence/);
  const rich=reminderPlan(state,{...config,word:true,sound:false},[word],now);
  assert.match(rich[0].content.title,/glimpse/);
  assert.match(rich[0].content.body,/瞥见/);
  assert.equal(rich[0].content.data.wordId,word.id);
  assert.equal(rich[0].content.sound,false);
  assert.doesNotMatch(JSON.stringify(rich),/private sentence|Private deck/);
  assert.deepEqual(reminderPlan(state,{...config,word:true},[],now),plain);
  const large=message({learn:3,due:4},{...word,meaning:'🌳'.repeat(99)});
  assert.equal(Array.from(large.body.split('\n')[0]).length,56);
  assert.match(large.body,/…\n待复习 4 词  ·  待学 3 词/);
});

test('tap and long press actions are limited to navigation, never grades or edits',()=>{
  const first=reminderPlan(tiny(),config,[],now)[0];
  const open=(request,actionIdentifier='default')=>reminderDestination({notification:{request},actionIdentifier},'default');
  assert.deepEqual(open(first),{type:'study'});
  first.content.data.wordId='word-123';
  assert.deepEqual(open(first),{type:'word',id:'word-123'});
  assert.deepEqual(open(first,'study'),{type:'study'});
  assert.deepEqual(open(first,'daily'),{type:'daily'});
  assert.equal(open(first,'grade'),null);
  assert.equal(open({identifier:testID}),null);
  assert.equal(open({identifier:'different.app'}),null);
  assert.equal(open(null),null);
});

test('unchanged requests do not churn, time edits revoke old requests, other notifications survive',async()=>{
  const external={identifier:'calendar.other'},driver=fake([external]);
  const plan=reminderPlan(tiny(),config,[],now);
  const apply=(plan,enabled=true)=>reconcileReminders(driver,plan,{now:()=>now,enabled});
  assert.deepEqual(await apply(plan),{next:at(0,8),count:56});
  driver.calls.length=0;
  await apply(plan);
  assert.deepEqual(driver.calls,[]);
  const quiet=reminderPlan(tiny(),{...config,times:[480],sound:false},[],now);
  await apply(quiet);
  assert.equal(driver.calls.filter(c=>c.startsWith('remove')).length,28);
  assert.equal(driver.calls.filter(c=>c.startsWith('add')).length,28);
  assert.equal(driver.scheduled.size,29);
  driver.scheduled.set(testID,previewNotification(config,now));
  await apply([]);
  assert.deepEqual([...driver.scheduled.keys()],[external.identifier,testID]);
  await apply([],false);
  assert.deepEqual([...driver.scheduled.values()],[external]);
});

test('turning reminders off during a pending iOS request wins and cancels the in-flight batch',async()=>{
  const driver=fake(),writer=reminderWriter(driver,()=>now);
  const schedule=driver.schedule;
  let started,release;
  const hit=new Promise(resolve=>{started=resolve;});
  const gate=new Promise(resolve=>{release=resolve;});
  driver.schedule=async value=>{started();await gate;await schedule(value);};
  const plan=reminderPlan(tiny(),config,[],now);
  const first=writer.update(config,()=>({plan,done:false,visible:[]}));
  await hit;
  const last=writer.update({...config,enabled:false},()=>assert.fail('prepared while off'));
  release();
  assert.equal(await first,null);
  assert.deepEqual(await last,{permission:'off',count:0,next:null});
  assert.equal(driver.scheduled.size,0);
  assert.deepEqual(driver.calls,['add '+plan[0].identifier,'remove '+plan[0].identifier]);
});

test('permission revocation withdraws only study reminders and clears delivered word previews',async()=>{
  const plan=reminderPlan(tiny(),config,[],now);
  const driver=fake([...plan,{identifier:'calendar.other'}],'denied');
  const writer=reminderWriter(driver,()=>now);
  let dismiss;
  driver.dismissIf=async test=>{dismiss=test;};
  const result=await writer.update(config,()=>assert.fail('query before permission'));
  assert.equal(result.permission,'denied');
  assert.deepEqual([...driver.scheduled.keys()],['calendar.other']);
  assert.equal(dismiss({day:localDayKey(now),wordId:'gone'}),true);
});

test('a failed iOS schedule can be retried without clearing external entries',async()=>{
  const plan=reminderPlan(tiny(),config,[],now);
  const driver=fake([{identifier:'other'}],'quiet');
  const writer=reminderWriter(driver,()=>now);
  const prepare=()=>({plan,done:false,visible:['known']});
  const schedule=driver.schedule;
  driver.schedule=async()=>{throw new Error('Failed');};
  await assert.rejects(writer.update(config,prepare),/Failed/);
  driver.schedule=schedule;
  let dismiss;
  driver.dismissIf=async test=>{dismiss=test;};
  assert.equal((await writer.update(config,prepare)).permission,'quiet');
  assert.equal(driver.scheduled.size,57);
  assert.equal(dismiss({day:localDayKey(now),wordId:'known'}),false);
  assert.equal(dismiss({day:localDayKey(now),wordId:'unknown'}),true);
  assert.equal(dismiss({day:localDayKey(at(-1)),wordId:'known'}),true);
});

test('iOS pending queue leaves headroom and prioritizes nearer dates',async()=>{
  const others=Array.from({length:40},(_,i)=>({identifier:'other'+i}));
  const plan=reminderPlan(tiny(),config,[],now);
  const driver=fake(others);
  const result=await reconcileReminders(driver,plan,{now:()=>now});
  assert.equal(result.count,20);
  assert.equal(driver.scheduled.size,60);
  assert.ok(driver.scheduled.has(plan[19].identifier));
  assert.ok(!driver.scheduled.has(plan[20].identifier));
  assert.ok(driver.calls.every(c=>c.startsWith('add '+prefix)));
});

test('DST spring gap cannot duplicate a notification; autumn rollback keeps one per wall-clock slot',()=>{
  const original=process.env.TZ;
  try{
    process.env.TZ='America/New_York';
    const spring=+new Date(2026,2,8,0,5);
    const fall=+new Date(2026,10,1,0,5);
    const onDay=(stamp,times)=>reminderPlan(tiny(),{...config,times},[],stamp)
      .filter(r=>r.content.data.day===localDayKey(stamp));
    assert.equal(onDay(spring,[150,210]).length,1);
    assert.equal(onDay(fall,[90]).length,1);
    const mornings=reminderPlan(tiny(),{...config,times:[480]},[],spring);
    assert.ok(mornings.every(row=>new Date(row.at).getHours()===8));
  }finally{if(original===undefined)delete process.env.TZ;else process.env.TZ=original;}
});
