import React,{useMemo,useRef} from 'react';
import {StyleSheet, View, useWindowDimensions} from 'react-native';
import {feedback} from './feedback';
import {Mark,SwiftMark} from './Symbols.ios';
import {isLiquidGlassAvailable} from 'expo-glass-effect';
import {BottomSheet,Button,Group,Host,HStack,Image,Label,Menu,Picker,ProgressView,RNHostView,Section,Spacer,Text,Gauge} from '@expo/ui/swift-ui';
import {
  accessibilityLabel,buttonBorderShape,buttonStyle,contentShape,controlSize,disabled,font,
  foregroundStyle,frame,glassEffect,labelsHidden,lineLimit,minimumScaleFactor,pickerStyle,progressViewStyle,
  shapes,tag,tint,gaugeStyle,scaleEffect,monospacedDigit,accessibilityHidden,
  presentationDetents,presentationDragIndicator,interactiveDismissDisabled,presentationBackground,
} from '@expo/ui/swift-ui/modifiers';

const glassAvailable=isLiquidGlassAvailable();
const fill=frame({maxWidth:Infinity});
const single=[lineLimit(1),minimumScaleFactor(.72)];
const fullTarget=contentShape(shapes.rectangle());
const plain=buttonStyle('plain');
const scheme=t=>t.dark?'dark':'light';
const ink=(t,primary)=>primary?t.buttonInk:t.ink;

function Action({t,title,onPress,disabled:off=false,primary=false,icon,style,accessibilityLabel:spoken}) {
  const {fontScale}=useWindowDimensions();
  const {minHeight=54}=StyleSheet.flatten(style)||{};
  const height=Math.max(minHeight,Math.ceil(25*fontScale)+24);
  const glass=glassAvailable&&!t.reduceGlass;
  const kind=primary?(glass?'glassProminent':'borderedProminent'):(glass?'glass':'bordered');
  return <View style={[{height,alignSelf:'stretch'},style]}>
    <Host style={{flex:1}} colorScheme={scheme(t)}
    seedColor={t.accent} alignment="center">
    <Button onPress={onPress} modifiers={[
      buttonStyle(kind),controlSize('large'),buttonBorderShape('capsule'),...(primary?[tint(t.accent)]:[]),
      disabled(off),accessibilityLabel(spoken||title),
    ]}>
      <HStack spacing={8} modifiers={[fill,fullTarget,foregroundStyle(ink(t,primary))]}>
        {icon?<SwiftMark t={t} name={icon} color={ink(t,primary)} size={19}/>:null}
        <Text modifiers={[font({textStyle:'headline'}),...single]}>{title}</Text>
      </HStack>
    </Button>
    </Host>
  </View>;
}

function IconButton({t,name,label,onPress,disabled:off=false,size=20,glass=false,color,style}) {
  const raised=glass&&glassAvailable&&!t.reduceGlass;
  return <Host style={[{width:44,height:44},style]} alignment="center" colorScheme={scheme(t)}>
    <Button onPress={onPress} modifiers={[
      ...(glass?[buttonStyle(raised?'glass':'bordered'),buttonBorderShape('circle'),controlSize('large')]:[plain]),
      accessibilityLabel(label),disabled(off),...(raised?[]:[tint(color||t.ink)]),
    ]}>
      <HStack modifiers={glass?[]:[frame({width:44,height:44}),fullTarget]}>
        <SwiftMark t={t} name={name} color={color||t.ink} size={size}/>
      </HStack>
    </Button>
  </Host>;
}

function Row({t,label,detail,onPress,icon,style,disabled:off=false}) {
  const content=<HStack spacing={12} modifiers={[fill,frame({minHeight:45}),fullTarget]}>
    {icon?<Label title={label} icon={<SwiftMark t={t} name={icon} size={19}/>} modifiers={[foregroundStyle(t.ink),...single]}/>:
      <Text modifiers={[foregroundStyle(t.ink),...single]}>{label}</Text>}
    <Spacer minLength={6}/>
    {detail!=null?<Text modifiers={[font({textStyle:'subheadline'}),foregroundStyle(t.muted),...single]}>{String(detail)}</Text>:null}
    {onPress?<Image systemName="chevron.right" size={13} color={t.muted}/>:null}
  </HStack>;
  return <Host style={[{height:53,alignSelf:'stretch'},style]} colorScheme={scheme(t)} alignment="center">
    {onPress?<Button onPress={onPress} modifiers={[plain,disabled(off)]}>{content}</Button>:content}
  </Host>;
}

export function Segments({items,value,onChange,label,disabled:off=false,tick=true,glass=false}) {
  // SwiftUI keeps track of tracking, cancellation, keyboard focus and VoiceOver.
  // Use string tags on both sides of the bridge to preserve numeric identifiers.
  return <Picker label={label} selection={String(value)} onSelectionChange={next=>{
      const item=items.find(option=>String(option.id)===String(next));
      if(!off&&item&&item.id!==value){
        if (tick) feedback('select');
        onChange(item.id);
      }
    }} modifiers={[pickerStyle('segmented'),labelsHidden(),accessibilityLabel(label),fill,disabled(off),
      ...(glass&&glassAvailable?[glassEffect({glass:{variant:'clear'},shape:'capsule'})]:[])]}>
    {items.map(item=><Text key={item.id} modifiers={[tag(String(item.id))]}>{item.title}</Text>)}
  </Picker>;
}

function SlidePicker({t,items,value,onChange,style,accessibilityLabel:label='选择',disabled:off=false}) {
  return <View style={[{minHeight:44},style]}>
    <Host style={{height:44,alignSelf:'stretch'}} alignment="center" colorScheme={scheme(t)} seedColor={t.accent}>
      <Segments {...{items,value,onChange,label}} disabled={off} glass={!t.reduceGlass}/>
    </Host>
  </View>;
}

function Progress({t,value,label}) {
  return <Host style={{flex:1,height:18}} alignment="center" colorScheme={scheme(t)}>
    <ProgressView value={value} modifiers={[progressViewStyle('linear'),fill,tint(t.accent),accessibilityLabel(label)]}/>
  </Host>;
}

// A single VoiceOver stop links the daily goal, date and completed reviews.
// The goal belongs to all decks, not to the five-word sample below it.
function Today({t,date,shortDate,learn,goal,review,onPress}) {
  const {fontScale,width}=useWindowDimensions();
  const compact=width<366||fontScale>1.12;
  const metric=[font({textStyle:'subheadline',weight:'medium'}),monospacedDigit(),...single];
  const height=Math.max(44,Math.ceil(23*fontScale)+14);
  const summary='新词 '+learn+'/'+goal+'   已复习 '+review;
  return <Host style={{height,alignSelf:'stretch'}} colorScheme={scheme(t)} seedColor={t.accent}>
    <Button onPress={onPress} modifiers={[plain,accessibilityLabel(date+'，新词完成 '+learn+' 个，目标 '+goal+' 个，已复习 '+review+' 次。查看统计')]}>
      <HStack spacing={6} modifiers={[fill,frame({height}),fullTarget]}>
        <Text modifiers={[font({textStyle:'subheadline',weight:'semibold'}),foregroundStyle(t.ink),...single]}>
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
  </Host>;
}

export function BookMenu({t,state,onDeck,onBook,onAdd,home=false,glass=false}) {
  const decks=useMemo(()=>Array.from(new Set(state.cards.map(c=>c.deck))),[state.cards]);
  return <Menu modifiers={home?[buttonStyle(glass?'glass':'bordered'),controlSize('large')]:[]}
    label={<HStack spacing={7} modifiers={[fullTarget,font({textStyle:'subheadline',weight:'medium'})]}>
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
  return <Host style={{height:48,flex:1}} alignment="leading" colorScheme={scheme(t)} seedColor={t.ink}>
    <BookMenu {...{t,state,onDeck,onBook,onAdd}} home glass={glassAvailable&&!t.reduceGlass}/>
  </Host>;
}
// Let iOS handle dragging, keyboard avoidance and the transition to a large
// editor. The same host stays mounted through the native dismissal animation.
function QuickSheet({t,visible,kind,expanded,busy,onDismiss,children}) {
  const {height,fontScale}=useWindowDimensions();
  const previous=useRef(null);
  const full=expanded||fontScale>1.22||height<670;
  const ideal={voice:475,goal:301,deck:354,add:358,detail:365}[kind]||385;
  const initialHeight=Math.min(height*.72,Math.round(ideal*Math.max(fontScale,1)));
  if(visible)previous.current={full,children,initialHeight};
  const snapshot=previous.current;
  return <Host style={{position:'absolute',width:1,height:1}} colorScheme={scheme(t)} seedColor={t.accent}>
    <BottomSheet isPresented={visible} onIsPresentedChange={()=>{}} onDismiss={()=>{
      previous.current=null;
      if(visible)onDismiss();
    }}>
      <Group modifiers={[presentationDetents(snapshot?.full?['large']:[{height:snapshot?.initialHeight||initialHeight},'large']),
        // Let the system render the sheet material, including the gradual
        // change from a translucent compact sheet to the large detent.
        ...(t.reduceGlass?[presentationBackground(t.paper)]:glassAvailable?[]:
          [presentationBackground({type:'material',material:'regular'})]),
        presentationDragIndicator(expanded?'hidden':'visible'),
        interactiveDismissDisabled(busy||expanded)]}>
        <RNHostView><View collapsable={false} style={{flex:1}}>
          {snapshot?.children}
        </View></RNHostView>
      </Group>
    </BottomSheet>
  </Host>;
}
export const apple={Action,IconButton,Row,SlidePicker,Progress,DeckButton,Mark,Today,QuickSheet};
