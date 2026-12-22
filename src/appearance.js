'use strict';
const {normalizedMode}=require('./feedbackPolicy');

const wallpaperNames=Object.freeze({ice:'冰蓝',tide:'潮汐',dawn:'朝霞',frost:'雪岭',iris:'流光'});

// Keep appearance preferences independent from icon names and the study store.
function readAppearance(input) {
  const v=input||{};
  return {
    wallpaper:typeof v.wallpaper==='string'&&Object.hasOwn(wallpaperNames,v.wallpaper)?v.wallpaper:'ice',
    scheme:['light','dark','auto'].includes(v.scheme)?v.scheme:'auto',
    haptics:normalizedMode(v.haptics),
    speak:v.speak===true,
    voice:['alba','us','gb'].includes(v.voice)?v.voice:'alba',
  };
}

const light={
  paper:'#f1f6fb',ink:'#102137',muted:'#435871',accent:'#065bc2',buttonInk:'#ffffff',
  soft:'#18467912',subtle:'#1d4b7c26',
};
const dark={
  paper:'#222e3e',ink:'#f4f9ff',muted:'#c0d0e4',accent:'#8acbff',buttonInk:'#082641',
  soft:'#d5edff1d',subtle:'#cee5ff38',
};
module.exports={readAppearance,wallpaperNames,palette:isDark=>isDark?dark:light};
