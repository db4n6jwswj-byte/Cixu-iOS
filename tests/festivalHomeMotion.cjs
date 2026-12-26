'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),ts=require('typescript');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {profiles}=require('../src/festivalEditions'),{festivals}=require('../src/festivalPolicy');
const {sceneFrame}=require('../src/festivalFrame');
let dimensions={height:852,width:393,fontScale:1},theme;
const motion=React.createContext(false);
function flatten(s){return Array.isArray(s)?Object.assign({},...s.map(flatten)):typeof s==='object'&&s?s:{};}
const View=({children,style})=>React.createElement('div',{'data-gap':flatten(style).gap},children);
function Value(n){this.n=n;this.interpolate=()=>0;this.setValue=v=>this.n=v;}
const Animated={Value,View,multiply:()=>0};
const Pressable=({children,accessibilityLabel})=>React.createElement('button',{'aria-label':accessibilityLabel},children);
const mocks={react:React,'react-native':{Animated,Platform:{OS:'ios'},Pressable,StyleSheet:{create:x=>x},View,useWindowDimensions:()=>dimensions},
  'react-native-svg':{__esModule:true,default:View,Path:()=>null},
  './ui':{feedback:()=>{},fittedHeading:()=>42,Glyph:()=>null,Label:({children})=>React.createElement('span',null,children),pressedText:{},useTheme:()=>theme},
  './PixelKey':{PixelKey:({children})=>React.createElement('div',null,children)},'./FestivalStamp':{FestivalStamp:()=>null},
  './FestivalPicker':{FestivalAction:({title})=>React.createElement('button',{'aria-label':title},title),Letter:()=>null},
  './PracticeLinks':{TodayLink:()=>null},'./HomePractice':{PracticeAdjacent:({children})=>React.createElement('section',null,children,React.createElement('button',{'aria-label':'打开练习室'},'练习'))},
  './seasonal':{FestivalMotionContext:motion},'./festivalFrame':{sceneFrame},'./festivalEditions':{profiles},'./themeMotion':require('../src/themeMotion')};
const code=ts.transpileModule(fs.readFileSync(require.resolve('../src/FestivalHome.js'),'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const out={};new Function('require','exports',code)(n=>mocks[n]||(n==='./controlSpacing'?require('../src/controlSpacing'):require(n)),out);
test('seven festival profiles use bounded distinct native feedback, no forced loop',()=>{
 const specs=Object.values(profiles).map(profile=>out.homeCueProfile(profile));
 assert.equal(new Set(specs.map(x=>JSON.stringify(x))).size,7);
 for(const {axis,peak} of specs){
  if(axis==='scale')assert(peak>.90&&peak<1.1);
  else if(axis==='rotate')assert(Math.abs(parseFloat(peak))<=2);
  else assert(Math.abs(peak)<=3);
 }
 const source=fs.readFileSync(require.resolve('../src/FestivalHome.js'),'utf8');
 assert.match(source,/visible&&!t.lessMotion&&!t.reader&&!t.reduceGlass/);
 assert.match(source,/isInteraction:false/);assert.match(source,/return clear/);
 assert(!source.includes('Animated.loop'));
});
test('long pronunciations borrow space from the counts without adding a row or clipping a touch target',()=>{
 const short={word:'sensitive',phonetic:'/ˈsensɪtɪv/'};
 const long={word:'misconception',phonetic:'/ˌmɪskənˈsepʃən/'};
 const compact={bodyWidth:272,fontScale:1,tiny:true,narrow:true,hasDay:true,fold:true,longCounts:false};
 const regular={...compact,bodyWidth:333,narrow:false,tiny:false};
 assert.ok(out.readingPlan({...regular,profile:'post',first:short}).alongside);
 assert.ok(!out.readingPlan({...regular,profile:'post',first:short}).stack);
 for(const profile of new Set(Object.values(profiles))){
  const plan=out.readingPlan({...compact,profile,first:long});
  assert.ok(!plan.alongside&&plan.iconOnly&&plan.stack,profile);
  assert.ok(plan.soundWidth>=134&&plan.measure>=150,profile);
  for(const config of [compact,regular])for(const first of [null,short,long])for(const hasDay of [false,true]){
   const wide=out.readingPlan({...config,profile,first,hasDay,longCounts:true});
   assert.ok(wide.stack&&wide.measure>110,profile);
   assert.ok(wide.soundWidth>=44&&wide.soundWidth<=config.bodyWidth-98);
  }
 }
});
test('all 26 festival homes preserve learning and practice buttons on normal and compact large-text layouts',()=>{
 for(const f of festivals)for(const [width,height,fontScale] of [[393,852,1],[320,568,1.6]])for(const active of [true,false]){
  dimensions={width,height,fontScale};theme={...f.dark,festival:f,dark:true,top:20,bottom:20,lessMotion:!active,body:'System',serif:'Georgia',system:'System'};
  const noop=()=>{};
  const html=renderToStaticMarkup(React.createElement(motion.Provider,{value:active},React.createElement(out.FestivalHome,{
   state:{cards:[]},first:{word:'cultivate',phonetic:''},onThemeLearn:noop,onPractice:noop,practicePosition:'trailing',example:React.createElement('span',null,'Example'),goal:5,learn:1,due:2,onRoute:noop,onDaily:noop,hasDay:false,onSpeak:noop,shortDate:'12月25日',primaryTitle:'开始学习',launch:noop,shift:new Value(0)
  })));
  assert.equal((html.match(/aria-label="开始学习"/g)||[]).length,1,f.id);
  assert.equal((html.match(/aria-label="打开练习室"/g)||[]).length,1,f.id);
  for(const label of ['欣赏像素动画','拆开节日小笺','查看今天的统计','cultivate，展开例句','朗读单词 cultivate'])
   assert.equal(html.split('aria-label="'+label+'"').length,2,f.id+' '+label);
  assert(html.indexOf('cultivate')<html.indexOf('开始学习'));
  assert(html.includes('Example'));
 }
});
