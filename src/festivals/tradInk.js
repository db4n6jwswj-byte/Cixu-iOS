'use strict';

// Shared brushwork for the festival prints. Coordinates are in painted pixels.
module.exports=function ink(p,dark){
  const {dot,rect,line,ellipse,poly,mix,rand,glow}=p;
  const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin;
  const pick=(light,night)=>dark?night:light;
  const sum=(n,f)=>{for(let i=0;i<n;i++)f(i);};
  function path(points,c){
    points.forEach(([x,y],i)=>{if(i)line(...points[i-1],x,y,c);});
  }
  function arc(x,y,w,h,a,b,c){
    const count=Math.ceil(2*(w+h)*Math.abs(b-a));
    sum(count+1,i=>{const t=a+(b-a)*i/count;dot(x+w*cos(t),y+h*sin(t),c);});
  }
  function gleam(x,y,r,c,mid='#fff9cf'){
    line(x-r,y,x+r,y,c);line(x,y-r,x,y+r,c);dot(x,y,mid);
  }
  function cloud(x,y,w,h,c,lit){
    sum(13,i=>{
      const u=rand()-.5,r=w*(.12+rand()*.15);
      ellipse(x+u*w,y-rand()*h*.38,r,h*(.2+.55*rand())*(1-Math.abs(u)),c);
    });
    rect(x-.7*w,y,w*1.36,2,c);
    if(lit)sum(6,()=>rect(x+(.9*rand()-.65)*w,y+rand()*5,w*rand()*.3,1,lit));
  }
  function ridge(knots,base,col,lit,grain=1){
    for(let k=1;k<knots.length;k++){
      const [x0,y0]=knots[k-1],[x1,y1]=knots[k];
      for(let x=x0;x<x1;x++){
        const h=(x-x0)/(x1-x0),y=Math.round(y0+(y1-y0)*h+(rand()-.5)*grain);
        rect(x,y,1,base-y+1,col);
        if(lit&&rand()<.8)rect(x,y,1,1+rand()*grain,lit);
      }
    }
  }
  function spray(x,y,w,h,lo,hi,light,n=32){
    ellipse(x,y,w*.74,h*.77,lo);
    sum(n,()=>{
      const a=tau*rand(),r=rand()**.57;
      const u=x+cos(a)*w*r,v=y+sin(a)*h*r,b=(.09+rand()*.16)*w;
      const c=(v-y)/h+rand()*.95<.51?hi:lo;
      ellipse(u,v,b,b*.72,c);
      if(c===hi&&light)rect(u-b*.6,v-b*.6,b*.92,1,light);
    });
  }
  function shimmer(y,to,col,light=col,n=85){
    sum(n,()=>{
      const x=rand()*200,u=y+rand()*(to-y),w=1+rand()**2*11;
      rect(x,u,w,1,rand()<.66?col:light);
    });
  }
  function birds(x,y,c,n=4){
    sum(n,i=>{
      const a=x+8*i,b=y+(i?Math.floor(rand()*9):0);
      path([[a-3,b-1],[a-1,b],[a,b+1],[a+1,b-1],[a+3,b-2]],c);
    });
  }
  // A woodcut rosette with a six-point shadow and a ring of petals.
  function flower(x,y,r,deep,face,pollen='#fff4aa',n=6){
    sum(n,i=>{
      const a=i*tau/n-.3;
      ellipse(x+cos(a)*r*.63,y+1+sin(a)*r*.63,.42*r,.42*r,deep);
    });
    sum(n,i=>{
      const a=i*tau/n-.3;
      ellipse(x+cos(a)*r*.62,y+sin(a)*r*.62,.38*r,.4*r,face);
    });
    ellipse(x,y+.3,.29*r,.3*r,pollen);
  }
  function branch(x,y,flip,s,col,bloom,petal){
    const v=(u,h)=>[x+u*s*flip,y+h*s];
    const pieces=[[0,0,16,-9,5],[14,-9,25,-23,3],[25,-23,46,-31,2],[45,-31,64,-29,1],[37,-26,38,-40,1],
      [21,-18,42,-16,2],[42,-16,52,-21,1],[15,-9,17,-28,2],[17,-28,9,-41,1],[17,-27,25,-39,1],[5,-5,7,-29,1]];
    for(const [a,b,c,d,w] of pieces)sum(w,i=>line(...v(a,b+i),...v(c,d+i*.45),col));
    for(const [a,b,c,d] of pieces)sum(4,()=>{
      const t=.42+.6*rand(),[u,h]=v(a+(c-a)*t,b+(d-b)*t);
      flower(u-3+6*rand(),h+6*rand()-4,(1+rand()*2.1)*s,bloom,rand()<.55?petal:bloom);
    });
  }
  function lamp(x,y,r,red='#d34736',fire='#ff9b44'){
    const shade=mix(red,'#512137',.52);
    glow(x,y,r*3,r*3,fire,.37);
    rect(x-r*.32,y-r-.5,r*.72,2,shade);rect(x-r*.32,y+r-.5,r*.72,2,shade);
    ellipse(x,y,r*1.16,r,shade);ellipse(x,y-.6,r,r*.89,red);ellipse(x,y,r*.66,r*.85,fire);
    ellipse(x-.5,y,r*.29,r*.77,'#ffde86');rect(x,y+r+1,1,r*.85,fire);
    rect(x-1,y+r+3,3,r*.4,red);
  }
  function seed(x,y,r,outer,base,shine){
    ellipse(x,y,r,r*.75,outer);
    ellipse(x-.45,y-.5,r*.78,r*.5,base);
    rect(x-r*.5,y-r*.4,r*.66,1,shine);
  }
  return {pick,pi,tau,cos,sin,sum,arc,path,gleam,cloud,ridge,spray,shimmer,birds,flower,branch,lamp,seed};
};
