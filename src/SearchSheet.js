import React, {useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore} from 'react';
import {
  ActivityIndicator, Alert, Animated, FlatList, Keyboard, PanResponder, Platform,
  Pressable, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import {useTheme, Glyph, Label, pressedText, Scene} from './ui';
import {SearchField} from './SearchField';
import {lookup, normalize, search, searchLocal, searchTerm, warmup, notebookEntry} from './dictionary';
import {notebookIndex} from './exampleWords';
import {canUndoSearchAdd} from './model';
import {feedback} from './feedback';
import {lookupContact,lookupDrag,moveLookup,releaseLookup} from './lookupGesture';
import {createAxisLock} from './gestureAxis';
import {PriorityAction,canPrioritize} from './PriorityAction';
import {resultMeaning} from './readingGuide';
import {commonMeaning} from './meaningGuide';
import {searchHistory,rememberLookup,viewedLookup,orderedHistory} from './searchHistory';

const step = 30;
const web = Platform.OS === 'web';
const keepFocus=web?{onMouseDown:event=>event.preventDefault()}:{};
const previewCount=6;
// UIKit 26 can add a soft edge to the first rows of a UIScrollView near
// glass. Put its top edge above the clipped viewport and cancel that inset
// in the content. Row zero and the scroll-to-top position stay unchanged.
const edgeReserve=Platform.OS==='ios'&&parseInt(String(Platform.Version),10)>=26?52:0;

function NotebookButton({card,notebook}) {
  const t=useTheme();
  const {savedFor, pending, failed, busy, toggle, deck, session}=notebook;
  const word=normalize(card.word);
  const saved=savedFor(card);
  const saving=pending===word;
  const retry=failed===word;
  const undo=canUndoSearchAdd(session,saved,card.word);
  if (saved&&!undo&&canPrioritize(saved)&&notebook.onPriority) {
    return <PriorityAction card={saved} onPriority={notebook.onPriority} busy={busy} compact/>;
  }
  if (saved&&!undo) return <View style={styles.accessory} accessible accessibilityRole="text" {...keepFocus}
    accessibilityLiveRegion="polite" accessibilityLabel={card.word+' 已有，'+saved.deck}>
    <Label numberOfLines={1} adjustsFontSizeToFit style={[styles.saved,{color:t.muted}]}>已有</Label>
  </View>;
  return <Pressable accessibilityRole="button"
    accessibilityLabel={undo?'撤销加入 '+card.word:(retry?'重试，将 ':'将 ')+card.word+' 加入单词本'}
    accessibilityHint={undo?'撤销刚刚收录的 '+saved.word:'保存到'+deck+'，下次学新词时优先安排'}
    accessibilityState={{busy:saving,disabled:busy}} accessibilityLiveRegion="polite"
    disabled={busy} onPress={()=>toggle(card,saved)} {...keepFocus}
    style={({pressed})=>[styles.accessory,pressed&&pressedText]}>
    {saving?<ActivityIndicator size="small" color={t.accent}/>:retry?
      <Label numberOfLines={1} style={[styles.saved,{color:t.accent}]}>重试</Label>:undo?
      <View pointerEvents="none" style={styles.undo}>
        <Glyph name="arrow.uturn.backward" size={13} color={t.accent}/>
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}
          style={[styles.saved,{color:t.accent,fontWeight:'600',flexShrink:1}]}>已有</Label>
      </View>:
      <Glyph name="plus" size={20} color={t.accent}/>}
  </Pressable>;
}

function Result({card, onPress, onSpeak, rowHeight, exact, last, notebook, stacked}) {
  const t = useTheme();
  const definition=resultMeaning(card,exact)||(card.lemma?'原形 '+card.lemma:'');
  const focus=exact&&!card.matchedPattern?commonMeaning(card).focus:'';
  const start=focus?definition.indexOf(focus):-1;
  const phonetic = require('./ipa').cardPhonetic(card);
  const transcription = phonetic && (phonetic.startsWith('[')||phonetic.startsWith('/') ? phonetic : '/'+phonetic+'/');
  return (
    <View style={[styles.result,{minHeight:rowHeight}]}>
      <Pressable accessibilityRole="button" onPress={() => onPress(card)} style={({pressed}) => [styles.entry, pressed && pressedText]}>
        <View style={[styles.resultHeading,stacked&&styles.stackedHeading]}>
          <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.72}
            style={[styles.word, exact && styles.match]}>{card.word}</Label>
          {exact && !!transcription && <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8}
            style={[styles.phonetic,stacked&&styles.stackedPhonetic,{color:t.muted,fontFamily:t.system}]}>{transcription}</Label>}
        </View>
        <Label numberOfLines={exact?2:1} style={[styles.meaning, {color:exact?t.ink:t.muted}]}>
          {start<0?definition:<>{definition.slice(0,start)}<Text style={{color:t.accent,fontWeight:'700'}}>{focus}</Text>{definition.slice(start+focus.length)}</>}
        </Label>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={'朗读 ' + card.word}
        onPress={() => {feedback('select');onSpeak(card);}} style={({pressed})=>[styles.accessory, pressed&&pressedText]}>
        <Glyph name={web?'speaker.wave.2':'speaker.wave.2.fill'} size={exact?21:18} color={exact?t.accent:t.muted}/>
      </Pressable>
      <NotebookButton {...{card,notebook}}/>
      {!last && <View pointerEvents="none" style={[styles.hairline,{backgroundColor:t.ink+'20'}]}/>}
    </View>
  );
}

function Recent({card,notebook,recall,remove,minHeight}) {
  const t=useTheme();
  const name=card.query?card.query+'，'+card.word:card.word;
  const pinned=card.pinned===true;
  const color=pinned?t.accent:t.muted;
  const times=card.count>1?card.count+' 次':'';
  return <View style={[styles.result,{minHeight}]}>
    <Pressable accessibilityRole="button" accessibilityState={{selected:pinned}} {...keepFocus}
      accessibilityLabel={(pinned?'取消置顶 ':'置顶 ')+name} accessibilityHint="仅调整查词记录，不改变学习顺序"
      onPress={()=>{feedback(pinned?'undo':'save');searchHistory.setPinned(card,!pinned);}}
      style={({pressed})=>[styles.accessory,pressed&&pressedText]}>
      <Glyph name={pinned?'pin.fill':'pin'} size={17} color={color}/>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={'重新查询 '+name} {...keepFocus}
      accessibilityHint={times?'已查 '+times:undefined}
      style={({pressed})=>[styles.recent,pressed&&pressedText]} onPress={()=>recall(card)}>
      <View style={styles.recentLabel}>
        <Label numberOfLines={2} style={styles.recentWord}>{card.query||card.word}</Label>
        {(!!card.query||!!times)&&<View style={styles.recentInfo}>
          {!!card.query&&<Label numberOfLines={1} style={[styles.subtitle,{color:t.muted,flexShrink:1}]}>{card.word}</Label>}
          {!!times&&<Label numberOfLines={1} style={[styles.times,{color:t.muted}]}>{times}</Label>}
        </View>}
      </View>
    </Pressable>
    <NotebookButton {...{card,notebook}}/>
    <Pressable accessibilityRole="button" accessibilityLabel={'移除 '+name+' 的查词记录'} {...keepFocus}
      accessibilityHint="只删除这条历史，保留单词和学习进度"
      onPress={remove}
      style={({pressed})=>[styles.accessory,pressed&&pressedText]}>
      <Glyph name="xmark" size={14} color={t.muted}/>
    </Pressable>
  </View>;
}

function HistoryOrder({order,onChange}) {
  const t=useTheme();
  return <View style={styles.order} accessibilityRole="tablist" accessibilityLabel="查词记录排序">
    {[['recent','最近查词'],['frequent','常查优先']].map(([id,title])=>{
      const current=order===id;
      return <Pressable key={id} accessibilityRole="tab" accessibilityLabel={title}
        accessibilityState={{selected:current}} onPress={()=>onChange(id)} {...keepFocus}
        style={({pressed})=>[styles.orderChoice,pressed&&pressedText]}>
        <Label maxFontSizeMultiplier={1.3} style={{color:current?t.ink:t.muted,fontSize:15,fontWeight:current?'700':'400'}}>{title}</Label>
        {current&&<View pointerEvents="none" style={[styles.orderMark,{backgroundColor:t.accent}]}/>}
      </Pressable>;
    })}
  </View>;
}

function LookupBackdrop({progress,onDismiss}) {
  // A page of its own, as solid as the one it covers. Nothing shines through.
  const t=useTheme();
  return <Animated.View style={[StyleSheet.absoluteFill,{opacity:progress}]}>
    <Scene/>
    {!!(t.festival||t.scene)&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,
      {backgroundImage:'linear-gradient(180deg, '+t.paper+'12, '+t.paper+'7d 22%, '+t.paper+'50 49%, '+t.paper+'00 83%)'}]}/>}
    <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="收起查词"
      onPress={onDismiss}/>
  </Animated.View>;
}

export function SearchSheet({state, onSpeak, onDetail, onClose, busy, notebookDeck, addFromSearch, undoSearchAdd, onPriority,
  active = true, open = true, panel = undefined}) {
  const t = useTheme();
  const {height, width, fontScale=1} = useWindowDimensions();
  const input = useRef(null);
  const list = useRef(null);
  const closeRequested = useRef(false);
  const transition = useRef(null);
  const displayed = useRef(0);
  const selection = useRef(0);
  const searching=useRef(null),submitting=useRef(null);
  const hasShown = useRef(false);
  const selected = useRef(false);
  const visit=useRef({});
  const {items,order,failed:historyFailed}=useSyncExternalStore(searchHistory.subscribe,searchHistory.getSnapshot,searchHistory.getSnapshot);
  const [expanded,setExpanded]=useState(false);
  const [removed,setRemoved]=useState(null);
  const ordered=useMemo(()=>orderedHistory(items,order),[items,order]);
  const preview=useMemo(()=>{
    const first=ordered.findIndex(row=>!row.pinned);
    return Math.max(previewCount,first<0?ordered.length:first+1);
  },[ordered]);
  const recent=useMemo(()=>{
    const rows=ordered.slice(0,expanded?ordered.length:preview);
    if(removed)rows.splice(removed.index,0,removed);
    return rows;
  },[expanded,ordered,preview,removed]);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(step);
  const [retry, setRetry] = useState(0);
  const [results, setResults] = useState(null);
  const [source,setSource]=useState(null);
  const [pending,setPending]=useState('');
  const [addFailed,setAddFailed]=useState('');
  const saving=useRef(false);
  const resolved=useRef(new Map());
  // The iPhone sheet stays mounted between pulls. End the undo window on
  // dismissal, not when scrolling, typing or opening a detail above it.
  const session=useMemo(()=>open?{}:null,[open]);
  const [keyboard, setKeyboard] = useState(0);
  const [header, setHeader] = useState(54);
  const [frozen, setFrozen] = useState(null);
  // Prepare the native graph before the first pull, not on its first release.
  const [progress] = useState(()=>new Animated.Value(0,{useNativeDriver:!web}));
  const gesture = useRef({offset:0, listTop:0, barHeight:0, viewport:0, content:0, canDismiss:false, drag:null, pull:null});
  const options = useRef(null);
  // Freeze the ranking for the current query. Membership uses live cards,
  // so saving a reverse match cannot shift the list under the user's finger.
  const searchCards=source||state.cards;
  const term=searchTerm(query,searchCards);
  const local = useMemo(() => term ? searchLocal(term, searchCards, limit + 1) : [], [term, searchCards, limit]);
  const valid = results?.term === term && results.cards === searchCards;
  // An empty panel has nothing to look up. Build the index for its first row.
  const live=useMemo(()=>{
    let find;
    return item=>(find||=notebookIndex(state.cards,notebookDeck))(item);
  },[state.cards,notebookDeck]);
  // A closed panel keeps what it showed instead of following every answer.
  const membership=useRef(live);
  if (open) membership.current=live;
  const findSaved=membership.current;
  const loading = Boolean(term && (!valid || results.limit !== limit));
  const matches = valid ? results.items : local;
  const rows = useMemo(() => matches.slice(0, limit), [matches, limit]);
  const hasMore = matches.length > limit;
  const failed = valid && !results.available;
  const top = Math.max(t.top + 9, 18);
  const room = Math.max(48,height-keyboard-top-header-14-(keyboard?8:Math.max(18,t.bottom)));
  const exact = !!term && !!rows[0] && normalize(rows[0].word)===term;
  const panelWidth=Math.min(590,width-(width<360?28:36));
  // Leave two full tap targets beside every result. Move the IPA below the
  // headword when the two would compete for the remaining horizontal space.
  const stacked=exact && !!rows[0].phonetic?.trim() &&
    (width<375 || (rows[0].word.length*13.5+rows[0].phonetic.length*7.5+28)*fontScale>panelWidth-111);
  // Fit whole rows above the iOS keyboard, with extra room for an exact
  // match. The search field and top inset stay fixed as the IME changes.
  const extra = exact ? Math.ceil((stacked?52:30)*Math.max(1,fontScale)) : 0;
  const minRow = Math.ceil(47*Math.max(1,fontScale)+22);
  const fits = Math.max(1,Math.floor((room-extra)/minRow));
  const rowHeight = frozen?.rowHeight ?? Math.max(minRow,Math.min(minRow+10,Math.floor((room-extra)/fits)));
  const leadHeight = rowHeight+extra;
  const contentHeight = Math.max(1,rows.length)*rowHeight + extra + (hasMore||failed?48:0);
  const listHeight = contentHeight>room ? Math.min(room,fits*rowHeight+extra) : contentHeight;
  const recentHeight=Math.ceil(30*Math.max(1,fontScale)+20);
  const historyHeight=recentHeight*(recent.length+2)+(historyFailed?recentHeight:0)+
    recent.reduce((h,card)=>h+(card.query?Math.ceil(18*fontScale):0),0);
  const desired = frozen?.desired ?? Math.min(room,term ? listHeight : historyHeight);
  // The pull distance is independent of the keyboard and the number of hits.
  const travel = frozen?.travel ?? (top + header);
  // The same native value drives the entire presentation. The page below is
  // gone before the first row appears, so no text ever lies on other text.
  // Clamp all alphas during the field's small elastic overpull.
  const motion=useMemo(()=>{
    const map=(inputRange,outputRange)=>progress.interpolate({inputRange,outputRange,extrapolate:'clamp'});
    const stops=[0,1,1+10/travel];
    return {
      material:map([0,.42],[0,1]),
      // Both the glass and the results move as a single surface. Hide the
      // edge of the glass at rest without parking it any farther offscreen.
      translateY:map(stops,[-travel,0,10]),
      fieldOpacity:map([0,5/travel],[0,1]),
      resultsOpacity:map([0,.42,.88],[0,0,1]),
    };
  },[progress,travel]);
  options.current = {active, open, onClose, session, lessMotion:t.lessMotion, travel, desired, rowHeight,
    viewed:valid&&!loading?viewedLookup(term,rows[0]):null};

  function finishReading() {
    const viewed=options.current.viewed;
    if (!selected.current&&viewed) rememberLookup(viewed,viewed.query,visit.current);
  }

  function freezeLayout() {
    // Keyboard dismissal and late search results must not change the distance
    // under the finger or resize the list while it is leaving the screen.
    const {travel, desired, rowHeight} = options.current;
    if (desired) setFrozen({travel, desired, rowHeight});
  }

  function present(drag) {
    if(drag.start==null||drag.displayed===drag.value)return;
    displayed.current=drag.value;
    progress.setValue(drag.value);
    drag.displayed=drag.value;
  }
  function track(drag,dy) {
    const cue=moveLookup(drag,dy);
    present(drag);
    if (cue) feedback(cue);
  }

  function commitDrag(drag,dy,vy) {
    const {commit,cue}=releaseLookup(drag,dy,vy);
    present(drag);
    if (cue) feedback(cue);
    return commit;
  }

  // Observe springs only. During the drag every point is written directly,
  // with no animation, event subscription or second scheduling pass.
  function stopObserving(){
    const ticket=transition.current;
    transition.current=null;
    if(ticket?.listener!=null)progress.removeListener(ticket.listener);
    return !!ticket;
  }
  function grab(drag,key){
    if(!stopObserving()){
      drag.start=drag.closing?1:0;
      return;
    }
    // The last presented frame is usable synchronously, even if touch-up
    // arrives before the native stopAnimation reply. Do not replay a stale
    // starting location after a newer movement has already been painted.
    drag.start=displayed.current;
    progress.stopAnimation(value=>{
      if(gesture.current[key]!==drag||drag.released||drag.displayed!=null||!Number.isFinite(value))return;
      drag.start=displayed.current=value;
    });
  }
  function settle(dismiss, vy = 0, preview = false) {
    if (closeRequested.current && !preview) return;
    stopObserving();
    const ticket = {dismiss};
    transition.current = ticket;
    if(!options.current.lessMotion)ticket.listener=progress.addListener(({value})=>{
      if(transition.current===ticket)displayed.current=value;
    });
    gesture.current.drag = null;
    if (dismiss && !preview) {
      freezeLayout();
      closeRequested.current = true;
      selection.current++;
    }
    // Gesture velocity is points/ms. The native spring operates in units of
    // progress/second, so an interrupted flick picks up at release speed.
    const travel = Math.max(1,options.current.travel);
    const target = {toValue:dismiss?0:1,useNativeDriver:!web};
    const animation = options.current.lessMotion ? Animated.timing(progress,{...target,duration:0}) :
      Animated.spring(progress,{...target,velocity:Math.max(-9,Math.min(9,vy*1000/travel)),
        stiffness:690,damping:47,mass:1,overshootClamping:true,
        restDisplacementThreshold:.9/travel,restSpeedThreshold:28/travel});
    animation.start(({finished}) => {
      if (transition.current !== ticket) return;
      stopObserving();
      if(finished)displayed.current=target.toValue;
      if (!finished || gesture.current.drag || preview) return;
      if (!dismiss) {
        setFrozen(null);
        if (!hasShown.current && options.current.active && !closeRequested.current) {
          hasShown.current = true;
          input.current?.focus();
        }
      }
      else if (options.current.active) {
        // Delay keyboard dismissal until the panel actually leaves. A finger
        // that catches it mid-flight keeps the insertion point and keyboard.
        input.current?.blur();
        finishReading();
        options.current.onClose();
      }
    });
  }

  // A single layer is parked just outside the iPhone window. The same
  // native transform handles a partial pull, a cancelled pull and opening.
  useEffect(()=>{
    if (!panel) return;
    panel.current = {
      begin() {
        if (options.current.open) return;
        const pull = lookupDrag(false,options.current.travel);
        gesture.current.pull = pull;
        grab(pull,'pull');
      },
      move(dy) {
        const pull = gesture.current.pull;
        if (pull&&!pull.released) track(pull,dy);
      },
      release(dy,vy) {
        const pull = gesture.current.pull;
        if (!pull||pull.released) return false;
        pull.released=true;
        // The handoff must use the displayed speed, not the finger's raw
        // speed past the elastic stop, or a long pull snaps further away.
        const commit=commitDrag(pull,dy,vy);
        if (commit) {
          // Start settling on lift, without waiting for the page tree to
          // switch its hit testing. cancel() still owns a rejected opening.
          settle(false,pull.velocity);
          pull.handoff=transition.current;
          return true;
        }
        gesture.current.pull = null;
        settle(true,pull.velocity,true);
        return false;
      },
      cancel() {
        if (!gesture.current.pull) return;
        gesture.current.pull = null;
        settle(true,0,true);
      },
    };
    return ()=>{panel.current = null;};
  },[panel,progress]);

  const dismissAxis=useMemo(createAxisLock,[]);
  const responder = useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponderCapture: event => {
      const data = gesture.current;
      const y = event.nativeEvent.pageY;
      data.blocked=event.nativeEvent.touches.length!==1;
      if(data.blocked)return false;
      data.sample=lookupContact(event.nativeEvent);
      dismissAxis.reset();
      data.initialDy=0;
      const listStart=data.listTop+data.barHeight;
      const inList = y >= listStart && y <= listStart + data.viewport;
      // A swipe that starts mid-list keeps scrolling that list, even if it reaches
      // the end. A fresh upward swipe at the end can dismiss the sheet.
      data.canDismiss = !inList || data.offset + data.viewport >= data.content - 2;
      // Catch a moving panel immediately, including during dismissal. When
      // resting, leave taps, text selection and result scrolling untouched.
      return !!transition.current && options.current.active;
    },
    onMoveShouldSetPanResponderCapture: (event, state) => {
      const data=gesture.current;
      if(data.blocked||!data.sample)return false;
      const g=data.sample(event.nativeEvent,state);
      if(g.numberActiveTouches!==1){data.blocked=true;return false;}
      // Observe sideways movements even when too small to dismiss. Changing
      // the text insertion point must never become an upward dismissal.
      const take=options.current.active && gesture.current.canDismiss && g.numberActiveTouches===1 &&
        dismissAxis.update(g.dx,g.dy)==='y' &&
        (g.dy < -5 || !!transition.current && g.dy > 5);
      // PanResponder zeroes dy at grant, sometimes losing most of a fast swipe.
      if (take) gesture.current.initialDy=g.dy;
      return take;
    },
    onPanResponderGrant: () => {
      const leaving = closeRequested.current;
      closeRequested.current = false;
      freezeLayout();
      const drag = lookupDrag(true,options.current.travel);
      drag.leaving = leaving;
      drag.initialDy=drag.dy=gesture.current.initialDy||0;
      gesture.current.drag = drag;
      grab(drag,'drag');
      if(drag.dy!==0)track(drag,drag.dy);
    },
    onPanResponderStart: (_,g) => {
      if (g.numberActiveTouches>1&&gesture.current.drag) settle(false);
    },
    onPanResponderMove: (event, state) => {
      const drag = gesture.current.drag;
      if (!drag) return;
      const g=gesture.current.sample(event.nativeEvent,state);
      if (g.numberActiveTouches!==1) {settle(false);return;}
      // During the spring we capture at touch-down, before the axis is known.
      const dy=g.absolute?g.dy:drag.initialDy+g.dy;
      if (dismissAxis.update(g.dx,dy)==='y') track(drag,dy);
    },
    onPanResponderRelease: (event, state) => {
      const drag = gesture.current.drag;
      if (!drag) return;
      const g=gesture.current.sample(event.nativeEvent,state,true);
      const dy=g.absolute?g.dy:drag.initialDy+g.dy;
      if (dismissAxis.update(g.dx,dy)==='x') return settle(false);
      const dismiss=commitDrag(drag,dy,g.vy);
      settle(dismiss,drag.velocity);
    },
    onPanResponderTerminationRequest:()=>!gesture.current.drag,
    onPanResponderTerminate: () => {if (gesture.current.drag) settle(false);},
  }),[progress,dismissAxis]);

  useLayoutEffect(() => {
    if (!open) {
      stopObserving();
      closeRequested.current = false;
      hasShown.current = false;
      gesture.current.offset = 0;
      gesture.current.drag = gesture.current.pull = null;
      selection.current++;searching.current?.abort();submitting.current?.abort();
      displayed.current=0;
      progress.setValue(0);
      selected.current=false;
      visit.current={};
      setExpanded(false);
      setRemoved(null);
      list.current?.scrollToOffset({offset:0,animated:false});
      setQuery('');setResults(null);setFrozen(null);setLimit(step);setKeyboard(0);
      setSource(null);setAddFailed('');resolved.current.clear();
      return;
    }
    if (!active) {
      input.current?.blur();
      setSource(null);
      // The keyboard can finish hiding while the detail sheet is on top
      // and our frame listeners are detached.
      setKeyboard(0);
      selection.current++;searching.current?.abort();submitting.current?.abort();
      return;
    }
    // A word can open while the panel is leaving. Bring the panel back after
    // it, rather than leave it half gone and deaf to every touch.
    if (hasShown.current&&!closeRequested.current) return;
    closeRequested.current = false;
    const pull = gesture.current.pull;
    gesture.current.pull = null;
    if(pull?.handoff&&transition.current===pull.handoff)return;
    settle(false,pull?.velocity||0);
  }, [active,open]);
  useEffect(() => () => {
    selection.current++;searching.current?.abort();submitting.current?.abort();
    stopObserving();
    gesture.current.drag = null;
    progress.stopAnimation();
  }, [progress]);

  useEffect(() => {
    if (web || !active) return;
    const change = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow', e => {
      setKeyboard(Math.max(0, height - e.endCoordinates.screenY));
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => { change.remove(); hide.remove(); };
  }, [height,active]);
  useEffect(() => {
    if (!term||!active) {
      if(!active)return;
      setResults(null);
      warmup();
      return;
    }
    let current = true;
    const controller=searching.current=new AbortController();
    const timer = setTimeout(async () => {
      const available = await warmup();
      // Several letters can arrive while Expo is loading the asset for the
      // first time. Only inflate the dictionary pages for the last query.
      if (!current||controller.signal.aborted) return;
      const items = available ? await search(term, searchCards, limit + 1,{signal:controller.signal}) : local;
      if (current&&!controller.signal.aborted) setResults({term, cards:searchCards, items, limit, available});
    }, 55);
    return () => { current = false;controller.abort();clearTimeout(timer); };
  }, [term, searchCards, limit, local, retry,active]);

  function savedFor(card) {
    if (card.id) {
      const same=state.cards.find(c=>c.id===card.id);
      if (same) return same;
    }
    const full=resolved.current.get(normalize(card.word));
    return findSaved(card)||(full&&findSaved(full));
  }
  function liveResult(card) {
    if (!card.id) return card;
    // A frozen query may still contain an id that was just undone. It is
    // now a dictionary result, including when opened or added again.
    return state.cards.find(item=>item.id===card.id) ||
      {word:card.word,meaning:card.meaning,phonetic:card.phonetic,dictionary:true};
  }
  async function toggle(card,saved) {
    if (saving.current||busy||!active||closeRequested.current||options.current.session!==session) return;
    if (savedFor(card)!==saved || (saved&&!canUndoSearchAdd(session,saved,card.word))) return;
    const key=normalize(card.word);
    saving.current=true;
    const request=++selection.current;
    setPending(key);
    setAddFailed('');
    try {
      if (saved) {
        if (!await undoSearchAdd(saved,card.word,session) && options.current.session===session) setAddFailed(key);
        return;
      }
      const full=await notebookEntry(liveResult(card),state.cards);
      // A short prefix match can acquire a lemma only after full lookup.
      if (options.current.session===session) resolved.current.set(key,full);
      if (!findSaved(full)) {
        if (await addFromSearch(full,card.word,session)) {
          if (term&&options.current.session===session&&selection.current===request) {
            selected.current=true;
            rememberLookup(normalize(full.word)===key?card:{word:card.word,lemma:full.word,inferredForm:true},term,visit.current);
          }
        } else if (options.current.session===session) setAddFailed(key);
      }
    } catch {
      if (options.current.session===session) setAddFailed(key);
    } finally {
      saving.current=false;
      setPending('');
    }
  }
  const notebook={savedFor,toggle,session,pending,failed:addFailed,busy:!!busy||!!pending,deck:notebookDeck,onPriority};

  async function show(card, submitted = '') {
    if ((!card && !submitted) || closeRequested.current) return;
    const id = ++selection.current;
    submitting.current?.abort();
    const controller=submitting.current=new AbortController();
    if (submitted) {
      // Return can arrive before the debounced search. Do not open an
      // unrelated local substring match while the exact entry is loading.
      if(submitted===term&&valid&&!failed)card=rows[0];
      else {
        searching.current?.abort();
        [card]=await search(submitted,state.cards,step+1,{signal:controller.signal});
      }
      if (id!==selection.current)return;
      if(!card){setRetry(n=>n+1);return;}
    }
    card=liveResult(card);
    let full = card;
    if (card.dictionary) full = await lookup(card.word, state.cards).catch(() => null) || card;
    if (id !== selection.current || !options.current.active || closeRequested.current) return;
    selected.current=true;
    rememberLookup(full,submitted||term,visit.current);
    input.current?.blur();
    onDetail(full);
  }
  function type(value) {
    selection.current++;submitting.current?.abort();
    const next=searchTerm(value,state.cards);
    // A trailing space or capitalization can preserve the normalized query.
    // Leave its existing list request alive, or restart only if a submit had
    // explicitly cancelled it.
    if(next===term&&searching.current?.signal.aborted)setRetry(n=>n+1);
    if (next !== term) {
      searching.current?.abort();
      if (!next) finishReading();
      selected.current=false;
      visit.current={};
      setSource(next?state.cards:null);
      setRemoved(null);
      setAddFailed('');
      list.current?.scrollToOffset({offset:0, animated:false});
      gesture.current.offset = 0;
      // Two different queries can yield the same list dimensions. In that
      // case iOS will not send another layout event.
      if (!!next!==!!term) gesture.current.content = 0;
      setLimit(step);
    }
    setQuery(value);
  }
  function recall(card) {
    feedback('select');
    type(card.query||card.word);
    selected.current=true;
    rememberLookup(card,card.query,visit.current);
    input.current?.focus();
  }
  function pronounce(card) {
    selected.current=true;
    rememberLookup(card,term,visit.current);
    onSpeak(card.word);
  }
  function removeHistory(card,index) {
    const restore=searchHistory.remove(card);
    if(!restore)return;
    feedback('undo');
    setRemoved({word:card.word,index,restore});
  }
  function restoreHistory(){
    if(removed?.restore()){setRemoved(null);feedback('save');}
  }
  function clearHistory() {
    const title='清空查词记录？';
    const pinned=items.filter(row=>row.pinned).length;
    const body='将永久删除本机全部 '+items.length+' 条查词记录'+(pinned?'，含 '+pinned+' 条置顶':'')+'。单词本和学习进度不受影响。';
    const clear=()=>{feedback('undo');searchHistory.clear();setExpanded(false);setRemoved(null);};
    if (web) {
      if (globalThis.confirm?.(title+'\n'+body)) clear();
    } else Alert.alert(title,body,[{text:'取消',style:'cancel'},{text:'清空',style:'destructive',onPress:clear}],
      {cancelable:true,userInterfaceStyle:t.dark?'dark':'light'});
  }
  function changeOrder(next){
    if(next===order)return;
    feedback('select');
    list.current?.scrollToOffset({offset:0,animated:false});
    gesture.current.offset=0;
    searchHistory.setOrder(next);
  }
  function expand() {
    feedback('select');
    if (expanded) list.current?.scrollToOffset({offset:0,animated:false});
    setExpanded(!expanded);
  }
  // Keep the sort and edit controls outside the scroll effect and at the
  // same position while reading longer histories. A landscape keyboard can
  // leave room for only a single row, in which case everything must scroll.
  const pinTitle=!term&&desired>=(items.length>preview?88:44)+recentHeight;
  const historyTitle=!term&&<View style={styles.historyTitle}>
    {items.length?<HistoryOrder order={order} onChange={changeOrder}/>:
      <Label accessibilityRole="header" style={styles.heading}>最近查词</Label>}
    {items.length>preview&&
      <Pressable accessibilityRole="button" accessibilityState={{expanded}} {...keepFocus}
        accessibilityLabel={expanded?'收起更早的记录':'展开全部 '+items.length+' 条查词记录'}
        style={({pressed})=>[styles.historyAction,pressed&&pressedText]} onPress={expand}>
        <Label style={[styles.link,{color:t.accent}]}>{expanded?'收起':'全部 '+items.length}</Label>
        <Glyph name={expanded?'chevron.up':'chevron.down'} size={11} color={t.accent}/>
      </Pressable>}
    {!!items.length&&<Pressable accessibilityRole="button" accessibilityLabel="清空查词记录" {...keepFocus}
      style={({pressed})=>[styles.historyAction,pressed&&pressedText]} onPress={clearHistory}>
      <Label style={[styles.link,{color:t.accent}]}>清空</Label>
    </Pressable>}
  </View>;
  const listProps={
    style:styles.list,contentContainerStyle:styles.listContent,
    initialNumToRender:8,keyboardShouldPersistTaps:'always',keyboardDismissMode:'none',
    contentInsetAdjustmentBehavior:'never',automaticallyAdjustKeyboardInsets:false,
    bounces:false,directionalLockEnabled:true,scrollEventThrottle:16,showsVerticalScrollIndicator:false,
    onContentSizeChange:(_,h)=>{gesture.current.content=Math.max(0,h-edgeReserve);},
    onScroll:e=>{gesture.current.offset=e.nativeEvent.contentOffset.y;},
  };
  gesture.current.listTop = top + header + 14;
  return (
    <View style={[StyleSheet.absoluteFill, web && open && !active && styles.hidden]}
      accessibilityViewIsModal={active} accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'yes' : 'no-hide-descendants'}
      onAccessibilityEscape={() => settle(true)}
      pointerEvents={active ? 'auto' : 'none'} {...responder.panHandlers}>
      <LookupBackdrop progress={motion.material} onDismiss={()=>settle(true)}/>
      <Animated.View pointerEvents="box-none" style={[styles.content,{marginTop:top,width:panelWidth,
        transform:[{translateY:motion.translateY}]}]}>
        <Animated.View style={{opacity:motion.fieldOpacity}} onLayout={e=>setHeader(e.nativeEvent.layout.height)}>
          <SearchField embedded ref={input} value={query} onChangeText={type}
            accessibilityLabel="英文单词或中文释义" placeholder="查单词或中文释义"
            onSubmit={text=>show(null,searchTerm(text,state.cards))} onEscape={()=>settle(true)}/>
        </Animated.View>
        <Animated.View pointerEvents="box-none" style={[styles.body,{height:desired,opacity:motion.resultsOpacity}]}>
          {pinTitle&&historyTitle}
          <View style={styles.viewport} collapsable={false} onLayout={({nativeEvent:{layout}})=>{
            gesture.current.barHeight=layout.y;
            gesture.current.viewport=layout.height;
          }}>
          {!term ?
            <FlatList key="recent" ref={list} {...listProps} data={recent}
              keyExtractor={item=>normalize(item.word)}
              ListHeaderComponent={<>
                {!pinTitle&&historyTitle}
                {historyFailed&&<Label accessibilityLiveRegion="polite" style={[styles.note,{color:t.muted}]}>
                  无法读写查词记录，变更未保存
                </Label>}
              </>}
              renderItem={({item,index})=>item===removed?
                <Pressable {...keepFocus} accessibilityRole="button" accessibilityLiveRegion="polite"
                  accessibilityLabel={'撤销移除 '+item.word+' 的查词记录'} onPress={restoreHistory}
                  style={({pressed})=>[styles.removed,{minHeight:recentHeight},pressed&&pressedText]}>
                  <Label numberOfLines={1} style={{flex:1,fontSize:15,color:t.muted}}>已移除 {item.word}</Label>
                  <Glyph name="arrow.uturn.backward" size={16} color={t.accent}/>
                  <Label style={[styles.link,{color:t.accent}]}>撤销</Label>
                </Pressable>:
                <Recent card={item} notebook={notebook} recall={recall} remove={()=>removeHistory(item,index)} minHeight={recentHeight}/>}
              ListFooterComponent={!historyFailed&&<Label accessibilityLabel={items.length?'点图钉置顶，记录仅保存在本机':'查过的词会保存在这台设备上'} style={[styles.note,{color:t.muted,fontFamily:t.latin}]}>
                {items.length?'Tap the pin to keep a word at the top. ':''}History stays on this device.
              </Label>}/> :
            <FlatList key="results" ref={list} data={rows} {...listProps}
              extraData={exact} keyExtractor={item=>item.id?'card-'+item.id:'entry-'+normalize(item.word)}
              renderItem={({item,index})=><Result card={item} rowHeight={index?rowHeight:leadHeight}
                exact={index===0&&exact} stacked={!index&&stacked} last={index===rows.length-1}
                onPress={show} onSpeak={pronounce} notebook={notebook}/>}
              ListEmptyComponent={loading?<ActivityIndicator style={styles.waiting} size="small" color={t.muted}/>:
                <Label accessibilityLiveRegion="polite" style={[styles.empty,{color:t.muted}]}>
                  {failed?'离线词典暂时不可用':'没有找到匹配的词条'}
                </Label>}
              ListFooterComponent={failed?
                <Pressable accessibilityRole="button" onPress={()=>{setResults(null);setRetry(n=>n+1);}} style={({pressed})=>[styles.more,pressed&&pressedText]}>
                  <Label style={[styles.moreText,{color:t.accent}]}>重新加载词典</Label>
                </Pressable> : hasMore?
                <Pressable accessibilityRole="button" disabled={loading} style={({pressed})=>[styles.more,pressed&&pressedText]} onPress={()=>setLimit(limit+step)}>
                  <Label style={[styles.moreText,{color:t.accent}]}>{loading?'正在查词…':'显示更多'}</Label>
                </Pressable>:null}/>
          }
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles=StyleSheet.create({
  hidden:{opacity:0},
  content:{alignSelf:'center'},
  body:{marginTop:14,overflow:'hidden',paddingHorizontal:5},
  viewport:{flex:1,overflow:'hidden'},
  list:{flex:1,marginTop:-edgeReserve},
  listContent:{paddingTop:edgeReserve},
  result:{flexDirection:'row',alignItems:'center'},
  hairline:{position:'absolute',bottom:0,left:7,right:6,height:StyleSheet.hairlineWidth},
  entry:{flex:1,minWidth:0,paddingVertical:10,paddingLeft:7,paddingRight:6,gap:4,justifyContent:'center',alignSelf:'stretch'},
  resultHeading:{flexDirection:'row',alignItems:'baseline',gap:9},
  stackedHeading:{flexDirection:'column',alignItems:'stretch',gap:2},
  stackedPhonetic:{maxWidth:'100%'},
  word:{fontSize:19,fontWeight:'500',letterSpacing:-.25,flexShrink:1},
  match:{fontSize:26,fontWeight:'600',letterSpacing:-.65},
  phonetic:{fontSize:15,flexShrink:2,maxWidth:'46%'},
  saved:{fontSize:13,fontWeight:'500'},
  undo:{width:44,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:2},
  meaning:{fontSize:15,lineHeight:21},
  accessory:{height:48,width:44,alignItems:'center',justifyContent:'center',flexShrink:0},
  historyTitle:{minHeight:44,paddingLeft:9,flexDirection:'row',alignItems:'center',flexWrap:'wrap'},
  heading:{fontSize:19,fontWeight:'600',flexGrow:1,marginRight:10},
  order:{flexDirection:'row',alignItems:'center',flexGrow:1,gap:15},
  orderChoice:{minHeight:44,justifyContent:'center',alignItems:'center'},
  orderMark:{position:'absolute',bottom:2,width:17,height:3,borderRadius:1.5},
  historyAction:{minHeight:44,minWidth:44,paddingHorizontal:5,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:3},
  link:{fontSize:14,fontWeight:'500'},
  recent:{alignSelf:'stretch',flex:1,minWidth:0,flexDirection:'row',alignItems:'center',paddingLeft:2,paddingRight:6,paddingVertical:4},
  removed:{flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:10},
  recentLabel:{flex:1,gap:1},
  recentInfo:{flexDirection:'row',alignItems:'baseline',gap:8},
  times:{fontSize:13,fontVariant:['tabular-nums']},
  recentWord:{fontSize:17,fontWeight:'500'},
  subtitle:{fontSize:14},
  note:{fontSize:13,paddingVertical:12,paddingHorizontal:9},
  empty:{textAlign:'center',paddingHorizontal:10,paddingVertical:18,fontSize:16},
  waiting:{marginTop:23},
  more:{minHeight:48,alignItems:'center',justifyContent:'center'},
  moreText:{fontSize:16,fontWeight:'500'},
});
