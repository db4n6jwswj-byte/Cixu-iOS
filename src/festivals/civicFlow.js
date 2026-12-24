'use strict';

// A distinct middle distance for each print. The front and the horizon
// keep their crisp contrast; the reading plane shares their reflected light.
function ground(p,dark,scene) {
  const {mix:M,pixels:B,line:L,rect:R,ellipse:E,poly:P,dot:D,glow:G}=p;
  const {sin,cos,PI,abs,floor}=Math;
  let seed=2057641;
  const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick=n=>floor(r()*n);
  const c=(light,night)=>dark?night:light;
  const shade=(x,y,h,a)=>M(B[Math.round(y)]?.[Math.min(199,Math.max(0,Math.round(x)))]||h,h,a);
  const grain=(x,y,w,h,a)=>R(x,y,w,1,shade(x,y,h,a));
  const margin=x=>Math.pow(abs(x-100)/100,3);
  const ivory='#fff5cc';
  const amber='#ffc966';
  const ink='#291f44';
  const spark=(x,y,col)=>{
    L(x-1,y,x+1,y,col);L(x,y-2,x,y+2,col);D(x,y,ivory);
  };
  const arc=(x,y,w,h,tone)=>{
    for(let i=0;i<58;i++){
      const a=.1047*i;
      const q=Math.cos(a)*w;
      if(i%9!==1)D(x+q,y+h*Math.sin(a),tone);
    }
  };
  function petal(x,y,size,tone,col){
    const u=Math.cos(y+x/2),v=Math.sin(x*.8+y);
    E(x+2,y+2,size+1,1,shade(x,y,ink,.12));
    P([[x,y],[x+size*u,y-size],[x+size*1.7,y-size*.8],[x+size,y+size*v]],tone);
    D(x+1,y-size,col);
  }
  function fill(y0,y1,sample){
    for(let y=y0;y<=y1;y++)for(let x=0;x<200;x++)B[y][x]=sample(x,y,B[y][x]);
  }
  function canopy(x,y,w,h,tones){
    E(x,y,w*.9,h*.89,tones[0]);
    for(let i=0;i<.45*w*h;i++){
      const a=r()*PI*2,t=Math.sqrt(r()),v=sin(a)*t;
      const u=x+w*cos(a)*t,j=y+h*v;
      const tone=tones[Math.max(0,Math.min(tones.length-1,floor(1.42-v*1.4+r()*1.35)))];
      R(u,j,1+pick(5),1+pick(3),tone);D(u+pick(5),j-2,tone);
    }
  }
  if(scene==='newyear'||scene==='labor'){
    // Strips of firework light are broken into flickering, widening trails.
    // In the working port the white wakes curve towards a small tug.
    const city=scene==='newyear',origin=city?121:123;
    const water=city?c('#9474c4','#343065'):c('#389aa5','#125679');
    const tint=city?c('#c2b6e4','#303560'):c('#9edcd5','#204555');
    const deep=city?c('#8978b2','#211e41'):c('#37a299','#113242');
    const glints=city?[[20,'#fc947f'],[52,'#71fdeb'],[89,'#ffa6e3'],[128,ivory],[168,'#ff7996']]:
      [[24,'#436981'],[66,'#579790'],[151,'#ffd477']];
    fill(origin,423,(x,y)=>{
      const z=(y-origin)/270;
      const t=.34+sin(x*.049+y*.035)*.13+sin(x*.081-y*.027)*.08;
      let a=M(water,tint,Math.min(1,z*5));
      a=M(a,deep,.16*t+.24*margin(x)+Math.max(0,(z-.52)*.9));
      for(const [u,col] of glints){
        const delta=(x-u-sin(y*.29)*z*5)/(5+z*17);
        if(abs(delta)<2)a=M(a,col,(city?.19:.25)*Math.max(0,1-abs(delta/1.8)));
      }
      return a;
    });
    for(let y=origin;y<424;y++){
      const z=(y-origin)/270;
      for(let j=0;j<7;j++){
        const x=pick(200),bright=pick(3);
        const w=1+pick(7+15*z);
        const a=(.45+.5*margin(x)+.48*Math.max(0,1-z*4));
        const col=bright?ivory:deep;
        grain(x,y,w,col,(.05+.16*r())*a);
        if(!pick(5))grain(x+w-1,y+1,1+pick(5),col,.09*a);
      }
      for(const [u,col] of glints){
        const dx=(r()+r()+r()-1.5)*(6+z*28);
        const x=u+dx+sin(y*.26)*4*z;
        const a=.65*Math.pow(1-Math.min(1,z*3.8),2)+(.04+.23*r())*(.61+margin(x));
        if(r()<.73)grain(x,y,1+pick(3+z*9),col,a);
        if(!pick(17))grain(u+dx*2,y,1+pick(4),col,.41);
      }
    }
    // Long flickering reflections start at each pier and follow the
    // local current. The hull breaks up into different ribbons of paint.
    const strips=city?[[0,7,44,ink],[53,7,36,ink],[106,7,41,ink],[157,7,47,ink],
      [116,24,76,ink],[120,2,89,amber],[138,3,85,amber],[128,10,103,ivory]]:
      [[0,48,34,ink],[17,4,73,'#cb553e'],[39,4,68,'#d94d24'],[61,110,27,'#17254d'],
        [78,15,47,'#df555d'],[103,21,39,'#3aafb9'],[121,8,45,ivory],[160,10,57,amber]];
    for(const [x,w,h,color] of strips){
      for(let v=0;v<h;v++){
        const t=v/h,dx=sin(v*.45)*t*7+t*(r()-.5)*16;
        for(let u=0;u<w;u+=3+pick(4)){
          if(r()>t*.83)grain(x+u+dx,origin+v,2+pick(5),color,(.35+.31*r())*(1-t));
        }
      }
    }
    if(city){
      G(53,145,46,53,'#65e5f9',.26);G(127,158,26,72,'#ffc374',.26);G(164,288,45,77,'#ff879a',.16);
      for(const [x,y] of [[58,173],[133,190],[24,239],[182,264],[101,292],[134,313],[34,154],[53,277]]){
        const a=shade(x,y,ivory,.53);
        L(x-4,y,x+5,y,a);spark(x,y,a);
      }
      // Pale wakes curve back from the nearby sailing boats.
      for(const [a,b,d] of [[17,359,1],[161,344,-1],[54,338,1],[175,190,-1]]){
        for(let j=0;j<3;j++)for(let i=0;i<95;i++){
          const t=i/95,x=a+d*(8+91*t),y=b-2-39*t-13*t*t-5*j*t+sin(t*8)*5;
          if(pick(3))grain(x,y+pick(3),1+pick(6),ivory,(1-t)*(.15+r()*.28));
        }
      }
      // Two rings spread from a bobbing buoy on the near shore.
      for(const [x,y] of [[15,257],[187,212],[55,310]]){
        for(let i=0;i<3;i++)arc(x,y,5+i*6,1+i*2,shade(x,y,'#cceaff',.24-i*.046));
        if(x===55)continue;
        R(x-3,y-2,7,2,shade(x,y,ink,.59));R(x-1,y-6,3,4,'#ca4263');
        R(x,y-5,1,2,ivory);G(x,y-6,9,12,'#f773a5',.43);
        for(let j=1;j<8;j++)grain(x-pick(3),y+2*j,3+pick(4),'#ff9b7f',.52-j*.06);
      }
    }else{
      G(151,158,33,100,'#ffde90',.32);
      for(let i=0;i<374;i++){
        const z=r(),x=150+(r()+r()-1)*(.2+z)*48+7*sin(z*22),y=134+z*242;
        grain(x,y,2+pick(3+z*8),i%2?amber:ivory,.12+.35*r());
      }
      for(let j=0;j<8;j++){
        for(let i=0;i<106;i++){
          const t=i/106, x=28+200*t+(j<4?-1:1)*t*21;
          const y=174+147*t+sin(PI*t)*6+cos(t*PI*2)*3+(j<4?-j:j-3)*t*5;
          if(pick(4))grain(x,y,1+pick(6),j===1||j===4?ivory:'#8af1df',(.24+r()*.27)*(1-.4*t));
        }
      }
      const hull=shade(24,171,ink,.6);
      P([[10,169],[35,169],[31,174],[16,174]],hull);R(14,167,18,2,'#d66943');
      R(17,162,9,5,'#fff2bc');R(18,163,5,2,hull);R(26,159,3,8,hull);R(16,161,11,1,hull);
      for(let j=0;j<38;j++)grain(12+pick(21),175+pick(16),1+pick(5),j%2?hull:ivory,.32);
      for(const [x,y] of [[151,160],[161,217],[159,243],[171,268],[77,319]])spark(x,y,shade(x,y,ivory,.36));
      for(let i=0;i<160;i++){
        const x=i*.64,y=272+i*.57+16*sin(i*.021);
        if(pick(3))grain(x,y,1+pick(5),'#e2ffeb',.27);
      }
      for(let i=0;i<5;i++){
        const x=i*19,y=272+i*17+16*sin(i*.62);
        E(x,y,3,2,shade(x,y,ink,.45));R(x-2,y-2,5,2,shade(x,y,amber,.7));
      }
    }
  }

  if(scene==='national'){
    // Red paving in one-point perspective. Side pools pick up the lit
    // gateways; scattered petals lead all the way to the peonies.
    const pave=c('#f0b197','#65293b'), far=c('#f9a86d','#a33839');
    const rim=c('#9a4853','#2b1934'),line=c('#cd7e6c','#672d41');
    fill(125,369,(x,y)=>{
      const v=y-125,w=abs(x-100);
      const band=w/(v+26);
      const slab=Math.floor(Math.sqrt(v+10)*.74);
      let a=M(far,pave,Math.min(1,v/64));
      a=M(a,rim,Math.min(.42,.09*margin(x)+v/780+(band>.42?.098:0)));
      if(slab%2)a=M(a,ivory,.055);
      return M(a,amber,.09*Math.max(0,1-w/46));
    });
    for(let j=-8;j<=8;j++){
      if(!j)continue;
      const x=100+j*3;
      L(x,126,100+j*33,363,shade(69,240,rim,.33));
      L(x+1,126,101+j*33,363,shade(69,240,ivory,.075));
    }
    for(const y of [128,133,141,154,174,205,250,313]){
      grain(0,y,200,rim,.25);grain(0,y+1,200,ivory,.11);
      for(let i=0;i<12;i++)grain(pick(200),y+2,2+pick(9),ivory,.13);
    }
    for(const [x,v] of [[15,34],[59,28],[100,66],[139,26],[184,51]]){
      G(x,138,25,v*1.46,amber,.32);
      for(let i=0;i<82;i++){
        const d=Math.pow(r(),1.45),dx=(r()-.5)*(6+16*d);
        grain(x+dx,132+d*v,1+pick(4),ivory,(1-d)*r()*.6);
      }
    }
    // Marble rails start from the gates. The paving radiates out from
    // their feet and lanterns cast long diagonal pools of reflection.
    const pale=c('#ffe2b2','#bb6b5d');
    for(const side of [-1,1]){
      for(const base of [10,32,52]){
        const u=100+side*base;
        const w=base*1.94;
        P([[u,127],[u+side*2,127],[u+w*side+9,151],[u+w*side-9,151]],M(pave,rim,.65));
        for(let j=0;j<7;j++){
          const z=j/6,x=u+side*w*z,y=126+22*z,s=1+z*1.9;
          L(x,y-2*s,x+side*w/6,y-2*s+3,pale);
          L(x,y,x+side*w/6,y+4,rim);
          R(x-s*.5,y-3*s,s,3*s,pale);
          E(x,y-3*s,s*.64,s*.64,M(pale,ivory,.56));
        }
      }
    }
    for(const dir of [-1,1]){
      const pole=c('#95523f','#492036'),hot=c('#e3582d','#cf3e2e');
      for(const [offset,y,s] of [[63,147,1],[79,168,1.4],[95,211,2.4]]){
        const x=100+dir*offset;
        P([[x,y],[x-5*dir*s,y+2],[x-9*dir*s,y+32*s],[x+9*dir*s,y+32*s]],shade(x,y,rim,.18));
        for(let j=0;j<41;j++){
          const t=r(),u=x-5*dir*t*s+(r()-.5)*t*16*s;
          grain(u,y+5*s+31*t*s,1+pick(7),j%2?amber:hot,.24+r()*.35);
        }
        R(x-2*s,y-16*s,3*s,16*s,pole);R(x-s,y-16*s,s,16*s,amber);
        E(x,y-19*s,5*s,4*s,hot);E(x,y-19*s,2*s,4*s,'#ff8941');
        R(x-3*s,y-23*s,6*s,1,pole);R(x-3*s,y-15*s,6*s,1,amber);
        G(x,y-20*s,11*s,13*s,amber,.39);E(x,y+2,6*s,1.6*s,shade(x,y,rim,.47));
        G(x,y+11*s,9*s,27*s,'#fc803f',.36);
      }
      for(let j=0;j<115;j++){
        const y=196+pick(174),x=100+dir*(74+26*r()-(y-196)*.07);
        grain(x,y,1+pick(4),j%2?'#f45152':amber,.11+r()*.28);
      }
    }
    for(let j=0;j<39;j++){
      const x=pick(200),y=155+pick(186);
      petal(x,y,1+pick(3),shade(x,y,'#dd314a',.24+margin(x)*.6),shade(x,y,ivory,.41));
    }
  }
  if(scene==='teachers'){
    // Rows of empty desks under the last warm light through the mullions.
    const wall=c('#f4d8ac','#47353b'),floorColor=c('#dcad82','#3e3239');
    const oak=c('#bc784e','#773f39'),shadow=c('#914932','#241f2e');
    // The far panelled wall turns along the window jamb. Parquet and the
    // chair legs converge to a vanishing point above the skirting.
    const corner=x=>157+Math.max(0,x-168)*.98;
    fill(127,359,(x,y)=>{
      const edge=corner(x),q=y-edge;
      if(q<0){
        const u=x<168?x:168+Math.sqrt(x-168)*7;
        let a=M(wall,oak,.24+(x>=168?.23:0));
        if(floor(u)%12===0||q>-5||y<133)a=M(a,shadow,.32);
        if(floor(u)%12===1||abs(q+6)<1)a=M(a,ivory,.32);
        return a;
      }
      const z=y-103,t=9*(x-93)/z;
      const v=2590/z+floor(t)*.41;
      let a=M(floorColor,oak,.09+.12*cos(14*floor(t)+floor(v))**2);
      if(t-Math.floor(t)<7/z||v-Math.floor(v)<1300/z**2)a=M(a,shadow,.2);
      if(q<6)a=M(a,shadow,.15);
      return M(a,shadow,.18*margin(x));
    });
    P([[0,127],[120,127],[108,136],[0,136]],M(wall,shadow,.53));
    R(0,151,164,1,M(oak,ivory,.4));
    R(12,148,76,17,M(oak,shadow,.24));
    for(let x=14;x<85;x+=8)R(x,149,6,13,oak);
    R(10,145,81,5,M(oak,shadow,.55));R(10,145,81,2,M(wall,ivory,.5));
    R(22,141,19,4,shadow);R(23,142,18,2,wall);
    // Vary the row spacing and the seat size with distance.
    function desk(x,y,w){
      const right=x+w,t=w*.19;
      const darkWood=shade(x,y,shadow,.31),lit=shade(x,y,ivory,.34),warm=shade(x,y,oak,.32);
      const leg=Math.max(2,w*.055);
      P([[x+4,y+w*.45],[right,y+w*.45],[right-20,y+w*.61],[x-22,y+w*.61]],shade(x,y,shadow,.22));
      for(const u of [x+3,right-6])R(u,y+3,leg,w*.47,darkWood);
      R(x,y,w,t,warm);R(x,y+t,w,2,darkWood);
      P([[x,y],[x+w*.1,y-t],[right-w*.09,y-t],[right,y]],lit);
      L(x,y,right,y,darkWood);L(x,y+2,right,y+2,lit);
      for(let i=0;i<4;i++)R(x+w*r()*.5,y-t*.6+i*.75,w*.27,1,shade(x,y,oak,.15));
      R(x+w*.16,y+t*.45,w*.68,w*.18,darkWood);R(x+w*.16,y+t*.45,w*.68,2,warm);
      for(const a of [.17,.78])R(x+w*a,y+t*1.25,leg,w*.31,darkWood);
      // A notebook left at one end of the desk.
      if(x<95||y<188){
        const start=x+w*.22,dy=y-t*.77;
        P([[start,dy],[start+w*.31,dy],[start+w*.28,y-2],[start-2,y-2]],shade(x,y,ivory,.54));
        L(start-2,y-2,start+w*.26,y-2,shade(x,y,'#487171',.24));
      }
    }
    for(const x of [-22,28,116,166])desk(x,181,46);
    for(const x of [0,129])desk(x,227,68);
    for(const x of [-38,138])desk(x,296,92);
    for(let j=0;j<2;j++){
      const x=153+j*27;
      for(let y=128;y<=359;y++){
        const u=x-(y-128)*.74;
        for(let k=0;k<24;k++)if(u+k>=0&&u+k<199){
          const q=shade(u+k,y,dark?'#ffb04c':'#fffacf',.12+sin((k+1)*PI/25)*.13);
          D(u+k,y,q);
        }
      }
    }
    G(170,127,91,103,'#ffbe68',.53);
    for(let j=0;j<83;j++){
      const y=129+pick(213),x=150+r()*55-(y-128)*.74;
      D(x,y,shade(x,y,ivory,r()*.54));
    }
    for(let i=0;i<12;i++){
      const x=pick(194),y=199+pick(140);
      petal(x,y,2,shade(x,y,'#df6929',.63),shade(x,y,ivory,.54));
    }
  }
  if(scene==='children'){
    // The lower train follows the same elevated ride as the distant
    // switchbacks. A lagoon and tree-covered islets fill the bend.
    const lagoon=c('#92d9df','#354b79'),fern=c('#50bfb1','#325881');
    const pink=c('#d96593','#903369'),steel=c('#856daa','#37265c');
    const leaves=dark?['#342d67','#434786','#5b74aa','#53afaf']:['#4898ac','#62b7be','#86d7bd','#dbf2b1'];
    fill(117,423,(x,y)=>M(lagoon,fern,.19*(1+cos(.033*y-.052*x))));
    for(let i=0;i<480;i++){
      const x=pick(200),y=131+pick(266);
      grain(x,y,1+pick(3+(y-130)*.052),i%3?ivory:steel,.18);
    }
    for(const [x,y,w,h] of [[84,131,177,15],[185,185,48,18],[-4,219,67,22],[196,276,75,30],[12,341,92,35],[175,404,110,37]]){
      E(x,y+4,w,h,M(steel,fern,.45));E(x,y+1,w,h,ivory);
      E(x,y,w,h,M(fern,ivory,.37));
      for(let i=0;i<17;i++){
        const a=r()*PI,u=x+cos(a)*w*.93,v=y+sin(a)*h*.84;
        if(y===131&&abs(u-86)<30)continue;
        canopy(u,v-6,6+pick(7),7+pick(8),leaves);
      }
    }
    // A broad rotating carousel, with a striped canopy and poles.
    for(const [x,y,w] of [[173,178,19],[15,215,29],[186,276,32],[19,340,43]]){
      const h=w*.72;
      E(x,y+2,w,4,steel);E(x,y,w,3,pink);
      R(x-2,y-2*h,4,h*2,steel);
      for(let i=-3;i<=3;i++){
        const u=x+w*i*.28;
        L(u,y-h,u,y,shade(u,y,amber,.8));
        R(u-2,y-h*.4+sin(i)*2,6,3,i%2?ivory:pink);
      }
      for(let i=0;i<8;i++){
        const u=x-w+i*w/4,v=y-h;
        P([[x,y-h-w*.54],[u,v],[u+w*.25,v]],i%2?M(pink,ivory,.21):M(ivory,pink,.2));
        E(u+w*.12,v,w*.125,2,i%2?pink:ivory);
      }
    }
    const track=(a,b,u,v,h,depth)=>{
      for(let x=a;x<=b;x++){
        const t=(x-a)/(b-a),y=u+(v-u)*t+h*sin(PI*t);
        const tone=shade(x,y,steel,.45);
        if((x-a)%depth===0){
          const brace=t+(depth/(b-a));
          const target=u+(v-u)*brace+h*sin(PI*brace);
          R(x,y,2,26+depth,tone);
          if(brace<=1)L(x,y+6,x+depth,target+18,tone);
          R(x-2,y+24+depth,6,2,tone);grain(x-5,y+27+depth,12,ivory,.53);
        }
        if(x%3===0)R(x,y,1,4,tone);
        D(x,y-1,shade(x,y,pink,.79));D(x,y,shade(x,y,ivory,.72));D(x,y+4,tone);
      }
    };
    track(55,203,136,185,14,13);
    track(-4,202,195,186,29,19);
    track(-4,203,194,282,56,23);
    track(-5,203,328,281,-13,26);
    track(-5,37,328,368,11,13);
    for(let j=0;j<120;j++){
      const x=pick(200),y=133+pick(229),col=[ivory,pink,'#2e91b4','#f6a82f'][j%4];
      L(x,y,x+pick(4)-1,y+pick(3),shade(x,y,col,.23+.52*margin(x)));
    }
    for(const [x,y,w] of [[19,151,4],[43,178,6],[187,182,6],[10,252,9],[188,293,10]]){
      const tone=shade(x,y,'#725687',.69);
      L(x,y+w,x+6,y+w*4,tone);E(x,y,w,w*1.24,tone);
      E(x,y-1,w-1,w*1.2-1,shade(x,y,x%2?amber:'#ff6a88',.71));L(x-2,y-3,x-2,y-1,ivory);
    }
    for(let i=0;i<45;i++){
      const x=pick(200),y=139+pick(212);
      if(abs(x-100)>40)spark(x,y,shade(x,y,ivory,.44));
    }
    for(const [x,y,w] of [[102,237,6],[97,329,9],[69,179,6],[110,195,5]]){
      const corners=Array.from({length:10},(_,k)=>{
        const a=k*.2*PI-PI/2,r=k%2?w*.47:w;
        return [x+cos(a)*r,y+sin(a)*r];
      });
      P(corners,shade(x,y,ivory,.23));L(x,y-w*.64,x,y,shade(x,y,ivory,.18));
    }
    G(102,131,92,109,'#ffc578',.36);
  }

  if(scene==='youth'||scene==='arbor'){
    // Footpaths share a vanishing plane but the narrower garden path
    // winds through broad leaves while the campus follows the old steps.
    const garden=scene==='arbor',path=c(garden?'#ecd094':'#edd599',garden?'#38483d':'#41414c');
    const grass=c(garden?'#afd677':'#abc990',garden?'#245443':'#30514d');
    const shadeGreen=c('#40885f','#132e36'),sky=c('#ddffae','#82c27a');
    const bend=t=>garden?100+34*sin((t+10)*.035):95+10*sin(t*.022);
    const radius=t=>garden?21+.22*t+sin(.07*t)*8:32+.36*t;
    fill(124,423,(x,y)=>{
      const v=y-127,w=abs(x-bend(v)),d=radius(v);
      let a=w<d?path:grass;
      if(!garden&&w<d){
        if(abs(w-d*.89)<1)a=M(a,shadeGreen,.27);
        if(w>d-2)a=M(a,ivory,.22);
        if(floor(Math.sqrt(v+9)*.94)!==floor(Math.sqrt(v+8)*.94))a=M(a,shadeGreen,.19);
      }
      if(garden){
        const e=d+sin(y*.66)*4+sin(y*.17+x*.13)*6;
        const mound=abs(x-111)<Math.max(0,56-(v-7)*.99+sin(y*.46)*4+cos(y*.82)*4);
        if(w<=e||mound){
          const earth=c('#974f31','#653835');
          const wet=.19+.25*Math.max(0,1-v/43)+.31*abs(v/300)**2;
          a=M(path,earth,wet+.14*sin(x*.13-y*.23)**2);
          if(e-w<3&&!mound)a=M(a,shadeGreen,.28);
        }else a=grass;
      }else if(w<d){
        const course=floor(Math.sqrt(v+9)*.94),paver=((x-bend(v))/d+1)*3+course*.5;
        if(paver-floor(paver)<2/d)a=M(a,shadeGreen,.17);
      }
      return M(a,shadeGreen,.18*margin(x)+.13*(.5+.5*sin(y*.163+x*.068+cos(x*.14))));
    });
    for(let j=0;j<615;j++){
      const y=132+pick(291),x=pick(200),v=y-127,w=abs(x-bend(v)),d=radius(v);
      if(w<d){
        grain(x,y,1+pick(6),j%3?ivory:shadeGreen,.10+r()*.09);
        continue;
      }
      L(x,y,x+pick(5)-2,y-1-pick(4),shade(x,y,j%2?sky:shadeGreen,.28));
      if(!pick(8))E(x+1,y-4,1,1,shade(x,y,ivory,.71));
    }
    for(let i=0;i<125;i++){
      const x=pick(200),y=130+pick(246);
      if(!garden&&abs(x-bend(y-127))<radius(y-127)*r())continue;
      E(x,y,1+pick(9),1+pick(4),shade(x,y,r()<.75?sky:shadeGreen,.08+r()*.13));
    }
    if(!garden){
      // Spreading shadows run across the paving from the plane trees.
      for(const [u,v,w] of [[4,137,72],[183,137,82],[196,221,119],[2,259,136],[185,315,150]]){
        const dir=u>100?-1:1;
        const x=u+dir*w;
        P([[u,v],[u+dir*11,v],[x,v+w*.26],[x+4,v+w*.32]],shade(x,v,shadeGreen,.26));
        for(let i=0;i<65;i++){
          const b=r(),xx=u+dir*w*(.22+b),yy=v+w*(.27*b+r()*.23);
          E(xx,yy,3+pick(11),1+pick(4),shade(xx,yy,shadeGreen,.1));
        }
      }
      for(const side of [-1,1]){
        for(const [v,h] of [[16,13],[35,18],[60,25],[99,42]]){
          const y=126+v,x=bend(v)+side*(radius(v)+9+v*.1),w=1+v*.02;
          R(x,y-h,w,h,shade(x,y,shadeGreen,.55));
          E(x,y,w*2,1,shade(x,y,shadeGreen,.48));
          E(x,y-h,w*1.5,w*1.8,shade(x,y,ivory,.9));G(x,y-h,w*5,w*5,amber,.54);
          L(x-w,y-h+w,x+w,y-h+w,shade(x,y,shadeGreen,.4));
        }
      }
      for(let j=0;j<53;j++){
        const y=173+pick(165),x=pick(200);
        petal(x,y,1+pick(3),shade(x,y,j%2?amber:shadeGreen,.37),shade(x,y,sky,.41));
      }
      for(let i=0;i<163;i++){
        const x=i+13,y=303+19*sin(i*.073)+.17*i;
        if(i%7<4)D(x,y,shade(x,y,ivory,.54));
      }
    }
    for(const side of [-1,1]){
      for(let i=0;i<7;i++){
        const x=side<0?pick(12):189+pick(12),y=145+i*35+pick(20);
        const w=garden?10+pick(16):8+pick(9);
        const colors=[shadeGreen,grass,sky,ivory].map(col=>shade(x,y,col,.64));
        canopy(x,y,w,10+pick(19),colors);
      }
    }
    if(garden){
      // Stones, wet soil and the last pools left after watering. These
      // follow the undulating edge of the bed down to the boot prints.
      for(let i=0;i<690;i++){
        const y=127+pick(297),v=y-127,x=pick(200);
        if(abs(x-bend(v))>radius(v)-4&&!(v<25&&abs(x-113)<37))continue;
        const w=1+pick(2+v*.023);
        grain(x,y,w,i%3?'#562932':ivory,.12+r()*.28);
        if(i%7===0)grain(x,y-1,w*.71,ivory,.35);
      }
      for(const [x,y,w,h] of [[159,192,19,4],[49,227,28,6],[91,275,25,7],[160,338,31,10],[95,396,47,15]]){
        E(x,y+2,w,h,shade(x,y,ivory,.44));E(x,y,w,h,shade(x,y,'#4a332b',.55));
        E(x,y+1,w-1,h-1,shade(x,y,c('#8bd9e2','#296976'),.83));
        for(let i=0;i<14;i++)grain(x-w*.66+r()*w,y+1+h*(r()-.5),1+pick(w*.45),ivory,.32);
        arc(x,y,9,2,shade(x,y,ivory,.6));
      }
      for(const [y,rx,ry,dir] of [[148,6,3,-1],[161,9,4,1],[176,9,5,-1],[195,12,6,1],[217,14,7,-1],[241,15,7,1],[271,20,10,-1],[305,23,11,1],[343,27,13,-1],[374,31,14,1]]){
        const x=bend(y-127)+dir*(y-100)*.066;
        const under=shade(x,y,shadeGreen,.36),stone=shade(x,y,ivory,.16);
        const contour=[[1,0],[.61,.79],[-.2,1],[-.89,.44],[-1,-.32],[-.64,-.83],[.17,-1],[.87,-.61]];
        const slab=contour.map(([u,v])=>[x+rx*u*dir,y+ry*v]);
        P(slab.map(([x,y])=>[x,y+3]),under);P(slab,M(stone,c('#b9b09d','#365059'),.54));
        L(...slab[5],...slab[6],shade(x,y,ivory,.45));
        grain(x-rx*.52,y-ry*.63,rx,ivory,.29);grain(x+rx*.12,y+ry*.55,rx*.5,shadeGreen,.14);
        const chip=shade(x,y,shadeGreen,.27);
        R(x-rx*.59,y+ry*.16,2,1,chip);D(x-rx*.59+2,y+ry*.16+1,chip);
      }
      for(let j=0;j<9;j++){
        const x=pick(200),y=187+pick(148);
        if(abs(x-100)<58)continue;
        arc(x,y,9,2,shade(x,y,ivory,.42));
        arc(x+1,y,12,3,shade(x,y,ivory,.22));
      }
      for(let j=0;j<41;j++){
        const x=pick(200),y=135+pick(224);
        if(abs(x-bend(y-127))<radius(y-127))continue;
        const h=1+(y-127)/150;
        L(x,y,x+1,y-4*h,shade(x,y,shadeGreen,.55));
        for(let k=0;k<5;k++){
          const a=2*PI*k/5;
          E(x+cos(a)*h*1.6,y-4*h+sin(a)*h*1.6,h,h,shade(x,y,ivory,.55));
        }
        D(x,y-4*h,amber);
      }
    }
    G(115,137,94,146,'#fff5ab',.23);
  }
}
module.exports=ground;
