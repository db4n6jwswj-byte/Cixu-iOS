import React,{useEffect,useMemo,useRef,useState} from 'react';
import {StyleSheet, View, useWindowDimensions} from 'react-native';
import {feedback} from './feedback';
import {observeTouchAxis} from './gestureAxis';
import {CardPanel,isReader} from './CardReading';
import {PixelKey} from './PixelKey';
import {ownStyles} from './rowStyle.ios';
import {Mark,SwiftMark} from './Symbols.ios';
import {typeStyle,titleFace} from './typeStyle.ios';
import {isLiquidGlassAvailable} from 'expo-glass-effect';
import {BottomSheet,Button,Group,Host,HStack,Image,Label,Menu,Picker,ProgressView,Rectangle,RNHostView,Section,Spacer,Text,Gauge} from '@expo/ui/swift-ui';
import {
  accessibilityLabel,background,buttonStyle,contentShape,disabled,font,padding,
  foregroundStyle,frame,glassEffect,ignoreSafeArea,labelsHidden,lineLimit,minimumScaleFactor,opacity,pickerStyle,progressViewStyle,
  shapes,tag,tint,gaugeStyle,scaleEffect,monospacedDigit,accessibilityHidden,
  presentationDetents,presentationDragIndicator,interactiveDismissDisabled,
} from '@expo/ui/swift-ui/modifiers';

const glassAvailable=isLiquidGlassAvailable();
const fill=frame({maxWidth:Infinity});
const single=[lineLimit(1),minimumScaleFactor(.72)];
const fullTarget=contentShape(shapes.rectangle());
const plain=buttonStyle('plain');
const scheme=t=>t.dark?'dark':'light';

// A control in a page of React Native. SwiftUI would move it away from the edge
// of the screen and from the keyboard. The page has already taken care of both.
function Inline({t,children,...props}) {
  return <Host ignoreSafeArea="all" colorScheme={scheme(t)} {...props}>{children}</Host>;
}

function Action({t,title,onPress,disabled:off=false,primary=false,icon,style,accessibilityLabel:spoken,ownFeedback=false}) {
  const {fontScale}=useWindowDimensions();
  const {minHeight=54}=StyleSheet.flatten(style)||{};
  const height=Math.max(minHeight,Math.ceil(25*fontScale)+24);
  const active=primary&&!off;
  const color=active?t.buttonInk:t.ink;
  // A single fixed target owns press, cancellation and VoiceOver. Keep the
  // native label, without a second SwiftUI button intercepting the release.
  return <PixelKey t={t} label={spoken||title} onPress={onPress} disabled={off} ownFeedback={ownFeedback}
    tone={active?'action':'control'} tint={active?t.accent:undefined}
    style={[{height,alignSelf:'stretch'},style]} faceStyle={{flex:1}}>
    <Inline t={t} style={{flex:1}} seedColor={t.accent} alignment="center">
      <HStack spacing={8} modifiers={[padding({horizontal:12,bottom:2}),
        frame({maxWidth:Infinity,maxHeight:Infinity}),foregroundStyle(color),opacity(off?.55:1)]}>
        {icon?<SwiftMark t={t} name={icon} color={color} size={19}/>:null}
        <Text modifiers={[font(typeStyle(t,{textStyle:'headline'},titleFace(title))),...single]}>{title}</Text>
      </HStack>
    </Inline>
  </PixelKey>;
}

// The size of a button in the system's toolbar, which the other pages use.
const round=[frame({width:44,height:44}),contentShape(shapes.circle())];
function IconButton({t,name,label,onPress,disabled:off=false,size=20,glass=false,color,style}) {
  const surface=!glass?[]:[glassAvailable&&!t.reduceGlass?
    glassEffect({glass:{variant:'regular',interactive:!off},shape:'circle'}):background(t.reduceGlass?t.card:t.soft,shapes.circle())];
  return <Inline t={t} style={[{width:44,height:44},style]} alignment="center">
    <Button onPress={onPress} modifiers={[plain,accessibilityLabel(label),disabled(off),opacity(off?.55:1)]}>
      <HStack modifiers={glass?[round[0],...surface,round[1]]:round}>
        <SwiftMark t={t} name={name} color={color||t.ink} size={size}/>
      </HStack>
    </Button>
  </Inline>;
}

function Row({t,label,detail,onPress,icon,style,disabled:off=false}) {
  const titleStyle=[font(typeStyle(t,{textStyle:'body'},titleFace(label))),foregroundStyle(t.ink),...single];
  const content=<HStack spacing={12} modifiers={[fill,frame({minHeight:45}),fullTarget]}>
    {icon?<Label title={label} icon={<SwiftMark t={t} name={icon} size={19}/>} modifiers={titleStyle}/>:
      <Text modifiers={titleStyle}>{label}</Text>}
    <Spacer minLength={6}/>
    {detail!=null?<Text modifiers={[font(typeStyle(t,{textStyle:'subheadline'},titleFace(detail))),
      foregroundStyle(t.muted),...single]}>{String(detail)}</Text>:null}
    {onPress?<Image systemName="chevron.right" size={13} color={t.muted}/>:null}
  </HStack>;
  return <Inline t={t} style={[{height:53,alignSelf:'stretch'},style]} alignment="center">
    {onPress?<Button onPress={onPress} modifiers={[plain,disabled(off)]}>{content}</Button>:content}
  </Inline>;
}

export function Segments({items,value,onChange,label,disabled:off=false,tick=true}) {
  // SwiftUI keeps track of tracking, cancellation, keyboard focus and VoiceOver.
  // Use string tags on both sides of the bridge to preserve numeric identifiers.
  return <Picker label={label} selection={String(value)} onSelectionChange={next=>{
      const item=items.find(option=>String(option.id)===String(next));
      if(!off&&item&&item.id!==value){
        if (tick) feedback('select');
        onChange(item.id);
      }
    }} modifiers={[pickerStyle('segmented'),labelsHidden(),accessibilityLabel(label),fill,disabled(off)]}>
    {items.map(item=><Text key={item.id} modifiers={[tag(String(item.id))]}>{item.title}</Text>)}
  </Picker>;
}

function SlidePicker({t,items,value,onChange,style,accessibilityLabel:label='选择',disabled:off=false,tick=true}) {
  return <View style={[{minHeight:44},style]}>
    <Inline t={t} style={{height:44,alignSelf:'stretch'}} alignment="center" seedColor={t.accent}>
      <Segments {...{items,value,onChange,label,tick}} disabled={off}/>
    </Inline>
  </View>;
}

function Progress({t,value,label}) {
  return <Inline t={t} style={{flex:1,height:18}} alignment="center">
    <ProgressView value={value} modifiers={[progressViewStyle('linear'),fill,tint(t.accent),accessibilityLabel(label)]}/>
  </Inline>;
}

// A single VoiceOver stop links the daily goal, date and reviews still due.
// The goal belongs to all decks, not to the five-word sample below it.
function Today({t,date,shortDate,learn,goal,due,onPress}) {
  const {fontScale,width}=useWindowDimensions();
  const compact=width<366||fontScale>1.12;
  const metric=[font(typeStyle(t,{textStyle:'subheadline',weight:'medium'})),monospacedDigit(),...single];
  const height=Math.max(44,Math.ceil(23*fontScale)+14);
  const summary='新词 '+learn+'/'+goal+'   待复习 '+due;
  return <Inline t={t} style={{height,alignSelf:'stretch'}} seedColor={t.accent}>
    <Button onPress={onPress} modifiers={[plain,accessibilityLabel(date+'，新词完成 '+learn+' 个，目标 '+goal+' 个，待复习 '+due+' 个。查看统计')]}>
      <HStack spacing={6} modifiers={[fill,frame({height}),fullTarget]}>
        <Text modifiers={[font(typeStyle(t,{textStyle:'subheadline',weight:'semibold'})),foregroundStyle(t.ink),...single]}>
          {compact?shortDate:date}
        </Text>
        <Spacer minLength={4}/>
        {!compact?<Gauge value={Math.min(1,learn/goal)} modifiers={[
          gaugeStyle('circularCapacity'),tint(t.accent),scaleEffect(.43),frame({width:25,height:26}),accessibilityHidden(),
        ]}/>:null}
        <Text modifiers={[...metric,foregroundStyle(t.ink)]}>{summary}</Text>
        <Image systemName="chevron.right" color={t.muted} size={11} modifiers={[accessibilityHidden()]}/>
      </HStack>
    </Button>
  </Inline>;
}

export function BookMenu({t,state,onDeck,onBook,onAdd,home=false}) {
  const decks=useMemo(()=>Array.from(new Set(state.cards.map(c=>c.deck))),[state.cards]);
  return <Menu modifiers={home?[plain]:[]}
    label={<HStack spacing={7} modifiers={[frame({minHeight:44}),...(home?[foregroundStyle(t.ink)]:[]),fullTarget,
      font(typeStyle(t,home?{textStyle:'headline'}:{textStyle:'subheadline',weight:'medium'},titleFace(state.homeDeck)))]}>
      <Label title={state.homeDeck||'全部词库'} icon={<SwiftMark t={t} name="book" size={18} color={home?t.ink:t.accent}/>} modifiers={single}/>
      <Image systemName="chevron.down" size={12}/>
    </HStack>}>
    {['',...decks].map(name=><Button key={'deck-'+name} label={name||'全部词库'}
      systemImage={name===state.homeDeck?'checkmark':undefined} onPress={()=>onBook(name)}/>)}
    <Section>
      <Button label="管理词库" systemImage="books.vertical" onPress={onDeck}/>
      <Button label="添加或导入" systemImage="plus" onPress={onAdd}/>
    </Section>
  </Menu>;
}

function DeckButton({t,state,onDeck,onBook,onAdd}) {
  return <Inline t={t} style={{height:48,flex:1}} alignment="leading" seedColor={t.ink}>
    <BookMenu {...{t,state,onDeck,onBook,onAdd}} home/>
  </Inline>;
}
// Every panel on iPhone. Let iOS handle dragging, keyboard avoidance and the
// growth of a small panel into a full page. App.js gives each presentation its
// own key, so a sheet that is gone can never hold back the next one.
// A small one ends just below its last row.
const heights=ownStyles?{voice:422,goal:277,deck:190,add:313,detail:365}:
  {voice:475,goal:301,deck:254,add:358,detail:365};
function PanelSheet({t,state,stack,open,locked,onLeave,onBack,onGone,children}) {
  const {height,fontScale}=useWindowDimensions();
  // The rest of a quick series of taps lands beside a sheet that is still on
  // its way in. Only a touch after that may put it away.
  const [arrived,setArrived]=useState(false);
  // The system sheet also has a downward gesture, outside the reading
  // scroll view. Don't dismiss it while the user turns a card or a dial.
  const [horizontal,hold]=useState(false);
  const touch=useMemo(()=>observeTouchAxis(axis=>hold(axis==='x')),[]);
  useEffect(()=>{touch.onTouchCancel();},[open,stack.length,t.reader,touch]);
  useEffect(()=>{
    if (!open) return;
    const timer=setTimeout(()=>setArrived(true),300);
    return ()=>clearTimeout(timer);
  },[open]);
  // The content stays while the sheet leaves, after the app has let go of it.
  const last=useRef(null);
  if (open&&last.current?.children!==children) {
    // A word that is already in the library, a record or a file gets a page.
    // Whatever follows it stays that large.
    const {type}=stack[stack.length-1];
    const compact=stack.every(({type:kind,card})=>heights[kind]&&!(kind==='detail'&&card.id));
    const small=compact&&fontScale<=1.22&&height>=670;
    // One row for each deck and one for all of them.
    const rows=type==='deck'?new Set(state.cards.map(c=>c.deck)).size+1:0;
    // UIKit can start moving a page sheet before the JS axis lock fires.
    // Both dictionary previews and saved words use the same pull surface.
    const direct=stack.findIndex(entry=>isReader(entry.type));
    const under=direct>0?(last.current?.under||last.current?.children):null;
    last.current={children,small,direct,under,type,depth:stack.length,inside:stack.length>1,
      ideal:Math.min(height*.72,Math.round((heights[type]+rows*50)*Math.max(fontScale,1)))};
  }
  const {small,ideal,children:content,direct,type,depth,under,inside}=last.current||{};
  // Keep the same presenter through word details, edits and back gestures.
  // A deck opened inside the practice room returns to that room on dismissal.
  if(direct===0)return <CardPanel {...{t,open,locked,type,depth,onLeave,onGone}}
    onStepBack={inside?onBack:undefined}>{content}</CardPanel>;
  const size=small?{height:ideal}:'large';
  // Use a background view to sample the presenting page across the whole
  // sheet. The presentationBackground modifier flattens materials on iOS 26.
  const backdrop=<Rectangle modifiers={[foregroundStyle(t.reduceGlass?t.panel:{type:'material',material:'ultraThin'})]}/>;
  return <Host style={{position:'absolute',width:1,height:1}} colorScheme={scheme(t)} seedColor={t.accent}>
    <BottomSheet presentationBackground={backdrop} isPresented={open} onIsPresentedChange={shown=>{if (!shown) onLeave();}} onDismiss={onGone}>
      <Group modifiers={[ignoreSafeArea({regions:'container',edges:'bottom'}),
        // Back in a small panel, the sheet is small again.
        presentationDetents(small?[size,'large']:[size],{selection:size}),
        presentationDragIndicator(small?'visible':'hidden'),
        interactiveDismissDisabled(locked||!arrived||horizontal||direct>0)]}>
        <RNHostView><View collapsable={false} style={{flex:1}} {...(t.reader||direct>0?{}:touch)}>
          {direct>0?<>{under}<CardPanel {...{t,open,locked,type,depth}} nested onLeave={onBack}>{content}</CardPanel></>:content}
        </View></RNHostView>
      </Group>
    </BottomSheet>
  </Host>;
}
export const apple={Action,IconButton,Row,SlidePicker,Progress,DeckButton,Mark,Today,PanelSheet};
