import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Alert, Animated, AppState, Easing, Keyboard, Modal, PanResponder, Platform, StyleSheet, View} from 'react-native';
import {SafeAreaProvider, initialWindowMetrics} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {say,stopVoice,warmVoice} from './src/pronunciation';
import {ratingCue} from './src/feedbackPolicy';
import {ThemeProvider, useTheme, Action, feedback, Glass, Label, Scene} from './src/ui';
import {MainPages} from './src/Navigation';
import {apple} from './src/Apple';
import {FormSheet} from './src/Sheets';
import {SearchSheet} from './src/SearchSheet';
import {Study,WordDetail} from './src/Study';
import {Finish} from './src/Finish';
import {load,dispatch} from './src/storage';
import {needsReadingUpgrade} from './src/readingUpgrade';
import {getLatest,canUndoSearchAdd} from './src/model';
import {readPreference,writePreference} from './src/preferences';
import {pickWords,pickBackup,exportBackup,exportTemplate} from './src/transfer';
import {mark,next,previous,practiceMisses,progress} from './src/round';
import {studyPlan,beginSession,loadSessions,saveSessions,refreshSessions,nextOption,actionTitle} from './src/studyPlan';
import {warmup,concealedMatch} from './src/dictionary';
import {exampleDeck} from './src/exampleWords';
import {useHomeWidgets} from './src/widgetBridge';

const floatingSearch=Platform.OS==='ios';

function confirmChoice(t,title,body,cancel,proceed,action) {
  if (Platform.OS==='web') {
    if(globalThis.confirm(title+'\n'+body)) action();
    return;
  }
  Alert.alert(title,body,[{text:cancel,style:'cancel'},{text:proceed,style:'destructive',onPress:action}],
    {userInterfaceStyle:t.dark?'dark':'light'});
}

// UIKit presents the root page sheet. Within it, keep the same presentation
// and give drill-downs a direction instead of replacing the entire scene.
function SheetStage({depth,busy,back,children,compactSheet=false,reading=false}) {
  const t=useTheme();
  const previous=useRef(depth);
  const x=useRef(new Animated.Value(0)).current;
  const current=useRef(null);
  current.current={depth,busy,back,lessMotion:t.lessMotion,reader:t.reader};
  useLayoutEffect(()=>{
    const from=previous.current;
    previous.current=depth;
    if (!floatingSearch||t.lessMotion||depth===from) {x.setValue(0);return;}
    x.setValue(depth>from?38:-18);
    const slide=Animated.timing(x,{toValue:0,duration:260,easing:Easing.out(Easing.cubic),useNativeDriver:true});
    slide.start();
    return ()=>slide.stop();
  },[depth,t.lessMotion,x]);
  const swipe=useMemo(()=>{
    const reset=()=>Animated.spring(x,{toValue:0,stiffness:470,damping:39,mass:1,useNativeDriver:true}).start();
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture:(_,g)=>floatingSearch&&current.current.depth>1&&
        !current.current.busy&&!current.current.reader&&g.moveX-g.dx<23&&g.numberActiveTouches===1&&
        g.dx>8&&g.dx>Math.abs(g.dy)*1.6,
      onPanResponderMove:(_,g)=>{if(!current.current.lessMotion)x.setValue(Math.min(78,Math.max(0,g.dx*.44)));},
      onPanResponderRelease:(_,g)=>{
        if(!current.current.busy&&g.dx>15&&g.dx+g.vx*95>75){feedback('select');current.current.back();}
        else reset();
      },
      onPanResponderTerminate:reset,
    });
  },[x]);
  return <View style={[styles.root,{backgroundColor:compactSheet&&!t.reduceGlass?'transparent':t.paper}]} onAccessibilityEscape={back}>
    {reading&&!compactSheet&&!t.reduceGlass&&<Scene route={1} practice/>}
    <Animated.View style={[styles.root,{transform:[{translateX:x}]}]} {...swipe.panHandlers}>
      {children}
    </Animated.View>
  </View>;
}

function AppContent() {
  const t=useTheme();
  const [state,setState]=useState(null);
  const [route,setRoute]=useState(0);
  const [sessions,setSessions]=useState([]);
  const round=sessions[0]||null;
  function setRound(value) {
    setSessions(old=>{
      const group=typeof value==='function'?value(old[0]):value;
      return group?[group,...old.slice(1)]:old.slice(1);
    });
  }
  const [studying,setStudying]=useState(false);
  const [stack,setStack]=useState([]);
  const [search,setSearch]=useState(false);
  const panel=useRef(null);
  const [now,setNow]=useState(Date.now);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [loadError,setLoadError]=useState('');
  const [foreground,setForeground]=useState(true);
  const writing=useRef(false);
  const editorGuard=useRef(null);
  const announcement=useRef(null);
  const blockedUntil=useRef(0);
  const continueAfter=useRef(0);
  const activeSheet=stack[stack.length-1];
  const origin=stack[0];
  const quick=!!apple&&!!origin&&(['goal','voice','deck','add'].includes(origin.type)||
    origin.type==='detail'&&origin.card?.dictionary&&!origin.card?.id);
  const showing=!!activeSheet||search;
  const item=studying?round?.items[round.position]:null;
  const current=item?state?.cards.find(c=>c.id===item.id):null;
  const plan=useMemo(()=>state&&(!studying||!current)?studyPlan(state,sessions,now):null,
    [state,sessions,studying,current,now]);
  const more=studying&&round&&!current?nextOption(plan,round):null;
  const hidden=current&&!round?.pending?current.word:null;

  const notify=useCallback(text=>{
    clearTimeout(announcement.current);
    setMessage(text);
    announcement.current=setTimeout(()=>setMessage(''),3100);
  },[]);
  const speak=useCallback(async word=>{
    try {
      await say(word,t.voice);
    } catch { notify('暂时无法朗读，请稍后重试。'); }
  },[notify,t.voice]);
  function silence(){stopVoice();}
  useEffect(()=>{if(t.voice==='alba')void warmVoice().catch(()=>{});},[t.voice]);
  const initialize=useCallback(async()=>{
    setLoadError('');
    try {
      let snapshot=await load();
      const stored=readPreference('round');
      let saved;
      try {saved=JSON.parse(stored||'null');} catch {notify('本组位置无法读取，已答过的词仍保留学习记录。');}
      let active=loadSessions(snapshot,saved);
      if (needsReadingUpgrade(snapshot)) {
        try {
          snapshot=await dispatch({type:'upgradeReading',expectedRevision:snapshot.revision,
            protectedIds:active.flatMap(r=>r.items.map(item=>item.id))});
          active=active.map(r=>({...r,revision:snapshot.revision}));
        } catch {
          snapshot=await load();
          active=loadSessions(snapshot,saved);
          if (needsReadingUpgrade(snapshot)) notify('词库更新未完成，保留原词库，下次启动重试。');
        }
      }
      setSessions(active);
      setState(snapshot);
      setNow(Date.now());
      void warmup().catch(()=>{});
    } catch(e) {setLoadError(e.message||'无法读取本机词库');}
  },[notify]);
  useEffect(()=>{
    initialize();
    const timer=setInterval(()=>setNow(Date.now()),45000);
    const listener=AppState.addEventListener('change',nextState=>{
      const visible=nextState==='active';
      setForeground(visible);
      if (visible) setNow(Date.now());else silence();
    });
    return ()=>{clearInterval(timer);clearTimeout(announcement.current);listener.remove();silence();};
  },[initialize]);
  useLayoutEffect(()=>{
    if (!state) return;
    try {writePreference('round',saveSessions(sessions));}
    catch {notify('本组位置未保存，已答过的词仍保留学习记录。');}
  },[sessions,state,notify]);
  useEffect(()=>{
    if (current&&t.speak&&!round.pending) speak(current.word);
  },[current?.id,round?.position,t.speak,studying,speak]);
  function push(sheet) {
    Keyboard.dismiss();setError('');
    setStack(old=>old.concat(sheet));
  }
  function close() {
    if (writing.current) return;
    if (activeSheet?.type==='edit'&&editorGuard.current?.()) {
      confirmChoice(t,'放弃更改？','词条中还有未保存的内容。','继续编辑','放弃更改',pop);
      return;
    }
    pop();
  }
  function pop() {
    Keyboard.dismiss();silence();setError('');
    if (stack.length) setStack(old=>old.slice(0,-1));
    else setSearch(false);
  }
  function dismissAll() {
    Keyboard.dismiss();silence();setError('');setStack([]);setSearch(false);
  }
  function detail(card) {
    if (!card||hidden&&(concealedMatch(card.word,hidden)||card.lemma&&concealedMatch(card.lemma,hidden))) return;
    feedback('select');
    push({type:'detail',card});
  }
  const openSearch=useCallback((source=undefined)=>{
    if (hidden||showing||writing.current) {panel.current?.cancel();return;}
    if (source!=='gesture') feedback('select');
    setSearch(true);
  },[hidden,showing]);
  const studyPull=useMemo(()=>{
    let startDy=0,dragging=false;
    const cancel=()=>{
      if (dragging) panel.current?.cancel();
      dragging=false;
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder:(_,g)=>{
        if (!round?.pending||showing||g.numberActiveTouches!==1||
            g.moveY-g.dy>=t.top+106||g.dy<=10||g.dy<=Math.abs(g.dx)*1.5) return false;
        // React Native resets dy to zero when granting the responder.
        startDy=g.dy;
        return true;
      },
      onPanResponderGrant:()=>{
        dragging=true;
        panel.current?.begin();
        panel.current?.move(startDy);
      },
      onPanResponderStart:(_,g)=>{if(g.numberActiveTouches>1)cancel();},
      onPanResponderMove:(_,g)=>{
        if (g.numberActiveTouches!==1) {cancel();return;}
        if (dragging) panel.current?.move(startDy+g.dy);
      },
      onPanResponderRelease:(_,g)=>{
        if (!dragging) return;
        dragging=false;
        const dy=startDy+g.dy;
        if (panel.current?panel.current.release(dy,g.vy):(dy>64||dy>22&&g.vy>.5)) openSearch('gesture');
      },
      onPanResponderTerminate:cancel,
    });
  },[round?.pending,showing,t.top,openSearch]);
  async function write(action,onSaved) {
    if (writing.current) return false;
    writing.current=true;setBusy(true);setError('');
    try {
      const updated=await dispatch({...action,expectedRevision:state.revision});
      setState(updated);setNow(Date.now());
      if (updated!==state) setSessions(old=>studying?
        (old.length>1?[old[0],...refreshSessions(old.slice(1),updated,action)]:old):
        refreshSessions(old,updated,action));
      onSaved(updated);
      return true;
    } catch(e) {
      if (showing) setError(e.message);else notify(e.message);
      return false;
    } finally {writing.current=false;setBusy(false);}
  }
  const notebookDeck=state&&exampleDeck(state.homeDeck,studying?round?.deck:undefined);
  function notebookChanged(updated,cue='save') {
    // Quick additions and their undo never rebuild the group in progress.
    if (updated.revision!==state.revision) {
      if (studying) setRound(previous=>previous&&{...previous,revision:updated.revision});
      feedback(cue);
    }
  }
  async function addToNotebook(type,card,token,offset=undefined,session=undefined) {
    if (concealedMatch(token,hidden,card.example,offset) ||
        concealedMatch(card.word,hidden,card.example,offset)) return false;
    return write({type,card,token,deck:notebookDeck,session},notebookChanged);
  }
  const addFromExample=(card,token,offset)=>addToNotebook('addFromExample',card,token,offset);
  const addFromSearch=(card,token,session)=>addToNotebook('addFromSearch',card,token,undefined,session);
  function undoSearchAdd(card,token,session) {
    if (!canUndoSearchAdd(session,card,token) || sessions.some(r=>r.items.some(entry=>entry.id===card.id))) return false;
    return write({type:'undoSearchAdd',card,token,session},updated=>notebookChanged(updated,'undo'));
  }
  function commit(action) {
    write(action,updated=>{
      if (action.type==='import'&&updated.cards.length===state.cards.length) {
        setError('这个词库里已有相同的词。');
        return;
      }
      if (updated!==state) {
        const removed=['undo','delete','reset'].includes(action.type)||action.type==='familiar'&&!action.value;
        feedback(removed?'undo':action.type==='homeDeck'?'select':action.type==='regrade'?'change':'save');
      }
      if (action.type==='import') notify('已添加 '+(updated.cards.length-state.cards.length)+' 个词');
      if (action.type==='restore') notify('已恢复 '+updated.cards.length+' 个词');
      if (action.type==='edit'||activeSheet?.type==='detail'&&action.type!=='delete') {
        if(action.type==='edit') setStack(old=>old.slice(0,-1));
        return;
      }
      if (search&&(action.type==='import'||action.type==='delete')) {
        // Close the editor and the old detail, leaving the query underneath.
        Keyboard.dismiss();silence();setError('');setStack([]);
      } else dismissAll();
    });
  }
  async function transfer(kind) {
    if (writing.current) return;
    setError('');
    try {
      if (kind==='export') return await exportBackup(state);
      if (kind==='template') return await exportTemplate();
      const data=kind==='restore'?await pickBackup():await pickWords();
      if (data) push({type:kind,data});
    } catch(e) {if (showing) setError(e.message);else notify(e.message);}
  }
  function begin(mode) {
    const groups=beginSession(state,sessions,mode);
    if (!groups) {setNow(Date.now());notify('当前词库暂时没有可练习的词。');return;}
    feedback('start');Keyboard.dismiss();setSessions(groups);setStudying(true);
  }
  useHomeWidgets({state,sessions,theme:'glass',now,foreground,onOpen:link=>{
    // Keep a draft or pending import intact when opening from the Home Screen.
    if (writing.current||showing) return;
    if (link.type==='study') {
      if (studying) return;
      const choice=studyPlan(state,sessions);
      if (choice[choice.preferred].first) begin(choice.preferred);
      else setRoute(state.cards.length?2:1);
      return;
    }
    if (link.type==='word') {
      const selected=state.cards.find(c=>c.id===link.id);
      if (selected) {
        if (!studying) setRoute(1);
        detail(selected);
        return;
      }
      notify('这条词已不在当前词库中。');
    }
    // Preserve the interrupted group for the next visit.
    if (studying) {silence();setStudying(false);}
    setRoute(link.type==='stats'?2:1);
  }});
  function leave() {
    if (writing.current) return;
    silence();setStudying(false);
    // Preserve a revealed answer, even on the last card. Only Continue
    // consumes an ordinary rating, including after a cold restart.
    if (round?.position===round?.items.length) setRound(null);
    setRoute(0);
  }
  function continueStudy() {
    if(writing.current||!round.pending||Date.now()<Math.max(blockedUntil.current,continueAfter.current)) return;
    silence();
    const upcoming=next(round);
    feedback(upcoming.position===upcoming.items.length?'complete':'next');
    setRound(upcoming);blockedUntil.current=Date.now()+155;
  }
  function respond(grade) {
    if (!current||writing.current||Date.now()<blockedUntil.current||showing) return;
    const pending=round.pending;
    // Acknowledge the accepted finger action without waiting on storage.
    // Only celebrate the final familiar mark once the write is durable.
    const cue=ratingCue(grade,!!pending,round.position===round.items.length-1);
    if (cue!=='complete') feedback(cue);
    const after=updated=>{
      if (cue==='complete') feedback('complete');
      const rated=mark(round,updated,grade);
      if (grade===0) {
        silence();setRound(next(rated));
      } else setRound(rated);
      // The Continue button replaces Know at the same coordinates. A
      // second tap from the same double tap must not dismiss the answer.
      blockedUntil.current=Date.now()+150;
      continueAfter.current=Date.now()+(grade===3&&!pending?300:150);
    };
    if (item.practice&&grade!==0) {after(state);return;}
    let action;
    if (grade===0) action={type:'familiar',id:current.id,value:true,learning:!item.practice,
      replaceEventId:item.practice?undefined:pending?.eventId};
    else if (pending) action={type:'regrade',id:current.id,eventId:pending.eventId,grade};
    else action={type:'rate',id:current.id,grade};
    write(action,after);
  }
  function undo() {
    if (!round || writing.current) return;
    const answer=round.pending||round.answers[round.answers.length-1];
    if (!answer) return;
    feedback('undo');
    if (answer.practice&&answer.grade!==0) {
      silence();setRound(previous(round,state.revision));return;
    }
    const action=answer.grade===0?{type:'familiar',id:answer.id,value:false}:
      {type:'undo',id:answer.id,eventId:answer.eventId};
    write(action,updated=>{
      silence();setRound(previous(round,updated.revision));
    });
  }
  function renderSheet() {
    if (!activeSheet) return null;
    if (activeSheet.type!=='detail')
      return <FormSheet key={stack.length+'-'+activeSheet.type} sheet={activeSheet} state={state} nested={stack.length>1} editorGuard={editorGuard}
        onClose={close} onData={transfer} onPush={push} onDetail={detail} onSpeak={speak} onCommit={commit} busy={busy} error={error}/>;
    const selected=activeSheet.card;
    const card=selected.id?state.cards.find(c=>c.id===selected.id):selected;
    if (!card) return <Action title="返回" onPress={close}/>;
    const id=card.id;
    const editing=!studying;
    return <>
      {error?<Label accessibilityRole="alert" style={{padding:12,textAlign:'center',color:t.dark?'#f7b5a3':'#a1322a'}}>{error}</Label>:null}
      <WordDetail key={stack.length+'-'+(id||card.word)} {...{state,card,busy,notebookDeck,addFromExample}} nested={stack.length>1} onSpeak={speak} onDetail={detail}
        onClose={close} protectedWord={hidden}
        onEdit={editing?()=>push({type:'edit',card}):undefined}
        onFamiliar={editing?()=>commit({type:'familiar',id,value:!card.familiar}):undefined}
        onRegrade={grade=>commit({type:getLatest(state,id)?'regrade':'rate',id,grade})}
        onUndo={()=>commit({type:'undo',id})} onReset={()=>commit({type:'reset',id})}
        onDelete={()=>commit({type:'delete',id})}/>
    </>;
  }
  // Opening or dismissing lookup should not ask SwiftUI to reconcile the
  // TabView, all of its lists and their embedded views. Keep callbacks live
  // without capturing an old sheet, a suspended round or an old revision.
  const actions=useRef(null);
  useLayoutEffect(()=>{actions.current={openSearch,begin,push,commit,detail,transfer};});
  // The clock and tab selection should not invalidate every recycled cell.
  const pageActions=useMemo(()=>({
    onEndPractice:group=>setSessions(old=>old.filter(r=>r!==group||!r.items[r.position]?.practice)),
    onSearch:source=>actions.current.openSearch(source),onStart:(...args)=>actions.current.begin(...args),
    onDeck:()=>actions.current.push({type:'deck'}),onBook:deck=>actions.current.commit({type:'homeDeck',deck}),
    onAdd:()=>actions.current.push({type:'add'}),onDetail:card=>actions.current.detail(card),
    onGoal:()=>actions.current.push({type:'goal'}),
    onHistory:(card,event)=>actions.current.push({type:'history',card,event}),
    onAbout:type=>actions.current.push({type}),onData:kind=>actions.current.transfer(kind),
  }),[]);
  const pages=useMemo(()=>!state||studying?null:
    <MainPages {...{state,route,setRoute,plan,now,panel}} {...pageActions} onSpeak={speak}/>,
    [state,studying,route,plan,now,speak,pageActions]);
  return <View collapsable={false} style={[styles.root,{backgroundColor:t.paper}]}>
    <StatusBar style={t.dark?'light':'dark'}/>
    {!state?<View style={styles.loading}>
      <Scene/>
      {loadError?<><Label style={styles.hint}>{loadError}</Label><Action title="重新打开词库" primary onPress={initialize}/></>:
        <><ActivityIndicator color={t.accent}/><Label style={{marginTop:14,color:t.muted}}>正在打开词库…</Label></>}
    </View>:studying?<View style={styles.root} {...studyPull.panHandlers}>
      <Scene practice/>
      <View style={styles.study}>
        {current?<Study {...{state,busy,notebookDeck,addFromExample}} card={current} {...progress(round)}
          exampleIndex={item.context??(item.retry?1:0)} revealed={!!round.pending} lastGrade={round.pending?.grade}
          onBack={leave} onUndo={undo} onSpeak={speak} onDetail={detail} onKnow={()=>respond(3)} onForgot={()=>respond(1)}
          onFamiliar={()=>respond(0)} onRate={respond} onContinue={continueStudy}/>:
          <Finish {...{round,state,busy}} onHome={leave} onMore={()=>begin(more.mode)} moreTitle={more?actionTitle(more):''}
            onPractice={()=>{feedback('start');setRound(practiceMisses(round));}} onUndo={undo} onDetail={detail} onSpeak={speak}/>}
      </View>
    </View>:pages}
    {floatingSearch&&state&&<SearchSheet panel={panel} open={search} {...{state,busy,notebookDeck,addFromSearch,undoSearchAdd}} onSpeak={speak}
      onDetail={detail} onClose={pop} active={search&&!activeSheet}/>}
    {!!message&&!activeSheet&&<View pointerEvents="none" style={[styles.toast,{bottom:t.bottom+88}]}>
      <Glass radius={20} style={{paddingVertical:13,paddingHorizontal:18}}>
        <Label accessibilityLiveRegion="polite" style={{fontSize:14}}>{message}</Label>
      </Glass>
    </View>}
    {apple&&<apple.QuickSheet t={t} visible={quick} kind={origin?.type} busy={busy} expanded={stack.length>1} onDismiss={close}>
      {quick&&<SheetStage compactSheet depth={stack.length} busy={busy} back={close}>{renderSheet()}</SheetStage>}
    </apple.QuickSheet>}
    {(activeSheet&&!quick||search&&!floatingSearch)&&<Modal visible transparent={search&&!floatingSearch}
      presentationStyle={search&&!floatingSearch?'overFullScreen':'pageSheet'}
      animationType={(search&&!floatingSearch)||t.lessMotion?'none':'slide'}
      onRequestClose={close} allowSwipeDismissal={stack.length===1&&!busy&&activeSheet?.type!=='edit'}>
      {search&&!floatingSearch&&<SearchSheet {...{state,busy,notebookDeck,addFromSearch,undoSearchAdd}} onSpeak={speak} onDetail={detail} onClose={pop} active={!activeSheet}/>}
      {activeSheet&&<SheetStage reading={activeSheet.type==='detail'} depth={stack.length} busy={busy} back={close}>
        {renderSheet()}
      </SheetStage>}
    </Modal>}
  </View>;
}

export default function App() {
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}>
    <ThemeProvider><AppContent/></ThemeProvider>
  </SafeAreaProvider>;
}
const styles=StyleSheet.create({
  root:{flex:1},study:{width:'100%',maxWidth:680,alignSelf:'center',flex:1},
  loading:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:24},
  hint:{textAlign:'center',marginBottom:18},toast:{position:'absolute',alignSelf:'center',maxWidth:'92%'},
});
