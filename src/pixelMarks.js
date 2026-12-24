'use strict';

// A 16-cell grid for small functional signs. Run-length paths keep the cost
// to one shape per ink, including in a scrolling list. 2 is reflected light.
function draw(paint){
  const cells=Array.from({length:16},()=>new Uint8Array(16));
  const r=(x,y,w=1,h=1,c=1)=>{for(let j=y;j<y+h;j++)cells[j].fill(c,x,x+w);};
  const line=(x,y,u,v,n=1,c=1)=>{
    const length=Math.max(Math.abs(x-u),Math.abs(y-v),1);
    for(let i=0;i<=length;i++)r(Math.round(x+(u-x)*i/length),Math.round(y+(v-y)*i/length),n,n,c);
  };
  const disk=(x,y,d,inside=0,c=1)=>{
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const z=(i-x)**2+(j-y)**2;
      if(z<=d*d&&z>=inside*inside)r(i,j,1,1,c);
    }
  };
  paint(r,line,disk);
  return [1,2].map(c=>{
    let d='';
    for(let y=0;y<16;y++){
      for(let x=0;x<16;){
        if(cells[y][x]!==c){x++;continue;}
        const a=x;
        while(cells[y][x]===c)x++;
        d+='M'+a+' '+y+'H'+x+'v1H'+a+'Z';
      }
    }
    return d;
  });
}
const shapes={
  magnifyingglass:(r,l,d)=>{d(6,6,5.8,3.9);l(10,10,14,14,2);l(10,11,13,14,2);l(4,5,5,4,1,2);},
  plus:r=>{r(7,1,2,14);r(1,7,14,2);},
  xmark:(r,l)=>{l(2,2,12,12,2);l(2,12,12,2,2);},
  checkmark:(r,l)=>{l(1,8,5,12,2);l(5,12,13,3,2);},
  'chevron.right':(r,l)=>{l(4,1,10,7,2);l(4,13,10,7,2);},
  'chevron.left':(r,l)=>{l(10,1,4,7,2);l(10,13,4,7,2);},
  'chevron.down':(r,l)=>{l(1,4,7,10,2);l(13,4,7,10,2);},
  'chevron.up':(r,l)=>{l(1,10,7,4,2);l(13,10,7,4,2);},
  'arrow.right':(r,l)=>{r(1,7,13,2);l(8,2,13,7,2);l(8,12,13,7,2);},
  'arrow.up.right':(r,l)=>{r(5,2,9,2);r(12,2,2,9);l(2,12,12,2,2);},
  'arrow.up.left':(r,l)=>{r(2,2,9,2);r(2,2,2,9);l(12,12,2,2,2);},
  'arrow.counterclockwise':(r,l,d)=>{d(8,8,6.6,4.8);r(0,0,6,11,0);r(1,6,7,2);r(1,1,2,6);l(2,6,6,2,2);},
  'arrow.uturn.backward':(r,l)=>{l(5,1,1,5,2);l(5,9,1,5,2);r(3,5,9,2);l(11,5,13,7,2);r(13,8,2,5);r(12,13,2,1);},
  ellipsis:r=>{for(let i=1;i<15;i+=5)r(i,7,3,3);},
  play:r=>{for(let i=0;i<6;i++)r(3+2*i,2+i,2,12-i*2);},
  pause:r=>{r(3,2,4,12);r(9,2,4,12);},
  stop:r=>r(2,2,12,12),
  'speaker.wave.2':(r,l)=>{r(0,6,4,4);l(3,6,7,2);l(3,9,7,13);r(7,2,2,12);r(10,6,1,4);r(11,7,1,2);
    r(14,5,1,6);l(12,3,14,5);l(12,12,14,10);r(3,7,4,2,2);},
  waveform:r=>{[4,10,6,14,8,12,4,6].forEach((h,i)=>r(i*2,8-h/2,1,h));},
  book:r=>{r(0,2,2,11);r(14,2,2,11);r(7,4,2,11);
    for(let x of [1,10]){r(x,2,5);r(x,12,5);r(x+1,5,4,1,2);r(x+1,7,3,1,2);}
    r(6,3,4);r(5,13,6);},
  'book.closed':r=>{r(3,1,11,2);r(2,2,2,12);r(12,1,2,11);r(3,11,11);r(3,13,11,2);
    r(5,4,1,6,2);r(9,2,2,5);r(13,12,1,1,2);},
  'books.vertical':(r,l)=>{r(1,2,3,12);r(5,1,3,13);l(9,3,12,11,3);r(1,4,3,1,2);r(5,11,3,1,2);},
  'rectangle.stack':r=>{r(4,1,8);r(2,3,12);r(1,5,14,2);r(1,6,2,8);r(13,6,2,8);r(2,13,12,2);r(4,8,3,1,2);},
  'chart.bar':r=>{[6,10,13].forEach((h,i)=>{r(1+i*5,15-h,4,h);r(1+i*5,15-h,4,1,2);});},
  gearshape:(r,l,d)=>{d(7.5,7.5,6.5,3.8);d(7.5,7.5,2,0,2);
    r(6,0,4,3);r(6,13,4,3);r(0,6,3,4);r(13,6,3,4);for(const x of [2,11])for(const y of [2,11])r(x,y,3,3);},
  scope:(r,l,d)=>{d(7.5,7.5,6,4.9);d(7.5,7.5,2.5);r(0,7,4,2);r(12,7,4,2);r(7,0,2,4);r(7,12,2,4);},
  paintpalette:(r,l,d)=>{d(7.5,7.5,7.4);d(11,12,3.4,0,0);r(3,6,2,2,0);r(6,3,2,2,0);r(10,4,2,2,0);
    r(5,10,2,2,0);r(13,7,2,1,2);},
  pin:(r,l)=>{r(3,1,10,2);r(4,3,2,5);r(10,3,2,5);r(3,8,10);r(2,9,12,2);r(7,11,2,4);r(7,15);},
  'pin.fill':r=>{r(3,1,10,2);r(4,3,8,5);r(3,8,10);r(2,9,12,2);r(7,11,2,4);r(7,15);r(5,3,2,3,2);},
  'info.circle':(r,l,d)=>{d(7.5,7.5,7.3,6.1);r(7,3,2,2);r(6,7,3,1);r(7,7,2,5);r(6,11,4);},
  'questionmark.circle':(r,l,d)=>{d(7.5,7.5,7.3,6.1);r(5,5,2,2);r(6,4,4);r(9,5,2,3);r(7,8,3);r(7,9,2);r(7,11,2,2);},
  pencil:(r,l)=>{l(2,10,10,2,4);l(4,11,10,5,1,2);r(1,13,3,2);r(12,1,2,2);},
  'doc.text':r=>{r(2,1,9,2);r(2,1,2,14);r(2,13,12,2);r(12,4,2,10);r(10,2,2,3);r(5,6,6);r(5,8,5);r(5,10,3);},
  'square.and.arrow.up':(r,l)=>{r(1,7,2,8);r(13,7,2,8);r(2,13,12,2);l(3,5,7,1,2);l(7,1,11,5,2);r(7,2,2,9);},
  'arrow.down.doc':(r,l)=>{r(1,13,14,2);l(2,5,7,10,2);l(7,10,12,5,2);r(7,1,2,9);},
  calendar:r=>{r(1,2,14,4);r(1,6,2,9);r(13,6,2,9);r(3,13,10,2);r(4,0,2,2);r(10,0,2,2);r(5,8,2,2);r(9,8,2,2);r(4,3,2,1,0);r(10,3,2,1,0);},
  sparkles:r=>{r(9,3,2,12);r(4,8,12,2);r(7,6,6,6);r(9,6,2,6,2);r(2,1,2,5);r(1,2,4,2);r(3,12,1,3);r(2,13,3);},
  'photo.on.rectangle':(r,l)=>{r(0,1,12,2);r(0,1,2,9);r(3,4,13,2);r(3,4,2,11);r(14,4,2,11);r(3,13,13,2);
    r(10,7,2,2);l(5,12,8,9);l(8,9,11,12);r(6,11,7,2,2);r(8,9);r(7,10,2);r(6,11);r(10,11);},
  'square.grid.2x2':r=>{for(const x of [1,9])for(const y of [1,9]){r(x,y,6,6);r(x+2,y+2,2,2,0);}},
  bell:r=>{r(7,1,2,2);r(5,3,6);r(4,4,8,2);r(3,6,10,5);r(2,10,12,2);r(1,12,14);r(6,14,4);r(5,5,1,4,2);},
  'circle.lefthalf.filled':(r,l,d)=>{d(7.5,7.5,7.1);r(8,0,8,16,0);d(7.5,7.5,7.1,5.9);},
  app:r=>{for(const x of [1,9])for(const y of [1,9]){r(x+1,y,4,6);r(x,y+1,6,4);}},
  'hand.tap':(r,l)=>{r(6,3,2,10);r(8,7,3,7);r(11,8,3,5);r(7,13,6,2);l(2,9,6,13,2);r(2,4,2);r(10,4,2);r(6,0,2);},
  trash:r=>{r(1,3,14,2);r(5,1,6,2);r(3,5,10,10);r(5,6,2,7,0);r(9,6,2,7,0);},
  mail:(r,l)=>{r(1,3,14,2);r(1,12,14,2);r(0,4,2,9);r(14,4,2,9);l(2,4,7,9);l(8,9,13,4);
    l(2,12,5,9);l(13,12,10,9);r(10,1,4,4,2);},
  stars:(r,l)=>{l(2,5,6,8);l(6,8,11,2);l(6,8,13,11);l(6,8,4,13);l(4,13,13,11);
    for(const [x,y] of [[2,5],[6,8],[11,2],[4,13],[13,11]])r(x-1,y-1,3,3);},
  link:(r,l)=>{for(const [x,y] of [[1,7],[7,1]]){r(x+1,y,6,2);r(x,y+1,2,6);r(x+6,y+1,2,6);r(x+1,y+6,6,2);}
    r(5,5,6,6,0);l(5,9,9,5,2);},
  disc:(r,l,d)=>{d(7.5,7.5,7.5,6);d(7.5,7.5,4.8,3.9,2);d(7.5,7.5,2);l(4,6,6,4);l(9,11,11,9);},
};
const aliases={'checkmark.circle':'checkmark','xmark.circle':'xmark','plus.circle':'plus',
  'arrow.down.circle':'arrow.down.doc','arrow.clockwise':'arrow.counterclockwise',
  'arrow.triangle.2.circlepath':'arrow.counterclockwise','square.and.arrow.down':'arrow.down.doc',
  'square.and.pencil':'pencil','point.3.connected.trianglepath.dotted':'stars','chart.xyaxis.line':'waveform'};
const marks=Object.fromEntries(Object.entries(shapes).map(([name,paint])=>[name,draw(paint)]));
function pixelMark(name){
  const key=String(name).replace(/\.fill$/,'');
  return marks[name]||marks[key]||marks[aliases[key]];
}
module.exports={marks,pixelMark};
