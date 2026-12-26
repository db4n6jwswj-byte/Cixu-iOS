import {controlEdge, homeControlInset} from './controlSpacing';
import {themeMotion} from './themeMotion';
import {StudyPlanStrip} from './StudyPlanStrip';
import React, {memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  Animated, Easing, FlatList, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions,
} from 'react-native';
import {
  Action, fittedHeading, Glass, Glyph, IconButton, Label, pressedText, Progress, Row, SectionTitle, SlidePicker, useTheme,
} from './ui';
import {SearchField} from './SearchField';
import {apple} from './Apple';
import {daily, history, status} from './model';
import {studyExamples, isTarget} from './dictionary';
import {guideExamples} from './readingGuide';
import {libraryIndex,previewMeaning,rowPronunciation} from './libraryData';
import {actionTitle} from './studyPlan';
import {feedback,getCompletionSound,setCompletionSound} from './feedback';
import {PracticeChart} from './PracticeChart';
import {ReviewLink} from './ReviewOutlook';
import {WallpaperPicker} from './WallpaperPicker';
import {profiles} from './festivalEditions';
import {FestivalHome} from './FestivalHome';
import {InteractiveHome} from './InteractiveHome';
import {VerdantiaHome} from './VerdantiaHome';
import {StillHome} from './StillHome';
import {FestivalBackground} from './seasonal';
import {TodayLink,LibraryLinks} from './PracticeLinks';
import {commonMeaning} from './meaningGuide';
import {PracticeAdjacent,practiceBeside,practicePlacement} from './HomePractice';

const routes=['学习','词库','统计','设置'];
const names={all:'全部',new:'未学',learning:'在学',graduated:'掌握',familiar:'熟词',notebook:'单词本'};
const horizontal=controlEdge;
const dayNames=['日','一','二','三','四','五','六'];
const bottomSpace=t=>Math.max(14,t.bottom)+96;
const libraryFilters=Object.entries(names).map(([id,title])=>({id,title}));

export function ScreenHeader({route,children=null,sub='',onSearch}) {
  const t=useTheme();
  return <View style={[styles.heading,{paddingTop:t.top+12}]}>
    <View style={{flex:1}}>
      <Label accessibilityRole="header" style={styles.title}>{routes[route]}</Label>
      {!!sub&&<Label style={[styles.sub,{color:t.muted}]}>{sub}</Label>}
    </View>
    {children}
    {onSearch&&<IconButton name="magnifyingglass" label="查单词" onPress={onSearch} glass/>}
  </View>;
}

function PreviewLine({text,word,t,mini,lines,style=undefined}) {
  const pieces=useMemo(()=>{
    let offset=0;
    return text.split(/([a-zA-Z]+(?:[-'’][a-zA-Z]+)*)/g).map((part,i)=>{
      const at=offset;
      offset+=part.length;
      return i%2&&isTarget(part,word,text,at)?
        <Text key={i} style={{color:t.ink,fontWeight:'600'}}>{part}</Text>:part;
    });
  },[text,word,t.ink]);
  return <Label accessibilityLabel={text} maxFontSizeMultiplier={1.35} numberOfLines={lines} style={[styles.preview,{color:t.muted,fontFamily:t.latin},mini&&{fontSize:15,lineHeight:20},style]}>{pieces}</Label>;
}

export function Home({artOnly=false,chrome=1,onViewArt=undefined,state,plan,onStart,onEndPractice,onSearch,onDeck,onBook,onAdd,onSpeak,onRoute,now,onAbout,onDaily,onRecommendation,onThemeLearn}) {
  const t=useTheme();
  const {height,width,fontScale}=useWindowDimensions();
  const date=new Date(now);
  const onPractice=()=>onAbout('studio');

  const edition=profiles[t.festival?.id];
  const alignment=edition==='orbit'||edition==='table'?'center':edition==='current'?'right':'left';
  const data=useMemo(()=>daily(state,now),[state,now]);
  const hasDay=!!(data.count.learn||data.count.review);
  const deck=state.homeDeck;
  const shift=useRef(new Animated.Value(0)).current;
  const lastPreview=useRef('');
  // Lead with whatever is ready. The other queue is one direct tap away.
  const preferred=plan[plan.preferred];
  const alternate=plan[plan.preferred==='review'?'learn':'review'];
  const option=preferred.first?preferred:alternate;
  const other=preferred.first&&alternate.first?alternate:null;
  // Either of the two may be a practice that was left halfway.
  const practice=[option,other].map(o=>o?.saved).find(r=>r?.items[r.position].practice);
  const {mode,first,context:exampleIndex}=option;
  const switchDeck=!first&&!!deck&&(data.learn+data.due)>0;
  const emptyDeck=!state.cards.length;
  const empty=emptyDeck?'还没有单词':switchDeck?'这个词库今天学完了':'今天学完了';
  const hint=emptyDeck?'Add words or import a deck.':switchDeck?'More words await in other decks.':'See you tomorrow.';
  const alternative=emptyDeck?'添加或导入单词':switchDeck?'切换词库':'查看统计';
  // Keep the progress row and the two actions still when a sentence changes
  // length. Only the word, pronunciation and example move together.
  const preview=mode+'-'+deck+'-'+(first?.id||'');
  useLayoutEffect(()=>{
    const previous=lastPreview.current;
    lastPreview.current=preview;
    if (!previous||previous===preview||t.lessMotion) {shift.setValue(0);return;}
    shift.setValue(mode==='review'?-1:1);
    const motion=Animated.timing(shift,{toValue:0,duration:212,easing:Easing.out(Easing.cubic),
      useNativeDriver:Platform.OS!=='web'});
    motion.start();
    return ()=>motion.stop();
  },[preview,shift,mode,t.lessMotion]);
  const contexts=useMemo(()=>first?guideExamples(first,studyExamples(first),false):[],[first]);
  const sentence=contexts.length?contexts[exampleIndex%contexts.length]:null;
  const shortDate=(date.getMonth()+1)+'月'+date.getDate()+'日';
  const goal=Math.max(1,state.settings.goal);
  const surface=homeControlInset(width);
  // Leave the safe areas and the tab bar out of the artwork budget. The
  // controls stay in the layout, the illustration gives up space first.
  const dock=bottomSpace(t);
  const bleed=Math.max(surface,(Math.min(700,width)-520)/2);
  const header=t.top+(apple?46:56);
  const practicePosition=practicePlacement(t.festival?'festival':t.scene?.walk?'verdantia':t.scene?.action?'interactive':t.scene?'still':'default',t.festival?edition:t.scene?.id);
  const practiceInline=practiceBeside(width,fontScale)&&['leading','trailing'].includes(practicePosition);
  const room=height-header-dock-(practiceInline?0:64)-(practice?44:0)-(other&&(t.scene||t.festival)?50:0);
  const mini=room<545||fontScale>1.16||width<365;
  const compact=room<420||fontScale>1.45;
  const lines=room<360||fontScale>1.6?1:mini?2:3;
  const heading=mini?44:54;
  const previewSize=Platform.OS==='web'&&first?
    fittedHeading(first.word,Math.min(520,width-2*surface),heading,t.serif):heading;
  const primaryTitle=first?actionTitle(option):alternative;
  const launch=()=>first?onStart(mode):emptyDeck?onAdd():switchDeck?onDeck():onRoute(2);
  return <View style={[styles.home,{paddingHorizontal:surface,paddingBottom:dock}]}>
    {t.festival&&<FestivalBackground t={t} home chrome={chrome}/>}
    <Animated.View style={{flex:1,opacity:chrome}} pointerEvents={artOnly?'none':'auto'}
      accessibilityElementsHidden={artOnly} importantForAccessibility={artOnly?'no-hide-descendants':'auto'}>
    <View style={[styles.heroTop,apple?{paddingTop:t.top-2}:{paddingTop:t.top+12}]}>
      {apple?<apple.DeckButton {...{t,state,onDeck,onBook,onAdd}}/>:t.scene||t.festival?
        <Pressable onPress={onDeck} accessibilityLabel="选择学习词库" accessibilityRole="button"
          style={({pressed})=>[styles.deck,{paddingHorizontal:0,flex:1},pressed&&pressedText]}>
          <Glyph name="book" size={17}/><Label numberOfLines={1} style={{flexShrink:1,fontSize:15,fontWeight:'600'}}>{deck||'全部词库'}</Label>
          <Glyph name="chevron.down" size={12}/>
        </Pressable>:<Glass radius={24} style={{flexShrink:1}}>
        <Pressable onPress={onDeck} accessibilityLabel="选择学习词库" accessibilityRole="button" style={[styles.deck,width<360&&{paddingHorizontal:9,gap:5}]}>
          <Glyph name="book" size={17}/><Label numberOfLines={1} style={{flexShrink:1,fontSize:width<360?13:14,fontWeight:'500'}}>{deck||'全部词库'}</Label>
          <Glyph name="chevron.down" size={12}/>
        </Pressable>
      </Glass>}
      <View style={{flexDirection:'row',alignItems:'center',gap:t.festival?0:6}}>
        {t.festival&&<Pressable accessibilityRole="button" accessibilityLabel="欣赏像素动画"
          accessibilityHint="轻点画面返回学习" onPress={onViewArt} style={({pressed})=>[{width:44,height:44,alignItems:'center',justifyContent:'center'},pressed&&pressedText]}>
          <View style={{width:18,height:16}}>
            {[0,1,2,3].map(i=><View key={i} style={{position:'absolute',width:7,height:7,
              left:i%2?11:0,top:i>1?9:0,borderColor:t.ink,borderTopWidth:2,borderLeftWidth:2,
              transform:[{rotate:[0,90,270,180][i]+'deg'}]}}/>)}
          </View>
        </Pressable>}
        <IconButton name="paintpalette" label="主题画廊" glass={!t.festival} onPress={()=>onAbout('festivals')}/>
        <IconButton name="magnifyingglass" label="查单词" glass={!t.festival} onPress={onSearch}/>
      </View>
    </View>
    {t.festival?<FestivalHome onViewArt={onViewArt} key={t.festival.id}
      {...{onPractice,practicePosition,state,onThemeLearn,first,empty,goal,onRoute,onDaily,onSpeak,hasDay,shortDate,primaryTitle,launch,shift,practice,onEndPractice,room,header}}
      learn={data.count.learn} due={plan.review.left}
      other={other?{title:actionTitle(other),launch:()=>onStart(other.mode)}:null}
      example={sentence?<PreviewLine text={sentence.en} word={first.word} t={t} mini={mini} lines={lines}
        style={{color:t.ink,textAlign:alignment,
          fontFamily:['post','orbit','desk'].includes(edition)?t.serif:t.latin,
          fontSize:mini?15:17,lineHeight:mini?20:25}}/>:
        !first?<Label style={[styles.preview,{color:t.ink,textAlign:alignment}]}>{hint}</Label>:null}/>:t.scene?.walk?<VerdantiaHome
      {...{onPractice,practicePosition,first,empty,goal,onRoute,onDaily,onSpeak,hasDay,onAbout,primaryTitle,launch,shift,practice,onEndPractice,room,bleed}}
      learn={data.count.learn} due={plan.review.left}
      other={other?{title:actionTitle(other),launch:()=>onStart(other.mode)}:null}
      example={sentence?<PreviewLine text={sentence.en} word={first.word} t={t} mini={mini} lines={lines}
        style={{fontFamily:t.latin,fontSize:mini?16:19,lineHeight:mini?21:26}}/>:
        !first?<Label style={[styles.preview,{color:t.muted}]}>{hint}</Label>:null}/>:t.scene?.action?<InteractiveHome
      {...{onPractice,practicePosition,first,empty,goal,onRoute,onDaily,onSpeak,hasDay,shortDate,onAbout,primaryTitle,launch,shift,practice,onEndPractice,room}}
      learn={data.count.learn} due={plan.review.left}
      other={other?{title:actionTitle(other),launch:()=>onStart(other.mode)}:null}
      example={sentence?<PreviewLine text={sentence.en} word={first.word} t={t} mini={mini} lines={lines}
        style={t.scene.id==='stars'?{textAlign:'center',paddingHorizontal:9}:
          t.scene.id==='press'?{fontFamily:t.latin,fontSize:mini?17:20,lineHeight:mini?22:28}:undefined}/>:
        !first?<Label style={[styles.preview,{color:t.muted,textAlign:t.scene.id==='stars'?'center':'left'}]}>{hint}</Label>:null}/>:t.scene?<StillHome
      {...{onPractice,practicePosition,first,empty,goal,onRoute,onDaily,onSpeak,hasDay,primaryTitle,launch,shift,practice,onEndPractice,mini,compact}}
      learn={data.count.learn} due={plan.review.left}
      other={other?{title:actionTitle(other),launch:()=>onStart(other.mode)}:null}
      example={sentence?<PreviewLine text={sentence.en} word={first.word} t={t} mini={mini} lines={lines}
        style={{textAlign:t.scene.id==='cape'?'center':'left',fontFamily:t.latin}}/>:
        !first?<Label style={[styles.preview,{color:t.muted}]}>{hint}</Label>:null}/>:<>
    <View style={{height:mini?12:Math.min(108,height*.12),flexShrink:1}}/>
    <View style={styles.homeContent}>
      {apple?<apple.Today t={t} date={shortDate+'  周'+dayNames[date.getDay()]} shortDate={shortDate}
        learn={data.count.learn} goal={goal} due={plan.review.left} onPress={()=>onRoute(2)}/>:
        <Pressable onPress={()=>onRoute(2)} accessibilityRole="button" accessibilityLabel="查看今天的统计" style={styles.progressLine}>
          <Label style={{fontSize:13,color:t.muted}}>新词 {data.count.learn} / {goal}</Label>
          <Progress value={Math.min(1,data.count.learn/goal)} label="今日新词进度"/>
          <Label style={{fontSize:13,color:t.muted}}>待复习 {plan.review.left}</Label>
        </Pressable>}
      <Animated.View style={{minHeight:!first||compact?0:mini?150:186,justifyContent:'center',
        transform:[{translateX:Animated.multiply(shift,themeMotion(t).shift)}],
        opacity:shift.interpolate({inputRange:[-1,0,1],outputRange:[.4,1,.4]})}}>
      <View style={[styles.heroWord,{minHeight:compact?42:mini?52:64}]}>
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.16} minimumFontScale={.38} style={{fontFamily:first?t.serif:t.body,
          fontSize:first?previewSize:28,fontWeight:'600',letterSpacing:first?-1.65:-.4,flexShrink:1}}>{first?.word||empty}</Label>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',columnGap:10}}>
      {first?<Pressable accessibilityLabel={'朗读单词 '+first.word} accessibilityRole="button"
        onPress={()=>{feedback('listen');onSpeak(first.word);}} onLongPress={()=>{feedback('listen');onSpeak(first.word,{rate:.75});}}
        accessibilityHint="长按慢速朗读" style={({pressed})=>[styles.listen,pressed&&pressedText]}>
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={{fontSize:17,color:t.muted,flexShrink:1,fontFamily:first.phonetic?t.system:t.body}}>{first.phonetic||'朗读'}</Label>
        <Glyph name="speaker.wave.2.fill" color={t.accent} size={18}/>
      </Pressable>:null}
      {hasDay&&<TodayLink {...{t,onDaily}}/>}
      </View>
      {sentence&&<PreviewLine text={sentence.en} word={first.word} t={t} mini={mini} lines={lines}/>}
      {!first&&<Label style={[styles.preview,{color:t.muted}]}>{hint}</Label>}
      </Animated.View>
      <View style={{height:compact?6:mini?12:22}}/>
      <PracticeAdjacent onPractice={onPractice} placement={practicePosition} theme={t}>
        <Action title={primaryTitle} onPress={launch} primary
          icon={first?(apple?'play.fill':'arrow.right'):emptyDeck?'plus':switchDeck?'books.vertical':'chart.bar'}/>
      </PracticeAdjacent>
      {other&&<Action title={actionTitle(other)} style={{marginTop:compact?6:10}} onPress={()=>onStart(other.mode)}/>}
      {practice&&
        <Pressable style={({pressed})=>[styles.resume,pressed&&pressedText]} accessibilityRole="button" onPress={()=>onEndPractice(practice)}>
          <Label style={{color:t.accent,fontSize:15}}>结束重练</Label>
        </Pressable>}
    </View>
    <View pointerEvents="none" style={{flexGrow:1,minHeight:mini?0:12}}/>
    </>}
    </Animated.View>
    {artOnly&&<Pressable style={StyleSheet.absoluteFill} onPress={onViewArt} onAccessibilityEscape={onViewArt}
      accessibilityLabel="返回学习首页" accessibilityRole="button"/>}
  </View>;
}

const libraryKey=item=>item.id;
const rowPress=({pressed})=>pressed?styles.pressedWord:styles.wordRow;
function LibraryRow({item,onDetail,budget}) {
  const t=useTheme();
  const {meaning}=commonMeaning(item);
  const kind=status(item);
  const ipa=rowPronunciation(item,budget-(kind==='new'&&!item.priorityAt?0:62));
  return <Pressable onPress={()=>onDetail(item)} accessibilityRole="button" style={rowPress}>
    <View style={styles.wordLabels}>
      <View style={styles.baseline}>
        <Label style={[styles.wordTitle,{fontFamily:t.serif,flexShrink:1}]} numberOfLines={1}>{item.word}</Label>
        {!!ipa&&<Label style={{fontSize:13,color:t.muted,marginLeft:9,fontFamily:t.system,flexShrink:2}} numberOfLines={1}>{ipa}</Label>}
      </View>
      <Label style={[styles.wordGloss,{color:t.muted}]} numberOfLines={1}>{t.reader?meaning:previewMeaning(meaning)}</Label>
    </View>
    {(item.priorityAt||kind!=='new')?<Label style={{fontSize:13,color:t.accent}}>{item.priorityAt?'优先':names[kind]}</Label>:null}
    <View accessible={false} style={[styles.wordArrow,{borderColor:t.muted}]}/>
  </Pressable>;
}
const WordRow=memo(LibraryRow);

export function Library({state,onDetail,onSearch,onDeck,onAdd,onScroll,onDrill,scrollEnabled=true}) {
  const t=useTheme();
  const [filter,setFilter]=useState('all');
  const [text,setText]=useState('');
  const deck=state.homeDeck;
  const list=useRef(null);
  const index=useMemo(()=>libraryIndex(state.cards,deck),[state.cards,deck]);
  const count=index('priority','').length;
  const [only,setOnly]=useState(false);
  const focused=only&&count>0;
  useEffect(()=>{if (!count) setOnly(false);},[count]);
  const cards=useMemo(()=>index(focused?'priority':filter,text),[index,filter,text,focused]);
  const {fontScale,width}=useWindowDimensions();
  const budget=fontScale>1.18||t.reader?0:Math.floor((width-93)/Math.max(1,fontScale));
  const rowHeight=31+Math.ceil(28*fontScale)+Math.ceil(18*fontScale);
  const rowStyle=useMemo(()=>({height:rowHeight}),[rowHeight]);
  const layout=useCallback((_,i)=>({index:i,length:rowHeight,offset:rowHeight*i}),[rowHeight]);
  const render=useCallback(({item})=><View style={rowStyle}><WordRow item={item} budget={budget} onDetail={onDetail}/></View>,[onDetail,rowStyle,budget]);
  useEffect(()=>{list.current?.scrollToOffset({offset:0,animated:false});},[filter,text,deck,focused]);
  return <View style={styles.flex}>
    <ScreenHeader route={1} onSearch={onSearch}><IconButton label="添加或导入单词" name="plus" onPress={onAdd} glass/></ScreenHeader>
    <View style={styles.libraryControls}>
      <View style={styles.inline}><Pressable accessibilityRole="button" onPress={onDeck} style={[styles.inline,{minHeight:40,flex:1}]}>
        <Label numberOfLines={1} style={{fontWeight:'500',flexShrink:1}}>{deck||'全部词库'}</Label>
        <Glyph name="chevron.down" size={12}/><View style={styles.flex}/>
      </Pressable>
      {!!count&&<Pressable accessibilityRole="button" accessibilityState={{selected:focused}}
        onPress={()=>{setOnly(!focused);setFilter('all');setText('');feedback('select');}}
        style={[styles.inline,{minHeight:44,justifyContent:'center',paddingLeft:10,gap:5}]}>
        {width/fontScale>355&&<Glyph name={focused?'arrow.counterclockwise':'pin'} size={15} color={t.accent}/>}
        <Label style={{color:t.accent,fontSize:14}}>{focused?'看全部':'优先 '+count}</Label>
      </Pressable>}</View>
      <SearchField value={text} onChangeText={setText} placeholder="筛选单词或释义" clearLabel="清空筛选"/>
      {!focused&&<SlidePicker style={{marginTop:11}} items={libraryFilters} value={filter} onChange={setFilter} accessibilityLabel="学习状态"/>}
    </View>
    <FlatList directionalLockEnabled scrollEnabled={scrollEnabled} data={cards} ref={list} keyExtractor={libraryKey} getItemLayout={layout} initialNumToRender={12}
      windowSize={13} maxToRenderPerBatch={16} updateCellsBatchingPeriod={10} keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled" onScroll={onScroll} scrollEventThrottle={1}
      contentContainerStyle={{paddingHorizontal:horizontal,paddingBottom:bottomSpace(t)}}
      ListHeaderComponent={<LibraryLinks {...{t,cards}} total={index('all','').length}
        onDrill={(mode,rows)=>onDrill(mode,rows,(focused?'优先词':names[filter])+(text.trim()?' · 搜索结果':''))}/>}
      ListEmptyComponent={<Label style={[styles.empty,{color:t.muted}]}>{text?'词库中没有匹配的词':filter==='notebook'?'查词时点「＋」即可收藏':'这里还没有词'}</Label>}
      renderItem={render}/>
  </View>;
}

export function Stats({state,onSearch,now,onScroll,onHistory,onDaily,onAbout,scrollEnabled=true}) {
  const t=useTheme();
  const [period,setPeriod]=useState(7);
  const metrics=useMemo(()=>daily(state,now,period),[state,period,now]);
  const cards=useMemo(()=>new Map(state.cards.map(card=>[card.id,card])),[state]);
  const recent=useMemo(()=>history(state),[state]);
  const [amount,setAmount]=useState(12);
  const graduates=state.cards.filter(c=>status(c)==='graduated').length;
  const familiar=state.cards.filter(c=>status(c)==='familiar').length;
  return <ScrollView directionalLockEnabled scrollEnabled={scrollEnabled} style={styles.flex} onScroll={onScroll} scrollEventThrottle={24} showsVerticalScrollIndicator={false}
    contentContainerStyle={{paddingBottom:bottomSpace(t)}}>
    <ScreenHeader route={2} onSearch={onSearch}/>
    <View style={styles.pad}>
      <View style={{marginTop:14,marginBottom:20}}>
        <PracticeChart {...{state,onDaily}} days={metrics.week} onPeriod={setPeriod}/>
      </View>
      <View style={styles.metrics}>
        {[[metrics.streak,'连续学习'],[graduates,'已掌握'],[familiar,'熟词']].map(([value,label],i)=><View key={label} style={{gap:5,alignItems:'center'}}>
          <Label style={{fontFamily:t.mono,fontWeight:'600',fontSize:23,fontVariant:['tabular-nums']}}>{value}{i===0?<Text style={{fontSize:13}}> 天</Text>:''}</Label>
          <Label style={{fontSize:13,color:t.muted}}>{label}</Label>
        </View>)}
      </View>
      <ReviewLink {...{state,now,onAbout}}/>
      <SectionTitle style={{marginTop:22}}>最近学习</SectionTitle>
      {!recent.length&&<Label style={{color:t.muted,lineHeight:23}}>Words you study will appear here.</Label>}
      {recent.slice(0,amount).map(e=>{
        const card=cards.get(e.cardId);
        if (!card) return null;
        const when=new Date(e.time);
        return <Pressable key={e.id} style={[styles.inline,{minHeight:56}]} accessibilityRole="button"
          onPress={()=>onHistory(card,e)}>
          <Label style={{flex:1,fontFamily:t.serif,fontSize:21}} numberOfLines={1}>{card.word}</Label>
          <Label style={{color:t.accent,fontSize:13}}>{e.marked?'熟词':e.grade===1?'不认识':e.grade===2?'有点难':e.grade===4?'很轻松':'认识'}</Label>
          <Label style={{color:t.muted,fontSize:12}}>{when.getMonth()+1}/{when.getDate()} {String(when.getHours()).padStart(2,'0')}:{String(when.getMinutes()).padStart(2,'0')}</Label>
          <Glyph name="chevron.right" size={12} color={t.muted}/>
        </Pressable>;
      })}
      {recent.length>amount&&<Action title="更早的记录" onPress={()=>setAmount(amount+30)}/>}
    </View>
  </ScrollView>;
}

export function Settings({state,onDeck,onSearch,onAdd,onData,onAbout,onGoal,onLearning,onScroll,scrollEnabled=true}) {
  const t=useTheme();
  const [chime,setChime]=useState(getCompletionSound);
  const compact=useWindowDimensions().height-t.top-t.bottom<630;
  const tint={true:t.accent,false:t.subtle};
  const heading=(title,english)=> <View style={{flexDirection:'row',alignItems:'baseline',gap:12,marginTop:compact?19:26,marginBottom:3}}>
    <SectionTitle style={{marginBottom:0}}>{title}</SectionTitle>
    <View style={{flex:1,height:1,backgroundColor:t.accent,opacity:.21}}/>
    <Label numberOfLines={1} maxFontSizeMultiplier={1.12} style={{color:t.accent,fontSize:11,letterSpacing:1.2,fontWeight:'600'}}>{english}</Label>
  </View>;
  return <ScrollView directionalLockEnabled scrollEnabled={scrollEnabled} style={styles.flex} onScroll={onScroll} scrollEventThrottle={24} showsVerticalScrollIndicator={false}
    contentContainerStyle={{paddingBottom:bottomSpace(t)}}>
    <ScreenHeader route={3} onSearch={onSearch}/>
    <View style={styles.pad}>
      <StudyPlanStrip t={t} settings={state.settings} onGoal={onGoal} onLearning={onLearning}/>
      <Row label="当前词库" icon="book" detail={state.homeDeck||'全部词库'} onPress={onDeck}/>
      <Row label="评分模式" icon="scope" detail={state.settings.ratingMode==='detailed'?'精细':'简洁'} onPress={()=>onLearning('ratingMode')}/>
      {heading('声音','AUDIO')}
      <Row label="自动朗读新单词" icon="waveform">
        <Switch accessibilityLabel="自动朗读新单词" trackColor={tint} value={t.speak} onValueChange={v=>t.setOption('speak',v)}/>
      </Row>
      <Row label="完成提示音" icon="bell"><Switch accessibilityLabel="完成提示音" trackColor={tint}
        value={chime} onValueChange={v=>{setChime(v);setCompletionSound(v,true);}}/></Row>
      {heading('外观','DISPLAY')}
      <Row label="主题画廊" icon="paintpalette" detail={t.festivalName} onPress={()=>onAbout('festivals')}/>
      <SlidePicker value={t.scheme} onChange={v=>t.setOption('scheme',v)} accessibilityLabel="显示模式"
        items={[{id:'auto',title:'跟随系统'},{id:'light',title:'浅色'},{id:'dark',title:'深色'}]}/>
      {!t.festival&&!t.scene&&<View style={{marginTop:compact?10:14}}><WallpaperPicker t={t}/></View>}
      {heading('词库与数据','LIBRARY')}
      <Row label="添加或导入单词" icon="plus" onPress={onAdd}/>
      <Row label="导出备份" icon="square.and.arrow.up" onPress={()=>onData('export')}/>
      <Row label="导出升级前备份" icon="square.and.arrow.up" onPress={()=>onData('exportUpgrade')}/>
      <Row label="从备份恢复" icon="arrow.counterclockwise" onPress={()=>onData('restore')}/>
      {heading('关于词序','CIXU')}
      <Row label="来源与鸣谢" icon="info.circle" onPress={()=>onAbout('credits')}/>
      <Row label="本地模型" icon="cpu" onPress={()=>onAbout('models')}/>
    </View>
  </ScrollView>;
}

const styles=StyleSheet.create({
  flex:{flex:1},pad:{paddingHorizontal:horizontal},
  home:{flex:1,width:'100%',paddingHorizontal:horizontal},
  // Keep the native glass controls above artwork painted later in the page.
  heroTop:{zIndex:1,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},
  deck:{flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:15,minHeight:44},
  homeContent:{paddingTop:8,paddingBottom:5,alignSelf:'center',maxWidth:520,width:'100%'},
  heroWord:{justifyContent:'center',marginTop:4},
  listen:{flexShrink:1,alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:12,minHeight:44,marginBottom:2},
  preview:{fontSize:17,lineHeight:24,letterSpacing:-.16},
  progressLine:{marginTop:9,minHeight:41,flexDirection:'row',alignItems:'center',gap:13},
  resume:{minHeight:44,alignItems:'center',justifyContent:'center'},
  heading:{paddingHorizontal:horizontal,paddingBottom:10,flexDirection:'row',alignItems:'center',gap:12},
  title:{fontSize:34,letterSpacing:-1,fontWeight:'600'},
  sub:{fontSize:14,marginTop:5},inline:{flexDirection:'row',alignItems:'center',gap:8},
  baseline:{flexDirection:'row',alignItems:'baseline',gap:6},
  libraryControls:{paddingHorizontal:horizontal,paddingBottom:10},
  wordRow:{flex:1,flexDirection:'row',alignItems:'center',gap:11},
  pressedWord:{flex:1,flexDirection:'row',alignItems:'center',gap:11,opacity:.5},
  wordLabels:{flex:1,gap:5},
  wordTitle:{fontSize:23,lineHeight:28,letterSpacing:-.45},
  wordGloss:{fontSize:14,lineHeight:18},
  wordArrow:{width:7,height:7,borderTopWidth:1.3,borderRightWidth:1.3,marginHorizontal:3,transform:[{rotate:'45deg'}]},
  empty:{textAlign:'center',fontSize:15,marginTop:74},
  metrics:{flexDirection:'row',alignItems:'center',justifyContent:'space-around',marginTop:20},
});
