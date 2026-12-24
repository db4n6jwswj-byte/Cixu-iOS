'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {buildIndex,atlasIndex,wordRelations,selectNodes,sameEvidence,starLayout,pageSize,paperLimit,
  restoreTrail,visitWord}=require('../src/wordRelations');

test('the same spelling in different books opens the selected id, independent of dictionary searches',()=>{
  const stock={id:'stock',deck:'内置',word:'illustrate'};
  const mine={id:'mine',deck:'个人',word:'Illustrate'};
  const dictionary={word:'illustrate',dictionary:true};
  const first=restoreTrail(null,[stock,mine],stock);
  const second=visitWord(first,mine);
  assert.deepEqual(second.map(frame=>frame.card.id),['stock','mine']);
  const third=visitWord(second,dictionary);
  assert.equal(third.length,3);
  assert.equal(visitWord(third,{...dictionary,word:'Illustrate'}).length,3);
  assert.equal(visitWord(third,mine).at(-1).card.id,mine.id);
  assert.equal(visitWord(third,stock).length,1);
});

test('return from details rebinds priority and edits but resets stale filters after a rename',()=>{
  const stock={id:'stock',word:'illustrate',deck:'内置'};
  const mine={...stock,id:'mine',deck:'个人'};
  const saved=[stock,mine].map(card=>Object.freeze({card,filter:'sense',page:3,picked:'exemplify'}));
  const changed={...mine,priorityAt:100,meaning:'图解'};
  const live=restoreTrail(saved,[changed,stock],stock);
  assert.equal(live[1].card,changed);
  assert.equal(live[1].picked,'exemplify');
  const renamed={...changed,word:'narrate'};
  const restored=restoreTrail(live,[stock,renamed],stock);
  assert.deepEqual(restored[1],{card:renamed,filter:'all',page:0,picked:''});
  assert.deepEqual(restoreTrail(saved,[stock],stock).map(frame=>frame.card.id),['stock']);
  assert.equal(restoreTrail(undefined,[renamed],mine)[0].card,renamed);
  assert.equal(saved[1].card.word,'illustrate');
});

const book={
  paperIndex:[
    {id:'2026-beijing',year:2026,title:'北京真题',group:'real'},
    {id:'bj-haidian-2023-1',year:2023,title:'海淀一模',group:'mock'},
    {id:'2024-shanghai',year:2024,title:'上海卷',group:'real'},
  ],
  cards:[
    {word:'work',papers:[0,0,1,2]},
    {word:'effort',papers:[0,1,2]},
    {word:'efficient',papers:[1,2]},
    {word:'workshop',papers:[0],choicesOnly:[0]},
    {word:'office',papers:[2]},
    {word:'role',papers:[]},
    {word:'stress',papers:[]},
  ],
};
const pairs={work:['work under pressure','在压力下工作'],role:['a role under pressure','压力下的角色'],
  stress:['stress at work','工作中的压力'],workshop:['the workshop','研讨会']};
const index=buildIndex(book,w=>pairs[w]?{patterns:[pairs[w]]}:null);

test('co-occurrence only counts distinct body matches and prioritizes Beijing, even without region metadata',async()=>{
  const nodes=selectNodes(wordRelations(await index,'work'),'paper');
  assert.deepEqual(nodes.map(n=>n.word),['effort','efficient','office']);
  assert.match(nodes[0].link.title,/3 份试卷正文，北京卷 2 份/);
  assert.match(nodes[0].link.detail,/北京真题/);
  assert.match(nodes[1].link.detail,/海淀一模/);
  assert.deepEqual(wordRelations(await index,'workshop').filter(n=>n.links.some(l=>l.kind==='paper')),[]);
});

test('whole-word and shared collocation evidence is explicit, with no word family guessed from spelling',async()=>{
  const rows=selectNodes(wordRelations(await index,'work'),'phrase');
  assert.deepEqual(rows.map(n=>n.word),['pressure','stress','role']);
  assert.match(rows.at(-1).link.detail,/work under pressure.*\na role under pressure/);
  assert.equal(rows.some(n=>n.word==='workshop'),false);
  assert.equal(selectNodes(wordRelations(await index,'work'),'form').length,0);
});

test('one visible node keeps its different sources, and each synonym is scoped to its definition',async()=>{
  const data=Object.freeze({key:'work',forms:[['过去式','worked'],['原形','work']],
    senses:[['v.','exert oneself',['labor','toil','Work']],['n.','a task',['effort','piece_of_work']]]});
  const rows=wordRelations(await index,'work',data);
  const all=selectNodes(rows),near=selectNodes(rows,'sense'),papers=selectNodes(rows,'paper');
  assert.deepEqual(all.slice(0,4).map(n=>n.link.kind),['sense','phrase','form','paper']);
  assert.equal(all.length,new Set(all.map(n=>n.key)).size);
  assert.equal(all.some(n=>n.key==='work'),false);
  assert.equal(all.find(n=>n.key==='effort').links.length,2);
  assert.equal(papers.find(n=>n.key==='effort').link.kind,'paper');
  assert.equal(sameEvidence(near[0],near[1]),true);
  assert.equal(sameEvidence(near[1],near[2]),false);
  assert.match(near[2].link.detail,/a task/);
  assert.equal(near[3].word,'piece of work');
  const forms=selectNodes(wordRelations(await index,'worked',data),'form');
  assert.deepEqual(forms.map(n=>n.word),['work']);
});

test('the chart fits one to eight nonoverlapping native touch targets on compact and wide screens',()=>{
  for (const width of [280,300,355,373,560]) for (let n=1;n<=pageSize;n++) {
    const h=n<=4?221:280;
    const slots=starLayout(width,h,n);
    assert.equal(slots.length,n);
    for (const [i,a] of slots.entries()) {
      assert.ok(a.left>=0&&a.left+a.width<=width&&a.top>=0&&a.top+a.height<=h);
      assert.ok(a.width>=44&&a.height>=44);
      assert.ok(a.top+a.height<h/2-22||a.top>h/2+22);
      for (const b of slots.slice(i+1)) {
        assert.ok(a.left+a.width<=b.left||b.left+b.width<=a.left||a.top+a.height<=b.top||b.top+b.height<=a.top);
      }
    }
  }
});

test('the real corpus supports all study words, with a bounded result even on a common word',async()=>{
  const original=require('../src/readingBook');
  const index=await atlasIndex();
  assert.equal(index,await atlasIndex());
  assert.equal(index.papers.filter(p=>p.bj).length,84);
  for (const {word} of original.cards) {
    const data=index.words.get(word);
    assert.ok(data.papers.some(id=>index.papers[id].words.length>1)||wordRelations(index,word).length,word);
  }
  const rows=wordRelations(index,'illustrate');
  assert.ok(selectNodes(rows,'phrase').some(n=>n.word==='point'));
  assert.equal(selectNodes(rows,'paper').length,paperLimit);
  assert.deepEqual(wordRelations(index,'definitely-no-such-lookup'),[]);
});
