'use strict';

// The moon gate is left open between the two shores. Treat each plane as
// a cut of coloured paper, with just its moonward edges picked out in gold.
module.exports=function moon(p,dark,live=false) {
  const {dot,rect,line,ellipse,poly,mix,glow,sprite,rand}=p;
  const pick=(day,night)=>dark?night:day;
  const chance=n=>Math.floor(rand()*n);
  const gold='#ffce68',cream='#fff5bf',light='#fffce0';
  const ink=pick('#303466','#141b3f'),slate=pick('#51588c','#282f60');
  const plum=pick('#716593','#5b4b75'),periwinkle=pick('#989bca','#65639b');
  const horizon=pick('#ffdfcb','#efac93');
  p.sky([[0,pick('#eff0ff','#242947')],[29,pick('#d4dbf9','#202850')],
    [54,pick('#abaee7','#2e3874')],[78,pick('#d3bbdf','#75569c')],
    [102,horizon],[151,pick('#eff1ff','#262c49')]]);
  glow(131,76,90,62,'#ffc487',dark?.42:.46);
  glow(129,70,49,49,'#fff0ac',dark?.57:.7);
  glow(129,70,35,35,'#ffdf8b',.9);

  // Leave the status bar and book selector in open sky.
  for(let i=0;i<54;i++) {
    const x=chance(200),y=34+chance(51);
    if((x-129)**2+(y-70)**2>975)dot(x,y,i%3?pick('#fcf1f8','#a09bcd'):cream);
  }
  for(const [x,y] of [[37,64],[77,47],[94,67],[163,54],[187,42]]) {
    glow(x,y,6,6,cream,.38);
    line(x-1,y,x+1,y,cream);
    line(x,y-2,x,y+2,cream);
    dot(x,y,'#ffffff');
  }

  // A faceted warm limb and faint maria keep the disc round at 1x.
  const ochre=pick('#ffe9ac','#ffda7c'),sand=pick('#fff0be','#ffe394');
  ellipse(129,70,27.25,27.25,'#ffe193');
  ellipse(129,69,26.25,26.25,cream);
  ellipse(129,68,25.25,25.25,light);
  poly([[107,67],[109,61],[112,59],[114,60],[116,56],[121,54],[125,55],[124,58],
    [128,61],[124,65],[118,65],[115,70],[110,71]],sand);
  poly([[129,46],[137,48],[142,51],[143,55],[140,57],[136,54],[132,55],[129,51]],sand);
  poly([[145,58],[149,62],[152,68],[150,76],[146,77],[144,82],[135,81],[135,76],
    [140,73],[138,69],[143,66]],sand);
  poly([[112,77],[118,74],[122,78],[127,78],[132,82],[130,88],[122,87],[116,83]],sand);
  for(const [x,y,r] of [[111,66,2],[119,57,2],[123,60,1],[133,51,1],[141,62,2],[136,70,1],
    [146,71,3],[142,75,1],[120,80,2],[127,85,2],[114,73,1],[127,54,1]]) {
    ellipse(x,y,r,r,ochre);
    line(x-1,y+r,x,y+r,light);
  }
  glow(126,64,27,26,light,.54);

  // Threads of cloud cross the rim only, so the centre stays luminous.
  function cloud(x,y,span,color,edge) {
    for(let i=0;i<4;i++) {
      const dx=i===3?5:chance(7);
      rect(x+dx,y-i,span-dx-chance(12)-i*4,1,i===3?edge:color);
    }
    const curl=x+Math.floor(span*.38);
    ellipse(curl,y-4,6,4,color);
    ellipse(curl+7,y-3,4,2,color);
    line(curl-3,y-7,curl+1,y-7,edge);
    line(x-9,y+2,x+11,y+2,edge);
    line(x+span-12,y+1,x+span+6,y+1,color);
    line(x+span-8,y+3,x+span-3,y+3,edge);
  }
  cloud(63,78,48,pick('#efd5e4','#986c98'),pick('#fff1df','#efaaa0'));
  cloud(143,67,46,pick('#ecd5e9','#8a68a4'),pick('#fff4d8','#f9b899'));
  line(71,58,86,58,pick('#e2d5f0','#75659a'));
  line(80,56,90,56,pick('#f9e1df','#bd8ca4'));

  // The far ridges recede to a single notch below the moon.
  function ridge(points,bottom,face,lit) {
    poly([...points,[199,bottom],[0,bottom]],face);
    for(let i=1;i<points.length-1;i++) {
      const [x,y]=points[i],side=x<129?1:-1;
      const [u,v]=points[i+side],depth=Math.min(bottom-y,v-y);
      if(depth<2)continue;
      poly([[x,y],[u,v],[x+side*3,y+depth-1],[x-side*2,Math.min(y+depth+5,bottom)]],lit);
    }
  }
  ridge([[0,67],[9,68],[20,76],[32,70],[43,81],[53,74],[60,78],[71,83],[80,81],
    [85,84],[95,82],[108,89],[114,87],[127,95],[139,89],[143,90],[154,82],[162,79],
    [171,80],[178,74],[184,75],[195,64],[199,63]],106,
    pick('#afa2ce','#795b95'),pick('#dac0dd','#a578a1'));
  ridge([[0,73],[11,75],[18,73],[33,80],[41,78],[64,90],[75,89],[83,94],[95,90],
    [100,93],[113,96],[120,98],[130,99],[148,95],[163,89],[175,90],[185,82],
    [191,84],[199,75]],105,pick('#878ac1','#444580'),pick('#a7a4ce','#5e5290'));
  for(const [x,y,w] of [[66,95,41],[86,97,49],[117,99,46],[146,92,16],[99,100,53]])
    rect(x,y,w,1,pick('#cfbdd9','#8c73a4'));
  glow(130,98,43,14,horizon,.79);

  const coast=pick('#55588f','#282d59'),roof=pick('#38396c','#1c2049');
  poly([[0,90],[23,87],[41,96],[57,90],[81,98],[96,101],[113,103],[122,106],[0,106]],coast);
  poly([[135,106],[145,101],[151,101],[160,96],[177,93],[193,86],[199,77],[199,106]],coast);
  for(let i=0;i<38;i++){
    const x=140+chance(60),y=104-Math.floor((x-137)*.26)-chance(3);
    ellipse(x,y,1+chance(3),1+chance(3),coast);
  }
  function lamps(x,y,n) {
    for(let i=0;i<n;i++){
      const u=x+chance(20),v=y+chance(2);
      glow(u,v,3,2,'#ffc65b',.38);
      dot(u,v,i%3?gold:cream);
    }
  }
  lamps(84,101,9);
  lamps(141,102,9);
  lamps(171,96,11);

  // Distant lakeside pagoda, its upturned eaves repeated three times.
  const tx=167;
  rect(tx,68,1,27,roof);
  dot(tx,68,gold);
  rect(tx-1,71,3,1,roof);
  for(let i=0;i<3;i++) {
    const y=77+i*7,r=i+3;
    rect(tx-r,y,2*r+1,7,roof);
    for(let u=tx-r+1;u<tx+r;u+=2)rect(u,y+2,1,2,u===tx-r+1?light:gold);
    poly([[tx-r-4,y-1],[tx-r-2,y],[tx-2,y-2],[tx,y-4],[tx+3,y-2],[tx+r+2,y],
      [tx+r+4,y-1],[tx+r+2,y+1],[tx-r-2,y+1]],roof);
    line(tx-r-3,y-1,tx-r-1,y-1,cream);
    line(tx-r-1,y-1,tx-1,y-3,ochre);
  }
  glow(tx,91,14,13,'#ffa657',.22);
  rect(158,97,20,2,roof);

  // A broken ribbon of gold at the convergence of the two banks.
  for(let y=105;y<152;y++) {
    const t=(y-105)/47;
    const water=mix(pick('#9c9bcd','#625386'),pick('#6873b5','#242d5c'),t);
    rect(0,y,200,1,water);
    for(let i=0;i<8;i++)rect(chance(200),y,1+chance(14),1,mix(water,periwinkle,rand()*.85));
    const edge=176-chance(9)+Math.floor(t*32);
    if(edge<200)rect(edge,y,200-edge,1,mix(coast,water,t));
    if(y<121)rect(151+chance(5),y,10+chance(5),1,mix(coast,water,t+.22));
    if(y<130&&y%3)rect(164+chance(5),y,1+chance(4),1,mix(ochre,water,t+.1));
  }
  glow(129,109,33,35,'#ffb779',.57);
  for(let y=105;y<143;y++) {
    const radius=8+(y-105)*.33;
    const a=2*Math.PI*p.time-(y-105)*.42;
    const dx=p.cue==='tide'?Math.sin(a)*2+Math.sin(a*2-y)*1.6:0;
    for(let i=0;i<3;i++){
      const x=129+chance(radius*2)-Math.round(radius);
      rect(x+dx,y,1+chance(i===2?8:5),1,i===2?cream:pick('#f3c8ac','#e5906b'));
    }
    if(y%3)rect(124+chance(6)-dx,y,5+chance(6),1,light);
    if(p.cue==='tide'&&Math.cos(a)>.2)rect(125+dx,y,6+4*Math.cos(a),1,'#fffde2');
  }

  // Near roof. The ridge rises into a swallowtail at the water's edge.
  rect(0,113,50,39,ink);
  rect(4,127,38,17,'#a25450');
  for(let x=6;x<42;x+=7){
    rect(x,128,5,14,'#f49554');
    rect(x,129,4,8,cream);
    line(x+2,129,x+2,141,'#ba6554');
  }
  rect(0,122,57,4,plum);
  rect(0,126,51,1,gold);
  poly([[0,86],[22,96],[50,105],[68,106],[77,104],[85,99],[79,112],
    [70,118],[61,119],[55,124],[0,124]],ink);
  for(let i=0;i<17;i++){
    const x=i*5,top=106-Math.round((x-57)**2/190);
    const y=120-Math.max(0,Math.round((x-56)*.37));
    const end=x-14+Math.max(0,Math.round((x-56)*.25));
    line(x,top,end,y,slate);
    line(x+1,top,end+1,y,plum);
    line(end,y,end+2,y,periwinkle);
  }
  for(let x=0;x<=85;x++){
    const y=106-Math.round((x-57)**2/190)-Math.max(0,Math.floor((x-77)*.42));
    rect(x,y,1,4,ink);
    dot(x,y,periwinkle);
    if(x>38)dot(x,y-1,x%5?ochre:cream);
  }
  glow(30,136,39,20,'#ff8941',.37);

  // Jade rabbit. The two ears and haunch read as separate pixel clusters.
  const hare=[
    '............cc..........',
    '...........chw..........',
    '......cc...chww.........',
    '.....chwcc.chpww........',
    '.....chhpwcchpww........',
    '......chhpwcwpww........',
    '.......chhpwhpww........',
    '........chhwshww........',
    '.........csswwwwccc.....',
    '..........swwwwwwwwcc...',
    '.........swwwwwwwwwwwc..',
    '.........cwwwwwwwdwwwcc.',
    '.........chwwwwwwdwwwwd.',
    '.........chwwwwpwwwwwc..',
    '..........shwwwwwwwwc...',
    '..........csghhwwssc....',
    '.........cwwwggggc......',
    '........chwwwwwwgc......',
    '.......chwwwwwwwwcc.....',
    '......chwwwwwswwwwwc....',
    '.....chwwwwwwshwwssc....',
    '.....chwwwwwwwshsc......',
    '.ccc.chwwwwwwwshwc......',
    'chwwcshwwwwwwwhhwc......',
    'chwwchhwwwwwwwhhwcc.....',
    '.csscshhwwwwwshwwwwc....',
    '.....cssshhhhssssssc....',
  ];
  const fur={c:'#ffeab2',h:'#dadbfa',w:'#fffef0',s:'#b5b1de',p:'#f9a7a9',d:ink,g:'#e99038'};
  if(p.cue==='hare'){
    const twitch=Math.max(0,Math.cos((p.time-.3)*Math.PI*2))**12;
    const blink=p.time>=.57&&p.time<.62;
    hare.forEach((row,i)=>{
      const shift=i<8?Math.round(twitch*(8-i)*.45):0;
      const bob=i<16&&Math.sin(2*Math.PI*p.time)>.6?1:0;
      sprite(43+shift,78+i+bob,[row],fur);
    });
    if(blink){rect(60,89,1,2,fur.w);rect(59,90,3,1,ink);}
  }else sprite(43,78,hare,fur);

  // Osmanthus: long lance-shaped leaves, four-petal flowers, scattered buds.
  const leaf=pick('#384a7c','#223357'),jade=pick('#48738c','#376181');
  poly([[0,36],[20,44],[37,49],[66,51],[77,48],[65,53],[39,53],[16,49],[0,47]],ink);
  poly([[0,48],[12,55],[21,63],[40,69],[22,66],[10,60],[0,57]],slate);
  line(24,47,46,39,ink);
  line(39,51,56,63,ink);
  line(56,63,66,66,ink);
  line(13,46,4,72,ink);
  const foliage=[[5,39,12,-6],[15,45,16,-6],[13,50,3,14],[20,48,12,10],[31,48,14,-5],
    [37,42,8,-8],[45,40,12,-1],[48,52,11,-8],[55,52,11,7],[65,52,13,-5],[66,52,12,4],
    [22,64,-4,14],[28,67,14,8],[11,59,-8,13],[6,67,6,13],[53,62,1,10],[48,59,-6,8]];
  for(const [x,y,dx,dy] of foliage){
    const u=x+Math.round(dx*.55),v=y+Math.round(dy*.55);
    const a=Math.round(dy*.3),b=Math.round(dx*.3);
    poly([[x,y],[u-a,v+b],[x+dx,y+dy],[u+a,v-b]],leaf);
    poly([[x,y],[u-a,v+b],[x+dx,y+dy]],jade);
    line(u,v,x+dx,y+dy,pick('#94a4ae','#716493'));
  }
  for(const [x,y] of [[6,49],[23,53],[37,45],[46,54],[61,57],[71,55],[14,64],[29,66],[58,66]]) {
    glow(x,y,10,9,'#ffbf45',.26);
    for(const [dx,dy] of [[0,0],[-3,3],[3,4]]) {
      rect(x+dx-1,y+dy,3,1,gold);
      rect(x+dx,y+dy-1,1,3,gold);
      dot(x+dx,y+dy-1,cream);
      dot(x+dx,y+dy,'#dc793e');
    }
    dot(x+3,y+1,cream);
    dot(x-1,y+6,gold);
  }
  if(p.pixels.length>152){
    // Below the old horizon the violet of the distant lake yields to jade.
    // A slack current bends the short wavelets into wider, broken facets.
    const from=pick('#6873b5','#242d5c'),deep=pick('#819ece','#23426a');
    const shallows=pick('#96bfce','#21516a'),pool=pick('#7799b8','#1b3457');
    const tint=(x,y,c,a)=>mix(p.pixels[y][Math.max(0,Math.min(x,199))],c,a);
    for(let y=152;y<424;y++){
      const distance=(y-152)/272;
      const base=y<224?mix(from,deep,(y-152)/72):y<338?
        mix(deep,shallows,(y-224)/114):mix(shallows,pool,(y-338)/86);
      let x=0;
      while(x<200){
        const span=1+chance(6+distance*13);
        const swell=2*Math.sin(x/21+y/16)+Math.sin(x/34-y/9)*2;
        const wave=Math.cos((y+swell)*.69+Math.sin(x/19))*.32+
          Math.sin(.077*x+.16*y)*.42+rand()-.5;
        const col=mix(base,wave>0?pick('#dae1f4','#6499ae'):ink,
          Math.abs(wave)*(.086+.095*Math.max(0,(172-y)/20)));
        rect(x,y,span,1,col);
        x+=span;
      }
    }
    // A worn stone landing under the lit windows, two wet courses at the foot.
    poly([[0,152],[49,152],[49,154],[53,154],[53,158],[44,160],
      [36,160],[26,165],[0,167]],ink);
    rect(0,153,50,1,slate);
    rect(0,154,54,1,plum);
    rect(33,154,18,1,periwinkle);
    for(const [x,y,w] of [[1,156,8],[11,156,13],[26,156,13],[42,156,9],
      [1,159,15],[18,159,14],[34,159,9],[0,162,10],[12,162,13],[1,165,12]]){
      rect(x,y,w,2,slate);
      rect(x+1,y,w-2,1,mix(slate,periwinkle,.38));
    }
    for(let i=0;i<36;i++){
      const x=chance(46),y=167-Math.floor(x*.15)+chance(25);
      rect(x,y,chance(4)+1,1,tint(x,y,i%4?gold:plum,.48*(188-y)/28));
    }
    // Intermittent moonlit whitecaps along the same channel as the far shore.
    // Position and length scatter in perspective, dissolving towards the text.
    for(let i=0;i<156;i++){
      const t=rand()**1.72,y=152+Math.floor(t*84);
      const x=Math.floor(131+16*t+Math.sin(t*7)*4+(rand()+rand()-1)*(27+32*t));
      const a=(.2+rand()*.65)*(1-t)**1.7;
      rect(x,y,1+chance(7),1,tint(x,y,i%3?cream:'#ffab61',a));
    }
    for(let i=0;i<126;i++){
      const x=chance(198),y=164+chance(257),length=2+chance((y-131)*.061);
      const c=tint(x,y,i%3?light:ink,.046+rand()*.105);
      line(x,y,x+length,y+chance(3)-1,c);
      if(i%3===0)rect(x+length+2,y+1,1+chance(5),1,c);
    }
    // Broken rings are drawn in arcs to keep the water between them visible.
    function ripple(x,y,rx,ry,a){
      for(let i=0;i<rx*6;i++){
        const rad=i/rx,side=Math.sin(rad);
        if(Math.abs(side)<.24||Math.cos(rad*5+x)<-.71||chance(13)===0)continue;
        const u=x+Math.round(Math.cos(rad)*rx),v=y+Math.round(side*ry);
        dot(u,v,tint(u,v,side>0?cream:periwinkle,a*(.72+side*.28)));
      }
    }
    for(const [x,y,r,h,a] of [[168,189,9,3,.48],[168,189,15,4,.3],[158,243,14,4,.31],
      [161,245,24,7,.22],[42,305,19,5,.17],[124,364,27,8,.11],[37,410,35,11,.14]])
      ripple(x,y,r,h,a);
    // A single carp below the surface, bending towards a fallen blossom.
    if(!live)paintCarp();
    function paintCarp(){
      const pearl=pick('#d6ced2','#7780a0'),fin=pick('#798cbb','#445d80');
      const scale=pick('#eca881','#aa7477'),red=pick('#cf8479','#865477');
      poly([[186,221],[191,223],[193,230],[196,234],[189,232],[185,226],
        [184,232],[179,236],[180,229],[185,222]],fin);
      poly([[186,222],[190,225],[194,231],[189,229],[186,225],[183,231],[181,232]],mix(fin,scale,.58));
      line(185,225,181,233,pearl);
      line(189,224,193,231,pearl);
      poly([[186,203],[194,203],[196,208],[188,207],[181,214],[176,215],
        [177,210],[182,207]],fin);
      line(189,204,194,205,mix(fin,pearl,.6));
      line(181,210,177,213,mix(fin,pearl,.6));
      poly([[177,197],[181,197],[187,201],[191,209],[191,215],[188,222],
        [188,225],[185,223],[186,217],[181,211],[178,207],[176,200]],pearl);
      poly([[177,198],[180,197],[185,201],[181,205],[177,203]],scale);
      poly([[182,207],[186,204],[190,208],[190,213],[187,214],[184,212]],red);
      line(183,209,186,211,scale);
      line(186,219,188,221,scale);
      line(179,204,181,208,pick('#f7e4ce','#a2949d'));
      dot(182,199,slate);dot(177,201,slate);
      for(const [x,y,w] of [[171,202,10],[187,207,8],[178,211,10],[187,216,9],[182,227,7]]){
        rect(x,y,w,1,tint(x,y,shallows,.56));
      }
    }
    // An osmanthus bough arcs up from the right. Gold petals drift clear
    // of the twigs, in the direction of the current.
    poly([[199,322],[194,312],[190,298],[181,290],[177,276],[168,267],
      [179,274],[186,288],[196,295],[199,307]],ink);
    line(178,275,183,288,slate);
    line(183,288,193,296,plum);
    line(188,292,193,269,ink);
    line(192,279,186,265,ink);
    line(192,301,176,302,ink);
    line(182,302,164,292,ink);
    for(const [x,y,dx,dy] of [[193,306,-9,15],[196,307,2,-16],[183,302,-17,4],
      [179,300,-12,-14],[174,298,-16,-1],[191,285,7,-13],[189,282,-5,-18],
      [184,286,-14,-6],[178,275,-19,-1],[172,269,-12,-9],[176,272,1,-15],
      [191,274,5,-18],[187,267,-5,-12],[190,301,-1,12]]){
      const u=x+Math.round(dx*.55),v=y+Math.round(dy*.55);
      const a=Math.round(dy*.25),b=Math.round(dx*.25);
      const lobes=[[u-a,v+b],[u+a,v-b]].sort((l,r)=>l[1]-r[1]);
      poly([[x,y],lobes[0],[x+dx,y+dy],lobes[1]],leaf);
      poly([[x,y],lobes[0],[x+dx,y+dy]],jade);
      line(u,v,x+dx,y+dy,pick('#adc0b5','#678d98'));
    }
    for(const [x,y] of [[177,273],[193,278],[173,298],[189,310],[182,287]]){
      glow(x,y,10,10,gold,.26);
      for(const [a,b] of [[0,0],[4,3],[-2,5]]){
        rect(x+a-1,y+b,3,1,gold);
        rect(x+a,y+b-1,1,3,gold);
        dot(x+a,y+b,'#db7e48');dot(x+a,y+b-1,cream);
      }
      dot(x+3,y-2,gold);
    }
    for(const [x,y] of [[169,188],[165,186],[159,242],[155,245],[165,252],[149,267],
      [152,276],[143,283],[163,312],[154,318],[42,304],[48,311]]){
      const c=tint(x,y,gold,x<150?.4:.79);
      rect(x,y,2,1,c);dot(x+1,y-1,tint(x,y,cream,x<150?.33:.75));
    }
    // Paper lotus lights sit below the reading area. The candle trails
    // fragment into short strokes in the eddies between the controls.
    if(live)return;
    for(const [x,y,w] of [[13,349,5],[67,357,7],[36,354,11]]){
      ripple(x,y+1,w+7,Math.round(w*.42),.4);
      glow(x,y-w*.28,w*2.2,w*1.63,gold,dark?.68:.46);
      for(let j=2;j<w*2.1;j+=2){
        const u=x+chance(5)-2,n=chance(w)+1;
        rect(u-Math.floor(n/2),y+j,n,1,tint(u,y+j,j%3?gold:cream,.85-j/(w*3)));
      }
      const h=Math.round(w*.6),rim=pick('#b74d62','#d45b56');
      ellipse(x,y,w-2,1,tint(x,y,ink,.62));
      for(const d of [-1,1]){
        poly([[x,y],[x-w*d,y-h],[x+d*(w-2),y-1],[x,y+1]],rim);
        line(x-w*d,y-h,x,y-1,'#ffab6d');
        line(x+Math.round(w*.65)*d,y-h,x,y,gold);
      }
      poly([[x,y-h],[x+3,y-1],[x,y+1],[x-3,y-1]],'#ff9352');
      rect(x-1,y-h,3,h-1,gold);rect(x,y-h-2,1,h,cream);
      dot(x+1,y-h-1,light);
    }
  }
};
