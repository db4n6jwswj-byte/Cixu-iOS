'use strict';
// A narrow trail and a seven-storey pagoda above an autumn cloud sea.
module.exports=function double9(p,dark){
  const {line,dot,ellipse,rect,poly,rand,mix}=p;
  const {pick,sum,cloud,ridge,spray,birds,flower}=require('./tradInk')(p,dark);
  const paper=pick('#fff3d9','#362935'),stone=pick('#905451','#392f46'),ink=pick('#562d37','#221d36');
  const gilt='#ffbd50',red=pick('#c14324','#a53437'),mist=pick('#ffda9c','#9c5b60');
  p.sky([[0,paper],[49,pick('#f78a53','#482d57')],[90,mist],[159,pick('#fbe5bb','#654152')],[300,pick('#f6c08a','#553444')],[377,stone],[423,ink]]);
  require('./tradFlow')(p,dark,'double9');
  p.glow(60,77,50,46,'#ffbd77',.65);ellipse(60,77,18,18,pick('#ffedc1','#ffb357'));
  cloud(43,74,47,2,mist);cloud(85,64,28,1,mist);birds(76,52,ink);
  ridge([[0,73],[22,54],[29,72],[48,67],[53,78],[69,91],[80,75],[96,70],[110,83],[124,85],[180,64],[200,70]],101,
    pick('#e4925b','#804253'),null,3);
  cloud(67,93,95,8,mist,'#ffe495');
  ridge([[0,66],[16,80],[33,82],[46,97],[63,101],[79,117],[102,85],[128,104],[155,99],[186,63],[200,59]],126,
    pick('#b5634a','#603c51'),stone,2);
  for(let x=2;x<200;x+=12)cloud(x,119+rand()*10,23,9,mist);
  for(let i=0;i<6;i++){
    const x=137,y=56+7*i,w=6+i*1.25;
    rect(x-w*.63,y,w*1.26,8,red);
    const lit=p.cue==='pagoda'?.5+.5*Math.cos(2*Math.PI*p.time+i*.94):1;
    for(let j=-w*.56;j<w*.56;j+=3)rect(x+j,y+2,1,4,p.cue==='pagoda'?mix('#8e4336','#fff1a9',lit):'#ffe08d');
    if(p.cue==='pagoda')p.glow(x,y+3,w,4,'#ffac46',lit*.38);
    poly([[x-w-2,y-2],[x-w+1,y-1],[x,y-(i?4:8)],[x+w-1,y-1],[x+w+2,y-2],[x+w,y+1],[x-w,y+1]],ink);
    line(x-w,y+1,x+w,y+1,gilt);
  }
  rect(137,43,1,7,ink);ellipse(137,45,1,1,gilt);
  // Wind-cut columns descend at unequal lengths into the gully.
  for(let x=87;x<200;x++){
    const y0=roundEdge(x),depth=17+Math.floor(22+5*Math.cos(x*.24)+rand()*9);
    const shade=mix(ink,stone,.12+.32*Math.cos(x*.28)+rand()*.17);
    for(let j=0;j<depth;j++){
      const edge=j/depth;
      const fg=(j===0||j===2&&x%4===2)?stone:shade;
      dot(x,y0+j,mix(fg,p.pixels[y0+j][x],edge*edge));
    }
    if(rand()<.21)dot(x,y0+rand()*depth,gilt);
  }
  function roundEdge(x){
    const h=Math.max(0,137-x)*.82+Math.max(0,x-144)*.16;
    return Math.round(95+h+3*Math.sin(x*.16)+2*rand());
  }
  for(let i=0;i<33;i++)rect(137-1.32*i+7*Math.sin(i*.32),97+i,3+i*.18,1,i%2?stone:mist);
  for(const [x,y] of [[2,100],[20,103],[5,80],[33,111],[66,129],[85,129],[117,103],[154,99],[171,112],[192,93],[192,116],[8,127]]){
    const f=x>96&&x<174?.43:1;
    spray(x,y,18*f,10*f,red,rand()<.37?'#ec762c':'#cd4021',gilt,43);
  }
  ridge([[0,332],[22,343],[44,361],[68,362],[99,366],[154,358],[183,361],[200,344]],423,stone,red,3);
  for(let i=0;i<31;i++){
    const x=rand()*200,y=366+rand()*52-Math.abs(100-x)*.21;
    line(x,y,x+7,423,ink);
    spray(x,y+16,11,6,ink,pick('#6f552d','#495242'),null,13);
    const r=5+rand()*7;
    flower(x,y,r,red,'#ed8631',gilt,12);flower(x,y,r*.71,'#e48723',gilt,'#fff59a',9);
  }
  require('./tradFlow').expose(p,dark,paper,'double9');
};
