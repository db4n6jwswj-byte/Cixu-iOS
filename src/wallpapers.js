import {wallpaperNames} from './appearance';

// The home page uses tall artwork. Text pages use soft day and night versions.
// Static imports keep all three available offline.
const artwork={
  ice:{tall:[require('../assets/wallpapers/ice-tall.webp'),require('../assets/wallpapers/ice-tall-night.webp')],
    soft:[require('../assets/wallpapers/ice-day.webp'),require('../assets/wallpapers/ice-night.webp')]},
  tide:{tall:[require('../assets/wallpapers/tide-tall.webp')],
    soft:[require('../assets/wallpapers/tide-day.webp'),require('../assets/wallpapers/tide-night.webp')]},
  dawn:{tall:[require('../assets/wallpapers/dawn-tall.webp')],
    soft:[require('../assets/wallpapers/dawn-day.webp'),require('../assets/wallpapers/dawn-night.webp')]},
  frost:{tall:[require('../assets/wallpapers/frost-tall.webp')],
    soft:[require('../assets/wallpapers/frost-day.webp'),require('../assets/wallpapers/frost-night.webp')]},
  iris:{tall:[require('../assets/wallpapers/iris-tall.webp')],
    soft:[require('../assets/wallpapers/iris-day.webp'),require('../assets/wallpapers/iris-night.webp')]},
  rail:{tall:[require('../assets/wallpapers/rail-tall.webp')],
    soft:[require('../assets/wallpapers/rail-day.webp'),require('../assets/wallpapers/rail-night.webp')]},
  nook:{tall:[require('../assets/wallpapers/nook-tall.webp')],
    soft:[require('../assets/wallpapers/nook-day.webp'),require('../assets/wallpapers/nook-night.webp')]},
  whale:{tall:[require('../assets/wallpapers/whale-tall.webp')],
    soft:[require('../assets/wallpapers/whale-day.webp'),require('../assets/wallpapers/whale-night.webp')]},
  cape:{tall:[require('../assets/wallpapers/cape-tall.webp'),require('../assets/wallpapers/cape-tall-night.webp')],
    soft:[require('../assets/wallpapers/cape-day.webp'),require('../assets/wallpapers/cape-night.webp')]},
  folio:{tall:[require('../assets/wallpapers/folio-tall.webp'),require('../assets/wallpapers/folio-tall-night.webp')],
    soft:[require('../assets/wallpapers/folio-day.webp'),require('../assets/wallpapers/folio-night.webp')]},
};
// Each festival has a drawing for the day and one for the night. In three of
// them a part moves, so there is another one without that part.
const seasons={
  newyear:{full:[require('../assets/festivals/newyear-day.png'),require('../assets/festivals/newyear-night.png')],
    soft:[require('../assets/festivals/newyear-soft-day.webp'),require('../assets/festivals/newyear-soft-night.webp')]},
  laba:{full:[require('../assets/festivals/laba-day.png'),require('../assets/festivals/laba-night.png')],
    soft:[require('../assets/festivals/laba-soft-day.webp'),require('../assets/festivals/laba-soft-night.webp')]},
  kitchen:{full:[require('../assets/festivals/kitchen-day.png'),require('../assets/festivals/kitchen-night.png')],
    soft:[require('../assets/festivals/kitchen-soft-day.webp'),require('../assets/festivals/kitchen-soft-night.webp')]},
  eve:{full:[require('../assets/festivals/eve-day.png'),require('../assets/festivals/eve-night.png')],
    soft:[require('../assets/festivals/eve-soft-day.webp'),require('../assets/festivals/eve-soft-night.webp')]},
  spring:{full:[require('../assets/festivals/spring-day.png'),require('../assets/festivals/spring-night.png')],
    soft:[require('../assets/festivals/spring-soft-day.webp'),require('../assets/festivals/spring-soft-night.webp')]},
  lantern:{full:[require('../assets/festivals/lantern-day.png'),require('../assets/festivals/lantern-night.png')],
    soft:[require('../assets/festivals/lantern-soft-day.webp'),require('../assets/festivals/lantern-soft-night.webp')]},
  qingming:{full:[require('../assets/festivals/qingming-day.png'),require('../assets/festivals/qingming-night.png')],
    soft:[require('../assets/festivals/qingming-soft-day.webp'),require('../assets/festivals/qingming-soft-night.webp')]},
  dragon:{full:[require('../assets/festivals/river-day.png'),require('../assets/festivals/river-night.png')],
    soft:[require('../assets/festivals/river-soft-day.webp'),require('../assets/festivals/river-soft-night.webp')],
    live:[require('../assets/festivals/live/river-day.png'),require('../assets/festivals/live/river-night.png')]},
  qixi:{full:[require('../assets/festivals/qixi-day.png'),require('../assets/festivals/qixi-night.png')],
    soft:[require('../assets/festivals/qixi-soft-day.webp'),require('../assets/festivals/qixi-soft-night.webp')]},
  moon:{full:[require('../assets/festivals/moon-day.png'),require('../assets/festivals/moon-night.png')],
    soft:[require('../assets/festivals/moon-soft-day.webp'),require('../assets/festivals/moon-soft-night.webp')],
    live:[require('../assets/festivals/live/moon-day.png'),require('../assets/festivals/live/moon-night.png')]},
  double9:{full:[require('../assets/festivals/double9-day.png'),require('../assets/festivals/double9-night.png')],
    soft:[require('../assets/festivals/double9-soft-day.webp'),require('../assets/festivals/double9-soft-night.webp')]},
  solstice:{full:[require('../assets/festivals/solstice-day.png'),require('../assets/festivals/solstice-night.png')],
    soft:[require('../assets/festivals/solstice-soft-day.webp'),require('../assets/festivals/solstice-soft-night.webp')]},
  women:{full:[require('../assets/festivals/women-day.png'),require('../assets/festivals/women-night.png')],
    soft:[require('../assets/festivals/women-soft-day.webp'),require('../assets/festivals/women-soft-night.webp')]},
  arbor:{full:[require('../assets/festivals/arbor-day.png'),require('../assets/festivals/arbor-night.png')],
    soft:[require('../assets/festivals/arbor-soft-day.webp'),require('../assets/festivals/arbor-soft-night.webp')]},
  labor:{full:[require('../assets/festivals/labor-day.png'),require('../assets/festivals/labor-night.png')],
    soft:[require('../assets/festivals/labor-soft-day.webp'),require('../assets/festivals/labor-soft-night.webp')]},
  youth:{full:[require('../assets/festivals/youth-day.png'),require('../assets/festivals/youth-night.png')],
    soft:[require('../assets/festivals/youth-soft-day.webp'),require('../assets/festivals/youth-soft-night.webp')]},
  children:{full:[require('../assets/festivals/children-day.png'),require('../assets/festivals/children-night.png')],
    soft:[require('../assets/festivals/children-soft-day.webp'),require('../assets/festivals/children-soft-night.webp')]},
  teachers:{full:[require('../assets/festivals/teachers-day.png'),require('../assets/festivals/teachers-night.png')],
    soft:[require('../assets/festivals/teachers-soft-day.webp'),require('../assets/festivals/teachers-soft-night.webp')]},
  national:{full:[require('../assets/festivals/national-day.png'),require('../assets/festivals/national-night.png')],
    soft:[require('../assets/festivals/national-soft-day.webp'),require('../assets/festivals/national-soft-night.webp')]},
  valentine:{full:[require('../assets/festivals/valentine-day.png'),require('../assets/festivals/valentine-night.png')],
    soft:[require('../assets/festivals/valentine-soft-day.webp'),require('../assets/festivals/valentine-soft-night.webp')]},
  easter:{full:[require('../assets/festivals/easter-day.png'),require('../assets/festivals/easter-night.png')],
    soft:[require('../assets/festivals/easter-soft-day.webp'),require('../assets/festivals/easter-soft-night.webp')]},
  mother:{full:[require('../assets/festivals/mother-day.png'),require('../assets/festivals/mother-night.png')],
    soft:[require('../assets/festivals/mother-soft-day.webp'),require('../assets/festivals/mother-soft-night.webp')]},
  father:{full:[require('../assets/festivals/father-day.png'),require('../assets/festivals/father-night.png')],
    soft:[require('../assets/festivals/father-soft-day.webp'),require('../assets/festivals/father-soft-night.webp')]},
  halloween:{full:[require('../assets/festivals/halloween-day.png'),require('../assets/festivals/halloween-night.png')],
    soft:[require('../assets/festivals/halloween-soft-day.webp'),require('../assets/festivals/halloween-soft-night.webp')]},
  thanks:{full:[require('../assets/festivals/thanks-day.png'),require('../assets/festivals/thanks-night.png')],
    soft:[require('../assets/festivals/thanks-soft-day.webp'),require('../assets/festivals/thanks-soft-night.webp')]},
  christmas:{full:[require('../assets/festivals/winter-day.png'),require('../assets/festivals/winter-night.png')],
    soft:[require('../assets/festivals/winter-soft-day.webp'),require('../assets/festivals/winter-soft-night.webp')],
    live:[require('../assets/festivals/live/winter-day.png'),require('../assets/festivals/live/winter-night.png')]},
};
export const isFestival=id=>Object.hasOwn(seasons,id);

export const wallpapers=Object.entries(wallpaperNames).map(([id,title])=>({id,title}));
/** @returns {{source:number,shade:number}} */
export function picture(id,dark,soft,live=false) {
  if (isFestival(id)) {
    const {full,soft:quiet,live:still}=seasons[id];
    return {source:(soft?quiet:live&&still||full)[dark?1:0],shade:0};
  }
  const {tall,soft:quiet}=artwork[id]||artwork.ice;
  // A photograph taken by day is a little darker at night. Ice has its own.
  return soft?{source:quiet[dark?1:0],shade:0}:{source:dark&&tall[1]||tall[0],shade:dark&&!tall[1]?.3:0};
}
