import React from 'react';
import {PixelGlyph} from './PixelGlyph';

const signs=['mail','stars','book','link','disc','waveform'];
export function Print({index,color,size=58}){
  return <PixelGlyph name={signs[index]||'waveform'} color={color} size={size}/>;
}
