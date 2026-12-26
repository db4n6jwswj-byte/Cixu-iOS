'use strict';
// A binary/API or persisted schema change requires a new runtime. A JS-only
// release may change the feature version while keeping all three boundaries.
const NATIVE_API=3, LEARNER_SCHEMA=3, MODEL_CONTRACT=1;
const RUNTIME=`cixu-ios-n${NATIVE_API}-db${LEARNER_SCHEMA}-m${MODEL_CONTRACT}`;
const matrix=Object.freeze({nativeApi:NATIVE_API,learnerSchema:LEARNER_SCHEMA,modelContract:MODEL_CONTRACT});
function acceptsManifest(manifest,runtime){
  if(runtime!==RUNTIME||manifest?.runtimeVersion!==runtime)return false;
  const c=manifest.extra?.expoClient?.extra?.cixuCompatibility??manifest.extra?.cixuCompatibility;
  return !!c&&Object.keys(matrix).every(key=>c[key]===matrix[key]);
}
function checkSchema(version){
  if(!Number.isInteger(version)||version<0||version>LEARNER_SCHEMA){
    throw Object.assign(Error('此学习数据库来自不兼容的版本，已停止写入。请使用较新版本打开。'),{code:'SCHEMA_INCOMPATIBLE'});
  }
}
module.exports={NATIVE_API,LEARNER_SCHEMA,MODEL_CONTRACT,RUNTIME,matrix,acceptsManifest,checkSchema};
