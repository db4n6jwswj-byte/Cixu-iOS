const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const React=require('react');
const root=path.resolve(__dirname,'..');
function harness(){
 let values=[],effects=[],i=0,j=0,starts=[],stops=0;
 const hooks={...React,useRef(initial){const at=i++;return values[at]??(values[at]={current:initial});},
 useEffect(run,deps){const at=j++,before=effects[at];if(!before||deps.some((v,k)=>!Object.is(v,before.deps[k]))){before?.clean?.();effects[at]={deps,clean:run()};}}};
 class Value{constructor(v){this.v=v;}setValue(v){this.v=v;}stopAnimation(){stops++;}interpolate(config){return config;}}
 const Animated={Value,View:'animated-view',timing:(v,c)=>c,
 sequence:steps=>({start(){starts.push(steps);},stop(){stops++;}})};
 const code=ts.transpileModule(fs.readFileSync(path.join(root,'src/SceneMotion.js'),'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
 const out={};new Function('require','exports',code)(n=>n==='react'?hooks:n==='react-native'?{Animated,Easing:{out:f=>f,cubic:x=>x},Platform:{OS:'ios'}}:n==='./seasonal'?{FestivalMotionContext:React.createContext(false)}:require(n),out);
 return {out,starts,stops:()=>stops,render(props){i=0;j=0;return out.SceneResponse({...props,children:'preserved'});}};
}
test('six scene response profiles differ and have restrained, finite motion',()=>{
 const {out}=harness();
 const profiles=['radio','stars','press','cape','folio','verdantia'].map(out.scenePulseProfile);
 assert.equal(new Set(profiles.map(JSON.stringify)).size,6);
 for(const p of profiles){assert(p.duration>=150&&p.duration<=350);assert(Math.abs(p.x)<=3&&Math.abs(p.y)<=2);assert(p.scale>=.97&&p.scale<=1.04);assert(p.opacity>=.7);}
});
test('real SceneResponse triggers only a changed visible event; interruption, hidden and resume never replay',()=>{
 const h=harness(),props={id:'radio',event:0,enabled:true};
 const initial=h.render(props);assert.equal(initial.props.children,'preserved');assert.equal(h.starts.length,0);
 h.render({...props,event:1});assert.equal(h.starts.length,1);
 assert(h.starts[0].every(s=>s.useNativeDriver&&s.isInteraction===false));
 h.render({...props,event:1});assert.equal(h.starts.length,1);
 const before=h.stops();h.render({...props,event:2});assert.equal(h.starts.length,2);assert(h.stops()>before);
 h.render({...props,event:3,enabled:false});assert.equal(h.starts.length,2);
 h.render({...props,event:4,enabled:true});assert.equal(h.starts.length,2);
 h.render({...props,event:5,enabled:true});assert.equal(h.starts.length,3);
});
test('theme homes place existing main action before decorative stretch and preserve independent practice routes',()=>{
 const file=f=>fs.readFileSync(path.join(root,'src',f),'utf8');
 const i=file('InteractiveHome.js'),radio=i.slice(i.indexOf('function RadioHome'),i.indexOf('function Orbital')),stars=i.slice(i.indexOf('function StarHome'),i.indexOf('function PressHome')),press=i.slice(i.indexOf('function PressHome'),i.indexOf('const layouts'));
 assert(radio.indexOf('<Launch')<radio.indexOf('<Pressable {...play}'));assert(stars.indexOf('<Launch')<stars.indexOf('<Pressable {...play}'));assert(press.indexOf('<Launch')<press.indexOf('<Pressable {...play}'));
 for(const [f,art] of [['StillHome.js','{hero}'],['VerdantiaHome.js','<Street']]){
 const s=file(f);assert(s.indexOf('<PracticeAdjacent')<s.lastIndexOf(art));assert.match(s,/practicePosition/);}
});

