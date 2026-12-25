'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),React=require('react');
const {festivals}=require('../src/festivalPolicy'),{scenes,scenePalette}=require('../src/sceneCatalog');
const {palette}=require('../src/appearance'),{panelPalette,pixelColors,contrast}=require('../src/glassPalette');
const {themeMotion,movingAllowed,festivalRecipes,sceneRecipes}=require('../src/themeMotion'),{pixelMark}=require('../src/pixelMarks');
test('all existing 26 festivals and six scenes keep original palette and readable solid interior depth, with restrained motion profiles',()=>{
 const seen=new Set();
 for(const dark of [false,true])for(const theme of [{},...festivals.map(festival=>({festival,...festival[dark?'dark':'light']})),...scenes.map(scene=>({scene,...scenePalette(scene,dark)}))]){
  const t={...palette(dark),...theme,dark};Object.assign(t,panelPalette(t,dark?'#416398':'#afccfb'));
  const r=themeMotion(t);seen.add(r);
  assert(r.press>=55&&r.press<=85);assert(r.release>=150&&r.release<=215);assert(r.finish>=280&&r.finish<=340);assert(r.shift<=9);
  assert(['leading','trailing','center','flow'].includes(r.facet));
  assert(movingAllowed(t,true));assert(!movingAllowed(t,false));assert(!movingAllowed({...t,lessMotion:true},true));assert(!movingAllowed({...t,reader:true},true));
  for(const [tone,ink] of [['action',t.buttonInk],['control',t.ink]]){
   const bands=pixelColors(t,tone);
   for(const key of ['face','high','gleam','shade','edge'])assert.match(bands[key],/^#[\da-f]{6}$/i);
   for(const key of ['face','high','gleam','shade'])assert(contrast(bands[key],ink)>=4.5);
   assert.notEqual(bands.face,bands.edge);
  }
 }
 assert(seen.size===33,'distinct recipe for all 32 themes and default');
 const {actors,foregroundFor}=require('../src/festivalActors');
 assert.deepEqual(Object.keys(festivalRecipes).sort(),festivals.map(f=>f.id).sort());
 assert.deepEqual(Object.keys(sceneRecipes).sort(),scenes.map(s=>s.id).sort());
 for(const f of festivals){const r=festivalRecipes[f.id];assert(actors[r.actor],f.id);assert(foregroundFor(f.id,{x:0,y:0,unit:1,unitY:1},[0,.5,1]).some(a=>a.kind===r.actor),f.id);assert(r.cue>=.75&&r.cue<=1);}
 assert.deepEqual(pixelMark('square.grid.2x2'),pixelMark('app'));
 assert(pixelMark('app')[0].length>80);
});
const root=path.resolve(__dirname,'..');
function fixture(){
 let hookSlots=[],index=0,active=true,calls=[],pending=[],valueSets=[];
 const hook={...React,memo:f=>f,useContext:()=>active,useRef(v){const i=index++;return hookSlots[i]??(hookSlots[i]={current:v});},useState(v){const i=index++;if(!(i in hookSlots))hookSlots[i]=typeof v==='function'?v():v;return [hookSlots[i],next=>{hookSlots[i]=next}];},useMemo:f=>f(),useEffect(fn,deps){const i=index++;const last=hookSlots[i];if(!last||deps.some((v,k)=>v!==last.deps[k])){last?.clean?.();hookSlots[i]={deps,clean:fn()};}}};
 class Value{constructor(n){this.n=n;}setValue(n){this.n=n;valueSets.push(n);}stopAnimation(){calls.push('stop-value');}interpolate(cfg){return cfg;}}
 const rn={Animated:{Value,View:'animated',multiply:(a,b)=>({a,b}),timing:(amount,cfg)=>({start(cb){calls.push(cfg);pending.push(()=>cb?.({finished:true}));},stop(){calls.push('stop-timing');}})},Easing:{out:v=>v,cubic:'cubic',quad:'quad'},Platform:{OS:'ios'},Pressable:'press'};
 const mocks={react:hook,'react-native':rn,'./PixelSurface':{PixelSurface:'surface'},'./feedback':{keyDown:()=>({}),pressKey:fn=>fn()},'./MotionVisibility':{MotionVisibilityContext:{}},'./themeMotion':require('../src/themeMotion')};
 const code=ts.transpileModule(fs.readFileSync(path.join(root,'src/PixelKey.js'),'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const out={};new Function('require','exports',code)(n=>mocks[n]||require(n),out);
 return {render(props){index=0;return out.PixelKey(props);},hide(){active=false;},show(){active=true;},calls,pending,valueSets};
}
test('actual PixelKey surface has one hit target, theme timing, stale completion cancellation, static reduced feedback, and no action while obscured',()=>{
 const f=fixture();let accepted=0;
 const props={t:{festival:{id:'moon'},dark:false},label:'学习',onPress:()=>accepted++,tone:'action',children:React.createElement('label')};
 let ui=f.render(props);assert.equal(ui.type,'press');assert.deepEqual(ui.props.accessibilityState,{disabled:false});
 const [,cap]=ui.props.children;assert.equal(cap.props.pointerEvents,'none');assert.equal(cap.props.children[0].type,'surface');assert.equal(cap.props.children[1].type,'label');
 ui.props.onPressIn();assert(f.calls.some(x=>x.toValue===1&&x.duration===themeMotion(props.t).press));
 const old=f.pending.shift();f.hide();ui=f.render(props);old();ui.props.onPress();assert.equal(accepted,0);
 assert.equal(f.valueSets.at(-1),0);f.show();ui=f.render(props);ui.props.onPressIn();ui.props.onPress();assert.equal(accepted,1);f.pending.shift()?.();
 const reduced={...props,t:{...props.t,lessMotion:true}};ui=f.render(reduced);const before=f.calls.filter(x=>x.toValue===1).length;
 ui.props.onPressIn();assert.equal(f.calls.filter(x=>x.toValue===1).length,before);assert.equal(f.valueSets.at(-1),1);ui.props.onPressOut();assert.equal(f.valueSets.at(-1),0);
 assert.equal(accepted,1);
});
