'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),React=require('react');
const {getLetter,letterStudyCard,preferredThemeLetter}=require('../src/festivalLetters');
const {profiles}=require('../src/festivalEditions'),{festivals}=require('../src/festivalPolicy');
const {initialState,reduce}=require('../src/model');
const root=path.resolve(__dirname,'..');
const {existingWord}=require('../src/exampleWords');
const now=new Date(2026,11,25,10).getTime();
let width=390,fontScale=1;
const mocks={react:React,'react-native':{View:'view',useWindowDimensions:()=>({width,fontScale})},'./ui':{Glyph:'glyph',Label:'label',useTheme:()=>({accent:'#369',ink:'#123'})},'./PixelKey':{PixelKey:'key'}};
const code=ts.transpileModule(fs.readFileSync(path.join(root,'src/HomePractice.js'),'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const out={};new Function('require','exports',code)(n=>mocks[n]||require(n),out);
function find(e,type,arr=[]){if(!e||typeof e!=='object')return arr;if(Array.isArray(e)){for(const x of e)find(x,type,arr);return arr;}if(e.type===type)arr.push(e);find(e.props?.children,type,arr);return arr;}
test('a compact festival bar keeps the three distinct actions even with large type',()=>{
 for(const placement of ['leading','trailing','center','edge']) for(const dims of [[320,1],[393,1],[393,1.6]]){
  [width,fontScale]=dims;
  const calls=[];
  const action=name=>React.createElement(name,{onPress:()=>calls.push(name)});
  const bar=out.PracticeAdjacent({festivalBar:true,placement,onPractice:()=>calls.push('practice'),
   children:action('review'),secondary:action('new')});
  assert.equal(bar.props.style.flexDirection,placement==='leading'?'row-reverse':'row');
  for(const name of ['review','new','key']){
   const list=find(bar,name);
   assert.equal(list.length,1);
   list[0].props.onPress();
  }
  assert.deepEqual(calls,['review','new','practice']);
  const {props}=find(bar,'key')[0];
  assert.equal(props.label,'打开练习室');
  assert.ok(props.style.width>=44&&props.faceStyle.minHeight>=44);
  assert.equal(find(bar,'glyph').length,1);
 }
});
test('winter and orbit layouts keep both secondary actions available below the primary',()=>{
 for(const placement of ['center','edge']) for(const dims of [[320,1],[393,1],[393,1.6]]){
  [width,fontScale]=dims;
  const element=out.PracticeAdjacent({placement,onPractice:()=>{},children:React.createElement('primary'),secondary:React.createElement('alternate')});
  assert.equal(find(element,'primary').length,1);
  assert.equal(find(element,'alternate').length,1);
  assert.equal(find(element,'key').length,1);
  assert.equal(element.props.style.flexDirection,'column');
  assert.equal(find(element,'key')[0].props.style.width,fontScale>1.35?'100%':width<360?100:122);
 }
});
test('actual shared home practice element has one large 27pt grid and theme-specific layout; compact or large text stacks safely',()=>{
 const placements=[['default','', 'trailing'],['festival','table','trailing'],['festival','current','leading'],['festival','orbit','center'],['festival','post','edge'],['verdantia','','edge'],['interactive','radio','leading'],['interactive','stars','center'],['interactive','press','edge'],['still','folio','leading'],['still','cape','center']];
 assert(new Set(festivals.map(f=>out.practicePlacement('festival',profiles[f.id]))).size>=4);
 for(const [kind,profile,want] of placements){
  const placement=out.practicePlacement(kind,profile);assert.equal(placement,want);
  for(const dims of [[390,1],[360,1.2],[320,1],[390,1.6]]){
   [width,fontScale]=dims;let presses=0;
   const element=out.PracticeAdjacent({placement,onPractice:()=>presses++,children:React.createElement('original-primary')});
   assert.equal(find(element,'original-primary').length,1);
   const keys=find(element,'key');assert.equal(keys.length,1);assert.equal(keys[0].props.label,'打开练习室');
   const glyph=find(element,'glyph')[0];assert.equal(glyph.props.name,'square.grid.2x2');assert.equal(glyph.props.size,27);assert(keys[0].props.faceStyle.minHeight>=54);
   keys[0].props.onPress();assert.equal(presses,1);
   const roomy=width>=360&&fontScale<=1.2;
   assert.equal(element.props.style.flexDirection,roomy&&placement==='leading'?'row-reverse':roomy&&placement==='trailing'?'row':'column');
   assert.equal(keys[0].props.style.width,roomy?122:'100%');
   if(roomy&&['center','edge'].includes(placement))assert.equal(keys[0].props.style.alignSelf,placement==='center'?'center':'flex-end');
  }
 }
 for(const file of ['Pages.js','FestivalHome.js','VerdantiaHome.js','InteractiveHome.js','StillHome.js']){
  const source=fs.readFileSync(path.join(root,'src',file),'utf8');
  assert.equal([...source.matchAll(/<PracticeAdjacent\b/g)].length,1,file);
  assert.match(source,/placement=\{(?:p\.)?practicePosition\}/);
 }
 const home=fs.readFileSync(path.join(root,'src/Pages.js'),'utf8');
 assert(!home.includes('HomePracticeLinks'));assert(!home.includes('useDailyRecommendation'));assert.match(home,/onAbout\('studio'\)/);
});

test('theme browsing recommends only actual new curated words and excludes learned variants across decks without changing learner data',()=>{
 const id='arbor',all=Array.from({length:getLetter(id).total},(_,i)=>letterStudyCard(id,i));
 const init=initialState(now),base={...init,cards:[],homeDeck:'主题测试'};
 assert.equal(preferredThemeLetter(id,base),0);
 const rows=all.map((card,i)=>({...card,id:'example-'+i,deck:base.homeDeck,created:now,schedule:null}));
 let data={...base,cards:[{...rows[0],familiar:true},{...rows[1],deck:'其他词库',schedule:{}},...rows.slice(2)]};
 const snap=JSON.stringify(data);assert.equal(preferredThemeLetter(id,data),2);assert.equal(JSON.stringify(data),snap);
 // A duplicate current-deck new spelling cannot hide another deck's real learning history.
 data={...data,cards:[...data.cards,{...rows[1],id:'duplicate-new'}]};
 assert.equal(preferredThemeLetter(id,data),2);
 const prioritized={...data,cards:data.cards.map(c=>c.id==='example-2'?{...c,priorityAt:now}:c)};
 assert.equal(preferredThemeLetter(id,prioritized),3);
 const learned={...base,cards:rows.map(c=>({...c,familiar:true}))};
 assert.equal(preferredThemeLetter(id,learned),0); // browse only; no unrelated random recommendation.
 assert.equal(letterStudyCard(id,0).word,all[0].word);
 assert.equal(letterStudyCard(id,-1).word,all.at(-1).word);
 assert.equal(preferredThemeLetter('none',data),0);
});

test('home controls have a consistent inset while wider phones gain more room from the edge; bottom navigation and themed alignment stay independent',()=>{
 const {controlEdge,homeControlInset}=require('../src/controlSpacing');
 for(const width of [320,360,374,375,393,430,768]){
  const inset=homeControlInset(width);
  assert.equal(inset,width<375?24:30);
  assert(inset>=controlEdge);
  assert(width-inset*2>=272);
 }
 const pages=fs.readFileSync(path.join(root,'src/Pages.js'),'utf8');
 assert.match(pages,/const surface=homeControlInset\(width\)/);
 assert.match(pages,/paddingHorizontal:surface,paddingBottom:dock/);
 assert.doesNotMatch(pages,/marginRight:\(width<414\?16:20\)-surface/);
 for(const file of ['FestivalHome.js','InteractiveHome.js','StillHome.js']){
  assert.match(fs.readFileSync(path.join(root,'src',file),'utf8'),/homeControlInset\(width\)/);
 }
});
