'use strict';

// A lane leading to the drum tower. One tile on this grid is a single
// painted pixel. The roofs and the reflections share a vanishing point.
module.exports=function spring(p,dark){
  const pick=(day,night)=>dark?night:day;
  const cream='#fff6c5',gold='#ffc55b', ember='#ff6a36';
  const deep=pick('#51324a','#211e3c');
  const arc=(x,y,points,c)=>{
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1], [u,v]=points[i];
      p.line(x+a,y+b,x+u,y+v,c);
    }
  };
  const glint=(x,y,r,c)=>{
    p.line(x-r,y,x+r,y,c);
    p.line(x,y-r,x,y+r,c);
    p.dot(x,y,cream);
  };

  p.sky(dark?[[0,'#35243b'],[38,'#4b315a'],[64,'#803f65'],[95,'#fa8253'],[151,'#462337']]:
    [[0,'#ffecd6'],[38,'#ffb6a0'],[66,'#ff927c'],[97,'#ffdb94'],[151,'#ffb98d']]);
  p.glow(96,90,87,49,pick('#fffbbd','#ffac5a'),.64);
  // Broken bands of sunset between the roofs and the fireworks.
  const cloud=pick('#ffdfae','#c76568');
  for(const [x,y,w] of [[101,77,26],[112,74,12],[37,69,16],[24,71,33],[128,81,42],[0,66,14],[83,80,13],[167,56,37]]){
    p.rect(x,y,w,1,cloud);
    p.rect(x+Math.floor(w*.4),y-1,Math.floor(w*.51),1,cloud);
  }
  function burst(x,y,r,tint,turn){
    p.glow(x,y,r*1.5,r*1.5,tint,.22);
    const count=r>10?16:10;
    for(let i=0;i<count;i++){
      const a=turn+i*Math.PI*2/count;
      const k=.78+.22*p.rand(), u=Math.cos(a)*r*k, v=Math.sin(a)*r*k;
      for(const t of [.33,.44,.68,.76,1]){
        const X=x+Math.round(t*u);
        const Y=y+Math.round(t*v+3*t*t);
        p.dot(X,Y,t===1||i%3===0?cream:tint);
      }
    }
    glint(x,y,1,cream);
  }
  burst(91,53,15,pick('#ffe080','#ffb166'),.09);
  burst(62,68,8,pick('#fff2c7','#ff8963'),.4);
  burst(114,65,6,'#ffca83',.2);
  for(const [x,y] of [[80,62],[86,66],[75,58],[104,63],[71,74],[116,72]]){
    p.rect(x,y,1,2,'#ffc271');
    p.dot(x,y+3,'#ffaf6b');
  }
  for(const [x,y] of [[9,22],[66,24],[58,36],[80,38],[84,27],[98,31],[107,47],[126,32],[147,26],[185,41]]){
    p.dot(x,y,pick('#ffedca','#b67887'));
  }
  for(const [x,y] of [[51,57],[70,49],[81,71],[113,44],[121,57],[103,61],[42,67],[192,48]])glint(x,y,1,cream);

  const haze=pick('#cf7776','#904264');
  p.poly([[0,74],[19,72],[31,76],[46,79],[54,78],[64,82],[89,88],[104,88],[138,76],[153,78],[172,73],[199,69],[199,104],[0,104]],haze);
  for(let x=32;x<170;x+=8){
    const y=82+Math.round(6*p.rand());
    p.rect(x,y,8,16,pick('#b7656c','#733657'));
    p.rect(x-1,y-1,10,1,pick('#aa5a67','#6b3454'));
    p.rect(x+3,y-3,6,2,pick('#bf6d72','#733657'));
  }

  function tower(x){
    const ink=pick('#754056','#402344'), tiles=pick('#985568','#633058');
    p.rect(x-11,92,23,13,ink);
    p.rect(x-9,94,19,11,pick('#c5715e','#a04044'));
    p.ellipse(x,100,4,4,'#ffb053');
    p.rect(x-4,100,9,6,'#ffb053');
    p.glow(x,101,12,10,cream,.78);
    p.line(x,72,x,77,ink);
    for(const [y,w] of [[82,10],[91,13]]){
      p.rect(x-w+3,y,w*2-5,6,ink);
      for(let i=-w+4;i<=w-4;i+=3){
        p.rect(x+i,y+1,2,3,'#f9743f');
        p.rect(x+i,y+2,2,2,gold);
      }
      p.poly([[x-w,y],[x-w-2,y-3],[x-w+1,y-2],[x-4,y-5],[x-4,y-6],
        [x+4,y-6],[x+4,y-5],[x+w-1,y-2],[x+w+2,y-3],[x+w,y]],ink);
      p.rect(x-w+2,y-2,2*w-3,2,tiles);
      p.rect(x-6,y-7,13,1,ink);
      p.rect(x-4,y-7,7,1,'#ffca6f');
      for(const d of [-1,1]){
        p.dot(x+(w+2)*d,y-4,ink);
        p.line(x+4*d,y-5,x+(w-1)*d,y-2,'#ff9355');
        p.rect(x+(w-1)*d,y+1,1,2,gold);
      }
    }
  }
  tower(99);
  // Warm light catches wet paving and the seams of flagstones.
  const paving=pick('#f59676','#713351'),trail=pick('#ffe796','#ffb55f');
  p.rect(0,104,200,48,paving);
  p.poly([[94,104],[104,104],[144,151],[36,151]],pick('#ffc180','#b24a52'));
  for(let i=0;i<147;i++){
    const y=Math.floor(46*p.rand())+104;
    const f=y-96;
    const x=Math.floor(99+(p.rand()-.5)*3.7*f);
    p.rect(x,y,1+Math.floor(p.rand()*f*.22),1,Math.abs(x-99)<f*.46?trail:pick('#ee745e','#df6348'));
  }
  for(const y of [108,113,121,132,147])p.line(0,y,199,y,pick('#da6c62','#733553'));
  for(const d of [-1,1]){
    for(const distance of [20,44,68,88]){
      const x=99+d*distance, y=100+distance*.36;
      p.glow(x,y,8,22,'#ffb33d',.63);
      for(let i=0;i<5;i++){
        p.rect(x-3+(i*3)%5,y+i*2,2+((i+1)%3),1,i<2?gold:pick('#ffc778','#f6904b'));
      }
    }
  }

  // Draw individual sloped blocks. The nearest courtyards have lattice
  // windows, illuminated thresholds and a row of charcoal barrel tiles.
  function house(side,a,b,it){
    const X=x=>99+side*x;
    const roof=x=>Math.round(96-x*.265)-it;
    const eave=x=>Math.round(97-x*.10);
    const foot=x=>Math.round(99+x*.36);
    const wall=pick('#ac4e48','#6a2539'), brick=pick('#874147','#45213b');
    const tile=pick('#65405b','#322341'),ridge=pick('#a45963','#784063');
    const W=b-a;
    const column=Math.max(3,Math.round(W/3));
    for(let x=a;x<=b;x++){
      const xx=X(x),r=roof(x),e=eave(x),f=foot(x);
      p.rect(xx,r,1,f-r+1,wall);
      p.rect(xx,r+1,1,e-r-1,tile);
      p.dot(xx,r,ridge);
      p.rect(xx,e,1,2,deep);
      p.dot(xx,e+2,brick);
      if((x-a)%4===1)p.dot(xx,e+2,gold);
      p.rect(xx,f-3,1,4,brick);
      p.dot(xx,f,deep);
      const span=f-e-4;
      const top=e+Math.round(span*.18), bottom=top+Math.round(span*.44);
      const j=(x-a)%column;
      if(j<2 || x===b){
        p.rect(xx,e+3,1,f-e-4,j===1?'#ed5533':brick);
      }else if(x<a+column&&W>19){
        p.rect(xx,top,1,f-top-1,j===2?'#ffad54':deep);
        if(j>4&&j<column-2)p.rect(xx,top+2,1,f-top-4,pick('#d54337','#a12b30'));
        if(j===3&&W>30){
          p.rect(xx,top+3,1,f-top-8,'#e82b2c');
          for(let k=0;k<4;k++)p.rect(xx,top+4+k*5,1,2,gold);
        }
        p.dot(xx,f-2,gold);
      }else{
        p.rect(xx,top-1,1,bottom-top+3,brick);
        if(j%4!==0){
          p.rect(xx,top,1,bottom-top,ember);
          p.rect(xx,top+1,1,Math.max(1,bottom-top-2),gold);
          if(W>20){
            p.rect(xx,bottom-5,1,3,cream);
            p.dot(xx,top+3,brick);
            p.dot(xx,bottom-3,brick);
          }
        }
        if(W>20)p.rect(xx,bottom+4,1,Math.max(1,f-bottom-9),brick);
      }
    }
    for(let x=a+1;x<b;x+=4){
      const y=roof(x)+1;
      p.line(X(x),y,X(x+2),eave(x)-1,ridge);
      p.line(X(x),y,X(x+1),y+2,pick('#c26967','#a14e5d'));
      p.dot(X(x+2),eave(x),ridge);
    }
    if(W>30){
      const x=X(a+Math.floor(column*.61)),y=eave(a)+21;
      p.poly([[x,y-3],[x+2,y],[x,y+3],[x-2,y]],'#ff6635');
      p.rect(x-1,y,3,1,gold);
      p.rect(x,y-2,1,5,gold);
      p.dot(x,y+5,gold);
    }
    p.line(X(a),roof(a)-1,X(b),roof(b)-1,deep);
    p.line(X(a),roof(a)-2,X(b),roof(b)-2,pick('#fa9b68','#ef7646'));
    p.line(X(a),foot(a)+1,X(b),foot(b)+1,pick('#fe9668','#b74c44'));
    p.line(X(a),foot(a)+2,X(b),foot(b)+2,deep);
    p.line(X(a),eave(a),X(a)-side*5,eave(a)-3,deep);
    p.line(X(a),roof(a)-1,X(a)-side*2,roof(a)-3,deep);
    p.glow(X(b-6),Math.round((eave(b)+foot(b))/2),W*.45,W*.45,'#ffac51',.31);
  }
  for(const [x,y,w] of [[3,61,16],[22,70,23],[37,74,13],[178,66,19]]){
    const roof=pick('#9b555e','#492542');
    p.rect(x,y,w,9,roof);
    p.line(x-2,y-2,x+w+1,y+2,roof);
    p.line(x-2,y-3,x+w+1,y+1,pick('#e57b63','#a84256'));
    p.rect(x+4,y-7,3,6,roof);
    p.rect(x+3,y-8,5,1,roof);
  }
  for(const d of [-1,1]){
    house(d,10,18,2);
    house(d,18,d===1?38:33,3);
    house(d,d===1?39:34,d===1?65:57,1);
    house(d,d===1?66:58,101,3);
  }

  function smallLamp(x,y,r){
    p.line(x,y,x,y+r*2+2,'#cc3432');
    p.rect(x-r+1,y+1,r*2-1,1,gold);
    p.ellipse(x,y+r,r,r,'#e92428');
    p.rect(x-r+1,y+r,r*2-1,1,'#ff8131');
    p.dot(x,y+r,cream);
    if(r>2)p.rect(x-1,y+r*2,3,1,gold);
    p.glow(x,y+r,r*3,r*3,ember,.44);
  }
  for(const d of [-1,1]){
    for(const [u,y,r] of [[15,97,1],[25,96,2],[43,94,2],[59,91,3],[88,88,4]])smallLamp(99+u*d,y,r);
  }
  // A single string across the lane, with the tower visible behind it.
  for(let i=0;i<=120;i++){
    const x=37+i, y=Math.round(78+14*Math.sin(Math.PI*i/120));
    p.dot(x,y,deep);
    if(i%12===2)smallLamp(x,y,2);
  }

  // Two neighbours on their way home.
  p.rect(93,121,12,1,pick('#b9605b','#89334a'));
  p.rect(97,122,5,1,pick('#be6655','#87314a'));
  p.sprite(94,106,[
    '..hhh..','.hhhh..','.hhhh..','..kh...','.rrrk..','kcccch.','hcccrk.','hcccck.',
    'hcccckh','.cccck.','.kkkkk.','..hhh..','..h.k..','..k.k..','..k.kh.','.hh....',
  ],{h:deep,k:pick('#54283e','#241d37'),c:pick('#855265','#4d3554'),r:'#df4442'});
  p.sprite(101,111,[
    '..r..','.rrr.','grrrr','.hhh.','.rrr.','hrrrh','hrrrh','.rrr.','.h.h.','.h.h.',
  ],{h:deep,r:'#de2f2e',g:gold});
  const lightSwing=p.cue==='stroll'?Math.round(1.5*Math.sin(2*Math.PI*p.time)):0;
  smallLamp(107+lightSwing,116,1);
  p.glow(107+lightSwing,117,6,6,gold,.57);

  // Plum bough, buds and four-pixel clusters of backlit petals.
  const bark=pick('#763240','#361e38');
  const branch=[[0,40],[11,42],[22,49],[33,50],[43,55],[54,54],[63,48],[76,47]];
  for(let offset=0;offset<5;offset++)arc(0,offset,branch.slice(0,8-offset),bark);
  arc(0,0,branch,pick('#af3f43','#90404f'));
  const forks=[
    [[8,44],[14,54],[18,62],[32,66],[39,65]],[[17,61],[11,68],[5,69]],
    [[28,53],[38,44],[43,44],[47,40]],[[34,53],[42,62],[51,65]],
    [[53,55],[64,54],[69,58]],[[56,53],[60,43],[63,41]],
  ];
  for(const fork of forks)arc(0,0,fork,bark);
  const petal=pick('#d82840','#f24856'),bud=pick('#a61836','#a22444');
  for(const [x,y,r] of [[5,44,4],[14,53,2],[19,46,3],[33,50,2],[44,54,3],[63,47,2],[72,46,1],[43,44,1],[25,64,3],[10,68,2],[44,63,2],[60,42,1],[64,55,1]]){
    for(let i=0;i<5;i++){
      const angle=i*2*Math.PI/5-.9;
      const a=x+Math.round(Math.cos(angle)*r), b=y+Math.round(Math.sin(angle)*r);
      p.ellipse(a,b,r-1,r-1,i%2?bud:petal);
      p.dot(a,b-r+1,'#ff8881');
    }
    p.dot(x,y,cream);
    if(r>=3){p.dot(x+2,y,gold);p.dot(x-1,y+1,gold);p.dot(x,y-2,gold);}
  }

  function lantern(x,y,r,h){
    const cord=pick('#982831','#702037'),cap=pick('#742338','#591f34');
    const fixed=x;
    const phase=2*Math.PI*p.time+(r>15?0:1.2);
    const sway=p.cue==='silk'?Math.sin(phase)+.26*Math.sin(phase*2):0;
    x+=Math.round(sway*(r>15?2:3));
    p.glow(x,y,r*1.8,h*2,'#ff9c3c',.54+sway*.1);
    p.line(fixed,0,x,y-h,cord);
    if(r>15)p.line(fixed+1,0,x+1,y-h,'#ec7441');
    const w=Math.round(r*.38);
    p.rect(x-w,y-h-2,2*w+1,2*h+6,cap);
    p.rect(x-w,y-h,2*w+1,1,gold);
    p.rect(x-w,y+h+1,2*w+1,1,gold);
    p.rect(x-w+2,y-h-3,2*w-3,1,cord);
    p.rect(x-2,y-h-5,5,3,cap);
    p.rect(x-1,y-h-6,3,2,gold);
    p.line(x,y+h+3,x,y+h+8,cord);
    p.ellipse(x,y+h+7,2,2,'#ee3a24');
    p.dot(x,y+h+6,cream);
    const tail=r>15?4:2;
    const fringe=p.cue==='silk'?Math.round(3*Math.sin(phase-.8)+Math.sin(3*phase)):0;
    for(let i=-tail+1;i<tail;i++)p.line(x+i,y+h+10,x+i+fringe,y+h+11+tail*3-Math.abs(i),i%2?'#f23c21':cord);
    p.rect(x-tail+1,y+h+10,tail*2-1,2,gold);
    for(let j=-h+1;j<h;j++){
      const k=Math.sqrt(1-Math.pow(j/h,2));
      const span=Math.round((.28+.72*k)*r);
      for(let i=-span;i<=span;i++){
        const dist=Math.sqrt(Math.pow(i/r,2)+Math.pow((j-2)/h,2));
        const t=Math.min(1,Math.floor(dist*12)/12);
        const silk=t<.62?p.mix('#ffe071','#ff3815',t/.62):
          p.mix('#ff3815',pick('#a30c2b','#a20d33'),(t-.62)/.38);
        p.dot(x+i,y+j,silk);
      }
      for(const d of [-1,1])for(const frac of [0,.42,.77,.93]){
        const u=x+Math.round(d*frac*span);
        p.dot(u,y+j,frac===0||frac===.42?'#ff9e3d':'#ff5f29');
      }
    }
    p.rect(x-w,y-h,2*w+1,1,gold);
    if(r>15){
      p.poly([[x,y-12],[x+12,y],[x,y+12],[x-12,y]],gold);
      p.poly([[x,y-10],[x+10,y],[x,y+10],[x-10,y]],'#db2718');
      p.sprite(x-5,y-5,[
        '.a...aaaaaa','..a........','.....aaaaaa','aaaa.a....a','...a.aaaaaa','..a........',
        '.aa..aaaaaa','a.aa.a.a..a','..a..aaaaaa','..a..a.a..a','..a..aaaaaa',
      ],{a:'#ffec90'});
    }else{
      arc(x,y,[[0,-4],[4,0],[0,4],[-4,0],[0,-4]],cream);
    }
    p.glow(x,y+1,r*1.3,h*1.4,'#ffb32c',.16);
  }
  lantern(133,49,11,9);
  lantern(169,68,22,18);
  if(p.pixels.length<=152)return;

  // Continue the same paving from the lamp-lit street all the way to the
  // viewer. Seams get wider and farther apart as they pass underfoot.
  const stone=pick('#f1b49a','#4c2b48'),ink=pick('#936376','#271e3b');
  const light=pick('#ffe1a4','#fc9256'),glaze=pick('#be8090','#713550');
  const steps=[147,166,191,225,271,334,419,533];
  const roll=n=>Math.floor(p.rand()*n);
  for(let y=152;y<424;y++){
    const row=steps.findIndex(v=>v>y)-1;
    const depth=(y-100)/52;
    const a=(y-151)/272;
    const fade=Math.min(1,(y-151)/55);
    const edgeL=36-(y-151)*1.22,edgeR=144+(y-151)*.85;
    const side=p.mix(paving,glaze,fade);
    const warm=p.mix(pick('#ffc180','#b24a52'),stone,fade);
    const base=p.mix(warm,pick('#efb492','#302543'),a);
    const cut=steps[row],sz=1+Math.floor(depth/3);
    for(let x=0;x<200;x++){
      const v=(x-99)/(37*depth)+(row%2?.49:.03);
      const join=Math.abs(v-Math.round(v))*37*depth;
      const near=Math.min(y-cut,join);
      const f=x<edgeL||x>edgeR?side:base;
      const shade=(((Math.floor(v)+row*11+15)*7)%5)/5;
      let tile=p.mix(f,ink,fade*shade*.16);
      if(near<sz)tile=p.mix(tile,ink,fade*.68);
      else if(y===cut+sz)tile=p.mix(tile,light,.27*fade);
      else if(near<sz+1)tile=p.mix(tile,glaze,.31*fade);
      p.dot(x,y,tile);
    }
  }
  // Gold and vermilion break into smaller glints on the damp stone.
  for(const [x,y,w,h,power] of [[86,175,58,23,.4],[9,207,46,38,.37],
    [186,224,62,50,.42],[53,294,66,50,.49],[161,366,80,60,.5],[135,415,54,47,.58]]){
    p.glow(x,y,w,h,light,power);
    for(let i=0;i<42;i++){
      const dy=roll(h)-roll(h),j=y+dy;
      if(j<152||j>423)continue;
      const u=x+roll(w)-roll(w)-7;
      const k=Math.max(1,Math.round((j-110)/42));
      const sun=p.mix(light,cream,p.rand()*.57);
      const c=p.mix(stone,i%4?sun:ember,(1-Math.abs(dy)/h)*(.26+.59*p.rand()));
      p.rect(u,j,1+roll(k*3),1,c);
      if(i%7===2)p.rect(u+4,j+1,1+roll(k),1,c);
    }
  }
  // Shadows of the courtyard lattice and an overhanging plum tree.
  function shade(x,y,w,c=ink,t=.35){
    if(y<152||y>423)return;
    for(let u=Math.max(0,x);u<Math.min(200,x+w);u++)
      p.dot(u,y,p.mix(p.pixels[y][u],c,t));
  }
  for(let y=218;y<368;y++){
    const x=Math.round(198-(y-218)*.52);
    const slat=(y-218)%42;
    if(slat<4)shade(x,y,92,ink,.28);
    else for(let i=0;i<5;i++)shade(x+i*19,y,i?3:6,ink,.21);
  }
  function limb(xs,r){
    for(let i=1;i<xs.length;i++){
      const [ax,ay]=xs[i-1],[bx,by]=xs[i];
      for(let y=ay;y<by;y++){
        const u=(y-ay)/(by-ay);
        const k=Math.max(1,Math.round(r*(i-1+u)/xs.length));
        shade(Math.round(ax+(bx-ax)*u)-k,y,k*2,ink,.46);
      }
    }
  }
  limb([[36,246],[29,272],[46,290],[44,321],[61,348],[53,371],[26,403],[-16,422]],13);
  limb([[4,264],[12,289],[31,308],[45,319]],7);
  limb([[120,316],[94,343],[68,348],[55,356]],7);
  limb([[6,365],[33,383],[32,395]],5);
  limb([[84,302],[85,321],[94,343]],4);
  // Scattered plum flowers and scraps of firecracker paper. The petals
  // cast warm one-pixel shadows instead of floating above the paving.
  for(let i=0;i<67;i++){
    const y=154+roll(263),x=roll(199);
    const k=Math.max(1,Math.floor((y-94)/83));
    const dx=roll(k*2+1)-k;
    p.line(x+1,y+1,x+1+dx,y+k+1,ink);
    p.line(x,y,x+dx,y+k,'#d83637');
    p.line(x-1,y,x+dx-1,y+k,'#ff7651');
    p.dot(x,y,gold);
  }
  for(const [x,y,r] of [[18,178,2],[182,191,2],[164,242,2],[16,277,3],
    [180,309,3],[42,329,3],[154,370,4],[136,376,2],[49,411,4]]){
    p.ellipse(x+2,y+r+1,r*2,r,ink);
    for(let j=0;j<5;j++){
      const a=1.257*j+.28*y,u=Math.round(x+Math.cos(a)*r*1.25),v=Math.round(y+Math.sin(a)*r);
      p.ellipse(u,v,r,r-1,j%2?'#dc354d':'#b42041');
      p.ellipse(u,v-1,r-1,r-2,'#fb6b76');
      p.dot(u,v-r+1,'#ffb199');
    }
    p.ellipse(x,y,r-1,1,'#ffbe4c');p.dot(x,y-1,cream);
  }
};
