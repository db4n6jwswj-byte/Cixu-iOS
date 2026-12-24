'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {dayAlbum,dayRows,chartDays,localDay,restoreDay,dayStep,shuffleDay}=require('../src/dayCardsData');

const now=+new Date(2026,10,1,22);
const today=localDay(now);
const cards=[
  {id:1,word:'OPTIMISE',deck:'甲'},
  {id:2,word:'optimize',deck:'乙'},
  {id:3,word:'hello',deck:'个人',familiar:true,familiarLearnedAt:now},
  {id:4,word:'issue',deck:'甲',familiar:true,familiarReviewedAt:now-50},
  {id:5,word:'absent',deck:'甲',familiar:false,familiarLearnedAt:now},
  {id:6,word:'stay',deck:'甲',schedule:{due:today}},
];
const events=[
  {cardId:1,time:today-1,first:true},
  {cardId:2,time:now-2,first:false},
  {cardId:1,time:today,first:true},
  {cardId:1,time:now-10,first:false},
  {cardId:55,time:now,first:true},
  {cardId:5,time:now+1,first:true},
];

test('all decks, local dates, distinct words, actual direct marks, no future or missing records',()=>{
  const state={cards,events}, snapshot=structuredClone(state);
  const album=dayAlbum(state,now);
  assert.deepEqual(album.dates,[today,localDay(today-1)]);
  const rows=dayRows(album,today);
  assert.deepEqual([...rows.keys()],['hello','optimize','issue']);
  assert.deepEqual([...rows.values()].map(({learn,review,card})=>[learn,review,card.id]),
    [[true,false,3],[true,true,2],[false,true,4]]);
  assert.equal(dayRows(album,album.dates[1]).get('optimize').card.id,1);
  assert.deepEqual(state,snapshot);
});

test('no fake study from due dates, drafts or older days',()=>{
  const album=dayAlbum({cards:[cards[0],cards[5]],events:events.slice(0,1)},now);
  assert.equal(dayRows(album,today).size,0);
  assert.equal(dayRows(album,album.dates[1]).size,1);
  assert.deepEqual(dayAlbum({cards,events:[]},today-1).dates,[localDay(today-1)]);
});

test('manual forward, reverse, finish and shuffle never change study state or repeat an entry',()=>{
  const state={cards,events},snapshot=structuredClone(state);
  const rows=dayRows(dayAlbum(state,now),today);
  const start=restoreDay(rows);
  assert.equal(dayStep(start,-1),start);
  const next=dayStep({...start,back:true},1);
  assert.equal(next.back,false);
  assert.deepEqual(dayStep(next,-1),start);
  const end=dayStep(dayStep(next,1),1);
  assert.equal(end.position,3);
  assert.equal(dayStep(end,1),end);
  assert.equal(dayStep(end,-1).position,2);
  for (const r of [0,.5,.99]){
    const shuffled=shuffleDay(end.order,()=>r);
    assert.notEqual(shuffled.order[0],start.order[0]);
    assert.deepEqual(new Set(shuffled.order),new Set(start.order));
    assert.deepEqual(restoreDay(rows,shuffled),shuffled);
  }
  assert.deepEqual(state,snapshot);
});

test('return from details keeps place and face, discards removed cards, resolves new meanings',()=>{
  const rows=dayRows(dayAlbum({cards,events},now),today);
  const saved={order:['issue','hello','optimize'],position:1,back:true};
  assert.deepEqual(restoreDay(rows,saved),saved);
  rows.delete('issue');
  assert.deepEqual(restoreDay(rows,saved),{order:['hello','optimize'],position:0,back:true});
  rows.delete('hello');
  assert.deepEqual(restoreDay(rows,saved),{order:['optimize'],position:0,back:false});
  assert.deepEqual(restoreDay(new Map(),saved),{order:[],position:0,back:false});
  assert.equal(JSON.stringify(saved).includes('card'),false);
});

test('statistics and the sheet resolve the same distinct spellings and direct 熟 marks',()=>{
  const state={cards,events};
  const previous=structuredClone(state);
  const album=dayAlbum(state,now);
  const days=['2026-10-30','2026-10-31','2026-11-01'].map(day=>({day}));
  const links=chartDays(state,days,now);
  assert.deepEqual(links.dates.map(d=>d.count),[0,1,3]);
  assert.deepEqual(links.latest,{day:today,count:3});
  for (const link of links.dates) {
    assert.equal(dayRows(album,link.day).size,link.count);
  }
  const byDate=dayRows(album,links.dates[1].day);
  assert.equal(byDate.get('optimize').card.id,1);
  assert.deepEqual(state,previous);
});

test('overview does not invent activity and finds the latest earlier date across unsorted history',()=>{
  const days=[{day:'2026-11-01'}];
  const subset=cards.slice(0,2);
  const onlyEvents=events.filter(row=>row.time<today);
  const older=+new Date(2026,8,17,23);
  const log=[{cardId:2,time:older},...onlyEvents,{cardId:1,time:older+1}];
  const links=chartDays({cards:subset,events:log},days,now);
  assert.deepEqual(links.latest,{day:localDay(today-1),count:1});
  assert.deepEqual(links.dates,[{day:today,count:0}]);
  assert.equal(chartDays({cards:subset,events:[]},days,now).latest,null);
  assert.equal(chartDays({cards:subset,events:[{cardId:1,time:now+100}]},days,now).latest,null);
  assert.equal(chartDays({cards:[],events:log},days,now).latest,null);
});
