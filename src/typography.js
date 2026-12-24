'use strict';

// Match the embedded PostScript name. SwiftUI doesn't resolve Expo aliases.
const pixelName='CixuPixel12-Quill';
const system={web:'system-ui, sans-serif',ios:'System'};
function typefaces(platform,loaded,reader){
  const native=system[platform];
  const pixel=loaded&&!reader?pixelName:undefined;
  const web=platform==='web', ios=platform==='ios';
  const latin=reader?native:web?'Georgia, "Times New Roman", serif':ios?'Georgia':'serif';
  const serif=reader?native:web?'Baskerville, Georgia, "Times New Roman", serif':ios?'Baskerville':'serif';
  return {system:native,pixel,body:pixel||native,latin,serif,mono:pixel||(ios?'Menlo':'monospace')};
}

const grid={fontFamily:pixelName,fontWeight:'normal',fontStyle:'normal'};
function labelFace(t,content,chosen){
  if(t.reader)return {fontFamily:t.system};
  // Nested text inherits its parent. Don't flatten links or marked example words.
  const text=typeof content==='string'?content:Array.isArray(content)&&!chosen?
    content.filter(part=>typeof part==='string').join(''):'';
  if(/^[\/\[].+[\/\]]$|[\u0250-\u02af\u02c8\u02cc\u02d0]/.test(text))return {fontFamily:t.system};
  if(t.pixel&&/[\u3400-\u9fff]/.test(text))return grid;
  if(chosen)return chosen===t.pixel?grid:null;
  if(/[a-z]/.test(text))return {fontFamily:t.latin};
  return t.pixel?grid:null;
}

module.exports={pixelName,typefaces,labelFace};
