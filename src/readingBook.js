'use strict';

// Keep the original rows immutable. Their positions were persisted as IDs
// by previous releases and are also how we recognize unmodified content.
const base = require('../assets/book.json');
const edition = require('../assets/reading-edition.json');
if (base.id!=='gaokao-reading-beijing-v3' || base.cards.length!==3000) throw Error('内置基础词库版本不匹配。');
const retired = new Set(Object.keys(edition.retired));
const stockId = i => 'book-' + String(i).padStart(8,'0');
const cards = [];
for (const [i,row] of base.cards.entries()) {
  if (retired.has(row.word)) continue;
  const meaning = Object.hasOwn(edition.glosses,row.word) ? edition.glosses[row.word] : row.meaning;
  cards.push({...row,id:stockId(i),meaning});
}
// Hydration sorts equal creation dates by ID. Study priority is separate.
const additions = [...edition.additions].sort((a,b)=>a.id.localeCompare(b.id));
cards.push(...additions);
const order = base.studyOrder.filter(word=>!retired.has(word));
// Keep the original relative order while introducing new vocabulary
// throughout the deck, beginning with the strongest Beijing evidence.
const studyOrder = [];
let added = 0;
for (const [i,word] of order.entries()) {
  studyOrder.push(word);
  if (added < edition.additions.length &&
      i+1 >= 5 + Math.floor(added * (order.length-5) / edition.additions.length)) {
    studyOrder.push(edition.additions[added++].word);
  }
}
if (cards.length!==edition.stats.count || studyOrder.length!==cards.length) throw Error('词库版本与索引不一致。');
module.exports = {
  ...base, id:edition.id, edition:edition.version, baseCount:base.count,
  cards,studyOrder,count:cards.length,stats:edition.stats,
};
