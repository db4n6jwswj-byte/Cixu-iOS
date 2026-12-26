'use strict';

const {queue}=require('./model');
const {localDayKey}=require('./dailyPolicy');

const reminderKey='reminders.v1';
const prefix='cixu.study.v1.';
const category='cixu_study_v1';
const testID=prefix+'preview';
const everyDay=[1,2,3,4,5,6,0];
const horizon=28;

function normalizeReminder(input) {
  const valid=(list,max)=>Array.isArray(list)?
    [...new Set(list.filter(n=>Number.isInteger(n)&&n>=0&&n<max))]:[];
  const hours=valid(input?.times,1440).slice(0,2);
  const days=valid(input?.days,7);
  return {
    enabled:input?.enabled===true&&!!hours.length&&!!days.length,
    times:hours.length?hours:[480],
    days:days.length?everyDay.filter(d=>days.includes(d)):everyDay.slice(),
    word:input?.word===true,
    sound:input?.sound!==false,
  };
}

function readReminder(read) {
  try {return normalizeReminder(JSON.parse(read(reminderKey)||'null'));}
  catch {return normalizeReminder(null);}
}

function clockText(minutes) {
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}

function workload(state,time) {
  const deck=state.homeDeck;
  return {learn:queue(state,'learn',deck,time).length,due:queue(state,'review',deck,time).length};
}

function message(counts,word=null) {
  const {learn,due}=counts;
  const countsText=[due?'待复习 '+due+' 词':'',learn?'待学 '+learn+' 词':''].filter(Boolean).join('  ·  ');
  if(word) {
    // Only opt-in, already learned words, never the user's deck name or an example.
    const compact=(value,max)=>{
      const letters=Array.from(String(value||'').replace(/\s+/g,' ').trim());
      return letters.length>max?letters.slice(0,max-1).join('')+'…':letters.join('');
    };
    return {title:[compact(word.word,34),compact(word.phonetic,30)].filter(Boolean).join('  '),
      body:[compact(word.meaning,56),countsText].filter(Boolean).join('\n')};
  }
  return {title:due?'该复习了':learn?'该学新词了':'今天没有待办',body:countsText||'有新任务时再提醒你。'};
}

function reminderPlan(state,settings,words=[],now=Date.now()) {
  const config=normalizeReminder(settings);
  if(!config.enabled)return [];
  const date=new Date(now),result=[];
  const times=config.times.slice().sort((a,b)=>a-b);
  const pool=config.word?words.filter(w=>w?.word&&w.meaning&&w.id&&w.id.length<=256):[];
  for(let offset=0;offset<horizon;offset++){
    // Construct each civil instant independently. A spring gap can normalize
    // two configured times to the same instant. Never deliver that slot twice.
    const seen=new Set();
    for(const minutes of times){
      const local=new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset,0,minutes);
      const at=local.getTime();
      if(at<=now||!config.days.includes(local.getDay())||seen.has(at))continue;
      seen.add(at);
      const counts=workload(state,at);
      if(!counts.learn&&!counts.due)continue;
      const day=localDayKey(at);
      const ordinal=Date.UTC(local.getFullYear(),local.getMonth(),local.getDate())/86400000;
      const word=pool.length?pool[(ordinal*times.length+times.indexOf(minutes))%pool.length]:null;
      const identifier=prefix+day+'.'+minutes;
      result.push({identifier,at,content:{...message(counts,word),sound:config.sound,
        categoryIdentifier:category,data:{at,day,wordId:word?.id||'',audio:config.sound?1:0}}});
    }
  }
  return result.sort((a,b)=>a.at-b.at);
}

function previewNotification(settings,now=Date.now()){
  return {identifier:testID,at:now+3000,content:{title:'词序 · 测试通知',
    body:'背词提醒可以正常送达。',sound:settings.sound,data:{audio:settings.sound?1:0}}};
}

function reminderDestination(response,defaultAction) {
  const request=response?.notification?.request;
  const key=request?.identifier;
  if(typeof key!=='string'||!key.startsWith(prefix)||!/^\d{4}-\d\d-\d\d\.\d{1,4}$/.test(key.slice(prefix.length)))return null;
  const action=response.actionIdentifier;
  if(action==='daily')return {type:'daily'};
  if(action==='study')return {type:'study'};
  if(action!==defaultAction)return null;
  const id=request.content?.data?.wordId;
  return typeof id==='string'&&id&&id.length<=256&&!/[\u0000-\u001f]/.test(id)?
    {type:'word',id}:{type:'study'};
}

function sameRequest(a,b) {
  const x=a.content,y=b.content;
  return x?.title===y.title&&x.body===y.body&&x.categoryIdentifier===y.categoryIdentifier&&
    ['at','wordId','audio','day'].every(k=>x.data?.[k]===y.data[k]);
}

// Replace only our own requests. iOS replaces a pending request atomically
// when it is scheduled with the same identifier. Leave room for other alerts.
async function reconcileReminders(driver,plan,{active=()=>Boolean(true),enabled=true,now=Date.now}={}) {
  const pending=await driver.pending();
  const ours=pending.filter(a=>a.identifier?.startsWith(prefix));
  const used=pending.length-ours.length;
  const scheduled=plan.filter(item=>item.at>now()).slice(0,Math.max(0,60-used));
  const wanted=new Map(scheduled.map(a=>[a.identifier,a]));
  const existing=new Map(ours.map(a=>[a.identifier,a]));
  const cancellations=ours.filter(a=>!wanted.has(a.identifier)&&(a.identifier!==testID||!enabled));
  // Revoke unwanted slots before adding new ones. Protect an in-flight
  // enable followed by a disable with the same serial writer as rescheduling.
  if(!active())return null;
  await Promise.all(cancellations.map(a=>driver.cancel(a.identifier)));
  for(const item of scheduled){
    if(!active())return null;
    if(item.at<=now())continue;
    const old=existing.get(item.identifier);
    if(!old||!sameRequest(old,item))await driver.schedule(item);
  }
  return {next:scheduled[0]?.at||null,count:scheduled.length};
}

function authorized(permission){
  return permission==='allowed'||permission==='quiet';
}

// Only the latest edit should win, including if the user turns reminders
// off while iOS is still accepting the first batch.
function reminderWriter(driver,now=Date.now){
  let sequence=0,tail=Promise.resolve();
  function update(settings,prepare) {
    const id=++sequence;
    const active=()=>id===sequence;
    async function run(){
      if(!active())return null;
      const permission=settings.enabled?await driver.permission():'off';
      if(!active())return null;
      const enabled=authorized(permission);
      const time=now();
      const {plan,done,visible}=enabled?prepare(time):{plan:[],done:true,visible:[]};
      const today=localDayKey(time);
      if(enabled)await driver.register();
      if(!active())return null;
      const result=await reconcileReminders(driver,plan,{active,enabled,now});
      if(!active())return null;
      await driver.dismissIf(data=>!enabled||done||data?.day!==today||
        (!!data.wordId&&!visible.includes(data.wordId)));
      return active()?{...result,permission}:null;
    }
    const job=tail.then(run);
    tail=job.then(()=>{},()=>{});
    return job;
  }
  return {update,stop(){sequence++;}};
}

module.exports={prefix,category,testID,reminderKey,everyDay,horizon,normalizeReminder,readReminder,authorized,reminderWriter,
  clockText,workload,message,reminderPlan,previewNotification,reminderDestination,reconcileReminders};
