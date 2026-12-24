'use strict';
// Writes still-art.js as four pages of HTML, 1254 by 843. A browser turns each
// of them into still-<name>-<day|night>.png for build-wallpapers.py stills <folder>.
// Usage: node scripts/render-stills.cjs <folder>
const path=require('node:path'),R=path.join(__dirname,'../'),req=require;
const babel=req('@babel/core'),React=req('react'),S=req('react-dom/server');
const at=n=>require.resolve(n,{paths:[R+'node_modules',R+'node_modules/expo/node_modules',R+'node_modules/react-native']});
const {code}=babel.transformFileSync(R+'scripts/still-art.js',{babelrc:false,configFile:false,plugins:[at('@babel/plugin-transform-react-jsx'),at('@babel/plugin-transform-modules-commonjs')]});
const svg=new Proxy({},{get:(_,k)=>{if(k==='__esModule')return true;const tag=k==='default'?'svg':k[0].toLowerCase()+k.slice(1);
 return ({accessible,children,...p})=>React.createElement(tag,p,children);}});
const m={exports:{}};new Function('require','module','exports','process',code)(n=>n==='react-native-svg'?svg:req(n),m,m.exports,{env:{}});
const H=215;
for(const id of['cape','folio'])for(const dark of[false,true]){
 const s=S.renderToStaticMarkup(React.createElement(m.exports.StillArt,{id,dark,frame:H,home:true}));
 require('fs').writeFileSync(path.join(process.argv[2],'still-'+id+(dark?'-night':'-day')+'.html'),'<body style="margin:0"><div style="width:1254px;height:'+Math.round(H*1254/320)+'px">'+s+'</div>');
}
