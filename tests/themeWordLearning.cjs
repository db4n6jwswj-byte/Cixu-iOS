'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),React=require('react');
const {festivals}=require('../src/festivalPolicy');
const {getLetter,letterStudyCard}=require('../src/festivalLetters');
const {initialState,reduce,queue,hydrate}=require('../src/model');
const {existingWord,exampleDeck}=require('../src/exampleWords');
const day=new Date(2026,11,25,10).getTime();
const action=(state,card)=>({type:'recommendation',card,deck:exampleDeck(state.homeDeck),learn:true});

test('all festival browse words retain complete authentic bilingual fields regardless of presentation; invalid themes never create cards',()=>{
 for(const {id} of festivals){
  const {total}=getLetter(id);
  for(let i=0;i<total;i++){
   const page=getLetter(id,i),card=letterStudyCard(id,i);
   assert.equal(card.word,page.word);assert.equal(card.meaning,page.pos+' '+page.meaning);
   assert.equal(card.example,page.sentence);assert.equal(card.examples[0].en,page.sentence);
   assert.equal(card.examples[0].zh,page.translation);assert.equal(card.examples[0].source.title,'词序 · '+page.title);
   assert.ok(!JSON.stringify(card).includes('____'));
  }
 }
 for(const id of ['invalid','constructor','__proto__',null])assert.equal(letterStudyCard(id),null);
 for(const at of [NaN,Infinity,1.5])assert.equal(letterStudyCard('arbor',at),null);
});

test('theme additions share formal priority, active or default destination, existing schedules, and daily quota without recording a score',()=>{
 const card=letterStudyCard('arbor');
 let s=initialState(day);s={...s,cards:s.cards.filter(c=>!existingWord([c],card.word)),homeDeck:'自选词库'};
 const before=s; s=reduce(s,action(s,card),day);
 let kept=existingWord(s.cards,card.word,card.word,s.homeDeck);
 assert.equal(kept.deck,'自选词库');assert.equal(s.cards.length,before.cards.length+1);assert.equal(s.events.length,0);
 assert.equal(queue(s,'learn',s.homeDeck,day)[0].id,kept.id);
 assert.deepEqual(kept.examples,card.examples);
 assert.equal(reduce(s,action(s,card),day+1),s);
 s=hydrate(JSON.parse(JSON.stringify(s)));
 s=reduce(s,{type:'settings',settings:{goal:1}},day);
 s=reduce(s,{type:'rate',id:kept.id,grade:3},day);
 assert.equal(queue(s,'learn',s.homeDeck,day).length,0);assert.equal(s.events.length,1);
 assert.equal(reduce(s,action(s,card),day+1),s);
 const studied=existingWord(s.cards,card.word);s={...s,homeDeck:'另一词库'};
 assert.equal(reduce(s,action(s,card),day+1),s);
 assert.deepEqual(existingWord(s.cards,card.word).schedule,studied.schedule);
 let other={...before,homeDeck:'',cards:before.cards};
 other=reduce(other,action(other,card),day);
 assert.equal(existingWord(other.cards,card.word).deck,'我的词库');assert.equal(other.homeDeck,'');
 // Existing new word in another book is prioritized in its original book.
 const remote={...before,homeDeck:'新词库',cards:[...before.cards,{...kept,deck:'旧词库',priorityAt:undefined}]};
 const prioritized=reduce(remote,action(remote,card),day);
 assert.equal(prioritized.cards.length,remote.cards.length);
 assert.equal(existingWord(prioritized.cards,card.word).deck,'旧词库');
 assert.ok(existingWord(prioritized.cards,card.word).priorityAt);
 assert.equal(prioritized.events.length,0);
 assert.throws(()=>reduce(before,action(before,{word:'',meaning:''}),day),/填写单词和释义/);
});

function fixture(){
 let slots=[],index=0,active=true,at=0;
 const hook={...React,useState(seed){const i=index++;if(!(i in slots))slots[i]=typeof seed==='function'?seed():seed;
   return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value;}];},
  useRef(seed){const i=index++;return slots[i]??(slots[i]={current:seed});},useEffect(){},useContext:()=>active};
 const rn={Animated:{View:'animated'},Platform:{OS:'ios'},Pressable:'press',StyleSheet:{create:x=>x,absoluteFill:{}},View:'view',
  useWindowDimensions:()=>({height:800,width:390,fontScale:1})};
 const mocks={
  react:hook,'react-native':rn,'react-native-svg':{default:'svg',Path:'path'},
  './PanelScroll':{PanelScroll:'panel'},'./Festival':{FestivalScene:'scene'},'./FestivalStamp':{FestivalStamp:'stamp',stampMark:()=>''},
  './SceneGallery':{GalleryTabs:'tabs',SceneGallery:'gallery'},'./festivalPolicy':require('../src/festivalPolicy'),
  './festivalEditions':{shelves:[]},'./PixelSurface':{PixelSurface:'pixel'},'./PixelKey':{PixelKey:'key'},
  './ui':{Glass:'glass',Glyph:'glyph',IconButton:'icon',Label:'label',useTheme:()=>({}),feedback:()=>{},pressedText:{}},
  './festivalLetters':require('../src/festivalLetters'),'./exampleWords':require('../src/exampleWords'),'./model':require('../src/model'),
  './useLetterPager':{useLetterPager:()=>({at,width:0,stride:0,shift:0,turn:n=>{at+=n;},handlers:{},measure:()=>{},tap:fn=>fn})},
  './pronunciation':{stopVoice:()=>{}},'./seasonal':{FestivalMotionContext:{}},
 };
 const code=ts.transpileModule(fs.readFileSync(path.resolve(__dirname,'../src/FestivalPicker.js'),'utf8'),{
   compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const out={};new Function('require','exports',code)(name=>mocks[name]||require(name),out);
 const theme={accent:'#293',muted:'#777',ink:'#111',dark:false,serif:'serif',reader:false,lessMotion:true};
 return {render(props){index=0;return out.Letter({id:'arbor',t:theme,close:()=>{},...props});},setActive(v){active=v;}};
}
function all(tree,pick,result=[]){
 if(!tree||typeof tree!=='object')return result;
 if(Array.isArray(tree)){for(const x of tree)all(x,pick,result);return result;}
 if(pick(tree))result.push(tree);all(tree.props?.children,pick,result);return result;
}
const button=(tree,label)=>all(tree,e=>e.type==='press'&&e.props.accessibilityLabel===label)[0];

test('actual theme Letter component has join instead of cover, suppresses fast duplicate, and retains translation/reading with truthful status',async()=>{
 const f=fixture();const letter=letterStudyCard('arbor'),known=initialState(day);
 let state={...known,cards:known.cards.filter(c=>!existingWord([c],letter.word)),homeDeck:'本词库'},calls=0,heard=[];
 let finish;
 const props=()=>({state,onLearn:card=>{calls++;return new Promise(resolve=>{finish=()=>{state=reduce(state,action(state,card),day);resolve(true);};});},onSpeak:async text=>heard.push(text)});
 let ui=f.render(props());
 assert(!button(ui,'遮词回想'));assert(!button(ui,'揭晓答案'));
 assert(button(ui,'加入学习'));assert(button(ui,'隐藏翻译'));assert(button(ui,'读原句'));
 const visible=all(ui,e=>e.props?.accessibilityLabel?.includes(letter.word+' '));
 assert.equal(visible.length,1);assert.equal(visible[0].type,'view');assert.equal(visible[0].props.onPress,undefined);
 button(ui,'隐藏翻译').props.onPress();ui=f.render(props());assert(button(ui,'显示翻译'));
 await button(ui,'读原句').props.onPress();assert.deepEqual(heard,[letter.example]);
 const join=button(ui,'加入学习');const first=join.props.onPress();await join.props.onPress();assert.equal(calls,1);
 finish();await first;ui=f.render(props());
 assert(button(ui,'已加入学习').props.disabled);assert.equal(state.events.length,0);
 state={...state,homeDeck:'另一词库'};ui=f.render(props());
 assert(button(ui,'已在其他词库').props.disabled);assert.match(button(ui,'已在其他词库').props.accessibilityHint,/本词库/);
 const kept=existingWord(state.cards,letter.word);state={...state,homeDeck:'本词库'};
 state=reduce(state,{type:'rate',id:kept.id,grade:3},day);ui=f.render(props());assert(button(ui,'已有学习记录').props.disabled);
 button(ui,'下一封节日小笺').props.onPress();ui=f.render(props());
 assert(button(ui,'加入学习'));f.setActive(false);ui=f.render(props());assert(button(ui,'加入学习').props.disabled);
});
