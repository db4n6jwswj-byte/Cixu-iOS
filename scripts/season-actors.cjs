'use strict';

// One transparent 25 x 21 cell. Wing and sail poses change on the sprite
// clock; the compositor moves the entire strip continuously between frames.
function draw(kind,p,i){
  const {line:L,rect:R,poly:P,ellipse:E,dot:D}=p;
  const a=i*Math.PI/4,s=Math.sin(a),c=Math.cos(a);
  const gold='#ffbb47',ivory='#fff5cf',navy='#2b2042',red='#ef4943',blue='#689edd';
  switch(kind){
    case 'bat':
    case 'butterfly':{
      for(const dir of [-1,1]){
        const reach=dir*(9+Math.round(c*1.5));
        if(kind==='bat'){
          P([[12,10],[12+dir*4,5+s*3],[12+reach,4+s*4],[12+dir*8,11+s*2],[12+dir*5,10+s],[12+dir*4,14],[12,12]],navy);
          L(12,9,12+reach,4+s*4,'#81518d');
          P([[10,9],[10,5],[12,8],[14,5],[14,9]],navy);
        }else{
          const x=12+dir*(3.5+2.5*s);
          E(x,8,3+c,5,navy); E(x,8,2+c,4,gold);
          E(x,13,2.8,3,'#c83e3a');E(x,13,1.8,2,'#ff864f');
          R(x-1,5,2,2,ivory);L(12,9,12+dir*3,4,navy);
        }
      }
      E(12,11,kind==='bat'?3:1,4,navy);
      if(kind==='bat'){D(11,9,gold);D(13,9,gold);}
      break;
    }
    case 'skiff':
      L(12,2,12,15,navy);P([[10,4],[10,12],[3,12]],'#ffe4af');
      P([[13,2],[13,13],[20+c,13]],red);L(14,7,15+c,11,gold);
      P([[2,14],[22,14],[18,17],[6,17]],navy);
      R(2+i%4,18,10,1,'#c1f8ff');R(14+s*3,19,5,1,'#fff6c4');break;
    case 'leaf':{
      const f=(x,y)=>[12+x*c-y*s,10+x*s+y*c];
      P([f(-8,0),f(-1,-5),f(8,0),f(1,5)],'#b74823');P([f(-8,0),f(-3,-4),f(8,0)],'#ffad3e');
      L(...f(-10,0),...f(6,0),'#ffdd6a');break;
    }
    case 'plane':
      P([[1,8],[22,4+s],[11,16],[9,12]],ivory);
      P([[9,12],[22,4+s],[7,15]],blue);
      P([[2,8],[22,4+s],[7,11]],'#e6efff');L(11,16,21,6+s,blue);break;
    case 'balloon':
      E(12,7,6,7,'#b83355');E(11,6,5,6,'#ff6972');R(8,3,2,3,ivory);
      R(11,14,3,1,red);L(12,15,12+s*3,20,ivory);break;
    case 'wisp':
      for(let k=0;k<3;k++)for(let j=0;j<16;j++){
        const x=6+5*k+Math.sin(j*.45+a+2*k)*1.6;
        R(x,18-j,2,1,j>11?'#fffae558':j>6?'#fff5dc9a':'#fffdf0cd');
      }break;
    case 'lantern':
      for(let j=9;j>0;j--)E(12,10,j,j,'#ffbd4328');
      P([[6,4],[18,4],[16,15],[8,15]],red);R(8,5,9,7,'#ff9843');R(10,6,5,6,ivory);
      R(9,13,7,1,gold);L(12,15,12+s*2,19,gold);D(12+s,11+c,'#ffd31c');break;
    case 'satellite':
      for(const x of [2,15]){R(x,7,8,6,blue);for(let j=1;j<8;j+=3)R(x+j,7,1,6,navy);R(x,9,8,1,navy);}
      R(10,6,5,8,ivory);R(10,11,5,2,gold);L(12,6,14,2,ivory);if(i<3)E(14,2,1,1,red);
      L(9,15,15,15,ivory);D(12,16,blue);break;
    case 'comet':
      for(let j=0;j<8;j++){R(12-j,9+j*.55,1,1,gold);R(11-j,11+j*.55,1,1,'#fffccdb3');}
      E(14,9,3,3,'#fff598');R(13,3,2,12,ivory);R(8,8,12,2,ivory);
      D(7,6+2*c,ivory);R(20,10+2*s,2,2,gold);break;
  }
}
module.exports={draw};
