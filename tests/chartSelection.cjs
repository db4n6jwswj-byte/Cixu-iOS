'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chartData,dayAt,nextDay}=require('../src/chartSelection');
const {chartDays,localDay}=require('../src/dayCardsData');

function week(count,peak=7){
  return Array.from({length:count},(_,i)=>({
    day:new Date(Date.UTC(2026,0,3+i-count)).toISOString().slice(0,10),
    learn:i===0?peak:0,review:i===count-1?2:0,
  }));
}

test('chart dates, totals and selected day counts are independent of the timezone and month boundary',()=>{
  const data=week(7);
  const before=JSON.stringify(data);
  const {summary,rows}=chartData(data);
  assert.deepEqual(summary,{title:'12月27日 – 1月2日',learn:7,review:2,total:9});
  assert.deepEqual(rows.map(d=>d.axis),['六','日','一','二','三','四','今']);
  assert.equal(rows[5].title,'1月1日 · 周四');
  assert.equal(rows[5].total,0);
  assert.equal(rows[0].learn,7);
  assert.equal(rows[6].review,2);
  assert.equal(JSON.stringify(data),before);
  const extended=chartData(week(14));
  assert.equal(extended.rows.length,14);
  assert.equal(extended.rows[0].axis,'20');
  assert.equal(extended.rows[13].axis,'今');
});

test('the vertical scale fits both stacked counts, small numbers and large backups',()=>{
  for(const n of [0,1,2,3,6,27,61,133,2809,35870]) {
    const data=week(14,n);
    data[0].review=n;
    const {ceiling}=chartData(data);
    assert.ok(ceiling>=n*2&&ceiling>=2&&Number.isInteger(ceiling/2));
  }
});

test('chart scrubbing clamps both edges and suppresses jitter while crossing a date boundary',()=>{
  for(const count of [7,14]) {
    const width=270;
    const step=width/count;
    assert.equal(dayAt(-50,width,count),0);
    assert.equal(dayAt(width+50,width,count),count-1);
    for(let i=0;i<count;i++)assert.equal(dayAt(step*(i+.5),width,count),i);
    const samples=[0,step+.6,step-.8,step+5,step-.2,step-4];
    let selected=-1;
    const commits=[];
    for(const x of samples) {
      const next=dayAt(x,width,count,selected);
      if(next!==selected)commits.push(next);
      selected=next;
    }
    assert.deepEqual(commits,[0,1,0]);
  }
  assert.equal(dayAt(10,0,7),-1);
  assert.equal(dayAt(NaN,320,7),-1);
});

test('VoiceOver steps through dates, returns to the summary and stops at the bounds',()=>{
  let selected=-1;
  assert.equal(nextDay(selected,7,'decrement'),-1);
  for(let i=0;i<7;i++){
    selected=nextDay(selected,7,'increment');
    assert.equal(selected,i);
  }
  assert.equal(nextDay(selected,7,'increment'),6);
  for(let i=5;i>=-1;i--){
    selected=nextDay(selected,7,'decrement');
    assert.equal(selected,i);
  }
});

test('tap, scrubbing, period changes and VoiceOver point to the same local date across New Year',()=>{
  const now=+new Date(2026,0,2,17);
  const records=[
    {cardId:'a',time:+new Date(2025,11,31,23,59,59),first:true},
    {cardId:'a',time:+new Date(2026,0,1,0),first:false},
    {cardId:'b',time:+new Date(2026,0,1,0,1),first:true},
  ];
  const state={events:records,cards:[{id:'a',word:'drift'},{id:'b',word:'dew'}]};
  for (const n of [7,14]) {
    const links=chartDays(state,week(n),now);
    const target=dayAt(273*(n-2.5)/n,273,n);
    assert.deepEqual(links.dates[target],{day:localDay(records[0].time),count:1});
    const voice=nextDay(target,n,'increment');
    assert.equal(dayAt(273*(n-1.5)/n,273,n,target),voice);
    assert.deepEqual(links.dates[voice],{day:localDay(records[1].time),count:2});
    assert.deepEqual(links.latest,links.dates[voice]);
    // Moving onto an empty bar must not silently reopen yesterday's words.
    assert.equal(links.dates[nextDay(voice,n,'increment')].count,0);
  }
});
