'use strict';

// Cold starts are owned by expo-updates. Manual checks never reload the app.
let checking;
function checkManually(api) {
  if (checking) return checking;
  checking = (async () => {
    const result = await api.checkForUpdateAsync();
    if (!result.isAvailable && !result.isRollBackToEmbedded) return 'current';
    const fetched = await api.fetchUpdateAsync();
    return fetched.isNew || fetched.isRollBackToEmbedded ? 'ready' : 'current';
  })().finally(() => { checking = undefined; });
  return checking;
}

function updateStatus(native, manual) {
  if (native.isRestarting || manual === 'restarting') return 'restarting';
  if (native.isUpdatePending || manual === 'ready') return 'ready';
  if (native.isDownloading) return 'downloading';
  if (native.isChecking || native.isStartupProcedureRunning) return 'checking';
  return manual;
}

// Only read the launch constants. A pending download may already have its
// own timestamps, but it does not become the running version until reload.
function runningVersion(api, development, projectVersion) {
  const installed=development ? projectVersion : api.runtimeVersion || projectVersion;
  if (development) return {installed,update:'开发版'};
  if (api.isEmbeddedLaunch || api.isEnabled===false) return {installed,update:'内置版'};
  // Use the release time in Beijing, independent of device locale and zone.
  if (api.createdAt instanceof Date) {
    const local=new Date(api.createdAt.getTime()+8*60*60*1000);
    if (Number.isFinite(local.getTime())) {
      const stamp=local.toISOString().slice(0,19).replace(/[-:]/g,'').replace('T','.');
      return {installed,update:stamp};
    }
  }
  const tail=api.updateId?.trim().slice(-8).toUpperCase();
  return {installed,update:tail ? 'ID '+tail : '版本未知'};
}

// Manifest entries describe changes, not network traffic. An earlier
// installation may already have cached a content-identical file.
function resourceChanges(current,next) {
  const keys=m=>Array.isArray(m?.assets)?m.assets.map(a=>a?.hash||a?.key):null;
  const before=keys(current),after=keys(next);
  if(!before||!after||[...before,...after].some(k=>typeof k!=='string'||!k))return null;
  const present=new Set(before),unique=new Set(after);
  const changed=[...unique].filter(key=>!present.has(key)).length;
  return {changed,unchanged:unique.size-changed};
}
function appliedDiff(logs,id){
  if(!id||!Array.isArray(logs))return false;
  return logs.some(e=>typeof e?.updateId==='string'&&e.updateId.toLowerCase()===id.toLowerCase()
    &&/^(?:Applied diff for asset\b|patch successfully applied\b)/i.test(e.message||''));
}
module.exports = {checkManually, updateStatus, runningVersion, resourceChanges, appliedDiff};
