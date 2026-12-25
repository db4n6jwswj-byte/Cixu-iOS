'use strict';
const specs=Object.freeze({
  goal:{label:'每日新词上限',unit:'个新词',limits:[1,200],presets:[5,10,20,30,50]},
  groupSize:{label:'每组词数',unit:'个词',limits:[5,100],presets:[5,10,20,50,100]},
  retention:{label:'目标记忆保持率',unit:'%',limits:[70,99],presets:[80,85,90,95,99]},
});
function learningSettingSpec(setting){return specs[setting]??specs.goal;}
function settingInputLabel(setting,n){
  return setting==='retention'?n+'%':setting==='groupSize'?'每组 '+n+' 个词':'每天 '+n+' 个新词';
}
function lastGroupFill(count,groupSize){
  if(!Number.isInteger(count)||count<=0||!Number.isInteger(groupSize)||groupSize<=0)return 0;
  return Math.ceil(((count-1)%groupSize+1)/groupSize*5);
}
module.exports={learningSettingSpec,settingInputLabel,lastGroupFill};
