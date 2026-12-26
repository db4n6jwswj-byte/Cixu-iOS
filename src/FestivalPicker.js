import {controlEdge} from './controlSpacing';
import React,{useEffect,useRef,useState} from 'react';
import {Animated,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {PanelScroll} from './PanelScroll';
import Svg,{Path} from 'react-native-svg';
import {FestivalScene} from './Festival';
import {FestivalStamp,stampMark} from './FestivalStamp';
import {GalleryTabs,SceneGallery} from './SceneGallery';
import {GalleryBackdrop} from './GalleryBackdrop';
import {festivals,festivalsOn} from './festivalPolicy';
import {shelves} from './festivalEditions';
import {PixelSurface} from './PixelSurface';
import {PixelKey} from './PixelKey';
import {Glass,Glyph,IconButton,Label,useTheme,feedback,pressedText} from './ui';

import {getLetter,letterStudyCard,preferredThemeLetter} from './festivalLetters';
import {exampleDeck,existingWord} from './exampleWords';
import {status} from './model';
import {lookup} from './dictionary';
import {localThemePhonetic,dictionaryThemePhonetic} from './themeLetterPresentation';
import {useLetterPager} from './useLetterPager';
import {stopVoice} from './pronunciation';
import {FestivalMotionContext} from './seasonal';

// Six tiny navigational marks double as the story's horizon. Each illustration
// is made from the same hard-edged, two-unit geometry as the seasonal stamps.
const marks={
  spring:'M4 0h8v2h-8zM2 4h2V3h8v1h2v8h-2v2H4v-2H2zM6 15h4v2H6zm1 2h2v3H7z',
  dragon:'M10 1h4v3h-2v2h-2v3H8v4H6v2H2v-4h2V9h2V7h2V5h2zM1 17h7v1h5v2H6v-1H1z',
  moon:'M5 3h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V7h2V5h2z',
  christmas:'M7 1h2v3h2v3h2v2h-2v1h2v2h2v3H9v4H7v-4H1v-3h2v-2h2V9H3V7h2V4h2z',
};
const trims={
  spring:'M0 0h120v1H0z',
  dragon:'M2 19h15v1H2zm40-1h15v1H42zm40 0h15v1H82z',
  moon:'M19 13h2v2h-2zm38-9h2v2h-2zm40 0h2v2h-2z',
  christmas:'M19 4h2v2h-2zm38-1h2v2h-2zm39 8h2v2h-2z',
};
function Trail({id,ink,index,total,width}){
  return <Svg width={width} height={width*.22} viewBox="0 0 120 26" accessible={false}>
    {trims[id]&&<Path fill={ink} opacity={.36} d={trims[id]}/>}
    {Array.from({length:total},(_,i)=>{
      const y=id==='moon'?[5,2,0,0,2,5][i]:id==='spring'?(i%2?3:1):id==='christmas'?(i%2?5:1):(i%2?1:4);
      return <Path key={i} transform={'translate('+(20*i+2)+' '+y+')'} fill={ink} d={marks[id]||stampMark(id)}
        opacity={i===index?1:i<index?.55:.2}/>;
    })}
  </Svg>;
}

export function Letter({id,t,state,onLearn,onSpeak,close}){
  const {height,width,fontScale}=useWindowDimensions();
  const tight=height<660||width<350||fontScale>1.36;
  const active=React.useContext(FestivalMotionContext);
  const [adding,setAdding]=useState(false);
  const joining=useRef(false);
  const [zh,showZh]=useState(true);
  const [playing,play]=useState('');
  const [readings,setReadings]=useState({});
  const owner=useRef(null);
  const initial=useRef(null);
  if(initial.current==null)initial.current=preferredThemeLetter(id,state);
  const {at,width:span,stride,shift,turn,handlers,measure,tap}=useLetterPager(
    {active,reader:t.reader,lessMotion:t.lessMotion,initialAt:initial.current},()=>{stop();play('');feedback('detent');});
  const page=getLetter(id,at,false,zh);
  const card=letterStudyCard(id,at);
  const deck=exampleDeck(state?.homeDeck);
  const cards=state?.cards||[];
  const {kept,local}=React.useMemo(()=>{
    const match=existingWord(cards,page.word,page.word,deck);
    return {kept:match,local:localThemePhonetic(page.word,cards,deck,match)};
  },[cards,page.word,deck]);
  const phonetic=local||readings[page.word]||'';
  useEffect(()=>{
    const word=page.word;
    if(!active||local||Object.hasOwn(readings,word))return;
    let live=true;
    void dictionaryThemePhonetic(word,lookup).then(value=>{
      if(live)setReadings(previous=>({...previous,[word]:value}));
    });
    return ()=>{live=false;};
  },[active,page.word,local,readings]);
  const learned=!!kept&&status(kept)!=='new';
  const added=kept?.priorityAt!=null;
  const otherDeck=!!state?.homeDeck&&!!kept&&kept.deck!==deck;
  const canAdd=active&&!!card&&!!state&&!!onLearn&&!adding&&!learned&&!added;
  const addLabel=adding?'加入中':learned||added?(otherDeck?'已在其他词库':learned?'已有学习记录':'已加入学习'):'加入学习';
  const addText=adding?'加入中':learned||added?(otherDeck?'其他词库':learned?'已学过':'已加入'):'加入学习';
  const addHint=learned?'保留'+kept.deck+'中的原学习记录':added?'已按正常名额优先安排到'+kept.deck:
    '按每日新词名额优先安排到'+(kept?.deck||deck);
  const moon=id==='moon',river=id==='dragon';
  const center=moon?'center':'left';
  const scale=tight?1.1:1.25;
  const size=tight?16:width<390?17:19;
  const line=tight?20:24;
  const ink=t.accent;
  const lang=zh?'隐藏翻译':'显示翻译';
  const speakLabel=playing==='sentence'?'停止朗读':'读原句';
  function stop(){
    if(owner.current){owner.current=null;stopVoice();}
  }
  useEffect(()=>{
    if(!active)play('');
    return stop;
  },[active]);
  async function listen(kind,slow){
    if(!active||!onSpeak)return;
    feedback('listen');
    if(owner.current){
      const same=owner.current.kind===kind;
      stop();play('');if(same)return;
    }
    const request={kind};
    owner.current=request;
    play(kind);
    const full=getLetter(id,at);
    try{await onSpeak(kind==='word'?full.word:full.sentence,{rate:slow?.75:1});}
    finally{if(owner.current===request){owner.current=null;play('');}}
  }
  async function add(){
    if(!canAdd||joining.current)return;
    joining.current=true;setAdding(true);
    try{await onLearn(phonetic?{...card,phonetic}:card);}
    finally{joining.current=false;setAdding(false);}
  }
  return <View {...handlers} style={[{marginBottom:tight?1:5},Platform.OS==='web'&&{touchAction:'pan-y'}]}>
    <View style={[s.row,{minHeight:44}]}>
      <Pressable accessibilityRole="button" accessibilityLabel="合上小笺" onPress={tap(close)}
        style={({pressed})=>[s.coin,{width:44,height:44},pressed&&pressedText]}>
        <FestivalStamp id={id} dark={t.dark} size={tight?27:30}/>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="收起节日小笺" onPress={tap(close)}
        accessibilityValue={{text:page.title+'，第 '+(page.index+1)+' 封，共 '+page.total+' 封'}}
        style={({pressed})=>[s.row,{flex:1,minHeight:44,gap:5,paddingLeft:2},pressed&&pressedText]}>
        <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.75} maxFontSizeMultiplier={scale}
          style={{fontWeight:'600',fontSize:tight?13:14,color:t.ink,flexShrink:1}}>{page.title}</Label>
        <Glyph name="chevron.up" color={t.muted} size={11}/>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="上一封节日小笺" style={({pressed})=>[s.next,pressed&&pressedText]} onPress={tap(()=>turn(-1))}>
        <Glyph name="chevron.left" size={14} color={ink}/>
      </Pressable>
      <Label maxFontSizeMultiplier={scale} style={{color:t.muted,fontSize:12,fontVariant:['tabular-nums']}}>{page.index+1} / {page.total}</Label>
      <Pressable accessibilityRole="button" accessibilityLabel="下一封节日小笺" style={({pressed})=>[s.next,pressed&&pressedText]} onPress={tap(()=>turn(1))}>
        <Glyph name="chevron.right" size={14} color={ink}/>
      </Pressable>
    </View>
    <View style={{overflow:'hidden'}} onLayout={e=>measure(e.nativeEvent.layout.width)}>
      <Animated.View style={{transform:[{translateX:shift}]}}>
        {(span&&!t.lessMotion?[-1,0,1]:[0]).map(offset=>{
          const item=offset?getLetter(id,at+offset,false,zh):page;
          const itemKept=offset?existingWord(cards,item.word,item.word,deck):kept;
          const itemPhonetic=offset?localThemePhonetic(item.word,cards,deck,itemKept)||readings[item.word]||'':phonetic;
          const itemLearned=!!itemKept&&status(itemKept)!=='new',itemAdded=itemKept?.priorityAt!=null;
          const itemAddText=offset?(itemLearned?'已学过':itemAdded?'已加入':'加入学习'):addText;
          const canSpeak=!offset&&active&&!!onSpeak;
          const wordPlaying=!offset&&playing==='word';
          return <View key={offset} pointerEvents={offset?'none':'auto'} accessibilityElementsHidden={!!offset}
            importantForAccessibility={offset?'no-hide-descendants':'auto'} aria-hidden={!!offset}
            style={offset?{position:'absolute',top:0,left:offset*stride,width:span}:undefined}>
            <View style={[s.letterRow,{justifyContent:moon?'center':'space-between',minHeight:tight?31:39}]}>
              {moon&&<Trail id={id} ink={ink} index={item.index} total={item.total} width={tight?54:74}/>}
              <Label accessibilityRole="header" accessibilityLanguage="en-US" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.6}
                maxFontSizeMultiplier={scale} style={{fontFamily:t.serif,fontSize:tight?26:width<390?29:32,fontWeight:'600',
                  color:ink,flexShrink:1,fontStyle:moon||river?'italic':'normal',textAlign:center}}>{item.word}</Label>
              {!moon&&<Trail id={id} ink={ink} index={item.index} total={item.total} width={tight?54:80}/>}
            </View>
            <View style={s.letterSound}>
              <Pressable accessibilityRole="button" accessibilityLabel={wordPlaying?'停止单词朗读':'朗读单词 '+item.word}
                accessibilityHint="长按慢速朗读单词" accessibilityState={{disabled:!canSpeak}} disabled={!canSpeak}
                onPress={tap(()=>listen('word',false))} onLongPress={tap(()=>listen('word',true))}
                style={({pressed})=>[s.tool,{flex:1,minWidth:0,justifyContent:'flex-start'},pressed&&pressedText]}>
                <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.65} maxFontSizeMultiplier={scale}
                  style={{fontSize:tight?14:16,color:t.muted,flexShrink:1,fontFamily:itemPhonetic?t.system:t.body}}>{itemPhonetic||'朗读'}</Label>
                {wordPlaying?<View style={{width:11,height:11,backgroundColor:ink,borderRadius:1}}/>:<Glyph name="speaker.wave.2.fill" size={17} color={ink}/>}
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={offset?itemAddText:addLabel} accessibilityHint={offset?undefined:addHint}
                accessibilityState={{disabled:!!offset||!canAdd}} disabled={!!offset||!canAdd} onPress={tap(add)}
                style={({pressed})=>[s.tool,{flexShrink:0,maxWidth:'48%',justifyContent:'flex-end',gap:4},pressed&&pressedText]}>
                <Glyph name={itemLearned||itemAdded?'checkmark':'plus'} size={14} color={!offset&&canAdd?ink:t.muted}/>
                <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} maxFontSizeMultiplier={scale}
                  style={{fontSize:14,fontWeight:'600',color:!offset&&canAdd?ink:t.muted,flexShrink:1}}>{itemAddText}</Label>
              </Pressable>
            </View>
            <View accessible accessibilityLabel={item.word+' '+(itemPhonetic?itemPhonetic+' ':'')+item.pos+' '+item.meaning+'。'+item.sentence+' '+item.translation}
              accessibilityHint="左右滑动切换主题词" accessibilityLiveRegion="polite" style={{paddingVertical:tight?1:3}}>
              <Label maxFontSizeMultiplier={scale} style={{fontSize:tight?14:16,fontWeight:'500',color:t.muted,
                textAlign:center,lineHeight:tight?19:22,minHeight:tight?19:22}}>{item.pos+' '+item.meaning}</Label>
              <Label maxFontSizeMultiplier={scale} style={{fontFamily:t.serif,lineHeight:line,minHeight:line*2,fontSize:size,textAlign:center,marginTop:tight?1:3}}>
                {item.before}<Label maxFontSizeMultiplier={scale} style={{fontFamily:t.serif,color:ink,fontWeight:'700',fontSize:size}}>{item.highlight}</Label>{item.after}
              </Label>
              <Label maxFontSizeMultiplier={scale} style={{fontSize:tight?13:15,lineHeight:tight?18:21,minHeight:tight?18:21,textAlign:center,color:t.muted,marginTop:tight?1:4}}>
                {item.translation}
              </Label>
            </View>
          </View>;
        })}
      </Animated.View>
    </View>
    <View style={[s.row,{justifyContent:'space-between',minHeight:44}]}>
      <Pressable accessibilityRole="button" accessibilityLabel={lang} onPress={tap(()=>{feedback('select');showZh(v=>!v);})} style={({pressed})=>[s.tool,pressed&&pressedText]}>
        <Label maxFontSizeMultiplier={scale} style={{fontSize:14,color:t.muted}}>{lang}</Label>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={speakLabel} accessibilityHint="长按慢速朗读英文例句"
        accessibilityState={{disabled:!active||!onSpeak}} disabled={!active||!onSpeak}
        onPress={tap(()=>listen('sentence',false))} onLongPress={tap(()=>listen('sentence',true))} style={({pressed})=>[s.tool,pressed&&pressedText]}>
        {playing==='sentence'?<View style={{width:11,height:11,backgroundColor:ink,borderRadius:1}}/>:<Glyph name="speaker.wave.2" size={16} color={ink}/>}
        <Label maxFontSizeMultiplier={scale} style={{fontSize:14,color:ink}}>{speakLabel}</Label>
      </Pressable>
    </View>
  </View>;
}

const edge={
  spring:'M2 9h4V5h4V1h4v4h4v4h4v4h-4v4h-4v4h-4v-4H6v-4H2z M8 9v4h3v3h2v-3h3V9h-3V6h-2v3z',
  dragon:'M0 13h4V9h4V6h7v3h4v4h5v3h-7v-3h-4V9h-3v4H6v3H0z M8 16h5v3H8z M21 6h3v3h-3z',
  moon:'M7 3h7v2h-4v3H8v6h2v2h4v2h4v-3h3v3h-2v2H8v-2H5v-3H3V8h2V5h2z M17 4h2v3h3v2h-3v3h-2V9h-3V7h3z',
  christmas:'M10 0h3v5h3V2h3v4h-3v3h-3v1h5V8h3v2h3v3h-3v2h-3v-2h-5v2h3v3h3v3h-3v-3h-3v5h-3v-5H7v3H4v-3h3v-3h3v-2H5v2H2v-2H0v-3h2V8h3v2h5V9H7V6H4V3h3v3h3z',
};

export function FestivalAction({title,caption=title,onPress,split=false,tiny=false,slim=false}) {
  const t=useTheme();
  const glyph=edge[t.festival.id],color=t.buttonInk;
  return <PixelKey t={t} label={title} onPress={onPress} tone="action" compact={tiny}
    faceStyle={[s.primary,{flexDirection:'row',gap:tiny?6:11,paddingHorizontal:tiny?8:14},tiny&&{minHeight:48,paddingVertical:9},
      slim&&{minHeight:48,paddingVertical:6,paddingHorizontal:6,gap:6}]}>
    {motion=><>
        {!(tiny&&split)&&<Animated.View pointerEvents="none" style={{transform:motion?[{translateX:Animated.multiply(motion,2)}]:[],
          opacity:motion?motion.interpolate({inputRange:[0,1],outputRange:[.74,1]}):.74}}>
          <Svg width={slim?15:18} height={slim?15:18} viewBox="0 0 24 24" accessible={false}>
            <Path fill={color} fillRule="evenodd" transform={!glyph?'translate(1 1) scale(1.5)':undefined} d={glyph||stampMark(t.festival.id)}/>
          </Svg>
        </Animated.View>}
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={slim?1.18:1.35} style={{color,fontSize:tiny?15:slim?16:17,flexShrink:1,letterSpacing:.3,fontWeight:'700',textAlign:'center'}}>{caption}</Label>
    </>}
  </PixelKey>;
}

export function FestivalPicker({onClose,onPlay,memo}) {
  const t=useTheme();
  const [tab,show]=useState(()=>memo?.tab||(t.festival?'festival':t.scene&&!t.scene.action&&!t.scene.walk?'quiet':'play'));
  const today=festivalsOn();
  const [shelf,choose]=useState(()=>Math.max(0,shelves.findIndex(([,ids])=>ids.includes(t.festival?.id||today[0]))));
  const editions=shelves[shelf][1].map(id=>festivals.find(f=>f.id===id));
  const [preview,setPreview]=useState(null);
  const [held,inspect]=useState('');
  const scroll=useRef(null);
  function change(value){
    if(memo)memo.tab=value;
    show(value);
    scroll.current?.scrollTo({y:0,animated:false});
  }
  const dark=preview??t.dark;
  const tap=id=>{if(id!==t.festivalMode)feedback('detent');t.setFestival(id);};
  return <View style={{flex:1}}>
    <GalleryBackdrop tab={tab} shelf={shelf} held={!!held}/>
    <View style={s.bar}>
      <IconButton name="chevron.left" label="返回" onPress={onClose} size={18}/>
      <Label accessibilityRole="header" style={{fontWeight:'600',fontSize:18}}>主题画廊</Label>
      <Pressable accessibilityRole="button" accessibilityLabel={dark?'预览白昼':'预览夜景'}
        onPress={()=>{feedback('select');setPreview(!dark);}} style={s.previewSwitch}>
        <Glass radius={18} style={s.switchLens}>
          <View pointerEvents="none"><Svg width="19" height="19" viewBox="0 0 20 20" accessible={false}>
            <Path fill={t.ink} d={dark?'M9 0h2v3H9z M9 17h2v3H9z M0 9h3v2H0z M17 9h3v2h-3z M7 5h6v2h2v6h-2v2H7v-2H5V7h2z M3 3h2v2H3z M3 15h2v2H3z M15 3h2v2h-2z M15 15h2v2h-2z':
              'M6 1h5v2H8v3H6v5h2v2h3v2h5v-2h3v3h-3v2H6v-2H3v-3H1V6h2V3h3z M14 2h2v2h2v2h-2v2h-2V6h-2V4h2z'}/>
          </Svg></View>
        </Glass>
      </Pressable>
    </View>
    <View style={{width:'100%',maxWidth:560,alignSelf:'center',paddingHorizontal:22}}>
      <GalleryTabs {...{tab,change}}/>
    </View>
    {tab==='festival'&&<View style={{alignSelf:'center',width:'100%',maxWidth:560,paddingHorizontal:22,flexDirection:'row'}}>
      {shelves.map(([title,ids],i)=>{
        const selected=i===shelf;
        return <Pressable key={title} accessibilityRole="tab" accessibilityLabel={title} aria-selected={selected} accessibilityState={{selected}}
          style={({pressed})=>[s.shelf,pressed&&pressedText]} onPress={()=>{
            if(!selected){feedback('select');choose(i);}
            scroll.current?.scrollTo({y:0,animated:false});
          }}>
          <Label numberOfLines={1} maxFontSizeMultiplier={1.25} style={{color:selected?t.accent:t.muted,fontWeight:selected?'700':'500',fontSize:15}}>{title}</Label>
          {selected&&<View style={{width:19,height:3,borderRadius:2,backgroundColor:t.accent,position:'absolute',bottom:2}}/>}
        </Pressable>;
      })}
    </View>}
    <PanelScroll ref={scroll} contentContainerStyle={{paddingHorizontal:22,paddingBottom:t.bottom+32,maxWidth:560,width:'100%',alignSelf:'center'}}>
      <View style={{paddingVertical:4}}>
        <Pressable accessibilityRole="switch" accessibilityLabel="节日自动切换" aria-checked={t.autoFestival}
          accessibilityState={{checked:t.autoFestival}} accessibilityHint="开启后仍可手选，下一新节日才会切换"
          onPress={()=>{feedback('select');t.setAutoFestival(!t.autoFestival);}}
          style={({pressed})=>[s.option,{justifyContent:'space-between'},pressed&&pressedText]}>
          <View style={{flex:1,paddingRight:10}}>
            <Label style={{fontSize:16,fontWeight:'600',color:t.ink}}>节日自动切换</Label>
            <Label style={{fontSize:12,color:t.muted,lineHeight:18}}>保留手选主题，下一新节日再切换</Label>
          </View>
          <View pointerEvents="none" style={{width:48,height:29,borderRadius:15,borderWidth:1,
            borderColor:t.autoFestival?t.accent:t.line,backgroundColor:t.autoFestival?t.accent:t.soft,
            justifyContent:'center',alignItems:t.autoFestival?'flex-end':'flex-start',paddingHorizontal:3}}>
            <View style={{height:21,width:21,borderRadius:11,backgroundColor:t.autoFestival?t.buttonInk:t.muted}}/>
          </View>
        </Pressable>
        <Pressable accessibilityRole="radio" accessibilityLabel="常规外观" aria-checked={t.festivalMode==='off'} accessibilityState={{checked:t.festivalMode==='off'}}
          onPress={()=>tap('off')} style={({pressed})=>[s.option,pressed&&pressedText]}>
          {t.festivalMode==='off'&&<Glyph name="checkmark" size={16} color={t.accent} weight="bold"/>}
          <Label style={{fontSize:16,color:t.festivalMode==='off'?t.accent:t.muted,fontWeight:t.festivalMode==='off'?'700':'400'}}>常规外观</Label>
        </Pressable>
        {t.festivalSaveStatus&&t.festivalSaveStatus!=='saved'&&<Label accessibilityLiveRegion="polite" style={[s.small,{color:t.muted}]}>
          {t.festivalSaveStatus==='newer'?'检测到新版主题设置；本次选择仅在当前会话有效。':'主题设置暂未保存，将在重新读取或下次检查时重试。'}
        </Label>}
      </View>
      {tab!=='festival'?<SceneGallery dark={dark} quiet={tab==='quiet'} apply={tap} play={onPlay}/>:<>
      <Label style={[s.small,{color:t.muted,marginBottom:18}]}>
        {dark!==t.dark?(dark?'Night':'Day')+' preview. Saved themes follow your display settings.':
          t.autoFestival?'下个节日自动换景。长按预览，轻点首页风景可全屏欣赏。':'长按预览，轻点首页风景可全屏欣赏。选「常规外观」恢复壁纸。'}
      </Label>
      {today.length>1&&<View style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:15,marginBottom:8}}>
        <Label style={{color:t.muted}}>今日同庆</Label>
        {today.map(id=><Pressable key={id} accessibilityRole="button" style={s.option}
          onPress={()=>{choose(shelves.findIndex(([,ids])=>ids.includes(id)));tap(id);}}>
          <Label style={{color:t.accent,fontWeight:'600'}}>{festivals.find(x=>x.id===id).title}</Label>
        </Pressable>)}
      </View>}
      {editions.map(f=>{
        const active=t.festivalMode===f.id;
        const c=f[t.dark?'dark':'light'];
        return <Pressable accessibilityRole="radio" accessibilityLabel={f.title} aria-checked={active} accessibilityState={{checked:active}}
          key={f.id} onPress={()=>tap(f.id)} accessibilityHint="长按看完整画面，松手返回"
          delayLongPress={345} onLongPress={()=>{feedback('select');inspect(f.id);}} onPressOut={()=>inspect('')}
          style={({pressed})=>[s.item,pressed&&pressedText]}>
          <View pointerEvents="none" style={{aspectRatio:2.05,borderRadius:21,borderCurve:'continuous',backgroundColor:c.paper}}>
            <View style={[StyleSheet.absoluteFill,{borderRadius:21,borderCurve:'continuous',overflow:'hidden'}]}>
              <FestivalScene id={f.id} dark={dark} preview/>
            </View>
            {active&&<View style={s.applied}>
              <PixelSurface t={c} tint={c.accent} tone="action" compact flat/>
              <Glyph name="checkmark" size={17} color={c.buttonInk} weight="bold"/>
            </View>}
          </View>
          <View style={{paddingHorizontal:3}}>
            <View style={s.title}>
              <Label style={{fontSize:18,fontWeight:'700',letterSpacing:.35}}>{f.subtitle}</Label>
              <Label style={{fontSize:14,fontWeight:'600',color:c.accent}}>{today.includes(f.id)?'今日 · ':''}{f.title}</Label>
            </View>
            <Label style={[s.small,{color:t.muted,marginTop:4}]}>{f.detail}</Label>
          </View>
        </Pressable>;
      })}
      <Label style={[s.small,{color:t.muted}]}>Lunar dates follow the Hong Kong Observatory calendar and your local time.</Label></>}
    </PanelScroll>
    {!!held&&<View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill,{backgroundColor:'#101926f7'}]}>
      <View style={{flex:1,marginTop:8,marginBottom:Math.max(8,t.bottom)}}>
        <FestivalScene id={held} dark={dark} full/>
      </View>
    </View>}
  </View>;
}
const s=StyleSheet.create({
  shelf:{flex:1,minHeight:44,alignItems:'center',justifyContent:'center'},
  bar:{paddingHorizontal:controlEdge,paddingTop:10,minHeight:62,alignItems:'center',flexDirection:'row',justifyContent:'space-between'},
  row:{flexDirection:'row',alignItems:'center',minHeight:48},
  coin:{width:46,height:46,alignItems:'center',justifyContent:'center'},
  letterSound:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',columnGap:8,minHeight:44},
  letterRow:{flexDirection:'row',alignItems:'center',columnGap:10},
  next:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  tool:{minHeight:44,minWidth:48,gap:5,flexDirection:'row',alignItems:'center',justifyContent:'center'},
  option:{minHeight:48,flexDirection:'row',alignItems:'center',gap:6},
  small:{fontSize:14,lineHeight:21},
  item:{gap:13,marginBottom:27},
  title:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',gap:12,flexWrap:'wrap'},
  primary:{minHeight:56,paddingHorizontal:53,paddingVertical:13,justifyContent:'center',alignItems:'center'},
  previewSwitch:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  switchLens:{width:36,height:36,alignItems:'center',justifyContent:'center'},
  applied:{position:'absolute',right:13,top:13,width:34,height:34,alignItems:'center',justifyContent:'center'},
});
