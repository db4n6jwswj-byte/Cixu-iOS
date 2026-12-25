import {controlEdge} from './controlSpacing';
import {SceneResponse,useSceneActive,useSceneListening} from './SceneMotion';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Easing,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {PanelScroll} from './PanelScroll';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Glass,Glyph,IconButton,Label,feedback,pressedText,useTheme} from './ui';
import {sceneById,scenePalette} from './sceneCatalog';
import {readPreference,writePreference} from './preferences';
import {lookup} from './dictionary';
import {stopVoice} from './pronunciation';
import {VerdantiaArt} from './VerdantiaArt';
import {bookmark,notes,noteIndex,stops,turn} from './verdantiaNotes';

const family=Platform.OS==='ios'?'Baskerville':'Georgia, serif';
const two=n=>String(n).padStart(2,'0');
function savedWord(memo){
  try{return memo?.word||readPreference(bookmark);}
  catch{return memo?.word;}
}

function Pin({index,selected,dark,select}){
  const {x,y,place}=stops[index];
  const ink=selected?'#FFFBE8':dark?'#FFFDF3':'#153C31';
  const size=selected?32:25;
  return <Pressable accessibilityRole="button" accessibilityLabel={(index+1)+'，'+place}
    accessibilityState={{selected}} accessibilityHint={selected?'读这一处的下一个词':'查看这里的词和双语例句'}
    onPress={select} style={({pressed})=>[s.pin,{left:x*100+'%',top:y*100+'%'},pressed&&{transform:[{scale:.90}]}]}>
    <Glass radius={size/2} tint={selected?'#A34121':undefined}
      style={{width:size,height:size,justifyContent:'center',alignItems:'center'}}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill,{borderRadius:size/2,
        backgroundColor:selected?'#A34121AE':dark?'#103932BD':'#FFFEF1B5'}]}/>
      <Label allowFontScaling={false} style={{fontSize:selected?17:13,fontWeight:'700',color:ink}}>{index+1}</Label>
    </Glass>
    <View pointerEvents="none" style={{height:5,width:2,backgroundColor:selected?'#FFFBE8':'#FFFEEDDB'}}/>
  </Pressable>;
}

function Inscription({t,small}){
  return <View style={s.copy}>
    <Label accessibilityRole="header" style={[s.place,{color:t.accent}]}>绿茵地　／　城市题记</Label>
    <Label lineBreakStrategyIOS="push-out" style={[{fontSize:small?19:22,lineHeight:small?29:35,color:t.ink,fontWeight:'600',marginTop:13},
      Platform.OS==='web'&&{textWrap:'balance'}]}>
      我们纪念的，不只是已经走过的路，也包括那些本不必失去的年月。
    </Label>
    <Label style={{fontSize:16,lineHeight:27,color:t.muted,marginTop:14}}>
      楼宇和森林一同起伏，麦田落在它们之间的一处谷地。列车从麦穗上方驶过，脚下的街巷里，店铺刚刚开门。
    </Label>
  </View>;
}

export function VerdantiaWalk({state,onSpeak,onClose,onDetail,memo,active=true}){
  const theme=useTheme(),t={...theme,...scenePalette(sceneById('verdantia'),theme.dark)};
  const insets=useSafeAreaInsets();
  const {height,fontScale}=useWindowDimensions();
  const small=height<725||fontScale>1.2;
  const motion=useSceneActive(t,active);
  const animate=motion&&!t.reduceGlass;
  const [position,setPosition]=useState(()=>({index:noteIndex(savedWord(memo)),story:false}));
  const {index,story}=position;
  const audio=useSceneListening(motion,index+':'+story);
  const shown=useRef(position);
  const [pending,setPending]=useState(false);
  const request=useRef(0),scroll=useRef(null),fade=useRef(new Animated.Value(1)).current;
  const note=notes[index];
  const [before,after]=note.en.split(note.word);
  const interrupted=()=>{request.current++;stopVoice();};
  useLayoutEffect(()=>()=>{interrupted();fade.stopAnimation();},[fade]);
  useEffect(()=>{if(!active){interrupted();setPending(false);}},[active]);
  useLayoutEffect(()=>{if(!animate){fade.stopAnimation();fade.setValue(1);}},[animate,fade]);
  function navigate(action){
    if(!active)return;
    interrupted();setPending(false);
    setPosition(prev=>turn(prev,action));
  }
  // Never buzz for a stale target, an initial mount or a cancelled turn.
  // Keep the scroll position when only the word changes on a short screen.
  useLayoutEffect(()=>{
    const previous=shown.current;
    shown.current=position;
    if(previous.index===index&&previous.story===story)return;
    if(previous.story!==story)scroll.current?.scrollTo({y:0,animated:false});
    if(previous.index!==index){
      if(memo)memo.word=note.word;
      try{writePreference(bookmark,note.word);}catch{}
    }
    if(!active)return;
    feedback('select');
    if(t.reader&&!story)AccessibilityInfo.announceForAccessibility(note.place+'，'+note.word+'，'+note.meaning);
    fade.stopAnimation();
    if(animate){
      fade.setValue(.58);
      Animated.timing(fade,{toValue:1,duration:165,easing:Easing.out(Easing.cubic),
        useNativeDriver:Platform.OS!=='web'}).start();
    }else fade.setValue(1);
  },[position,index,story,note,memo,active,t.reader,animate,fade]);
  function close(){
    if(story)return navigate({type:'story'});
    interrupted();onClose();
  }
  async function detail(){
    if(!active||pending)return;
    interrupted();feedback('select');setPending(true);
    const id=request.current;
    const item=await lookup(note.word,state.cards).catch(()=>null);
    if(id!==request.current)return;
    setPending(false);
    onDetail(item||{word:note.word,phonetic:note.ipa,meaning:note.meaning,example:note.en,
      translation:note.zh,dictionary:true,deck:'绿茵地漫游'});
  }
  function speech(text){
    const play=rate=>{feedback('listen');void audio.listen(onSpeak,text,{rate});};
    return {onPress:()=>play(1),onLongPress:()=>play(.75),accessibilityHint:'长按慢速朗读'};
  }
  const count=two(index+1)+' / '+notes.length;
  const pad=small?21:25;
  const tools=<>
    <Pressable accessibilityRole="button" accessibilityLabel="朗读例句" {...speech(note.en)}
      style={({pressed})=>[s.textKey,pressed&&pressedText]}>
      <SceneResponse id="verdantia" enabled={motion} event={audio.event+':'+audio.pending}><Glyph name="waveform" color={t.accent} size={18}/></SceneResponse>
      <Label maxFontSizeMultiplier={small?1.25:1.6} style={{color:t.accent,fontSize:15}}>{small?'读句':'朗读例句'}</Label>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="完整词条" disabled={pending}
      accessibilityState={{busy:pending}} onPress={detail} style={({pressed})=>[s.textKey,pressed&&pressedText]}>
      <Label maxFontSizeMultiplier={small?1.25:1.6} style={{color:t.accent,fontSize:15}}>{pending?'查词中…':small?'词条':'完整词条'}</Label>
      <Glyph name={small?'book':'chevron.right'} color={t.accent} size={small?17:13}/>
    </Pressable>
  </>;
  return <View style={{flex:1,paddingLeft:insets.left,paddingRight:insets.right,backgroundColor:t.paper}} onAccessibilityEscape={close}>
    <View style={s.page}>
      <View style={[s.line,{paddingTop:small?6:12,paddingBottom:small?4:9,paddingHorizontal:controlEdge}]}>
        <IconButton glass label="返回" name="chevron.left" size={18} color={t.ink} onPress={close}/>
        <Label accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[s.title,{color:t.ink}]}>绿茵地漫游</Label>
        <IconButton glass label={story?'回到漫游':'城市题记'} name={story?'book':'info.circle'} color={t.accent} onPress={()=>navigate({type:'story'})}/>
      </View>
      <PanelScroll ref={scroll} style={{flex:1}} contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false} contentContainerStyle={{flexGrow:1}}>
        <View style={s.plate}>
          <VerdantiaArt dark={t.dark} active={animate}/>
          {stops.map(({place},i)=><Pin key={place} index={i} dark={t.dark} selected={!story&&i===note.stop} select={()=>navigate({type:'pin',stop:i})}/>)}
        </View>
        <Animated.View style={{flexGrow:1,paddingHorizontal:pad,justifyContent:'center',opacity:fade,
          transform:animate?[{translateY:fade.interpolate({inputRange:[0,1],outputRange:[6,0]})}]:[]}}>
          {story?<Inscription t={t} small={small}/>:<View style={[s.copy,{paddingVertical:small?12:18}]}>
            <View style={s.line}>
              <Label style={[s.place,{color:t.accent}]}>{two(note.stop+1)}　{note.place}</Label>
              <Label style={[s.sequence,{color:t.muted}]}>{count}</Label>
            </View>
            <View style={[s.line,{marginTop:small?6:10}]}>
              <Label numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" accessibilityLiveRegion="polite"
                accessibilityLanguage="en-GB" style={{fontFamily:family,fontSize:small?39:47,color:t.ink,flexShrink:1}}>{note.word}</Label>
              <Pressable accessibilityRole="button" accessibilityLabel={'朗读单词 '+note.word} {...speech(note.word)}
                style={({pressed})=>[s.listen,pressed&&pressedText]}>
                <SceneResponse id="verdantia" enabled={motion} event={audio.event+':'+audio.pending}><Glyph name="speaker.wave.2.fill" size={22} color={t.accent}/></SceneResponse>
              </Pressable>
            </View>
            <View style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',columnGap:15,rowGap:3,marginTop:3}}>
              <Label style={{fontSize:16,color:t.muted}}>{note.ipa}</Label>
              <Label style={{fontSize:17,color:t.ink,fontWeight:'600'}}>{note.meaning}</Label>
            </View>
            <Label accessibilityLanguage="en-GB" style={{color:t.ink,fontFamily:family,fontSize:small?20:23,lineHeight:small?26:31,marginTop:small?13:20}}>
              {before}<Label style={{fontFamily:family,color:t.accent,fontWeight:'700',fontSize:small?20:23}}>{note.word}</Label>{after}
            </Label>
            <Label style={{fontSize:16,color:t.muted,lineHeight:24,marginTop:7}}>{note.zh}</Label>
            {!small&&<View style={[s.line,{marginTop:9,flexWrap:'wrap'}]}>{tools}</View>}
          </View>}
        </Animated.View>
      </PanelScroll>
      <View style={[s.line,{paddingHorizontal:Math.max(controlEdge,pad),paddingBottom:Math.max(8,t.bottom),minHeight:50}]}>
        {story?<Pressable accessibilityRole="button" accessibilityLabel="继续漫游" onPress={()=>navigate({type:'story'})}
          style={({pressed})=>[s.textKey,{flex:1,justifyContent:'center'},pressed&&pressedText]}>
          <Label style={{color:t.accent,fontWeight:'600'}}>继续漫游</Label>
          <Glyph name="arrow.right" size={17} color={t.accent}/>
        </Pressable>:<>
          <Pressable accessibilityRole="button" accessibilityLabel="上一词" onPress={()=>navigate({type:'step',by:-1})}
            style={({pressed})=>[s.textKey,small&&s.arrow,pressed&&pressedText]}>
            <Glyph name="chevron.left" size={16} color={t.ink}/>
            {!small&&<Label maxFontSizeMultiplier={1.35} style={{color:t.ink,fontWeight:'600'}}>上一词</Label>}
          </Pressable>
          {small?tools:<View style={{flexDirection:'row',gap:5}} pointerEvents="none" accessibilityElementsHidden>
            {stops.map(({place,notes:entries},i)=><View key={place} style={{flexDirection:'row',gap:2}}>
              {entries.map(([word])=><View key={word} style={{height:4,width:word===note.word?11:3,
                borderRadius:2,backgroundColor:i===note.stop?t.accent:t.subtle,opacity:i===note.stop&&word!==note.word ? .42 : 1}}/>)}
            </View>)}
          </View>}
          <Pressable accessibilityRole="button" accessibilityLabel="下一词" onPress={()=>navigate({type:'step',by:1})}
            style={({pressed})=>[s.textKey,small&&s.arrow,pressed&&pressedText]}>
            {!small&&<Label maxFontSizeMultiplier={1.35} style={{color:t.accent,fontWeight:'700'}}>下一词</Label>}
            <Glyph name="chevron.right" size={16} color={t.accent}/>
          </Pressable>
        </>}
      </View>
    </View>
  </View>;
}

const s=StyleSheet.create({
  page:{flex:1,width:'100%',maxWidth:600,alignSelf:'center'},
  line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  title:{fontWeight:'600',fontSize:18,letterSpacing:1,flexShrink:1},
  plate:{width:'100%',aspectRatio:1.5,overflow:'hidden'},
  pin:{position:'absolute',width:44,height:44,marginLeft:-22,marginTop:-40,justifyContent:'flex-end',alignItems:'center',paddingBottom:4},
  copy:{paddingVertical:20},
  place:{fontSize:14,letterSpacing:1,fontWeight:'600',flexShrink:1},
  sequence:{fontSize:14,letterSpacing:1,fontVariant:['tabular-nums']},
  listen:{width:44,height:44,justifyContent:'center',alignItems:'center',marginRight:-9},
  textKey:{minHeight:44,flexDirection:'row',alignItems:'center',gap:6},
  arrow:{width:44,justifyContent:'center'},
});
