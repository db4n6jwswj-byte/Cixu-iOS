'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');

// The bootstrap deck, learner migrations and recovery code stay in JS. Each
// supplementary dictionary is a separate content-addressed Expo asset.
const dictionaries=[
  'examples','word-families','exam-examples','word-forms','phrases','exam-gre',
  'usage-core','exam-toefl','exam-ielts','usage-examples','exam-tem8','voice/lines',
];
function put(file,content){
  const bytes=Buffer.from(content);
  if(fs.existsSync(file)&&fs.readFileSync(file).equals(bytes))return;
  fs.writeFileSync(file,bytes);
}
function buildPacks(root){
  const out=path.join(root,'generated','lexical');
  fs.mkdirSync(out,{recursive:true});
  const entries=new Map();
  for(const name of dictionaries){
    const source=path.resolve(root,'assets',name+'.json');
    const raw=fs.readFileSync(source);
    JSON.parse(raw.toString('utf8'));
    const id='pack-'+name.replaceAll('/','-');
    const packed=zlib.gzipSync(raw,{level:9});
    const proxy=path.join(out,id+'.js');
    put(path.join(out,id+'.db'),packed);
    put(proxy,"'use strict';\nmodule.exports=require('../../src/readResource').readResource(require('./"+id+".db'),"+raw.byteLength+");\n");
    entries.set(source,proxy);
  }
  return entries;
}
function attach(config,root){
  const files=buildPacks(root);
  const prior=config.resolver.resolveRequest;
  config.resolver.resolveRequest=(ctx,request,platform)=>{
    if(platform==='ios'&&!ctx.dev&&request.endsWith('.json')&&request.startsWith('.')){
      const proxy=files.get(path.resolve(path.dirname(ctx.originModulePath),request));
      if(proxy)return {type:'sourceFile',filePath:proxy};
    }
    return (prior||ctx.resolveRequest)(ctx,request,platform);
  };
}
module.exports={dictionaries,buildPacks,attach};
