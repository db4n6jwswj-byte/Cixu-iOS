'use strict';
// Small, quiet rising fifth. Construct PCM only on the first requested cue.
let wave;
function completionWave(){
  if(wave)return wave;
  const rate=24000,count=Math.round(rate*.315);
  const data=new Uint8Array(44+2*count),view=new DataView(data.buffer);
  const ascii=(pos,text)=>[...text].forEach((c,i)=>data[pos+i]=c.charCodeAt(0));
  const u32=(pos,value)=>view.setUint32(pos,value,true);
  const u16=(pos,value)=>view.setUint16(pos,value,true);
  ascii(0,'RIFF');u32(4,data.length-8);ascii(8,'WAVEfmt ');
  u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);
  ascii(36,'data');u32(40,count*2);
  function note(t,hz){
    if(t<=0)return 0;
    const x=t*hz*2*Math.PI;
    return (1-Math.exp(-t*235))*Math.exp(-t*19)*(Math.sin(x)+.11*Math.sin(2*x));
  }
  for(let i=0;i<count;i++){
    const t=i/rate,tail=Math.min(1,(count-1-i)/(rate*.025));
    const value=(note(t,523.25)+.67*note(t-.075,784))*tail;
    view.setInt16(44+2*i,Math.round(value*5250),true);
  }
  return wave=data;
}
module.exports={completionWave};
