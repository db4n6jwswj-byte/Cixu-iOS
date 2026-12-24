'use strict';

const {normalize,notebookFields}=require('./exampleWords');
const key='searchHistory';
const sortKey='searchHistoryOrder';
const han=/[\u3400-\u9fff]/;

function clean(value) {
  if (typeof value!=='string'||value.length>80||/[\x00-\x1f]/.test(value)) return '';
  return value.trim().replace(/\s+/g,' ');
}

// A selected result is the headword, never the prefix used to find it.
// Retain a reverse lookup so it can be repeated in the original language.
function entry(card,query) {
  const word=clean(card?.word);
  if (!word) return null;
  const item={word};
  const reverse=clean(query);
  if (han.test(reverse)&&reverse!==word) item.query=reverse;
  const lemma=clean(card.inferredForm?card.lemma:notebookFields(card,word).word);
  if (lemma&&normalize(lemma)!==normalize(word)) {
    item.lemma=lemma;
    item.inferredForm=true;
  }
  return item;
}

// Reading a result and swiping away is a lookup too. Ignore suggestions,
// transient prefixes, unfinished IME input and unsuccessful requests.
function viewedLookup(query,first) {
  const term=clean(query);
  return term&&first&&(normalize(first.word)===normalize(term)||han.test(term))?entry(first,term):null;
}

// Reading pre-pin rows counts as one historical lookup. Preserve the old
// array and omit default values so older clients can still consume it.
function visits(item) {
  return Number.isSafeInteger(item?.count)&&item.count>1?item.count:1;
}
function decode(raw) {
  if (!raw) return [];
  const data=JSON.parse(raw);
  if (!Array.isArray(data)) throw Error('Invalid history');
  const seen=new Set();
  const items=[];
  for (const row of data) {
    const word=clean(row?.word);
    const id=normalize(word);
    if (!id||seen.has(id)) continue;
    seen.add(id);
    const item=entry({word,lemma:row.lemma,inferredForm:row.inferredForm===true},row.query);
    if (visits(row)>1) item.count=visits(row);
    if (row.pinned===true) item.pinned=true;
    items.push(item);
  }
  return items;
}

function orderedHistory(items,order='recent') {
  // Storage stays newest-first. A stable sort keeps that order within ties,
  // including pinned entries, and unpinning restores the old rank.
  return items.slice().sort((a,b)=>{
    const pin=Number(!!b.pinned)-Number(!!a.pinned);
    if(pin||a.pinned||order==='recent')return pin;
    return visits(b)-visits(a);
  });
}

function createSearchHistory(preferences) {
  let snapshot;
  let removal=0;
  const unreadable={items:[],failed:true,order:'recent'};
  const listeners=new Set();
  const tickets=new WeakMap();
  function notify(next) {
    snapshot=next;
    listeners.forEach(listener=>listener());
  }
  function getSnapshot() {
    if (!snapshot) {
      try {
        preferences ||= require('./preferences');
        const items=decode(preferences.readPreference(key));
        let order='recent';
        try {if(preferences.readPreference(sortKey)==='frequent')order='frequent';}catch{}
        snapshot={items,order,failed:false};
      } catch {snapshot=unreadable;}
    }
    return snapshot;
  }
  function save(items) {
    // Never replace an unreadable preference with a partial list.
    if (snapshot===unreadable) return false;
    try {
      preferences.writePreference(key,items.length?JSON.stringify(items):null);
    } catch {
      notify({...snapshot,failed:true});
      return false;
    }
    notify({...snapshot,items,failed:false});
    return true;
  }
  function setOrder(order) {
    const before=getSnapshot();
    if(before===unreadable||before.order===order||!['recent','frequent'].includes(order))return;
    try {preferences.writePreference(sortKey,order);}
    catch {notify({...before,failed:true});return;}
    notify({...before,order,failed:false});
  }
  function setPinned(card,value) {
    const {items}=getSnapshot();
    const id=normalize(card.word);
    const i=items.findIndex(row=>normalize(row.word)===id);
    if(i<0||typeof value!=='boolean'||!!items[i].pinned===value)return;
    const next=items.slice();
    next[i]={...items[i]};
    if(value)next[i].pinned=true;
    else delete next[i].pinned;
    save(next);
  }
  function remember(card,query,ticket=undefined) {
    const item=entry(card,query);
    if (!item) return;
    const {items}=getSnapshot();
    const id=normalize(item.word);
    const index=items.findIndex(row=>normalize(row.word)===id);
    const prior=items[index];
    // Playing, adding and opening a result for the same query share a ticket.
    // A later dictionary answer may also supply a better lemma for that visit.
    const group=ticket&&typeof ticket==='object'?ticket:null;
    const seen=group?tickets.get(group):null;
    const repeat=!!prior&&seen?.has(id);
    if(prior){
      if(!item.lemma&&prior.lemma){item.lemma=prior.lemma;item.inferredForm=true;}
      const count=Math.min(Number.MAX_SAFE_INTEGER,visits(prior)+(repeat?0:1));
      if(count>1)item.count=count;
      if(prior.pinned)item.pinned=true;
      if(repeat&&JSON.stringify(item)===JSON.stringify(prior))return;
    }
    const next=items.slice();
    if(index>=0)next.splice(index,1);
    next.unshift(item);
    if(save(next)&&group){
      if(seen)seen.add(id);
      else tickets.set(group,new Set([id]));
    }
  }
  // Only the last single-row removal has an undo. Keep the removed record
  // in the sheet's callback, never in another persisted history or backup.
  function remove(item) {
    const {items}=getSnapshot();
    const id=normalize(item.word);
    const index=items.findIndex(row=>normalize(row.word)===id);
    if(index<0)return;
    const next=items.slice();
    const [removed]=next.splice(index,1);
    if(!save(next))return;
    const token=++removal;
    const after=normalize(next[index]?.word);
    return ()=>{
      if(token!==removal)return false;
      const rows=getSnapshot().items.slice();
      if(rows.some(row=>normalize(row.word)===id))return false;
      const following=rows.findIndex(row=>normalize(row.word)===after);
      rows.splice(following<0?rows.length:following,0,removed);
      if(!save(rows))return false;
      removal++;
      return true;
    };
  }
  return {
    getSnapshot,remember,setOrder,setPinned,
    subscribe(listener) {listeners.add(listener);return ()=>listeners.delete(listener);},
    remove,
    clear() {getSnapshot();if(save([]))removal++;},
  };
}

const searchHistory=createSearchHistory();
module.exports={createSearchHistory,searchHistory,rememberLookup:searchHistory.remember,viewedLookup,orderedHistory};
