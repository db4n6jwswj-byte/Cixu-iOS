'use strict';

// Grouping also bounds the number of large gallery images mounted at once.
/** @type {[string,string[]][]} */
const shelves=[
  ['年节',['newyear','laba','kitchen','eve','spring','lantern']],
  ['岁时',['qingming','dragon','qixi','moon','double9','solstice']],
  ['纪念',['women','arbor','labor','youth','children','teachers','national']],
  ['世界',['valentine','easter','mother','father','halloween','thanks','christmas']],
];
const profiles={
  spring:'scroll',moon:'orbit',dragon:'current',christmas:'post',
  newyear:'ticker',laba:'post',kitchen:'scroll',eve:'table',lantern:'scroll',
  qingming:'current',qixi:'orbit',double9:'scroll',solstice:'post',
  women:'ticker',arbor:'table',labor:'current',youth:'post',children:'orbit',
  teachers:'desk',national:'scroll',valentine:'desk',easter:'table',
  mother:'desk',father:'current',halloween:'ticker',thanks:'table',
};
module.exports={shelves,profiles};
