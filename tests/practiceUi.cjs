const {test}=require('node:test');
const assert=require('node:assert/strict'),React=require('react'),ts=require('typescript'),fs=require('fs'),path=require('path');
let ix=0,slots=[];
const hook={...React,useState(init){let i=ix++;const owner=slots;if(!(i in owner))owner[i]=typeof init==='function'?init():init;return [owner[i],v=>{owner[i]=typeof v==='function'?v(owner[i]):v}]},useRef(init){let i=ix++;if(!(i in slots))slots[i]={current:init};return slots[i]},useEffect(){},useMemo(f,deps){const i=ix++,old=slots[i];if(!old||!deps||!old.deps||deps.some((v,j)=>!Object.is(v,old.deps[j])))slots[i]={deps,value:f()};return slots[i].value;}};
const noop=()=>{};
const prefs=new Map();let failLedger=false;
const preference={readPreference:k=>prefs.get(k),writePreference(k,v){if(k==='studioErrors'&&failLedger)throw Error('temporary failed storage');prefs.set(k,v);}};
const actualDesk=require('../src/practiceDesk');let sourcesCalls=0;
const mocks={'./practiceDesk':{...actualDesk,sources(...args){sourcesCalls++;return actualDesk.sources(...args);}},'react':hook,'react-native':{Keyboard:{dismiss(){}},KeyboardAvoidingView:'keyboard',Platform:{OS:'ios',select:o=>o.ios},Pressable:'press',StyleSheet:{create:x=>x},TextInput:'input',View:'view',useWindowDimensions:()=>({width:390,height:844,fontScale:1})},'react-native-svg':{},'./PanelScroll':{PanelScroll:'scroll'},'./PracticeMark':{},'./PixelKey':{},'./ui':{useTheme:()=>({bottom:28}),Action:'action',Label:'label',WithAccent:'accent'},'./preferences':preference,'./feedback':{feedback:noop},'./pronunciation':{stopVoice:noop},'./PhrasePractice':{},'./StudyReading':{},'./StudioStage':{StudioStage:'stage',StudioLight:'light',StudioObject:'object',studioInk:()=> '#aaa'},'./PracticePage':{PracticePage:'page'}};
const source=fs.readFileSync('src/Studio.js','utf8')+'\nexport {Run, AnswerField};';
const code=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const out={};new Function('require','exports',code)(n=>mocks[n]||require(n.startsWith('./')?path.resolve('src',n):n),out);
function all(el,type,result=[]){if(!el||typeof el!=='object')return result;if(Array.isArray(el)){for(const e of el)all(e,type,result);return result;}if(el.type===type)result.push(el);return all(el.props?.children,type,result);}
function findLabel(el,want){if(!el||typeof el!=='object')return;if(Array.isArray(el))return el.map(e=>findLabel(e,want)).find(Boolean);return el.props?.label===want?el:findLabel(el.props?.children,want);}
function staleInput(){
  ix=0;slots=[];
  const session={mode:'dictation',questions:[{card:{id:'x',word:'apple'},answer:'apple',line:'',translation:'',prompt:'',mode:'dictation'}],pos:0,trials:[],result:null,typed:'appl',run:1};
  let grades=[];
  let tree=out.Run({session,onSpeak:async()=>{},onBack:noop,onFinish:noop,onDetail:noop,record:(c,ok)=>grades.push(ok),color:'#aaa',showTwister:noop,warning:'',onSessionChange:()=>true});
  let p=all(tree,out.AnswerField)[0].props;
  p.onChangeText('apple');p.onSubmitEditing({nativeEvent:{text:'apple'}});p.onSubmitEditing({nativeEvent:{text:'apple'}});
  const result={result:session.result,storedTyped:session.typed,grades};
  console.log('same-render input and submit',result);
  return result;
}
function ledgerRecovery(){
  failLedger=true;prefs.clear();
  const state=require(path.resolve('src/model')).initialState(), word=state.cards[0];
  let studioSlots=[],runSlots=[],memo={source:'library',mode:'dictation',pool:'selection',ids:[word.id],filterName:'selection'};
  const props={state,memo,onClose:noop,onSpeak:async()=>{},onDetail:noop,onOpen:noop};
  function renderStudio(){ix=0;slots=studioSlots;return out.Studio(props)}
  function renderRun(node){ix=0;slots=runSlots;return out.Run(node.props)}
  const first=all(renderStudio(),'stage')[0];assert.equal(first.props.count,1);first.props.start();
  let run=all(renderStudio(),out.Run)[0];let runTree=renderRun(run);findLabel(runTree,'看答案').props.press();
  const before=JSON.parse(prefs.get('studio-session-v1'));
  assert.equal(before.session.result.ok,false);
  const beforeLedger=prefs.get('studioErrors');
  failLedger=false;studioSlots=[];runSlots=[];props.memo={source:'library',mode:'dictation',pool:'selection',ids:[word.id],filterName:'selection'};
  let tree=renderStudio();all(tree,'action').find(el=>el.props.title==='继续本轮').props.onPress();
  tree=renderStudio();run=all(tree,out.Run)[0];runTree=renderRun(run);
  all(runTree,'action').find(el=>el.props.title==='完成本轮').props.onPress();
  const result={word:word.word,position:JSON.parse(prefs.get('studio-session-v1')).session.pos,beforeLedger,afterLedger:prefs.get('studioErrors')};
  console.log('practice ledger failed-write/restart',result);return result;
}
test('input and submit in the same render uses native submitted text, not stale hook state',()=>{
  const input=staleInput();assert.equal(input.result.ok,true);assert.equal(input.result.value,'apple');assert.equal(input.storedTyped,'apple');assert.deepEqual(input.grades,[true]);
});
test('practice-only wrong answer ledger is recovered after its secondary storage write fails',()=>{
  const ledger=ledgerRecovery();assert.equal(ledger.position,1);assert.ok(ledger.afterLedger&&JSON.parse(ledger.afterLedger).some(x=>x.endsWith('\t'+ledger.word)));
});


test('a malformed unrepairable secondary ledger does not trap the completed full-screen page',()=>{
 prefs.clear();prefs.set('studioErrors','{invalid stale raw');failLedger=false;
 const state=require('../src/model').initialState(),word=state.cards[0];
 let studioSlots=[],runSlots=[],closed=0;
 const props={state,memo:{source:'library',mode:'dictation',pool:'selection',ids:[word.id]},onClose:()=>closed++,onSpeak:async()=>{},onDetail:noop,onOpen:noop};
 const studio=()=>{ix=0;slots=studioSlots;return out.Studio(props);};
 const run=()=>{const node=all(studio(),out.Run)[0];ix=0;slots=runSlots;return out.Run(node.props);};
 all(studio(),'stage')[0].props.start();let page=run();findLabel(page,'看答案').props.press();
 page=run(); // Wait-free test uses the saved gate timestamp from the actual Run.
 const date=Date.now;try{Date.now=()=>date()+1000;all(page,'action').find(el=>el.props.title==='完成本轮').props.onPress();}finally{Date.now=date;}
 page=run();all(page,'action').find(el=>el.props.title==='返回词库').props.onPress();
 assert.equal(all(studio(),'page')[0].props.visible,false);
 assert.equal(closed,0);assert.equal(prefs.get('studioErrors'),'{invalid stale raw');assert.ok(prefs.get('studio-session-v1'));
});

test('ordinary answers on a full-screen exercise do not rebuild the hidden setup sources',()=>{
 prefs.clear();failLedger=false;sourcesCalls=0;
 const state=require('../src/model').initialState(),word=state.cards[0];
 let studioSlots=[],runSlots=[];
 const props={state,memo:{source:'library',mode:'dictation',pool:'selection',ids:[word.id]},onClose:noop,onSpeak:async()=>{},onDetail:noop,onOpen:noop};
 const studio=()=>{ix=0;slots=studioSlots;return out.Studio(props);};
 all(studio(),'stage')[0].props.start();const node=all(studio(),out.Run)[0];const initial=sourcesCalls;
 ix=0;slots=runSlots;let page=out.Run(node.props);findLabel(page,'看答案').props.press();
 studio();assert.equal(sourcesCalls,initial);
});


test('a closing practice page cannot be reopened before its native dismissal callback',()=>{
 prefs.clear();failLedger=false;
 const state=require('../src/model').initialState(),word=state.cards[0];let studioSlots=[];
 const props={state,memo:{source:'library',mode:'dictation',pool:'selection',ids:[word.id]},onClose:noop,onSpeak:async()=>{},onDetail:noop,onOpen:noop};
 const studio=()=>{ix=0;slots=studioSlots;return out.Studio(props);};
 all(studio(),'stage')[0].props.start();let tree=studio();const page=all(tree,'page')[0];assert.equal(page.props.visible,true);
 page.props.onBack();tree=studio();assert.equal(all(tree,'page')[0].props.visible,false);
 all(tree,'action').find(el=>el.props.title==='继续本轮').props.onPress();assert.equal(all(studio(),'page')[0].props.visible,false);
 all(studio(),'page')[0].props.onDismiss();tree=studio();all(tree,'action').find(el=>el.props.title==='继续本轮').props.onPress();assert.equal(all(studio(),'page')[0].props.visible,true);
});

test('a touch-end bubbling from a nested exercise cannot dismiss the sheet with a stale touch origin',()=>{
  const js=ts.transpileModule(fs.readFileSync('src/CardReading.js','utf8'),{compilerOptions:{
    jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,
  }}).outputText;
  const mock={...mocks,react:{...hook,useLayoutEffect:noop},'expo-blur':{},
    'react-native':{...mocks['react-native'],Platform:{OS:'web'},Animated:{View:'animated',Value:class{setValue(){}}},
      PanResponder:{create:panHandlers=>({panHandlers})}}};
  const loaded={};new Function('require','exports',js)(n=>mock[n]||require(n.startsWith('./')?path.resolve('src',n):n),loaded);
  slots=[];ix=0;
  let left=0;
  const el=loaded.CardPanel({inline:true,type:'studio',t:{lessMotion:true,top:0},open:true,locked:false,onLeave:()=>left++});
  const touch=(pageY,timestamp,end=false)=>{
    const point={pageX:160,pageY,identifier:1};
    return {nativeEvent:{...point,timestamp,touches:end?[]:[point],changedTouches:[point]}};
  };
  const begin=(y,t)=>el.props.onStartShouldSetPanResponderCapture(touch(y,t),{numberActiveTouches:1});
  const end=(y,t)=>el.props.onTouchEnd(touch(y,t,true));
  begin(310,50);end(310,120);
  end(580,700); // tapping submit in the presented full-screen modal
  assert.equal(left,0);
  begin(340,750);el.props.onTouchCancel();end(540,850);assert.equal(left,0);
  begin(340,920);end(526,1070);assert.equal(left,1); // genuine coalesced downward flick
});
