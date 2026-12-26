'use strict';
// Validate actual native bundle contents before packaging an IPA. This does
// not load Core ML; Xcode and physical-device inference remain separate tests.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const base=path.join(__dirname,'../modules/cixu-widgets/ios');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function manifestAt(folder,kind){
  const manifest=JSON.parse(fs.readFileSync(path.join(folder,'integrity.json'),'utf8'));
  const entries=Object.entries(manifest.files||{});
  if(entries.length<1||entries.length>64)throw Error('Invalid '+kind+' model manifest');
  const required=kind==='Voice'?['Text.mlmodelc/','Sound.mlmodelc/']:['Meaning.mlmodelc/','meaning.bin','rank-words.json','characters.txt'];
  for(const name of required){
    if(!entries.some(([key])=>name.endsWith('/')?key.startsWith(name):key===name))throw Error('Missing '+kind+' model component: '+name);
  }
  const real=fs.realpathSync(folder),declared=new Set(entries.map(([name])=>name));
  function visit(dir,prefix=''){
    for(const item of fs.readdirSync(dir,{withFileTypes:true})){
      const relative=prefix+item.name,target=path.join(dir,item.name);
      if(item.isDirectory())visit(target,relative+'/');
      else if(!item.isFile()||(!declared.has(relative)&&!['integrity.json','Info.plist'].includes(relative)))throw Error('Unexpected file in '+kind+' resource: '+relative);
    }
  }
  visit(folder);
  for(const [name,hash] of entries){
    if(!name||name.split('/').some(part=>!part||part==='.'||part==='..'||part.includes('\\'))||!/^([0-9a-f]{64})$/.test(hash))throw Error('Invalid relative model path: '+name);
    const target=path.join(folder,name),stat=fs.lstatSync(target);
    if(!stat.isFile()||stat.isSymbolicLink()||!fs.realpathSync(target).startsWith(real+path.sep)||sha(target)!==hash)throw Error('Model checksum or path mismatch: '+kind+'/'+name);
  }
  return manifest;
}
function verify(root=base,app){
  const assets=[];
  for(const kind of ['Meaning','Voice']){
    const folder=path.join(root,kind),bundle=app?path.join(app,'Cixu'+kind+'.bundle'):null;
    if(!fs.existsSync(folder)){
      if(kind==='Meaning')throw Error('Required Meaning resources missing');
      if(bundle&&fs.existsSync(bundle))throw Error('Unexpected stale Voice bundle; regenerate the iOS project without unlicensed weights');
      assets.push({kind,included:false});continue;
    }
    const manifest=manifestAt(folder,kind);
    if(bundle){
      if(!fs.existsSync(bundle))throw Error('Missing '+kind+' resource bundle in archived app');
      const actual=manifestAt(bundle,kind);
      if(sha(path.join(bundle,'integrity.json'))!==sha(path.join(folder,'integrity.json'))||Object.keys(actual.files).length!==Object.keys(manifest.files).length)throw Error('Archive manifest mismatch: '+kind);
    }
    assets.push({kind,included:true,files:Object.keys(manifest.files).length});
  }
  return assets;
}
if(require.main===module){
  try{
    const app=process.argv[2];
    if(app&&!fs.statSync(app).isDirectory())throw Error('Expected archived .app directory');
    console.log(JSON.stringify(verify(base,app),null,2));
  }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={verify,manifestAt};
