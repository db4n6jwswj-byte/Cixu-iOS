'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {radioCues,radioPlayer}=require('../src/radioQueue');

const items=[{card:{word:'overlook'},line:{en:'Do not overlook the risks.'}},
  {card:{word:'custom'},line:{en:' '}},
  {card:{word:'rough'},line:{en:'The estimate was rough.'}}];
test('radio playlists start at the requested track and skip missing examples without shifting cues',()=>{
  const before=JSON.stringify(items);
  const full=radioCues(items,0,true,true);
  assert.deepEqual(full.map(v=>v.index),[0,0,1,2,2]);
  assert.deepEqual(full.map(v=>v.example),[false,true,false,false,true]);
  assert.deepEqual(radioCues(items,1,true,true),full.slice(2));
  assert.deepEqual(radioCues(items,0,true,false),full.slice(0,2));
  assert.deepEqual(radioCues(items,0,false,true).map(v=>v.text),['overlook','custom','rough']);
  assert.deepEqual(radioCues(items,2,false,false).map(v=>v.text),['rough']);
  assert.equal(before,JSON.stringify(items));
});
test('a delayed finish cannot override a seek or a stop',async()=>{
  const events=[],jobs=[];
  const player=radioPlayer(()=>events.push('stop'));
  function launch(from){
    return player.play(radioCues(items,from,true,true),true,(texts,opts)=>new Promise(resolve=>jobs.push({texts,opts,resolve})),
      cue=>events.push(cue.text),ok=>events.push(ok?'end':'error'));
  }
  const first=launch(0);
  assert.equal(jobs[0].opts.slow,true);
  jobs[0].opts.onStep(0);
  const next=launch(1);
  jobs[0].opts.onStep(1);jobs[0].resolve(true);
  await first;
  assert.deepEqual(events,['overlook','stop']);
  jobs[1].opts.onStep(1);player.stop();player.stop();
  jobs[1].opts.onStep(2);jobs[1].resolve(false);
  await next;
  assert.deepEqual(events,['overlook','stop','rough','stop']);
});
test('playback ends only on actual narration success and failure stays retryable',async()=>{
  const player=radioPlayer(()=>assert.fail('nothing active'));
  const results=[];
  for(const speak of [async()=>false,async()=>{throw Error('missing audio');},async()=>true]){
    await player.play(radioCues(items,0,false,true),1,speak,()=>{},ok=>results.push(ok));
  }
  assert.deepEqual(results,[false,false,true]);
  player.stop();
});
test('shadowing echoes every available cue before moving on, including single-track replay',async()=>{
  const cues=radioCues(items,0,true,true,true);
  assert.deepEqual(cues.map(c=>[c.index,c.example,c.pass]),[
    [0,false,1],[0,false,2],[0,true,1],[0,true,2],
    [1,false,1],[1,false,2],[2,false,1],[2,false,2],[2,true,1],[2,true,2],
  ]);
  assert.deepEqual(radioCues(items,1,false,false,true).map(s=>s.text),['custom','custom']);
  const player=radioPlayer(()=>{}),events=[];
  await player.play(cues,true,async(texts,options)=>{
    assert.equal(options.gap,2800);
    assert.equal(options.slow,true);
    assert.equal(texts[0],texts[1]);
    options.onStep(0);
    player.stop();
    options.onStep(1);
    return true;
  },cue=>events.push(cue.pass),()=>events.push('finish'));
  assert.deepEqual(events,[1]);
});

// The real file with a player that only does what the test says.
function voice() {
  const source=fs.readFileSync(require.resolve('../src/pronunciation.native.js'),'utf8');
  const from=source.indexOf('function playFile('), body=source.slice(from,source.indexOf('\n}\n',from)+2);
  const players=[], gone=[];
  const make=new Function('createAudioPlayer','let cancelClip=null,turn=1,rate=1;\n'+body+'\nreturn {playFile,turn:()=>turn};');
  return {players,gone,...make((uri)=>{
    const player={uri,play(){},pause(){},remove(){gone.push(uri);},setPlaybackRate(){},addListener(_,tell){player.tell=tell;return {remove(){}};}};
    players.push(player);
    return player;
  })};
}
test('headphones that are pulled out end the clip instead of leaving it for ever',async()=>{
  const playing={playing:true,isLoaded:true,timeControlStatus:'playing'}, paused={playing:false,isLoaded:true,timeControlStatus:'paused'};
  const out=voice();
  const heard=out.playFile({uri:'a',delete(){}},true);
  out.players[0].tell(paused);
  out.players[0].tell(playing);
  out.players[0].tell(paused);
  assert.equal(await heard,null);
  assert.equal(out.turn(),2);
  assert.deepEqual(out.gone,['a']);
  // The same status comes shortly before the end, and between two parts.
  const through=voice();
  const whole=through.playFile({uri:'b',delete(){}},true);
  for (const status of [playing,paused,playing,paused]) through.players[0].tell(status);
  through.players[0].tell({...paused,didJustFinish:true});
  assert.equal((await whole).didJustFinish,true);
  assert.equal(through.turn(),1);
});
