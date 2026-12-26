'use strict';
const MAX=512*1024*1024;
const token=s=>typeof s==='string'&&/^[A-Za-z0-9._-]{1,40}$/.test(s)&&s!=='.'&&s!=='..';
// The Swift module independently verifies the raw manifest and Ed25519 signature.
// This parser only bounds UI/filesystem input; never treat it as authentication.
function parseManifest(json){
  if(typeof json!=='string'||json.length>65536)throw Error('模型清单过大');
  const m=JSON.parse(json);
  if(!['voice','meaning'].includes(m?.kind)||!token(m.version)||m.version.toLowerCase()==='active'||m.apiVersion!==1||
    !Array.isArray(m.files)||!m.files.length||m.files.length>64)throw Error('模型清单不兼容');
  let total=0;const seen=new Set();
  for(const f of m.files){
    let url;
    try{url=new URL(f.url);}catch{throw Error('模型地址无效');}
    const allowed=m.kind==='voice'?['Text.mlmodelc','Sound.mlmodelc','integrity.json']:
      ['Meaning.mlmodelc','characters.txt','meaning.bin','rank-words.json','integrity.json'];
    if(typeof f.path!=='string'||f.path.length>180||!f.path.split('/').every(token)||!allowed.includes(f.path.split('/')[0])||
      seen.has(f.path.toLowerCase())||url.protocol!=='https:'||url.username||url.password||
      !/^[0-9a-f]{64}$/.test(f.sha256)||!Number.isSafeInteger(f.size)||f.size<=0||f.size>MAX)throw Error('模型资源无效');
    const lower=f.path.toLowerCase(),parts=f.path.split('/'),top=parts[0];
    if(top.endsWith('.mlmodelc')?parts.length<2:parts.length!==1)throw Error('模型文件与目录结构不兼容');
    if([...seen].some(path=>lower.startsWith(path+'/')||path.startsWith(lower+'/')))throw Error('模型文件与目录路径冲突');
    seen.add(lower);total+=f.size;
    if(total>MAX)throw Error('模型资源过大');
  }
  return {...m,total};
}
module.exports={parseManifest};
