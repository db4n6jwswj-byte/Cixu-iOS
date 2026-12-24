import {DynamicColorIOS} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import {buttonStyle,clipped,padding,scrollEdgeEffectStyle,createModifier,listRowBackground,listRowSeparatorTint} from '@expo/ui/swift-ui/modifiers';
import {palette} from './appearance';

// Expo Go does not contain the modifiers of this app. The system's own do there.
export const ownStyles=!!requireOptionalNativeModule('CixuWarmup');
const plain=buttonStyle('plain');

// SwiftUI keeps the line of a row that is already there when the colour changes.
// This one changes by itself.
export const hairline=listRowSeparatorTint(DynamicColorIOS({light:palette(false).line,dark:palette(true).line}));

// The section paints each row once. A panel already has a reading tint,
// while the settings page sits directly above the artwork.
export function formRowBackground(t,onPage=false){
  if(t.reduceGlass)return listRowBackground(t.card);
  const fill=t.card+(onPage?(t.dark?'83':'94'):(t.dark?'66':'75'));
  return listRowBackground(DynamicColorIOS({
    light:fill,dark:fill,highContrastLight:t.card,highContrastDark:t.card,
  }));
}
const clear='#00000000';
export const listRow=t=>ownStyles?createModifier('cixuRow',{pressed:t.pressed,fill:clear}):plain;
export const formRow=listRow;
// What scrolls ends at the bars instead of showing through them.
export const pageEdges=ownStyles?[createModifier('cixuEdgeFade',{top:14,bottom:26})]:
  [scrollEdgeEffectStyle('soft','vertical'),clipped(),padding({bottom:12})];
// The first card of a small panel lies right below its title, clear of the edge.
const gap=8;
export const panelEdges=ownStyles?createModifier('cixuEdgeFade',{top:gap,bottom:0}):scrollEdgeEffectStyle('soft','vertical');
export const panelMargin=ownStyles?[createModifier('cixuPanelMargin',{top:gap})]:[];
export const formDisclosure=t=>ownStyles?[createModifier('cixuDisclosure',
  {pressed:t.pressed,fill:clear,arrow:t.muted+'a8',still:t.lessMotion})]:[];
