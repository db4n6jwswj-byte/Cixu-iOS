'use strict';

const book = require('./readingBook');
const base = require('../assets/book.json');
const edition = require('../assets/reading-edition.json');
const {normalize} = require('./exampleWords');

function originalRow(card) {
  if (card.deck!==book.deck || !/^book-\d{8}$/.test(card.id)) return null;
  const row = base.cards[Number(card.id.slice(5))];
  return row && row.word===card.word ? row : null;
}

function needsReadingUpgrade(state) {
  return !(state.settings.readingEdition>=book.edition) && state.cards.some(originalRow);
}

// Only touch factory rows, never normalize/replace an imported card in place.
// Run in the regular revision-checked transaction, including the version flag.
function upgradeReading(state, protectedIds, now) {
  if (!needsReadingUpgrade(state)) return state;
  const protectedCards = new Set(protectedIds);
  for (const event of state.events) protectedCards.add(event.cardId);
  const retired = new Set(Object.keys(edition.retired));
  const cards = [];
  const words = new Set();
  const ids = new Set();
  for (const card of state.cards) {
    words.add(normalize(card.word));
    ids.add(card.id);
    const row = originalRow(card);
    if (!row || card.fromExample || card.inNotebook || card.examples ||
        card.meaning!==row.meaning.trim() || card.phonetic!==(row.phonetic||'').trim() ||
        card.example!==(row.example||'').trim()) {
      cards.push(card);
      continue;
    }
    if (retired.has(card.word) && !protectedCards.has(card.id) && !card.schedule &&
        !card.familiar && !card.familiarMark && !card.graduatedAt && !card.priorityAt) continue;
    const meaning = Object.hasOwn(edition.glosses,card.word) ? edition.glosses[card.word] : card.meaning;
    cards.push(meaning===card.meaning ? card : {...card,meaning});
  }
  for (const {id,word,meaning,phonetic,example} of book.cards.slice(-edition.additions.length)) {
    if (!ids.has(id) && !words.has(normalize(word))) {
      cards.push({id,word,meaning,phonetic,example,deck:book.deck,created:now,schedule:null});
    }
  }
  return {...state,cards,settings:{...state.settings,readingEdition:book.edition}};
}

module.exports = {needsReadingUpgrade,upgradeReading};
