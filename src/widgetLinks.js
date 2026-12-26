'use strict';

// Only allow navigation. Nothing received from an incoming URL can edit
// the deck, alter a grade, or submit an answer.
function widgetLink(url) {
  if(typeof url!=='string'||url.length>4096) return null;
  const route=/^cixu-community:\/\/widget\/(study|stats|library|learn|review|daily|missed)$/.exec(url);
  if(route) return {type:route[1]};
  const word=/^cixu-community:\/\/widget\/word\?id=([^&#\s]+)$/.exec(url);
  if(!word) return null;
  try {
    const id=decodeURIComponent(word[1]);
    if(id.length<=256&&!/[\u0000-\u001f]/.test(id)) return {type:'word',id};
  } catch {}
  return null;
}
module.exports={widgetLink};
