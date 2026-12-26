'use strict';

// Both the horizon and the reading area share this pixel drawing kit.
function studio(p,d){
  const {poly,ellipse:E,rect:R,line:L,rand:r,dot:D,mix:M,sky,glow:G}=p;
  const c=(day,night)=>d?night:day;
  const cream=c('#fff7d7','#ffdf96');
  function field(top,horizon,base){sky([[0,base],[44,top],[113,horizon],[423,horizon]]);}
  function specks(x,y,w,h,n,a,b){
    for(let i=0;i<n;i++)D(x+w*r(),y+h*r(),M(a,b,r()));
  }
  function star(x,y,s,a){
    L(x-s,y,x+s,y,a); L(x,y-s-1,x,y+s+1,a);D(x,y,'#fffde2');
  }
  function hills(y,k,base,light){
    for(let x=0;x<200;x++){
      const h=Math.floor(y-Math.sin(x*.036+k*2)*6-Math.cos(x*.085+k)*4-r()*2);
      L(x,h,x,y+14,base);L(x,h,x,h+1+r()*2,light);
    }
  }
  function cloud(x,y,w,a){
    for(let j=0;j<9;j++)E(x+w*(r()-.5),y-2*r(),w*(.07+r()*.16),r()*4+1,a);
    R(x-w*.6,y,w*1.25,2,a);R(x+w*.2,y+4,w*.6,1,a);
  }
  function leaf(x,y,u,v,a,b){
    const mx=x+u*.52,my=y+v*.52;
    poly([[x,y],[mx-v*.24,my+u*.24],[x+u,y+v],[mx+v*.21,my-u*.21]],a);
    poly([[x,y],[mx-v*.17,my+u*.17],[x+u,y+v]],b);
  }
  function rose(x,y,s,kind=0){
    const [a,b,h,z]=[['#811938','#d33550','#fe6c73','#ffb690'],['#aa4562','#ec7990','#ffb8b1','#ffecce'],
      ['#b66b3f','#f6af61','#ffe090','#fff6d1']][kind];
    E(x,y+1,s,s*.81,a);
    for(let j=0;j<3;j++){
      let radius=s*(.72-j*.24);
      for(let i=0;i<7;i++){
        const t=(i+j*.61)*Math.PI*2/7,px=x+radius*Math.cos(t),py=y+radius*.79*Math.sin(t)-j;
        E(px,py,radius*.49+1,radius*.39+1,i<4?b:h);
        E(px-1,py-1,radius*.34+1,radius*.26+1,i<4?h:z);
        E(px,py+1,radius*.35,radius*.24,i<4?a:b);
      }
    }
    D(x,y-2,z);
  }
  function pollen(x,y,w,h,n){
    for(let i=0;i<n;i++){const a=x+r()*w,b=y+r()*h; if(i%9===0)star(a,b,1,cream);else D(a,b,cream);}
  }
  return {...p,E,R,L,D,M,G,r,c,cream,field,specks,star,hills,cloud,leaf,rose,pollen};
}

function valentine(p,d){
  const {c,E,L,G,poly,cream,pollen}=studio(p,d);
  const wine=c('#992244','#702246'),seal='#ba2441';
  ground(studio(p,d),'valentine');
  const a='#af5754',paper=c('#fff2d1','#f7c49c');
  poly([[54,76],[98,44],[149,71],[151,117],[57,123]],a);
  poly([[56,76],[98,47],[147,72],[105,105]],'#d88372');
  const lift=p.cue==='letter'?Math.round(4-4*Math.cos(2*Math.PI*p.time)):0;
  poly([[63,65-lift],[132,55-lift],[139,95],[69,105]],paper);
  for(let j=0;j<4;j++)L(77,73+j*5-lift,123-j*4,66+j*5-lift,'#ca967e');
  poly([[54,76],[103,99],[149,71],[151,117],[57,123]],'#ffd9ad');
  poly([[57,122],[103,93],[151,116]],'#edaa89');
  L(57,121,103,93,cream);L(103,93,150,115,cream);
  E(103,97,10,9,wine);E(103,96,9,8,seal);E(103,96,7,6,'#e54a4c');
  E(101,94,2,2,cream);E(105,94,2,2,cream);poly([[99,95],[107,95],[103,100]],cream);
  G(98,65,77,40,'#ffdfad',.17);pollen(0,43,199,82,32);
}

function women(p,d){
  const {c,E,D,R,L,M,poly,r,cream}=studio(p,d);
  const space=c('#4a66ae','#161235');
  ground(studio(p,d),'women');
  function globe(x,y,radius,h,phase){
    for(let j=0;j<h;j++){
      const reach=Math.sqrt(radius*radius-(radius-j)**2);
      for(let i=-Math.floor(reach);i<=reach;i++){
        const lon=i/radius*8+phase,lat=j*.18+phase;
        const land=Math.sin(lon+Math.cos(2*lat))+Math.cos(lat*1.4)+.26*Math.sin(i*.52+j*.41)+r()*.3;
        const cloud=Math.sin(.095*i+.4*j+Math.cos(.16*i))+Math.sin(lon*1.75+lat)+r()*.55;
        let a=cloud>1.66?'#daf6ff':land>1?'#3bbbb0':M('#49c5f8','#29549b',j/43);
        const edge=radius-Math.hypot(i,radius-j);
        D(i+x,j+y,edge<1.3?'#e0ffff':edge<3?'#72eaf5':M(a,'#201b53',Math.max(0,-i/radius*.88+j*.006)));
      }
    }
  }
  globe(114,346,178,78,9);
  // A spacewalker on a tether. The helmet visor frames the face and hair.
  const shadow='#443f77',blue='#869bd6',white='#e7f5ff';
  // Tether from the life-support backpack to a docking ring at the orbiter.
  const drift=p.cue==='tether'?Math.sin(2*Math.PI*p.time):0;
  for(let i=0;i<=79;i++){
    const x=111+i,y=86+i*.54+(14+5*drift)*Math.sin(i*.079);
    R(x,y,1,3,shadow);R(x,y,1,1,cream);
  }
  for(const [u,v,w,col] of [[189,127,16,shadow],[192,128,13,blue],[195,129,10,white]]){
    R(u,v,w,28,col);E(u+w,v,w,5,col);E(u+w,v+27,w,5,col);
  }
  R(184,126,11,7,white);R(182,127,5,5,'#fa9261');R(193,152,7,2,'#f8b468');
  poly([[104,68],[130,75],[112,112],[96,106]],shadow);
  const palm=93+Math.round(drift*2),tip=76+Math.round(drift*5);
  for(const [x,y,u,v,w] of [[113,94,94,109,7],[122,97,115,122,7],[116,82,palm,tip,5],[133,86,151,97,5]]){
    for(let i=0;i<20;i++){
      const a=x+(u-x)*i/20,b=y+(v-y)*i/20;
      E(a,b,w,w,shadow);E(a,b-1,w-1,w-1,i%5===0?blue:white);
    }
    E(u,v,w-1,w-1,blue);E(u+1,v-1,w-2,w-2,white);
  }
  E(palm,tip-1,5,4,white);R(palm-2,tip-9,2,7,white);R(palm+2,tip-8,2,6,white);
  poly([[114,75],[137,82],[129,105],[105,96]],blue);poly([[115,74],[136,84],[129,101],[108,94]],white);
  R(116,85,12,8,shadow);R(118,86,8,3,'#6ee4ed');R(120,91,3,1,'#fb6238');
  E(132,65,19,19,shadow);E(132,64,19,18,white);E(134,65,16,16,blue);E(135,65,15,15,'#192044');
  E(131,65,10,12,'#683746');E(133,67,8,10,'#f39d72');E(130,60,7,4,'#462a45');
  E(138,61,4,5,'#462a45');R(129,67,2,2,space);R(135,67,2,2,space);L(131,72,134,72,cream);
  L(144,57,147,62,'#88e6ff');L(124,61,128,56,white);R(112,61,4,10,'#f37848');
  if(p.cue==='tether'){
    if(p.time>.67&&p.time<.72){R(129,67,2,1,'#f39d72');R(135,67,2,1,'#f39d72');}
    R(118,86,Math.max(1,Math.floor(4+drift*4)),3,'#ffffff');
  }
}

function mother(p,d){
  const {c,R,L,field,poly,leaf,rose,cream,pollen,r,G}=studio(p,d);
  const metal=c('#3f786c','#46666a'),base=c('#f9f3e2','#203635');
  field(c('#7ad0c9','#184659'),c('#fff9cc','#ffb16a'),base);
  G(114,89,68,63,'#ffe9ac',.88);
  for(let i=0;i<6;i++){
    const x=i*40;
    R(x,74,2,57,metal);L(x,75,102,37,metal);L(x+1,75,103,37,cream);
  }
  R(0,74,200,2,metal);R(0,88,200,1,metal);
  for(const i of [0,40,80,120,160]){
    L(i,74,i+40,88,metal);L(i+40,74,i,88,metal);
    L(i+9,93,i+2,106,cream);
  }
  function bouquet(x,y,n,s){
    for(let i=0;i<n;i++){
      const tilt=p.cue==='petals'&&s===9?2.3*Math.sin(2*Math.PI*p.time+i*.23):0;
      const a=x+s*(r()-.5)*6+tilt,b=y-s*(2+r()*2)+tilt*.25;
      L(x,y,a,b,metal);leaf(a,b+s,12,4-s,'#20634c','#74b264');leaf(a,b+s,-9,-s,'#115343','#479568');
      rose(a,b,s*(.55+r()*.42),i%3);
    }
  }
  ground(studio(p,d),'mother');
  for(const x of [0,39,156,198])bouquet(x,126,9,6);
  for(const s of [-1,1]){
    const x=100+26*s;
    for(let i=0;i<3;i++)bouquet(x+s*(11+i*27),140+i*4,5,5+i*.5);
  }
  bouquet(99,126,13,9);
  poly([[82,107],[115,107],[109,130],[89,130]],'#237377');R(80,105,37,4,'#479894');R(87,109,3,13,'#92d9c4');
  pollen(0,56,200,66,49);
}

function father(p,d){
  const {field,E,R,L,G,c,poly,cloud,hills,cream}=studio(p,d);
  const base=c('#e2f5f5','#192f43'),sea=c('#298a9b','#24556b'),ink='#192b48';
  field(c('#5ca9cf','#192945'),c('#ffefb1','#e39571'),base);
  G(142,73,69,46,'#ffdd95',.7);E(142,73,14,14,cream);
  cloud(48,63,62,c('#ffedc8','#847087'));cloud(159,60,38,c('#fff3d6','#685c7c'));
  hills(93,1,c('#708b96','#45466b'),c('#95aea6','#685878'));
  ground(studio(p,d),'father');
  poly([[0,80],[31,85],[44,96],[75,106],[0,108]],ink);
  poly([[18,89],[23,57],[32,57],[36,92]],'#fff2ca');R(22,64,11,6,'#d54a38');R(20,76,14,6,'#d54a38');
  R(19,55,16,3,ink);R(22,49,10,6,'#b94b34');R(24,49,6,5,cream);
  poly([[19,48],[27,43],[35,48]],ink);R(26,84,4,6,ink);G(27,52,29,18,cream,.64);
  // A sloop heeling slightly into the light.
  const heel=p.cue==='sail'?Math.sin(2*Math.PI*p.time)*.077:0;
  const heave=p.cue==='sail'?Math.round(1.5*Math.cos(4*Math.PI*p.time)):0;
  const at=(x,y)=>[Math.round(x+(111-y)*heel),Math.round(y+(x-103)*heel+heave)];
  const rig=(x,y,u,v,color)=>L(...at(x,y),...at(u,v),color);
  rig(99,54,104,113,ink);poly([at(97,56),at(65,102),at(100,96)],'#ffe7a9');
  poly([at(102,55),at(105,96),at(137,95)],'#e94e32');poly([at(109,65),at(113,91),at(129,91)],'#ffab66');
  for(let j=0;j<4;j++)rig(99-j,94-6*j,76+j*4,99-7*j,'#deb085');
  rig(65,103,140,98,ink);poly([at(71,111),at(139,106),at(128,117),at(81,119)],ink);rig(78,115,134,110,cream);
  for(const [x,y] of [[108,101],[116,104]]){R(...at(x-2,y),5,8,ink);E(...at(x,y-2),2,2,ink);}
  for(const x of [56,72,168]){const y=54+x%11;L(x,y,x+4,y+2,ink);L(x+4,y+2,x+8,y-1,ink);}
  poly([[0,377],[58,371],[113,424],[0,424]],'#654539');
  for(let i=0;i<8;i++)L(0,378+i*8,58+i*8,372+i*8,'#d28e63');
  R(22,355,13,45,'#633b30');E(28,355,6,3,'#f1b274');E(28,355,4,1,'#8a5234');
  for(let i=0;i<4;i++)L(20,363+i*3,37,361+i*3,cream);
  for(let i=0;i<=111;i++){
    const u=i/111,y=365+u*11+Math.sin(Math.PI*u)*13;
    R(i+33,y,1,3,'#833f2d');R(i+33,y,1,2,i%4?'#edb775':cream);
  }
  E(150,382,16,10,'#192c46');E(150,378,16,10,'#cc5531');E(150,378,9,5,sea);
  R(148,368,5,6,cream);R(148,383,5,6,cream);R(134,376,7,5,cream);R(159,375,7,5,cream);
}

function halloween(p,d){
  const {field,c,R,L,E,G,poly,cream,star,D,r}=studio(p,d);
  const base=c('#f4e6fb','#28213c'),black='#221734',lit='#ffb743';
  field(c('#964f96','#22143d'),c('#ff8950','#b6444c'),base);
  G(127,79,78,62,'#ff942f',.9);E(127,79,32,32,'#ffd875');E(126,78,30,30,'#ffe3a1');
  for(let i=0;i<48;i++)star(200*r(),46+r()*53,i%2,cream);
  for(let i=0;i<200;i++){const y=105+Math.sin(i*.053)*8;R(i,y,1,147-y,black);}
  function spire(x,y,w){
    R(x-w/2,y,w,117-y,black);poly([[x-w*.8,y],[x+2,y-w*1.22],[x+w*.8,y]],black);
    L(x+2,y-w*1.22,x+2,y-w*1.22-8,black);
    for(let i=0;i<3;i++)for(const dx of [-3,2]){
      if(p.cue==='haunt'&&Math.sin(2*Math.PI*p.time+x*.17+i+dx*.11)<-.56)continue;
      R(x+dx,y+3+i*9,2,5,lit);D(x+dx,y+3+i*9,cream);
    }
    R(x-w*.5,y+1,w,1,'#643347');
  }
  for(const a of [[110,80,15],[129,91,13],[88,72,19],[66,96,13],[100,90,22],[142,94,10]])spire(...a);
  E(99,108,5,8,lit);R(94,107,11,10,lit);G(99,109,22,23,'#ff7d39',.66);
  for(const s of [-1,1]){
    const a=s===1?9:192;
    for(let i=0;i<6;i++){const x=a+s*i*4,y=100-i*7; L(a,112,x,y,black);L(x,y,x+16*s,y-3,black);L(x+11*s,y-2,x+13*s,y-10,black);}
    R(a-3,51,6,75,black);
  }
  ground(studio(p,d),'halloween');
  for(const [x,y,s] of [[19,364,18],[177,373,26],[154,410,19],[44,402,23],[7,416,20]]){
    R(x-2,y-s,5,10,'#83a059');for(let j=-2;j<=2;j++)E(x+j*s*.34,y,s*.41,s*(.76-.07*Math.abs(j)),j%2?'#c35320':'#f78621');
    for(const a of [-1,1])poly([[x+a*s*.23,y-s*.33],[x+a*s*.57,y-s*.05],[x+a*s*.1,y]],black);
    E(x,y+s*.21,s*.51,s*.22,black);R(x,y+s*.1,4,4,lit);G(x,y+s*.25,s*.85,s*.61,lit,.6);
  }
}

function easter(p,d){
  const {field,c,E,R,G,cloud,hills,r,rose,leaf,cream,D,L}=studio(p,d);
  const base=c('#fffae2','#273640'),grass=c('#8bb952','#276456');
  field(c('#80cfdf','#333e71'),c('#fff2ab','#ce88a1'),base);
  E(47,73,22,22,cream);G(47,73,54,50,'#ffed9d',.6);
  cloud(159,61,68,c('#fff6d6','#917696'));cloud(46,65,31,'#fff8db');
  hills(91,4,c('#97b981','#6b6b89'),cream);hills(102,2,grass,'#a8d067');
  ground(studio(p,d),'easter');
  function egg(x,y,s,k){
    const a=['#9070b6','#ed8581','#218885','#f5b544'][k];
    E(x,y,s,s*1.13,a);E(x,y-s*.42,s*.88,s*1.02,a);
    for(let j=-s+1;j<s;j++){const rise=Math.abs(j%6);D(x+j,y+rise-3,cream);D(x+j,y+rise-2,cream);if(!(j%4))R(x+j,y+5,2,2,cream);}
    R(x-s*.53,y-s*.88,2,4,cream);
  }
  for(let i=0;i<5;i++)egg(47+i*26,105-i%2*5,11,i%4);
  const shade='#eabf98',fur='#fff5d4',ink='#59374d';
  E(100,105,21,18,shade);
  for(const s of [-1,1]){
    const twitch=p.cue==='ears'?Math.round(5*Math.max(0,Math.cos(2*Math.PI*p.time+s))**12):0;
    E(100+s*10,68+twitch,6,21,fur);E(100+s*10,67+twitch,3,16,'#ee9b95');
  }
  E(100,87,19,16,shade);E(100,86,18,15,fur);
  for(const s of [-1,1]){E(100+s*7,86,2,3,ink);D(100+s*7,85,cream);E(100+s*11,91,3,1,'#ea9591');}
  const hop=p.cue==='ears'?Math.round(4*Math.max(0,-Math.cos(2*Math.PI*p.time))):0;
  E(100,90,2,1,ink);L(100,91,100,93,ink);egg(100,112-hop,12,2);
  for(const s of [-1,1])E(100+s*11,106-hop,5,4,fur);
  for(let j=0;j<90;j++){
    const x=r()*200;leaf(x,123,r()*12-6,-r()*16,grass,'#b1d665');leaf(x,377+r()*47,r()*19-9,-r()*44,grass,'#9cbb52');
  }
  for(const [x,y,s,k] of [[31,361,14,1],[123,374,18,2],[185,354,13,0],[62,401,22,3],[160,415,19,1]])egg(x,y,s,k);
  for(let i=0;i<45;i++)rose(r()*200,383+r()*54,5+r()*5,i%3);
}

function thanks(p,d){
  const {c,field,hills,E,L,R,poly,cream,cloud,r,G,leaf}=studio(p,d);
  const base=c('#fff1d8','#3b252a');
  field(c('#f6a665','#5a354a'),c('#ffe999','#ff9651'),base);
  E(61,70,23,23,cream);G(61,70,50,43,'#fff2a7',.62);cloud(39,66,53,'#ffcf8c');
  hills(93,3,'#944936','#e28942');hills(102,1,'#e3893b','#ffc767');
  ground(studio(p,d),'thanks');
  for(const x of [24,162,177]){
    R(x,75,2,32,'#6f362e');for(let i=0;i<21;i++)E(x+r()*16-8,64+r()*28,4,6,['#942f1d','#d96424','#ea8f22'][i%3]);
  }
  R(79,79,18,27,'#885444');E(88,77,9,10,'#805548');R(79,78,16,22,'#edb877');
  poly([[93,104],[93,76],[114,63],[148,76],[148,106]],'#962f2d');
  for(let x=94;x<149;x+=3)R(x,79,1,26,'#cc4f38');
  poly([[87,83],[95,68],[114,59],[145,66],[155,84],[136,82],[127,70],[113,63],[98,71],[92,83]],'#4d3137');
  R(102,84,22,21,cream);R(104,85,18,20,'#762832');L(103,85,122,104,cream);L(103,104,122,85,cream);
  R(110,72,7,6,cream);R(113,72,1,6,'#763634');R(134,85,8,8,cream);
  if(p.cue==='barn'){
    const sun=.5-.5*Math.cos(p.time*Math.PI*2);
    G(113,75,17,12,'#ffac49',sun*.66);
    // A barn swallow swoops across the loft and banks back to the eaves.
    const a=p.time*Math.PI*2,x=111+27*Math.sin(a),y=65+10*Math.sin(a*2);
    const flap=Math.cos(a*7);
    E(x,y,2,1,'#502837');
    for(const side of [-1,1])L(x,y,x+side*5,y+3*flap,'#502837');
  }
  for(const [x,y,w] of [[18,391,1.18],[62,409,.84],[184,410,1.46],[158,388,.81]]){
    E(x,y+17*w,23*w,5*w,'#783e2e');
    for(let i=-2;i<=2;i++){
      E(x+7*w*i,y,11*w,(21-Math.abs(i)*2)*w,i%2?'#d55321':'#f18424');
      L(x+7*w*i,y-10*w,x+7*w*i+2,y-15*w,'#ffd254');
    }
    R(x-1,y-27*w,4,10*w,'#636433');leaf(x,y-20*w,14*w,-7*w,'#597039','#849943');
  }
}
const {ground,lightPrint}=require('./worldFlow');
const scenes={valentine,women,mother,father,halloween,easter,thanks};
module.exports=Object.fromEntries(Object.entries(scenes).map(([kind,draw])=>[kind,(p,d)=>{
  draw(p,d);
  lightPrint(studio(p,d),kind);
}]));
