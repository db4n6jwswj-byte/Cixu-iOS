'use strict';

const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
const hex=n=>Math.round(n).toString(16).padStart(2,'0');
function blend(a,b,t) {
  const target=rgb(b);
  return '#'+rgb(a).map((v,i)=>hex(v+(target[i]-v)*t)).join('');
}
function luminance(color) {
  const [r,g,b]=rgb(color).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b) {
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
function legible(ink,paper,target=4.5) {
  if (contrast(ink,paper)>=target) return ink;
  const end=contrast('#ffffff',paper)>contrast('#000000',paper)?'#ffffff':'#000000';
  for (let i=1;i<20;i++) {
    const adjusted=blend(ink,end,i/20);
    if (contrast(adjusted,paper)>=target) return adjusted;
  }
  return end;
}
// A key is solid, so its text does not depend on the picture behind it. The
// side below is a second ink of the same colour, never a shadow.
function pixelColors(t,tone='control',tint=undefined) {
  const primary=tone==='action';
  const base=primary?tint||t.accent:blend(t.raised,t.accent,t.dark?.12:.1);
  const face=legible(base,primary?t.buttonInk:t.ink,4.5);
  return {face,edge:blend(face,'#090d16',primary?(t.dark?.22:.19):t.dark?.25:.13)};
}
module.exports={blend,contrast,legible,pixelColors};
