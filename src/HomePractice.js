import React from 'react';
import {View,useWindowDimensions} from 'react-native';
import {Glyph,Label,useTheme} from './ui';
import {PixelKey} from './PixelKey';

// Match the fork's main-action adjacency (122pt at normal widths), but use a
// larger 27pt grid glyph. Compact/large-text layouts stack instead of clipping.
export function practiceBeside(width,fontScale=1){return width>=360&&fontScale<=1.2;}
export function practicePlacement(kind,profile){
  if(kind==='festival')return ({orbit:'center',current:'leading',scroll:'leading',post:'edge',desk:'trailing',table:'trailing',ticker:'trailing'})[profile]||'trailing';
  if(kind==='interactive')return profile==='stars'?'center':profile==='radio'?'leading':'edge';
  if(kind==='still')return profile==='folio'?'leading':'center';
  if(kind==='verdantia')return 'edge';
  return 'trailing';
}
export function PracticeAdjacent({children,onPractice,placement='trailing',stack=false,theme,secondary=null,festivalBar=false}){
  const {width,fontScale}=useWindowDimensions(),base=useTheme(),t=theme||base;
  if(festivalBar){
    // Only the primary queue needs a filled key. Keep each alternative
    // separately tappable, even when the practice label gives way to its glyph.
    const symbol=secondary&&(width<365||fontScale>1.15);
    const practice=onPractice&&<PixelKey bare t={t} label="打开练习室" onPress={onPractice}
      style={{width:symbol?44:68}} faceStyle={{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6}}>
      <Glyph name="square.grid.2x2" size={symbol?22:17} color={t.ink}/>
      {!symbol&&<Label maxFontSizeMultiplier={1.18} style={{fontSize:15,fontWeight:'500'}}>练习</Label>}
    </PixelKey>;
    const primary=<View style={{flex:1.24,minWidth:0}}>{children}</View>;
    const alternate=secondary&&<View style={{flex:1,minWidth:0}}>{secondary}</View>;
    return <View style={{flexDirection:placement==='leading'?'row-reverse':'row',alignItems:'center',gap:width<365?4:8}}>
      {placement==='center'?practice:primary}
      {placement==='center'?primary:alternate}
      {placement==='center'?alternate:practice}
    </View>;
  }
  const roomy=practiceBeside(width,fontScale);
  const beside=!stack&&roomy&&(placement==='leading'||placement==='trailing');
  const standalone=roomy&&!stack&& !beside;
  const paired=!!secondary&&!beside&&width>=320&&fontScale<=1.35;
  const key=onPractice&&<PixelKey t={t} label="打开练习室" onPress={onPractice} compact={false}
    style={paired?{width:width<360?100:122}:beside?{width:122,flexShrink:0}:standalone?{width:122,alignSelf:placement==='center'?'center':'flex-end'}:{width:'100%'}}
    faceStyle={{minHeight:54,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,paddingHorizontal:8}}>
    <Glyph name="square.grid.2x2" size={27} color={t.accent}/>
    <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4}
      style={{fontSize:17,fontWeight:'600',color:t.ink}}>练习</Label>
  </PixelKey>;
  return <View style={{width:'100%',flexDirection:beside?(placement==='leading'?'row-reverse':'row'):'column',alignItems:'stretch',gap:10}}>

    <View style={{minWidth:0,...(beside?{flex:1}:{width:'100%'})}}>{children}</View>
    {paired?<View style={{flexDirection:placement==='center'?'row-reverse':'row',gap:10,alignItems:'center'}}>
      <View style={{flex:1,minWidth:0}}>{secondary}</View>{key}
    </View>:key}
    {!paired&&secondary}
  </View>;
}
