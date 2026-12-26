'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {preference,activeOccurrences,decode,fromLegacy,advance,select,toggle,createFestivalController}=require('../src/festivalSelection');
const day=(y,m,d,h=12)=>new Date(y,m-1,d,h);
const at=day(2026,12,24);
function fixture(legacy,raw){
  const map=new Map();
  if(legacy!==undefined)map.set('festival',legacy);
  if(raw!==undefined)map.set(preference,raw);
  let readFail=false,writeFail=false,committedError=false,attempts=0;
  const read=key=>{if(readFail)throw Error('read fault');return map.get(key);};
  const write=(key,val)=>{attempts++;if(writeFail)throw Error('write fault');map.set(key,val);if(committedError)throw Error('commit ok, reply blocked');};
  return {map,read,write,controller:()=>createFestivalController(read,write,()=>at),failRead:value=>{readFail=value;},
    failWrite:value=>{writeFail=value;},failReply:value=>{committedError=value;},attempts:()=>attempts};
}

test('legacy auto uses today, while manual/off/scenes survive migration without enabling auto',()=>{
  for(const raw of [undefined,null,'auto','unknown']){
    const state=fromLegacy(raw,at);
    assert.equal(state.selection,'christmas');assert.equal(state.auto,true);assert.deepEqual(state.handled,{christmas:'2026-12-24'});
  }
  for(const raw of ['off','spring','moon','verdantia','folio']){
    const f=fixture(raw),c=f.controller();assert.equal(c.current().state.selection,raw);assert.equal(c.current().state.auto,false);
    assert.equal(f.attempts(),0,'mount initializer only reads');
    c.check();assert.equal(f.attempts(),1);assert.equal(f.map.get('festival'),raw,'preserve old key');
    assert.equal(f.controller().current().state.selection,raw);assert.equal(f.controller().current().state.auto,false);
  }
  assert.equal(fromLegacy('auto',day(2026,12,26)).selection,'off');
});

test('manual choice, including ordinary and still themes, holds throughout the same holiday and empty days, then the next occurrence replaces it',()=>{
  const f=fixture('auto'),c=f.controller();
  c.check();assert.equal(c.current().state.selection,'christmas');
  for(const theme of ['verdantia','moon','off','folio']){
    const selected=c.select(theme,day(2026,12,24,16));
    assert.equal(selected.state.selection,theme);assert.equal(selected.state.auto,true);
    const tries=f.attempts(),oldDay=selected.state.observedDay;
    assert.equal(c.check(day(2026,12,24,17)).state.selection,theme);
    assert.equal(f.attempts(),tries,'no per-minute writes');
    assert.equal(c.check(day(2026,12,25,1)).state.selection,theme);
    assert.equal(c.check(day(2026,12,30)).state.selection,theme);
    assert.equal(f.attempts(),tries+(oldDay<'2026-12-25'?1:0)+(oldDay<'2026-12-30'?1:0),'at most one write per newly observed day');
    assert.equal(f.controller().current().state.selection,theme);
  }
  assert.equal(c.check(day(2026,12,31)).state.selection,'newyear');
  assert.deepEqual(activeOccurrences(day(2027,1,1)),[{id:'newyear',day:'2026-12-31'}]);
  c.select('radio',day(2026,12,31,20));
  for(const time of [day(2027,1,1,1),day(2027,1,2),day(2026,12,31,23)])assert.equal(c.check(time).state.selection,'radio');
  assert.equal(c.check(day(2027,2,6)).state.selection,'spring');
  c.select('off',day(2027,2,6));
  for(let d=7;d<=12;d++)assert.equal(c.check(day(2027,2,d)).state.selection,'off');
  assert.equal(c.check(day(2027,12,24)).state.selection,'christmas','new year same festival is a new occurrence');
});

test('auto toggle is independent; turning it on preserves chosen theme and consumes today',()=>{
  const f=fixture('cape'),c=f.controller();
  const initial=c.check().state;assert.equal(initial.auto,false);assert.equal(initial.selection,'cape');
  let s=c.toggle(true,at).state;assert.equal(s.auto,true);assert.equal(s.selection,'cape');assert.equal(s.handled.christmas,'2026-12-24');
  assert.equal(c.check(day(2026,12,25)).state.selection,'cape');
  s=c.check(day(2026,12,31)).state;assert.equal(s.selection,'newyear');
  s=c.toggle(false,day(2026,12,31)).state;assert.equal(s.auto,false);assert.equal(s.selection,'newyear');
  c.select('off',day(2027,1,1));
  assert.equal(c.check(day(2027,2,6)).state.selection,'off');
  c.toggle(true,day(2027,2,7));assert.equal(c.check(day(2027,2,8)).state.selection,'off');
  assert.equal(c.check(day(2027,2,20)).state.selection,'lantern');
});

test('overlap follows established priority, remembers all active occurrences after explicit choice, and never replays a processed occurrence',()=>{
  const start=day(2031,10,1),end=day(2031,10,2);
  assert.deepEqual(activeOccurrences(start),[{id:'moon',day:'2031-10-01'},{id:'national',day:'2031-10-01'}]);
  const seeded=fromLegacy('auto',start);assert.equal(seeded.selection,'moon');
  const automatic=advance(seeded,end);assert.equal(automatic.selection,'national');
  const explicit=select(seeded,'folio',start);assert.equal(explicit.handled.moon,'2031-10-01');assert.equal(explicit.handled.national,'2031-10-01');
  assert.equal(advance(explicit,end).selection,explicit.selection);
  const after=select(automatic,'off',end);assert.equal(advance(after,start),after,'time zone rollback must not reclaim existing choice');
  assert.equal(advance(after,day(2031,10,3)).selection,after.selection);
  assert.equal(advance(after,day(2031,10,23)).selection,after.selection,'non-holiday retains choice');
});

test('civil occurrence IDs stay equal across UTC, Beijing, New York, Kiritimati, and Honolulu, including cross-year and DST-zone days',()=>{
  const sources=`const {activeOccurrences}=require('./src/festivalSelection');const d=(y,m,n)=>new Date(y,m-1,n,12);console.log(JSON.stringify([
    activeOccurrences(d(2026,12,24)),activeOccurrences(d(2026,12,25)),activeOccurrences(d(2026,12,31)),activeOccurrences(d(2027,1,1)),
    activeOccurrences(d(2025,11,27)),activeOccurrences(d(2026,2,20)),activeOccurrences(d(2026,2,23))]));`;
  let baseline;
  for(const TZ of ['UTC','Asia/Shanghai','America/New_York','Pacific/Kiritimati','Pacific/Honolulu']){
    const run=spawnSync(process.execPath,['-e',sources],{cwd:require('node:path').resolve(__dirname,'..'),env:{...process.env,TZ},encoding:'utf8'});
    assert.equal(run.status,0,run.stderr);const got=JSON.parse(run.stdout);
    baseline??=got;assert.deepEqual(got,baseline,TZ);
  }
  assert.equal(baseline[0][0].day,baseline[1][0].day);
  assert.equal(baseline[2][0].day,baseline[3][0].day);
  assert.equal(baseline[5][0].day,'2026-02-17');assert.equal(baseline[6][0].day,'2026-02-17');
});

test('corrupt data recovers from legacy theme only after reading; future schema is not overwritten',()=>{
  for(const bad of ['','{invalid','{"version":1}',JSON.stringify({version:1,selection:'off',auto:true,handled:{x:'2026-12-24'},observedDay:'2026-12-24'}),
    JSON.stringify({version:1,selection:'moon',auto:true,handled:{moon:'2026-02-30'},observedDay:'2026-03-01'})]){
    const f=fixture('radio',bad),c=f.controller();assert.equal(c.current().state.selection,'radio');assert.equal(f.attempts(),0);
    c.check();assert.equal(f.map.get('festival'),'radio');assert.equal(decode(f.map.get(preference)).selection,'radio');
  }
  const raw='{"version":2,"selection":"future-theme","auto":false}',f=fixture('radio',raw),c=f.controller();
  assert.equal(c.current().status,'newer');c.check();c.select('folio');c.toggle(false);c.check();
  assert.equal(f.attempts(),0);assert.equal(f.map.get(preference),raw);
});

test('unknown read never overwrites a known preference; user choices replay on successful read, failed writes retry atomically',()=>{
  const f=fixture('auto'),c0=f.controller();c0.check();c0.select('off');
  const original=f.map.get(preference),n=f.attempts();
  f.failRead(true);const c=f.controller();assert.equal(c.current().status,'readError');
  c.check();c.select('cape');c.toggle(false);assert.equal(f.attempts(),n);
  assert.equal(f.map.get(preference),original);
  f.failRead(false);f.failWrite(true);
  let view=c.check();assert.equal(view.state.selection,'cape');assert.equal(view.state.auto,false);assert.equal(view.status,'writeError');assert.equal(f.map.get(preference),original);
  f.failWrite(false);f.failReply(true);view=c.check();assert.equal(view.status,'writeError');assert.equal(decode(f.map.get(preference)).selection,'cape');
  f.failReply(false);view=c.check();assert.equal(view.status,'saved');assert.equal(view.state.selection,'cape');assert.equal(view.state.auto,false);
  const cold=f.controller();assert.deepEqual(cold.current().state,view.state);
  assert.equal(f.map.get('festival'),'auto');
});

test('silent no-op persistence is detected; automation does not claim a save when storage is unavailable',()=>{
  let raw=null;
  const c=createFestivalController(key=>key==='festival'?'off':raw,()=>{},()=>at);
  assert.equal(c.check().status,'writeError');
  assert.equal(c.select('folio').status,'writeError');
  assert.equal(c.current().state.selection,'folio');
  assert.equal(raw,null);
});

test('gallery renders independent switch and ordinary appearance, with selected radio retained when auto is on',()=>{
  const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),ts=require('typescript'),fs=require('node:fs');
  const theme={dark:false,autoFestival:true,festivalMode:'off',festivalSaveStatus:'saved',ink:'#111111',muted:'#444444',accent:'#A23030',buttonInk:'#FFFFFF',soft:'#dddddd',line:'#bbbbbb',bottom:0,festival:null,scene:null};
  const host=type=>({children,accessibilityRole,accessibilityLabel,accessibilityState,...rest})=>React.createElement(type,{...(accessibilityRole?{role:accessibilityRole}:{}),...(accessibilityLabel?{'aria-label':accessibilityLabel}:{}),...(accessibilityState?.checked!==undefined?{'aria-checked':accessibilityState.checked}:{})},children);
  const View=host('div'),Label=host('span'),Pressable=host('button');
  const mocks={'./dictionary':{lookup:async()=>null},'./themeLetterPresentation':require('../src/themeLetterPresentation'),'react':React,'react-native':{Animated:{},StyleSheet:{create:x=>x,absoluteFill:{}},Platform:{OS:'web'},View,Pressable,useWindowDimensions:()=>({width:393,height:852,fontScale:1})},
    './PanelScroll':{PanelScroll:View},'react-native-svg':{__esModule:true,default:View,Path:View},'./Festival':{FestivalScene:()=>null},'./FestivalStamp':{FestivalStamp:()=>null},
    './GalleryBackdrop':{GalleryBackdrop:()=>null},
    './SceneGallery':{GalleryTabs:()=>null,SceneGallery:()=>React.createElement('span',null,'scene collection')},'./festivalPolicy':require('../src/festivalPolicy'),'./festivalEditions':require('../src/festivalEditions'),
    './PixelSurface':{PixelSurface:()=>null},'./PixelKey':{PixelKey:()=>null},'./ui':{Glass:View,Glyph:()=>null,IconButton:()=>null,Label,useTheme:()=>theme,feedback:()=>{},pressedText:{}},
    './festivalLetters':{},'./exampleWords':{},'./model':{},'./useLetterPager':{},'./pronunciation':{},'./seasonal':{}};
  const code=ts.transpileModule(fs.readFileSync(require.resolve('../src/FestivalPicker.js'),'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
  const out={};new Function('require','exports',code)(name=>mocks[name]||(name==='./controlSpacing'?require('../src/controlSpacing'):require(name)),out);
  const html=renderToStaticMarkup(React.createElement(out.FestivalPicker,{onClose:()=>{},onPlay:()=>{},memo:{tab:'play'}}));
  assert.match(html,/role="switch" aria-label="节日自动切换" aria-checked="true"/);
  assert.match(html,/role="radio" aria-label="常规外观" aria-checked="true"/);
  assert.doesNotMatch(html,/role="radio"[^>]*随节日自动切换/);
  assert.match(html,/保留手选主题，下一新节日再切换/);
  theme.festivalSaveStatus='writeError';
  assert.match(renderToStaticMarkup(React.createElement(out.FestivalPicker,{memo:{tab:'play'}})),/主题设置暂未保存/);
});

test('actual theme hook catches foreground and local date rollover without polling background or forcing the same occurrence',t=>{
  const ts=require('typescript'),fs=require('node:fs');
  let now=day(2026,12,24),cursor=0,interval=null,lifecycle=null,cleanup=null,mount=null;
  const slots=[],f=fixture('off');
  const React={__esModule:true,default:{createContext:r=>({initial:r})},
    useState:init=>{const i=cursor++;if(!Object.hasOwn(slots,i))slots[i]=typeof init==='function'?init():init;
      return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value;}];},
    useEffect:fn=>{if(!cleanup)mount=fn;}};
  const app={currentState:'active',addEventListener:(event,fn)=>{assert.equal(event,'change');lifecycle=fn;return {remove:()=>{lifecycle=null;}};}};
  t.mock.method(Date,'now',()=>now.getTime());
  t.mock.method(globalThis,'setInterval',(fn,ms)=>{assert.equal(ms,60000);interval=fn;return 1;});
  t.mock.method(globalThis,'clearInterval',()=>{interval=null;});
  const mocks={'react':React,'react-native':{AppState:app,StyleSheet:{},View:()=>null},
    './sceneCatalog':require('../src/sceneCatalog'),'./festivalPolicy':require('../src/festivalPolicy'),
    './festivalSelection':require('../src/festivalSelection'),'./Festival':{},'./FestivalParticles':{},
    './preferences':{readPreference:f.read,writePreference:f.write}};
  const code=ts.transpileModule(fs.readFileSync(require.resolve('../src/seasonal.js'),'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
  const out={};new Function('require','exports',code)(name=>mocks[name]||(name==='./controlSpacing'?require('../src/controlSpacing'):require(name)),out);
  const render=()=>{cursor=0;return out.useFestival(false);};
  let view=render();assert.equal(view.festivalMode,'off');assert.equal(view.autoFestival,false);cleanup=mount();
  view=render();view.setAutoFestival(true);view=render();assert.equal(view.festivalMode,'off');assert.equal(view.autoFestival,true);
  now=day(2026,12,31);app.currentState='background';interval();view=render();assert.equal(view.festivalMode,'off');
  app.currentState='active';lifecycle('active');view=render();assert.equal(view.festivalMode,'newyear');
  view.setFestival('folio');now=day(2027,1,1);interval();view=render();
  assert.equal(view.festivalMode,'folio');assert.equal(view.autoFestival,true);
  assert.equal(decode(f.map.get(preference)).selection,'folio');
  cleanup();assert.equal(interval,null);assert.equal(lifecycle,null);
});

test('automatic mode records ordinary foreground days and never switches to a missed holiday after a time-zone rollback',()=>{
  const f=fixture('auto'),ordinary=day(2027,1,2),previousHoliday=day(2027,1,1);
  const c=createFestivalController(f.read,f.write,()=>ordinary);
  assert.equal(c.check(ordinary).state.selection,'off');
  assert.equal(c.current().state.observedDay,'2027-01-02');
  const writes=f.attempts();
  assert.equal(c.check(previousHoliday).state.selection,'off');
  assert.equal(f.attempts(),writes);
  const reopened=createFestivalController(f.read,f.write,()=>previousHoliday);
  assert.equal(reopened.check().state.selection,'off');
  assert.equal(f.attempts(),writes);
  assert.equal(reopened.check(day(2027,2,6)).state.selection,'spring');
});

test('recovering an unreadable preference replays manual intent on its original local occurrence, then observes the next holiday',()=>{
  const f=fixture('auto');f.failRead(true);
  const c=f.controller();
  assert.equal(c.current().status,'readError');
  assert.equal(c.select('folio',at).state.selection,'folio');
  assert.equal(c.check(day(2026,12,31)).state.selection,'newyear');
  f.failRead(false);
  const recovered=c.check(day(2026,12,31));
  assert.equal(recovered.state.selection,'newyear');
  assert.deepEqual(recovered.state.handled,{newyear:'2026-12-31',christmas:'2026-12-24'});
  assert.equal(recovered.status,'saved');
  assert.equal(f.controller().check(day(2027,1,1)).state.selection,'newyear');
});

test('an already-open older controller never replaces a newly written future theme schema',()=>{
  const f=fixture('off'),c=f.controller();
  c.check();
  const future='{"version":2,"different":"future"}';
  f.map.set(preference,future);
  const count=f.attempts();
  assert.equal(c.select('cape').status,'newer');
  assert.equal(f.map.get(preference),future);
  c.check(day(2026,12,31));
  assert.equal(f.attempts(),count);
  assert.equal(f.map.get(preference),future);
});
