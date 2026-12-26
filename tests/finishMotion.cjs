'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {finishRowMotion}=require('../src/finishMotion');
test('summary stagger has valid RN interpolation input for all allowed group sizes',()=>{
 for(const count of [1,5,10,13,25,50,100]){
  let prior=0;
  for(let index=0;index<count;index++){
   const {start,offset}=finishRowMotion(index,count);
   assert.ok(start>prior&&start<1);assert.ok(offset>=7&&offset<=24);prior=start;
  }
 }
 assert.deepEqual(finishRowMotion(1,5),{start:.11000000000000001,offset:9});
});

const React=require('react'),ts=require('typescript'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const rnText=fs.readFileSync(require.resolve('react-native/Libraries/Animated/nodes/AnimatedInterpolation.js'),'utf8');
const match=rnText.match(/function checkValidInputRange\(arr: ReadonlyArray<number>\) \{[\s\S]*?\n\}/);assert(match);
const validate=new Function('invariant',match[0].replace('arr: ReadonlyArray<number>','arr')+';return checkValidInputRange')((condition,message)=>{if(!condition)throw Error(message)});
const hooks={...React,useContext:()=>true,useState:init=>[typeof init==='function'?init():init,()=>{}],useRef:current=>({current}),useLayoutEffect(){}};
let interp=0;
const rn={Animated:{Value:class{interpolate(config){validate(config.inputRange);interp++;return 0;}},View:'animated'},Easing:{},KeyboardAvoidingView:'keyboard',Platform:{OS:'ios'},Pressable:'press',ScrollView:'scroll',StyleSheet:{create:x=>x},Text:'text',TextInput:'input',View:'view',useWindowDimensions:()=>({height:844,width:390,fontScale:1})};
const mocks={'./MotionVisibility':{MotionVisibilityContext:{}},'./themeMotion':require('../src/themeMotion'),react:hooks,'react-native':rn,'./ui':{Action:'action',Appear:'appear',Glass:'glass',IconButton:'icon',Label:'label',useTheme:()=>({top:44,bottom:28,ink:'#222',muted:'#555',accent:'#aaf',serif:'serif',latin:'latin'})},'./StudyPixels':{PixelMark:'mark',StudyTrack:'track'},'./FestivalStamp':{},'./feedback':{feedback:()=>{}},'./meaningGuide':{commonMeaning:()=>({meaning:'gloss'})},'./dictionary':{studyExamples:()=>[],normalize:x=>x.toLowerCase()}};
const code=ts.transpileModule(fs.readFileSync(path.join(root,'src/Finish.js'),'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const out={};new Function('require','exports',code)(n=>mocks[n]||require(n.startsWith('./')?path.resolve(root,'src',n):n),out);
test('actual Finish component renders 5, 12, 13 and 100 rows through the installed RN interpolation validator',()=>{
 for(const size of [5,12,13,100]){
  const cards=Array.from({length:size},(_,i)=>({id:String(i),word:'word'+i}));
  const round={position:size,items:cards.map(c=>({id:c.id})),answers:cards.map(c=>({id:c.id,grade:3}))};
  interp=0;out.Finish({round,state:{cards},onHome:()=>{},onMore:()=>{},onUndo:()=>{},onDetail:()=>{},onSpeak:()=>{},busy:false,moreTitle:'',onPractice:()=>{}});
  assert.ok(interp>=size*2);
 }
});
