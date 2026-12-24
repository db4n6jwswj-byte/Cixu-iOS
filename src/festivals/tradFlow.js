'use strict';

// One continuous surface per print, painted before distant buildings and
// foreground objects. Each landscape uses its own perspective and horizon.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const {round,abs,sin,cos,PI}=Math;
function paintSurface(p,dark,draw){
  const {pixels,mix,dot}=p;
  const ink=require('./tradInk')(p,dark);
  const tint=(x,y,c,a)=>{const k=pixels[round(y)]?.[round(x)];if(k)dot(x,y,mix(k,c,a));};
  draw({...p,...ink,tint},dark);
}

// A soft oval of bounced light keeps text clear without clipping the
// scene to a strip or replacing any part of the drawing with a solid fill.
function expose(p,dark,paper,id){
  const grade={qingming:.36,lantern:.54,qixi:.51,double9:.53,solstice:.50,eve:.56,kitchen:.61,laba:.45};
  const {pixels,mix}=p;
  for(let y=79;y<388;y++)for(let x=0;x<200;x++){
    const distance=((x-97)/194)**2+((y-231)/151)**2;
    const k=smooth(1.10-distance*1.13)*(1-.34*((x-100)/100)**4);
    if(k) pixels[y][x]=mix(pixels[y][x],paper,grade[id]*k);
  }
}

function qingming(p,dark){
  const {dot,rect,ellipse,line,poly,glow,arc,rand:r,mix:m,pick:c,sum,tint}=p;
  const lake=c('#acd8cb','#285b65'),pine=c('#447974','#133244'),moon=c('#ffffe7','#91c6ba');
  const veil=c('#e4f1e3','#18313d'),bank=c('#6aa083','#1b4047'),reed=c('#81b06b','#41705f');
  const ribbon=y=>126+5*sin(.043*y)+2*sin(y*.26);
  for(let y=99;y<424;y++){
    const u=(y-99)/325;
    const chop=3*sin(y*.47)+6*sin(y*.18)+r()*4;
    const left=27+13*sin(y*.07)+12*sin(y*.021)+chop;
    const right=163+8*cos(y*.052)+chop;
    for(let x=0;x<200;x++){
      const depth=.09+.39*sin(u*PI)+.12*sin(.038*y+x*.022);
      let v=m(lake,veil,depth);
      v=m(v,pine,.76*u**3);
      const arch=abs((x+chop*.54-111)/46);
      const under=102+18*Math.sqrt(Math.max(0,1-arch*arch));
      if(y<under&&arch<1)v=m(v,moon,.24);
      if(y>=under&&y<under+8+2*cos(y*.9)&&x>24&&x<184)v=m(v,pine,.38+r()*.19);
      // Reflections of the shaded banks and a long broken path of light.
      if(x<left||x>right)v=m(v,bank,.38+.22*cos(y*.2+x*.035));
      if(x<left*.61||x>right+19)v=m(v,pine,.28);
      const beam=clamp(1-abs(x-ribbon(y)-chop)/(14+u*20));
      dot(x,y,m(v,moon,beam*beam*.158));
    }
  }
  for(const [x,y,w,h] of [[66,157,89,38],[76,264,106,59],[172,298,51,67]])glow(x,y,w,h,moon,.1);
  // Translucent, irregularly spaced wind streaks broaden towards the shore.
  sum(645,()=>{
    const x=r()*200,y=100+r()*316,w=1+r()**2*(3+(y-90)*.045);
    const color=r()<.57?moon:pine;
    const light=abs(x-ribbon(y))<12;
    for(let i=0;i<w;i++)tint(x+i,y,light?moon:color,(light?.41:.21)*(1-i/(2*w)));
  });
  sum(159,()=>{
    const y=101+291*r(),x=ribbon(y)+(r()+r()-1)*(18+y*.03);
    rect(x,y,r()*5+1,1,m(lake,moon,.25+r()*.5));
  });
  for(const [x,y,w] of [[21,136,10],[85,147,7],[174,171,13],[57,188,10],[136,199,6],[42,219,19],[178,241,8],[99,261,11],[146,290,19],[48,309,15],[90,328,9]]){
    const b=w*.22;
    arc(x,y,w,b,.05,2.8,moon);arc(x,y,w,b,3.45,5.73,m(lake,moon,.52));
    arc(x,y+1,w*1.31,b*1.3,.9,2.35,pine);rect(x-1,y-1,3,1,moon);
    line(x,y-2,x+1,y-5,m(lake,moon,.68));
  }
  for(const [x,y,w] of [[35,343,8],[9,323,14],[46,354,12],[150,368,15],[192,213,10],[178,218,8],[166,227,6],[5,255,13],[21,261,10],[7,271,12],[36,276,6],[178,318,14],[162,327,8],[201,303,12]]){
    ellipse(x,y+2,w+1,w*.33,pine);ellipse(x,y,w,w*.33,bank);ellipse(x-1,y-1,w-1,w*.25,reed);
    line(x-w*.7,y-1,x+2,y,c('#d6e884','#8ab890'));
    poly([[x,y],[x+w,y-1],[x+w,y+1]],pine);
  }
  for(const [offset,y0,dir] of [[-5,108,1],[205,143,-1]]){
    for(let j=0;j<18;j++){
      let x=offset+dir*r()*22,y=y0+12*r();
      const len=round(20+r()*54);
      sum(len,k=>{
        x+=dir*.13+.28*cos(k*.13+j);
        if(k%5===2||r()<.2)return;
        rect(x,y+k,r()<.5?2:1,1,m(pine,reed,r()));
      });
    }
  }
}

function lantern(p,dark){
  const {dot,rect,line,glow,rand:r,mix:m,pick:c,sum,tint}=p;
  const wine=c('#ab6378','#2b153f'),water=c('#f1c5ac','#482548'),lilac=c('#ba91b4','#582750');
  const lamp=c('#ffb841','#ff9a29'),light='#fff6ae',scarlet='#e45137';
  // Reflected shafts taper in and out under the lanterns on the quay.
  for(let y=114;y<424;y++){
    const h=(y-114)/310,bend=5*sin(y*.17)+3*sin(y*.054)+3*r();
    const crimson=m(wine,lilac,.5+.5*sin(h*6.28));
    for(let x=0;x<200;x++){
      const x0=x+bend+2*sin(y*.38+x*.035);
      const a=abs(x0-100)/100;
      let col=m(water,crimson,.24+.53*a*a+.21*cos(y*.031));
      col=m(col,c('#5c3158','#251936'),Math.min(.85,.88*h**2+.29*(1-h)**8));
      const beam=abs(x0-49-18*sin(h*PI))*.025;
      col=m(col,lamp,.26*clamp(1-beam)**2);
      if(a>.84+.09*sin(.07*y))col=m(col,wine,.65);
      dot(x,y,col);
    }
  }
  const lights=[13,35,47,71,92,121,151,184];
  for(let j=0;j<lights.length;j++){
    const x=lights[j],h=127+170*r();
    const col=j%3===1?scarlet:lamp;
    glow(x,137,15,52,col,.43);
    sum(100,()=>{
      const t=r()**1.5,y=114+t*h;
      const a=x+7*sin(y*.065+j)+13*(r()-.5)*(1+t);
      const b=1+r()**2*12;
      for(let i=0;i<b;i++)tint(a+i,y,r()<.18?light:col,(1-t)*.7+.05);
    });
  }
  // Distant floating lights, growing larger with perspective.
  for(const [x,y,w] of [[25,153,3],[173,181,5],[111,210,4],[49,246,5],[6,268,7],[171,284,7],[134,326,7],[61,315,8]]){
    glow(x,y,3.2*w,5.6*w,lamp,.72);
    rect(x-w,y-w*1.6,2*w,1.6*w,scarlet);
    rect(x-w+1,y-w*1.6+1,2*w-2,w*1.6-1,lamp);
    rect(x-w*.35,y-w,w*.7,w,light);
    line(x-w-2,y+1,x+w+2,y+1,wine);
    sum(14,()=>rect(x+(r()-.6)*2*w,y+2+r()*3*w,r()*1.7*w,1,r()<.25?lamp:scarlet));
  }
  sum(328,()=>{
    const x=r()*200,y=114+301*r();
    for(let k=0;k<2+r()*10;k++)tint(x+k,y,r()<.7?wine:light,.27);
  });
}

function qixi(p,dark){
  const {dot,line,rect,poly,glow,rand:r,mix:m,pick:c,sum,gleam,tint}=p;
  const violet=c('#cfabe4','#463069'),blue=c('#80b1e7','#5388bf'),rose=c('#eb97b7','#cb7bc8');
  const pearl=c('#fffdf2','#ffc9eb');
  const drift=y=>119+83*cos((y-114)*.0269);
  // Interleaving ribbons of interstellar dust, thinning over the text.
  for(let y=95;y<370;y++){
    const b=drift(y);
    const distance=13+4*sin(.085*y);
    if(y%3===0)glow(b,y,distance*3,19,violet,.16);
    if(y%4===0)glow(b+7*cos(.062*y),y,distance*1.8,10,blue,.29);
    if(y%4===1)glow(b-distance,y,distance*1.9,10,rose,.22);
    sum(9,()=>{
      const n=b+(r()+r()-1)*43;
      tint(n,y,r()<.55?pearl:blue,r()*.85);
    });
  }
  for(const stars of [[[6,175],[29,180],[45,165],[53,143]],[[108,197],[120,211],[155,220],[164,249],[129,243],[120,211]],
    [[5,259],[29,274],[30,304],[48,329],[64,305],[29,274]],[[171,279],[149,295],[173,316],[192,308],[171,279]]]){
    for(let j=0;j<stars.length;j++){
      const [x,y]=stars[j];
      if(j)line(...stars[j-1],x,y,m(violet,blue,.4));
    }
    for(const [x,y] of stars){
      const col=r()<.55?blue:rose;
      glow(x,y,9,9,col,.72);gleam(x,y,1.1+r()*1.7,col,pearl);
    }
  }
  for(const [x,y,size,d] of [[184,143,.64,1],[23,234,1,-1],[180,282,1.3,1],[50,320,1.1,1]]){
    const a=(u,v)=>[x+u*size*d,y+v*size];
    poly([a(-12,3),a(-4,0),a(1,-1),a(5,0),a(0,2),a(-6,2)],c('#71488b','#181e49'));
    poly([a(-5,0),a(-8,-5),a(-7,-8),a(-1,-4),a(0,1)],c('#71488b','#181e49'));
    line(...a(-6,-4),...a(-2,0),blue);rect(x+1,y-1,2,1,pearl);
  }
  sum(110,()=>dot(r()*200,108+255*r(),r()<.44?pearl:violet));
}

function double9(p,dark){
  const {dot,rect,line,glow,rand:r,mix:m,pick:c,sum,spray,cloud}=p;
  const ash=c('#cb8061','#623447'),hill=c('#b76752','#312743'),sand=c('#f0b36b','#925356');
  const red=c('#e66729','#b33938'),mist=c('#ffedc2','#583548'),gold='#ffbc46';
  glow(53,181,100,91,sand,.48);
  // Each successive range dissolves into the ravine at its own depth.
  for(const [y0,phase,k] of [[134,1,13],[166,2,24],[214,4,32],[270,5,43],[317,1,52]]){
    const shade=m(hill,ash,.29+.3*sin(phase)),lit=m(sand,mist,.55);
    for(let x=0;x<200;x++){
      const y=round(y0+sin(x*.053+phase)*k*.29+cos(x*.095+phase)*5+sin(x*.18)*2-k*.42*abs(x-98)/98+2*r());
      const side=sin(x*.053+phase+.7);
      const rock=m(shade,lit,clamp(.25*side+.11*r()+.17));
      for(let j=0;j<k+37;j++){
        const air=m(rock,mist,smooth(j/(k+29)));
        dot(x,y+j,m(air,p.pixels[y+j][x],smooth((j-k)/34)));
      }
      if(r()<.28)rect(x,y,1,r()*4,lit);
    }
    for(let i=0;i<4;i++)cloud(r()*196,y0+16+r()*12,21+r()*50,3+r()*9,mist,lit);
  }
  // A zigzag of stone steps picks up the trail below the tower.
  let x=93;
  for(let y=127;y<378;y++){
    const w=3+(y-130)*.054;
    x+=sin(y*.063+2.0)*1.78+.69*cos(y*.11)+.17;
    const b=x-w;
    const a=y<208?3:y<270?4:6;
    const talus=w*(1.9+.45*cos(y*.12))+r()*4;
    const shadow=m(ash,hill,.58);
    const depth=1.38*w+r()*3;
    for(let j=-round(talus);j<depth;j++){
      const u=round(x)+j;
      if(u>=0&&u<200)dot(u,y,m(shadow,p.pixels[y][u],clamp(j<0?-j/talus:j/depth)**1.4));
    }
    rect(b-w*.16,y,2.32*w,1,shadow);
    rect(b,y,2*w,1,y%a===0?hill:y%a===1?mist:sand);
    if(y%a===1)rect(b-w*.1,y,2*w+2,1,m(mist,sand,.26));
    if(y%9===4){line(x+w,y,x+w,y-w*.67,hill);dot(x+w,y-w*.67,gold);}
  }
  for(const [x,y,w] of [[45,173,12],[115,219,19],[55,278,18],[124,334,27],[12,163,23],[3,180,16],[188,192,23],[176,181,13],[10,231,22],[17,251,16],[192,289,33],[166,312,22],[1,332,27]]){
    line(x,y,x+4,y+25,hill);
    spray(x,y,w,w*.61,hill,red,gold,38);
    spray(x-8,y+9,w*.64,w*.44,ash,red,sand,21);
  }
}

function solstice(p,dark){
  const {dot,rect,line,poly,ellipse,glow,rand:r,mix:m,pick:c,sum,tint}=p;
  const blue=c('#8fb7cd','#386386'),snow=c('#fffcf3','#7b9cbb'),shadow=c('#6296bb','#274269');
  const dusk=c('#f4b383','#f0a473'),pine=c('#467989','#192e4d');
  // A pool of window light melts into the blue shadow of the lane.
  for(let y=107;y<380;y++){
    const t=(y-107)/273;
    for(let x=0;x<200;x++){
      const way=110+34*sin(2.24+(Math.sqrt(32+Math.max(0,y-120)*.64)-5.65)*.59);
      const drift=clamp(abs(x-way)/(20+69*t));
      dot(x,y,m(snow,shadow,clamp(.08+t*.26+.34*drift+.11*cos(y*.054+x*.013))));
      const shift=x+(y-118)*.54;
      const across=smooth((shift-80)/30)*smooth((210-shift)/24);
      const a=.74*across*(1-t)**2*(.82+.18*cos(shift*.3));
      tint(x,y,blue,.12+.14*sin(.02*y+.051*x)+.18*sin(.018*x+.065*y));
      if(a>0)tint(x,y,dusk,a);
    }
  }
  for(let j=0;j<7;j++){
    const y=139+j*32+r()*7;
    const from=r()<.5?0:200;
    const sign=from===0?1:-1;
    const span=15+r()*53;
    for(let x=0;x<span;x++){
      const summit=y-.23*x+3*sin(.09*x+j);
      rect(from+x*sign,summit,1,2+.28*(span-x),m(blue,snow,x/span));
      rect(from+x*sign,summit,1,2,snow);
    }
  }
  for(const [x,y,h] of [[5,179,57],[21,171,37],[191,226,74],[168,236,50],[10,304,91]]){
    ellipse(x,y+8,h*.33,h*.048,m(blue,shadow,.4));
    rect(x-1,y,2,9,pine);
    for(let j=0;j<4;j++){
      const u=y-h+j*h*.21,w=(j+2)*h*.055;
      poly([[x-w,u+h*.32],[x,u],[x+w,u+h*.32]],pine);
      poly([[x-w,u+h*.3],[x,u],[x+w*.9,u+h*.26],[x,u+h*.2]],snow);
      for(let k=0;k<8;k++){
        const dx=(r()-.5)*2*w;
        const top=u+h*(.14+.15*abs(dx/w));
        rect(x+dx,top,1+r()*2,1+r()*h*.069,r()<.66?snow:blue);
      }
    }
  }
  for(let i=0;i<25;i++){
    const x=112+38*sin(i*.19+2)+(5+i*.31)*(i%2-.5),y=120+5.6*i+.16*i*i;
    ellipse(x,y,1+i*.081,1+i*.136,shadow);rect(x-1,y-1,2,1,blue);
    ellipse(x+1,y+1+i*.24,1+i*.045,1,blue);dot(x,y-1,snow);
  }
  sum(166,()=>{
    const x=r()*200,y=120+r()*227;
    if(r()<.3)ellipse(x,y,1,1,snow);else dot(x,y,snow);
  });
  // The counter projects into the lane on a diagonal. Snow rests on its
  // back lip. Window light catches the grain and the rising steam.
  const walnut=c('#995a3a','#582e37');
  for(let x=0;x<200;x++){
    const top=round(333-x*.124+.00056*(x-131)**2);
    for(let y=top;y<424;y++){
      const grain=.16*sin(.68*(y+.106*x)+sin(x*.18))+.06*cos(y*1.51+.12*x);
      const amount=clamp((y-top)*.007+grain+.11);
      dot(x,y,m(walnut,pine,amount));
    }
    const bank=2+2*sin(x*.062)+2*r();
    rect(x,top-bank,1,bank+2,blue);rect(x,top-bank-1,1,bank+1,snow);
    dot(x,top+2,dusk);
  }
  glow(113,349,123,72,dusk,.38);
  for(let k=0;k<3;k++)for(let j=0;j<74;j++){
    const x=48+k*17+sin(j*.142+k)*7+8*cos(j*.091);
    for(let i=0;i<6;i++)tint(x+i,350-j,snow,(1-j/74)*.48*(1-i/7));
  }
}

function eve(p,dark){
  const {dot,rect,line,arc,poly,ellipse,branch,glow,rand:r,mix:m,pick:c,sum,tint,flower}=p;
  const red=c('#ef7556','#8e2c3c'),silk=c('#ffc69a','#442336'),rim=c('#fc973d','#bb6848');
  const gold='#ffce69',tea=c('#e69837','#b24931'),shadow=c('#ba3742','#351529');
  // A silk runner, brocade borders following its folds.
  const fold=(y,d)=>98+d*(40+.143*(y-71)+2*sin(y*.058))+4*cos(y*.033);
  for(let y=90;y<424;y++){
    const a=fold(y,-1),b=fold(y,1);
    for(let x=0;x<200;x++){
      const k=(x-a)/(b-a),f=sin(k*11+y*.018)*.5+.5;
      let col=m(silk,red,.38+f*.32+.12*sin(y*.019));
      if(x<a||x>b)col=m(red,shadow,.29+.33*f);
      if(y<91+(x-100)**2*.0022)col=m(shadow,red,.17);
      if(abs(y-92-(x-100)**2*.0022)<.86)col=gold;
      dot(x,y,col);
    }
    for(const d of [-1,1]){
      const x=fold(y,d);rect(x,y,2,1,rim);dot(x+4*d,y,gold);dot(x-d*(6+4*sin(y*.29)),y,rim);
    }
  }
  for(const [x,y,w] of [[114,128,9],[68,171,14],[132,215,27],[85,278,20],[145,317,13],[92,373,33],[32,411,16]]){
    arc(x,y,w,w*.75,0,2*PI,rim);
    arc(x,y,w-3,(w-3)*.75,0,2*PI,rim);
    for(let j=0;j<8;j++)flower(x+.67*w*cos(j*PI/4),y+.5*w*sin(j*PI/4),w*.13,red,rim,gold,5);
    flower(x,y,w*.37,red,rim,red,8);
  }
  branch(-4,232,1,1.11,shadow,red,'#ff9373');branch(201,295,-1,.96,shadow,red,'#ffc681');
  // Teacups cast paired ellipses over the woven pattern.
  for(const [x,y,w] of [[181,166,19],[36,303,23]]){
    ellipse(x+4,y+7,w+3,w*.53,shadow);
    ellipse(x,y+4,w,w*.61,rim);ellipse(x,y,w,w*.61,'#ffe7b2');
    ellipse(x,y,w-2,w*.5,tea);arc(x,y,w*.66,w*.39,3.8,5.3,gold);
    line(x-2,y+1,x+3,y-1,shadow);line(x-5,y-2,x-1,y-1,rim);
  }
  sum(37,()=>{
    const x=r()*199,y=102+299*r();
    if(x>57&&x<146&&r()<.71)return;
    rect(x,y,3,1,red);dot(x+1,y-1,gold);
  });
  glow(145,292,63,98,rim,.25);
}

function kitchen(p,dark){
  const {line,poly,arc,rect,dot,ellipse,mix:m,glow,pick:c,flower,rand:r,sum,tint}=p;
  const paper=c('#ffe6a9','#49212c'),red=c('#f04b32','#b52f23'),fire=c('#fca13f','#da682f');
  const deep=c('#a53e29','#281528'),gold='#ffc567';
  // The candle projects an enlarged, angled paper lattice onto the wall.
  for(let y=91;y<424;y++){
    const right=194-(y-114)*.12;
    for(let x=0;x<200;x++){
      let u=x*.89+y*.13,v=y-x*.14;
      let col=m(fire,paper,.34+.29*sin(u*.031+v*.013));
      if(u%61<4||v%73<3)col=m(col,red,.46);
      if(u%61<1||v%73<1)col=m(col,deep,.5);
      if(x>right)col=m(col,red,.45);
      dot(x,y,col);
    }
  }
  for(const [x,y,w] of [[14,175,34],[93,225,50],[184,303,48]]){
    const tile=(q,col)=>poly([[x+q*.1,y-q],[x+q,y-5],[x-q*.1,y+q],[x-q,y+5]],col);
    tile(w,red);tile(w-3,paper);tile(w-5,red);
    for(let k=0;k<8;k++){
      const a=k*PI*.25-.12,t=w*(k%2?.51:.65),u=x+cos(a)*t,v=y+sin(a)*t;
      flower(u,v,w*.09,fire,paper,red,5);
    }
    arc(x,y,w*.37,w*.37,0,2*PI,paper);
    flower(x,y,w*.32,fire,paper,red,6);
  }
  for(const [x,y,w] of [[178,151,29],[12,253,19],[60,308,25],[150,222,14]]){
    poly([[x-w*.8,y],[x+w*.4,y-w*.6],[x+w*.8,y+w*.5]],red);
    poly([[x-w*.8,y],[x+w*.25,y-w*.05],[x+w*.8,y+w*.5]],deep);
    line(x-w*.8,y,x+w*.4,y-w*.6,gold);
  }
  sum(47,()=>{
    const y=153+r()*193,x=r()*195;
    line(x,y,x+2+r()*4,y+r()*3,r()<.61?red:gold);
  });
  // Curved porcelain tile edge over the coursed brickwork. The mortar
  // follows the arch down each side and across the front of the stove.
  const brick=c('#aa4728','#713331');
  for(let x=0;x<200;x++){
    const top=round(309+38*cos((x-94)*.014));
    for(let y=top;y<424;y++){
      const row=Math.floor((y-top)/13);
      const u=(x+row%2*23)%43,v=(y-top)%13;
      const grout=u===0||v===12;
      const pigment=.09+.15*sin(.021*x+.44*y)+.13*cos(.32*y+x*.005);
      let col=grout?deep:m(brick,deep,pigment);
      if(!grout&&v<2)col=m(col,fire,.42);
      if(y===top)col=gold;
      dot(x,y,col);
    }
  }
  glow(111,341,89,120,fire,.64);
}

function laba(p,dark){
  const {line,ellipse,rect,dot,spray,arc,seed,rand:r,mix:m,pick:c,sum,branch,glow,tint}=p;
  const wood=c('#efbd87','#6d4144'),knot=c('#aa633c','#3d2031');
  const shell=c('#fff7d4','#b8c3c4'),blue=c('#5677a2','#243f6a'),bean=c('#a93215','#8e2523');
  // The grain flows around knots and bowls. A stoneware spoon lies along
  // the left edge and dried fruit spill down the right edge.
  for(let y=22;y<424;y++)for(let x=0;x<200;x++){
    const warp=4*cos(.019*x+.048*y)+2*cos(x*.056-y*.13);
    const age=.18*sin(y*.076+warp*.24)+.12*cos(y*.7+warp)+.26*((y-200)/215)**2;
    tint(x,y,m(wood,knot,.24+age),smooth((y-22)/19));
  }
  for(const [x,y,k] of [[87,51,14],[31,174,11],[170,225,22],[118,304,17],[32,349,7],[149,379,22]]){
    for(let i=1;i<7;i++)arc(x,y,k*i*.49,i*1.5,.41,6,m(wood,knot,.27));
  }
  for(let i=0;i<9;i++)line(1,191+i,63,272+i,m(knot,wood,.32));
  ellipse(61,269,14,18,m(knot,wood,.35));
  for(let i=0;i<9;i++)line(0,186+i,61,267+i,i===0||i===8?blue:shell);
  ellipse(59,265,13,18,blue);ellipse(59,264,11,17,shell);ellipse(59,266,9,13,wood);
  for(let i=0;i<6;i++)seed(55+r()*8,258+r()*15,r()*3+2,knot,bean,'#ff894c');
  branch(201,209,-1,1.15,knot,bean,'#ed9642');
  for(const [x,y] of [[182,252],[35,307],[115,163],[12,225]]){
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      line(x,y,x+12*cos(a),y+12*sin(a),knot);
      seed(x+7*cos(a),y+7*sin(a),4,knot,'#a54221','#ffb865');
    }
    seed(x,y,4,knot,wood,shell);
  }
  sum(98,()=>{
    const y=102+299*r(),x=100+(r()<.5?-1:1)*(27+68*Math.sqrt(r()));
    seed(x,y,1+3*r(),knot,[bean,'#b2a83b','#794031','#ee8343'][Math.floor(r()*4)],shell);
  });
  // A faint meander of rising steam from the hot provisions.
  for(let i=0;i<3;i++)for(let y=238;y<337;y++){
    const x=104+13*i+sin(y*.085+i)*12+sin(y*.12)*4;
    for(let j=0;j<8;j++)tint(x+j,y,shell,(y-238)*.00095);
  }
}

const scenes={qingming,lantern,qixi,double9,solstice,eve,kitchen,laba};
module.exports=(p,dark,id)=>paintSurface(p,dark,scenes[id]);
module.exports.expose=expose;
