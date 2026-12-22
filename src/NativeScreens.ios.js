import React,{memo,useCallback,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Alert,Platform,View,useWindowDimensions} from 'react-native';
import * as Updates from 'expo-updates';
import {checkManually,runningVersion,updateStatus} from './updatePolicy';
import {waitForWrites} from './storage';
import {modes as hapticModes,samples} from './feedbackPolicy';
import {feedback} from './feedback';
import {
  Button,ContentUnavailableView,ContextMenu,Form,Group,HStack,Image,Label,List,NavigationStack,
  ProgressView,RNHostView,Section,Spacer,Text,Toggle,Toolbar,ToolbarItem,VStack,ZStack,useNativeState,
} from '@expo/ui/swift-ui';
import {
  accessibilityElement,accessibilityHidden,accessibilityLabel,animation,Animation,buttonBorderShape,
  buttonStyle,clipped,contentShape,contentTransition,controlSize,disabled,fixedSize,font,foregroundStyle,frame,ignoreSafeArea,
  layoutPriority,lineLimit,listRowBackground,listRowInsets,listRowSeparator,listRowSeparatorTint,
  listSectionSpacing,listStyle,minimumScaleFactor,monospacedDigit,navigationBarTitleDisplayMode,navigationTitle,
  padding,scrollContentBackground,scrollDismissesKeyboard,scrollEdgeEffectStyle,searchable,shapes,tint,
} from '@expo/ui/swift-ui/modifiers';
import {Scene,useTheme} from './ui';
import {formRowBackground} from './FormControls.ios';
import {daily,history,status} from './model';
import {libraryContentHeight,libraryIndex,previewMeaning,rowPronunciation} from './libraryData';
import {Segments,BookMenu} from './Apple';
import {SwiftMark} from './Symbols.ios';
import {DesktopIcons,hasIconAssets} from './DesktopIcons.ios';
import {WallpaperPicker} from './WallpaperPicker';
import {MovingContent} from './TabMotion.ios';
import {PracticeChart} from './PracticeChart';

const plain=buttonStyle('plain');
const stretch=frame({maxWidth:Infinity,alignment:'leading'});
const hit=contentShape(shapes.rectangle());
const clear=[listRowBackground('#00000000'),listRowSeparator('hidden')];
// Bound the scrolling foreground to the TabView's safe region. Only the photo
// should extend below the floating tab bar.
const viewport=[scrollEdgeEffectStyle('soft','vertical'),clipped(),padding({bottom:12})];
const compactRow=listRowInsets({top:8,bottom:8,leading:18,trailing:18});
const listInsets=listRowInsets({top:9,bottom:9,leading:20,trailing:20});
const listBackground=listRowBackground('#00000000');
const digit=monospacedDigit();
const unbounded=ignoreSafeArea({regions:'all',edges:'all'});
const small=font({textStyle:'subheadline'});
const single=[lineLimit(1),minimumScaleFactor(.75)];
const keyFor=item=>item.id;
const byState={all:'全部',new:'未学',learning:'在学',graduated:'过关',familiar:'熟词',notebook:'单词本'};
const libraryFilters=Object.entries(byState).map(([id,title])=>({id,title}));
const periods=[{id:7,title:'7 天'},{id:14,title:'14 天'}];
const schemes=[{id:'auto',title:'跟随系统'},{id:'light',title:'浅色'},{id:'dark',title:'深色'}];
const iosVersion=parseInt(String(Platform.Version),10);

function DetailArrow({t}) {
  return <Image systemName="chevron.right" size={13} color={t.muted+'a8'} modifiers={[accessibilityHidden()]}/>;
}
function numberMotion(t,value) {
  return t.lessMotion||iosVersion<17?[]:[contentTransition('numericText'),
    animation(Animation.smooth({duration:.28}),value)];
}

function Page({title,route,onSearch,onAdd=undefined,children}) {
  const t=useTheme();
  return <NavigationStack>
    <Toolbar>
      <ZStack modifiers={[navigationTitle(title),navigationBarTitleDisplayMode('inline')]}>
        <Group modifiers={[unbounded]}><RNHostView>
          <View pointerEvents="none" style={{flex:1}}><Scene route={route}/></View>
        </RNHostView></Group>
        <MovingContent route={route}>{children}</MovingContent>
      </ZStack>
      <Toolbar.Content>
        {onAdd?<ToolbarItem placement="topBarTrailing">
          <Button modifiers={[accessibilityLabel('添加或导入单词')]} onPress={onAdd}>
            <SwiftMark t={t} name="plus" size={20}/>
          </Button>
        </ToolbarItem>:null}
        <ToolbarItem placement="topBarTrailing">
          <Button modifiers={[accessibilityLabel('查单词')]} onPress={onSearch}>
            <SwiftMark t={t} name="magnifyingglass" size={20}/>
          </Button>
        </ToolbarItem>
      </Toolbar.Content>
    </Toolbar>
  </NavigationStack>;
}

function Empty({message,symbol,action,onPress}) {
  const t=useTheme();
  const button=<Button label={action} onPress={onPress}
    modifiers={[buttonStyle(iosVersion>=26&&!t.reduceGlass?'glass':'bordered'),buttonBorderShape('capsule'),
      controlSize('large'),tint(t.accent)]}/>;
  return iosVersion>=17?<ContentUnavailableView title={message} systemImage={symbol} actions={button}
    modifiers={[...clear,frame({minHeight:208})]}/>:
    <VStack spacing={16} modifiers={[...clear,frame({minHeight:180,maxWidth:Infinity})]}>
      <Label title={message} systemImage={symbol}/>{button}
    </VStack>;
}

const wordButton=[plain];
const wordStack=[stretch];
const wordTitle=font({textStyle:'title3',weight:'medium'});
const wordStatus=[small,layoutPriority(1),...single];

// Expo reuses this component for different items. The menu and handlers
// belong to the slot, but a tap must always resolve the last committed card.
function LibraryWord({item,style,onDetail,onSpeak}) {
  const current=useRef(item);
  useLayoutEffect(()=>{current.current=item;},[item]);
  const show=useCallback(()=>onDetail(current.current),[onDetail]);
  const menu=useMemo(()=><ContextMenu.Items>
    <Button label="朗读单词" systemImage="speaker.wave.2" onPress={()=>{feedback('select');onSpeak(current.current.word);}}/>
    <Button label="查看详情" systemImage="book" onPress={show}/>
  </ContextMenu.Items>,[onSpeak,show]);
  const kind=status(item);
  const ipa=rowPronunciation(item,style.budget-(kind==='new'?0:62));
  return <ContextMenu modifiers={style.row}>
    <ContextMenu.Trigger>
      <Button onPress={show} modifiers={wordButton}>
        <HStack spacing={10} modifiers={style.stack}>
          <VStack alignment="leading" spacing={4} modifiers={wordStack}>
            <HStack spacing={9} alignment="firstTextBaseline">
              <Text modifiers={style.title}>{item.word}</Text>
              {ipa?<Text modifiers={style.ipa}>{ipa}</Text>:null}
            </HStack>
            <Text modifiers={style.subtitle}>{style.reader?item.meaning:previewMeaning(item.meaning)}</Text>
          </VStack>
          {kind!=='new'?<Text modifiers={style.status}>{byState[kind]}</Text>:null}
          {style.arrow}
        </HStack>
      </Button>
    </ContextMenu.Trigger>
    {menu}
  </ContextMenu>;
}

function LibraryScreen({state,onDetail,onSearch,onDeck,onAdd,onBook,onSpeak}) {
  const t=useTheme();
  const {fontScale,width}=useWindowDimensions();
  const contentHeight=libraryContentHeight(fontScale);
  const [filter,setFilter]=useState('all');
  const [text,setText]=useState('');
  const query=useNativeState('');
  const index=useMemo(()=>libraryIndex(state.cards,state.homeDeck),[state.cards,state.homeDeck]);
  const cards=useMemo(()=>index(filter,text),[index,filter,text]);
  function clearFilter() {
    query.set('');
    setText('');
    setFilter('all');
  }
  const style=useMemo(()=>({
    row:[listBackground,listInsets,listRowSeparatorTint(t.ink+'18')],
    budget:fontScale>1.18||t.reader?0:Math.floor((width-93)/Math.max(1,fontScale)),
    stack:[stretch,frame({minHeight:contentHeight}),hit],
    title:[wordTitle,layoutPriority(1),foregroundStyle(t.ink),...single],
    ipa:[font({textStyle:'footnote'}),foregroundStyle(t.muted),...single],
    subtitle:[small,foregroundStyle(t.muted),lineLimit(1)],
    status:[...wordStatus,foregroundStyle(t.accent)],
    arrow:<DetailArrow t={t}/>,reader:t.reader,
  }),[t.ink,t.muted,t.accent,t.reader,contentHeight,width,fontScale]);
  const render=useCallback(({item})=><LibraryWord {...{item,style,onDetail,onSpeak}}/>,[style,onDetail,onSpeak]);
  const filtered=!!text||filter!=='all';
  return <Page {...{onSearch,onAdd}} title="词库" route={1}>
    <List modifiers={[listStyle('plain'),scrollContentBackground('hidden'),scrollDismissesKeyboard('interactively'),
      searchable(query,{prompt:'在词库中搜索单词或释义',placement:'navigationBarDrawer',onChange:setText}),...viewport]}>
      <HStack modifiers={[...clear,listRowInsets({top:6,bottom:2,leading:20,trailing:20})]}>
        <BookMenu {...{t,state,onDeck,onBook,onAdd}}/>
        <Spacer/>
        <Text modifiers={[small,digit,foregroundStyle(t.muted),layoutPriority(1),...single,...numberMotion(t,cards.length)]}>{cards.length.toLocaleString()} 词</Text>
      </HStack>
      <Group modifiers={[...clear,listInsets]}><Segments label="学习状态" glass={!t.reduceGlass} items={libraryFilters} value={filter} onChange={setFilter}/></Group>
      {cards.length?<List.ForEach data={cards} recycling overscanCount={15}
        estimatedItemSize={contentHeight} keyExtractor={keyFor}>{render}</List.ForEach>:
        <Empty symbol={text?'text.magnifyingglass':filter==='familiar'?'checkmark.circle':'book.closed'}
          action={filtered?'清除筛选':'添加或导入单词'} onPress={filtered?clearFilter:onAdd}
          message={text?'词库中没有匹配的词':filter==='all'?'这里还没有词':
          ({new:'没有未学的词',learning:'还没有在学的词',graduated:'还没有过关的词',familiar:'还没有标记熟词',notebook:'查词时点「＋」，或从例句里收录生词'})[filter]}/>}
    </List>
  </Page>;
}
export const Library=memo(LibraryScreen);

function Metric({label,value,t}) {
  return <VStack spacing={5} modifiers={[frame({maxWidth:Infinity}),accessibilityElement('combine'),
    accessibilityLabel(label+' '+value)]}>
    <Text modifiers={[font({textStyle:'title2',weight:'semibold'}),digit,foregroundStyle(t.ink),...single,
      ...numberMotion(t,parseInt(value,10))]}>{value}</Text>
    <Text modifiers={[small,foregroundStyle(t.muted),...single]}>{label}</Text>
  </VStack>;
}

function dateLabel(time,now) {
  const date=new Date(time);
  const today=new Date(now);
  const yesterday=new Date(now);
  yesterday.setDate(yesterday.getDate()-1);
  const dateText=date.toDateString()===today.toDateString()?'今天':
    date.toDateString()===yesterday.toDateString()?'昨天':
    (date.getFullYear()===today.getFullYear()?'':date.getFullYear()+' 年 ')+
      (date.getMonth()+1)+' 月 '+date.getDate()+' 日';
  return dateText+'  '+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');
}

export function Stats({state,now,onSearch,onHistory,onHome}) {
  const t=useTheme();
  const {width,fontScale}=useWindowDimensions();
  const narrow=width<365||fontScale>1.2;
  const [period,setPeriod]=useState(7);
  const metrics=useMemo(()=>daily(state,now,period),[state,now,period]);
  const {cardMap,graduated,familiar}=useMemo(()=>{
    const cardMap=new Map();
    let graduated=0,familiar=0;
    for (const card of state.cards) {
      cardMap.set(card.id,card);
      if (status(card)==='graduated') graduated++;
      if (card.familiar) familiar++;
    }
    return {cardMap,graduated,familiar};
  },[state.cards]);
  const records=useMemo(()=>history(state),[state]);
  const hasActivity=metrics.week.some(d=>d.learn||d.review);
  const queue=[metrics.learn?'待学 '+metrics.learn+' 词':'',metrics.due?'待复习 '+metrics.due+' 词':''].filter(Boolean).join(' · ');
  const render=useCallback(({item})=>{
    const card=cardMap.get(item.cardId);
    const answer=item.marked?'熟词':({1:'没想起',2:'有点难',3:'认识',4:'很轻松'})[item.grade];
    return <Button modifiers={[plain,listInsets,listBackground,listRowSeparatorTint(t.ink+'21')]} onPress={()=>onHistory(card,item)}>
      <HStack spacing={10} modifiers={[stretch,frame({minHeight:49}),hit]}>
        <VStack alignment="leading" spacing={4} modifiers={[stretch]}>
          <Text modifiers={[font({textStyle:'title3',weight:'medium'}),foregroundStyle(t.ink),...single]}>{card.word}</Text>
          <Text modifiers={[font({textStyle:'footnote'}),digit,foregroundStyle(t.muted),...single]}>{dateLabel(item.time,now)}</Text>
        </VStack>
        <Text modifiers={[small,foregroundStyle(t.accent),layoutPriority(1),...single]}>{answer}</Text>
        <DetailArrow t={t}/>
      </HStack>
    </Button>;
  },[cardMap,onHistory,now,t.muted,t.accent,t.ink]);
  return <Page title="统计" route={2} onSearch={onSearch}>
    <List modifiers={[listStyle('plain'),scrollContentBackground('hidden'),...viewport]}>
      <VStack spacing={20} modifiers={[...clear,padding({vertical:6})]}>
        {hasActivity?<RNHostView matchContents={{vertical:true}}>
          <PracticeChart days={metrics.week} onPeriod={setPeriod}/>
        </RNHostView>:<VStack spacing={15} modifiers={[frame({minHeight:narrow?204:256})]}>
          <Segments glass={!t.reduceGlass} items={periods} label="统计时段" value={period} onChange={setPeriod}/>
          <SwiftMark t={t} name="chart.bar" size={36}/>
          <Text modifiers={[font({textStyle:'headline'}),foregroundStyle(t.ink)]}>近 {period} 天还没有练习</Text>
          {queue?<Text modifiers={[small,foregroundStyle(t.muted)]}>{'全部词库 · '+queue}</Text>:null}
          <Button label="去学习" onPress={onHome} modifiers={[
            buttonStyle(iosVersion>=26&&!t.reduceGlass?'glass':'bordered'),buttonBorderShape('capsule'),
            controlSize('large'),tint(t.accent)]}/>
        </VStack>}
        <HStack modifiers={[padding({vertical:8})]}>
          <Metric t={t} label="连续学习" value={metrics.streak+' 天'}/>
          <Metric t={t} label="已过关" value={String(graduated)}/>
          <Metric t={t} label="熟词" value={String(familiar)}/>
        </HStack>
      </VStack>
      {records.length?<Text modifiers={[font({textStyle:'title3',weight:'semibold'}),padding({top:12}),...clear]}>最近学习</Text>:null}
      {records.length?<List.ForEach data={records} estimatedItemSize={67} keyExtractor={keyFor}>{render}</List.ForEach>:
        null}
    </List>
  </Page>;
}

const trialLabels={know:'认识',miss:'没想起',complete:'完成'};
function HapticSettings({t}) {
  return <VStack alignment="leading" spacing={5} modifiers={[compactRow,stretch]}>
    <Segments label="触感强度" glass={!t.reduceGlass} items={hapticModes} value={t.haptics} tick={false} onChange={v=>t.setOption('haptics',v)}/>
    <HStack spacing={4} modifiers={[stretch]}>
      <Text modifiers={[small,foregroundStyle(t.muted),...single]}>试按</Text>
      {samples.map(event=><Button key={event} onPress={()=>feedback(event,true)}
        modifiers={[plain,disabled(t.haptics==='off'),accessibilityLabel('试按'+trialLabels[event]+'的触感')]}>
        <Text modifiers={[small,...single,foregroundStyle(t.haptics==='off'?t.muted:t.accent),
          frame({maxWidth:Infinity,minHeight:44}),hit]}>{trialLabels[event]}</Text>
      </Button>)}
    </HStack>
  </VStack>;
}

function ChoiceRow({label,icon,detail='',onPress,t,disclosure=true,busy=false}) {
  return <Button onPress={onPress} modifiers={[plain,compactRow,disabled(busy)]}>
    <HStack spacing={8} modifiers={[stretch,frame({minHeight:32}),hit]}>
      <Label title={label} icon={<SwiftMark t={t} name={icon} size={19}/>}
        modifiers={[foregroundStyle(t.ink),layoutPriority(1),...single]}/>
      <Spacer minLength={4}/>
      {busy?<ProgressView modifiers={[controlSize('small'),tint(t.accent)]}/>:null}
      {detail?<Text modifiers={[small,foregroundStyle(t.muted),...single]}>{detail}</Text>:null}
      {disclosure?<DetailArrow t={t}/>:null}
    </HStack>
  </Button>;
}

function UpdateRow({t}) {
  const native=Updates.useUpdates();
  const [manual,setManual]=useState('idle');
  const status=updateStatus(native,manual);
  const progress=native.downloadProgress;
  const text={
    checking:'检查中…',downloading:progress>0?'下载中 '+Math.floor(progress*100)+'%':'下载中…',
    current:'已是最新',failed:'重试',ready:'已就绪',restarting:'正在重启…',
    idle:'',
  };
  async function reload() {
    setManual('restarting');
    try {
      await waitForWrites();
      await Updates.reloadAsync();
    } catch {
      setManual('ready');
      Alert.alert('暂时无法重启','请完全退出词序后重新打开，已下载的更新会自动应用。');
    }
  }
  async function press() {
    if (status==='ready') {
      Alert.alert('应用更新','现在重新打开词序，或等下次启动时自动应用。',[
        {text:'稍后',style:'cancel'},{text:'现在重启',onPress:reload},
      ]);
      return;
    }
    if (['checking','downloading','restarting'].includes(status)) return;
    setManual('checking');
    try {setManual(await checkManually(Updates));}
    catch {setManual('failed');}
  }
  return <ChoiceRow t={t} icon="arrow.down.circle" onPress={press} disclosure={false}
    busy={['checking','downloading','restarting'].includes(status)}
    label={status==='ready'?'应用更新':status==='failed'?'更新检查失败':'检查更新'} detail={text[status]}/>;
}

const versionLine=[font({textStyle:'footnote'}),digit,lineLimit(),fixedSize({horizontal:false,vertical:true})];

export function Settings({state,onDeck,onSearch,onAdd,onData,onAbout,onGoal}) {
  const t=useTheme();
  const version=useMemo(()=>runningVersion(Updates,__DEV__,require('../app.json').expo.version),[]);
  const {height,fontScale}=useWindowDimensions();
  const compact=height-t.top-t.bottom<842 || fontScale>1.05;
  const rowBackground=formRowBackground(t);
  return <Page title="设置" route={3} onSearch={onSearch}>
    <Form modifiers={[scrollContentBackground('hidden'),listSectionSpacing(compact?'compact':'default'),tint(t.accent),...viewport]}>
      <Section title="学习" modifiers={[rowBackground]}>
        <ChoiceRow t={t} label="当前词库" icon="book" detail={state.homeDeck||'全部词库'} onPress={onDeck}/>
        <ChoiceRow t={t} label="每日新词" icon="scope" detail={state.settings.goal+' 词'} onPress={onGoal}/>
        <ChoiceRow t={t} label="朗读声音" icon="speaker.wave.2" detail={{alba:'Alba · 英式',us:'系统 · 美式',gb:'系统 · 英式'}[t.voice]} onPress={()=>onAbout('voice')}/>
        <Toggle isOn={t.speak} onIsOnChange={v=>t.setOption('speak',v)}>
          <Label title="自动读词" icon={<SwiftMark t={t} name="waveform" size={19}/>}/>
        </Toggle>
      </Section>
      <Section title="外观" modifiers={[rowBackground]}>
        <Segments label="显示模式" glass={!t.reduceGlass} items={schemes} value={t.scheme} onChange={v=>t.setOption('scheme',v)}/>
        <VStack modifiers={[stretch,listRowInsets({top:9,bottom:9,leading:12,trailing:12})]}>
          <RNHostView matchContents={{vertical:true}}>
            <WallpaperPicker t={t}/>
          </RNHostView>
        </VStack>
        {hasIconAssets?<DesktopIcons t={t} modifiers={[compactRow]}/>:null}
      </Section>
      <Section title="触感反馈" modifiers={[rowBackground]}>
        <HapticSettings t={t}/>
      </Section>
      <Section title="词库与数据" modifiers={[rowBackground]}>
        <ChoiceRow t={t} label="添加单词与导入词库" icon="plus" onPress={onAdd}/>
        <ChoiceRow t={t} label="导出备份" icon="square.and.arrow.up" disclosure={false} onPress={()=>onData('export')}/>
        <ChoiceRow t={t} label="从备份恢复" icon="arrow.counterclockwise" disclosure={false} onPress={()=>onData('restore')}/>
      </Section>
      <Section title="关于词序" modifiers={[rowBackground]} footer={
        <VStack alignment="leading" spacing={4} modifiers={[stretch,foregroundStyle(t.muted),padding({bottom:8})]}>
          <Text modifiers={versionLine}>{(__DEV__?'项目版本':'安装版本')+'  '+version.installed}</Text>
          <Text modifiers={versionLine}>{'当前热更新  '+version.update}</Text>
        </VStack>}>
        <ChoiceRow t={t} label="来源与鸣谢" icon="info.circle" onPress={()=>onAbout('credits')}/>
        {!__DEV__&&Updates.isEnabled?<UpdateRow t={t}/>:null}
      </Section>
    </Form>
  </Page>;
}
