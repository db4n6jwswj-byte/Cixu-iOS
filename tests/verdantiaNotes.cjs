'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {stops,notes,noteIndex,step,turn}=require('../src/verdantiaNotes');

test('each location in the city has three voiced, lookup-ready bilingual examples',()=>{
  const deck=require('../assets/book.json'),edition=require('../assets/reading-edition.json');
  const school=new Set([...deck.cards,...edition.additions].map(c=>c.word).filter(w=>!Object.hasOwn(edition.retired,w)));
  const clips=require('../assets/Alba.json');
  assert.equal(stops.length,5);
  assert.equal(notes.length,15);
  assert.equal(new Set(notes.map(n=>n.word)).size,15);
  for(const [i,n] of notes.entries()){
    assert.equal(n.stop,Math.floor(i/3));
    assert.equal(n.place,stops[n.stop].place);
    assert.equal(n.en.split(n.word).length,2);
    assert.match(n.en,new RegExp('\\b'+n.word+'\\b'));
    assert.match(n.zh,/[一-龥]。$/);
    assert.match(n.ipa,/^\/.+\/$/);
    assert.match(n.meaning,/^[nv]\. .+/);
    assert.ok(school.has(n.word),n.word);
    assert.ok(clips[n.word]?.[1]>0,n.word);
  }
});

test('44-point pins stay separate and fully on the plate at 320pt',()=>{
  const w=320,h=w/1.5;
  for(const [i,a] of stops.entries()){
    assert.ok(a.x*w>=22&&a.x*w<=w-22&&a.y*h>=40&&a.y*h<=h-4);
    for(const b of stops.slice(0,i)){
      assert.ok(Math.abs(a.x-b.x)*w>44||Math.abs(a.y-b.y)*h>44);
    }
  }
});

test('a remembered word restores its place and the circular walk is reversible',()=>{
  for(const [i,note] of notes.entries()){
    assert.equal(noteIndex(note.word),i);
    assert.equal(step(step(i,1),-1),i);
    assert.equal(step(step(i,-1),1),i);
  }
  assert.equal(step(0,-1),notes.length-1);
  assert.equal(step(notes.length-1,1),0);
  for(const stale of [undefined,null,'removed',2])assert.equal(noteIndex(stale),0);
});

test('a burst of walk taps composes before a render, across stops and both ends',()=>{
  const start=Object.freeze({index:noteIndex('cascade'),story:false});
  const back={type:'step',by:-1},next={type:'step',by:1};
  const run=(...actions)=>actions.reduce(turn,start);
  assert.equal(notes[run(back).index].word,'sprint');
  assert.equal(notes[run(back,back).index].word,'relay');
  assert.equal(run(...Array(10).fill(back)).index,14);
  assert.deepEqual(run(...Array(15).fill(back)),start);
  assert.deepEqual(run(back,back,next,next),start);
  const falls={type:'pin',stop:3},story={type:'story'};
  assert.equal(notes[run(falls,falls).index].word,'drift');
  assert.deepEqual(run(falls,story,falls),run(falls));
  assert.deepEqual(run(falls,story,back,story),run(falls));
  assert.deepEqual(run(back,falls),start);
});
