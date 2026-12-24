'use strict';
const React=require('react');

// The sheet snapshots the reader at touch-down. Reaching the beginning of
// a long definition is a scroll, never permission to dismiss mid-gesture.
const CardReading=React.createContext(null);
const readers=new Set(['studio','daily','detail','exercise','atlas','verdantia','agenda',
  'festivals','radio','press','stars']);
const isReader=type=>readers.has(type);

// A detail page can be dismissed to the left anywhere. The daily reader
// reserves only its leading edge, never a turn in the middle of a card.
const readerEdge=30;
function backSide(type,x,dx){
  if(type==='detail'&&dx<0)return -1;
  return (type==='daily'||type==='detail')&&x>=0&&x<readerEdge&&dx>0?1:0;
}

function detailBack(width, dx, peak, elapsedMs, sinceMoveMs, vx) {
  if (!Number.isFinite(width) || !Number.isFinite(dx) || width <= 0) return false;
  if (dx >= 0) return false;
  const absDx = -dx;
  const threshold = Math.min(Math.max(width * 0.21, 62), 104);
  if (!Number.isFinite(peak) || peak <= 0) return false;
  if (peak - absDx > Math.max(18,peak*.28)) return false;
  if (absDx >= threshold) return true;
  if (sinceMoveMs > 85 || absDx < 29 || peak - absDx >= 8) return false;
  // The last horizontal sample can spike when a mostly vertical arc ends.
  const speed=elapsedMs>0?absDx/elapsedMs:0;
  return (vx<=-.55&&speed>=.36)||(elapsedMs<160&&speed>=.58);
}

function detailOffset(dx) {
  if (!Number.isFinite(dx)) return 0;
  if (dx >= 0) return 0;
  const absDx = -dx;
  if (absDx <= 48) return dx;
  const extra = absDx - 48;
  const resistance = 80 * Math.tanh(extra / 80);
  return -48 - resistance;
}

function canEndPull({inReader,active,claimed,blocked,snapshot,event}) {
  if (!inReader || !active) return false;
  if (claimed || blocked) return false;
  if (snapshot===true || snapshot?.scrolled) return false;
  if (!event || !event.nativeEvent) return false;
  const ne = event.nativeEvent;
  if (ne.changedTouches?.length !== 1) return false;
  if (ne.touches?.length) return false;
  const touch = ne.changedTouches[0];
  if (!touch) return false;
  const {pageX, pageY} = touch;
  if (!Number.isFinite(pageX)||!Number.isFinite(pageY)) return false;
  if (pageX === 0 && pageY === 0) return false;
  return true;
}

function detailScroll(ref,setFrozen){
  let y=0,anchor=0,frozen=false;
  function pin(){
    if(Math.abs(y-anchor)<.5)return;
    y=anchor;
    ref.current?.scrollTo({y:anchor,animated:false});
  }
  function release(){
    if(!frozen)return;
    frozen=false;
    setFrozen(false);
  }
  function start(){
    release();
    anchor=y<=2?0:y;
    return {
      scrolled:anchor>1,
      freeze(){
        if(frozen)return;
        frozen=true;
        pin();
        setFrozen(true);
      },
      release,
    };
  }
  function onScroll({nativeEvent}){
    y=nativeEvent.contentOffset.y;
    if(frozen)pin();
  }
  return {start,onScroll};
}

module.exports={CardReading,detailScroll,isReader,canEndPull,readerEdge,backSide,detailBack,detailOffset};
