const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
for (const ext of ['db','wasm']) {
  if (!config.resolver.assetExts.includes(ext)) config.resolver.assetExts.push(ext);
}
// Only OTA exports have the complete Expo Updates local-asset map. Keep
// embedded builds, dev clients and the web fallback self-contained.
if(process.env.CIXU_PACK_UPDATE==='1' || process.argv.includes('export')){
  require('./scripts/resource-packs.cjs').attach(config,__dirname);
}
module.exports = config;
