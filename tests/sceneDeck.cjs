'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {initialState}=require('../src/model');
const {buildGroups,initialGroup,batch,randomPage}=require('../src/sceneDeck');
const {scenes,scenePalette,sceneById}=require('../src/sceneCatalog');
const {festivals}=require('../src/festivalPolicy');
const now=+new Date(2026,11,24,13);
const cards=initialState().cards.slice(0,38).map(c=>({...c,deck:'A'}));
const state={cards,homeDeck:'A',events:[]};
test('six independent scene ids keep automatic dates unambiguous, and all text is legible',()=>{
  const lum=color=>color.slice(1).match(/../g).reduce((sum,x,i)=>{
    const v=parseInt(x,16)/255;
    return sum+[.2126,.7152,.0722][i]*(v<.04045?v/12.92:((v+.055)/1.055)**2.4);
  },0);
  assert.equal(scenes.length,6);
  assert.equal(new Set(scenes.map(s=>s.id)).size,6);
  assert.deepEqual(scenes.filter(x=>x.walk).map(x=>x.id),['verdantia']);
  assert.equal(scenes.filter(x=>x.action).length,3);
  for(const s of scenes){
    assert.equal(sceneById(s.id),s);
    assert.ok(!festivals.some(f=>f.id===s.id));
    for(const dark of [true,false]){
      const p=scenePalette(s,dark);
      for (const [a,b] of [[p.ink,p.paper],[p.muted,p.paper],[p.accent,p.paper],[p.buttonInk,p.accent]]){
        const [lo,hi]=[lum(a),lum(b)].sort((a,b)=>a-b);
        assert.ok((hi+.05)/(lo+.05)>=4.5,[s.id,a,b].join(' '));
      }
    }
  }
});
test('daily selection is stable throughout the day, changes tomorrow and leaves study untouched',()=>{
  const temp={...state,events:[{time:now-1,first:true,grade:3,cardId:cards[0].id}]};
  const before=JSON.stringify(temp);
  const groups=buildGroups(temp,null,()=>null,now);
  assert.equal(initialGroup(groups),'mix');
  assert.equal(groups.today.length,1);
  assert.equal(groups.mix[0],cards[0]);
  assert.equal(new Set(groups.mix).size,12);
  assert.deepEqual(groups.mix,buildGroups(temp,null,()=>null,now+3600000).mix);
  assert.notDeepEqual(groups.mix,buildGroups(temp,null,()=>null,now+86400000).mix);
  assert.equal(JSON.stringify(temp),before);
});
test('true filtered subsets are preserved in their original order and never padded with unrelated cards',()=>{
  assert.equal(initialGroup(buildGroups(state,['deleted'],()=>null,now)),'filter');
  const foreign={...cards[8],id:'added',deck:'B'};
  const groups=buildGroups({...state,cards:[...cards,foreign]},['missing',cards[7].id,cards[6].id,cards[7].id],()=>'{',now);
  assert.equal(initialGroup(groups),'filter');
  assert.deepEqual(groups.filter,[cards[7],cards[6]]);
  assert.ok(!groups.all.includes(foreign));
  assert.deepEqual(batch(groups.filter,12).cards,groups.filter);
  assert.equal(initialGroup(buildGroups({...state,cards:[]},null,()=>null,now)),'all');
  assert.equal(batch([],4,1).cards.length,0);
  assert.deepEqual(batch(cards,6,700).cards,cards.slice(-2));
  assert.deepEqual(Array.from({length:7},(_,i)=>batch(cards,6,i).cards).flat(),cards);
});
test('random group always moves if there is a choice and stays in bounds',()=>{
  assert.equal(randomPage(0,1),0);
  for(let i=0;i<507;i++)for(const value of [0,.21,.56,.99999]){
    const n=randomPage(i,507,()=>value);
    assert.ok(n!==i&&n>=0&&n<507);
  }
});
test('today includes familiar marks and review, grouped by spelling and scoped to the deck',()=>{
  const input={...state,cards:[...cards.slice(0,5),{...cards[5],familiar:true,familiarLearnedAt:now}],events:
    [0,1,2,0].map((i,j)=>({time:now-j,cardId:cards[i].id,first:j<2,grade:j===2?1:3}))};
  const groups=buildGroups(input,null,()=>null,now);
  assert.equal(initialGroup(groups),'today');
  assert.equal(groups.today.length,4);
  assert.deepEqual(groups.missed,[cards[2]]);
});
