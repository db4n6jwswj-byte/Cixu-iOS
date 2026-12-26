// Web/old IPA has no model interfaces.
export const modelCapabilities=async()=>({voice:false,meaning:false,externalModels:false});
export const releaseModels=async()=>{};
export const warmModels=async()=>false;
export const warmMeaning=async()=>false;
export const semanticWords=async()=>[];
export const synthesize=async()=>null;

export const registerModelAudioInterrupt=()=>{};
export const withModelTransition=async fn=>fn();
export const meaningRuntimeInfo=async()=>null;
export const setMeaningCacheSize=async()=>false;
export const clearMeaningCache=async()=>false;
