import React from 'react';
import {SymbolView} from 'expo-symbols';
import {Image,RNHostView} from '@expo/ui/swift-ui';
import {accessibilityHidden} from '@expo/ui/swift-ui/modifiers';
import {PixelGlyph} from './PixelGlyph';
import {pixelMark} from './pixelMarks';

export function Mark({t,name,size=20,color=t.accent,style=undefined,weight=/** @type {import('expo-symbols').SymbolWeight} */ ('medium')}) {
  return <SymbolView name={name} tintColor={color} resizeMode="scaleAspectFit"
    size={size} weight={weight} style={[{width:size,height:size},style]}/>;
}

export function SwiftMark({t,name,size=20,color=t.accent}) {
  if (pixelMark(name)) return <RNHostView matchContents><PixelGlyph {...{name,size,color}}/></RNHostView>;
  return <Image systemName={name} color={color} size={size} modifiers={[accessibilityHidden()]}/>;
}

/** @type {import('sf-symbols-typescript').SFSymbol[]} */
const tabs=['rectangle.stack','book.closed','chart.bar','gearshape'];
export const tabSymbol=index=>tabs[index];
