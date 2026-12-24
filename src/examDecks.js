'use strict';

// Keep the menu cheap. Metro needs static paths, but each require is evaluated
// only after the learner confirms an import. No deck is registered at startup.
const examDecks=[
  {id:'ielts',deck:'雅思 IELTS',count:4130,rows:()=>require('../assets/exam-ielts.json')},
  {id:'toefl',deck:'托福 TOEFL',count:6577,rows:()=>require('../assets/exam-toefl.json')},
  {id:'gre',deck:'GRE',count:7368,rows:()=>require('../assets/exam-gre.json')},
  {id:'tem8',deck:'专八 TEM-8',count:3845,rows:()=>require('../assets/exam-tem8.json')},
];

const nameKey=value=>value.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
function deckTaken(books,deck) {
  const key=nameKey(deck);
  return books.some(([name])=>nameKey(name)===key);
}

function examImport(id,books,readExamples) {
  const item=examDecks.find(entry=>entry.id===id);
  if (!item||deckTaken(books,item.deck)) return null;
  const examples=require('../assets/exam-examples.json');
  const {studyRecord,guideExamples}=require('./readingGuide');
  const book=require('./readingBook');
  const cards=item.rows().map(([word,phonetic,meaning])=>{
    const card={word,phonetic,meaning};
    if (Object.hasOwn(examples,word)) return {...card,examples:examples[word]};
    // Reuse one complete bilingual pair only when the published headword
    // and definition agree. Never copy personal edits, IDs or review progress.
    const stock=studyRecord(word);
    if (stock?.word===word&&stock.meaning===meaning) {
      const source={...stock,deck:book.deck};
      const pair=guideExamples(source,readExamples(source),false).find(row=>row.en&&row.zh);
      if (pair) return {...card,examples:[pair]};
    }
    return card;
  });
  // The normal import transaction creates fresh IDs and switches decks.
  return {type:'import',deck:item.deck,cards};
}

module.exports={examDecks,deckTaken,examImport};
