'use strict';

module.exports=(p,dark)=>{
  const {sky,rect,line,dot,ellipse,glow,poly,mix,C,R,cream,sun,star,stars,burst,clock,skyLine}=require('./civicInk')(p,dark);
  const shadow=C('#504270','#192042'),tile=C('#387b99','#32657a'),edge=C('#876097','#463967');
  const aqua='#8effea',coral='#ff6584',lit=C('#f49470','#e08964');
  sky([[0,C('#ece6ff','#202142')],[48,C('#9588e0','#202962')],[93,C('#ff93a4','#75387e')],[120,C('#ffe598','#fa685a')]]);
  stars(90);burst(53,75,24,C('#fffaad','#6ef7f2'));burst(23,57,13,'#ffaf58');
  burst(91,61,13,'#ffd27c');burst(170,68,21,'#ff7195');
  skyLine(110,28,C('#c77b95','#643b74'),C('#fcae9f','#9b5788'),cream);
  skyLine(116,19,edge,C('#b886a8','#74518e'),sun);
  skyLine(120,13,shadow,edge,cream);
  // Art deco clockhouse with copper spire.
  rect(115,78,27,42,shadow);rect(117,76,23,43,lit);rect(132,75,8,42,edge);
  for(const x of [116,120,135,139]){
    rect(x,72,2,46,shadow);rect(x,72,1,46,sun);
    rect(x,70,2,2,cream);
  }
  rect(120,65,17,7,shadow);
  for(let x=122;x<137;x+=3)rect(x,66,2,4,sun);
  poly([[115,65],[123,61],[128,49],[133,61],[141,65]],shadow);
  poly([[118,64],[126,57],[128,50],[128,64]],tile);
  line(120,63,127,55,aqua);line(128,46,128,51,sun);star(128,45,sun);
  for(let y=94;y<=113;y+=6)for(let x=123;x<=132;x+=4){
    rect(x,y,3,5,shadow);rect(x+1,y+1,1,3,cream);
  }
  for(let y of [71,91,115]){
    rect(113,y,31,2,shadow);rect(114,y,28,1,sun);
  }
  glow(128,81,24,22,sun,.48);clock(128,81,8,shadow);
  // White arches cross the entrance to the harbour.
  for(let x=0;x<200;x++){
    const u=x%53;
    const y=116-Math.floor(7*Math.sqrt(1-((u-26)/27)**2));
    rect(x,y,1,3,shadow);dot(x,y,cream);
    if(u%5===0)rect(x,y-3,1,3,sun);
    if(u<3)rect(x,114,5,7,shadow);
  }
  require('./civicFlow')(p,dark,'newyear');
  for(const [x,tint] of [[53,aqua],[128,cream],[163,coral]]){
    for(let k=0;k<38;k++)rect(x+R(11)-6,121+R(16),1+R(5),1,tint);
  }
  // Harbour launch, distant yachts and a close waterfront railing.
  for(const [x,y,q] of [[161,341,1],[22,354,2],[57,336,.55],[175,186,.8],[68,176,.43],[43,155,.50]]){
    poly([[x-10*q,y],[x+10*q,y],[x+6*q,y+4*q],[x-7*q,y+4*q]],shadow);
    rect(x-8*q,y,16*q,1,lit);line(x,y-14*q,x,y,shadow);
    poly([[x-1,y-13*q],[x-1,y-2],[x-8*q,y-2]],cream);
    poly([[x+2,y-10*q],[x+2,y-2],[x+7*q,y-2]],y===341?coral:tile);
    for(let i=0;i<11;i++)rect(x-7*q+R(12*q),y+4*q+R(9),2+R(5),1,mix(cream,edge,.5));
  }
  // A side pier comes towards the viewer. Its curve carries the same
  // bulbs, posts and wiring as the nearest guardrail.
  for(const d of [-1,1]){
    const x=t=>100+d*(74+35*t+5*Math.sin(t*3.3));
    const y=t=>131+252*t*t;
    const post=mix(shadow,edge,.47);
    for(let j=0;j<104;j++){
      const t=j/104,a=x(t),b=y(t);
      const w=d<0?a:201-a;
      rect(d<0?0:a,b,w,7,mix(post,lit,(94-j)*.002));
      if(!(j%5))rect(d<0?0:a,b,w,1,mix(lit,post,.53));
      rect(a,b,3,7,shadow);
    }
    for(let j=0;j<12;j++){
      const t=j/12,a=x(t),b=y(t),h=5+23*t;
      const u=x(t+1/12),v=y(t+1/12)-h-2;
      line(a,b-h,u,v,shadow);line(a,b-h+3,u,v+4,tile);
      rect(a-1,b-h,1+3*t,h,shadow);rect(a-2,b-h,3+4*t,1,lit);
      const light=[aqua,sun,coral][j%3];
      glow(a,b-h,6+t*13,8+t*14,light,.58);
      ellipse(a,b-h,1+t,1+t*2,light);dot(a,b-h,cream);
      for(let k=0;k<16;k++){
        const i=k/16,dx=a-d*(2+9*i);
        rect(dx,b+h*i,R(4)+1,1,mix(p.pixels[Math.round(b+h*i)]?.[Math.round(dx)]||post,light,.28));
      }
    }
  }
  for(let i=0;i<100;i++)rect(94+R(53),335+R(60),2+R(13),1,R(2)?sun:cream);
  for(let y of [370,385,408]){rect(0,y,200,5,shadow);rect(0,y,200,1,edge);}
  for(let x=-2;x<200;x+=29){
    rect(x,367,5,57,shadow);rect(x,367,1,57,tile);rect(x-1,367,7,2,sun);
  }
  for(let i=0;i<200;i++){
    const y=365+Math.round(16*Math.abs(Math.sin(i*Math.PI/70)));
    dot(i,y,shadow);
    if(!(i%8)){
      const c=[aqua,sun,coral][(i/8)%3];
      glow(i,y+2,8,8,c,.55);ellipse(i,y+2,1.8,1.8,c);dot(i,y+1,cream);
    }
  }
};
