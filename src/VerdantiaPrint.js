import React,{memo} from 'react';
import Svg,{Path} from 'react-native-svg';

export const cityViews=['高架 · 列车','城中 · 麦田','树荫 · 跑道','云上 · 步廊','露天 · 书剧场','水上 · 集市'];
export const cityInk=[
  {city:true,stock:'#FCFCF1',ink:'#0F322C',secondary:'#486257',seal:'#096248',line:'#C1D6BC'},
  {city:true,stock:'#203E42',ink:'#F5F6E8',secondary:'#BFD9CE',seal:'#ACEDC5',line:'#496763'},
];

// Same perforated stamp as the paper colour changes. Each cancellation line
// steps up by one course of masonry, like the walkways in the prints.
export const CityStamp=memo(function CityStamp({ink}){
  return <Svg width="100%" height="100%" viewBox="0 0 108 66" accessible={false} focusable={false}>
    <Path d="M54 4h49v58H54Z" fill={ink.seal}/>
    <Path d="M54 4h49v58H54Z" fill="none" stroke={ink.stock} strokeWidth={4} strokeDasharray="3 4"/>
    <Path d="M60 10h37v45H60Z" fill="none" stroke={ink.stock}/>
    <Path fill={ink.stock} d="M77 15h3v9h-3ZM68 18h4v3h4v6h-4v-3h-4ZM89 18h-4v3h-4v6h4v-3h4ZM68 27h4v3h4v6h-4v-3h-4ZM89 27h-4v3h-4v6h4v-3h4ZM77 25h3v23h-3ZM65 47V34h3v4h4v3h3v6ZM92 47V34h-3v4h-4v3h-3v6Z"/>
    <Path fill="none" stroke={ink.seal} strokeWidth={1.5}
      d="M1 28h9v-2h12v2h10v2h13v-2h12M1 35h9v-2h12v2h10v2h13v-2h12M1 42h9v-2h12v2h10v2h13v-2h12"/>
  </Svg>;
});

// Day and night use the same print plates, changing inks instead of applying
// a dark overlay. At night, the tiny windows and reflections pick up the light.
const palette=[
  ['#FCFCF1','#E4EEE3','#C4DAD2','#90B8B3','#588986','#22555A','#133C43','#082F37',
   '#365F37','#4C8847','#8CBC57','#CDDB70','#C3843F','#E7AB46','#FFDA71','#FFF0B0',
   '#B54C31','#E9744A','#FFF5D2','#B6A787','#E0A65A','#559DAA','#98D5D7','#F5FFFF',
   '#FFDA71','#FFDA71','#FCFCF1'],
  ['#203E42','#27494F','#2F555D','#406973','#437180','#2D5260','#102E3F','#091E2E',
   '#114340','#1F6554','#348772','#81AD79','#715139','#A87946','#D3A964','#FFDA93',
   '#B8523D','#FF8053','#FED897','#54727B','#B9D3C0','#406F95','#6FA7B9','#BFE7E1',
   '#ECF7E2','#203E42','#AECBD6'],
];
const [sky,mist,far,haze,shade,wall,deep,night,pine,leaf,lime,bud,ochre,gold,grain,cream,
  red,coral,light,stone,shine,blue,water,foam,disc,shadeMoon,star]=palette[0].map((_,i)=>i);
const width=180,height=95;

function draw(plate){
  const grid=new Uint8Array(width*height);
  let seed=1061+plate;
  const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
  function box(x,y,w,h,c){
    const l=Math.max(0,x),r=Math.min(width,x+w);
    if(l>=r)return;
    for(let j=Math.max(0,y);j<Math.min(height,y+h);j++)grid.fill(c,j*width+l,j*width+r);
  }
  function oval(x,y,w,h,c){
    for(let j=-h;j<=h;j++){
      const d=Math.floor(w*Math.sqrt(1-j*j/((h+.35)**2)));
      box(x-d,y+j,2*d+1,1,c);
    }
  }
  function grove(x,y,r){
    oval(x,y,r,Math.ceil(r*.65),pine);
    for(let p=0;p<r*2;p++){
      const xx=x-r+random(r*2),yy=y-random(r)-1;
      oval(xx,yy,2+random(3),2,yy<y-r*.55?leaf:pine);
      box(xx-1,yy-2,2+random(2),1,yy<y-r*.55?lime:leaf);
      if(p%4===0)box(xx-1,yy-3,2,1,bud);
    }
  }
  function ivy(x,y,length){
    for(let i=0;i<length;i++){
      box(x,y+i,1,1,pine);
      box(x-1+random(3),y+i,1,1,random(2)?lime:leaf);
    }
  }
  function block(x,y,w){
    box(x,y,w,height,shade);
    box(x,y,Math.floor(w*.36),height,stone);
    box(x-1,y,w+2,2,light);
    box(x+2,y+3,1,height,light);
    for(let i=y+5;i<90;i+=8){
      box(x+Math.ceil(w*.36),i,Math.floor(w*.64)-1,4,wall);
      for(let j=x+Math.ceil(w*.36);j<x+w-2;j+=3)box(j,i,2,3,random(5)?deep:light);
      if(w>18&&i%3===1){
        box(x+5,i+3,w-2,2,stone);box(x+5,i+3,w-2,1,light);
        ivy(x+7,i+3,4);ivy(x+10,i+3,2);
      }
    }
    grove(x+Math.floor(w*.65),y-1,Math.min(6,Math.floor(w*.3)));
    ivy(x+w-3,y,4+random(9));
  }
  // A broken skyline, with an open view between the east and west buildings.
  function walker(x,y,c){
    box(x,y-7,2,2,night);box(x,y-5,2,3,c);
    box(x,y-2,1,2,deep);box(x+2,y-2,1,2,deep);
  }
  const sun=[126,61,37,100,43,118][plate];
  for(let i=0;i<29;i++)box((18+i*49)%179,4+(i*i*31)%24,1,1,star);
  oval(sun,19,12,12,disc);
  oval(sun-4,15,7,7,shadeMoon);
  for(let i=0;i<14;i++)box(random(width),12+random(23),5+random(21),1,mist);
  for(let i=0;i<5;i++){
    const x=[75,112,89,44,107,56][plate]+random(35),y=6+random(14);
    box(x,y,2,1,shade);box(x+2,y+1,2,1,shade);box(x+4,y-1,1,2,shade);box(x+5,y-1,1,1,shade);
  }
  for(let layer=0;layer<2;layer++){
    for(let x=0;x<width;x+=5+random(7)){
      const y=29+layer*14+random(14)-Math.floor(Math.abs(x-90)*.18);
      const c=layer?haze:far;
      box(x,y,7+random(8),height,c);
      box(x+2,y-2,4,3,c);box(x+3,y-5,1,3,c);
      for(let j=0;j<5;j++)box(x+1+random(4)*2,y+3+random(14),1,2,layer?far:mist);
    }
  }
  if(plate===0){
    // A double cascade below the elevated line, framed by a residential loggia.
    block(6,18,25);block(32,36,15);block(115,39,20);block(137,22,24);block(157,9,25);
    box(43,43,43,52,wall);grove(78,44,9);
    for(const [x,y,w,h] of [[51,42,16,30],[58,70,25,25]]){
      box(x-2,y,w+4,h,blue);box(x,y,w,h,water);
      for(let j=0;j<w;j+=3)box(x+j,y,1+random(2),h-1-random(7),foam);
      for(let j=0;j<w;j++)box(x-2+random(w+4),y+h-2-random(5),3,3,foam);
    }
    for(let i=0;i<3;i++)grove(96+i*16,68+4*i,10);
    box(36,85,84,10,blue);
    for(let i=0;i<66;i++)box(38+random(76),85+random(10),2+random(9),1,i%4?water:foam);
    for(let i=0;i<14;i++)box(56+random(24),82+random(7),3,2,foam);
    box(86,76,29,6,deep);box(85,76,30,1,light);
    for(let i=87;i<115;i+=5)box(i,78,3,3,shine);
    grove(101,82,8);
    box(0,53,180,5,deep);box(0,53,180,2,light);
    for(const x of [28,79,130]){
      for(let j=0;j<9;j++)box(x-12+2*j,57+j,30-3*j,1,wall);
      box(x+2,64,6,31,wall);box(x+2,64,2,31,stone);
    }
    for(let i=0;i<4;i++){
      const x=60+i*19;
      box(x,45,18,8,foam);box(x,51,18,2,coral);
      for(let j=0;j<4;j++)box(x+1+j*4,47,3,3,deep);
      box(x+16,47,1,5,shade);
    }
    box(57,48,3,5,light);box(58,46,2,3,wall);
    for(let i=0;i<7;i++)grove(120+i*10,85+random(8),13);
    box(0,67,37,28,deep);box(0,69,33,14,stone);
    for(let i=0;i<4;i++)box(2+i*8,70,6,12,light);
    box(0,66,40,2,coral);box(0,84,46,4,stone);
    for(let i=0;i<10;i++)ivy(random(46),84,2+random(10));
    grove(13,61,15);grove(32,63,7);
    for(let i=0;i<4;i++)grove(i*13,94,8);
  }else if(plate===1){
    // Lit shopfronts below the planted ledge and tiny walkers on the path.
    block(-6,18,28);block(28,33,18);block(90,38,13);block(114,31,22);block(151,18,28);
    for(let i=0;i<12;i++)grove(i*16,55+random(5),5+random(4));
    box(0,56,180,39,deep);
    for(let x=1;x<180;x+=12){box(x,80,10,15,stone);box(x+1,81,8,11,light);box(x+5,81,1,11,deep);}
    box(0,56,180,19,gold);box(0,71,180,5,light);box(0,76,180,3,stone);
    for(let j=0;j<510;j++)box(random(180),56+random(15),1+random(3),1,[ochre,grain,cream][j%3]);
    for(let j=0;j<17;j++)box(106-3*j,56+j,3+Math.floor(j*.6),1,cream);
    for(const x of [7,41,44,85,120,127,138,152]){
      box(x,66,2,5,deep);box(x,67,2,2,x%2?red:blue);box(x,70,1,2,deep);
      ivy(x+2,75,4+random(9));
    }
    for(let i=0;i<8;i++)grove(i*25,96+random(4),6+random(5));
    for(let i=0;i<5;i++){
      const x=5+i*8,y=55+random(19);
      box(x,y,1,height,ochre);box(x,y-3,1,6,grain);
      for(let j=0;j<5;j++){
        box(x-3,y+3*j,3,2,ochre);box(x-3,y-1+3*j,2,2,grain);
        box(x+1,y+1+3*j,3,2,ochre);box(x+2,y+3*j,2,2,cream);
      }
      for(let j=0;j<7;j++)box(x-j,87-j,1,3,leaf);
    }
    grove(176,76,13);grove(160,86,7);
  }else if(plate===2){
    // Reading hall and a curved stretch of track. The foreground canopy
    // shades the turn but leaves the lanes and the entrance visible.
    block(3,32,18);block(95,25,17);block(127,15,17);block(153,20,26);
    box(54,44,126,24,deep);box(53,42,127,2,light);
    for(let x=56;x<170;x+=7){
      box(x,46,5,16,x%2?wall:shade);box(x,56,5,6,light);box(x+1,56,1,6,stone);
      box(x+5,44,2,21,stone);
    }
    for(let i=0;i<4;i++)box(63-i*3,63+2*i,47+6*i,1,light);
    for(let i=0;i<6;i++)grove(i*9,61+random(5),9);
    grove(147,51,10);grove(163,54,9);
    box(0,70,180,25,leaf);
    for(let n=0;n<4;n++){
      oval(25,100,153-n*7,33-n*2,cream);
      oval(25,100,151-n*7,32-n*2,n===3?lime:n===1?coral:red);
    }
    box(20,66,1,15,cream);box(20,66,23,1,cream);box(42,66,1,15,cream);
    for(let x=24;x<42;x+=3)box(x,67,1,13,bud);
    for(let y=69;y<81;y+=3)box(21,y,21,1,bud);
    for(const [x,y] of [[95,72],[114,77],[135,81]]){
      box(x,y-6,2,2,deep);box(x,y-4,2,3,x===114?night:foam);box(x-1,y-2,1,2,deep);
      box(x+1,y-1,2,1,deep);box(x+3,y,1,1,deep);
    }
    for(let j=0;j<6;j++)grove(174+j*2,74+j*4,12);
    for(let i=0;i<7;i++)grove(i*11,98+random(3),8);
    box(4,25,4,60,deep);grove(3,32,18);grove(22,28,12);grove(33,24,6);
  }else if(plate===3){
    // A pedestrian suspension bridge. The lower return path crosses in
    // front of the towers, with the canal visible through the open spans.
    block(2,17,22);block(27,33,15);block(128,34,18);block(155,13,19);
    for(let j=0;j<12;j++)grove(j*16,64+random(8),6+random(5));
    box(0,68,180,27,blue);
    for(let j=0;j<85;j++)box(random(180),69+random(26),2+random(12),1,j%3?water:foam);
    for(const x of [16,104,154]){
      box(x,62,18,6,stone);box(x,61,18,1,light);
      box(x+3,64,11,12,water);
      for(let i=0;i<6;i++)box(x+4+random(10),64,1,7+random(5),foam);
      oval(x+8,76,9,1,foam);
    }
    const dip=x=>Math.round(40+10*Math.sin((x-15)*Math.PI/145));
    for(const x of [26,139]){
      box(x-1,16,5,55,wall);box(x-1,16,2,55,light);
      box(x-3,16,9,2,coral);grove(x+2,15,6);
      for(let j=0;j<12;j++){
        box(x+2-j,53+j,2,2,stone);box(x+2+j,53+j,2,2,stone);
      }
    }
    for(let x=0;x<180;x++){
      const y=dip(x),h=Math.round(19+21*(1-((x-84)/56)**2));
      const cable=x<28?32-Math.floor(x/2):x>140?19+Math.round((x-140)*.44):h;
      box(x,cable,1,2,ochre);
      if(x%6===0)box(x,cable+1,1,y-cable,stone);
      box(x,y,1,5,red);box(x,y,1,2,grain);box(x,y+4,1,2,deep);
    }
    for(const x of [45,51,74,79,111,121])walker(x,dip(x),x%2?cream:coral);
    for(let k=0;k<3;k++){
      const w=27+k*13,y=40+k*20;
      box(0,y,w,21,wall);box(0,y,w+3,3,stone);box(0,y,w+3,1,light);
      for(let x=3;x<w-3;x+=8)box(x,y+5,5,12,deep);
      for(let i=0;i<4;i++)grove(i*13,y-3,6);
      for(let x=2;x<w+1;x+=8)ivy(x,y+1,3+random(8));
    }
    for(let x=47;x<180;x++){
      const y=Math.round(81-21*((x-47)/133)**2);
      if(x%38===0)box(x,y+6,3,30,wall);
      box(x,y,1,8,deep);box(x,y,1,5,coral);box(x,y,1,2,cream);
      if(x%6===0)box(x,y-3,1,4,deep);
      box(x,y-4,1,1,stone);
    }
    walker(91,79,light);walker(99,78,red);walker(147,69,grain);
    grove(7,90,17);grove(30,95,10);grove(167,85,19);grove(141,96,11);
  }else if(plate===4){
    // Stepped reading terraces face a small stage under three fabric sails.
    block(-7,22,21);block(56,34,14);block(130,31,18);block(155,19,23);
    for(let i=0;i<13;i++)grove(i*15,54+random(6),8);
    box(0,63,180,32,leaf);
    for(let n=0;n<6;n++){
      oval(94,62,101-n*11,39-n*5,n%2?ochre:wall);
      oval(94,62,101-n*11,36-n*5,n%2?grain:stone);
    }
    oval(94,61,42,13,cream);
    box(36,41,112,23,deep);
    for(let x=38;x<148;x+=3){
      for(let y=43;y<62;y+=6)box(x,y+random(2),2,4,[coral,cream,gold,blue,leaf,stone][random(6)]);
    }
    for(let y=47;y<65;y+=6)box(36,y,112,1,ochre);
    for(const x of [36,56,76,114,128,146]){
      box(x,41,2,24,stone);box(x,41,1,23,light);
    }
    box(75,41,40,23,wall);box(79,45,32,17,ochre);box(83,46,24,16,cream);
    for(const [x,y] of [[32,21],[90,6],[151,23]]){
      const post=x===90?28:42;
      box(x,y,2,post,stone);box(x,y,1,post,light);box(x-1,y,4,2,coral);
    }
    for(let x=23;x<=158;x++){
      const y=Math.round(39-5*Math.cos((x-90)*Math.PI/60));
      const h=Math.min(y,Math.round(Math.min(23+Math.abs(x-32)*.52,8+Math.abs(x-90)*.78,25+Math.abs(x-151)*.57)));
      box(x,h,1,y-h+1,x<90?foam:light);
      box(x,h,1,1,cream);box(x,y,1,3,coral);box(x,y+2,1,1,red);
      if(x%7===0)box(x,y+3,2,2,grain);
    }
    oval(94,64,25,5,stone);oval(94,62,25,5,grain);
    walker(91,61,red);walker(101,62,blue);box(95,57,4,1,night);box(96,58,2,5,ochre);
    for(let j=0;j<16;j++){
      const x=15+random(150),y=Math.round(80+random(15)-(x-93)**2/346);
      box(x,y-5,2,2,night);box(x-1,y-3,4,3,[red,deep,blue,light][j%4]);
    }
    for(let i=0;i<5;i++){
      box(88-i,74+i*5,12+i*2,3,cream);box(88-i,77+i*5,12+i*2,2,ochre);
    }
    for(const [x,y] of [[8,58],[25,64],[154,59],[168,49]]){
      box(x,y,3,15,deep);grove(x,y,12);
    }
    for(const x of [0,20,39,149,171])grove(x,98+random(4),12);
  }else{
    // A floating produce market. Reflections use the actual quayside pixels
    // flipped on the waterline, then scattered into short strips by ripples.
    block(0,18,26);block(34,31,19);block(83,34,15);block(142,23,24);
    for(let i=0;i<16;i++)grove(i*12,47+random(5),6);
    box(0,48,180,11,wall);box(0,57,180,2,stone);
    function stall(x,y,w,c){
      box(x+2,y-10,2,10,deep);box(x+w-4,y-10,2,10,deep);
      for(let i=0;i<w;i++){
        const dy=Math.floor(Math.abs(i-w/2)*.25);
        box(x+i,y-13+dy,1,4,Math.floor(i/4)%2?cream:c);
      }
      walker(x+6,y,blue);box(x+2,y-3,w-4,3,ochre);
      for(let i=4;i<w-3;i+=3)box(x+i,y-5-random(2),2,3,[red,bud,grain][random(3)]);
    }
    for(let i=0;i<8;i++)stall(i*23,57,22,i%2?red:blue);
    for(let x=0;x<180;x++){
      const y=Math.round(21+17*Math.sin(x*Math.PI/178));
      box(x,y,1,1,wall);
      if(x%12===4){
        box(x,y+1,1,3,deep);oval(x,y+5,2,2,coral);box(x-1,y+4,2,3,grain);
      }
    }
    box(0,59,180,36,blue);
    for(let j=0;j<16;j++){
      for(let x=random(8);x<180;x+=3+random(6)){
        const c=grid[(58-j)*width+x];
        box(x,59+j,1+random(5),1,j>random(24)?water:c);
      }
    }
    for(let i=0;i<130;i++)box(random(180),60+random(35),2+random(11),1,i%4?water:foam);
    for(const [x,y,c] of [[51,72,coral],[109,83,gold],[20,90,blue]]){
      oval(x+14,y+4,24,2,blue);oval(x+14,y,22,4,deep);
      box(x-6,y-1,41,2,red);box(x-9,y-3,47,2,grain);
      stall(x,y-3,27,c);walker(x+29,y-3,cream);
      for(let i=0;i<11;i++)box(x+30+i,y-6+i,2,1,ochre);
      box(x+3,y+5,21,1,water);box(x+16,y+7,15,1,foam);
    }
    box(155,74,25,21,wall);
    for(let i=0;i<5;i++)box(153,75+i*4,27,3,ochre);
    box(155,69,4,21,deep);box(155,69,4,2,cream);
    grove(178,70,11);grove(169,92,8);grove(1,86,12);
  }
  // Batch each ink into a single SVG path. A fractional overlap removes
  // hairlines on screens where a print pixel spans a non-integer width.
  const bands=palette[0].map(()=>'');
  for(let y=0;y<height;y++)for(let x=0;x<width;){
    const from=x,c=grid[y*width+x++];
    while(x<width&&grid[y*width+x]===c)x++;
    if(c!==sky)bands[c]+='M'+from+' '+(y+.5)+'H'+x;
  }
  return bands;
}
const sheets=[];
export const VerdantiaPrint=memo(function VerdantiaPrint({plate,dark}){
  const inks=palette[dark?1:0];
  const bands=sheets[plate]||(sheets[plate]=draw(plate));
  return <Svg width="100%" height="100%" viewBox="0 0 180 95" accessible={false} focusable={false}>
    {bands.map((d,i)=>d?<Path key={i} d={d} fill="none" stroke={inks[i]} strokeWidth={1.24}/>:null)}
  </Svg>;
});
