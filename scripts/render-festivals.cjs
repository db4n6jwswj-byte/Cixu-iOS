'use strict';

// Build-time only. Each scene paints at a deliberately small resolution.
// Pre-expand whole pixels before packaging so the phone compositor doesn't
// turn each pixel into a soft gradient. No JavaScript raster work on device.
const path=require('node:path');
const fs=require('node:fs');
const {PNG}=require('pngjs');
const W=200,H=424;
const output=path.join(__dirname,'..','assets','festivals');
const clamp=t=>Math.min(1,Math.max(0,t));
const hex=x=>Math.round(x).toString(16).padStart(2,'0');
function mix(a,b,t) {
  t=clamp(t);
  let result='#';
  for(let i=1;i<7;i+=2)result+=hex(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t);
  return result;
}
function paint(W=200,H=424,fill='#000000') {
  const pixels=Array.from({length:H},()=>Array(W).fill(fill));
  let seed=1521569;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function dot(x,y,c) {
    x=Math.round(x);y=Math.round(y);
    if(x>=0&&x<W&&y>=0&&y<H)pixels[y][x]=c;
  }
  function rect(x,y,w,h,c){
    x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
    if(w<=0||h<=0||x+w<=0||x>=W)return;
    for(let i=Math.max(0,y);i<Math.min(H,y+h);i++)pixels[i].fill(c,Math.max(0,x),Math.min(x+w,W));
  }
  function line(x,y,x2,y2,c){
    const n=Math.ceil(Math.max(Math.abs(x2-x),Math.abs(y2-y),1));
    for(let i=0;i<=n;i++)dot(x+(x2-x)*i/n,y+(y2-y)*i/n,c);
  }
  function ellipse(x,y,rx,ry,c){
    if(rx<0||ry<0)return;
    for(let j=Math.ceil(y-ry);j<=y+ry;j++){
      const d=rx*Math.sqrt(Math.max(0,1-((j-y)/(ry||1))**2));
      rect(Math.ceil(x-d),j,Math.floor(x+d)-Math.ceil(x-d)+1,1,c);
    }
  }
  function poly(vertices,c){
    const ys=vertices.map(q=>q[1]);
    for(let j=Math.ceil(Math.min(...ys));j<=Math.max(...ys);j++){
      const hits=[];
      for(let i=0;i<vertices.length;i++){
        const [x,y]=vertices[i],[u,v]=vertices[(i+1)%vertices.length];
        if((y<=j&&v>j)||(v<=j&&y>j))hits.push(x+(j-y)*(u-x)/(v-y));
      }
      hits.sort((a,b)=>a-b);
      for(let k=1;k<hits.length;k+=2)rect(Math.ceil(hits[k-1]),j,Math.floor(hits[k])-Math.ceil(hits[k-1])+1,1,c);
    }
    for(let i=0;i<vertices.length;i++)line(...vertices[i],...vertices[(i+1)%vertices.length],c);
  }
  function sky(stops){
    for(let y=0;y<H;y++){
      const i=stops.findIndex(s=>s[0]>=y);
      if(i<0)break;
      const [b,bCol]=stops.at(i);
      const [a,aCol]=stops[Math.max(0,i-1)];
      rect(0,y,W,1,i<=0?bCol:mix(aCol,bCol,(y-a)/(b-a)));
    }
  }
  function glow(x,y,rx,ry,col,alpha=1){
    for(let j=Math.max(0,Math.ceil(y-ry));j<=Math.min(H-1,y+ry);j++)
      for(let i=Math.max(0,Math.ceil(x-rx));i<=Math.min(W-1,x+rx);i++){
        const t=Math.hypot((i-x)/rx,(j-y)/ry);
        if(t<1)pixels[j][i]=mix(pixels[j][i],col,alpha*(1-t)**2);
      }
  }
  function sprite(x,y,pattern,palette){
    pattern.forEach((row,j)=>[...row].forEach((key,i)=>{if(palette[key])dot(x+i,y+j,palette[key]);}));
  }
  return {dot,rect,line,ellipse,poly,sky,glow,mix,rand,sprite,pixels};
}
// Protect small type from individual bright petals, sparkles and wakes.
// Limit local extremes only in the reading area. Leave the rest of the
// illustration untouched, including the skyline and foreground.
const highlights=new Set(['newyear','mother','national','double9','arbor','children','valentine','easter','laba','eve','lantern','labor','youth','solstice']);
const shadows=new Set(['newyear','labor','youth','arbor','children','teachers','national','laba']);
function protectLettering(pixels,dark){
  for(let y=139;y<319;y++){
    const weight=clamp(Math.min((y-139)/32,(319-y)/32));
    for(let x=0;x<W;x++){
      const c=pixels[y][x];
      const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
      const l=Math.sqrt(.213*r*r+.715*g*g+.072*b*b);
      const excess=dark?l-80:193-l;
      if(excess<=0)continue;
      // Roll off glints or the darkest planks behind the type, retaining
      // their hue, texture and the full exposure of the outside edge.
      const width=dark?17:23;
      const shoulder=excess-width*(1-Math.exp(-excess/width));
      const edge=clamp(Math.min(x,199-x)/10);
      pixels[y][x]=mix(c,dark?'#000000':'#ffffff',edge*weight*shoulder/(dark?l:255-l));
    }
  }
}
function render(id,dark,scale=6,live=false){
  const p=paint();
  const world=require('../src/festivals/worldPrints');
  if(Object.hasOwn(world,id))world[id](p,dark);
  else require('../src/festivals/'+id)(p,dark,live);
  if((dark?highlights:shadows).has(id))protectLettering(p.pixels,dark);
  const png=new PNG({width:W*scale,height:H*scale});
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const c=p.pixels[y][x];
    if(!/^#[a-f\d]{6}$/i.test(c))throw Error('Invalid color '+c+' at '+x+','+y);
    const value=parseInt(c.slice(1),16)*256+255;
    for(let j=0;j<scale;j++)for(let i=0;i<scale;i++)
      png.data.writeUInt32BE(value,4*((y*scale+j)*png.width+x*scale+i));
  }
  return PNG.sync.write(png,{colorType:2});
}
const extra=["newyear","eve","lantern","qingming","qixi","double9","solstice","laba","kitchen","labor","children","national","teachers","youth","arbor","valentine","women","mother","father","halloween","easter","thanks"];
const ids=['spring','river','moon','winter',...extra];
module.exports={paint,render};
if(require.main===module){
  fs.mkdirSync(output,{recursive:true});
  const arg=process.argv[2];
  if(arg&&arg!=='extra'&&!ids.includes(arg))throw Error('Unknown scene');
  for(const id of arg==='extra'?extra:arg?[arg]:ids)for(const dark of [false,true]){
    const buf=render(id,dark),name=id+(dark?'-night':'-day')+'.png';
    fs.writeFileSync(path.join(output,name),buf);
    console.log(name,buf.length);
    if(['river','moon','winter'].includes(id)){
      fs.mkdirSync(path.join(output,'live'),{recursive:true});
      fs.writeFileSync(path.join(output,'live',name),render(id,dark,6,true));
    }
  }
  if(!arg)require('./render-actors.cjs').save(output);
}
