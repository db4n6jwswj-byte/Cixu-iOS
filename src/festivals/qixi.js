'use strict';
// Two stars, a luminous swathe of sky, and a bridge woven out of wings.
module.exports=function qixi(p,dark){
  const {line,dot,ellipse,rect,poly,rand,mix,glow}=p;
  const {pick,sum,gleam,cloud,arc,pi,cos,sin}=require('./tradInk')(p,dark);
  const paper=pick('#f8ecfb','#26213e'),ink=pick('#352457','#151831'),mist=pick('#eed5ec','#665589');
  const pink=pick('#ffdcdf','#efabd6'),blue=pick('#c9ecff','#88caf8'),light='#fff1ce';
  p.sky([[0,paper],[47,pick('#5c5bb1','#171c48')],[78,pick('#8d78c3','#312f6f')],[126,pick('#f2afca','#5a3982')],[205,pick('#ceb2ea','#34275e')],
    [284,pick('#af91ce','#221d46')],[348,pick('#bd94d8','#45306c')],[423,ink]]);
  require('./tradFlow')(p,dark,'qixi');
  function band(y,dir){
    for(let x=0;x<200;x++){
      const u=y+dir*(x-100)*.31+sin(x*.049)*3;
      if(x%4===0)glow(x,u,25,22,blue,.17);
      if(x%5===0)glow(x,u+9,15,9,pink,.24);
      sum(17,()=>{
        const v=u+(rand()+rand()-1)*22;
        const c=p.pixels[Math.round(v)]?.[x];
        if(c&&v>24)dot(x,v,mix(c,rand()<.6?light:blue,rand()*.8));
      });
    }
    sum(36,()=>{
      const x=rand()*199;
      gleam(x,y+dir*(x-100)*.3+36*rand()-18,rand()*1.5,rand()<.5?blue:pink);
    });
  }
  band(73,1);band(374,-1);
  for(const [x,y,c] of [[48,59,blue],[150,68,pink],[102,42,pink],[147,350,blue]]){
    glow(x,y,21,21,c,.74);
    line(x-3,y-3,x+3,y+3,c);line(x+3,y-3,x-3,y+3,c);
    gleam(x,y,7,c);gleam(x,y,2,light,'#ffffff');
  }
  function magpie(x,y,s,flip,up){
    const v=(a,b)=>[x+s*a*flip,y+s*b];
    poly([v(-10,1),v(-2,-1),v(3,0),v(3,2),v(-1,2),v(-7,4)],ink);
    line(...v(-8,3),...v(-2,1),'#6371ae');
    poly([v(1,0),v(-2,-2*up),v(-4,-6*up),v(2,-3*up),v(3,1)],ink);
    line(...v(-1,-2*up),...v(2,0),blue);
    line(...v(-1,2),...v(2,2),light);
    ellipse(...v(3,0),1.4*s,1.4*s,ink);line(...v(4,0),...v(6,.6),ink);
  }
  for(let j=0;j<3;j++)for(let i=0;i<19;i++){
    const x=i*11-2+rand()*4;
    magpie(x,87+(x-100)**2*.0035+5*j+rand()*3,.66+.25*rand(),x<100?1:-1,rand()<.5?1:-1);
  }
  // Silhouettes on the crest: the two ribbons blow in opposite directions.
  for(const dir of [-1,1]){
    const x=100+dir*6;
    ellipse(x,72,2.5,3,ink);ellipse(x+dir*2,70,1.7,2,ink);
    poly([[x-1,74],[x+1,74],[x+dir*6,86],[x-dir*2,85]],dir<0?ink:'#792e70');
    line(x,75,100,78,ink);line(x,76,100,79,dir<0?blue:pink);
    for(let i=0;i<22;i++){
      const flutter=p.cue==='ribbons'?sin(i*.32-2*pi*p.time+dir*.6)*i*.14:sin(i*.32)*1.8;
      dot(x+i*dir,75+flutter,dir<0?blue:pink);
    }
  }
  for(const side of [-1,1])for(let j=0;j<6;j++){
    cloud(100+side*(38+j*14),104+j*(side>0?7:10),27+j*4,9+j*2,mist,mix(mist,pink,.55));
  }
  for(const [y,c] of [[384,'#72568e'],[400,'#443767'],[420,ink]]){
    for(let i=0;i<7;i++)cloud(i*34,y-rand()*10,40,18,c,mix(c,pink,.6));
  }
  for(const [x,y,s,a] of [[40,370,2,-1],[72,352,1.2,1],[166,379,1.65,1],[134,392,1,-1]])magpie(x,y,s,x<100?1:-1,a);
  require('./tradFlow').expose(p,dark,paper,'qixi');
};
