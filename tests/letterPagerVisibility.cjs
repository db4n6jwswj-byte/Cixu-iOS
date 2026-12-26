'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs');
function fixture(){
  const slots=[],log=[];let index=0,turns=0;
  const memo=(f,deps)=>{const i=index++;if(!slots[i]||deps.some((v,k)=>v!==slots[i].deps[k]))slots[i]={deps,value:f()};return slots[i].value;};
  const react={useRef:init=>{const i=index++;return slots[i]??(slots[i]={current:init});},
    useState:init=>{const i=index++;if(!Object.hasOwn(slots,i))slots[i]=typeof init==='function'?init():init;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;}];},
    useMemo:memo,useLayoutEffect:(f,deps)=>{const i=index++;const old=slots[i];if(!old||deps.some((v,k)=>v!==old.deps[k])){old?.cleanup?.();slots[i]={deps,cleanup:f()};}}};
  class Value{stopAnimation(){log.push(['stop']);}setValue(v){log.push(['value',v]);}}
  const native={Animated:{Value,timing:(_,config)=>({start:()=>log.push(['animate',config.duration])})},Easing:{out:x=>x,cubic:v=>v},PanResponder:{create:obj=>({panHandlers:obj})},Platform:{OS:'ios'}};
  const swipe={pageTouch:()=>({capture:()=>30,flick:()=>0,offset:0}),newSwipe:()=>({armed:1}),trackSwipe:(drag,dx)=>{drag.dx=dx;},distance:()=>30,liftDistance:(_,dx)=>dx};
  const code=ts.transpileModule(fs.readFileSync(require.resolve('../src/useLetterPager.js'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  const out={};new Function('require','exports',code)(name=>({'react':react,'react-native':native,'./pageSwipe':swipe}[name]),out);
  const render=(active,reader=false,lessMotion=false)=>{index=0;return out.useLetterPager({active,reader,lessMotion},()=>turns++);};
  const event={nativeEvent:{timestamp:100,touches:[{}]}},g={numberActiveTouches:1,vx:0};
  const drag=page=>{page.handlers.onStartShouldSetPanResponderCapture(event,g);assert(page.handlers.onMoveShouldSetPanResponderCapture(event,g));page.handlers.onPanResponderGrant(event,g);};
  return {render,event,g,drag,log,turns:()=>turns};
}
test('actual pager does not animate or act upon a stale touch after its home is hidden',()=>{
  const f=fixture();let p=f.render(true);p.measure(200);p=f.render(true);f.drag(p);
  assert(f.log.some(e=>e[0]==='value'&&e[1]===30));
  const old=p;f.render(false);f.log.length=0;old.handlers.onPanResponderTerminate();old.handlers.onPanResponderGrant(f.event,f.g);
  let taps=0;old.tap(()=>taps++)({nativeEvent:{}});
  assert.equal(taps,0);assert(!f.log.some(e=>e[0]==='animate'||e[0]==='value'&&e[1]!==0));assert.equal(f.turns(),0);
  p=f.render(true);f.drag(p);p.handlers.onPanResponderRelease(f.event);
  assert.equal(f.turns(),1);p=f.render(true);assert(f.log.some(e=>e[0]==='animate'));
  const reader=f.render(true,true);reader.tap(()=>taps++)({nativeEvent:{}});
  assert.equal(taps,1,'reader keeps stationary accessibility action');
});
