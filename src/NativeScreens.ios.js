import React,{memo,useCallback,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Alert,Platform,View,useWindowDimensions} from 'react-native';
import {StudyPlanStrip} from './StudyPlanStrip';
import * as Updates from 'expo-updates';
import {checkManually,runningVersion,updateStatus,resourceChanges,appliedDiff} from './updatePolicy';
import {nativeCompatibility} from './modelCapabilities';
import {RUNTIME} from './compatibility';
import {waitForWrites} from './storage';
import {modes as hapticModes} from './feedbackPolicy';
import {feedback,getCompletionSound,setCompletionSound} from './feedback';
import {
  Button,ContentUnavailableView,ContextMenu,Form,Group,HStack,Image,Label,List,Mask,Menu,NavigationStack,
  Picker,ProgressView,Rectangle,RNHostView,Section,Spacer,Text,Toggle,Toolbar,ToolbarItem,useNativeState,VStack,ZStack,
} from '@expo/ui/swift-ui';
import {
  accessibilityElement,accessibilityHidden,accessibilityLabel,alignmentGuide,animation,Animation,buttonBorderShape,
  buttonStyle,contentShape,contentTransition,controlSize,disabled,fixedSize,font,foregroundStyle,frame,ignoreSafeArea,labelsHidden,
  layoutPriority,lineLimit,listRowBackground,listRowInsets,listRowSeparator,
  listSectionSpacing,listStyle,menuOrder,minimumScaleFactor,monospacedDigit,navigationBarTitleDisplayMode,navigationTitle,
  opacity,padding,pickerStyle,scrollContentBackground,scrollDismissesKeyboard,searchable,shapes,tag,tint,
  createModifierWithEventListener,
} from '@expo/ui/swift-ui/modifiers';
import {Scene,useTheme} from './ui';
import {formRowBackground,hairline,listRow,ownStyles,pageEdges} from './rowStyle.ios';
import {daily,history,status} from './model';
import {libraryContentHeight,libraryIndex,previewMeaning,rowPronunciation} from './libraryData';
import {Segments,BookMenu} from './Apple';
import {SwiftMark} from './Symbols.ios';
import {typeStyle,titleFace} from './typeStyle.ios';
import {DesktopIcons,hasIconAssets} from './DesktopIcons.ios';
import {WallpaperPicker} from './WallpaperPicker';
import {MovingContent} from './TabMotion.ios';
import {PracticeChart} from './PracticeChart';
import {ReviewLink} from './ReviewOutlook';
import {LibraryLinks} from './PracticeLinks';
import {commonMeaning} from './meaningGuide';

const plain=buttonStyle('plain');
const stretch=frame({maxWidth:Infinity,alignment:'leading'});
const hit=contentShape(shapes.rectangle());
// Hiding List's scroll background doesn't clear SwiftUI's individual cells.
// Set the trait on ForEach (including its placeholders) and on the reused
// row roots. The library's outermost view is the context menu, not its button.
const clearRows=[listRowBackground('#00000000')];
const clear=[...clearRows,listRowSeparator('hidden')];
const viewport=pageEdges;
const compactRow=listRowInsets({top:8,bottom:8,leading:16,trailing:16});
const listInsets=listRowInsets({top:9,bottom:9,leading:20,trailing:20});
// Starts the line under a row without text where the text of the others starts.
const underText=alignmentGuide('listRowSeparatorLeading',44);
// The line under a row of a list ends where its contents end.
const lineEnd=width=>alignmentGuide('listRowSeparatorTrailing',width-40);
const digit=monospacedDigit();
const unbounded=ignoreSafeArea({regions:'all',edges:'all'});
const small=(t,text='')=>font(typeStyle(t,{textStyle:'subheadline'},titleFace(text)));
const single=[lineLimit(1),minimumScaleFactor(.75)];
const keyFor=item=>item.id;
const byState={all:'全部',new:'未学',learning:'在学',graduated:'掌握',familiar:'熟词',notebook:'单词本'};
const libraryFilters=Object.entries(byState).map(([id,title])=>({id,title}));
const schemes=[{id:'auto',title:'跟随系统'},{id:'light',title:'浅色'},{id:'dark',title:'深色'}];
const iosVersion=parseInt(String(Platform.Version),10);

// On binaries without cixuEdgeFade, soften the clipped list itself. Keep the
// scene, search drawer and system bars outside the mask. The last 12 points
// are the empty padding below the list in pageEdges.
const fade=(height,colors)=><Rectangle modifiers={[frame({height}),foregroundStyle({
  type:'linearGradient',colors,startPoint:{x:.5,y:0},endPoint:{x:.5,y:1},
})]}/>;
const edgeMask=<Mask.Content>
  <VStack spacing={0}>
    {fade(8,['#ffffff00','#ffffffbf','#ffffff'])}
    <Rectangle modifiers={[foregroundStyle('#ffffff')]}/>
    {fade(24,['#ffffff','#ffffffca','#ffffff00','#ffffff00','#ffffff00'])}
  </VStack>
</Mask.Content>;

function DetailArrow({t}) {
  return <Image systemName="chevron.right" size={13} color={t.muted+'a8'} modifiers={[accessibilityHidden()]}/>;
}
function numberMotion(t,value) {
  return t.lessMotion||iosVersion<17?[]:[contentTransition('numericText'),
    animation(Animation.smooth({duration:.28}),value)];
}

function Page({title,route,onSearch,onAdd=undefined,children}) {
  const t=useTheme();
  const readingList=route===1||route===2;
  const fadeEdges=readingList&&!ownStyles&&!t.reduceGlass&&!t.reader;
  return <NavigationStack>
    <Toolbar>
      <ZStack modifiers={[navigationTitle(title),navigationBarTitleDisplayMode('inline')]}>
        <Group modifiers={[unbounded]}><RNHostView>
          <View pointerEvents="none" style={{flex:1}}><Scene readingList={readingList} route={route}/></View>
        </RNHostView></Group>
        <MovingContent route={route}>
          {fadeEdges?<Mask>{children}{edgeMask}</Mask>:children}
        </MovingContent>
      </ZStack>
      <Toolbar.Content>
        {onAdd?<ToolbarItem placement="topBarTrailing">
          <Button modifiers={[accessibilityLabel('添加或导入单词')]} onPress={onAdd}>
            <SwiftMark t={t} name="plus" color={t.ink} size={17}/>
          </Button>
        </ToolbarItem>:null}
        <ToolbarItem placement="topBarTrailing">
          <Button modifiers={[accessibilityLabel('查单词')]} onPress={onSearch}>
            <SwiftMark t={t} name="magnifyingglass" color={t.ink} size={17}/>
          </Button>
        </ToolbarItem>
      </Toolbar.Content>
    </Toolbar>
  </NavigationStack>;
}

function Empty({message,symbol,action,onPress}) {
  const t=useTheme();
  const button=<Button label={action} onPress={onPress}
    modifiers={[buttonStyle('bordered'),buttonBorderShape('capsule'),
      controlSize('large'),tint(t.accent)]}/>;
  return iosVersion>=17?<ContentUnavailableView title={message} systemImage={symbol} actions={button}
    modifiers={[...clear,frame({minHeight:208})]}/>:
    <VStack spacing={16} modifiers={[...clear,frame({minHeight:180,maxWidth:Infinity})]}>
      <Label title={message} systemImage={symbol}/>{button}
    </VStack>;
}

const wordStack=[stretch];
const wordTitle=t=>font(typeStyle(t,{textStyle:'title3',weight:'medium'},'latin'));
const wordStatus=[layoutPriority(1),...single];

// Expo reuses this component for different items. The menu and handlers
// belong to the slot, but a tap must always resolve the last committed card.
function LibraryWord({item,style,onDetail,onSpeak,onPriority}) {
  const {meaning}=commonMeaning(item);
  const current=useRef(item);
  useLayoutEffect(()=>{current.current=item;},[item]);
  const show=useCallback(()=>onDetail(current.current),[onDetail]);
  const kind=status(item);
  const eligible=kind==='new'||kind==='learning';
  const pinned=!!item.priorityAt;
  const menu=useMemo(()=><ContextMenu.Items>
    {eligible&&onPriority?<Button label={pinned?'取消优先':'优先学'} systemImage={pinned?'pin.slash':'pin'}
      onPress={()=>{onPriority(current.current,!pinned);}}/>:null}
    <Button label="朗读单词" systemImage="speaker.wave.2" onPress={()=>{feedback('select');onSpeak(current.current.word);}}/>
    <Button label="查看详情" systemImage="book" onPress={show}/>
  </ContextMenu.Items>,[onSpeak,show,onPriority,eligible,pinned]);
  const ipa=rowPronunciation(item,style.budget-(kind==='new'&&!pinned?0:62));
  return <ContextMenu modifiers={style.row}>
    <ContextMenu.Trigger>
      <Button onPress={show} modifiers={style.button}>
        <HStack spacing={10} modifiers={style.stack}>
          <VStack alignment="leading" spacing={4} modifiers={wordStack}>
            <HStack spacing={9} alignment="firstTextBaseline">
              <Text modifiers={style.title}>{item.word}</Text>
              {ipa?<Text modifiers={style.ipa}>{ipa}</Text>:null}
            </HStack>
            <Text modifiers={style.subtitle}>{style.reader?meaning:previewMeaning(meaning)}</Text>
          </VStack>
          {item.priorityAt||kind!=='new'?<Text modifiers={style.status}>{item.priorityAt?'优先':byState[kind]}</Text>:null}
          {style.arrow}
        </HStack>
      </Button>
    </ContextMenu.Trigger>
    {menu}
  </ContextMenu>;
}

// The system's search field, kept in view. See SearchDrawer.swift.
const prompt='在词库中搜索单词或释义';
const searchDrawer=(query,cleared,onChange)=>ownStyles?
  createModifierWithEventListener('cixuSearchDrawer',event=>onChange(event?.text??''),{prompt,cleared}):
  searchable(query,{prompt,placement:'navigationBarDrawer',onChange});

function LibraryScreen({state,onDetail,onSearch,onDeck,onAdd,onBook,onSpeak,onPriority,onDrill}) {
  const t=useTheme();
  const {fontScale,width}=useWindowDimensions();
  const contentHeight=libraryContentHeight(fontScale);
  const [filter,setFilter]=useState('all');
  const [text,setText]=useState('');
  const query=useNativeState('');
  const [cleared,setCleared]=useState(0);
  const index=useMemo(()=>libraryIndex(state.cards,state.homeDeck),[state.cards,state.homeDeck]);
  const count=index('priority','').length;
  const [only,setOnly]=useState(false);
  const focused=only&&count>0;
  useLayoutEffect(()=>{if (!count) setOnly(false);},[count]);
  const cards=useMemo(()=>index(focused?'priority':filter,text),[index,filter,text,focused]);
  function clearFilter() {
    setOnly(false);
    setCleared(n=>n+1);
    query.set('');
    setText('');
    setFilter('all');
  }
  const style=useMemo(()=>({
    row:[...clearRows,listInsets,hairline,lineEnd(width)],button:[listRow(t)],
    budget:fontScale>1.18||t.reader?0:Math.floor((width-93)/Math.max(1,fontScale)),
    stack:[stretch,frame({minHeight:contentHeight}),hit],
    title:[wordTitle(t),layoutPriority(1),foregroundStyle(t.ink),...single],
    ipa:[font({textStyle:'footnote'}),foregroundStyle(t.muted),...single],
    subtitle:[small(t),foregroundStyle(t.muted),lineLimit(1)],
    status:[small(t),...wordStatus,foregroundStyle(t.accent)],
    arrow:<DetailArrow t={t}/>,reader:t.reader,
  }),[t.ink,t.muted,t.accent,t.dark,t.reader,t.pixel,t.latin,contentHeight,width,fontScale]);
  const render=useCallback(({item})=><LibraryWord {...{item,style,onDetail,onSpeak,onPriority}}/>,[style,onDetail,onSpeak,onPriority]);
  const filtered=!!text||filter!=='all';
  return <Page {...{onSearch,onAdd}} title="词库" route={1}>
    <List modifiers={[listStyle('plain'),scrollContentBackground('hidden'),scrollDismissesKeyboard('interactively'),
      searchDrawer(query,cleared,setText),...viewport]}>
      <HStack modifiers={[...clear,listRowInsets({top:0,bottom:0,leading:20,trailing:20})]}>
        <BookMenu {...{t,state,onDeck,onBook,onAdd}}/>
        <Spacer/>
        {count?<Button modifiers={[plain,foregroundStyle(t.accent),small(t),
          frame({minWidth:52,minHeight:44}),layoutPriority(1),hit,accessibilityLabel(focused?'看全部':'优先 '+count)]} onPress={()=>{
            feedback('select');clearFilter();setOnly(!focused);
          }}>
          <HStack spacing={5}>
            {width/fontScale>355?<SwiftMark t={t} name={focused?'arrow.counterclockwise':'pin'} size={15}/>:null}
            <Text modifiers={[digit,...single]}>{focused?'看全部':'优先 '+count}</Text>
          </HStack>
        </Button>:null}
      </HStack>
      {!focused?<Group modifiers={[...clear,listInsets]}><Segments label="学习状态" items={libraryFilters} value={filter} onChange={setFilter}/></Group>:null}
      {cards.length?<VStack spacing={0} modifiers={[...clear,listRowInsets({top:0,bottom:0,leading:20,trailing:20})]}>
        <RNHostView matchContents={{vertical:true}}><LibraryLinks {...{t,cards}} total={index('all','').length}
          onDrill={(mode,rows)=>onDrill(mode,rows,(focused?'优先词':byState[filter])+(text.trim()?' · 搜索结果':''))}/></RNHostView>
      </VStack>:null}
      {cards.length?<List.ForEach data={cards} modifiers={clearRows} recycling overscanCount={15}
        estimatedItemSize={contentHeight} keyExtractor={keyFor}>{render}</List.ForEach>:
        <Empty symbol={text?'text.magnifyingglass':filter==='familiar'?'checkmark.circle':'book.closed'}
          action={filtered?'清除筛选':'添加或导入单词'} onPress={filtered?clearFilter:onAdd}
          message={text?'词库中没有匹配的词':filter==='all'?'这里还没有词':
          ({new:'没有未学的词',learning:'还没有在学的词',graduated:'还没有掌握的词',familiar:'还没有标记熟词',notebook:'查词时点「＋」即可收藏'})[filter]}/>}
    </List>
  </Page>;
}
export const Library=memo(LibraryScreen);

function Metric({label,value,t}) {
  return <VStack spacing={5} modifiers={[frame({maxWidth:Infinity}),accessibilityElement('combine'),
    accessibilityLabel(label+' '+value)]}>
    <Text modifiers={[font(typeStyle(t,{textStyle:'title2',weight:'semibold',design:'monospaced'})),digit,foregroundStyle(t.ink),...single,
      ...numberMotion(t,parseInt(value,10))]}>{value}</Text>
    <Text modifiers={[small(t),foregroundStyle(t.muted),...single]}>{label}</Text>
  </VStack>;
}

// A short English running head fits beside the Chinese section name only
// where it has room. VoiceOver reads the Chinese heading once.
function SectionHeading({t,title,english,large=false}){
  const {width,fontScale}=useWindowDimensions();
  const showEnglish=!t.reader&&width/fontScale>=356;
  return <HStack spacing={10} alignment="firstTextBaseline">
    <Text modifiers={[font(typeStyle(t,large?{textStyle:'title3',weight:'semibold'}:
      {textStyle:'subheadline',weight:'medium'})),foregroundStyle(large?t.ink:t.muted),layoutPriority(1)]}>{title}</Text>
    {showEnglish?<Spacer minLength={0}/>:null}
    {showEnglish?<Text modifiers={[font(typeStyle(t,{textStyle:'caption'},large?'latin':'pixel')),
      foregroundStyle(t.muted),accessibilityHidden(),...single]}>{english}</Text>:null}
  </HStack>;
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

export function Stats({state,now,onSearch,onHistory,onHome,onDaily,onAbout}) {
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
  const records=useMemo(()=>history(state).filter(item=>cardMap.has(item.cardId)),[state,cardMap]);
  const hasActivity=metrics.week.some(d=>d.learn||d.review);
  const queue=[metrics.learn?'待学 '+metrics.learn+' 词':'',metrics.due?'待复习 '+metrics.due+' 词':''].filter(Boolean).join(' · ');
  const render=useCallback(({item})=>{
    const card=cardMap.get(item.cardId);
    const answer=item.marked?'熟词':({1:'不认识',2:'有点难',3:'认识',4:'很轻松'})[item.grade];
    return <Button modifiers={[listRow(t),...clearRows,listInsets,hairline,lineEnd(width)]} onPress={()=>onHistory(card,item)}>
      <HStack spacing={10} modifiers={[stretch,frame({minHeight:49}),hit]}>
        <VStack alignment="leading" spacing={4} modifiers={[stretch]}>
          <Text modifiers={[wordTitle(t),foregroundStyle(t.ink),...single]}>{card.word}</Text>
          <Text modifiers={[font(typeStyle(t,{textStyle:'footnote'})),digit,foregroundStyle(t.muted),...single]}>{dateLabel(item.time,now)}</Text>
        </VStack>
        <Text modifiers={[small(t),foregroundStyle(t.accent),layoutPriority(1),...single]}>{answer}</Text>
        <DetailArrow t={t}/>
      </HStack>
    </Button>;
  },[cardMap,onHistory,now,width,t.muted,t.accent,t.ink,t.dark,t.pixel,t.latin,t.reader]);
  return <Page title="统计" route={2} onSearch={onSearch}>
    <List modifiers={[listStyle('plain'),scrollContentBackground('hidden'),...viewport]}>
      <VStack spacing={20} modifiers={[...clear,listRowInsets({top:6,bottom:14,leading:20,trailing:20})]}>
        <RNHostView matchContents={{vertical:true}}>
          <PracticeChart {...{state,onDaily}} days={metrics.week} onPeriod={setPeriod} emptyText={false}/>
        </RNHostView>
        {hasActivity?null:<VStack spacing={15} modifiers={[frame({maxWidth:Infinity,minHeight:narrow?160:212})]}>
          <SwiftMark t={t} name="chart.bar" size={36}/>
          <Text modifiers={[font(typeStyle(t,{textStyle:'headline'})),foregroundStyle(t.ink)]}>最近 {period} 天没有练习</Text>
          {queue?<Text modifiers={[small(t),foregroundStyle(t.muted)]}>{'全部词库 · '+queue}</Text>:null}
          <Button label="去学习" onPress={onHome} modifiers={[
            buttonStyle('bordered'),buttonBorderShape('capsule'),
            controlSize('large'),tint(t.accent),font(typeStyle(t,{textStyle:'body'}))]}/>
        </VStack>}
        <HStack modifiers={[padding({top:8})]}>
          <Metric t={t} label="连续学习" value={metrics.streak+' 天'}/>
          <Metric t={t} label="已掌握" value={String(graduated)}/>
          <Metric t={t} label="熟词" value={String(familiar)}/>
        </HStack>
        <RNHostView matchContents={{vertical:true}}>
          <ReviewLink {...{state,now,onAbout}}/>
        </RNHostView>
      </VStack>
      {records.length?<Group modifiers={[...clear,listRowInsets({top:12,bottom:4,leading:20,trailing:20})]}>
        <SectionHeading t={t} title="最近学习" english="Recent activity" large/>
      </Group>:null}
      {records.length?<List.ForEach data={records} modifiers={clearRows} estimatedItemSize={Math.max(49,Math.ceil(41*fontScale)+4)} keyExtractor={keyFor}>{render}</List.ForEach>:
        null}
    </List>
  </Page>;
}

function RowLabel({t,title,icon}) {
  return <Label title={title} icon={<SwiftMark t={t} name={icon} size={19}/>}
    modifiers={[font(typeStyle(t,{textStyle:'body'},titleFace(title))),foregroundStyle(t.ink),layoutPriority(1),...single]}/>;
}

// A setting that is changed once needs a row, not a permanent row of buttons.
// The whole row opens the menu, like the rows around it that open a panel. The
// menu grows out of its label, so that shows only the value. The name stays.
function MenuRow({t,label,icon,items,value,onChange}) {
  const current=items.find(item=>item.id===value)?.title||'';
  const {width,fontScale}=useWindowDimensions();
  const level=items===hapticModes&&width/fontScale>345?items.findIndex(item=>item.id===value):-1;
  const row=part=><HStack spacing={8} modifiers={[stretch,frame({minHeight:32}),hit]}>
    <HStack modifiers={[layoutPriority(1),opacity(part==='name'?1:0)]}><RowLabel t={t} title={label} icon={icon}/></HStack>
    <Spacer minLength={4}/>
    <HStack spacing={8} modifiers={[opacity(part==='name'?0:1)]}>
      {level>=0?<HStack spacing={2} alignment="bottom" modifiers={[accessibilityHidden()]}>
        {[6,10,14].map((height,i)=><Rectangle key={i} modifiers={[frame({width:4,height}),
          foregroundStyle(t.accent),opacity(i<level?1:.22),
          ...(t.lessMotion?[]:[animation(Animation.smooth({duration:.18}),level)])]}/>)}
      </HStack>:null}
      <Text modifiers={[small(t,current),foregroundStyle(t.muted),...single]}>{current}</Text>
      <Image systemName="chevron.up.chevron.down" size={12} color={t.muted+'a8'}/>
    </HStack>
  </HStack>;
  return <ZStack modifiers={[compactRow]}>
    <HStack modifiers={[accessibilityHidden()]}>{row('name')}</HStack>
    <Menu modifiers={[plain,menuOrder('fixed'),accessibilityLabel(label+'，'+current)]} label={row('value')}>
      <Picker label={label} selection={value} onSelectionChange={next=>{if (next!==value) onChange(next);}}
        modifiers={[pickerStyle('inline'),labelsHidden()]}>
        {items.map(item=><Text key={item.id} modifiers={[tag(item.id)]}>{item.title}</Text>)}
      </Picker>
    </Menu>
  </ZStack>;
}

function ChoiceRow({label,icon,detail='',onPress,t,disclosure=true,busy=false}) {
  return <Button onPress={onPress} modifiers={[listRow(t),compactRow,disabled(busy)]}>
    <HStack spacing={8} modifiers={[stretch,frame({minHeight:32}),hit]}>
      <RowLabel t={t} title={label} icon={icon}/>
      <Spacer minLength={4}/>
      {busy?<ProgressView modifiers={[controlSize('small'),tint(t.accent)]}/>:null}
      {detail?<Text modifiers={[small(t,detail),foregroundStyle(t.muted),...single]}>{detail}</Text>:null}
      {disclosure?<DetailArrow t={t}/>:null}
    </HStack>
  </Button>;
}

function UpdateRow({t}) {
  const native=Updates.useUpdates();
  const [manual,setManual]=useState('idle');
  const status=updateStatus(native,manual);
  const progress=native.downloadProgress;
  const target=native.downloadedUpdate||native.availableUpdate;
  const changes=useMemo(()=>resourceChanges(Updates.manifest,target?.manifest),[target?.manifest]);
  const id=native.downloadedUpdate?.updateId||(status==='ready'?null:Updates.updateId);
  const [diffId,setDiffId]=useState(null);
  React.useEffect(()=>{
    let live=true;
    if(id)Updates.readLogEntriesAsync(7*86400000).then(logs=>{
      if(live&&appliedDiff(logs,id))setDiffId(id);
    }).catch(()=>{});
    return ()=>{live=false;};
  },[id]);
  const patched=!!id&&diffId===id;
  const changeText=changes?(changes.changed?'有 '+changes.changed+' 项资源变化，'+changes.unchanged+' 项未变。':'本次资源没有变化。'):'';
  const text={
    checking:'检查中…',downloading:progress>0?'下载中 '+Math.floor(progress*100)+'%':'下载中…',
    current:'已是最新',failed:'重试',ready:patched?'差量补丁已就绪':'已就绪',restarting:'正在重启…',
    idle:patched?'已应用差量补丁':'增量优先',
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
      Alert.alert('应用更新',changeText+(patched?'代码补丁已校验。':'')+'现在重启，或等下次启动时自动应用。',[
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

export function Settings({state,onDeck,onSearch,onAdd,onData,onAbout,onGoal,onLearning}) {
  const t=useTheme();
  const [chime,setChime]=useState(getCompletionSound);
  const [nativeInfo,setNativeInfo]=useState(null);
  const featureVersion=require('../app.json').expo.version;
  useLayoutEffect(()=>{let active=true;nativeCompatibility().then(info=>{if(active)setNativeInfo(info);});return()=>{active=false;};},[]);
  const version=useMemo(()=>runningVersion(Updates,__DEV__,featureVersion,nativeInfo),[featureVersion,nativeInfo]);
  const {height,fontScale}=useWindowDimensions();
  const compact=height-t.top-t.bottom<842 || fontScale>1.05;
  // One translucent fill per section. The pressed state adds only a highlight.
  const rowBackground=formRowBackground(t,true);
  const heading=(title,english)=><SectionHeading {...{t,title,english}}/>;
  return <Page title="设置" route={3} onSearch={onSearch}>
    <Form modifiers={[scrollContentBackground('hidden'),listSectionSpacing(compact?'compact':'default'),tint(t.accent),...viewport]}>
      <Section modifiers={clearRows}>
        <VStack modifiers={[stretch,listRowInsets({top:0,bottom:0,leading:0,trailing:0})]}>
          <RNHostView matchContents={{vertical:true}}>
            <StudyPlanStrip t={t} settings={state.settings} onGoal={onGoal} onLearning={onLearning}/>
          </RNHostView>
        </VStack>
      </Section>
      <Section modifiers={[rowBackground]}>
        <ChoiceRow t={t} label="当前词库" icon="book" detail={state.homeDeck||'全部词库'} onPress={onDeck}/>
        <ChoiceRow t={t} label="评分模式" icon="scope" detail={state.settings.ratingMode==='detailed'?'精细':'简洁'} onPress={()=>onLearning('ratingMode')}/>
        <ChoiceRow t={t} label="背词通知" icon="bell" onPress={()=>onAbout('reminders')}/>
        <ChoiceRow t={t} label="桌面小组件" icon="square.grid.2x2" onPress={()=>onAbout('widgets')}/>
      </Section>
      <Section header={heading('声音与触感','Sound & haptics')} modifiers={[rowBackground]}>
        <ChoiceRow t={t} label="朗读声音" icon="speaker.wave.2" detail={{alba:'Alba · 英式','alba-live':'Alba · 实时英式',us:'系统 · 美式',gb:'系统 · 英式'}[t.voice]} onPress={()=>onAbout('voice')}/>
        <Toggle isOn={t.speak} onIsOnChange={v=>t.setOption('speak',v)} modifiers={[compactRow,frame({minHeight:32})]}>
          <RowLabel t={t} title="自动朗读新单词" icon="waveform"/>
        </Toggle>
        <Toggle isOn={chime} onIsOnChange={v=>{setChime(v);setCompletionSound(v,true);}} modifiers={[compactRow,frame({minHeight:32})]}>
          <RowLabel t={t} title="完成提示音" icon="bell"/>
        </Toggle>
        <MenuRow t={t} label="触感反馈" icon="hand.tap" items={hapticModes} value={t.haptics} onChange={v=>t.setOption('haptics',v)}/>
      </Section>
      <Section header={heading('外观','Appearance')} modifiers={[rowBackground]}>
        <ChoiceRow t={t} label="主题画廊" icon="paintpalette" detail={t.festivalName} onPress={()=>onAbout('festivals')}/>
        <MenuRow t={t} label="显示模式" icon="circle.lefthalf.filled" items={schemes} value={t.scheme}
          onChange={v=>{feedback('select');t.setOption('scheme',v);}}/>
        {!t.festival&&!t.scene?<VStack modifiers={[stretch,listRowInsets({top:9,bottom:9,leading:12,trailing:12}),underText]}>
          <RNHostView matchContents={{vertical:true}}>
            <WallpaperPicker t={t}/>
          </RNHostView>
        </VStack>:null}
        {hasIconAssets?<DesktopIcons t={t} modifiers={[compactRow]} label={<RowLabel t={t} title="桌面图标" icon="app"/>}/>:null}
      </Section>
      <Section header={heading('词库与数据','Library & backups')} modifiers={[rowBackground]}>
        <ChoiceRow t={t} label="添加或导入单词" icon="plus" onPress={onAdd}/>
        <ChoiceRow t={t} label="导出备份" icon="square.and.arrow.up" disclosure={false} onPress={()=>onData('export')}/>
        <ChoiceRow t={t} label="导出升级前备份" icon="square.and.arrow.up" disclosure={false} onPress={()=>onData('exportUpgrade')}/>
        <ChoiceRow t={t} label="从备份恢复" icon="arrow.counterclockwise" disclosure={false} onPress={()=>onData('restore')}/>
      </Section>
      <Section header={heading('关于词序','About Cixu')} modifiers={[rowBackground]} footer={
        <VStack alignment="leading" spacing={4} modifiers={[stretch,foregroundStyle(t.muted),padding({bottom:8})]}>
          <Text modifiers={versionLine}>{'版本 '+version.installed+(!__DEV__&&Updates.isEnabled?'（'+version.update+'）':'')}</Text>
          <Text modifiers={[...versionLine,font(typeStyle(t,{textStyle:'footnote'}))]}>{'功能 '+featureVersion+(nativeInfo?.build?' · 构建 '+nativeInfo.build:'')+' · '+(nativeInfo?.runtime||Updates.runtimeVersion||(__DEV__?RUNTIME:'原生兼容信息不可用'))}</Text>
          {!__DEV__&&Updates.isEnabled&&<Text modifiers={[...versionLine,font(typeStyle(t,{textStyle:'footnote'}))]}>相同资源可复用，有可用补丁时只下载代码差异。</Text>}
        </VStack>}>
        <ChoiceRow t={t} label="来源与鸣谢" icon="info.circle" onPress={()=>onAbout('credits')}/>
        <ChoiceRow t={t} label="本地模型" icon="cpu" onPress={()=>onAbout('models')}/>
        {!__DEV__&&Updates.isEnabled?<UpdateRow t={t}/>:null}
      </Section>
    </Form>
  </Page>;
}
