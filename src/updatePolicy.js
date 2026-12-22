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

module.exports = {checkManually, updateStatus, runningVersion};
