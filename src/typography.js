'use strict';

// Chinese and numbers are drawn in pixels, English in a serif.
// Match the embedded PostScript name: SwiftUI does not resolve aliases.
const pixelName='CixuPixel12-Quill';
function typefaces(platform,loaded,reader) {
  const web=platform==='web', ios=platform==='ios';
  const system=web?'system-ui, sans-serif':ios?'System':undefined;
  const pixel=loaded&&!reader?pixelName:undefined;
  return {system,pixel,body:pixel||system,
    latin:reader?system:web?'Georgia, "Times New Roman", serif':ios?'Georgia':'serif',
    serif:reader?system:web?'Baskerville, Georgia, "Times New Roman", serif':ios?'Baskerville':'serif'};
}

// Every letter stands on a grid of 12. At other sizes some of its lines come
// out thicker than others.
const onGrid=size=>Math.max(12,Math.round(size/4)*4);
const phonetics=/^[/[].+[/\]]$|[\u0250-\u02af\u02c8\u02cc\u02d0]/;
// What a text without a face of its own is drawn in.
function faceFor(t,content) {
  const text=(Array.isArray(content)?content:[content]).filter(part=>typeof part==='string').join('');
  if (phonetics.test(text)) return t.system;
  return /[a-z]/.test(text)&&!/[\u3400-\u9fff]/.test(text)?t.latin:t.body;
}
// Bold would smear the pixels.
const pixelText=(size=16)=>/** @type {const} */ ({fontFamily:pixelName,fontWeight:'normal',fontStyle:'normal',letterSpacing:0,fontSize:onGrid(size)});

module.exports={pixelName,typefaces,faceFor,pixelText,onGrid};
