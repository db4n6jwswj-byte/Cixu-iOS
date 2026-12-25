'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {learningSettingSpec,settingInputLabel,lastGroupFill}=require('../src/learningSettingPresentation');
test('daily goal, group size and retention each have their own visible/accessible range and unit',()=>{
 for(const [key,limits,unit,label] of [['goal',[1,200],'个新词','每日新词上限'],['groupSize',[5,100],'个词','每组词数'],['retention',[70,99],'%','目标记忆保持率']]){
  const spec=learningSettingSpec(key);assert.deepEqual(spec.limits,limits);assert.equal(spec.unit,unit);assert.equal(spec.label,label);
  assert.ok(spec.presets.every(n=>n>=limits[0]&&n<=limits[1]));
 }
 assert.equal(settingInputLabel('groupSize',100),'每组 100 个词');assert.equal(settingInputLabel('retention',90),'90%');
 assert.equal(lastGroupFill(10,10),5);assert.equal(lastGroupFill(12,10),1);assert.equal(lastGroupFill(17,10),4);assert.equal(lastGroupFill(0,10),0);
 for(const file of ['FormControls.js','FormControls.ios.js','Sheets.js'])assert.match(fs.readFileSync(require.resolve('../src/'+file),'utf8'),/learningSettingPresentation/);
});

const React=require('react'),ts=require('typescript'),path=require('path');
const root=path.resolve(__dirname,'..'),spec=require(path.resolve(root,'src/learningSettingPresentation.js'));
let width=390,fontScale=1;
const hooks={...React,useState:n=>[typeof n==='function'?n():n,()=>{}],useRef:current=>({current})};
const components=['Button','DisclosureGroup','Form','Host','HStack','Image','Label','Link','Menu','NavigationStack','Picker','Rectangle','Section','Spacer','Stepper','Text','TextField','Toolbar','ToolbarItem','VStack'];
const swift=Object.fromEntries(components.map(name=>[name,name]));swift.useNativeState=value=>({value,set(next){this.value=next;}});
const modifiers=new Proxy({Animation:{smooth:x=>x},shapes:{rectangle:()=> 'rect'}},{get:(obj,key)=>obj[key]||((...args)=>({key,args}))});
const theme={ink:'#123456',muted:'#789',accent:'#def',dark:false,lessMotion:true};
const mocks={'react':hooks,'react-native':{useWindowDimensions:()=>({width,fontScale})},'expo-glass-effect':{isLiquidGlassAvailable:()=>true},'./Symbols.ios':{SwiftMark:'mark'},'./typeStyle.ios':{typeStyle:(_t,s)=>s,titleFace:()=> 'pixel'},'./rowStyle.ios':{},'@expo/ui/swift-ui':swift,'@expo/ui/swift-ui/modifiers':modifiers,'./ui':{useTheme:()=>theme},'./feedback':{feedback:()=>{}},'./modelCapabilities':{}};
const code=ts.transpileModule(fs.readFileSync(path.resolve(root,'src/FormControls.ios.js'),'utf8')+'\nexport {LastGroup};',{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const out={};new Function('require','exports',code)(n=>mocks[n]||require(n.startsWith('./')?path.resolve(root,'src',n):n),out);
function all(el,type,arr=[]){if(!el||typeof el!=='object')return arr;if(Array.isArray(el)){el.forEach(v=>all(v,type,arr));return arr}if(el.type===type)arr.push(el);all(el.props?.children,type,arr);return arr;}
const prop=(el,k)=>el.props.modifiers.find(m=>m?.key===k)?.args[0];
test('actual native setting component renders correct range, units, stepper and accessibility at compact and normal widths',()=>{
for(const size of [[390,1],[320,1.6]]){
 [width,fontScale]=size;
 for(const [setting,value,valid,groupSize] of [['groupSize','100',true,10],['groupSize','101',false,10],['retention','90',true,10],['retention','69',false,10],['goal','16',true,10]]){
 const s=spec.learningSettingSpec(setting),changes=[];
 const tree=out.GoalInput({value,onChange:v=>changes.push(v),presets:s.presets,breakdown:setting==='goal'?'2组，最后一组6词':'',setting,valid,groupSize});
 const step=all(tree,'Stepper')[0],field=all(tree,'TextField')[0],picker=all(tree,'Picker')[0];
 const units=all(tree,'Text').map(e=>e.props.children);
 assert.equal(step.props.min,s.limits[0]);assert.equal(step.props.max,s.limits[1]);assert.equal(prop(field,'accessibilityLabel'),s.label);
 assert.equal(prop(field,'foregroundStyle'),valid?theme.ink:'#ac3027');assert.ok(units.includes(s.unit));
 assert.equal(prop(step,'accessibilityLabel'),'调整'+s.label);assert.equal(prop(picker,'accessibilityLabel'),'选择'+s.label);
 assert.equal(prop(step,'accessibilityValue'),valid?spec.settingInputLabel(setting,Number(value)):'可输入 '+s.limits[0]+' 到 '+s.limits[1]+' 之间的整数');
 for(const child of all(picker,'Text'))if(child.props.children!=='自定')assert.equal(prop(child,'accessibilityLabel'),spec.settingInputLabel(setting,Number(child.props.children)));
 step.props.onValueChange(s.limits[0]-1);assert.equal(changes.length,0);step.props.onValueChange(s.limits[1]);assert.equal(changes[0],String(s.limits[1]));
 const last=all(tree,out.LastGroup);
 if(setting==='goal'&&width>=340&&fontScale<=1.3){
  assert.equal(last.length,1);const rectangles=all(out.LastGroup(last[0].props),'Rectangle');
  const opacities=rectangles.map(e=>prop(e,'opacity'));assert.equal(opacities.filter(o=>o===1).length,spec.lastGroupFill(Number(value),groupSize));assert.equal(spec.lastGroupFill(16,10),3);
 }else assert.equal(last.length,0);
 assert.equal(step.props.value,Math.max(s.limits[0],Math.min(s.limits[1],Number(value))));
 }
}

});
