'use strict';
const {readMistakes,sources}=require('./practiceDesk');
const {dayAlbum,dayRows}=require('./dayCardsData');
const {spellingKey}=require('./exampleWords');
const labels={filter:'筛选结果',mix:'每日选集',today:'今天学过',priority:'优先词',missed:'错词',notebook:'单词本',learned:'已接触',paper:'北京真题',all:'当前词库'};
const groupSizes=[4,6,12];
function unique(items){
  const keys=new Set();
  return items.filter(card=>{
    const k=card?.word&&spellingKey(card.word).replace(/\s+/g,' ').trim();
    if(!k||keys.has(k))return false;
    keys.add(k);return true;
  });
}
function buildGroups(state,filter,read,now=Date.now()){
  const g=sources(state,readMistakes(read).items);
  const album=dayAlbum({...state,cards:g.all},now);
  g.today=[...dayRows(album,album.today).values()].map(item=>item.card);
  g.notebook=g.all.filter(card=>card.inNotebook);
  // Anchor a daily selection to the local civil date. Include a few recent
  // answers and priority words, then move through the book a little each day.
  const date=new Date(now);
  const ordinal=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
  const offset=(ordinal*(g.all.length%13===0?1:13))%Math.max(1,g.all.length);
  g.mix=unique([...g.today.slice(0,2),...g.priority.slice(0,2),...g.missed.slice(-2),
    ...g.all.slice(offset),...g.all.slice(0,offset)]).slice(0,12);
  if(filter){
    const live=new Map(state.cards.map(c=>[c.id,c]));
    g.filter=filter.map(id=>live.get(id)).filter(Boolean);
  }
  return Object.fromEntries(Object.keys(labels).filter(k=>g[k]).map(k=>[k,unique(g[k])]));
}
function initialGroup(groups){
  if(groups.filter)return 'filter';
  return groups.today?.length>=4?'today':groups.mix?.length?'mix':'all';
}
// Never repeat a card in a cycle. A last short batch is preferable to a
// surprise repeat. The order can be shared by all three rooms.
function batch(cards,size,page=0){
  if(!groupSizes.includes(size))size=6;
  const pages=Math.max(1,Math.ceil(cards.length/size));
  const i=Math.min(pages-1,Math.max(0,Math.trunc(page)||0));
  return {page:i,pages,cards:cards.slice(i*size,(i+1)*size)};
}
function randomPage(page,pages,random=Math.random){
  return pages<2?0:(page+1+Math.floor(random()*(pages-1)))%pages;
}
module.exports={labels,groupSizes,buildGroups,initialGroup,batch,randomPage};
