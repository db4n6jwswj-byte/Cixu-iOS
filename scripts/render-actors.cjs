'use strict';

// Small, transparent strips for the animated homepage only. Poses are
// drawn on the same logical pixel grid as the stills, never on the phone.
const fs=require('node:fs');
const path=require('node:path');
const {PNG}=require('pngjs');
const {paint}=require('./render-festivals.cjs');
const {actors,foxStride}=require('../src/festivalActors');
const tau=2*Math.PI;

function fox(p,i){
  const {dot,rect,line,ellipse,poly,sprite}=p;
  const coat='#eb7d37',copper='#b54429',tail='#d65e2f',tip='#fff2cb',boot='#352538',gold='#ffb050';
  // Eight poses of a double suspension gallop. Front paws plant, sweep
  // under the shoulder, then reach while the hind paws push off.
  const rest=i>=8;
  const bob=rest?(i===15?1:0):[0,1,1,0,-1,0,-1,-2][i];
  const y=10+bob;
  const shoulder=13,hip=rest?24:[24,23,21,21,22,25,25,25][i];
  const rear=rest?[22,17,25,17]:[
    [28,15,26,16],[26,16,22,17],[19,17,17,16],[14,17,16,16],
    [16,17,19,17],[22,17,25,17],[30,17,27,17],[32,12,30,14]][i];
  const front=rest?[11,17,14,17]:[
    [8,17,11,17],[10,17,14,17],[14,17,17,16],[18,17,17,15],
    [15,15,13,16],[10,15,12,14],[7,15,9,16],[4,12,6,14]][i];
  // The fox rises off the snow. Its shadow stays on the snow.
  const ground=18-(foxStride[i]||0);
  ellipse(18,ground,ground>18?10:13,1,'#294d894d');
  rect(7,ground,22,1,'#355e8135');
  function leg(x,k,pawX,pawY,near){
    const jointX=x+(pawX-x)*.45+k, jointY=(y+pawY)/2+.6;
    const color=near?coat:copper;
    for(let j=0;j<2;j++){
      line(x+j,y+1,jointX+j,jointY,color);
      line(jointX+j,jointY,pawX,pawY-1,copper);
    }
    line(pawX,pawY-1,pawX,pawY,boot);dot(pawX-1,pawY,boot);
  }
  leg(shoulder,1,front[2],front[3],false);
  leg(hip,-2,rear[2],rear[3],false);
  const lift=rest?[0,2,4,1,3,5,2,3][i-8]:[2,0,-1,-2,-1,1,3,3][i];
  for(let j=0;j<12;j++){
    const t=j/11,x=hip+j,y0=Math.round(y+1+2*Math.sin(t*3.6)-lift*t);
    const r=j>9?1:j>2?2:1;
    rect(x,y0-r,1,2*r+1,j>8?tip:tail);
    dot(x,y0-r,j>8?'#fffce5':coat);dot(x,y0+r,j>8?'#ffd6ad':copper);
  }
  poly([[10,y-2],[16,y-4],[hip-2,y-3],[hip+2,y-2],[hip+2,y+2],[18,y+2],[13,y+4],[9,y+2]],coat);
  line(11,y-2,17,y-4,gold);line(14,y+3,hip,y+1,tip);
  leg(shoulder,1,front[0],front[1],true);
  leg(hip-1,-2,rear[0],rear[1],true);
  const head=y-7+(rest?[0,4,-1,2,6,5,-1,1][i-8]:0);
  if(i===9||i===11||i===12||i===13)line(10,y,10,head+4,coat);
  const ear=i===14;
  const shut=ear||i===12;
  sprite(2,head,[
    ear?'....k........':'....k...k....',ear?'....kr....kk.':'....kr..rk...',
    ear?'....krooorr..':'....kroorr...','...rooooorro.',
    shut?'..rowooooooro':'..rowkoooooro','kwwwwwooooorr','.kwwwwwooorr.','...wwwwwoor..','.....wwwor...'
  ],{k:boot,r:copper,o:coat,w:tip});
  if(shut)line(6,head+5,8,head+5,copper);
  if(i===10)dot(6,head-1,boot);
  if(i===1||i===4||i===5){
    rect(27,16,4,1,'#fcffffdd');dot(33,15,'#f5feffff');dot(31,14,'#d1eafd');
  }
}

function carp(p,i){
  const {ellipse,line,rect,dot,poly}=p;
  const phase=tau*i/8,ivory='#ffe6c6',red='#ed7654',shadow='#ae5760',fin='#96b3dc',light='#fff5d8';
  const cx=y=>Math.round(14+(.5+6.4*(y/38)**2)*Math.sin(phase-y*.14));
  const x=cx(14),fan=Math.cos(phase);
  for(const side of [-1,1]){
    const u=x+side*10;
    poly([[x+side*3,11],[u,14+side*fan],[u+side,19+side*fan],[x+side*3,17]],fin);
    line(x+side*4,13,u,17+side*fan,'#d5d8e9');
    dot(u,18+side*fan,ivory);
  }
  // The travelling body wave increases in amplitude towards the fork.
  for(const side of [-1,1]){
    const u=cx(35)+side*6;
    poly([[cx(26),26],[cx(30)+side*4,30],[u,36],[cx(34)+side*2,34],[cx(30),31]],fin);
    line(cx(27),27,u,35,ivory);
    line(cx(29),29,cx(34)+side*3,33,red);
  }
  for(let y=3;y<=29;y++){
    const r=Math.round(y<9?Math.sqrt(25-(y-8)**2)*.85+1:5-4*((y-9)/20)**1.25);
    for(let dx=-r;dx<=r;dx++){
      const patch=(y<8&&dx<=1)||(y>10&&y<17&&dx>Math.sin(y)*2-1)||(y>=17&&y<21&&dx<1)||(y>=24&&y<=26);
      dot(cx(y)+dx,y,patch?(dx<=-r+1?shadow:red):dx<=-r+1?'#bcbfd0':ivory);
    }
  }
  for(const side of [-1,1])dot(cx(7)+side*4,7,'#3e3856');
  rect(cx(5)-1,5,2,1,light);line(cx(9)+3,9,cx(14)+3,14,light);
  for(const y of [9,16,22])rect(cx(y)-5,y,10,1,'#bad4dfab');
}

function lotus(p,i){
  const {rect,line,dot,poly,ellipse}=p;
  const x=17,y=12,phase=i*tau/6;
  for(let j=11;j>0;j--)ellipse(x,y-2,j,j*.8,'#ffb039'+(12+(11-j)*10).toString(16).padStart(2,'0'));
  for(let j=0;j<9;j++){
    const w=1+Math.round((9-j)*(.65+.3*Math.cos(phase+j)));
    const u=x+Math.round(Math.sin(phase+j*.8)*2);
    rect(u-w/2,y+3+2*j,w,1,'#ffce6b'+(215-j*19).toString(16));
  }
  for(const d of [-1,1]){
    line(x+d*10,y+2,x+d*14,y+1,'#ffe9aa98');
    rect(x+d*9-2,y+4,5,1,'#b5d9fd9b');
    poly([[x,y],[x+d*11,y-6],[x+d*9,y-1],[x,y+1]],'#db5458');
    line(x+d*11,y-6,x,y-1,'#ffbd80');
    line(x+d*7,y-6,x,y,'#ffd369');
  }
  poly([[x,y-6],[x+3,y-1],[x,y+1],[x-3,y-1]],'#ff9352');
  rect(x-1,y-6,3,5,'#ffdc76');
  rect(x,y-7,1,6,'#fffbce');dot(x+Math.sin(phase),y-8+Math.cos(phase),'#fffbce');
}

function fly(p,i){
  const {line,dot}=p;
  const reach=[9,6,3,7][i];
  for(const side of [-1,1]){
    for(const d of [-1,1]){
      const end=12+side*reach;
      line(12,6,end,6+3*d,'#f8ffdd');
      line(12,6,end-side*2,6+4*d,'#b3fff5');
    }
  }
  line(13,5,7,12,'#bc3227');line(13,5,8,12,'#f96141');
  dot(13,4,'#362c44');dot(14,5,'#362c44');dot(12,6,'#ffcc54');
}

function blossom(p,i){
  const {ellipse,dot}=p;
  const t=i*tau/8,axis=Math.max(.18,Math.abs(Math.cos(t)));
  for(let j=0;j<5;j++){
    const theta=j*tau/5+t;
    const x=6+Math.cos(theta)*3,y=6+Math.sin(theta)*3*axis;
    ellipse(x,y,2,2*axis,j%2?'#e14360':'#aa2142');
    dot(x,y-1,'#ffa396');
  }
  dot(6,6,'#ffde89');dot(5,6,'#ffba55');
}

const draw={fox,carp,lotus,fly,blossom};
function render(kind,scale=5){
  const [w,h,count]=actors[kind];
  const png=new PNG({width:w*count*scale,height:h*scale});
  for(let i=0;i<count;i++){
    const p=paint(w,h,null);
    if(draw[kind])draw[kind](p,i);
    else require('./season-actors.cjs').draw(kind,p,i);
    p.pixels.forEach((row,y)=>row.forEach((color,x)=>{
      const rgba=color?parseInt(color.slice(1)+(color.length===7?'ff':''),16):0;
      for(let a=0;a<scale;a++)for(let b=0;b<scale;b++)
        png.data.writeUInt32BE(rgba,4*((y*scale+a)*png.width+(x+i*w)*scale+b));
    }));
  }
  return PNG.sync.write(png);
}
function save(output){
  const dir=path.join(output,'live');
  fs.mkdirSync(dir,{recursive:true});
  for(const kind of Object.keys(actors))fs.writeFileSync(path.join(dir,kind+'.png'),render(kind));
}
module.exports={render,save};
