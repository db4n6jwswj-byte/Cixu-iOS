const {test}=require('node:test');
const assert=require('node:assert/strict'),React=require('react'),ts=require('typescript'),fs=require('fs'),path=require('path');
let ix=0,slots=[];
const hook={...React,useState(init){let i=ix++;if(!(i in slots))slots[i]=typeof init==='function'?init():init;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v}]},useRef(init){let i=ix++;if(!(i in slots))slots[i]={current:init};return slots[i]},useEffect(){},useMemo:f=>f()};
const noop=()=>{};
const prefs=new Map();let failLedger=false;
const preference={readPreference:k=>prefs.get(k),writePreference(k,v){if(k==='studioErrors'&&failLedger)throw Error('temporary failed storage');prefs.set(k,v);}};
const mocks={'react':hook,'react-native':{Keyboard:{dismiss(){}},KeyboardAvoidingView:'keyboard',Platform:{OS:'ios',select:o=>o.ios},Pressable:'press',StyleSheet:{create:x=>x},TextInput:'input',View:'view',useWindowDimensions:()=>({width:390,height:844,fontScale:1})},'react-native-svg':{},'./PanelScroll':{PanelScroll:'scroll'},'./PracticeMark':{},'./PixelKey':{},'./ui':{useTheme:()=>({bottom:28}),Action:'action',Label:'label',WithAccent:'accent'},'./preferences':preference,'./feedback':{feedback:noop},'./pronunciation':{stopVoice:noop},'./PhrasePractice':{},'./StudyReading':{},'./StudioStage':{StudioStage:'stage',StudioLight:'light',StudioObject:'object',studioInk:()=> '#aaa'},'./PracticePage':{PracticePage:'page'}};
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
