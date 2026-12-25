'use strict';
// Browser/old IPA do not expose model management. iOS implementation is
// available only if the release owner embeds a publisher key in its IPA.
module.exports={
  createModelDownloads:()=>({
    enabled:async()=>false,
    install:async()=>{throw Error('当前安装包不支持签名模型更新');},
    pause:async()=>false, select:async()=>false, versions:async()=>[],
  })
};
