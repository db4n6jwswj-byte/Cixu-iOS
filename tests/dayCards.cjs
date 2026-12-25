'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {dayAlbum,dayRows,dayPiles,chartDays,localDay,restoreDay,dayStep,shuffleDay,focusedDay,restartDay,readPile,readDay,writeDay,openingDay,rememberDay}=require('../src/dayCardsData');

const {cardTurn}=require('../src/cardTurn');

test('a coalesced micro-drag must not turn into a tap or a page change',()=>{
  const {dayTap,daySwipe}=require('../src/daySwipe');
  const start={x:120,y:230};
  const lift=(x,y)=>({changedTouches:[{pageX:120+x,pageY:230+y}]});
  assert.equal(dayTap(start,lift(3,2)),true);
  assert.equal(dayTap(null,{}),true);
  for(const [x,y] of [[0,12],[-9,0],[6,7],[12,0],[22,3]]){
    assert.equal(dayTap(start,lift(x,y)),false);
    assert.equal(daySwipe(393).finish(x,y,1.4),0);
  }
});

test('card, sheet and scroll view agree on the first intended axis, even on a shallow diagonal',()=>{
  const {dayAxis,daySwipe}=require('../src/daySwipe');
  for(const dir of [1,-1])for(const vertical of [1,-1]){
    const axis=dayAxis(),g=daySwipe(391);
    assert.equal(axis(4,3),null);
    assert.equal(axis(dir*19,vertical*10),'x');
    assert.equal(g.accepts(dir*19,vertical*10),true);
    assert.equal(axis(3,vertical*124),'x');
    assert.equal(g.finish(dir*37,vertical*124,0),-dir);
    const next=dayAxis(),read=daySwipe(391);
    assert.equal(next(dir*5,vertical*8),'y');
    assert.equal(read.accepts(dir*5,vertical*8),false);
    assert.equal(next(dir*110,1),'y');
    assert.equal(read.finish(dir*110,1,.73),0);
  }
});

test('postcards rotate with local dates, with stable previews and matching day and night prints',()=>{
  const {plateAt,plates,pressPlate}=require('../src/postcardArt');
  const day=+new Date(2026,11,24),tomorrow=+new Date(2026,11,25);
  assert.ok(plates.length>=11);
  assert.equal(new Set(plates.map(it=>it.name)).size,plates.length);
  for(const count of [plates.length,6]){
    const items=Array.from({length:count},(_,i)=>plateAt(day,i,count));
    assert.equal(new Set(items).size,count);
    assert.equal(items[1],plateAt(tomorrow,0,count));
    assert.equal(items[0],plateAt(day,count,count));
  }
  const images=new Set();
  for(const dark of [true,false])for(const i of plates.keys()){
    const svg=pressPlate(i,dark);
    assert.match(svg,/viewBox="0 0 360 190"/);
    assert.doesNotMatch(svg,/undefined|NaN|Infinity|<image/);
    assert.ok(svg.endsWith('</svg>'));
    assert.equal(pressPlate(i,dark),svg);
    images.add(svg);
  }
  assert.equal(images.size,plates.length*2);
});

test('paper, illustration and text turn as a single plane without clipping a half face',()=>{
  const value=({inputRange:x,outputRange:y},t)=>{
    const i=x.findIndex((v,i)=>i>0&&v>=t);
    return y[i-1]+(y[i]-y[i-1])*(t-x[i-1])/(x[i]-x[i-1]);
  };
  for(const width of [288,343,361,408,558]){
    const {front,back,sheet,shade}=cardTurn({interpolate:cfg=>cfg},width);
    assert.deepEqual(Object.keys(front),['opacity']);
    assert.deepEqual(Object.keys(back),['opacity']);
    assert.deepEqual(Object.keys(sheet),['transform']);
    assert.deepEqual(sheet.transform.map(item=>Object.keys(item)),[['scaleX']]);
    const scale=sheet.transform[0].scaleX;
    let last=1;
    for(let i=0;i<=1000;i++){
      const t=i/1000,a=value(front.opacity,t),b=value(back.opacity,t),w=value(scale,t);
      assert.equal(a*b,0,'faces overlap at '+t);
      assert.ok(Math.abs(a-value(back.opacity,1-t))<1e-6);
      assert.ok(Math.abs(w-value(scale,1-t))<1e-6);
      assert.ok(w>0&&w<=1+1e-7);
      assert.ok(i<=500?w<=last+1e-7:w>=last-1e-7);
      last=w;
      if(w>.08)assert.ok(a+b>0,'blank paper at '+t);
    }
    assert.ok(Math.abs(width*value(scale,.5)-2)<1e-6);
    for(const t of [0,1]){
      assert.equal(value(scale,t),1);
      assert.equal(value(shade.opacity,t),0);
      assert.equal(value(t?back.opacity:front.opacity,t),1);
    }
  }
});

test('an interrupted page follows the finger from its presentation position, even near either end',()=>{
  const {dayCursor,daySettle}=require('../src/daySwipe');
  for(const stride of [320,393,440]){
    for(const [from,current] of [[1.37,2],[1.87,1],[.62,0],[3.24,4]]){
      for(const x of [0,-11,14,-26,54]){
        const to=dayCursor(from,current,x,stride,4);
        assert.ok(Math.abs((from-to)*stride-x)<.0001);
      }
    }
    assert.ok(dayCursor(0,0,stride,stride,4)*stride>=-10);
    assert.ok(dayCursor(4,4,-stride,stride,4)*stride<=4*stride+10);
    assert.equal(dayCursor(1.26,3,0,stride,4),1.26);
    assert.equal(dayCursor(3.65,2,0,stride,4),3.65);
    assert.equal(daySettle(0,2,stride).duration,0);
    const plain=daySettle(1,0,stride),flick=daySettle(1,1.6,stride);
    assert.ok(flick.duration<plain.duration);
    assert.ok(daySettle(.25,1.6,stride).tangent>plain.tangent);
    assert.ok(daySettle(.08,0,stride).duration<flick.duration);
    assert.deepEqual(daySettle(-1,1.6,stride),plain);
  }
});

test('page travel and flip scrub stay still through thumb jitter and catch up continuously',()=>{
  const {dayDrag,turnProgress}=require('../src/daySwipe');
  for(const sign of [-1,1]){
    for(const x of [0,1,8,11.99,12]){
      assert.equal(dayDrag(sign*x),0);
      assert.equal(turnProgress(.3,false,sign,sign*x,90),.3);
    }
    let last=0;
    for(let x=12.25;x<=150;x+=.25){
      const distance=dayDrag(sign*x)*sign;
      assert.ok(distance>last&&distance-last<.5&&distance<=x);
      if(x>=60)assert.equal(distance,x);
      last=distance;
    }
  }
});

test('scrubbing the flip key is reversible from either face and commits only on release',()=>{
  const {turnProgress,turnDestination}=require('../src/daySwipe');
  for(const from of [false,true])for(const direction of [-1,1]){
    const at=x=>turnProgress(+from,from,direction,direction*x,100);
    const release=(x,v)=>turnDestination(at(x),from,direction,direction*v,direction*x);
    assert.ok(Math.abs(at(50)-.5)<.15);
    assert.equal(at(120),+!from);
    assert.equal(at(-48),+from);
    assert.equal(release(9,1.2),from);
    assert.equal(release(23,2),from);
    assert.equal(release(24,.6),from);
    assert.equal(release(24,.7),!from);
    assert.equal(release(27,-.6),from);
    assert.equal(release(80,0),!from);
    assert.equal(release(-40,.9),from);
    assert.equal(turnProgress(.4,from,direction,0,100),.4);
  }
});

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

test('daily piles deduplicate spellings, include direct marks and use only the last answer that day',()=>{
  const history=[
    {cardId:1,time:today-1,first:true,grade:1},
    {cardId:2,time:now-80,first:true,grade:1},
    {cardId:1,time:now-20,first:false,grade:3},
    {cardId:4,time:now-50,first:false,grade:1},
    {cardId:5,time:now-33,first:true,grade:3},
    {cardId:5,time:now-33,first:false,grade:1},
    {cardId:5,time:now+1,first:false,grade:3},
    {cardId:6,time:now-2,first:false,grade:1},
  ];
  const state={cards,events:history},before=structuredClone(state);
  const album=dayAlbum(state,now),rows=dayRows(album,today);
  const {all,learn,review,missed}=dayPiles(rows);
  assert.equal(all,rows);
  assert.deepEqual([...learn.keys()],['hello','optimize','absent']);
  assert.deepEqual([...review.keys()],['stay','optimize','absent','issue']);
  assert.deepEqual([...missed.keys()],['stay','absent']);
  assert.deepEqual([...dayPiles(dayRows(album,localDay(today-1))).missed.keys()],['optimize']);
  assert.equal(dayPiles(dayRows(dayAlbum(state,now+1),today)).missed.has('absent'),false);
  assert.deepEqual(state,before);
});

test('daily cards put misses first, even after shuffle, and cannot slide past the opt-in',()=>{
  const rows=new Map([['a',{missed:false}],['b',{missed:true}],['c',{missed:false}],['d',{missed:true}]]);
  const before=structuredClone(rows);
  const first=focusedDay(rows,null);
  assert.deepEqual(first.order,['b','d','a','c']);
  assert.equal(first.checkpoint,2);
  const stop=dayStep(dayStep(first,1),1);
  assert.equal(dayStep(stop,1),stop);
  assert.equal(dayStep(stop,-1).position,1);
  const db=new Map(),save=s=>writeDay((k,v)=>db.set(k,v),today,s);
  const load=()=>focusedDay(rows,readDay(k=>db.get(k),today));
  save(stop);
  assert.deepEqual(load(),stop);
  const approved={...stop,includeKnown:true,checkpoint:rows.size};
  save(approved);
  assert.deepEqual(load(),approved);
  assert.equal(dayStep(load(),1).position,3);
  for(const random of [undefined,()=>.01,()=>.95]){
    const again=restartDay(rows,approved.order,random);
    assert.equal(again.checkpoint,2);
    assert.equal(again.includeKnown,false);
    assert.deepEqual(again.order.map(k=>rows.get(k).missed),[true,true,false,false]);
  }
  assert.deepEqual(rows,before);
});

test('all known waits before the first card, all missed flows through, old current face survives migration',()=>{
  const known=new Map([['a',{}],['b',{}]]);
  const first=focusedDay(known,null);
  assert.equal(first.checkpoint,0);
  assert.equal(dayStep(first,1),first);
  assert.equal(focusedDay(known,{...first,includeKnown:true}).checkpoint,2);
  assert.equal(focusedDay(new Map([['a',{missed:true}]]),null).checkpoint,1);
  const old={order:['b','a'],position:1,back:true};
  const restored=focusedDay(known,old);
  assert.equal(restored.order[restored.position],'a');
  assert.equal(restored.back,true);
  assert.equal(restored.checkpoint,2);
  const updated=focusedDay(new Map([...known,['c',{missed:true}]]),first);
  assert.deepEqual(updated.order,['c','a','b']);
  assert.equal(updated.checkpoint,1);
});

test('each day and pile keeps its own bookmark across shuffle, restart, edits and cold starts',()=>{
  const db=new Map(),read=k=>db.get(k),write=(k,v)=>v==null?db.delete(k):db.set(k,v);
  const piles=dayPiles(dayRows(dayAlbum({cards,events},now),today));
  const original={order:['issue','hello','optimize'],position:1,back:true};
  db.set('dailyCards.v1.'+today,JSON.stringify(original));
  const next=shuffleDay([...piles.learn.keys()],()=>.1);
  next.position=1;next.back=true;
  writeDay(write,today,next,'learn');
  rememberDay(write,today,today,'learn');
  assert.equal(readPile(read,today,piles),'learn');
  assert.deepEqual(restoreDay(piles.learn,readDay(read,today,'learn')),next);
  assert.equal(readPile(read,today-86400000,piles),'all');
  assert.equal(readPile(read,today,piles,'missed'),'all');
  assert.equal(readPile(read,today,piles,'__proto__'),'all');
  assert.equal(readPile(()=>{throw Error('storage')},today,piles),'all');
  writeDay(write,today,{...next,position:0,back:false},'learn');
  assert.deepEqual(readDay(read,today),original);
  assert.equal(readDay(read,today,'review'),null);
  assert.equal(readPile(read,today,{...piles,learn:new Map()}),'all');
  rememberDay(write,today,today);
  assert.equal(readPile(read,today,piles),'all');
  assert.deepEqual(readDay(read,today),original);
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

test('postcard paging accepts short pulls without changing the study rating threshold',()=>{
  const {daySwipe}=require('../src/daySwipe');
  for(const width of [288,361,408,558]){
    for(const sign of [1,-1]){
      const threshold=Math.round(Math.min(40,Math.max(32,width*.09)));
      assert.equal(daySwipe(width).finish(sign*(threshold-1),3,sign*.5),0);
      for(const amount of [threshold,41,50,76]){
        const g=daySwipe(width);
        assert.equal(g.move(sign*amount,3),true);
        assert.equal(g.move(sign*(amount-3),1),false);
        assert.equal(g.finish(sign*(amount-4),3,-sign*.3),-sign);
        assert.equal(g.finish(sign*amount,3,0),0);
      }
      const g=daySwipe(width);
      g.move(sign*78,0);
      assert.equal(g.finish(sign*16,0,-sign*.7),0);
      assert.equal(daySwipe(width).finish(sign*17,2,sign*.6),0);
      assert.equal(daySwipe(width).finish(sign*23,2,sign*1.5),0);
      assert.equal(daySwipe(width).finish(sign*24,2,sign*.61),0);
      assert.equal(daySwipe(width).finish(sign*24,2,sign*.71),-sign);
      assert.equal(daySwipe(width).finish(sign*48,64,sign*.6),0);
      assert.equal(daySwipe(width).finish(sign*9,2,sign*1.2),0);
    }
    const g=daySwipe(width);
    g.move(-53,4,2);
    assert.equal(g.finish(-64,2,-.8),0);
  }
});

test('release retains horizontal intent through recoil, drift and a coalesced iOS lift',()=>{
  const {daySwipe,dayPoint}=require('../src/daySwipe');
  for(const sign of [1,-1]){
    for(const [peak,x,y,v] of [[55,41,4,-.5],[38,30,30,-.1],[61,29,2,-.05],[70,49,7,-.9],[46,37,35,-.6]]){
      const g=daySwipe(408);
      g.move(sign*peak,3);
      assert.equal(g.finish(sign*x,y,sign*v,true),-sign);
    }
    const tap=daySwipe(408);
    tap.move(sign*18,2,1,sign*.6);
    assert.equal(tap.finish(sign*18,3,0,true),0);
    const flick=daySwipe(408);
    flick.move(sign*25,2,1,sign*.8);
    assert.equal(flick.finish(sign*25,3,0,true),-sign);
    const recoil=daySwipe(408);
    recoil.move(sign*25,2,1,sign*.8);
    assert.equal(recoil.finish(sign*13,6,-sign*.9,true),0);
    const stale=daySwipe(408);
    stale.move(sign*45,2);
    assert.equal(stale.finish(0,0,0,true),-sign);
    const back=daySwipe(408);
    back.move(sign*74,2);
    back.move(sign*42,1);
    assert.equal(back.finish(sign*4,2,0,true),0);
    const reverse=daySwipe(408);
    reverse.move(sign*75,3);
    reverse.move(-sign*38,2);
    assert.equal(reverse.finish(-sign*32,3,0,true),sign);
  }
  const start=dayPoint({pageX:170,pageY:330});
  assert.deepEqual(dayPoint({changedTouches:[{pageX:128,pageY:334}]},start,-5,1),{x:-42,y:4});
  assert.deepEqual(dayPoint({pageX:0,pageY:0},start,42,3),{x:42,y:3});
  assert.deepEqual(dayPoint({},start,-45,3),{x:-45,y:3});
});

test('postcard capture fixes the axis before a later arc reaches the turn threshold',()=>{
  const {daySwipe,dayPoint}=require('../src/daySwipe');
  for(const sign of [-1,1]){
    const g=daySwipe(393);
    assert.equal(g.accepts(1,4),false);
    assert.equal(g.accepts(sign*8,2),true);
    assert.equal(g.move(sign*9,18),false);
    assert.equal(g.finish(sign*38,105,0),-sign);
    const scroll=daySwipe(393);
    assert.equal(scroll.accepts(2,9),false);
    assert.equal(scroll.finish(sign*95,13,0),0);
    const back=daySwipe(393);
    assert.equal(back.accepts(sign*12,3),true);
    back.move(sign*65,100);
    assert.equal(back.finish(sign*5,110,0),0);
    const multi=daySwipe(393);
    multi.accepts(sign*10,3);
    multi.move(sign*45,3,2);
    assert.equal(multi.finish(sign*45,0,0),0);
  }
  assert.deepEqual(dayPoint({pageX:89,pageY:220},{x:130,y:300},-42),{x:-41,y:undefined});
});

test('only a single armed foreground iOS handoff completes, at most once',()=>{
  const {daySwipe}=require('../src/daySwipe');
  for(const [active,single,dx,out] of [
    [true,true,-55,1],[true,true,42,-1],[true,true,11,0],
    [false,true,-55,0],[true,false,-55,0],[false,false,53,0],
  ]){
    const g=daySwipe(380);
    g.move(dx,2);
    assert.equal(g.interrupt(active,single),out);
    assert.equal(g.finish(dx,1,-1),0);
    assert.equal(g.interrupt(active,single),0);
  }
  const returned=daySwipe(380);
  returned.move(-65,4);
  returned.move(-6,1);
  assert.equal(returned.interrupt(true,true),0);
});

test('day progress survives a cold start, stays local to a day and respects an explicit calendar choice',()=>{
  const db=new Map(),read=k=>db.get(k),write=(k,v)=>v===null?db.delete(k):db.set(k,v);
  const album=dayAlbum({cards,events},now),yesterday=album.dates[1];
  const rows=dayRows(album,today),saved={order:['issue','hello','optimize'],position:1,back:true};
  const older={order:['optimize'],position:0,back:true};
  assert.equal(openingDay(read,album),today);
  writeDay(write,today,{...saved,card:{word:'must not persist'}});
  writeDay(write,yesterday,older);
  rememberDay(write,today,yesterday);
  const cold=new Map(JSON.parse(JSON.stringify([...db]))),load=k=>cold.get(k);
  assert.equal(openingDay(load,album),yesterday);
  assert.equal(openingDay(load,album,today),today);
  assert.deepEqual(readDay(load,today),saved);
  assert.deepEqual(restoreDay(rows,readDay(load,today)),saved);
  assert.deepEqual(readDay(load,yesterday),older);
  const tomorrow=dayAlbum({cards,events},now+86400000);
  assert.equal(openingDay(load,tomorrow),tomorrow.today);
  const restarted={order:saved.order,position:0,back:false};
  writeDay(write,today,restarted);
  assert.deepEqual(restoreDay(rows,readDay(read,today)),restarted);
  assert.deepEqual(readDay(read,yesterday),older);
});

test('a changed deck resumes on the next surviving or newly added card, without skipping',()=>{
  const saved={order:['removed','b','c'],position:1,back:true};
  const rows=new Map([['new',{}],['c',{}]]);
  assert.deepEqual(restoreDay(rows,saved),{order:['c','new'],position:0,back:false});
  assert.deepEqual(restoreDay(rows,{...saved,position:3}),{order:['c','new'],position:1,back:false});
  assert.deepEqual(restoreDay(new Map([['c',{}]]),{...saved,position:3}),{order:['c'],position:1,back:false});
});

test('corrupt or unavailable day bookmarks do not stop card reading',()=>{
  const rows=dayRows(dayAlbum({cards,events},now),today);
  const fresh={order:[...rows.keys()],position:0,back:false};
  const fail=()=>{throw Error('unavailable')};
  for(const read of [fail,()=>'{',()=>null,()=>42,()=>'{"order":"wrong"}',()=>'{"order":["issue"],"position":-1}']){
    assert.deepEqual(restoreDay(rows,readDay(read,today)),fresh);
    assert.equal(openingDay(read,{today,days:new Map()}),today);
  }
  assert.doesNotThrow(()=>writeDay(fail,today,fresh));
  assert.doesNotThrow(()=>rememberDay(fail,today,today));
});

test('the end of a day keeps its place and the choice to go through the known cards',()=>{
  const rows=new Map([['a',{missed:true}],['b',{missed:false}]]);
  let state={...focusedDay(rows,null),includeKnown:true};
  state=focusedDay(rows,state);
  while (dayStep(state,1)!==state) state=dayStep(state,1);
  assert.equal(state.position,rows.size);
  const again=focusedDay(rows,JSON.parse(JSON.stringify(state)));
  assert.equal(again.position,rows.size);
  assert.equal(again.includeKnown,true);
  assert.equal(again.checkpoint,rows.size);
});
