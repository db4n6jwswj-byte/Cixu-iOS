'use strict';

// Advent at the forest post office. The snowy trail, strings of lights and
// star share their pixel coordinates with the winter animation tracks.
module.exports=function winter(p,dark,live=false) {
  const {dot,rect,line,ellipse,poly,sky,glow,mix,rand,sprite}=p;
  const snow=dark?'#adcbe4':'#fffdf6', blue=dark?'#668cbc':'#b1d1e8';
  const shade=dark?'#47659c':'#7aa6c4',night=dark?'#15263f':'#284864';
  const lamp='#ffbd64',white='#fff9d6',ice=dark?'#8be6da':'#ceeae9';
  sky(dark?[[0,'#172c44'],[43,'#213f6f'],[72,'#4c7294'],[93,'#da9391'],[152,'#38517a']]:
    [[0,'#d6ebff'],[39,'#81bcda'],[74,'#b9dfee'],[93,'#ffd6be'],[152,'#eef5fb']]);
  // Folded aurora, with the bright lower edge breaking into fine vertical rays.
  const breeze=p.cue==='aurora',phase=p.time*Math.PI*2;
  for(let x=0;x<200;x++){
    const lift=breeze?3*Math.sin(x*.043-phase)+1.6*Math.cos(x*.088+2*phase):0;
    const base=Math.round(41+Math.sin(x*.038)*11+Math.sin(x*.076+.5)*5+lift);
    const a=(dark?.78:.53)*(breeze?.96+.21*Math.cos(phase*2-x*.057):1);
    for(let j=-24;j<=6;j++){
      const y=base+j;
      if(y<0)continue;
      const ray=breeze?x+1.8*Math.sin(x*.06+phase):x;
      const t=a*(.74+.13*Math.sin(ray*.5)+.09*Math.cos(ray*1.44))*
        (1-Math.abs(j)/(j<0?25:7))**1.6;
      dot(x,y,mix(p.pixels[y][x],x<100?ice:dark?'#97a9fd':'#ece9fe',t));
    }
  }
  glow(126,86,80,32,'#ffcf92',.9);
  function star(x,y,r,c){
    line(x-r,y,x+r,y,c);line(x,y-r-1,x,y+r+1,c);
    if(r>2)rect(x-1,y-1,3,3,c);
    dot(x,y,'#ffffff');
  }
  for(let i=0;i<78;i++){
    const x=rand()*200,y=rand()*74;
    if(i%14===0)star(x,y,1,white);else dot(x,y,i%3===0?'#fffff8':dark?'#a0c3e4':'#e0f8ff');
  }
  // An ice-blue evening train of mountains.
  function range(base,frequency,peak,c,light){
    let last=base;
    for(let x=0;x<200;x++){
      const y=Math.round(base+peak*(Math.sin(x*frequency+.8)+.4*Math.cos(x*.23)+.1*rand()));
      rect(x,y,1,112-y,c);
      if(y>=last)rect(x,y,1,1+Math.floor(3*rand()),light);
      last=y;
    }
  }
  range(76,.08,6,dark?'#536892':'#96bdd5',dark?'#8192b1':'#e8e9ef');
  range(84,.064,5,dark?'#384d74':'#669bb4',dark?'#49618b':'#88b4d2');
  function fir(x,y,h,body,side,cap){
    rect(x-1,y-h+2,h>30?3:1,h,body);
    const layers=h>45?6:h>23?4:3;
    for(let i=0;i<layers;i++){
      const drop=Math.round(h*(.25+i*(.67/(layers-1))));
      const w=Math.floor(.29*drop);
      const top=y-h+Math.max(0,drop-Math.ceil(h*.28)),low=y-h+drop;
      poly([[x,top],[x+w,low],[x+1,low-1],[x-1,low],[x-w,low]],body);
      poly([[x,top],[x-1,low-2],[x-w,low]],side);
      if(cap){
        for(let z=-w;z<=w;z++){
          const yy=top+Math.floor((low-top)*(Math.abs(z)/(w||1))*.83);
          const d=rand();
          if(d>.18)rect(x+z,yy,1,Math.max(1,Math.floor(h/21*d)),z<=0?cap:blue);
          if(d>.66)rect(x+z,low-1,1,2,body);
        }
      }
    }
  }
  for(let i=-1;i<58;i++)fir(i*4,98+Math.round(rand()*5),12+Math.floor(rand()*18),
    dark?'#254368':'#467a96',dark?'#356084':'#6296ae');
  for(const [x,h] of [[6,68],[25,46],[34,41],[70,34],[87,27],[93,32],[163,39],[178,51],[193,69]]){
    fir(x,105,h,dark?'#152c44':'#245674',dark?'#235069':'#367789',dark?'#86abc7':'#eefaff');
  }
  for(let x=0;x<200;x++){
    const y=98+Math.round(Math.sin(.04*x)*3);
    rect(x,y,1,152-y,blue);
    rect(x,y,1,4,snow);
  }
  ellipse(58,122,86,20,snow);
  ellipse(175,118,57,14,snow);
  ellipse(132,106,45,6,shade);
  // Timber walls, two roof pitches, chimney and a little arched porch.
  const timber=dark?'#633d45':'#995b51',plank=dark?'#935353':'#cb7961';
  // Puffs expand and lose their hard centres above the flue. A single
  // shared breeze carries the taller wisps farther across the curtain.
  if(breeze)for(let i=0;i<6;i++){
    const age=(p.time*2+i/6)%1,wind=Math.sin(phase+age*5.8);
    const x=144+age*(12+wind*6)+3*Math.sin(phase*2-5*age),y=64-24*age;
    const alpha=Math.min(1,age*10)*(1-age);
    glow(x,y,2+6*age,3+age*3,'#e3efff',alpha*.48);
    for(let u=0;u<3;u++){
      const a=Math.round(x+(u-1)*(1+age*3)),b=Math.round(y+Math.sin(u*2+age*4));
      dot(a,b,mix(p.pixels[b][a],white,alpha*.82));
      dot(a,b-1,mix(p.pixels[b-1][a],snow,alpha*.59));
    }
  }else for(let i=0;i<7;i++){
    const x=144+Math.round(Math.sin(i*1.25)*3);
    glow(x,68-i*3,6,5,'#dfeaff',.4);
    rect(x,67-i*3,2+i%2,2,dark?'#a4bcce':'#ffffff');
  }
  rect(142,66,6,16,timber);rect(141,64,8,3,night);rect(141,63,8,2,snow);
  rect(103,87,55,19,timber);
  rect(103,87,28,19,plank);
  poly([[103,89],[117,74],[131,89]],plank);
  for(let j=89;j<=104;j+=3)line(104,j,157,j,'#7b4442');
  for(const x of [103,129,156])rect(x,87,2,19,night);
  poly([[116,71],[147,71],[163,89],[132,89]],night);
  poly([[115,70],[147,70],[162,86],[132,86]],blue);
  poly([[115,70],[147,70],[159,83],[145,82],[130,84]],snow);
  for(let i=0;i<18;i++){
    const x=132+Math.floor(rand()*29);
    rect(x,85,1,Math.ceil(rand()*3),snow);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<19;i++){
      rect(117+sign*i,72+i,1,4,night);
      rect(117+sign*i,69+i,1,4,snow);
    }
  }
  function window(x,y,w,h){
    rect(x-1,y-1,w+2,h+3,night);
    rect(x,y,w,h,lamp);
    rect(x,y,w,Math.floor(h*.65),white);
    rect(x+Math.floor(w/2),y,1,h,timber);
    rect(x,y+Math.floor(h*.45),w,1,timber);
    rect(x-1,y+h+1,w+2,1,snow);
    glow(x+w/2,y+h/2,w+7,h+5,'#ff9e32',.64);
  }
  window(114,83,7,5);window(134,92,7,8);window(146,92,7,8);
  if(p.cue==='hearth'){
    // A fire behind the panes and a curious cat on the sill. Keep the
    // mullions in front, and reflect the warm pulse on the porch below.
    for(const x of [137,149]){
      const flicker=.54+.21*Math.sin(phase*3+x)+.12*Math.cos(phase*7-x)+.09*Math.sin(phase*11);
      glow(x,96,10,8,'#ffb04d',flicker*.64);
      for(let j=0;j<7;j++)if(j!==3)rect(x-3+j,92,1,3,mix('#f99c3b',white,flicker));
    }
    const peek=Math.round(4*Math.min(1,Math.max(0,(Math.sin(phase-1)+.1)*2)));
    if(peek>0){
      const x=151,y=100-peek;
      rect(x-1,y,3,peek,'#704244');dot(x-1,y-1,night);dot(x+1,y-1,night);
      if(peek>2&&p.time>.29&&p.time<.55){dot(x-1,y+1,white);dot(x+1,y+1,white);}
    }
  }
  rect(112,92,10,14,night);rect(113,93,8,13,'#ec8247');rect(114,93,6,13,'#ffe78e');
  rect(119,94,1,12,'#ffbc4e');rect(112,90,11,2,snow);
  rect(110,106,15,1,night);rect(109,107,17,1,blue);
  glow(117,101,22,21,'#ffb347',.75);
  for(let x=131;x<162;x+=4)dot(x,89,x%3?white:'#ff6843');
  // Light on the winding path is reflected in alternating snow ridges.
  for(let y=108;y<152;y++){
    const t=y-108;
    const cx=Math.round(116-1.1*t-10*Math.sin(t*.26)),w=Math.floor(4+t*.42);
    rect(cx-w-3,y,2*w+5,1,blue);
    rect(cx-w,y,w*2,1,mix('#ffd080',snow,t/33));
    rect(cx-w+1,y,2,1,snow);
    if(t%3===0)rect(cx+(t%2?2:-2),y,2,1,shade);
  }
  if(p.cue==='hearth'){
    glow(117,103,12,12,'#fff2ac',.32+.14*Math.sin(phase*3)+.09*Math.sin(phase*7));
    glow(110,113,12,6,'#ffb44e',.21+.12*Math.sin(phase*3-.3));
    for(let i=0;i<8;i++){
      const v=.5+.5*Math.sin(phase*2-i*.85);
      glow(131+i*4,89,3,3,white,v*.72);
    }
  }
  // A single dressed spruce, with overlapping boughs and a string of lights.
  ellipse(51,114,31,4,blue);
  fir(51,116,61,'#0f3742','#11605e',snow);
  const bulbs=['#ff664c','#ffbf47','#faffd8','#62efcf'];
  for(let i=0;i<4;i++){
    const w=5+3*i;
    for(let x=-w;x<=w;x++){
      const y=67+i*11+Math.round(Math.sin((x/w+1)*1.6)*3+x*.18);
      dot(x+51,y,'#d9924c');
      if((x+w)%4===0){
        const color=bulbs[Math.floor(rand()*4)];
        glow(x+51,y,5,5,color,.86);rect(51+x,y,2,2,color);dot(x+51,y,white);
      }
    }
  }
  glow(51,53,19,17,'#ffb941',.94);
  poly([[51,47],[53,51],[57,52],[54,55],[55,59],[51,57],[47,59],[48,55],[45,52],[49,51]],'#ffbf3d');
  star(51,53,4,white);
  for(const [x,y,c] of [[37,109,'#be3a4a'],[46,111,'#da533f'],[58,108,'#b42c44']]){
    rect(x,y,8,6,c);rect(x-1,y-1,10,2,lamp);rect(x+3,y-1,2,7,white);
  }
  // The red postbox and a trail of tiny fence posts lead out of frame.
  for(let j=0;j<2;j++)line(156,110+j*4,199,122+j*4,night);
  for(let i=0;i<6;i++){
    const x=155+i*9,y=107+Math.round(i*2.5);
    rect(x,y,3,11,night);rect(x,y,1,9,shade);rect(x-1,y-1,5,2,snow);
  }
  sprite(141,104,[
    '..wwwww..','.wwwwwww.','wsssssssw','drfffrrrd','drdddddrd','drfffrrrd',
    'drffffrrd','drrfffrrd','ddddddddd','...dd....','...dd....','...dd....','..sssw...'
  ],{d:'#612b3b',r:'#c13748',f:'#fb614c',w:snow,s:blue});
  for(const [x,h] of [[2,74],[17,49],[186,46],[201,79]])fir(x,128,h,night,dark?'#25516b':'#286070',snow);
  for(let i=0;i<74;i++){
    const x=Math.floor(rand()*200),y=94+Math.floor(rand()*43);
    if(x<22||x>174||y<97)dot(x,y,'#f8fffb');
  }
  if(p.pixels.length>152){
    // Continue the bend from row 151 (snow between x=57 and x=100).
    // The path gets wider as it crosses the hollows of the snowfield.
    const cold=dark?'#36577f':'#96bed7',frost=dark?'#9cbfe0':'#edf8fc';
    const amber=dark?'#eab89b':'#ffdcac';
    const curve=[[151,79,-1.5],[176,35,-.6],[202,39,.74],[240,93,1.47],
      [279,142,.86],[321,157,-.12],[378,122,-.93],[424,91,-.24]];
    function trail(y){
      const i=curve.findIndex(k=>k[0]>=y);
      const [a,x,v]=curve[i-1],[b,u,w]=curve[i];
      const k=(y-a)/(b-a);
      return Math.round(x+(u-x)*k*k*(3-2*k)+(b-a)*k*(1-k)*(v*(1-k)-w*k));
    }
    const tint=(x,y,c,a)=>dot(x,y,mix(p.pixels[y][x],c,a));
    for(let y=152;y<424;y++){
      const t=y-151,d=t/272,cx=trail(y);
      const l=Math.round(cx-22-t*.36+Math.sin(t*.21)*2);
      const r=Math.round(cx+21+t*.34+Math.sin(t*.16)*2);
      const drift=17*Math.sin(.066*t)+6*Math.cos(t*.12);
      const edge=2+Math.floor(d*5),crest=y%9===0?1:0;
      const path=mix(snow,dark?'#5e82a8':'#d5e7f4',Math.min(1,t/91)*(.52+.32*d));
      const bank=mix(blue,cold,d*.65);
      rect(0,y,200,1,bank);
      rect(l-edge,y,r-l+2*edge,1,mix(bank,frost,.3));
      rect(l,y,r-l,1,path);
      rect(l+1,y,edge+crest,1,mix(snow,frost,d));
      rect(r-edge,y,edge,1,mix(path,blue,.37));
      if(t>5){
        // Fine, broken flutes left by a sledge beside the footsteps.
        const track=Math.round(cx+11+.12*t+.1*drift);
        rect(track,y,1+Math.floor(d*2),1,mix(path,shade,.19));
        if(t%10<7)rect(track+2+Math.floor(d*3),y,1,1,mix(path,snow,.73));
      }
      // Blue shadows of trees outside the picture, cast diagonally over
      // both banks. Leave the ribbons broad and soft near the reader.
      for(let x=0;x<200;x++){
        const f=y+(.28+.13*Math.sin(t*.03))*x+3*Math.sin(x*.053+y*.018)+Math.sin(x*.13);
        const light=(y-152)/22;
        const band=Math.sin(f*.108)+.38*Math.sin(f*.247)+.22*Math.sin(f*.48);
        if(band>.42)tint(x,y,frost,Math.min(1,light)*(band>1?.24:.10));
        if(band<-.46)tint(x,y,cold,Math.min(1,light)*(band<-1?.20:.09));
      }
    }
    glow(154,191,86,39,amber,.46);
    glow(43,320,107,80,amber,.32);
    // The receding fence makes a broken shadow at the far right.
    poly([[200,156],[179,159],[169,159],[141,164],[156,165],[178,162],[200,162]],mix(blue,shade,.47));
    line(192,160,160,168,mix(blue,shade,.44));
    line(199,162,179,168,mix(blue,shade,.38));
    // Wind has carved little ledges on the shaded bank. A few dry
    // blades peek out where the snow has piled up against the bank.
    for(const [x,y,w] of [[116,180,34],[163,223,41],[0,239,27],[14,259,46],[0,307,62],[8,348,18]]){
      for(let i=0;i<w&&x+i<200;i++){
        const h=Math.round(Math.sin(i/w*Math.PI)*w*.12);
        const j=y-h-Math.round(.085*i);
        tint(x+i,j,snow,.42);
        if(h>1)tint(x+i,j+1,frost,.39);
        if(h>2)tint(x+i,j+h,cold,.28);
      }
    }
    for(const [x,y,h] of [[5,236,6],[10,237,4],[6,304,4],[10,305,11],[13,306,7],[21,303,5]]){
      const u=x+Math.round(h*.54);
      line(x,y,u,y-h,mix(blue,night,.52));
      line(u-1,y-h,u+1,y-h-2,mix(amber,shade,.35));
      dot(u,y-h-2,snow);line(x-4,y,x+1,y,snow);
    }
    // Powder blown into fine, uneven cornices. Keep each highlight short.
    for(let i=0;i<215;i++){
      const x=Math.floor(rand()*200),y=154+Math.floor(rand()*269);
      const n=1+Math.floor(rand()**3*(2+(y-151)/27));
      const c=p.pixels[y][x];
      rect(x,y,n,1,mix(c,i%4?frost:cold,.12+.28*rand()));
      if(n>=5)rect(x-2,y+1,Math.ceil(n*.52),1,mix(c,cold,.18));
      if(i%11===0)dot(x,y,snow);
    }
    // Left and right boot prints, deeper at the toe, with powder on
    // the near lip. Below the last bend the trail runs under fresh snow.
    let step=0;
    for(let y=153;y<360;y+=3+Math.floor((y-149)/18)){
      const side=step++%2? -1:1;
      const size=1+Math.floor((y-151)/46);
      const x=trail(y)+side*(1+size);
      const dx=Math.sign(trail(y+2)-trail(y-1));
      const c=p.pixels[y][x],a=Math.max(.18,1-(y-153)/98);
      const sole=mix(c,shade,a),edge=mix(c,snow,.64);
      rect(x,y,size+1,1,sole);
      if(size>1){
        rect(x+dx,y+1,size,1,sole);
        rect(x+dx-1,y+2,size+1,1,edge);
        if(size>2)rect(x+2*dx,y+3,size-1,1,mix(c,shade,a*.88));
      }
    }
    // Close crop of one branch overhanging the outer bank. The underside
    // carries cool needles, while caps of snow catch the light from the door.
    const leaf=dark?'#25465c':'#406e7c',tip=dark?'#4d8386':'#639795';
    function twig(x,y,u,v){
      const span=Math.max(Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<span;i+=2){
        const s=i/span,xx=x+(u-x)*s,yy=y+(v-y)*s;
        const n=Math.round((.45+rand()*.55)*(1-s)*9)+1;
        line(xx,yy,xx-n*.66,yy+n,leaf);
        line(xx,yy,xx-n,yy-n*.48,tip);
        line(xx,yy,xx-n*.32,yy+n*.67,night);
      }
      line(x,y,u,v,leaf);
      for(let i=0;i<span*.83;i++){
        const s=i/span,xx=x+(u-x)*s,yy=y+(v-y)*s;
        const h=1+Math.round((1-s)*(2+rand()*2));
        rect(xx,yy-h,2,h,blue);
        rect(xx,yy-h-1,2,Math.max(1,h-1),snow);
      }
    }
    line(199,279,186,264,night);line(199,278,188,263,leaf);
    twig(201,272,185,246);twig(194,271,179,257);twig(201,279,168,268);
    twig(201,277,193,264);
    twig(198,282,174,288);twig(202,293,185,302);
    for(const [x,y] of [[185,273],[190,274],[187,278],[195,292],[191,294]]){
      ellipse(x,y,2,2,'#9b3642');
      rect(x-1,y-1,3,2,'#e95c49');dot(x-1,y-1,white);
    }
    for(const [x,y] of [[15,168],[183,174],[130,193],[193,232],[9,269],[43,298],[21,359],[177,346],[117,399]]){
      const c=mix(p.pixels[y][x],snow,.7);
      line(x-1,y,x+1,y,c);line(x,y-2,x,y+2,c);dot(x,y,'#fffef2');
    }
    // A fox crosses the path below the buttons, leaving pairs of tracks.
    if(live)return;
    for(let i=0;i<8;i++){
      const x=163+i*5,y=359+Math.round(2*Math.sin(i*.75))+(i%2?1:0);
      rect(x,y,2,1,mix(p.pixels[y][x],shade,.73));dot(x+1,y+1,snow);
    }
    ellipse(149,359,16,1,mix(p.pixels[359][149],shade,.48));
    sprite(135,345,[
      '....k...k.......................',
      '....kr..rk......................',
      '....kroorr...................ww.',
      '...roooorr..................www.',
      '..rowkooorroooooor.........www..',
      'kwwwwwoooooooooooorr.....ooow...',
      '.kwwwwwoorooooooooorr..ooooo....',
      '...wwwwwooooorrrroorrroooor.....',
      '.....wwworrwwwrrrrrrrrrrrr......',
      '......wwor....rroor..rr.........',
      '......oror.....rr.o.............',
      '.....rk.rr......r.or............',
      '.....k..k.......k..r............',
      '....kk.kk......kk..kk...........',
    ],{k:night,w:white,o:dark?'#e78755':'#e87c36',r:dark?'#a34b3b':'#b4432c'});
  }
};
