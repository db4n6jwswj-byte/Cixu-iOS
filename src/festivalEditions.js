'use strict';

// Grouping also bounds the number of large gallery images mounted at once.
/** @type {[string,string[]][]} */
const shelves=[
  ['年节',['newyear','laba','kitchen','eve','spring','lantern']],
  ['岁时',['qingming','dragon','qixi','moon','double9','solstice']],
  ['纪念',['women','arbor','labor','youth','children','teachers','national']],
  ['世界',['valentine','easter','mother','father','halloween','thanks','christmas']],
];
const {festivals}=require('./festivalPolicy');
const names=Object.fromEntries(festivals.map(({id,title})=>[id,title]));
module.exports={shelves,names};
