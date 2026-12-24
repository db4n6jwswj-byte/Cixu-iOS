'use strict';
const {normalizedMode}=require('./feedbackPolicy');
const {festivals}=require('./festivalPolicy');

const wallpaperNames=Object.freeze({
  ice:'冰蓝',tide:'潮汐',dawn:'朝霞',frost:'雪岭',iris:'流光',
  rail:'海列车',nook:'秋日书屋',whale:'星海鲸',cape:'灯塔',folio:'蓝晒',
});

// Keep appearance preferences independent from icon names and the study store.
function readAppearance(input) {
  const v=input||{};
  return {
    wallpaper:typeof v.wallpaper==='string'&&Object.hasOwn(wallpaperNames,v.wallpaper)?v.wallpaper:'ice',
    scheme:['light','dark','auto'].includes(v.scheme)?v.scheme:'auto',
    haptics:normalizedMode(v.haptics),
    speak:v.speak===true,
    chime:v.chime===true,
    festive:v.festive!==false,
    voice:['alba','us','gb'].includes(v.voice)?v.voice:'alba',
  };
}

// Every wallpaper brings its colours: green water, a red dawn, a violet ribbon.
// First by day, then at night. They are chosen on the pictures themselves
// (scripts/build-wallpapers.py), so text can be read on any part of them. The
// veil is what lies between the text of the home page and its picture. It has
// the tone of the soft picture, so the pages look like one place.
const themes={
  ice:[{veil:'#e0eaff',paper:'#e4eef9',panel:'#ebf4fc',raised:'#fafdff',ink:'#0f1d2b',muted:'#405061',accent:'#0058ba',buttonInk:'#ffffff'},
    {veil:'#0c1a38',paper:'#1c2937',panel:'#253341',raised:'#3b4958',ink:'#f5faff',muted:'#c6d4e4',accent:'#8bceff',buttonInk:'#0f2336'}],
  tide:[{veil:'#e1fbec',paper:'#e3f1eb',panel:'#eaf5f1',raised:'#fafdfc',ink:'#0b201a',muted:'#3e544c',accent:'#006b4a',buttonInk:'#ffffff'},
    {veil:'#183a2c',paper:'#192c26',panel:'#233630',raised:'#394d46',ink:'#f4fbf8',muted:'#c4d8d1',accent:'#7edcb6',buttonInk:'#0a281f'}],
  dawn:[{veil:'#ffe4e1',paper:'#f6eae8',panel:'#faf0ee',raised:'#fffcfb',ink:'#261715',muted:'#5c4947',accent:'#ad2529',buttonInk:'#ffffff'},
    {veil:'#43242a',paper:'#322321',panel:'#3d2d2b',raised:'#544341',ink:'#fef7f7',muted:'#dfcecb',accent:'#ffada5',buttonInk:'#301b19'}],
  frost:[{veil:'#e0ebfd',paper:'#e8ecf9',panel:'#eff2fc',raised:'#fbfcff',ink:'#161b2b',muted:'#484e61',accent:'#3551bb',buttonInk:'#ffffff'},
    {veil:'#21314d',paper:'#222736',panel:'#2c3141',raised:'#424758',ink:'#f7f9ff',muted:'#ccd2e4',accent:'#afc4ff',buttonInk:'#1b2036'}],
  iris:[{veil:'#efe3fd',paper:'#efeaf6',panel:'#f4f0fa',raised:'#fdfcff',ink:'#1f1827',muted:'#524a5c',accent:'#7339bd',buttonInk:'#ffffff'},
    {veil:'#372746',paper:'#2b2433',panel:'#352e3d',raised:'#4b4454',ink:'#faf8fd',muted:'#d6cfdf',accent:'#d5b4ff',buttonInk:'#261d31'}],
  rail:[{veil:'#daf6f8',paper:'#e2f2f5',panel:'#eaf7fa',raised:'#f9feff',ink:'#082331',muted:'#304e59',accent:'#00536a',buttonInk:'#ffffff'},
    {veil:'#103344',paper:'#142b36',panel:'#1e3642',raised:'#334d59',ink:'#f1fcff',muted:'#bfd9e2',accent:'#6de3f2',buttonInk:'#072834'}],
  nook:[{veil:'#ffeed5',paper:'#faf0e2',panel:'#fff5e9',raised:'#fffcf7',ink:'#2b190f',muted:'#594430',accent:'#803708',buttonInk:'#ffffff'},
    {veil:'#41291b',paper:'#30251d',panel:'#3b3026',raised:'#534436',ink:'#fff9ef',muted:'#e4d0b9',accent:'#ffc181',buttonInk:'#331c0c'}],
  whale:[{veil:'#eae6ff',paper:'#edecfc',panel:'#f2f1ff',raised:'#fcfbff',ink:'#171632',muted:'#454161',accent:'#4331a3',buttonInk:'#ffffff'},
    {veil:'#232044',paper:'#22203b',panel:'#2e2b47',raised:'#44405c',ink:'#faf8ff',muted:'#d2cfed',accent:'#c2baff',buttonInk:'#201a42'}],
  cape:[{veil:'#dff2f3',paper:'#e0f1f2',panel:'#eaf6f7',raised:'#fafefe',ink:'#0d2c36',muted:'#3a555f',accent:'#006471',buttonInk:'#ffffff'},
    {veil:'#14243f',paper:'#17263b',panel:'#213147',raised:'#37475e',ink:'#fff8ea',muted:'#c3d3e2',accent:'#ffd38c',buttonInk:'#33240c'}],
  folio:[{veil:'#dcecfa',paper:'#e2eff9',panel:'#ebf4fb',raised:'#fafdff',ink:'#102f50',muted:'#3f586f',accent:'#155799',buttonInk:'#ffffff'},
    {veil:'#0f3150',paper:'#122f45',panel:'#1c3a52',raised:'#33506a',ink:'#eaf9fa',muted:'#bdd5e5',accent:'#8fdedc',buttonInk:'#0c2c3a'}],
};
function mix(from,to,amount) {
  const part=(color,i)=>parseInt(color.slice(i,i+2),16);
  return '#'+[1,3,5].map(i=>Math.round(part(from,i)+(part(to,i)-part(from,i))*amount).toString(16).padStart(2,'0')).join('');
}
// A festival brings the same set of colours with its picture for a few days.
const festive=Object.fromEntries(festivals.map(({id,light,dark})=>[id,[light,dark].map((colors,night)=>{
  const {paper,ink,muted,accent,buttonInk}=colors;
  return {veil:paper,paper,panel:mix(paper,'#ffffff',night?.05:.35),raised:mix(paper,'#ffffff',night?.15:.8),ink,muted,accent,buttonInk};
})]));
// Behind all text there is the picture, softened. A card is a clear sheet of
// glass on it: lighter than the page, with the colours of the picture in it. A
// panel over the page has the picture again, so the text of the page never
// shows through. What is raised above everything for a moment works the same.
const glass=[
  {card:'#ffffff99',panelCard:'#ffffffa8',soft:'12',subtle:'26',line:'1f',pressed:'14',shadow:['2e','1f']},
  {card:'#e6ecff1b',panelCard:'#e6ecff20',soft:'1b',subtle:'36',line:'1f',pressed:'22',shadow:['7a','5c']},
];
// What follows from a set of colours.
function dress(colors,dark,solid=false) {
  const {card,panelCard,shadow,...lines}=glass[dark?1:0], shade=dark?'#000000':colors.ink;
  return {...colors,
    // Reduce Transparency: the same steps without a picture behind them.
    card:solid?(dark?colors.panel:'#ffffff'):card,panelCard:solid?(dark?colors.raised:'#ffffff'):panelCard,
    ...Object.fromEntries(Object.entries(lines).map(([name,alpha])=>[name,colors.ink+alpha])),
    shadow:'0 10px 30px '+shade+shadow[0]+',0 1px 4px '+shade+shadow[1]};
}
const cache=new Map();
function palette(dark,wallpaper='ice',solid=false) {
  const all=Object.hasOwn(festive,wallpaper)?festive:themes;
  const id=Object.hasOwn(all,wallpaper)?wallpaper:'ice', key=id+dark+solid;
  if (!cache.has(key)) cache.set(key,dress(all[id][dark?1:0],dark,solid));
  return cache.get(key);
}
module.exports={readAppearance,wallpaperNames,palette,dress,mix};
