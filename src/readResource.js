'use strict';

// expo-updates stages and validates every referenced asset before activating
// the new manifest. Use Metro's module cache, not a second mutable file cache.
function unpack(bytes,length){
  const {gunzipSync,strFromU8}=require('fflate');
  if(!Number.isSafeInteger(length)||length<1||length>16*1024*1024||
    bytes.length<18||bytes[0]!==31||bytes[1]!==139||
    new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(bytes.length-4,true)!==length){
    throw Error('词典资源大小不符');
  }
  const decoded=gunzipSync(bytes);
  if(decoded.length!==length)throw Error('词典资源不完整');
  return JSON.parse(strFromU8(decoded));
}

function readResource(id,length){
  const {Asset}=require('expo-asset');
  const {File}=require('expo-file-system');
  const asset=Asset.fromModule(id);
  const uri=asset.localUri||asset.uri;
  if(!uri||!uri.startsWith('file:'))throw Error('离线资源未就绪');
  return unpack(new File(uri).bytesSync(),length);
}
module.exports={readResource,unpack};
