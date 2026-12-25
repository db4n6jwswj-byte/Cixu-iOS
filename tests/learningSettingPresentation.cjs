'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {learningSettingSpec,settingInputLabel,lastGroupFill}=require('../src/learningSettingPresentation');
test('daily goal, group size and retention each have their own visible/accessible range and unit',()=>{
 for(const [key,limits,unit,label] of [['goal',[1,200],'个新词','每日新词上限'],['groupSize',[5,100],'个词','每组词数'],['retention',[70,99],'%','目标记忆保持率']]){
  const spec=learningSettingSpec(key);assert.deepEqual(spec.limits,limits);assert.equal(spec.unit,unit);assert.equal(spec.label,label);
  assert.ok(spec.presets.every(n=>n>=limits[0]&&n<=limits[1]));
 }
 assert.equal(settingInputLabel('groupSize',100),'每组 100 个词');assert.equal(settingInputLabel('retention',90),'90%');
 assert.equal(lastGroupFill(10,10),5);assert.equal(lastGroupFill(12,10),1);assert.equal(lastGroupFill(17,10),4);assert.equal(lastGroupFill(0,10),0);
 for(const file of ['FormControls.js','FormControls.ios.js','Sheets.js'])assert.match(fs.readFileSync(require.resolve('../src/'+file),'utf8'),/learningSettingPresentation/);
});
