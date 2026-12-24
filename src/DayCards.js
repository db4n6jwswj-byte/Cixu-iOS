import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Animated, AppState, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet,
  Text, View, useWindowDimensions} from 'react-native';
import {SvgXml} from 'react-native-svg';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Glass, Glyph, IconButton, Label, pressedText, useTheme} from './ui';
import {feedback} from './feedback';
import {primeVoice, stopVoice} from './pronunciation';
import {studyExamples} from './dictionary';
import {guideExamples} from './readingGuide';
import {commonMeaning} from './meaningGuide';
import {studySwipe} from './studySwipe';
import {dayAlbum, dayRows, dayStep, localDay, restoreDay, shuffleDay} from './dayCardsData';

const native=Platform.OS!=='web';
const serif=Platform.select({ios:'Georgia',web:'Georgia, "Times New Roman", serif',default:'serif'});
const mono=Platform.select({ios:'Menlo',web:'ui-monospace, monospace',default:'monospace'});
// Artwork bleeds to the paper edge. Labels, including the ones above the
// paper, share a single reading margin relative to the actual sheet width.
const edge=16;
const paperInset=cardWidth=>Math.max(19,Math.min(30,Math.round(cardWidth*.07)));
const two=n=>String(n).padStart(2,'0');
const inkDay={stock:'#fffaf0',ink:'#202e36',secondary:'#566463',seal:'#a43f2b',line:'#d9ceba'};
const inkNight={stock:'#303d4b',ink:'#fffaed',secondary:'#c9d3da',seal:'#ffb193',line:'#536576'};
const plates=[
  {name:'天坛 · 祈年殿',day:['#f3b377','#d6d8be','#a6beb2','#658885','#244f56'],night:['#e6ac78','#475553','#476560','#669189','#accbbd']},
  {name:'琼岛 · 白塔',day:['#e99971','#dee6de','#a1c7cd','#678fa7','#315873'],night:['#e9a185','#40546a','#4d7287','#79a5ba','#bfdadf']},
  {name:'长城 · 敌楼',day:['#f2ad71','#f0d9ac','#d6b18a','#b26f50','#774534'],night:['#f8c07a','#544953','#895b4d','#b57a5c','#edb794']},
];

// Hand-cut silhouettes, with the same registration across paper colours.
// No bitmap assets, additional fonts, remote fetches or per-frame SVG edits.
function pressPlate(plate,dark) {
  const [sun,fog,far,middle,ink]=plates[plate][dark?'night':'day'];
  const stock=(dark?inkNight:inkDay).stock;
  const path=(color,d)=>'<path fill="'+color+'" d="'+d+'"/>';
  const stroke=(color,d,w=1)=>'<path fill="none" stroke="'+color+'" stroke-width="'+w+'" d="'+d+'"/>';
  const dot=(color,x,y,r)=>'<circle fill="'+color+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const birds=stroke(ink,'M61 42q5 0 8 4q3-6 8-7m7-11q4 0 7 3q2-5 7-6m11 22q3 0 6 3q2-4 6-5',1.3);
  let print=dot(sun,plate===2?103:263,plate===1?55:59,plate===2?32:26)+
    stroke(stock,plate===2?'M57 73H118M94 79h50':'M212 58h52M242 66h70',2)+
    stroke(far,plate===2?'M192 33h53m-28 5h51':'M300 39h31M279 44h39M21 64h92M5 69h75');
  if (plate===0) {
    // Qinian Dian, triple eaves over a three-tiered marble platform.
    print+=birds+
      path(fog,'M0 94L22 83L44 88L82 72L95 74L122 62L165 79L211 63L243 81L279 72L311 81L337 69L360 74V190H0Z')+
      path(far,'M0 103L25 94L60 101L72 93L103 90L146 105L226 100L271 90L301 98L319 91L360 88V190H0Z');
    for(let i=0;i<3;i++){
      const scale=1+i*.24,top=49+i*22;
      print+='<g transform="translate(180 '+top+') scale('+scale+' 1)">'+
        path(ink,i?'M-22 -6Q-32 1 -50 2L-44 6H44L50 2Q32 1 22 -6Z':
          'M0 -29 Q-9 -10 -41 -1L-49 0L-42 5H42L49 0L41 -1Q9 -10 0 -29Z')+
        path(middle,'M-35 5H35V23H-35Z')+stroke(ink,'M-35 5h70M-35 8h70M-34 9v13M34 9v13M0 9v13',1.6)+
        stroke(stock,'M-29 9v13M-18 9v13M-7 9v13M7 9v13M18 9v13M29 9v13')+
        (i===0?stroke(middle,'M-32 -1L-5 -20M-19 -1L-3 -20M19 -1L3 -20M32 -1L5 -20'):'')+'</g>';
    }
    print+=dot(ink,180,19,3.1)+stroke(ink,'M180 13V22')+
      path(ink,'M0 126V112L9 96L12 113L20 88L25 111L31 97L39 115L51 99L62 116L79 91L87 111L104 101L131 119H230L248 102L255 110L266 90L276 112L284 93L296 110L314 97L323 110L330 83L339 103L346 95L360 115V190H0Z')+
      path(fog,'M110 114H250V122H260V129H273V138H87V129H100V122H110Z')+
      stroke(middle,'M104 122H255M95 129H265M88 137H273',1.3)+
      path(stock,'M170 114H190L205 139H155Z')+stroke(far,'M168 119H192M165 124H195M162 129H198M159 134H201')+
      path(middle,'M0 154L91 142H264L360 157V190H0Z')+
      path(ink,'M0 165L116 144H243L360 170V190H0Z')+
      path(far,'M147 139H213L325 190H35Z')+path(fog,'M167 139H193L237 190H123Z')+
      stroke(middle,'M133 146H228M111 155H250M89 166H271M55 181H304');
  } else if (plate===1) {
    print+=birds+path(fog,'M0 101L33 87L65 96L100 83L158 103L218 85L254 92L288 79L331 92L360 86V133H0Z')+
      path(far,'M0 111L85 104L126 98L171 76L205 80L228 97L278 104L360 111V130H0Z')+
      path(middle,'M63 122Q95 89 138 95Q143 84 162 88L187 66L222 83Q244 81 254 103Q276 93 297 122Z')+
      path(ink,'M173 36L187 30L202 36L198 38H176ZM182 39H193V63H182ZM164 91H212V95H164Z')+
      path(dark?ink:stock,'M184 28L187 20L191 28ZM181 41H194L197 60Q216 73 201 83L205 91H170L174 83Q159 73 178 60Z')+
      stroke(middle,'M181 41H194L197 60Q216 73 201 83L205 91H170L174 83Q159 73 178 60Z',1.2)+
      stroke(ink,'M187 18V30M181 42H194M180 46H195M180 50H195M179 54H196M178 58H197M174 82H201M173 86H203M171 89H204')+
      path(ink,'M0 121L9 104L14 112L21 98L30 111Q60 96 76 119L90 114L107 93L116 108L128 87L134 106Q143 97 160 102L175 114L190 95L203 111L216 98L238 112L261 89L269 112Q293 98 302 116L330 99L348 114L360 96V127H0Z')+
      path(far,'M0 128H360V190H0Z')+
      stroke(stock,'M0 132H235M242 132h41M303 132h57M20 138h65M94 138h48M143 135h61M154 139h72M159 143h52M167 150h55M175 154h23M164 160h53M185 165h15M239 146h64M311 146h49M121 158H69M0 167h80M289 175h82M221 182h43M122 180h49',2)+
      path(ink,'M52 154Q81 159 104 153L96 161H62ZM64 153L73 146H91L99 153Z')+
      stroke(middle,'M40 164H105M0 175h61M290 161h33M250 155h90M103 169h15',1.5);
  } else {
    print+=stroke(ink,'M251 18q5 0 8 4q3-6 8-7m15 16q3 0 6 3q2-4 6-5',1.4)+
      path(fog,'M0 86L27 74L65 85L113 60L130 72L167 57L187 71L245 39L286 68L303 56L360 70V190H0Z')+
      path(far,'M0 123L36 96L70 111L119 84L136 92L188 78L236 87L276 74L298 79L347 63L360 71V190H0Z')+
      path(middle,'M0 110L34 119L83 96L125 118L167 102L221 114L311 83L360 80V190H0Z')+
      path(ink,'M0 160Q70 150 95 131Q129 98 185 98Q220 73 265 84Q320 92 360 126V190H0Z')+
      path(far,'M0 98L12 95Q29 104 70 112T147 95Q165 86 236 89L227 99Q164 95 154 105Q115 135 73 125T0 107Z')+
      path(fog,'M0 92Q35 109 72 109T143 91Q172 76 236 83L235 91Q167 83 148 97Q110 123 71 116T0 99Z')+
      path(ink,'M60 112L62 89H58V85L75 80L94 85V89H90L93 114ZM201 92L206 55H202V51L227 44L254 51V55H250L256 96Z')+
      stroke(fog,'M61 89H91M204 55H250M206 78H253M213 62v8M222 62v8M232 62v8M242 62v8M69 94v7M77 94v7M85 94v7',2.4)+
      path(middle,'M227 92L243 93Q276 104 255 118T293 152L295 190H102Q137 142 218 122T227 92Z')+
      stroke(fog,'M225 92Q274 105 211 121T96 190M245 93Q281 104 261 118T315 156L339 190',6)+
      stroke(far,'M222 116H266M198 128H254M161 144H278M128 165H311',1.6);
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 190" preserveAspectRatio="xMidYMax meet">'+print+'</svg>';
}

function Postmark({color}) {
  const xml='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 66" fill="none" stroke="'+color+'">'+
    '<path d="M0 28q10-6 20 0t20 0t11-3M0 35q10-6 20 0t20 0t11-3M0 42q10-6 20 0t20 0t11-3"/>'+
    '<circle cx="76" cy="33" r="30" stroke-width="2"/><circle cx="76" cy="33" r="26"/>'+
    '<path stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M74 16l4 4M60 23h32M65 28h22v8H65zM76 37v12l-5-1M68 41l-6 6M84 41l6 6"/></svg>';
  return <View pointerEvents="none" accessible={false} style={s.postmark}><SvgXml xml={xml} width="100%" height="100%"/></View>;
}

function dateText(time) {
  const d=new Date(time);
  return (d.getMonth()+1)+' 月 '+d.getDate()+' 日';
}
function issue(item) {
  const stamp=new Date(item.time);
  const type=item.learn?(item.review?'新学 · 复习':'新学'):'复习';
  return type+'  '+two(stamp.getHours())+':'+two(stamp.getMinutes());
}
function heading(word,width) {
  const longest=word.split(/\s+/).reduce((n,part)=>Math.max(n,part.length),0);
  return Math.max(23,Math.min(width*.163,64,(width-44)/(.54*Math.max(1,longest))));
}

function Artwork({plate,dark}) {
  const xml=useMemo(()=>pressPlate(plate,dark),[plate,dark]);
  return <View pointerEvents="none" accessible={false} style={s.plate}>
    <SvgXml xml={xml} width="100%" height="100%"/>
  </View>;
}

function paperProps(colors) {
  return [s.paper,{backgroundColor:colors.stock}];
}
function Front({item,plate,width,colors,dark,press,compact,preview}) {
  const {word,deck}=item.card;
  const inset=paperInset(width);
  const ipa=require('./ipa').cardPhonetic(item.card);
  const fontSize=heading(word,width);
  const name=plates[plate].name;
  const face=<View style={s.face}>
    <View style={[s.meta,{paddingHorizontal:inset,paddingVertical:compact?18:inset}]}>
      <View style={s.flex}>
        <Text style={[s.issue,{color:colors.seal}]}>{issue(item)}</Text>
        <Text numberOfLines={2} style={[s.deck,{color:colors.secondary}]}>{deck}</Text>
      </View>
      {!compact&&<Postmark color={colors.seal}/>}
    </View>
    <View style={s.heading}>
      <Text adjustsFontSizeToFit numberOfLines={native&&word.length<=20?1:undefined} minimumFontScale={.46}
        style={[s.word,{fontSize,color:colors.ink,letterSpacing:-fontSize*.027}]} accessibilityLanguage="en-US">{word}</Text>
      {!!ipa&&<Text style={[s.ipa,{color:colors.secondary}]}>{ipa.startsWith('/')||ipa.startsWith('[')?ipa:'/'+ipa+'/'}</Text>}
    </View>
    <View style={[s.caption,{paddingHorizontal:inset}]}>
      <Text style={[s.name,{color:colors.secondary}]}>{name}</Text>
      <Text style={[s.serial,{color:colors.secondary}]}>BJ  ·  {two(plate+1)}</Text>
    </View>
    <Artwork {...{plate,dark}}/>
  </View>;
  return preview?<View style={paperProps(colors)}>{face}</View>:
    <ScrollView style={paperProps(colors)} contentInsetAdjustmentBehavior="never" contentContainerStyle={s.grow}
      bounces={false} alwaysBounceVertical={false} scrollsToTop={false}>
      <Pressable {...press} style={s.grow} accessibilityRole="button" accessibilityLabel={word+'，'+issue(item)+'，查看释义'}
        accessibilityHint="点按翻面，长按暂看释义，左右滑动换卡。随手刷不计入学习。">{face}</Pressable>
    </ScrollView>;
}

function Reverse({item,colors,example,press,compact,width}) {
  const {word}=item.card;
  const {meaning,focus}=commonMeaning(item.card);
  const head=focus?meaning.indexOf(focus):-1;
  return <ScrollView style={paperProps(colors)} contentInsetAdjustmentBehavior="never" contentContainerStyle={s.grow}
    bounces={false} alwaysBounceVertical={false} scrollsToTop={false}>
    <Pressable {...press} accessibilityRole="button" accessibilityHint="点按返回单词正面"
      style={[s.grow,s.reverse,{paddingHorizontal:paperInset(width),paddingVertical:compact?19:28}]}>
      <Text style={[s.issue,{color:colors.seal}]}>{issue(item)}</Text>
      <Text style={[s.answerWord,{color:colors.ink}]} accessibilityLanguage="en-US">{word}</Text>
      <Text style={[s.meaning,{color:colors.ink}]}>{head<0?meaning:<>{meaning.slice(0,head)}<Text style={{fontWeight:'800'}}>{focus}</Text>{meaning.slice(head+focus.length)}</>}</Text>
      {!!example?.en&&<View style={[s.example,{borderColor:colors.line}]}>
        <Text style={[s.en,{color:colors.ink}]} accessibilityLanguage="en-US">{example.en}</Text>
        {!!example.zh&&<Text style={[s.zh,{color:colors.secondary}]}>{example.zh}</Text>}
      </View>}
    </Pressable>
  </ScrollView>;
}

// The two faces rotate in separate half-turns so reverse text is never
// mirrored. Preserve the responding Pressable throughout a press-and-hold.
function Flip({item,colors,plate,width,dark,back,example,compact,reduced,onFlip}) {
  const rotation=useRef(new Animated.Value(back?1:0)).current;
  const [peeking,setPeeking]=useState(false);
  const hold=useRef(false);
  const show=peeking?!back:back;
  useLayoutEffect(()=>{
    const target=show?1:0;
    if (reduced) {rotation.setValue(target);return;}
    const turn=Animated.timing(rotation,{toValue:target,duration:peeking?165:280,
      easing:Easing.inOut(Easing.cubic),useNativeDriver:native});
    turn.start();
    return ()=>turn.stop();
  },[show,rotation,peeking,reduced]);
  const press={
    delayLongPress:315,
    onPressIn:()=>{hold.current=false;},
    onPress:()=>{if (!hold.current) onFlip();},
    onLongPress:()=>{hold.current=true;feedback('select');setPeeking(true);},
    onPressOut:()=>{if (hold.current) setPeeking(false);},
  };
  const frame=(reverse,face)=>{
    const hidden=!!back!==reverse;
    const opacity=rotation.interpolate({inputRange:[0,.498,.502,1],outputRange:reverse?[0,0,1,1]:[1,1,0,0]});
    const tilt=rotation.interpolate({inputRange:[0,.5,1],outputRange:reverse?['90deg','90deg','0deg']:['0deg','-90deg','-90deg']});
    return <Animated.View pointerEvents={hidden?'none':'auto'} accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden?'no-hide-descendants':'auto'} style={[StyleSheet.absoluteFill,
        {opacity,transform:reduced?[]:[{perspective:1450},{rotateY:tilt}]}]}>{face}</Animated.View>;
  };
  return <>
    {frame(false,<Front {...{item,plate,width,colors,dark,press,compact}} preview={false}/>)}
    {frame(true,<Reverse {...{item,colors,example,press,compact,width}}/>)}
  </>;
}

function ActionKey({icon,title,disabled=false,onPress,primary=false,finish=false}) {
  const t=useTheme();
  const {fontScale}=useWindowDimensions();
  const large=fontScale>1.15;
  const wide=primary&&title.length>2;
  const color=primary?t.accent:t.ink;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled}
    accessibilityHint={primary?'随手刷不计入学习。长按词卡可暂看另一面。':undefined}
    accessibilityState={{disabled}} style={[s.key,primary&&s.mainKey,wide&&{minWidth:166},disabled&&s.disabled]} onPress={onPress}>
    {({pressed})=>primary?<Glass radius={27} style={[s.flip,{paddingHorizontal:large?9:13}]}>
      <View style={[s.flipText,{gap:large?6:9},pressed&&pressedText]}>
        <Glyph name={icon} size={20} color={color} weight="medium"/>
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.6} style={[s.legend,{color}]}>{title}</Label>
      </View>
    </Glass>:<View style={[finish&&{alignSelf:'stretch'},pressed&&pressedText]}>
      {finish?<Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25} style={[s.legend,{color}]}>看完</Label>:
        <Glyph name={icon} size={icon.startsWith('chevron')?19:22} color={color} weight="medium"/>}
    </View>}
  </Pressable>;
}

function Ending({count,colors,dark,day,previous,repeat,width,preview=false}) {
  const hasCards=count>0;
  const message=hasCards?'这 '+count+' 张都看过了':'今天还没有词卡';
  const note=hasCards?'随手刷不改变学习记录。':'学过或复习过的词会自动出现在这里。';
  const content=<View style={s.face}>
    <View style={[s.empty,{paddingHorizontal:paperInset(width)}]}>
      <Text style={[s.issue,{color:colors.seal}]}>{dateText(day)}</Text>
      <Text accessibilityRole="header" style={[s.finished,{color:colors.ink}]}>{message}</Text>
      <Text style={[s.note,{color:colors.secondary}]}>{note}</Text>
      {(hasCards||previous)&&<Pressable onPress={hasCards?repeat:previous} accessibilityRole="button"
        style={({pressed})=>[s.repeat,pressed&&pressedText]}>
        <Text style={[s.cta,{color:colors.seal}]}>{hasCards?'再刷一遍':'看看上一学习日'}</Text>
      </Pressable>}
    </View>
    <Artwork plate={hasCards?2:1} dark={dark}/>
  </View>;
  return preview?<View style={paperProps(colors)}>{content}</View>:
    <ScrollView style={paperProps(colors)} contentContainerStyle={s.grow} bounces={false} scrollsToTop={false}
      contentInsetAdjustmentBehavior="never">{content}</ScrollView>;
}


// Keep the finger-bound value out of React state. Commit only after release,
// and place the next mounted card exactly over its preview before repaint.
function useDeckMotion({count,position,width,reduced,reader,step,identity}) {
  const dx=useRef(new Animated.Value(0)).current;
  const current=useRef(null);
  const lock=useRef(false);
  const drag=useRef(null);
  const can=direction=>position+direction>=0&&position+direction<=count;
  const reset=()=>{
    drag.current=null;
    if (reduced) {dx.setValue(0);return;}
    Animated.spring(dx,{toValue:0,damping:30,stiffness:390,mass:.65,useNativeDriver:native}).start();
  };
  const move=(direction,speed=0)=>{
    if(lock.current)return;
    if(!can(direction))return reset();
    drag.current=null;
    stopVoice();
    feedback(direction>0?'next':'undo');
    if (reduced) {step(direction);return;}
    lock.current=true;
    Animated.timing(dx,{toValue:-direction*width*1.28,duration:Math.max(125,225-70*Math.abs(speed)),
      easing:Easing.out(Easing.cubic),useNativeDriver:native}).start(({finished})=>{
      if (finished) step(direction);
      else lock.current=false;
    });
  };
  current.current={identity,reader,can,width,reduced,reset,move};
  useLayoutEffect(()=>{
    dx.stopAnimation();dx.setValue(0);lock.current=false;drag.current=null;
    return ()=>dx.stopAnimation();
  },[dx,identity,width,reduced]);
  const swipe=useMemo(()=>{
    let x0,y0,start,skip;
    function track(x,y) {
      const cfg=current.current;
      if (!drag.current||cfg.identity!==start) return;
      const {detent}=drag.current.move(x,y);
      const ok=cfg.can(-Math.sign(x));
      if(detent&&ok) feedback('detent');
      if(!cfg.reduced) dx.setValue(ok?x:Math.tanh(x/90)*24);
    }
    return PanResponder.create({
      onStartShouldSetPanResponderCapture:(_,g)=>{
        start=current.current.identity;skip=g.numberActiveTouches!==1||lock.current||current.current.reader;
        return false;
      },
      onMoveShouldSetPanResponderCapture:(_,g)=>{
        if (g.numberActiveTouches!==1||Math.abs(g.dy)>12&&Math.abs(g.dy)>Math.abs(g.dx))skip=true;
        if (skip||lock.current||current.current.identity!==start||Math.abs(g.dx)<8||Math.abs(g.dx)<Math.abs(g.dy)*1.4)return false;
        x0=g.dx;y0=g.dy;return true;
      },
      onPanResponderGrant:()=>{dx.stopAnimation();drag.current=studySwipe(current.current.width);track(x0,y0);},
      onPanResponderMove:(_,g)=>{
        if(g.numberActiveTouches!==1){current.current.reset();return;}
        track(x0+g.dx,y0+g.dy);
      },
      onPanResponderRelease:(_,g)=>{
        const dir=drag.current?.finish(x0+g.dx,y0+g.dy,g.vx);
        if (!dir||current.current.identity!==start){current.current.reset();return;}
        current.current.move(-dir,g.vx);
      },
      onPanResponderTerminate:()=>current.current.reset(),
    });
  },[dx]);
  const tilt=dx.interpolate({inputRange:[-width,0,width],outputRange:['-7deg','0deg','7deg'],extrapolate:'clamp'});
  /** @type {import('react-native').Animated.WithAnimatedValue<import('react-native').ViewStyle>} */
  const style={transform:reduced?[]:[{translateX:dx},{rotate:tilt}]};
  function preview(direction) {
    const amt=Animated.multiply(dx,-direction);
    const opacity=amt.interpolate({inputRange:[0,18],outputRange:[0,1],extrapolate:'clamp'});
    const scale=amt.interpolate({inputRange:[0,width*.8],outputRange:[.966,1],extrapolate:'clamp'});
    return {opacity,transform:[{scale}]};
  }
  return {handlers:swipe.panHandlers,style,preview,move,lock};
}

function Deck({rows,day,marks,previous,onSpeak,onDetail,width,compact}) {
  const t=useTheme();
  const colors=t.dark?inkNight:inkDay;
  const [saved,setSaved]=useState(()=>marks.day===day?marks.session:null);
  const session=useMemo(()=>restoreDay(rows,saved),[rows,saved]);
  const {order,position,back}=session;
  const count=order.length;
  const item=rows.get(order[position]);
  const example=useMemo(()=>item?guideExamples(item.card,studyExamples(item.card),false)[0]:null,[item]);
  const sentence=back&&example?.en;
  const plate=n=>n%plates.length;
  const identity=[day,position,item?.key].join('/');
  const motion=useDeckMotion({count,position,width,reduced:t.lessMotion,reader:t.reader,identity,
    step:direction=>setSaved(dayStep(session,direction))});
  const listen=()=>{
    if(motion.lock.current)return;
    feedback('listen');onSpeak(sentence||item.card.word);
  };
  const flip=()=>{
    if(motion.lock.current)return;
    feedback('select');setSaved({...session,back:!back});
  };
  const detail=()=>{
    if(motion.lock.current)return;
    feedback('select');stopVoice();onDetail(item.card);
  };
  const restart=shuffle=>{
    if(motion.lock.current)return;
    stopVoice();feedback('change');
    setSaved(shuffle?shuffleDay(order):{order,position:0,back:false});
  };
  useLayoutEffect(()=>{marks.day=day;marks.session=session;},[day,marks,session]);
  useEffect(()=>{
    if (!item)return;
    const timer=setTimeout(()=>{void primeVoice([item.card.word,example?.en].filter(Boolean),t.voice).catch(()=>{});},105);
    return ()=>{clearTimeout(timer);stopVoice();};
  },[item,t.voice,example]);
  const end={count,colors,dark:t.dark,day,previous,width,repeat:()=>restart(false)};
  function underneath(dir) {
    const n=position+dir;
    if (n<0||n>count||t.lessMotion)return null;
    return <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill,motion.preview(dir)]}>
      {n===count?<Ending {...end} preview/>:
        <Front item={rows.get(order[n])} plate={plate(n)} dark={t.dark} colors={colors}
          width={width} compact={compact} preview press={null}/>}
    </Animated.View>;
  }
  return <>
    {!!count&&<View style={[s.meter,{paddingHorizontal:edge+paperInset(width),marginTop:compact?2:6}]}>
      <Label style={[s.counter,{color:t.ink}]} accessibilityLiveRegion="polite">{Math.min(position+1,count)} / {count}</Label>
      <View style={[s.track,{backgroundColor:t.subtle}]}>
        <View style={[s.progress,{backgroundColor:t.accent,width:Math.min(100,(position+1)*100/count)+'%'}]}/>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="洗牌" hitSlop={5} disabled={count<2}
        style={({pressed})=>[s.shuffle,count<2&&s.disabled,pressed&&pressedText]} onPress={()=>restart(true)}>
        <Glyph name="arrow.triangle.2.circlepath" size={16} color={t.muted}/>
        <Label style={[s.shuffleText,{color:t.muted}]}>洗牌</Label>
      </Pressable>
    </View>}
    <View style={s.stage} {...motion.handlers}>
      {underneath(1)}
      {underneath(-1)}
      <Animated.View style={[StyleSheet.absoluteFill,motion.style]}>
        {item?<Flip key={identity} {...{item,colors,compact,width,back,example}} plate={plate(position)}
          dark={t.dark} reduced={t.lessMotion} onFlip={flip}/>:<Ending {...end}/>}
      </Animated.View>
    </View>
    {!!count&&<View style={[s.keys,{paddingVertical:compact?7:17}]}>
      <ActionKey title="上一张" icon="chevron.left" disabled={!position} onPress={()=>motion.move(-1)}/>
      {item?<><ActionKey title={sentence?'听例句':'听单词'} icon="speaker.wave.2.fill" onPress={listen}/>
        <ActionKey title={back?'正面':'翻面'} icon="rectangle.stack" primary onPress={flip}/>
        <ActionKey title="详情" icon="book" onPress={detail}/>
        <ActionKey title={position===count-1?'看完':'下一张'} finish={position===count-1} icon="chevron.right" onPress={()=>motion.move(1)}/></>:
        <ActionKey title="再刷一遍" icon="arrow.counterclockwise" primary onPress={()=>restart(false)}/>}
    </View>}
  </>;
}

export function DayCards({state,onSpeak,onDetail,onClose,memo:bookmark=undefined}) {
  const t=useTheme();
  const fallback=useRef({});
  const marks=bookmark||fallback.current;
  const {width,height,fontScale}=useWindowDimensions();
  const {left,right}=useSafeAreaInsets();
  const [measured,setMeasured]=useState(0);
  const pageWidth=measured||Math.min(width-left-right,590);
  const cardWidth=pageWidth-edge*2;
  const margin=edge+paperInset(cardWidth);
  const compact=height<665||fontScale>1.22;
  const [clock,setClock]=useState(()=>localDay(Date.now()));
  useEffect(()=>{
    const timeout=setTimeout(()=>setClock(localDay(Date.now())),Math.max(100,new Date(clock).setHours(24,0,0,0)-Date.now()+60));
    const sub=AppState.addEventListener('change',value=>{if(value==='active')setClock(localDay(Date.now()));});
    return ()=>{clearTimeout(timeout);sub.remove();};
  },[clock]);
  const album=useMemo(()=>dayAlbum(state),[state.events,state.cards,clock]);
  const [chosen,setChosen]=useState(()=>marks.day);
  const day=album.days.has(chosen)?chosen:album.today;
  const index=album.dates.indexOf(day);
  const rows=useMemo(()=>dayRows(album,day),[album,day]);
  const select=index=>{feedback('select');setChosen(album.dates[index]);};
  const previous=index+1<album.dates.length?()=>select(index+1):undefined;
  const close=()=>{stopVoice();onClose();};
  const stamp=new Date(day);
  const showYear=stamp.getFullYear()!==new Date(album.today).getFullYear();
  const title=day===album.today?'今天':(showYear?stamp.getFullYear()+' 年 ':'')+dateText(day);
  const shortDate=day!==album.today&&pageWidth/fontScale<405?
    (showYear?stamp.getFullYear()+'/':'')+(stamp.getMonth()+1)+'/'+stamp.getDate():title;
  // Keep the close button in place as dates change. At accessibility sizes
  // move the whole date control below the title instead of squeezing its text.
  const stacked=pageWidth-2*margin<132+115*fontScale||(showYear&&pageWidth/fontScale<375);
  const calendar=<View style={[s.calendar,stacked&&{marginTop:4}]}>
    <IconButton label="上一学习日" name="chevron.left" size={15} onPress={previous} disabled={!previous}/>
    <Pressable accessibilityRole="button" accessibilityLabel={title+'，回到今天'} disabled={!index}
      style={({pressed})=>[s.date,pressed&&pressedText]} onPress={()=>select(0)}>
      <Label style={s.dateText}>{shortDate}</Label>
    </Pressable>
    <IconButton label="下一学习日" name="chevron.right" size={15} disabled={index===0} onPress={()=>select(index-1)}/>
  </View>;
  return <View style={[s.flex,{paddingLeft:left,paddingRight:right}]} onAccessibilityEscape={close}>
    <View onLayout={e=>setMeasured(e.nativeEvent.layout.width)}
      style={[s.root,{paddingTop:compact?12:20,paddingBottom:Math.max(8,t.bottom)}]}>
      <View style={[s.top,{paddingLeft:margin,paddingRight:margin-13}]}>
        <Label accessibilityRole="header" style={s.title}>随手刷</Label>
        {!stacked&&calendar}
        <IconButton label="关闭随手刷" name="xmark" size={19} onPress={close} style={{marginLeft:pageWidth>364?14:4}}/>
      </View>
      {stacked&&calendar}
      <Deck key={day} {...{day,rows,marks,previous,onSpeak,onDetail,compact}} width={cardWidth}/>
    </View>
  </View>;
}

const s=StyleSheet.create({
  root:{flex:1,width:'100%',maxWidth:590,alignSelf:'center'},
  flex:{flex:1},grow:{flexGrow:1},face:{flexGrow:1,justifyContent:'space-between'},
  top:{flexDirection:'row',alignItems:'center'},
  calendar:{flexDirection:'row',alignItems:'center',justifyContent:'center',flexShrink:1},
  title:{fontSize:22,letterSpacing:1.5,fontWeight:'700',flex:1},
  date:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center',flexShrink:1},
  dateText:{fontSize:14,letterSpacing:.55,textAlign:'center',fontWeight:'500'},
  meter:{flexDirection:'row',alignItems:'center',gap:16},
  counter:{fontVariant:['tabular-nums'],fontSize:14,fontWeight:'500',letterSpacing:.8},
  track:{flex:1,height:3,borderRadius:2,overflow:'hidden'},
  progress:{height:'100%',borderRadius:2},
  shuffle:{flexDirection:'row',gap:8,minHeight:44,alignItems:'center'},
  shuffleText:{fontSize:14,fontWeight:'500',letterSpacing:1},
  stage:{flex:1,marginHorizontal:edge,marginTop:8,...Platform.select({web:{touchAction:'pan-y'}})},
  paper:{flex:1,borderRadius:13,borderCurve:'continuous',overflow:'hidden'},
  meta:{flexDirection:'row',alignItems:'center',gap:12},
  issue:{fontWeight:'600',fontSize:14,lineHeight:20,fontVariant:['tabular-nums'],letterSpacing:.85},
  deck:{marginTop:10,fontSize:13,lineHeight:19,letterSpacing:.85},postmark:{width:101,height:62,transform:[{rotate:'-9deg'}]},
  heading:{flexGrow:1,alignItems:'center',justifyContent:'center',paddingHorizontal:15,paddingVertical:16},
  word:{fontFamily:serif,textAlign:'center',...Platform.select({web:{overflowWrap:'anywhere'}})},
  ipa:{fontSize:18,textAlign:'center',marginTop:9},
  caption:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8,paddingTop:20,flexWrap:'wrap'},
  name:{fontSize:12,letterSpacing:1.3},serial:{fontFamily:mono,fontSize:11,letterSpacing:1.2},
  plate:{width:'100%',aspectRatio:360/190,overflow:'hidden'},
  reverse:{justifyContent:'center',alignItems:'stretch'},
  answerWord:{fontFamily:serif,fontSize:31,marginTop:20,...Platform.select({web:{overflowWrap:'anywhere'}})},
  meaning:{fontSize:19,lineHeight:33,letterSpacing:.45,marginTop:15,fontWeight:'500'},
  example:{borderTopWidth:1,marginTop:24,paddingTop:22},
  en:{fontFamily:serif,fontSize:20,lineHeight:32,letterSpacing:.25},zh:{fontSize:16,lineHeight:28,letterSpacing:.4,marginTop:15},
  keys:{flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:13},
  key:{flex:1,minWidth:44,minHeight:52,alignItems:'center',justifyContent:'center'},
  mainKey:{flex:0,minWidth:102,marginHorizontal:5},
  flip:{alignSelf:'stretch',minHeight:50,justifyContent:'center',alignItems:'center'},
  flipText:{flexDirection:'row',alignItems:'center',justifyContent:'center'},
  legend:{fontSize:16,fontWeight:'600',letterSpacing:1.1,textAlign:'center'},disabled:{opacity:.32},
  empty:{flexGrow:1,paddingVertical:26,justifyContent:'center'},
  finished:{fontSize:24,fontWeight:'600',marginTop:18},note:{fontSize:16,lineHeight:24,marginTop:10},
  repeat:{paddingVertical:13,marginTop:14,alignSelf:'flex-start'},cta:{fontSize:17,fontWeight:'600'},
});
