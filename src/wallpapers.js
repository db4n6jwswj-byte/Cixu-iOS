import {wallpaperNames} from './appearance';

// Static imports make the entire collection available offline in OTA builds.
// The reflected hue is confined to the wallpaper, never applied to controls.
const artwork={
  ice:{source:null,light:'#afccfb',dark:'#416398'},
  tide:{source:require('../assets/wallpapers/tide.webp'),light:'#80dacc',dark:'#226967'},
  dawn:{source:require('../assets/wallpapers/dawn.webp'),light:'#ffc2a6',dark:'#935574'},
  frost:{source:require('../assets/wallpapers/frost.webp'),light:'#a9bffb',dark:'#415791'},
  iris:{source:require('../assets/wallpapers/iris.webp'),light:'#ceb2ff',dark:'#795893'},
};

export const wallpapers=Object.entries(wallpaperNames).map(([id,title])=>({id,title,...artwork[id]}));
export const getWallpaper=id=>wallpapers.find(item=>item.id===id)||wallpapers[0];
