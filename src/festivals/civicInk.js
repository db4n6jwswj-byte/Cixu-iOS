'use strict';

// Pixel brushes for the city prints. All coordinates refer to the original
// 200 x 424 matrix; the build script handles the display scale.
module.exports=(p,dark)=>{
  const {sky,rect,line,dot,ellipse,glow,poly,rand,mix,pixels}=p;
  const C=(a,b)=>dark?b:a, R=n=>Math.floor(rand()*n);
  const cream='#fff6cb',sun='#ffd07a';
  function star(x,y,c=cream,r=1){
    line(x-r,y,x+r,y,c);line(x,y-r,x,y+r,c);dot(x,y,'#ffffff');
  }
  function stars(n,y=40,h=49){
    for(let i=0;i<n;i++){
      const x=R(200),v=y+R(h);
      if(!(i%17))star(x,v);
      else dot(x,v,mix(pixels[v][x],cream,.26+rand()*.65));
    }
  }
  function cloud(x,y,w,c,s){
    rect(x,y,w,1,c);
    for(let i=0;i<7;i++){
      let h=1+R(w*.15),u=x+R(w*.64);
      rect(u,y-h,w*.31,h,s);
      rect(u,y-h,w*.31,1,c);
    }
    rect(x+w*.22,y+2,w*.68,1,s);
  }
  function burst(x,y,r,c){
    glow(x,y,r*1.5,r*1.5,c,.39);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12+rand()*.1, d=(.6+.4*rand())*r;
      for(let j=0;j<8;j++){
        const t=(j+2)/10,u=x+Math.cos(a)*d*t,v=y+Math.sin(a)*d*t+t*t*r*.18;
        if(j!==4&&j!==6)dot(u,v,j===7?cream:c);
        if(j===7&&!(i%5))star(u,v,c);
      }
    }
    star(x,y,cream,2);
  }
  function clock(x,y,r,c){
    ellipse(x,y,r+2,r+2,c);ellipse(x,y,r+1,r+1,sun);ellipse(x,y,r,r,cream);
    for(let i=0;i<12;i++)dot(x+Math.sin(i*Math.PI/6)*(r-1),y+Math.cos(i*Math.PI/6)*(r-1),c);
    line(x,y,x,y-r+3,c);line(x,y,x-3,y-3,c);
    if(p.cue==='seconds'){
      const a=2*Math.PI*p.time;
      line(x,y,x+Math.sin(a)*(r-1),y-Math.cos(a)*(r-1),'#c53a38');
      dot(x,y,c);
    }
  }
  function pennants(x,y,w,h,n,colors){
    for(let i=0;i<=w;i++)dot(x+i,y+Math.sin(i/w*Math.PI)*h,'#5f4a66');
    for(let i=0;i<n;i++){
      const u=x+w*(i+.5)/n,v=y+Math.sin((i+.5)/n*Math.PI)*h+1;
      poly([[u-3,v],[u+3,v],[u+1,v+6]],colors[i%colors.length]);
      line(u-3,v,u+2,v,cream);
    }
  }
  function skyLine(y,h,base,edge,lit){
    for(let x=-3;x<201;){
      const w=5+R(10),v=y-4-R(h);
      rect(x,v,w,y-v,base);rect(x+1,v-2,w*.45,2,base);
      rect(x,v,2,y-v,edge);rect(x,v,w,1,edge);
      if(rand()>.6)rect(x+3,v-5,1,4,base);
      for(let j=v+3;j<y-2;j+=3)for(let i=x+3;i<x+w-1;i+=3){
        if(R(5))rect(i,j,1+R(2),1,R(3)?edge:lit);
      }
      x+=w+R(3);
    }
  }
  function leaves(x,y,w,h,colors){
    ellipse(x,y,w,h,colors[0]);
    for(let i=0;i<.78*w*h;i++){
      const a=rand()*6.283, k=Math.sqrt(rand());
      const u=x+Math.cos(a)*w*k,v=y+Math.sin(a)*h*k;
      const j=Math.min(colors.length-1,Math.max(0,Math.floor(.72-(v-y)/h*1.7+rand()*1.72)));
      rect(u,v,2+R(5),1+R(3),colors[j]);
      dot(u+R(6),v-2,colors[j]);
    }
  }
  function bird(x,y,c){
    line(x-4,y-2,x-1,y-1,c);line(x,y,x+3,y-3,c);rect(x+3,y-3,2,1,c);
  }
  return {...p,C,R,cream,sun,star,stars,cloud,burst,clock,pennants,skyLine,leaves,bird};
};
