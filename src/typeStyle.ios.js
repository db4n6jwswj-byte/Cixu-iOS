'use strict';

// SwiftUI's .custom(_:size:relativeTo:) needs both the nominal point size
// and the Dynamic Type role. A role alone gives every custom face 17pt.
const points={
  caption2:11,caption:13,footnote:14,subheadline:15,callout:16,
  body:17,headline:17,title3:20,title2:22,title:28,largeTitle:34,
};
/** @typedef {Parameters<typeof import('@expo/ui/swift-ui/modifiers').font>[0]} FontSpec */
/**
 * @param {any} t
 * @param {FontSpec} spec
 * @param {'pixel'|'latin'} [face]
 * @returns {FontSpec}
 */
function typeStyle(t,spec,face='pixel'){
  const family=t.reader?undefined:t[face];
  if(!family)return spec;
  const {textStyle='body'}=spec;
  // Keep the pixel grid intact. Synthesising semibold distorts the strokes.
  return {family,textStyle,size:spec.size??points[textStyle]};
}

// For user-supplied names, keep Latin-only titles in the reading face.
function titleFace(text){
  return typeof text==='string'&&/[A-Za-z]/.test(text)&&!/[\u3400-\u9fff]/.test(text)?'latin':'pixel';
}
module.exports={typeStyle,titleFace};
