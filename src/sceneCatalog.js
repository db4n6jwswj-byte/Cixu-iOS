'use strict';
// Keep these ids independent of the wallpaper and the seasonal calendar.
const scenes=[
  {id:'verdantia',title:'绿茵地',walk:true,code:'VERDANTIA',detail:'在麦田、瀑布和高架列车之间，漫游五处街景，读十五个词。',
    light:['#F6F5E9','#0F322C','#086652','#435F57','#9FCEAE'],dark:['#162F35','#EFF7E9','#A7E5C1','#B3CDC6','#407D86']},
  {id:'radio',title:'词频电台',action:'打开电台',code:'FM  /  01',detail:'拨动频段选词。关掉字幕盲听，或让例句跟着单词一起播放。',
    light:['#fff3df','#392616','#a23917','#765033','#ffc380'],dark:['#282026','#fff1d7','#ffac77','#ecc2a1','#a34b36']},
  {id:'stars',title:'星轨观测站',action:'开始连星',code:'OBS  /  02',detail:'把英文和中文连在一起。每找到一对，夜空就多一段星轨。',
    light:['#eef2ff','#1b2152','#4942a9','#505d87','#9ca2fa'],dark:['#1c233d','#f5f4ff','#b7bcff','#c1c8ea','#54599a']},
  {id:'press',title:'活字工坊',action:'排一版字',code:'TYPE  /  03',detail:'听读音、看词义，逐字排版。拼错的词可以单独再印一版。',
    light:['#faf2df','#242f3a','#a33229','#63544e','#ffb690'],dark:['#282a33','#fff0ce','#ff9882','#dbcab5','#835443']},
  {id:'cape',title:'灯塔慢邮',code:'CAPE  /  04',detail:'一座守着浅滩的灯塔。白天有白帆，夜里有灯塔投向海面的光。',
    light:['#fff1e1','#153a4a','#006471','#43616b','#efb28a'],dark:['#172d42','#fff3d9','#ffd38c','#b7d1e0','#235879']},
  {id:'folio',title:'蓝晒植物志',code:'FOLIO  /  05',detail:'把叶片、花序和细小的脉络留在感光纸上。夜里换成深蓝底片。',
    light:['#ecf6f5','#102f50','#155799','#405c73','#7ccdd4'],dark:['#162e48','#eaf9fa','#8fdedc','#b2cbdf','#226e82']},
];
const sceneById=id=>scenes.find(s=>s.id===id);
function scenePalette(scene,dark){
  const [paper,ink,accent,muted,glow]=scene[dark?'dark':'light'];
  return {paper,panel:paper,ink,accent,muted,glow,
    ...(scene.walk?{card:dark?'#25434A':'#FCFCF4',panelCard:dark?'#29484B':'#FDFCF5',raised:dark?'#335257':'#FFFFFA'}:{}),
    buttonInk:dark?'#161d2d':'#ffffff',line:ink+'21',pressed:accent+'19',soft:accent+'12',subtle:accent+'26'};
}
module.exports={scenes,sceneById,scenePalette};
