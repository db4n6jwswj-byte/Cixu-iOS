'use strict';

// Keep palette colours opaque. Alpha belongs to each individual surface,
// never the text, and is applied only once when the material is drawn.
const hex=n=>Math.round(n).toString(16).padStart(2,'0');
const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
function blend(a,b,t){
  const target=rgb(b);
  return '#'+rgb(a).map((v,i)=>hex(v+(target[i]-v)*t)).join('');
}
const alpha=(color,opacity)=>color.slice(0,7)+hex(Math.min(1,Math.max(0,opacity))*255);
function luminance(color){
  const [r,g,b]=rgb(color).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b){
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
function legible(ink,paper,target=4.5){
  if(contrast(ink,paper)>=target)return ink;
  const end=contrast('#ffffff',paper)>contrast('#000000',paper)?'#ffffff':'#000000';
  for(let i=1;i<20;i++){
    const adjusted=blend(ink,end,i/20);
    if(contrast(adjusted,paper)>=target)return adjusted;
  }
  return end;
}
function panelPalette(t,reflection){
  const {dark,paper,accent}=t;
  const themed=!!(t.scene||t.festival);
  const light=dark?blend(accent,'#ffffff',.24):'#ffffff';
  const hue=themed?accent:reflection;
  const panel=themed?paper:blend(t.panel,hue,dark?.11:.08);
  const surface=amount=>blend(panel,light,amount);
  return {
    reflection:hue,panel,
    card:t.scene?.walk?t.card:surface(dark?.085:.60),
    panelCard:t.scene?.walk?t.panelCard:surface(dark?.115:.68),
    raised:t.scene?.walk?t.raised:surface(dark?.135:.79),
  };
}

// The browser and older iOS compositors use a coloured backing with blur.
// The system glass already supplies most of its own diffuse illumination.
const tones={
  // backing, glass tint, fallback blur intensity, web blur radius
  lens:   [.43,.17,48,13],
  dock:   [.57,.24,60,19],
  control:[.61,.24,56,16],
  field:  [.69,.30,64,21],
  popup:  [.91,.53,84,32],
  action: [.94,.79,60,19],
};
function glassRecipe(t,tone='control',tint){
  const [opacity,dye,blur,radius]=tones[tone]||tones.control;
  const surface=tone==='popup'?t.raised:tone==='lens'?blend(t.panelCard,t.accent,t.dark?.17:.085):t.panelCard;
  const color=(tint||surface).slice(0,7);
  return {color,back:alpha(color,opacity),native:alpha(color,dye),blur,radius};
}

// Opaque keys keep the text independent of the animated scene underneath.
// The lower two points use a second ink, never a drop shadow or blur.
function pixelColors(t,tone='control',tint){
  const primary=tone==='action';
  const selected=tone==='selection';
  const original=tint||t.accent;
  // Blend into the existing, neutral theme ink instead of making an entirely
  // different colour scheme. Keep every band behind text at AA contrast.
  const base=primary?blend(original,t.dark?t.panelCard:t.ink,t.dark?.12:.18):selected?
    blend(t.panelCard,original,t.dark?.13:.14):blend(t.panelCard,original,t.dark?.075:.048);
  const foreground=primary?t.buttonInk:selected?original:t.ink;
  const face=legible(base,foreground,5.0);
  const high=legible(blend(face,'#ffffff',primary?.065:.034),foreground,4.5);
  const gleam=legible(blend(face,'#ffffff',primary?.21:.13),foreground,4.5);
  const shade=legible(blend(face,'#090d16',primary?.056:.032),foreground,4.5);
  return {face,high,gleam,shade,edge:blend(face,'#090d16',primary?(t.dark?.16:.14):t.dark?.13:.075)};
}

// The illustration retains its local colour. The room and its controls
// borrow just a little of it, even when the four objects are very different.
const modes=[['#1755b0','#9ac7ff'],['#9e3e18','#ffbb92'],['#00675d','#76e2d1'],['#6340ae','#d5bbff']];
function studioColors(t,i){
  const {accent,dark,buttonInk,panel,ink}=t;
  const themed=t.festival||t.scene;
  const local=(modes[i]||modes[0])[dark?1:0];
  const candidate=blend(accent,local,themed?.15:.43);
  const action=legible(candidate,buttonInk,5.4);
  return {action,letter:legible(blend(candidate,ink,.23),panel,6),
    glow:blend(t.reflection||accent,local,themed?.17:.48)};
}
module.exports={blend,alpha,panelPalette,glassRecipe,pixelColors,studioColors,contrast,legible};
