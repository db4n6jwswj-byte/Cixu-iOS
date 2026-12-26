'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const {completionWave}=require('../src/completionWave');
const {createFeedback}=require('../src/feedbackPolicy');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function load(file,modules){
  const out={};
  const src=fs.readFileSync(require.resolve('../src/'+file),'utf8');
  const code=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  Function('exports','require','__DEV__',code)(out,name=>{
    assert.ok(Object.hasOwn(modules,name),name);
    return modules[name];
  },false);
  return out;
}
function device({live=false}={}){
  const slots=new Map(),players=[],spoken=[],modes=[];
  let stops=0,reads=0,modelInterrupt=()=>{};
  class File {
    constructor(root,name){this.uri=name||root;}
    get exists(){return slots.has(this.uri);}
    get size(){return this.uri==='words'?6:this.uri==='lines'?4:slots.get(this.uri)?.length;}
    writeSync(bytes){slots.set(this.uri,bytes);}
    delete(){slots.delete(this.uri);}
    open(){return {async readBytes(n){reads++;return new Uint8Array(n);},close(){}};}
  }
  const speech={speak:(text,options)=>spoken.push({text,...options}),stop:async()=>{stops++;},
    getAvailableVoicesAsync:async()=>[{language:'en_GB',identifier:'enhanced-uk'}]};
  const active={currentState:'active'};
  const ios=load('pronunciation.ios',{
    'expo-speech':speech,'react-native':{AppState:active},'expo-asset':{Asset:{fromModule:localUri=>({localUri})}},
    'expo-file-system':{File,Paths:{cache:'cache'},FileMode:{ReadOnly:0}},
    'expo-audio':{setAudioModeAsync:async mode=>{modes.push(mode);},createAudioPlayer(uri){
      const p={uri,addListener(_,fn){this.fire=fn;return {remove(){}};},setPlaybackRate(rate){this.rate=rate;},
        play(){this.fire({isLoaded:true,playing:true,currentTime:.1});},pause(){this.paused=true;},remove(){this.released=true;}};
      players.push(p);return p;
    }},
    '../assets/Alba.json':{one:[0,3],two:[3,3]},'../assets/Alba.db':'words',
    './sentenceAudio':{sentenceAudio:s=>s==='One example.'?{id:'lines',asset:'lines',size:4,start:0,length:4}:null},
    './completionWave':{completionWave},'./voiceSequence':require('../src/voiceSequence'),
    './asyncResource':require('../src/asyncResource'),
    './modelCapabilities':{registerModelAudioInterrupt:fn=>{modelInterrupt=fn;},warmModels:async()=>live,synthesize:async(text,signal,allowGuess)=>{
      if(!live||signal.aborted)return null;
      const f=new File('cache','live-'+text+'-'+String(allowGuess)+'.wav');f.writeSync(new Uint8Array(48));return f;
    }},
  });
  return {ios,active,players,spoken,modes,slots,reads:()=>reads,stops:()=>stops,modelTransition:()=>modelInterrupt()};
}
test('silent prewarm reuses clips, preserves pitch and chains on completion rather than start',async()=>{
  const d=device(),steps=[];
  assert.ok(await d.ios.primeVoice(['one','One example.']));
  assert.equal(d.players.length,0);
  assert.equal(d.reads(),2);
  const run=d.ios.saySequence(['one',{text:'One example.',rate:.75}],'alba',{repeat:2,gapMs:0,onStep:(i,j)=>steps.push([i,j])});
  for(let i=0;i<4;i++){
    await tick();
    assert.equal(d.players.length,i+1);
    const p=d.players[i];
    if(i%2){assert.equal(p.rate,.75);assert.ok(p.shouldCorrectPitch);}
    p.fire({didJustFinish:true});
    assert.ok(p.released);
  }
  assert.equal(await run,true);
  assert.deepEqual(steps,[[0,0],[1,0],[0,1],[1,1]]);
  assert.equal(d.stops(),0);
  assert.equal(d.reads(),2);
  assert.equal(d.modes[0].playsInSilentMode,false);
  assert.equal(d.modes[0].interruptionMode,'mixWithOthers');
});
test('only active speech is cancelled; replacement, gap and late callbacks never advance a stale queue',async()=>{
  const d=device();
  const old=d.ios.saySequence(['unknown','two'],'alba',{gapMs:0,rate:.78});
  await tick();
  assert.equal(d.spoken[0].voice,'enhanced-uk');
  assert.equal(d.spoken[0].rate,.78);
  const current=d.ios.saySequence(['one','two'],'alba',{gapMs:5000});
  await tick();
  assert.equal(d.stops(),1);
  assert.equal(await old,false);
  d.spoken[0].onDone();
  d.players[0].fire({didJustFinish:true});
  await tick();
  d.ios.stopVoice();
  assert.equal(await current,false);
  assert.equal(d.players.length,1);
  const us=d.ios.say('one','us');
  await tick();
  assert.equal(d.spoken[1].language,'en-US');
  d.spoken[1].onDone();
  assert.equal(await us,'system');
});
test('fallback never repeats partially heard audio; sound is silent by default and stops on speech',async()=>{
  const d=device(),settings={};
  const engine=load('feedback.ios',{'react-native':{AppState:d.active},'expo-haptics':{},
    './feedbackPolicy':require('../src/feedbackPolicy'),'./pronunciation':d.ios,
    './preferences':{readPreference:k=>settings[k],writePreference:(k,v)=>{settings[k]=v;}}});
  engine.feedback('complete');
  assert.equal(d.players.length,0);
  engine.setCompletionSound(true,true);
  await tick();
  assert.ok(d.players[0].uri.endsWith('.wav'));
  const now=d.ios.say('one');
  await tick();
  assert.ok(d.players[0].released);
  engine.feedback('complete');
  assert.equal(d.players.length,2);
  d.players[1].fire({error:'interrupted'});
  await assert.rejects(now,/播放中断/);
  assert.equal(d.spoken.length,0);
  engine.setCompletionSound(false);
  assert.equal(settings.completionSound,'0');
});
test('quiet cue has silent edges and safe headroom; listening haptics do not stack on rapid replay',()=>{
  const tone=completionWave(),data=new DataView(tone.buffer);
  assert.equal(data.getUint32(40,true),tone.length-44);
  assert.equal(data.getInt16(44,true),0);
  assert.equal(data.getInt16(tone.length-2,true),0);
  const peak=Math.max(...Array.from(new Int16Array(tone.buffer,44),Math.abs));
  assert.ok(peak>1000&&peak<7000);
  let at=0,ticks=0;
  const h=createFeedback({selectionAsync:()=>{ticks++;}},()=>true,()=>at);
  h.play('listen');at=120;h.play('listen');at=210;h.play('listen');
  h.configure('off');at=520;h.play('listen');
  assert.equal(ticks,2);
});

test('live Alba is opt-in, prefers synthesis for a recorded word and falls back on old IPA',async()=>{
  const newIos=device({live:true});
  assert.equal(await newIos.ios.warmVoice('alba-live'),true);
  const current=newIos.ios.say('one','alba-live');
  await tick();assert.equal(newIos.players.length,1);
  assert.equal(newIos.players[0].uri,'live-one-true.wav');
  assert.equal(newIos.reads(),0);
  const generated=newIos.players[0].uri;
  newIos.players[0].fire({didJustFinish:true});assert.equal(await current,'alba');
  assert.equal(newIos.slots.has(generated),false);
  const oldIos=device();
  assert.equal(await oldIos.ios.warmVoice('alba-live'),false);
  const fallback=oldIos.ios.say('one','alba-live');
  await tick();assert.equal(oldIos.reads(),1);
  oldIos.players[0].fire({didJustFinish:true});assert.equal(await fallback,'alba');
  const defaultIos=device({live:true});
  const ordinary=defaultIos.ios.say('one','alba');
  await tick();assert.equal(defaultIos.reads(),1);
  assert.match(defaultIos.players[0].uri,/cixu-voice/);
  defaultIos.players[0].fire({didJustFinish:true});assert.equal(await ordinary,'alba');
});

test('changing or releasing a model interrupts active playback and cleans temporary audio',async()=>{
  const d=device({live:true});
  const current=d.ios.say('one','alba-live');
  await tick();assert.equal(d.players.length,1);
  const generated=d.players[0].uri;
  d.modelTransition();
  assert.equal(await current,null);
  assert.equal(d.players[0].released,true);
  assert.equal(d.slots.has(generated),false);
});
