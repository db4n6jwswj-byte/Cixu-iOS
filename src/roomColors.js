'use strict';
const {mix}=require('./appearance');

// Every exercise has its paper and its ink, by day and by night. The picture
// one taps to get there has the same ones, so nothing jumps on the way in.
// [paper at the top, paper at the bottom, ink, muted, accent]
/** @type {Record<string,string[][]>} */
const inks={
  match:[['#e5edff','#d5e0fb','#15234c','#435882','#334e9f'],['#101934','#151f40','#f0f6ff','#b3c5eb','#ffd499']],
  letters:[['#fbf3df','#f6e6c5','#172f42','#66523f','#a82c18'],['#282d37','#302f37','#ffedc9','#d5bea6','#ff9b7d']],
  radio:[['#fff1d3','#ffe3b8','#211f1c','#674c3d','#a53912'],['#282026','#33242a','#fff1d7','#dbbca3','#ffac77']],
  choice:[['#eaf2ff','#c9deff','#12305c','#3d5680','#1550b8'],['#15233f','#1f365f','#e8f1ff','#b7caea','#8fbdff']],
  pairs:[['#fff1e4','#ffd9bd','#51210f','#79492f','#a63a0e'],['#2e1c19','#4a2a21','#ffece0','#e4c0ad','#ffa77f']],
  listen:[['#e6f9f0','#bfead9','#0b3b32','#356053','#046048'],['#102a25','#184338','#e2fbf1','#aed3c5','#73dcb8']],
  phonetic:[['#fff8df','#ffe5a3','#452f03','#6a5322','#7d4e00'],['#2b2413','#4a3a18','#fff4d2','#dccb9d','#ffcd5c']],
  shadow:[['#f3efff','#dacfff','#2b1f63','#56498a','#5434bb'],['#211c42','#352a68','#f0ebff','#c7bdea','#beaaff']],
  days:[['#efe6d5','#e5dac4','#202e36','#4f5c5a','#9b3a27'],['#1f2934','#26323f','#fffaed','#c9d3da','#ffb193']],
  walk:[['#e4f2ea','#f6f5e9','#0f322c','#435f57','#086652'],['#122b42','#162f35','#eff7e9','#b3cdc6','#a7e5c1']],
};
// What moves in the radio is brighter than its text may be.
const flares={radio:['#ea4814','#ff804b']};
const rooms={};
function roomColors(mode,dark) {
  const key=mode+dark;
  if (!rooms[key]) {
    const [top,low,ink,muted,accent]=inks[mode][dark?1:0], paper=mix(top,low,.5);
    rooms[key]={high:top,low,paper,veil:paper,ink,muted,accent,panel:mix(paper,'#ffffff',dark?.05:.35),
      flare:flares[mode]?.[dark?1:0]||accent,raised:mix(paper,'#ffffff',dark?.15:.8),buttonInk:dark?mix(top,'#000000',.35):'#ffffff'};
  }
  return rooms[key];
}
module.exports={inks,roomColors};
