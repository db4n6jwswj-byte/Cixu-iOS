import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {Image} from 'expo-image';
import {Glyph, IconButton, Label, pressedText, SlidePicker, useTheme} from './ui';
import {SheetBar} from './Room';
import {Fading} from './Fading';
import {FestivalLetter} from './FestivalLetter';
import {getLetter} from './festivalLetters';
import {Wash} from './GlassField';
import {FestivalParticles} from './FestivalParticles';
import {festivals} from './festivalPolicy';
import {shelves} from './festivalEditions';
import {picture} from './wallpapers';
import {feedback} from './feedback';
import {useBack} from './back';

const byId=new Map(festivals.map(festival=>[festival.id,festival]));

// The whole picture, as the home page shows it on that day.
function Print({festival,onClose,onTurn,onSpeak}) {
  const t=useTheme();
  const {width,height}=useWindowDimensions();
  const {id,title,detail}=festival;
  const live=!t.lessMotion&&!t.reader;
  // The word of the letter that is open. The arrows turn whatever is shown.
  const [word,setWord]=useState(-1);
  const letter=word>=0;
  const turn=step=>{if (letter) {feedback('detent');setWord((word+step+6)%6);} else onTurn(step);};
  useBack(true,letter?()=>setWord(-1):onClose);
  return <View style={[StyleSheet.absoluteFill,{backgroundColor:t.panel,overflow:'hidden'}]}>
    <View style={{width,height}}>
      <Image key={id} source={picture(id,t.dark,false,live).source} contentFit="fill" transition={260} accessible={false} style={StyleSheet.absoluteFill}/>
      {live?<FestivalParticles key={id+t.dark} {...{id}} dark={t.dark} top={0}/>:null}
    </View>
    <View style={styles.caption}>
      <Wash colors={[t.panel+'00',t.panel+'e6',t.panel]} locations={[0,.42,1]}/>
      {letter?<FestivalLetter key={word} id={id} at={word} onClose={()=>setWord(-1)}/>:<>
        <Label accessibilityRole="header" style={styles.title}>{title}</Label>
        <Label style={{fontSize:16,lineHeight:25,color:t.muted}}>{detail}</Label>
        <Pressable accessibilityRole="button" onPress={()=>{feedback('select');setWord(0);}} style={({pressed})=>[styles.open,pressed&&pressedText]}>
          <Glyph name="mail" size={18} color={t.accent}/>
          <Label style={{color:t.accent}}>{getLetter(id).title+' · 六个应景的词'}</Label>
        </Pressable>
      </>}
      <View style={[styles.turn,{paddingBottom:Math.max(t.bottom,14)}]}>
        <IconButton glass name="chevron.left" label={letter?'上一个词':'上一个节日'} onPress={()=>turn(-1)}/>
        <Pressable accessibilityRole="button" onPress={letter?()=>{feedback('select');onSpeak(getLetter(id,word).sentence);}:onClose} style={({pressed})=>[styles.all,pressed&&pressedText]}>
          {letter?<Glyph name="speaker.wave.2" size={18} color={t.accent}/>:null}
          <Label style={{color:t.accent}}>{letter?'听原句':'全部节日'}</Label></Pressable>
        <IconButton glass name="chevron.right" label={letter?'下一个词':'下一个节日'} onPress={()=>turn(1)}/>
      </View>
    </View>
  </View>;
}

/** Every festival picture. Looking at them changes nothing. */
export function FestivalGallery({frame,onSpeak}) {
  const t=useTheme();
  const {width}=useWindowDimensions();
  const [shelf,setShelf]=useState(()=>shelves.find(([,ids])=>ids.includes(t.festival))?.[0]||shelves[0][0]);
  const [open,setOpen]=useState('');
  const ids=shelves.find(([name])=>name===shelf)[1];
  function turn(step) {
    const all=shelves.flatMap(([,ids])=>ids), next=all[(all.indexOf(open)+step+all.length)%all.length];
    feedback('select');
    setOpen(next);
    setShelf(shelves.find(([,ids])=>ids.includes(next))[0]);
  }
  const tile=Math.floor((Math.min(width,620)-40-24)/3);
  return <View style={styles.fill}>
    <View style={styles.fill} accessibilityElementsHidden={!!open} importantForAccessibility={open?'no-hide-descendants':'auto'}>
    <SheetBar title={frame.title} onClose={frame.onClose} error={frame.error}/>
    <SlidePicker style={{marginHorizontal:20}} items={shelves.map(([id])=>({id,title:id}))} value={shelf} onChange={setShelf} accessibilityLabel="节日分类"/>
    <Fading top={14} style={styles.fill}><ScrollView contentContainerStyle={[styles.shelf,{paddingBottom:t.bottom+24}]} contentInsetAdjustmentBehavior="never">
      {ids.map(id=><Pressable key={id} accessibilityRole="button" accessibilityLabel={'预览'+byId.get(id).title} onPress={()=>{feedback('select');setOpen(id);}}
        style={({pressed})=>[{width:tile,gap:7,alignItems:'center'},pressed&&pressedText]}>
        <Image source={picture(id,t.dark,false).source} contentFit="cover" contentPosition="top" accessible={false} enforceEarlyResizing allowDownscaling
          style={{width:tile,height:tile*1.7,borderRadius:16,backgroundColor:t.soft}}/>
        <Label style={{fontSize:14,color:id===t.festival?t.accent:t.ink,fontWeight:id===t.festival?'600':'400'}}>{byId.get(id).title+(id===t.festival?' · 今天':'')}</Label>
      </Pressable>)}
      <Label style={[styles.note,{color:t.muted}]}>{t.festive?'到了这一天，画面和颜色会自动换上，过后换回你选的背景。':'随节日自动切换已关闭，在设置里打开后才会换上。'}</Label>
    </ScrollView></Fading></View>
    {open?<Print festival={byId.get(open)} onClose={()=>setOpen('')} onTurn={turn} onSpeak={onSpeak}/>:null}
  </View>;
}

const styles=StyleSheet.create({
  fill:{flex:1},
  shelf:{flexDirection:'row',flexWrap:'wrap',gap:12,rowGap:18,paddingHorizontal:20,paddingTop:16,width:'100%',maxWidth:620,alignSelf:'center'},
  note:{width:'100%',fontSize:14,lineHeight:21},
  caption:{position:'absolute',left:0,right:0,bottom:0,paddingHorizontal:24,paddingTop:90},
  title:{fontSize:30,fontWeight:'700',letterSpacing:-.6,marginBottom:6},
  open:{flexDirection:'row',alignItems:'center',gap:10,minHeight:46,marginTop:4},
  turn:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:14},
  all:{flexDirection:'row',gap:8,minHeight:46,minWidth:120,alignItems:'center',justifyContent:'center'},
});
