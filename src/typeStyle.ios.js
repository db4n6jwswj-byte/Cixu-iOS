'use strict';

const {onGrid}=require('./typography');
// A face of our own needs its size as well as its role, or it is always 17.
const points={
  caption2:11,caption:12,footnote:13,subheadline:15,callout:16,
  body:17,headline:17,title3:20,title2:22,title:28,largeTitle:34,
};
/** @typedef {Parameters<typeof import('@expo/ui/swift-ui/modifiers').font>[0]} FontSpec */
/**
 * The font of a text of SwiftUI. Names that are only English get the serif.
 * @param {any} t
 * @param {FontSpec} spec
 * @param {string} [text]
 * @returns {FontSpec}
 */
function typeStyle(t,spec,text='') {
  const latin=/[A-Za-z]/.test(text)&&!/[\u3400-\u9fff]/.test(text);
  const family=t.reader?undefined:latin?t.latin:t.pixel;
  if (!family) return spec;
  const {textStyle='body'}=spec, size=spec.size??points[textStyle];
  return latin?{family,textStyle,size,weight:spec.weight}:{family,textStyle,size:onGrid(size)};
}
module.exports={typeStyle};
