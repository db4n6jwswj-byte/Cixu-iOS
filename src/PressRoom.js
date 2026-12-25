import {controlEdge} from './controlSpacing';
import {SceneResponse,useSceneActive} from './SceneMotion';
import React,{useEffect,useRef,useState} from 'react';
import {Animated,Easing,Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {PanelScroll} from './PanelScroll';
import Svg,{Circle,G,Path,Rect} from 'react-native-svg';
import {Glyph,IconButton,Label,useTheme} from './ui';
import {feedback} from './feedback';
import {stopVoice} from './pronunciation';
import {round,act,prefix,correction} from './typeCase';

const day={paper:'#F9EDD3',ink:'#172F42',type:'#22455A',line:'#DAC6A1',muted:'#725D49',red:'#B2301B',gold:'#EDA441'};
const night={paper:'#282D37',ink:'#FFEDC9',type:'#385166',line:'#424450',muted:'#D5BEA6',red:'#FF8C6A',gold:'#F1B158'};
const serif=Platform.OS==='ios'?'Georgia':'Georgia, serif';
const mono=Platform.OS==='ios'?'Menlo':'monospace';
const ticks=Array.from({length:24},(_,i)=>i);

// A woodcut platen press. Successive impressions turn the six-spoke flywheel
// and feed a fresh line through the rollers.
export function PressArt({dark,compact=false,progress=0,transparent=false}){
  const {paper,gold}=dark?night:day;
  const iron=dark?'#10202F':'#18354A',fine=dark?'#607181':'#527286',rust=dark?'#E66849':'#C84025';
  const page='#FFF2CE',p=Math.min(1,Math.max(0,progress||0));
  return <Svg width="100%" height="100%" viewBox="0 0 320 134" accessible={false}>
    {!transparent&&<Rect width="320" height="134" fill={paper}/>}
    <Circle cx="190" cy="65" r="62" fill={gold} opacity={dark?.19:.48}/>
    <G stroke={rust} strokeWidth=".7" opacity=".64">
      {ticks.map(i=><Path key={i} d={'M190 6v'+(i%3?6:11)} transform={'rotate('+i*15+' 190 65)'}/>)}
    </G>
    <Path fill={rust} d="M20 110h280v3H20zm8 6h225v1H28z"/>
    <Path fill={iron} d="M12 106h296v4H12zm41 12h231v1H53z"/>
    <Path fill={fine} d="M84 122h139v2H84zM39 102h59v4H39zm191 0h58v4h-58z"/>
    <G transform="rotate(-7 88 44)">
      <Path fill={fine} d="M58 25h87v44H58z"/>
      <Path fill={page} d="M55 22h88v44H55z"/>
      <Path fill={rust} d="M61 29h20v19H61zm23 1h48v3H84z"/>
      <Path fill={page} d="M63 45h3l4-13h3l5 13h1v1h-6v-1h2l-1-3h-5l-1 3h2v1h-7z"/>
      <Path fill={rust} d="M69.5 40.5h4L71.4 35z"/>
      <Path fill={iron} d="M84 36h38v2H84zm0 4h47v2H84zm0 4h30v2H84zm-23 8h53v1H61zm0 4h60v1H61z"/>
    </G>
    <Path fill={iron} d="M91 103l23-47 12 1v18h48V31h16v48l15 25h-22l-13-18h-45l-12 17z"/>
    <Path fill={rust} d="M83 96h132v10H83zm9-27h91v7H92z"/>
    <Path fill={fine} d="M89 98h123v2H89zm8-19h76v5H97z"/>
    <Path fill={iron} d="M100 12h87v7h-87zm7 6h73v9h-73zm26 5h18v24h-18zm-23 23h66v12h-66zm-6 9h77v5h-77z"/>
    <Path fill={fine} d="M109 20h70v2h-70zm7 28h54v2h-54zM135 27h4v18h-4z"/>
    <Path stroke={gold} strokeWidth="2" d="M131 32l22-4m-22 10l22-4m-22 10l22-4"/>
    <Rect x="99" y="60" width="85" height="7" rx="3" fill={rust}/>
    <Path fill={page} d="M91 68h86v3H91zM83 88h39v2H83zm0 3h39v2H83zm0 3h39v2H83z"/>
    <Circle cx="207" cy="61" r="43" fill={iron}/>
    <Circle cx="207" cy="61" r="39" stroke={fine} strokeWidth="1.2" fill="none"/>
    <Circle cx="207" cy="61" r="34" fill={dark?'#394452':'#E4BD79'}/>
    <G transform={'rotate('+(p*174+8)+' 207 61)'}>
      {[0,1,2,3,4,5].map(i=><Path key={i} d="M201 61l4-34h5l3 34z" fill={iron} transform={'rotate('+60*i+' 207 61)'}/>)}
      <Circle cx="207" cy="61" r="12" fill={iron}/>
      <Circle cx="207" cy="61" r="7" fill={rust}/>
      <Circle cx="207" cy="61" r="3" fill={page}/>
      <Circle cx="207" cy="24" r="4" fill={gold}/>
    </G>
    <Path fill={rust} d="M32 88h47v14H32zm219-8h25v22h-25z"/>
    <Path fill={iron} d="M41 72h22v16H41zm213 4h19v6h-19zm-3 11h25v10h-25z"/>
    <Path fill={page} d="M45 76h14v2H45zm0 4h10v2H45zm-9 12h33v2H36zm0 4h25v2H36zm221-5h13v2h-13z"/>
    <Path stroke={rust} strokeWidth="2" d="M38 39v12m-6-6h12m228-15v16m-8-8h16"/>
    {!compact&&<G fill={fine}>{ticks.map(i=><Rect key={i} x={16+i%6*6} y={59+Math.floor(i/6)*5} width="1.5" height="1.5"/>)}</G>}
  </Svg>;
}

function Seal({color,motion,text}){
  const value=useRef(new Animated.Value(motion?0:1)).current;
  useEffect(()=>{
    if(!motion){value.setValue(1);return;}
    const stamp=Animated.timing(value,{toValue:1,duration:320,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
    stamp.start();
    return ()=>stamp.stop();
  },[motion,value]);
  return <Animated.View style={{alignSelf:'center',opacity:value,borderWidth:2,borderRadius:3,borderColor:color,
    paddingHorizontal:9,paddingVertical:3,transform:[{rotate:'-7deg'},{scale:value.interpolate({inputRange:[0,.86,1],outputRange:[1.9,.92,1]})}]}}>
    <Label style={{fontSize:16,letterSpacing:3,fontWeight:'800',color}}>{text}</Label>
  </Animated.View>;
}
function Key({text,color,onPress,disabled=false}){
  return <Pressable accessibilityRole="button" accessibilityLabel={text} disabled={disabled}
    accessibilityState={{disabled}} onPress={onPress} style={({pressed})=>[s.key,
      {opacity:disabled?.53:pressed?.62:1}]}>
    <Label style={{fontSize:16,fontWeight:'600',color}}>{text}</Label>
  </Pressable>;
}

function Registration({ink}){
  return <Svg width="16" height="16" viewBox="0 0 16 16" accessible={false}>
    <Circle cx="8" cy="8" r="4" stroke={ink} fill="none" strokeWidth="1"/>
    <Path d="M8 0V16M0 8H16" stroke={ink} strokeWidth="1"/>
  </Svg>;
}
const song=Platform.OS==='ios'?'Songti SC':serif;
function Imprint({dark,small,compact}){
  const c=dark?night:day;
  const h=compact?61:small?88:124;
  return <View style={{height:h,justifyContent:'center'}}>
    {/* Oversized wood type continues through the trim edge. No image box. */}
    <View pointerEvents="none" style={{position:'absolute',right:small?-18:-24,top:0,width:'61%',height:h}}>
      <Svg width="100%" height="100%" viewBox="0 0 210 118" preserveAspectRatio="xMaxYMid meet" accessible={false}>
        <G transform="rotate(-10 150 54)">
          <Path d="M37 83C41 32 100 3 169 11L234 17V103L86 103Q37 104 37 83Z" fill={c.gold} opacity={dark?.27:.64}/>
          <Path d="M50 82C55 22 128 7 187 10L230 11V99H102Q50 99 50 82" fill={c.red}/>
          <G transform="translate(4 -4)">
            <Path fill={c.ink} fillRule="evenodd" d="M71 99V93L83 89L124 9H145L177 89L191 93V99H127V93L140 91L133 71H104L96 90L109 93V99ZM108 62H130L121 35Z"/>
          </G>
          <Path fill={c.paper} fillRule="evenodd" d="M71 99V93L83 89L124 9H145L177 89L191 93V99H127V93L140 91L133 71H104L96 90L109 93V99ZM108 62H130L121 35Z"/>
          <Circle cx="181" cy="31" r="8" fill={c.ink}/>
          <Path d="M43 91H5m49-6H20m29-5H34M181 17V45M167 31H195" stroke={c.paper} strokeWidth="1.2"/>
          <Path d="M53 87H8m42-5H29M65 34H42m34-5H61" stroke={c.red} strokeWidth="2"/>
          {ticks.map(i=><Path key={i} d={'M'+(58+(i*37)%137)+' '+(28+(i*23)%69)+'h'+(i%4+1)} stroke={c.paper} opacity=".45"/>)}
        </G>
      </Svg>
    </View>
    <View style={{width:'51%',transform:[{rotate:'-4deg'}]}}>
      <Label accessibilityRole="header" maxFontSizeMultiplier={1.08} numberOfLines={1} adjustsFontSizeToFit
        style={{fontSize:compact?32:small?36:45,fontWeight:'900',letterSpacing:-1.5,fontFamily:song,color:c.ink}}>活字工坊</Label>
      <Label numberOfLines={1} maxFontSizeMultiplier={1.15} style={{fontFamily:mono,fontWeight:'700',
        fontSize:compact?10:12,letterSpacing:small?2:3,marginLeft:compact?7:15,color:c.red}}>LETTERPRESS</Label>
    </View>
  </View>;
}

function Stamp({text,c,disabled=false,onPress}){
  return <Pressable accessibilityRole="button" accessibilityLabel={text} disabled={disabled} accessibilityState={{disabled}}
    onPress={onPress} style={{minHeight:64,minWidth:135,justifyContent:'center',alignItems:'center'}}>
    {({pressed})=><View style={{paddingHorizontal:28,paddingVertical:15,opacity:disabled?.67:1,
      transform:[{rotate:'-7deg'},{scale:pressed?.91:1}]}}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 145 57" preserveAspectRatio="none" accessible={false}>
          <Path d="M4 29C4 -4 142 -9 142 27S4 66 4 29Z" fill={disabled?'none':c.red} stroke={c.red} strokeWidth="2.7"/>
          <Path d="M9 29C9 1 137 -3 137 27S9 61 9 29Z" fill="none" stroke={disabled?c.red:c.paper} strokeWidth="1.2"/>
          <Path d="M18 30h6m-3 -3v6M121 27h6m-3 -3v6" stroke={disabled?c.red:c.paper} strokeWidth="1.4"/>
          {ticks.map(i=><Path key={i} d={'M'+(30+i*3.6)+' '+(i%2?8+(i%5):45+i%5)+'h2'} stroke={c.paper} opacity=".58"/>)}
        </Svg>
      </View>
      <Label maxFontSizeMultiplier={1.2} style={{fontFamily:song,fontSize:17,fontWeight:'900',letterSpacing:.6,color:disabled?c.red:c.paper}}>{text}</Label>
    </View>}
  </Pressable>;
}

const scattered=[-5,3,-2,5,-3,3,1,-4,6,-1,2,-4];
function Sort({slot,letter,used,small,compact,c,motion,onPress}){
  const tilt=scattered[slot%scattered.length];
  const picked=useRef(new Animated.Value(used?1:0)).current;
  useEffect(()=>{
    if(!motion){picked.setValue(used?1:0);return;}
    const move=Animated.timing(picked,{toValue:used?1:0,duration:225,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
    move.start();
    return ()=>move.stop();
  },[motion,picked,used]);
  const y=compact?tilt*.48:tilt;
  return <Pressable accessibilityRole="button" accessibilityLabel={'活字 '+letter} accessibilityState={{disabled:used}}
    disabled={used} onPress={onPress} style={({pressed})=>[s.sort,{opacity:pressed?.6:1},{minWidth:compact?45:small?47:55,minHeight:compact?46:small?54:66}]}>
    <Animated.View style={{opacity:picked.interpolate({inputRange:[0,1],outputRange:[1,.32]}),
      transform:[{rotate:tilt+'deg'},{translateY:picked.interpolate({inputRange:[0,.45,1],outputRange:[y,y-9,y]})},
      {scale:picked.interpolate({inputRange:[0,1],outputRange:[1,.69]})}]}}>
      <Label maxFontSizeMultiplier={1.14} style={{fontFamily:serif,fontSize:letter.length>2?20:letter.length>1?26:
        (compact?32:small?37:43)+(slot%3)*2,fontWeight:'700',color:c.ink}}>{letter}</Label>
    </Animated.View>
    {used&&<View pointerEvents="none" style={{position:'absolute',transform:[{rotate:'-29deg'}],backgroundColor:c.red,height:2,width:28}}/>}
  </Pressable>;
}

export function PressRoom({cards,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher=null,active=true}){
  const signature=JSON.stringify([sourceLabel,cards.map(c=>[c.id,c.word,c.meaning])]);
  return <Workshop key={signature} {...{cards,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher,active,signature}}/>;
}
function Workshop({cards,onSpeak,onClose,onDetail,memo,sourceLabel,onSource,switcher,active,signature}){
  const t=useTheme(),c=t.dark?night:day;
  const motion=useSceneActive(t,active);
  const {width,height}=useWindowDimensions();
  const small=height<760||width<365;
  const compact=height<640;
  const [book,update]=useState(()=>memo?.printShop?.signature===signature?memo.printShop.book:round(cards));
  const live=useRef(book),scroll=useRef(null),lock=useRef(0);
  const {pages,index,order,missed,state,skipped}=book;
  const page=pages[index],n=pages.length;
  const printed=state==='printed',wrong=state==='wrong',full=page&&order.length===page.letters.length;
  const repeat=page&&missed.includes(page.id);
  useEffect(()=>{if(memo)memo.printShop={signature,book:live.current};},[memo,signature]);
  useEffect(()=>{if(active)return ()=>{stopVoice();};},[active]);
  function save(next){
    if(memo)memo.printShop={signature,book:next};
    live.current=next;
    update(next);
  }
  function goTop(){
    stopVoice();
    scroll.current?.scrollTo({y:0,animated:false});
  }
  function enter(action){
    if(!active||live.current.index!==index||action==='next'&&Date.now()<lock.current)return;
    const next=act(live.current,action);
    if(next===live.current)return;
    if(next.state==='printed'){lock.current=Date.now()+350;goTop();}
    if(action==='next')goTop();
    save(next);
    feedback(action==='swap'?'change':next.state==='wrong'?'miss':next.state==='printed'?'know':action==='undo'?'undo':
      action==='next'?(next.index===n?'complete':'next'):'detent');
  }
  function pressAgain(ids){
    feedback('start');
    goTop();
    save(round(cards,ids));
  }
  const proofText=page&&!printed?page.layout.map(k=>typeof k==='number'?page.tray[order[k]]||'·':k).join(''):'';
  const meta={fontSize:13,color:c.muted,lineHeight:19};
  const pair=wrong?correction(page,order):null;
  const note=pair?'第 '+(pair[0]+1)+' 格需要调整，可与第 '+(pair[1]+1)+' 格交换':
    state==='corrected'?'活字已归位，请核对后盖印':
    state==='hint'?'已补入一枚活字，本词留到稍后重印':
    page?.letters.some(l=>l.length>1)?'按顺序选择字块，标点已排好':'点活字排版，点校样可撤回一枚';
  const number=String(Math.min(index+1,n)).padStart(2,'0'),total=String(n).padStart(2,'0');
  const proofSize=page?.word.length>15?21:compact?26:small?29:36;
  return <View style={{flex:1,backgroundColor:c.paper}}>
    <View style={[s.row,{marginHorizontal:controlEdge,paddingTop:8,paddingBottom:4,justifyContent:'flex-start',gap:6}]}>
      <IconButton name="chevron.left" label="返回" color={c.ink} size={18} onPress={onClose}/>
      <Pressable accessibilityRole="button" accessibilityLabel={'切换词源，'+sourceLabel} onPress={onSource}
        style={({pressed})=>[s.row,{minHeight:44,gap:6,flexShrink:1,opacity:pressed?.5:1}]}>
        <Label numberOfLines={1} style={{color:c.ink,fontSize:15,fontWeight:'600',flexShrink:1}}>{sourceLabel}</Label>
        <Glyph name="chevron.down" color={c.ink} size={12}/>
      </Pressable>
      <View style={{flexGrow:1}}/>
      {switcher}
    </View>
    <PanelScroll ref={scroll} contentContainerStyle={[s.page,{paddingHorizontal:controlEdge,paddingBottom:Math.max(t.bottom+16,24)}]}>
      <Imprint dark={t.dark} small={small} compact={compact}/>
      {page?<View style={{flexGrow:1,gap:compact?5:small?8:16,paddingTop:compact?6:small?9:17}}>
        <View style={[s.row,{gap:small?6:11}]}>
          <View style={{alignItems:'flex-start'}}>
            <Label maxFontSizeMultiplier={1.08} style={{fontFamily:serif,fontWeight:'700',fontSize:small?32:46,color:c.red,letterSpacing:-1}}>{number}</Label>
            <Label maxFontSizeMultiplier={1.08} style={{fontFamily:mono,color:c.muted,fontSize:12}}>{'/ '+total}</Label>
          </View>
          <Label style={{fontSize:small?16:18,lineHeight:small?23:26,fontWeight:'600',flex:1,color:c.ink,paddingLeft:small?4:9}}>{page.clue}</Label>
          <IconButton label="听读音" name="speaker.wave.2" color={c.red} onPress={()=>{feedback('listen');onSpeak(page.word);}}/>
        </View>
        {printed?<View style={{gap:20,paddingTop:10,flexGrow:1}}>
          <View style={{paddingVertical:small?9:18,gap:26}}>
            <View style={s.row}>
              <Registration ink={c.muted}/>
              <Label style={{fontFamily:mono,fontSize:13,color:c.muted}}>PROOF  /  {number}</Label>
            </View>
            <Label accessibilityLiveRegion="polite" style={{fontFamily:serif,fontSize:page.word.length>14?29:40,color:c.ink}}>{page.word}</Label>
            <View style={[s.row,{borderTopWidth:1,borderColor:c.line,paddingTop:15}]}>
              <Registration ink={c.muted}/>
              <Seal color={c.red} motion={motion} text={!full?'答案留样':repeat?'校印留样':'校印通过'}/>
            </View>
          </View>
          {repeat&&<Label style={meta}>{full&&prefix(page,order)===order.length?'已排对，完成后可再印一次':'已保留这个词，完成后可再印一次'}</Label>}
          <View style={[s.row,{flexWrap:'wrap'}]}>
            <Key text="查看词条" color={c.muted} onPress={()=>onDetail(cards[page.id])}/>
            <Stamp text={index+1===n?'查看印样':'下一张'} c={c} onPress={()=>enter('next')}/>
          </View>
        </View>:<>
          <Pressable accessibilityRole="button" accessibilityLabel={'已排 '+order.length+' 格，'+proofText+'，撤回最后一枚'}
            disabled={!order.length} onPress={()=>enter('undo')} style={{paddingVertical:compact?1:small?4:8,minHeight:52}}>
            <View style={[s.row,{justifyContent:'flex-start',gap:8}]}>
              <Registration ink={c.red}/>
              <Label style={{fontFamily:mono,fontSize:12,color:c.muted}}>校样　{order.length} / {page.letters.length}</Label>
            </View>
            <SceneResponse id="press" enabled={motion} event={index+':'+order.length+':'+state}><Label style={{fontFamily:mono,fontSize:proofSize,marginTop:compact?1:7,marginBottom:compact?1:9,
              letterSpacing:page.word.length>12?1:3,color:wrong?c.red:c.ink}}>{proofText}</Label></SceneResponse>
            <View style={{height:2,width:'100%',backgroundColor:wrong?c.red:c.line,marginBottom:compact?4:8}}>
              <View style={{height:2,width:`${100*order.length/page.letters.length}%`,backgroundColor:c.red}}/>
            </View>
            <Label accessibilityLiveRegion="polite" style={[meta,{color:wrong?c.red:c.muted}]}>{note}</Label>
          </Pressable>
          <View style={[s.tray,{maxWidth:480,paddingVertical:compact?0:7,rowGap:small?0:7}]}>
            {page.tray.map((letter,i)=><Sort key={index+'-'+i} slot={i} letter={letter} used={order.includes(i)}
              small={small} compact={compact} c={c} motion={motion} onPress={()=>enter(i)}/>)}
          </View>
          <View style={s.wrap}>
            <Key text="撤回" color={c.ink} disabled={!order.length} onPress={()=>enter('undo')}/>
            <Key text="清版" color={c.ink} disabled={!order.length} onPress={()=>enter('reset')}/>
            <Key text="提示" color={c.red} disabled={full&&prefix(page,order)===order.length} onPress={()=>enter('hint')}/>
            <Key text="看答案" color={c.muted} onPress={()=>enter('reveal')}/>
          </View>
          <View style={[s.row,{gap:8,paddingTop:small?0:9,flexWrap:'wrap'}]}>
            {pair?<Key text="换位校正" color={c.red} onPress={()=>enter('swap')}/>:
              <Label style={[meta,{flexShrink:1}]}>练习不计入学习计划</Label>}
            <Stamp text="校对并盖印" c={c} disabled={!full} onPress={()=>enter('check')}/>
          </View>
        </>}
      </View>:<View style={{gap:14,marginTop:22}}>
        <Label accessibilityRole="header" style={{fontWeight:'700',fontSize:25,color:c.ink}}>
          {n?'独立排对 '+(n-missed.length)+' / '+n+' 词':'这组没有可拼排的词'}</Label>
        {skipped>0&&<Label style={meta}>已略过 {skipped} 个过长或无法打乱的词条。</Label>}
        {missed.length>0&&<View style={{alignSelf:'flex-end'}}><Stamp text={'重印 '+missed.length+' 个难词'} onPress={()=>pressAgain(missed)} c={c}/></View>}
        <View style={s.wrap}>
          {n>0&&<Key text="整组再印" color={c.red} onPress={()=>pressAgain()}/>}
          <Key text="换一组" color={c.ink} onPress={onSource}/>
        </View>
        {pages.map(p=><Pressable key={p.id} accessibilityRole="button" onPress={()=>onDetail(cards[p.id])}
          style={({pressed})=>[s.row,{minHeight:48,gap:12,opacity:pressed?.52:1}]}>
          <Label style={{fontSize:21,flex:1,color:c.ink,fontFamily:serif}}>{p.word}</Label>
          <Label style={[meta,{color:missed.includes(p.id)?c.red:c.muted}]}>{missed.includes(p.id)?'重印':'通过'}</Label>
          <Glyph size={13} name="chevron.right" color={c.muted}/>
        </Pressable>)}
      </View>}
    </PanelScroll>
  </View>;
}
const s=StyleSheet.create({
  page:{width:'100%',maxWidth:600,alignSelf:'center',flexGrow:1},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  wrap:{flexDirection:'row',alignItems:'center',justifyContent:'space-around',flexWrap:'wrap'},
  key:{minWidth:44,minHeight:48,justifyContent:'center',alignItems:'center',paddingHorizontal:6},
  tray:{flexDirection:'row',alignItems:'center',alignSelf:'center',justifyContent:'center',flexWrap:'wrap',columnGap:2,width:'100%',flexGrow:1,alignContent:'center'},
  sort:{alignItems:'center',justifyContent:'center',paddingHorizontal:2},
});
