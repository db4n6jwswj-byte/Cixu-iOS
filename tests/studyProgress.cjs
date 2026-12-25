'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {progressSegments}=require('../src/studyProgress');
test('responsive pixel progress fits 13/50/100-word groups and preserves all original intervals',()=>{
 for(const width of [180,240,272,342,390,768])for(const total of [1,5,13,50,100,200]){
  const ranges=progressSegments(total,width);assert.ok(ranges.length<=Math.min(24,total));
  assert.equal(ranges[0][0],0);assert.equal(ranges.at(-1)[1],total);
  assert.ok(ranges.length*12+(ranges.length-1)*6<=width);
  for(let i=0;i<ranges.length;i++){
   assert.ok(ranges[i][1]>ranges[i][0]);if(i)assert.equal(ranges[i][0],ranges[i-1][1]);
  }
  for(let i=0;i<total;i++)assert.equal(ranges.filter(([a,b])=>a<=i&&i<b).length,1);
 }
 assert.deepEqual(progressSegments(5,240),[[0,1],[1,2],[2,3],[3,4],[4,5]]);
});
