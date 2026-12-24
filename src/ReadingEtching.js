import React, {memo} from 'react';
import {View} from 'react-native';
import Svg,{Circle,Path} from 'react-native-svg';
import {profiles} from './festivalEditions';
import {FestivalStamp} from './FestivalStamp';

// Small two-colour printer's ornaments. All art fits above the word, with
// no dependency on the word's length or the reading column's width.
const ticks = Array.from({length:19}, (_,i) => 'M'+(2+i*4)+' 4v'+(i%3 ? 4 : 8)).join('');
const ornaments = {
  verdantia: {
    // A two-car tram crosses the viaduct behind the three ears of wheat.
    line:'M3 18H112M12 19v4M38 19v4M70 19v4M99 19v4M71 5h3v2h2V5h3M85 2h2v2h2V2h3',
    solid:'M13 16v-3h2v-2h3V9h17v7ZM37 16V9h17v2h3v2h2v3ZM8 19h96v1H8ZM121 21v-6h-3v-2h-2v-3h3v2h2V8h2v4h2v-2h3v3h-2v2h-3v6ZM135 21V10h2v11ZM148 21v-6h-3v-2h-2v-3h3v2h2V8h2v4h2v-2h3v3h-2v2h-3v6Z',
  },
  radio: {
    line: ticks+'M2 16H74M85 12h7l3 -5 3 10 3 -14 3 18 3 -12 3 6 3 -5 3 2h7',
    solid:'M30 1h2v18h-2zM27 18h8l-4 4zM135 7h3v10h-3zM142 4h3v13h-3zM149 1h3v16h-3z',
  },
  stars: {
    line:'M3 16L25 5 43 14 65 10 81 20 108 5 121 11 142 3M9 22Q73 -6 157 19',
    solid:'M25 0l1.6 3.4L30 5l-3.4 1.6L25 10l-1.6-3.4L20 5l3.4-1.6zM108 0l1.4 3.6L113 5l-3.6 1.4L108 10l-1.4-3.6L103 5l3.6-1.4z',
    dots:[[3,16],[43,14],[65,10],[81,20],[121,11],[142,3]],
  },
  press: {
    line:'M1 11h18M10 2v18M16 11a6 6 0 1 1-12 0a6 6 0 1 1 12 0M26 8h63M26 14h63M136 3h15v15M136 7h11v11',
    solid:'M96 3h7v16h-7zM106 3h2v16h-2zM111 3h4v16h-4zM118 3h10v16h-10z',
  },
  cape: {
    line:'M3 20h34l6-4h17l10 4h12m7-2h30m8 2h26M47 15l1-8h7l1 8M46 7h11M48 3h7v4M47 3l4-2 5 2M77 7q4-2 7 2 2-4 7-4M98 4q2-2 5 1 2-3 5-2',
    solid:'M41 5L4 2v8zM48 10h7l1 3h-9zM109 14l8-11v11zM119 6v8h5zM107 15h19l-3 2h-13z',
  },
  folio: {
    line:'M3 19Q32 16 52 11Q78 5 93 11T149 9M26 16L13 6M68 9l11 9M102 13l11-8M120 13l9 5',
    solid:'M24 14Q21 4 8 4 12 13 24 14M34 15Q40 2 57 2 50 11 34 15M45 13Q53 22 69 21 61 14 45 13M67 9Q75 17 91 20 83 10 67 9M101 13Q106 2 123 2 115 10 101 13M119 13Q127 21 144 20 135 13 119 13',
    dots:[[151,8],[156,6],[154,13]],
  },
  tide: {
    line:'M2 10Q11 2 20 10T38 10T56 10T74 10T92 10T110 10T128 10T146 10M2 15Q11 7 20 15T38 15T56 15T74 15T92 15T110 15',
    solid:'M2 20Q11 9 20 20Q11 15 2 20M38 20Q47 9 56 20Q47 15 38 20',
    dots:[[129,4],[134,2],[150,8]],
  },
  dawn: {
    line:'M2 15h135M17 19h47m13 0h9M30 22h19M22 11l-4-2m40 2 4-2M26 6l-3-3m30 3 3-3M108 10h41',
    solid:'M28 15a12 12 0 0 1 24 0z',
  },
  frost: {
    line:'M2 18H15L30 8l6 4L50 2l16 11 7-5 13 10h63M24 21h56M87 15h30',
    solid:'M18 18L30 8l-4 8 5-2 3 4zM50 2l-8 13 6-2 10 5H29zM73 8l-6 10h13z',
    dots:[[91,4]],
  },
  iris: {
    line:'M2 13C35 -16 52 42 86 12S132 32 156 7M2 18C35 -11 52 47 86 17S132 37 156 12',
    solid:'M2 10C34 -19 56 37 86 9C53 32 34 -21 2 10',
  },
  ice: {
    line:'M2 12h20m32 0h98M27 12L38 1l11 11-11 11zM32 12l6-11 6 11-6 11zM27 12h22M75 8h28',
    solid:'M27 12h11v11zM38 1l11 11H38z',
  },
};
const seasons = {
  spring: 'M10 12h36M53 10h4m3-7v4m3 3h4m-7 3v4M72 12h36m6-3h4m3-7v4m3 3h4m-7 3v4',
  dragon: 'M6 10h8V7h10v3h10v3h10v-3h10V7h10v3h10v3h10v-3h10V7h10v3h10M26 18h10v-3h10v3h10',
  moon: 'M7 14h18v-4h9V6h10v4h10v4h17M55 19h36v-4h7v-4h8V7h8v4h8v4h7M76 7h4',
  christmas:'M6 17h22m3-3h18l-4-4h2l-7-7-7 7h2zM40 15v4m12-2h38m8-6h12m-6-6v12m-4-10 8 8m0-8-8 8',
};
const inks = {
  dawn:['#be5422','#ffb174'],tide:['#087778','#72e1d6'],iris:['#8351ab','#d8adff'],
  frost:['#456593','#b5d2ff'],ice:['#376da9','#8dc7ff'],
};

function Etching({motif,dark,accent,small}) {
  const season=seasons[motif]||seasons[({orbit:'moon',post:'christmas',current:'dragon',scroll:'spring',desk:'christmas',ticker:'spring',table:'moon'})[profiles[motif]]];
  const art=ornaments[motif]||ornaments.ice;
  const color=inks[motif]?.[dark?1:0]||accent;
  const height=small?18:24;
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    pointerEvents="none" style={{height:height+(small?3:6),flexDirection:'row'}}>
    {season&&<FestivalStamp id={motif} dark={dark} size={height}/>}
    <Svg width={height*(season?5.5:6.6)} height={height} viewBox={season?'0 0 132 24':'0 0 158 24'} accessible={false} focusable={false}>
      <Path d={season||art.line} fill="none" stroke={color} opacity={season?.65:.56} strokeWidth={season?2:1.4}/>
      {!season&&<Path d={art.solid} fill={color} opacity={.92}/>}
      {motif==='verdantia'&&<>
        <Path fill={dark?'#193536':'#F6F5E9'} d="M19 11h4v2h-4ZM25 11h3v2h-3ZM30 11h3v2h-3ZM39 11h3v2h-3ZM44 11h3v2h-3ZM49 11h4v2h-4Z"/>
        <Path fill={dark?'#FFD58C':'#B36716'} d="M135 1h2v5h-2ZM129 4h3v2h3v4h-3V8h-3ZM143 4h-3v2h-3v4h3V8h3ZM129 10h3v2h3v4h-3v-2h-3ZM143 10h-3v2h-3v4h3v-2h3ZM121 4h2v5h-2ZM116 5h2v2h2v3h-2V8h-2ZM128 5h-2v2h-2v3h2V8h2ZM148 4h2v5h-2ZM143 5h2v2h2v3h-2V8h-2ZM155 5h-2v2h-2v3h2V8h2Z"/>
      </>}
      {!season&&art.dots?.map(([cx,cy],i)=><Circle key={i} cx={cx} cy={cy} r={1.85} fill={color}/>)}
    </Svg>
  </View>;
}
export const ReadingEtching=memo(Etching);
