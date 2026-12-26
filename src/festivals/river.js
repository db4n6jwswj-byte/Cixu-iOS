'use strict';

// 端午 · 竞渡青江. The boat sits on a separate band of water so the moving
// spray and the static oar blades meet at the same pixels at either scale.
module.exports=function river(p,dark,live=false) {
  const tone=(day,night)=>dark?night:day;
  const roll=n=>Math.floor(p.rand()*n);
  const glint=tone('#fffce3','#fce8a3'), sun=tone('#fffbd2','#ffeaa2');
  const water=tone('#43b1ab','#136266'),shallows=tone('#a7e3ca','#3a9290');
  p.sky([[0,tone('#c5ece9','#153344')],[36,tone('#9bdadf','#235169')],
    [61,tone('#ffdfac','#497e8c')],[84,tone('#fff2c7','#afafa1')],
    [87,shallows],[107,water],[139,tone('#18838b','#164555')],[151,tone('#239497','#164c56')]]);

  // Bands of late light. A few crests extend past the disc in the haze.
  const haze=tone('#ffd788','#ffc37c');
  p.glow(78,60,64,40,haze,dark?.52:.94);
  p.glow(78,60,25,24,sun,.68);
  p.ellipse(78,60,14,14,sun);
  if(dark){
    for(let i=0;i<40;i++)p.dot(roll(200),16+roll(35),p.mix('#2a5265',glint,p.rand()*.76));
    for(const [x,y] of [[46,40],[132,32],[154,48]]){
      p.glow(x,y,6,6,glint,.35);
      p.rect(x-1,y,3,1,glint);p.rect(x,y-1,1,3,glint);
    }
  }
  const cloud=tone('#fff2cb','#9eb6b3'),tint=tone('#ffce97','#72989e');
  for(const [x,y,n] of [[-4,42,45],[18,48,48],[36,55,34],[82,62,47],[106,46,29],[136,40,54],[119,53,45]]) {
    p.rect(x,y,n,1,cloud);
    p.rect(x+6,y-1,n-12,1,tint);
    p.rect(x+11,y-2,10,1,cloud);
    p.rect(x-7,y+2,12,1,tint);
    p.rect(x+n+3,y,5,1,cloud);
  }
  const wing=tone('#457674','#203f4c');
  for(const [x,y] of [[108,55],[116,51],[120,58],[55,60]])p.sprite(x,y,['.....aa','aa..a..','..aa...'],{a:wing});

  // Sweeps of folded hills, each with a sunlit shoulder and mist at its foot.
  function ridge(points,top,base,light,rough){
    let lift=0;
    for(let i=0;i<points.length-1;i++){
      const [x0,y0]=points[i], [x1,y1]=points[i+1];
      const lit=x0<78?y1>y0:y1<y0;
      for(let x=x0;x<x1;x++){
        lift=lift*.72+(roll(3)-1)*rough;
        const y=Math.round(y0+(x-x0)/(x1-x0)*(y1-y0)+lift);
        for(let j=y;j<=86;j++){
          const f=Math.floor(Math.max(j-62,0)/4)/6;
          const edge=lit&&j-y<2+Math.floor((x-x0)*.4);
          p.dot(x,j,p.mix(edge?light:top,base,f));
        }
      }
    }
  }
  ridge([[0,48],[24,60],[32,54],[48,68],[59,61],[67,66],[70,65],[81,74],[96,68],[107,70],[115,62],[126,53],[134,56],[141,64],[162,50],[185,61],[200,36]],
    tone('#9fc3bb','#577582'),tone('#fff2c7','#a8b2a3'),tone('#e9dcae','#998f89'),.6);
  ridge([[0,51],[14,57],[24,46],[30,49],[43,65],[51,68],[59,76],[76,79],[91,77],[102,74],[116,65],[127,72],[142,62],[154,64],[169,49],[177,47],[186,53],[200,44]],
    tone('#5ba6a6','#335870'),tone('#c7e2bf','#708f90'),tone('#99c4a1','#597776'),.75);
  ridge([[0,42],[10,56],[16,57],[24,65],[37,72],[49,75],[57,81],[76,85],[92,83],[104,80],[116,77],[127,73],[138,77],[157,69],[168,62],[180,65],[195,49],[200,47]],
    tone('#348b8e','#21465c'),tone('#8fc9b7','#386878'),tone('#71b5a1','#386363'),1);
  const forest=tone('#207475','#123747'),tile=tone('#246470','#163545');
  const wall=tone('#e8e2bd','#52717a'),lamp=tone('#f79651','#ffc562');
  for(let x=0;x<200;x+=2){
    const n=Math.max(0,Math.floor((Math.abs(x-80)-30)/6));
    p.rect(x,86-n-roll(4),2,n+4,forest);
  }
  // A low riverside town and a pagoda. Faces perpendicular to the sun cool
  // from ivory to a desaturated blue after dusk.
  function roof(x,y,w){
    p.rect(x-w,y,2*w+1,1,tile);
    p.rect(x-w-1,y-1,2*w+3,1,forest);
    p.rect(x-w+3,y-2,2*w-5,1,tile);
    p.dot(x-w-2,y-2,tile);p.dot(x+w+2,y-2,tile);
  }
  for(const x of [0,11,21,39,49,62,105,114,124,177,189,199]){
    const y=79+roll(5);
    p.rect(x-4,y,9,86-y,wall);p.rect(x-4,y,3,86-y,forest);
    p.rect(x,y+1,2,2,lamp);p.rect(x+3,y+1,1,2,lamp);roof(x,y,5);
  }
  p.rect(11,64,7,23,wall);
  p.rect(12,60,5,25,tile);
  for(let i=0;i<4;i++){
    const y=64+i*6;
    p.rect(10-i,y,9+2*i,5,tile);
    for(let k=-2-i;k<=2+i;k+=2)p.rect(14+k,y+1,1,3,lamp);
    p.rect(17+i,y,1,5,glint);
    roof(14,y,5+i*2);
  }
  p.rect(14,55,1,6,tile);p.rect(13,58,3,2,tile);p.dot(14,54,glint);
  p.rect(0,86,200,1,forest);
  p.rect(48,86,54,1,shallows);
  for(let i=0;i<155;i++)p.rect(roll(200),87+roll(55),2+roll(12),1,p.mix(water,shallows,p.rand()));
  for(const x of [11,24,29,34,41,105,179,193]){
    for(let i=0;i<5;i++)p.rect(x-roll(5),88+i*2+roll(2),2+roll(6),1,p.mix(water,lamp,p.rand()));
  }
  p.glow(79,89,31,47,haze,.48);
  for(let i=0;i<50;i++){
    const y=87+roll(49),spread=16+Math.floor((y-87)*.6);
    p.rect(77+roll(spread*2)-spread,y,2+roll(10),1,p.mix(glint,haze,p.rand()));
  }
  // The hull reflection breaks into successively shorter streaks.
  for(let i=0;i<47;i++)p.rect(41+roll(110),107+roll(11),5+roll(14),1,p.mix(water,tile,.6));
  const c={
    d:tone('#1c4350','#112b40'),j:tone('#007c79','#098782'),t:tone('#67e5bb','#4fcfaf'),
    k:'#903536',r:'#de4130',s:'#ff7435',o:'#ffaf35',g:'#ffda56',h:'#fff4b4',
    w:'#fffef1',b:'#733639',f:'#ffb36b',a:'#f98b52',
  };
  // Dragon tail. Flame-shaped lobes bend in the direction of travel.
  p.sprite(13,71,[
    '................o..............',
    '................go.............',
    '...............oggo............',
    '......o........oggo............',
    '......go......osggo............',
    '......ggo.....osgo....o........',
    '......oggo....rsgo..oo.........',
    '.......osggo..rso..og..........',
    '.........osgo.rso.ogo..........',
    '..........rsgoosoogro..........',
    '...ooo.....rsgooogrs...........',
    '....gggooo..rsgoogr............',
    '.....osgggos.rrgogr............',
    '.......rosssookrrgro...........',
    '..........kkkrsrjgrro..........',
    '.......ogggogsrrjtggro.........',
    '.....oggrrkkkrrjttgggro........',
    '....orrk...kkkktjjrsoggo.......',
    '..........orrrktjkkrsogggo.....',
    '.........ggorrrjtttjrssogggo...',
    '.......oghorrkkkdjjjrrsssoggggo',
    '......ogo..kkkdkkddjrrrsssooggg',
  ],c);
  p.poly([[28,88],[48,95],[126,96],[151,91],[163,82],[152,101],[141,107],[64,109],[40,105]],c.d);
  p.poly([[31,90],[50,96],[138,96],[160,87],[150,102],[130,106],[62,107],[42,103]],c.k);
  p.poly([[35,93],[49,96],[144,95],[155,91],[146,103],[57,105],[42,101]],c.r);
  for(let x=44;x<147;x+=7)p.sprite(x,99,[
    'g....gg','og..go.','.oggo..','..oo...','..kk...',
  ],c);
  p.line(36,93,60,98,c.g);p.line(59,98,131,98,c.g);p.line(131,98,155,92,c.g);
  p.line(46,103,65,106,c.o);p.line(65,106,140,104,c.o);
  const crew=[
    '.......ddddd..',
    '......dddddjd.',
    '..rrrssrrrooo.',
    'rr....daaafff.',
    '.....jjjafdf..',
    '....jttjjfff..',
    '...ttwhtjja...',
    '..jtwwwhj.....',
    '.djtwttff....f',
    'djjtjtj.fffffa',
    'ddjjjjj..aaabb',
    'ddddddjj......',
    'dddddjjj......',
  ];
  // The blade catches in front of the rower. Draw the power stroke deep
  // in the river, then feather the blade above the water for the return.
  const rowing=p.cue==='race';
  const cycle=2*Math.PI*p.time;
  const lean=rowing?Math.round(2.5*Math.cos(cycle)):0;
  const lift=rowing?Math.max(0,-Math.sin(cycle)):0;
  for(let i=0;i<8;i++){
    const x=37+i*11,y=85-(i===0||i===7?1:0);
    if(rowing)crew.forEach((row,j)=>p.sprite(x+Math.round(lean*(12-j)/12),y+j+Math.round(lift*(12-j)/12),[row],c));
    else p.sprite(x,y,crew,c);
  }
  for(let i=0;i<8;i++){
    const x=37+i*11,y=85-(i===0||i===7?1:0);
    if(rowing){
      const u=x+13+Math.round(lean*.4),v=y+8;
      const a=x+6+Math.round(6*Math.cos(cycle)),b=112-Math.round(5*lift);
      const midX=Math.round(a+(u-a)*.39),midY=Math.round(b+(v-b)*.39);
      p.line(u,v,a,b,c.d);p.line(u+1,v,a+1,b,c.o);
      p.line(midX-1,midY,a-1,b,c.g);p.line(midX,midY,a,b,c.o);
      p.line(midX+1,midY,a+1,b,c.r);p.rect(u-1,v+1,3,1,c.f);
      if(!lift){
        p.rect(a-3,111,6,1,glint);p.rect(a-5,113+i%2,8,1,c.t);
        p.dot(a-3,109,glint);p.dot(a-5,110,glint);
      }else if(p.time<.8)p.dot(a-2,110+Math.round((p.time-.5)*12),glint);
      continue;
    }
    p.line(x+13,y+8,x+2,111,c.d);
    p.line(x+14,y+8,x+3,111,c.o);
    p.rect(x+12,y+9,3,1,c.f);
    p.rect(x+11,y+10,2,1,c.a);
    p.line(x+6,105,x+1,112,c.g);
    p.line(x+7,105,x+2,112,c.o);
    p.line(x+8,105,x+3,112,c.r);
    p.rect(x-1,111,5,1,glint);p.rect(x-5,113+i%2,9,1,c.t);
    p.dot(x-1,109,glint);p.dot(x-3,110,glint);
  }
  // Drum, headband and raised beater on the prow.
  const drummer=[
    '..........ddd....h....',
    '.........ddddd...g....',
    '......rrrssooo...o....',
    '...rrr..dfafff...o....',
    '........rraff...f.....',
    '.......rrro....ff.....',
    '......rroggffffa......',
    '.....krrrogg..a.......',
    '.....krrrrogg...ff....',
    '.....krrrs..fffffa....',
    '.....krssg....a..o....',
    '.....krrrs........g...',
    '......ddddd......hhh..',
    '.....ddddddd...hhggghh',
    '.....ddd..ddd..okrrrkg',
    '.....ddd...dd..okbrbkg',
    '.....dd....dd..okrrrkg',
    '....dd....ddd..ogggggo',
    '....dd....ddd..okkrrko',
    '...ddd....ddd..ogggggo',
  ];
  if(rowing){
    // Swing the baton about the upper hand, striking just before the catch.
    const strike=Math.max(0,Math.cos(cycle+.24))**4;
    drummer.forEach((row,j)=>p.sprite(121,77+j,[j<4?row.slice(0,16):row],c));
    const endX=137+Math.round(5*Math.sin(strike*Math.PI*.85)),endY=77+Math.round(11*strike);
    p.line(137,81,endX,endY,c.o);p.rect(endX-1,endY,2,2,c.h);
  }else p.sprite(121,77,drummer,c);
  // Hand-pixelled head in profile. Antlers, forked mane, brow, teeth,
  // curling whisker and a scalloped jade collar use the same lacquer palette.
  p.sprite(137,62,[
    '..........o..............h...................',
    '..........go.....h.......g...................',
    '..........hgo....go......g....h..............',
    '...........ggo...og.....go...og..............',
    '.....h......ogg...go....gg..og...............',
    '.....go.......ggg..og..oggggg................',
    '......ggo.......gggggo.ogg...................',
    '.......ogggo......oggggggo...................',
    '...oo....osgggo.....oggggo...oggggo..........',
    '....ggoo....osgggoo..oggo..oggggg............',
    '.....osggggo...osgggooogggoohhhgo............',
    '.......rrssggoorrsooosrgggggggoog............',
    '...........krrrrooooorrsssroogoo.............',
    '....ooooo....krrooggrrrkdddkrrgo.....goooo...',
    '.....gggggoorrssoggooodwwwwwdrrgoo..oghgggo..',
    '.......rrsssgggrrggggrdwhddwwdrrggggghggggo..',
    '.........kkrrorrjogggkdwwddhwdroooorrrrddgo..',
    '.....ogggggrrrjttjogooowwwwwdroooooggrrddgo..',
    '....ogorroorjjttjjroggggoooggoogggggggggoo...',
    '...ogr..kkrrjttjjrrrrooggggggggoddddddddd....',
    '...o..ogrrrjttjjrggrkroooookdddhhddhddhd.....',
    '.....ggorrttjjjrggroooookdddrsdhdddhdd.......',
    '....gor..jttjjrggrroookddrrsssrrkk...........',
    '....o...jttjjrggrroookdrrssrrrroooggo........',
    '.......jttjjrggrroookdddhdddhhgggggggo.......',
    '......djjjjrggrrooogggggggggggoorrrro........',
    '......ddjjrggrrooggggggggggooorkkk...........',
    '.....dddjrggrooggggoooosrrrkggo..gg..........',
    '.....ddjrggroggggoookrkkk...go....go.........',
    '....dddrrgroggoososkk.......g.....go.........',
    '....ddkrrroggooskk..........g....go..........',
    '...ddkrrroggoskk............gg..og...........',
    '..ddkrrooggoskk..............gggg............',
    '.ddkrrooggoskk...............................',
    'ddrrooggoskk.................................',
    'drrooggoskk..................................',
  ],c);
  p.rect(134,106,32,1,c.t);
  for(let j=0;j<32;j++){
    const x=141+roll(28),y=107-Math.floor((x-141)*.24)+roll(4);
    p.rect(x,y,1+roll(9),1,p.rand()<.65?glint:c.t);
  }
  for(const [x,y] of [[20,106],[36,117],[68,121],[110,115],[173,95],[183,107],[164,120],[93,90]]){
    p.rect(x-2,y,5,1,glint);p.rect(x,y-2,1,5,glint);
  }
  // Three shades of long, bent calamus by the water's edge.
  for(const side of [1,-1]){
    const next=x=>side===1?x:199-x;
    for(const [x,y,len,lean] of [[2,127,39,3],[5,127,28,14],[8,129,21,14],[10,132,14,23],[22,138,12,15],[0,132,17,30]]){
      const end=next(x+lean),tip=y-len+(side===1?0:Math.round(4*Math.sin(x)));
      const blade=tone('#0c545e','#112f3e');
      const mid=next(x+Math.floor(lean*.53));
      p.poly([[next(x-5),y],[mid-3*side,tip+4],[end,tip],[mid,tip+6],[next(x+3),y]],blade);
      p.line(next(x),y,mid,tip+5,forest);
    }
    const bud=next(side===1?14:24),y=side===1?94:107;
    p.line(next(4),y+32,bud,y+6,forest);
    p.rect(bud-1,y,2,8,tone('#ce8843','#7f5550'));
    p.rect(bud,y,1,6,lamp);
    p.dot(bud,y-1,glint);
  }
  if(p.pixels.length>152){
    // Trace the widening current from the sun's vanishing point. Near the
    // bank, more of the gravel bed shows through each successive ripple.
    const {pixels,mix,dot,rect,line,poly,ellipse}=p;
    const jade=tone('#54bbb0','#1c676a'),pool=tone('#2c9299','#154556');
    const bed=tone('#87c8b4','#295e64'),deep=tone('#175565','#102e40');
    const reed=tone('#116058','#103949'),green=tone('#439578','#276464');
    const tip=tone('#a9d381','#70af89'),aqua=tone('#cdf4d3','#5aaea1');
    const blend=(x,y,col,f)=>{
      x=Math.round(x);y=Math.round(y);
      if(x>=0&&x<200&&y>=152&&y<pixels.length)dot(x,y,mix(pixels[y][x],col,f));
    };
    for(let y=152;y<424;y++){
      const range=y-86,t=(y-152)/272;
      const rise=Math.min(1,(y-151)/24);
      const band=mix(pixels[151][0],mix(jade,pool,t*1.5),Math.min(1,(y-151)/55));
      for(let x=0;x<200;x++){
        const lane=(x-78)/range;
        const wave=lane+Math.sin(y*.22)*.014+Math.cos(y*.51+x*.07)*.012;
        const flow=Math.sin(wave*13+t*6)+Math.cos(wave*23-t*5)*.6;
        const bank=Math.max(0,(x-139)/71)+Math.max(0,(y-320)/143);
        const base=mix(band,bed,Math.min(.9,bank)*Math.min(1,t*3));
        const c=mix(base,flow>0?aqua:deep,Math.round(Math.abs(flow)*4)*.015*rise);
        dot(x,y,mix(c,glint,Math.max(0,1-Math.abs(wave)*3.8)*.16*rise));
      }
    }
    // Overlapping flat stones below the surface. Their cut faces appear
    // slightly displaced from the shadows on the river bed.
    for(let i=0;i<188;i++){
      const y=216+roll(208),x=roll(200);
      const shore=Math.min(1,(y-285)/127+Math.pow(x/200,4)*.86);
      if(shore<.06)continue;
      const w=2+roll(4)+Math.floor((y-216)*.024),h=Math.max(1,Math.round(w*.52));
      const col=pixels[y][x],scale=shore*(.38+p.rand()*.49);
      ellipse(x+2,y+1,w+1,h,mix(col,deep,scale*.64));
      ellipse(x,y,w,h,mix(col,i%3?pool:tile,scale*.58));
      ellipse(x-1,y-1,w-1,Math.max(0,h-1),mix(col,i%4?aqua:haze,scale*.42));
      rect(x-Math.floor(w*.6),y-h,Math.ceil(w*.72),1,mix(col,aqua,scale*.72));
    }
    for(let i=0;i<23;i++){
      const x=134+roll(63),y=277+roll(147);
      const sway=roll(24)+12;
      for(let j=0;j<sway;j++){
        const u=x-j*.42+Math.sin(j*.24)*3;
        blend(u,y-j,reed,.33);
        if(j%5===0)for(let k=1;k<6;k++)blend(u+k*(j%2?1:-1),y-j-k*.5,green,.38);
      }
    }
    // Broken cross-waves. The far crests are short, the near ones curl
    // around the stones in longer and more widely spaced facets.
    for(let i=0;i<385;i++){
      const x=roll(217)-12,y=153+roll(271),s=(y-86)/135;
      const w=Math.floor((4+roll(12))*s);
      const side=Math.min(1,Math.abs(x-94)/93);
      const f=(.16+.17*side+(y>318?.11:0))*(.4+p.rand()*.6);
      const a=roll(5),h=(p.rand()-.5)*2;
      for(let j=0;j<w;j++){
        const v=y+Math.round(s*(Math.sin(a+j*.19)*.7+h*j/w));
        blend(x+j,v,i%4?aqua:glint,f);
        if(j>w*.29&&j<w*.86)blend(x+j+2,v+1,deep,f*.62);
      }
    }
    for(let i=0;i<82;i++){
      const y=152+roll(272),x=78+Math.round((p.rand()-.5)*(y-86)*.48);
      const len=1+roll(Math.floor((y-86)/18));
      for(let k=0;k<len;k++)blend(x+k,y,i%3?glint:sun,.35+(y>323?.29:0));
      if(i%7===0){blend(x+1,y+1,sun,.69);blend(x+1,y-1,sun,.72);}
    }
    // Two water strider wakes and a loose trail of fallen petals.
    function wake(x,y,w){
      for(let ring=1;ring<=2;ring++)for(let j=0;j<96;j++){
        if((j+ring*5)%31<9)continue;
        const k=j*Math.PI/48,r=w*ring*.51;
        const u=x+Math.cos(k)*r,v=y+Math.sin(k)*r*.31;
        blend(u,v,aqua,.8);blend(u,v+1,pool,.49);
      }
      line(x-2,y,x+1,y,deep);dot(x-1,y-1,glint);
    }
    wake(22,283,16);wake(144,347,24);
    for(const [x,y] of [[162,177],[148,213],[17,267],[34,290],[32,353],[126,373],[50,406]]){
      rect(x-1,y+2,4,1,pool);line(x-1,y+1,x+2,y-1,lamp);rect(x,y,2,1,glint);
    }
    // Curved tapering leaves. Draw one lit edge and a darker central rib
    // in the same pass so the silhouettes stay sharp at phone resolution.
    function blade(x,y,dx,dy,bend,thick,col,edge){
      const count=Math.max(Math.abs(dy),Math.abs(dx))*2;
      for(let j=0;j<=count;j++){
        const t=j/count,w=Math.floor(Math.sin(Math.PI*t)*thick);
        const u=Math.round(x+dx*t+bend*Math.sin(Math.PI*t)),v=Math.round(y+dy*t);
        rect(u-w,v,w*2+1,1,col);
        if(w>0)dot(u-w,v,edge);
        if(w>2)dot(u,v,reed);
      }
    }
    // A few willow whips hang into the left margin.
    for(const [x,y,dx,dy] of [[-5,157,14,75],[-7,178,23,80],[-4,199,6,49]]){
      for(let i=0;i<dy;i++){
        const u=Math.round(x+dx*i/dy+Math.sin(i*.055)*6);
        dot(u,y+i,green);
        if(i%13===1&&u>0){
          blade(u,y+i,7,18+roll(8),1,1.8,green,tip);
          blade(u,y+i+6,-4,14+roll(6),-2,1.7,reed,green);
        }
      }
    }
    // Low, sunlit ledges to the right, leading into the near rushes.
    for(const [x,y,w] of [[200,268,12],[195,312,16],[202,361,27],[183,393,29],[204,420,48]]){
      const h=Math.round(w*.55);
      ellipse(x,y+2,w+5,h,forest);
      poly([[x-w,y],[x-w+4,y-h],[x+1,y-h-2],[x+w,y-4],[x+w,y+3],[x-w+6,y+6]],deep);
      poly([[x-w,y],[x-w+4,y-h],[x+1,y-h-2],[x+w,y-4],[x+1,y-1]],green);
      line(x-w,y,x-w+4,y-h,tip);line(x-w+4,y-h,x,y-h-2,tip);
      for(let i=0;i<w;i++){
        const a=x-w+6+roll(w),b=y-h+roll(Math.max(1,h-3));
        rect(a,b,roll(4)+1,1,i%4?reed:tip);
      }
      for(let k=0;k<8;k++)rect(x-w+roll(w*2),y+5+roll(h),2+roll(7),1,k%4?jade:aqua);
    }
    for(const [x,y,h] of [[199,310,60],[193,355,71],[185,398,66],[199,419,76],[2,424,58]]){
      const dir=x>100?-1:1;
      for(let i=0;i<8;i++){
        const len=15+roll(h-12);
        blade(x+roll(9)-4,y,dir*(roll(35)-7),-len,dir*(roll(9)-1),2+roll(3),
          [green,reed,deep][i%3],i%3?green:tip);
      }
      line(x,y,x+dir*10,y-h,green);
      rect(x+dir*10-1,y-h-8,3,10,tone('#ad6939','#855253'));
      rect(x+dir*10-1,y-h-8,1,9,lamp);dot(x+dir*10,y-h-9,glint);
    }
    // A single vermilion dragonfly over the bank.
    if(!live)p.sprite(161,280,[
      '...hh..........hh..','...hww..dd...hww...',
      '....hwwwsswwwwh....','.....hhwrshhh......',
      '...wwwhhrhwww......','..hh....r...hh.....',
      '.......s...........','......r............',
      '.....r.............','....d..............',
    ],{h:glint,w:aqua,d:deep,r:c.r,s:c.s});
    // Carry the oar wash and the path of the sun across the last twelve
    // rows that used to fade into the solid background of the short print.
    for(let i=0;i<78;i++){
      const y=140+roll(36),x=roll(200),length=2+roll(10);
      const reflection=Math.abs(x-76)<7+roll(28);
      const ink=reflection?glint:(i%3?shallows:deep);
      const power=(reflection?.82:.46)*(.3+.7*p.rand())*(1-(y-140)/56);
      rect(x,y,length,1,mix(pixels[y][x],ink,power));
      if(i%6===0)rect(x+length+2,y,2,1,mix(pixels[y][x],ink,power*.8));
    }
    for(const [x,y] of [[73,146],[87,155],[59,164]]){
      rect(x-1,y,3,1,glint);rect(x,y-1,1,3,sun);
    }
  }
};
