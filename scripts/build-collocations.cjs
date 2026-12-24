'use strict';

// assets/collocations.json: short phrases for the exercise 选词填空.
//
//   node scripts/build-collocations.cjs <checkout of db4n6jwswj-byte/Cixu-iOS>
//
// They were written for the original Cixu, which shows them as 常用搭配. Only
// those stay that contain the word exactly as it is learned: an option in
// another form than the gap needs would give itself away.
const fs = require('node:fs');
const path = require('node:path');
const {normalize} = require('../src/exampleWords');
const {blank} = require('../src/practice');

const root = path.resolve(process.argv[2] || '');
const {cards} = require(path.join(root,'src/readingBook'));
const {guideFor} = require(path.join(root,'src/readingGuide'));
const rows = [];
for (const {word} of cards) {
  const kept = (guideFor(word)?.patterns || []).filter(([en,zh]) => en && zh && blank(en,word));
  if (kept.length) rows.push([normalize(word),kept.map(([en,zh]) => [en.trim(),zh.trim()])]);
}
rows.sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0);
fs.writeFileSync(path.join(__dirname,'../assets/collocations.json'),
  '{\n' + rows.map(([word,list]) => JSON.stringify(word) + ':' + JSON.stringify(list)).join(',\n') + '\n}\n');
console.log(rows.length + ' words, ' + rows.reduce((sum,[,list]) => sum + list.length,0) + ' phrases');
