'use strict';

module.exports=(p,dark)=>{
  const {sky,rect,line,dot,ellipse,glow,poly,mix,C,R,cream,sun,star,leaves}=require('./civicInk')(p,dark);
  const wood=C('#bc7050','#924d43'),edge=C('#754038','#492737'),lit=C('#f8b775','#dd8354');
  const teal=C('#225858','#182e39'),chalk=C('#feffdf','#c3ddc8'),shadow=C('#81402f','#2c2233');
  sky([[0,C('#f5e9c7','#142e36')],[52,C('#ffdaa1','#d07856')],[130,C('#ffba73','#63353a')],[172,C('#fff6df','#233637')],[294,C('#fff5d9','#1d3235')],[370,C('#efb576','#71433c')],[423,C('#d28549','#46273b')]]);
  require('./civicFlow')(p,dark,'teachers');
  const leavesColor=dark?['#2c3946','#623d4d','#ac5b43','#e77546']:['#9c5137','#df7827','#f6b035','#ffde73'];
  rect(121,39,80,88,edge);rect(124,40,77,83,C('#9addf1','#705385'));
  ellipse(161,80,15,15,cream);glow(161,80,50,50,sun,.58);
  for(let x=130;x<205;x+=14)leaves(x,111,17,17,leavesColor);
  for(const [x,y,w,h] of [[192,59,24,20],[138,53,18,10],[152,59,11,8],[188,89,10,8]])leaves(x,y,w,h,leavesColor);
  rect(121,38,80,4,wood);rect(121,42,80,2,edge);
  for(const x of [122,147,173,198]){rect(x,41,3,83,edge);rect(x,43,1,80,lit);}
  rect(122,68,78,3,wood);rect(123,69,77,1,lit);
  rect(116,121,84,6,edge);rect(117,121,83,2,lit);
  // Blackboards retain a little of the previous lesson in the chalk dust.
  rect(-3,48,119,78,edge);rect(-3,49,118,75,wood);rect(-2,51,115,71,teal);
  for(let i=0;i<160;i++){
    const x=R(106),y=54+R(65);
    rect(x,y,R(7),1,mix(teal,chalk,R(11)/100));
  }
  rect(0,121,118,3,lit);rect(0,125,120,3,shadow);
  for(let i=0;i<3;i++)rect(5+i*8,119,5,2,[chalk,sun,'#f5ab9e'][i]);
  rect(80,116,19,5,wood);rect(81,116,17,2,cream);
  // Chalk globe, orbit and a tiny paper rocket.
  for(let i=0;i<160;i++){
    const a=i*.04,u=Math.cos(a),v=Math.sin(a);
    dot(44+20*u,85+20*v,chalk);dot(44+11*u,85+20*v,chalk);
    dot(44+20*u,85+5*v,chalk);dot(44+33*u,85+7*v-13*u,sun);
  }
  line(44,65,44,105,chalk);
  const orbit=p.cue==='chalk',a=p.time*2*Math.PI;
  const dx=orbit?Math.round(4*Math.sin(a)):0,dy=orbit?Math.round(-3*Math.sin(a)+Math.cos(2*a)):0;
  poly([[74+dx,68+dy],[100+dx,60+dy],[87+dx,78+dy],[85+dx,71+dy]],chalk);
  line(85+dx,71+dy,96+dx,63+dy,teal);
  line(84+dx,72+dy,83+dx,77+dy,cream);line(83+dx,77+dy,88+dx,74+dy,cream);
  for(let i=0;i<7;i++){
    const x=62+3*i,y=85-i*2;
    if(!orbit||(i+Math.floor(p.time*14))%3)line(x,y,x+1,y-1,sun);
  }
  if(orbit){
    const x=44+33*Math.cos(a),y=85+7*Math.sin(a)-13*Math.cos(a);
    ellipse(x,y,2,2,sun);dot(x,y,cream);
  }
  for(const [x,y] of [[13,72],[65,58],[95,95],[20,104],[76,109]])star(x,y,sun,2);
  // Windowsill with an earthen pot and a coffee mug.
  for(const [x,y] of [[187,102],[184,110],[179,105],[192,111]]){
    line(187,116,x,y,teal);ellipse(x,y,3,2,'#72aa6b');
  }
  rect(181,114,12,7,wood);rect(180,113,14,2,lit);
  ellipse(145,114,5,4,cream);ellipse(145,114,3,2,wood);
  rect(133,109,11,12,cream);rect(133,109,11,2,'#ec7946');
  // The desk is real foreground, including a pen, handbound paper and apple.
  for(let y=332;y<424;y++){
    const c=mix(wood,edge,(y-351)/98);
    const end=Math.min(200,(y-331)*9);
    rect(0,y,end,1,c);
    for(let i=0;i<4;i++){
      const x=R(end-1);rect(x,y,Math.min(1+R(19),end-x),1,mix(c,lit,.24));
    }
  }
  line(0,332,199,354,lit);line(0,333,199,355,cream);
  poly([[7,365],[72,366],[49,384],[0,382],[0,373]],edge);
  for(const [x,y,w,c] of [[7,364,68,teal],[17,355,59,'#962d33'],[9,346,62,'#4d6e85']]){
    rect(x,y,w,10,c);rect(x+3,y+2,w-3,6,cream);rect(x+7,y+5,w-7,1,'#e5bc8d');
    rect(x+1,y+1,1,7,lit);
  }
  ellipse(36,337,9,10,'#b83334');ellipse(45,337,9,10,'#db3e30');ellipse(35,333,3,3,'#ff9577');
  line(41,332,38,323,edge);ellipse(44,325,5,2,'#74a044');
  for(const d of [-1,1]){
    const half=(i,c)=>poly([[123,366+i],[123+d*49,358+i],[123+d*54,406+i],[123,415+i]],c);
    half(4,teal);half(2,'#c68358');half(0,cream);
    for(let i=0;i<7;i++)line(123+d*6,374+i*5,123+d*44,368+i*5,'#dbb395');
  }
  line(123,367,123,415,'#c8895c');
  for(let j=0;j<4;j++)line(156+j,387,181+j,354,j===1?lit:teal);
  poly([[156,387],[159,387],[154,393]],shadow);
  for(let y=332;y<424;y++)for(let x=0;x<200;x++){
    if(x>(y-331)*9)continue;
    const u=x+.74*(y-128);
    const sunlit=(u>=153&&u<177)||(u>=180&&u<204);
    p.dot(x,y,mix(p.pixels[y][x],sunlit?cream:shadow,sunlit?.23:.12));
  }
};
