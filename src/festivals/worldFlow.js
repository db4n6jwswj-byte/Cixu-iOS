'use strict';

// These are the surfaces of each scene, painted at full depth before the
// actors and foreground objects. All drawing stays on the same pixel grid.
const {sin,cos,abs,round,floor,max,min,hypot}=Math;
const clamp=x=>min(1,max(0,x));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));

function ground(p,kind){
  const {M,L,R,D,pixels}=p;
  const at=(x,y)=>pixels[round(y)]?.[round(x)]||'#ffffff';
  const tint=(x,y,colour,alpha)=>M(at(x,y),colour,alpha);
  function fleck(x,y,w,colour,alpha){R(x,y,w,1,tint(x,y,colour,alpha));}
  function stroke(x,y,a,b,colour,alpha){L(x,y,a,b,tint(x,y,colour,alpha));}
  function fill(start,fn){
    for(let y=start;y<424;y++)for(let x=0;x<200;x++)D(x,y,fn(x,y));
  }
  maps[kind]({...p,at,tint,fleck,stroke,fill});
}

// Keep the cast shadows and patterned ground legible. Compress only the
// extreme tones behind small labels. Leave air between adjacent colours.
function lightPrint({pixels,c,M},kind){
  const [day,night,dayMix,nightMix]={
    valentine:['#fff0de','#3a1632',.28,.26],women:['#e6ebff','#161638',.55,.14],
    mother:['#fff2d3','#201932',.50,.46],father:['#e5f8fb','#0d2645',.59,.19],
    halloween:['#f6e3ff','#191532',.65,.46],easter:['#fffadc','#141f32',.56,.40],
    thanks:['#ffeecf','#2b1727',.60,.49]
  }[kind];
  for(let x=0;x<200;x++){
    const side=smooth(min(x,199-x)/24);
    for(let y=110;y<393;y++){
      const v=smooth((y-120+sin(x*.05)*7)/62)*smooth((380-y+sin(x*.04)*9)/81);
      const a=c(dayMix,nightMix)*(.52+.48*side)*v;
      const col=M(pixels[y][x],c(day,night),a);
      const [r,g,b]=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16));
      const l=Math.sqrt(.213*r*r+.715*g*g+.072*b*b);
      const excess=c(177-l,l-91);
      const fix=excess>0?(excess-12*(1-Math.exp(-excess/12)))/c(255-l,l):0;
      pixels[y][x]=M(col,c('#fff5ec','#110b22'),fix*v*(.42+.58*smooth(min(x,199-x)/15)));
    }
  }
}

function stationery({r,c,L,R,D,M,G,poly,E,leaf,rose,stroke,tint,fleck,fill,cream}){
  const edge=c('#b45955','#9d4863'),wood=c('#da7464','#632038');
  // One piece of paper, tilted by the same 1:16 slope as the open envelope.
  fill(0,(x,y)=>M(wood,c('#ffccb1','#a1344c'),.4+.23*sin(x*.06+y*.02)+.13*cos(x*.013-y*.081)+.04*sin(y+x*.5)));
  for(let j=0;j<28;j++)stroke(0,12+16*j,199,-1+16*j,edge,.5);
  const paper=c('#fff0da','#633248'),gold=c('#df9774','#ce7765');
  for(const [z,col] of [[9,c('#984641','#471a31')],[3,edge],[0,paper]])
    poly([[-1+z,104+z],[179+z,93+z],[196+z,358+z],[16+z,369+z]],col);
  for(const b of [4,6]){
    L(-1+b,104+b,16+b,369-b,gold);L(179-b,93+b,196-b,358-b,gold);
    L(16+b,369-b,196-b,358-b,gold);
  }
  for(let j=0;j<17;j++){
    const y=136+13*j,x=15+j*.82;
    stroke(x,y,x+153,y-9,edge,.31);
    for(let k=0;k<8;k++)if(r()<.36)fleck(x+18*k+r()*4,y-3-k*1.1,3+r()*10,edge,.22);
  }
  for(let j=0;j<2;j++)for(let x=0;x<200;x++)for(let k=0;k<12;k++){
    const y=round(126+107*j+x*.45)+k;
    D(x,y,tint(x,y,edge,.16));
  }
  G(93,194,107,158,c('#fffad9','#bf5368'),.32);
  // Perforated rose stamp and cancellation on the same sheet.
  for(let s=0;s<18;s++)E(151+11*cos(s*.35),152+14*sin(s*.35),2,2,gold);
  R(141,139,21,26,c('#f6d596','#6c2a45'));
  rose(151,151,7);leaf(151,159,7,-3,'#599580','#38656b');
  for(const a of [15,17])for(let i=0;i<189;i++)D(129+cos(i/30)*a,164+sin(i/30)*a,gold);
  for(let j=0;j<4;j++)for(let i=0;i<50;i++)D(77+i,156+4*j+sin(i*.17)*2+i*.07,gold);
  // Two rose canes follow the deckle, then turn in toward a single tie.
  const stems=[[1,[[101,369],[39,351],[9,309],[15,269],[4,223],[13,183],[5,139],[19,121],[38,111],[13,80],[36,54]]],
    [-1,[[101,369],[176,356],[199,321],[185,283],[196,240],[182,202],[195,161],[176,112],[187,66]]]];
  for(const [s,points] of stems){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[a,b]=points[i];
      L(x+2,y+3,a+2,b+3,edge);L(x+1,y,a+1,b,'#366357');L(x,y,a,b,'#748256');
      for(let j=0;j<4;j++){
        const u=(j+.28)/4,q=x+(a-x)*u,h=y+(b-y)*u;
        const w=s*(j%2===1?-1:1)*(7+8*r()),v=-8-9*r();
        leaf(q,h,w,v,'#1e504b','#4b886c');L(q,h,q+w*.75,h+v*.75,'#88ab77');
        if(j%2===1)continue;
        const dx=(s>0?1:-1)*(4+r()*9);
        for(let t=0;t<3;t++){
          const m=q+dx+3*t*s,n=h+3*t-12;
          L(q,h,m,n,'#67834b');E(m,n,1,1,cream);
        }
      }
    }
  }
  // Foliage fans out behind the envelope and wraps around the knot.
  for(const [x,y,u,v] of [[15,135,15,-32],[20,118,-12,-42],[36,112,5,-49],[189,129,-17,-37],
    [173,95,12,-39],[181,96,-46,-27],[28,344,43,29],[170,348,-40,32],[15,368,-13,52],[177,360,12,60]]){
    L(x,y,x+u,y+v,'#1b4944');
    for(let i=0;i<6;i++){
      const z=i/6;
      leaf(x+u*z,y+v*z,(i%2?17:-17)+u*.14,v*.24-3,'#154538','#569473');
    }
  }
  for(const [x,y,s,k] of [[11,83,18,0],[33,61,13,1],[53,83,11,1],[170,96,21,0],[188,66,14,1],[141,69,12,0],[40,110,19,0],[12,130,10,1],
    [187,135,12,1],[7,178,8,0],[194,196,9,0],[4,226,9,1],[193,271,11,1],[9,299,9,0],
    [15,333,15,1],[36,349,19,0],[178,346,22,1],[194,320,14,0],[157,366,17,0],
    [52,374,21,1],[21,377,21,0],[9,407,23,1],[189,393,22,0],[155,408,20,1]])rose(x,y,s,k);
  for(let i=0;i<58;i++){
    const x=i%2?r()**2*77:200-r()**2*70,y=92+r()*315;
    E(x,y,2.8,1.4,edge);E(x+1,y-1,2,1,'#f7787b');D(x+3,y-2,'#ffcd92');
  }
  // Satin secured at the crossing. A single folded tail falls off each side.
  for(const s of [-1,1]){
    for(let j=0;j<107;j++){
      const x=101+j*s,y=365+j*.48+9*sin(j*.07+s);
      const red=M('#981532','#ff6864',.5+.47*sin(j*.11));
      R(x,y+2,1,11,'#831a40');R(x,y,1,9,red);D(x,y,'#ffca80');D(x,y+7,'#fc907b');
    }
    const loop=[[101,367],[101+34*s,338],[101+48*s,340],[101+52*s,358],[101+44*s,371],[101+25*s,371]];
    poly(loop,'#9f123b');
    poly([loop[0],loop[1],loop[2],[101+47*s,349],[101+28*s,352]],'#ef495e');
    poly([loop[0],[101+30*s,364],[101+46*s,359],loop[3],loop[4],[101+26*s,374]],'#fb6d70');
    L(101,367,101+s*34,338,cream);L(101+34*s,338,101+s*48,340,cream);
    L(101,368,101+42*s,364,'#ffc384');
  }
  rose(101,365,14,0);
  poly([[55,84],[149,78],[156,122],[61,129]],c('#cc8468','#471528'));
}

function starmap({c,M,fill,r,G,R,L,D,E,tint,stroke,star}){
  const blue=c('#aecaff','#102448'),base=c('#e3e5fc','#1c1839');
  fill(0,(x,y)=>{
    const bend=sin(x*.031+y*.013)*13+cos(y*.071+x*.05)*3;
    const neb=abs(y-154-x*.68-bend);
    const bg=M(M('#18143e',blue,smooth((y-30)/109)),base,clamp((y-94)/165)+sin(x*.032+y*.035)*.15);
    const n=clamp(1-neb/60)**2;
    return M(bg,c('#b28add','#804c8d'),n*(.82+.17*sin(y*.395+x*.13)));
  });
  G(160,65,95,67,'#e56adc',.57);
  G(150,274,96,100,c('#ffcaed','#844379'),.46);
  // Two orbital arcs and a translucent observational grid at the limb.
  for(const [cx,cy,rx,ry] of [[90,101,134,101],[107,376,151,130],[70,351,150,59]]){
    for(let t=0;t<6.283;t+=.004){
      const x=cx+rx*cos(t),y=cy+ry*sin(t)+cos(t)*37;
      D(x,y,tint(x,y,c('#5951ad','#779fd6'),.48));
    }
  }
  for(let i=0;i<1160;i++){
    const x=r()*200;
    const y=i<700?r()*355+11:153+.7*x+sin(x*.055)*11+(r()+r()-1)*44;
    const col=c('#494598','#c2def4');
    D(x,y,tint(x,y,col,.25+r()*.57));
    if(i%46===0)star(x,y,1,r()<.4?'#fed089':'#ffffff');
  }
  for(const points of [[[7,272],[21,259],[31,269],[24,291],[7,272]],[[142,165],[160,172],[175,170],[190,151],[182,138]]]){
    for(let j=1;j<points.length;j++)stroke(...points[j-1],...points[j],c('#454392','#9cbef4'),.48);
    for(const [x,y] of points){E(x,y,1.4,1.4,c('#7367ad','#87aff1'));D(x,y,'#fffcd5');}
  }
  // A thin crescent with cratered rim at the edge of the star field.
  for(let y=232;y<282;y++)for(let x=151;x<200;x++){
    const h=hypot(x-183,y-255);
    if(h<=21){
      const light=hypot(x-191,y-248)>22;
      D(x,y,tint(x,y,light?'#f8dbb5':c('#555594','#312950'),light?.87:.27));
    }
  }
  for(const [x,y] of [[15,163],[71,180],[122,259],[135,289],[184,307]]){
    G(x,y,8,9,c('#fafbff','#9fcaf4'),.72);star(x,y,2,'#fff3be');
  }
}

function greenhouse({c,r,L,E,poly,G,leaf,rose,D,M,fill,stroke,fleck}){
  const light=c('#fcf3cd','#695051'),stone=c('#bee3c4','#28454d'),fern=c('#326e55','#1b383e');
  fill(119,(x,y)=>M(light,stone,.12+.8*abs(x-101)/104+(y-210)*.002));
  // Sunlight comes through the panes onto a receding tile walk.
  for(let x=-240;x<440;x+=51)stroke(100,117,x,445,fern,.36);
  for(const y of [137,148,163,184,210,245,291,349,420]){
    stroke(0,y,199,y,fern,.4);stroke(0,y+1,199,y+1,'#fff7cb',.32);
  }
  for(let j=0;j<6;j++){
    const y=159+j*46;
    poly([[0,y],[199,y-57],[199,y-47],[0,y+20]],M(fern,stone,.67));
  }
  for(const s of [-1,1]){
    const X=(y)=>100+s*(23+(y-113)*.22);
    for(const k of [0,1,5])L(X(119)+s*k,119,X(429)+s*k,429,fern);
    const lip=c('#8f5444','#473344');
    poly([[X(119),119],[X(119)+90*s,119],[X(416)+90*s,416],[X(416),416]],fern);
    for(let k=0;k<4;k++)L(X(119)-s*k,119,X(422)-s*k,422,k===0?lip:stone);
    for(let i=0;i<108;i++){
      const y=130+2.76*i,x=X(y)+s*(5+r()*max(1,75-(y-113)*.22));
      const size=(y-89)*.046+2.8;
      L(x,y,x+s*5,y-1.9*size,fern);
      leaf(x,y,1.6*size*s,-2*size,fern,c('#73b786','#468977'));
      leaf(x,y,-1.44*size*s,-.87*size,c('#4a9272','#2c6959'),fern);
      if(i%3===0)rose(x+s*4,y-1.9*size,size*(.72+r()*.44),floor(r()*3));
    }
    for(let j=0;j<8;j++){
      const x=(s===1?197:6)-s*r()*44,y=373+r()*60;
      leaf(x,y,-18*s,-32,fern,'#69a66d');
      rose(x,y,12+r()*8,j%3);
    }
  }
  E(96,131,21,3,M(fern,stone,.56));
  G(100,137,93,170,'#ffda8a',.45);
  for(let i=0;i<120;i++)fleck(r()*200,126+r()*187,r()<.3?2:1,r()<.45?'#ffb38a':'#ffffec',.6);
}

function sea({c,r,D,L,E,M,fill,stroke,fleck,tint}){
  const deep=c('#267397','#173856'),teal=c('#4ea8ae','#11576b'),foam=c('#d1ffdf','#51909e');
  fill(102,(x,y)=>{
    const u=(y-113)/225;
    const wave=.3*sin(x*.028+y*.087)+.12*sin(y*.31+x*.057)+.09*cos(y*1.9+sin(x*.23));
    return M(deep,teal,u*.93+.19+wave);
  });
  // A long taper of sun, broken by passing swells, reaches the dock.
  for(let y=102;y<424;y++){
    const axis=143+7*sin(y*.063),w=10+(y-110)*.17;
    for(let j=0;j<3;j++){
      const x=axis+(r()+r()-1)*w;
      fleck(x,y,1+12*r(),c('#fff3be','#ffcb97'),(.2+r()*.60)*(.5+abs(y-200)/201));
    }
    for(let j=0;j<9;j++)fleck(r()*200,y,1+r()*(3+y*.028),j%2?foam:c('#125575','#182d4c'),.07+r()*.24);
  }
  for(const [x,y] of [[2,145],[133,211],[156,260],[39,319],[5,284],[22,194],[76,255]]){
    for(let i=0;i<56;i++){
      const a=x+i,b=y+4*sin(i*.096);
      if(r()<.8)D(a,b,tint(a,b,foam,.49));
      if(i%3===0)fleck(a,b+2,6,'#e2ffe6',.18);
    }
  }
  for(let i=0;i<80;i++){
    const x=88-i*.93,y=116+i*.69;
    fleck(x,y,5+r()*17,foam,.74*r());fleck(123+i*.8,y,3+r()*12,foam,.6*r());
    for(let j=0;j<4;j++)fleck(104+sin(i*.9)*5+(r()-.52)*(58-.48*i),y,5+r()*5,j%2?'#ff7743':'#ffedc3',r()*(1-i/80)*.62);
  }
  for(let j=0;j<38;j++){
    const a=r()*52-15,b=314+r()*57;
    E(a,b,12,5,c('#44848c','#174656'));E(a,b-2,9,3,c('#78bdad','#39737c'));
    fleck(a-7,b-4,8,foam,.84);
  }
  for(const [x,y] of [[-2,208],[13,246],[182,292]]){
    for(let i=0;i<75;i++){
      const a=i/12,b=x+cos(a)*16+i*.14;
      D(b,y+sin(a)*3,tint(b,y+sin(a)*3,foam,.63));
    }
  }
}

// A winding track through woods, approaching the manor gate.
function ravine({c,r,M,L,R,E,D,poly,G,fill,tint,fleck}){
  const dark=c('#77517c','#18192f'),mist=c('#f4dbcc','#634163'),violet=c('#9070a5','#392a4a');
  const road=c('#ffedbc','#ab694d'),fire=c('#f79139','#ffb85d');
  const center=y=>99+sin((y-118)/31)*(9+min(y-110,158)*.12);
  fill(121,(x,y)=>{
    const u=(y-110)/225,bank=sin(.037*x+.044*y)*6+sin(.087*y-.051*x)*2;
    return M(mist,violet,abs(x-100)/125+u*.14+bank*.022);
  });
  for(let j=0;j<3;j++){
    for(let i=0;i<25;i++){
      const x=r()*200,y=142+j*58+6*cos(x*.078+j),h=7+r()*18;
      if(abs(center(y)-x)<21+j*9)continue;
      const tone=M(mist,dark,.32+j*.11);
      for(let k=0;k<3;k++)poly([[x-h*.36,y-k*6],[x+h*.36,y-k*6],[x,y-k*6-h*.72]],tone);
      R(x-1,y-1,2,5,tone);
    }
    for(let i=0;i<28;i++)E(r()*200,140+j*53+r()*5,9+r()*23,1+r()*3,M(mist,violet,.29+r()*.08));
  }
  for(let x=0;x<200;x++){
    const v=119+floor(6*sin(.068*x)+4*sin(.03*x));
    for(let y=v;y<v+18;y++){
      const fog=M(dark,mist,.19+.015*(y-v));
      D(x,y,tint(x,y,fog,1-smooth((y-v)/18)));
    }
  }
  for(let y=117;y<424;y++){
    const a=center(y),w=5+(y-117)*.184;
    const offset=sin(y*.08)*4;
    R(a-w-4,y,2*w+7,1,M(dark,violet,.4));
    R(a-w,y,2*w,1,M(road,mist,.29+.13*cos(y*.146)));
    if(r()>.36)fleck(a-w+1+r()*w*1.4,y,1+r()*min(w*.39,8),dark,.28);
    if(y<165&&y%6===0)R(a-w+1,y,2*w-2,1,M(road,violet,.34));
    if(y%8<2)D(a+w+offset,y,fire);
  }
  function twig(x,y,h,v,g=0){
    const a=min(x<90?41:204,max(x<90?-5:164,x+h*v)),b=y-h;
    if(g<2)poly([[x-3+g,y],[x+4-g,y],[a+1,b],[a-1,b]],dark);else L(x,y,a,b,dark);
    if(g>3)return;
    twig(a,b,h*.7,v+.35-r()*.7,g+1);
    twig(a,b,h*.56,v+(r()>.48?.92:-.98),g+1);
  }
  for(const [x,y,h] of [[2,199,39],[184,176,25],[193,264,46],[4,323,48],[196,330,34]]){
    twig(x,y,h,(x<100?1:-1)*.23);
    for(let i=0;i<24;i++)E(x+r()*40-20,y+r()*7,6+r()*5,2,M(dark,violet,r()*.47));
  }
  for(const [x,y,s] of [[13,166,2],[177,207,3],[18,282,4],[165,303,5]]){
    L(x,y,x,y+6*s,dark);E(x,y,2*s,s+1,fire);
    R(x-s,y-s,s,2,dark);R(x+1,y-s,s,2,dark);G(x,y,7*s,6*s,'#ff9a35',.83);
  }
  // The central lane stays open right through two wrought-iron gates.
  for(const s of [-1,1]){
    const a=center(340)+s*48;
    for(let j=0;j<10;j++){
      const x=a+s*j*8,y=339+j*3,top=y-43-3*j;
      R(x,top,2,y-top,dark);poly([[x-2,top],[x+1,top-7],[x+4,top]],dark);
      if(j<9)for(const z of [6,31])L(x,top+z,x+s*8,top+z-3,dark);
    }
    R(a-4,293,9,51,dark);R(a-6,291,13,4,dark);E(a,284,5,7,fire);
    G(a,285,20,35,'#ff9932',.74);
    G(100+66*s,376,57,59,'#fa9225',.85);
  }
}

function meadow({c,r,D,L,R,E,M,leaf,fill,tint,fleck}){
  const deep=c('#347965','#133531'),grass=c('#9cc452','#40724f'),lime=c('#e1e990','#6e9045'),flower=c('#fff7ce','#eef1bc');
  fill(108,(x,y)=>{
    const a=y+16*sin(y*.061+x*.019)-11*cos(.046*x);
    return M(grass,lime,.40+.33*sin(a*.047)+.17*cos(.13*x-.05*y));
  });
  for(let j=0;j<34;j++){
    const y=121+j*9,x=(j%2===0?0:127)+r()*48;
    for(let i=0;i<36;i++){
      const a=x+r()*80,b=y+sin(a*.08)*3+r()*6;
      fleck(a,b,2+r()*8,i%2?deep:lime,.38);
    }
  }
  for(let i=0;i<570;i++){
    const x=r()*200,y=113+r()*304,h=1+r()*(y-80)*.018;
    L(x,y,x+2,y-h,tint(x,y,i%2?deep:flower,.27));
    if(i%2===0)D(x,y-1,tint(x,y,lime,.56));
  }
  // Twin sets of short and long impressions curve out from the rabbit.
  for(let i=0;i<13;i++){
    const y=125+i*10+i*i*.83,x=98+sin(i*.52)*39+i*2;
    for(let s of [-1,1]){
      const a=x+s*(2+i*.23);
      E(a,y+2,1+i*.14,2+i*.22,tint(a,y,deep,.51));
      E(x+s*2,y+7+i*.5,1.1,1,tint(a,y,deep,.47));
    }
  }
  for(let i=0;i<95;i++){
    const x=i%2?r()**2*49:200-r()**2*39,y=125+r()*294;
    leaf(x,y,r()*14-7,-4-r()*11,deep,grass);
    if(i%3)continue;
    const h=y-9,w=2+r()*1.5;
    for(let t=0;t<6;t++)E(x+w*cos(t*1.047),h+w*sin(t*1.047),w*.6,w*.54,i%2?flower:'#ee8eac');
    E(x,h,1.2,1.2,'#e99336');
  }
}

function harvest({c,r,M,D,R,L,poly,E,fill,G,tint,fleck}){
  const golden=c('#ffc263','#965433'),pale=c('#ffeaa0','#bb7345'),shade=c('#bd692f','#392839');
  fill(105,(x,y)=>{
    const t=y-98,field=sin(y*.039+sin(x*.029)*1.6);
    const furrow=cos((x-97+sin(t*.051)*9)*55/(t+17));
    return M(golden,pale,.46+.26*field+.21*furrow+.07*sin(.15*y));
  });
  // Two ruts lead from the barn doors into the same raked foreground.
  for(let y=105;y<424;y++){
    const t=y-105,x=113-26*sin(t/61)+12*sin(t/27),w=8+t*.129;
    for(let j=-round(w);j<=w;j++){
      const k=abs(j)/w;
      D(x+j,y,tint(x+j,y,k>.92?shade:k>.47&&k<.72?golden:pale,.71+r()*.25));
    }
    for(const s of [-1,1]){
      if(r()>.27)fleck(x+s*.69*w,y,2+r()*w*.09,shade,.65);
      if(r()>.45){
        const a=x+s*(w+7+21*r()),h=3+t*.073;
        L(a,y,a+4,y-h,shade);
        for(let j=0;j<3;j++)L(a+4,y-h+2*j,a+4+4*s,y-h+2*j-3,pale);
      }
    }
  }
  for(let i=0;i<680;i++){
    const x=r()*200,y=108+r()*316;
    fleck(x,y,r()*5+1,r()<.36?shade:pale,r()*.42);
  }
  function bales(){
  for(const [x,y,s] of [[174,165,6],[15,223,9],[27,232,8],[171,286,12],[34,302,12]]){
    E(x+s*.48,y+s,s*1.54,s*.34,shade);
    R(x,y-s,1.1*s,2*s,shade);E(x+s,y,s,s,shade);E(x,y,s,s,pale);
    for(let i=0;i<121;i++){
      const a=s*i/121;
      D(x+cos(i*.21)*a,y+sin(i*.21)*a,golden);
    }
    for(let i=0;i<6;i++)L(x+s,y-s+i*2,x+1.6*s,y-s+i*2,golden);
  }
  }
  for(let i=0;i<32;i++){
    const x=i%2?r()*35:200-r()*39,y=418+r()*16,h=45+r()*112;
    L(x,y,x+6,y-h,shade);
    for(let j=0;j<6;j++)L(x+7,y-h+j*3,x+7+(j%2?4:-4),y-h+j*3-6,pale);
  }
  for(let i=0;i<140;i++){
    const y=113+r()*312;
    const x=113-26*sin((y-105)/61)+12*sin((y-105)/27)+(i%2?1:-1)*(19+(y-105)*.129+r()*103);
    const h=3+(y-105)*.068;
    L(x,y,x+6,y-h,shade);
    for(let j=0;j<4;j++)L(x+5,y-h+j*2,x+5+(j%2?4:-4),y-h+j*2-3,pale);
  }
  bales();
  G(71,160,104,178,'#ffd789',.3);
}
const maps={valentine:stationery,women:starmap,mother:greenhouse,father:sea,halloween:ravine,easter:meadow,thanks:harvest};
module.exports={ground,lightPrint};
