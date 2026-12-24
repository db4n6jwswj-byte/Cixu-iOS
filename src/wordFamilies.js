'use strict';

const { normalize, inflection, spellingKey } = require('./exampleWords');
const parts = { n: 'n.', v: 'v.', a: 'adj.', r: 'adv.', m: 'num.', i: 'int.' };

// ECDICT-derived graph from Cixu-iOS PR #1. Each row holds the spelling,
// a POS-prefixed gloss and up to eight indices. If a spelling has several
// readings, only the first carries links. Each link selects its own reading.
function find(rows, key) {
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const at = (lo + hi) >>> 1;
    if (rows[at][0] < key) lo = at + 1;
    else hi = at;
  }
  return rows[lo]?.[0] === key && rows[lo].length > 2 ? rows[lo] : null;
}

function familyFor(word, lemma) {
  const raw = word?.trim();
  if (!raw || /\s/.test(raw)) return [];
  // Only a visible detail needs the graph. Never scan it or load it on launch.
  const rows = require('../assets/word-families.json');
  const term = normalize(raw);
  const direct = find(rows, raw) || find(rows, term);
  const source = direct || find(rows, spellingKey(term)) ||
    (lemma && find(rows, normalize(lemma))) || find(rows, inflection(term));
  if (!source) return [];
  const result = [];
  for (const index of source.slice(2)) {
    const [name, gloss] = rows[index];
    if (normalize(name) !== term) {
      result.push({ word: name, part: parts[gloss[0]], meaning: gloss.slice(1) });
    }
  }
  return result;
}

module.exports = { familyFor };
