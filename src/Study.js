import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Animated, Easing, PanResponder, Platform,
  StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { Action, IconButton, useTheme } from './ui';
import { feedback } from './feedback';
import { studySwipe, studyDelta, studyPreview } from './studySwipe';
import * as StudyChrome from './StudyChrome';
import { getLatest, status, retrievability } from './model';
import {effectiveDue} from './dailyPolicy';
import { StudyReading } from './StudyReading';
import { CardReading, detailScroll } from './detailTouch';
const { GradeChoice, Header, TextButton, DetailHeader } = StudyChrome;

// Track the direction during a drag, but commit only on release. A quick
// reversal back towards the centre cancels a swipe just like a short drag.
function useStudySwipe({ key, active, reduced, onKnow, onForgot }) {
  const { width } = useWindowDimensions();
  const movement = useRef(new Animated.Value(0)).current;
  const options = useRef(null);
  const selecting = useRef(null);
  const rebound = useRef(null);
  const [dragging, setDragging] = useState(false);
  const peek = useRef(false);
  const onPeekChange = useCallback(open => { peek.current = open; }, []);
  options.current = { key, active, reduced, width, onKnow, onForgot };
  useEffect(() => {
    selecting.current = null;
    rebound.current = null;
    setDragging(false);
    movement.stopAnimation();
    movement.setValue(0);
    return () => { selecting.current = null; movement.stopAnimation(); };
  }, [key, movement]);

  const responder = useMemo(() => {
    let startX, startY, startKey, origin, swipe, blocked = false;
    function returnToCentre() {
      if (!selecting.current) return;
      selecting.current = null;
      setDragging(false);
      if (options.current.reduced) {
        movement.setValue(0);
      } else {
        const motion = Animated.spring(movement, {
          toValue: 0, damping: 28, stiffness: 420, mass: .64,
          overshootClamping: true, useNativeDriver: Platform.OS !== 'web',
        });
        rebound.current = motion;
        motion.start(() => { if (rebound.current === motion) rebound.current = null; });
      }
    }
    function eligible() {
      const current = options.current;
      return current.active && !blocked && !peek.current && current.key === selecting.current?.key;
    }
    function track(dx, dy) {
      const drag = selecting.current;
      const { position, detent } = drag.swipe.move(dx, dy);
      drag.position = position;
      if (drag.from != null) movement.setValue(studyPreview(position, drag.from));
      if (detent) feedback('detent');
    }
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: (e, g) => {
        startKey = options.current.key;
        blocked = !options.current.active || peek.current ||
          g.numberActiveTouches !== 1 || e.nativeEvent.touches.length !== 1;
        if (blocked) returnToCentre();
        else {
          const {pageX,pageY,identifier} = e.nativeEvent.touches[0];
          origin = {pageX,pageY,identifier};
          swipe = studySwipe(options.current.width);
        }
        return false;
      },
      onMoveShouldSetPanResponderCapture: (_, g) => {
        if (g.numberActiveTouches !== 1) blocked = true;
        if (blocked || startKey !== options.current.key || !options.current.active || peek.current ||
            !swipe?.capture(g.dx,g.dy)) return false;
        // PanResponder zeros dx/dy upon grant. Keep the part before capture
        // so a quick flick and a slow drag cross the same physical point.
        startX = g.dx;
        startY = g.dy;
        return true;
      },
      onPanResponderGrant: () => {
        const { key } = options.current;
        const resume = rebound.current && !options.current.reduced;
        const drag = { key, swipe, position: 0, from: resume ? null : 0 };
        selecting.current = drag;
        setDragging(true);
        track(startX, startY);
        if (resume) movement.stopAnimation(value => {
          if (selecting.current !== drag) return;
          drag.from = Number.isFinite(value) ? value : 0;
          movement.setValue(studyPreview(drag.position, drag.from));
        });
      },
      onPanResponderStart: (_, g) => {
        if (g.numberActiveTouches > 1) {
          blocked = true;
          returnToCentre();
        }
      },
      onPanResponderMove: (e, g) => {
        if (!eligible() || g.numberActiveTouches !== 1) return returnToCentre();
        const {dx, dy} = studyDelta(origin, e.nativeEvent, startX + g.dx, startY + g.dy);
        track(dx, dy);
      },
      onPanResponderRelease: (e, g) => {
        const {dx, dy} = studyDelta(origin, e.nativeEvent, startX + g.dx, startY + g.dy);
        const side = eligible() ? selecting.current.swipe.finish(dx, dy, g.vx) : 0;
        returnToCentre();
        if (side > 0) options.current.onKnow();
        if (side < 0) options.current.onForgot();
      },
      onPanResponderTerminationRequest: () => !selecting.current,
      onPanResponderTerminate: returnToCentre,
      onPanResponderReject: returnToCentre,
    });
  }, [movement]);
  return { movement, onPeekChange, dragging, handlers: responder.panHandlers };
}

function Decision({ movement, reduced, onForgot, onKnow, busy }) {
  const {accent}=useTheme();
  // The same displacement that moves the card lights the three pixels
  // above the corresponding choice. Pulling back erases them in reverse.
  function intent(side){
    if(reduced)return null;
    return <View pointerEvents="none" accessible={false} style={styles.intent}>
      {[0,1,2].map(i=>{
        const ramp=[0,1];
        return <Animated.View key={i} style={{width:i===1?5:3,height:i===1?5:3,backgroundColor:accent,
          opacity:movement.interpolate({inputRange:[.15+.12*i,.37+.13*i].map(x=>x*side).sort((a,b)=>a-b),
            outputRange:side>0?ramp:ramp.reverse(),extrapolate:'clamp'})}}/>;
      })}
    </View>;
  }
  function emphasis(side) {
    // At tanh(.77) the target settles into the raised position, aligned
    // with the detent. Motion reduction keeps just the contrast change.
    const inputRange = [-1, -.64, -.51, 0, .51, .64, 1];
    const curve = values => movement.interpolate({
      inputRange, outputRange: side > 0 ? values : values.reverse(),
    });
    return {
      flex: 1,
      opacity: curve([.45, .49, .72, 1, 1, 1, 1]),
      transform: reduced ? [] : [
        { translateY: curve([.5, .5, 0, 0, -.6, -2.8, -3]) },
        { scale: curve([.965, .975, .99, 1, 1.015, 1.045, 1.05]) },
      ],
    };
  }
  return (
    <View style={styles.actions}>
      <Animated.View style={emphasis(-1)}>
        {intent(-1)}
        <Action title="不认识" icon="questionmark.circle" onPress={onForgot} ownFeedback disabled={busy} primary={false} style={styles.action} />
      </Animated.View>
      <Animated.View style={emphasis(1)}>
        {intent(1)}
        <Action title="认识" icon="checkmark.circle" onPress={onKnow} ownFeedback disabled={busy} primary style={styles.action} />
      </Animated.View>
    </View>
  );
}

function DetailedDecision({onRate,busy,lastGrade}) {
  const labels=['','Again · 不会','Hard · 困难','Good · 会','Easy · 轻松'];
  return <View style={{gap:6}}>{[[1,2],[3,4]].map(row=><View key={row[0]} style={{flexDirection:'row',gap:8}}>
    {row.map(grade=><View key={grade} style={{flex:1}}><Action title={labels[grade]} onPress={()=>onRate(grade)} ownFeedback
      disabled={busy||lastGrade===grade} primary={lastGrade==null?grade===3:lastGrade===grade}/></View>)}
  </View>)}</View>;
}

function Continue({ lastGrade, onContinue, onRate, busy }) {
  const missed = lastGrade === 1;
  const label = missed ? '改为认识' : '改为不认识';
  return (
    <View style={styles.actions}>
      <TextButton
        title={label}
        correction
        accessibilityLabel={missed ? '改为认识' : '改为不认识'}
        disabled={busy}
        onPress={() => onRate(missed ? 3 : 1)}
      />
      <View style={styles.next}>
        <Action title="继续" icon="arrow.right" onPress={onContinue} ownFeedback disabled={busy} primary style={styles.action} />
      </View>
    </View>
  );
}

function DockTransition({ reduced, children }) {
  const {accent,reader}=useTheme();
  reduced=reduced||reader;
  const stage = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) { stage.setValue(1); return; }
    const motion = Animated.timing(stage, {
      toValue: 1, duration: 165, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [stage, reduced]);
  return <Animated.View style={{
    opacity: stage.interpolate({ inputRange: [0, 1], outputRange: [.74, 1] }),
    transform: [{ translateY: stage.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }],
  }}>
    {!reduced&&<Animated.View pointerEvents="none" accessible={false} style={{position:'absolute',top:-4,alignSelf:'center',
      flexDirection:'row',opacity:stage.interpolate({inputRange:[0,.4,1],outputRange:[0,.85,0]})}}>
      {[-1,0,1].map(i=><Animated.View key={i} style={{width:3,height:3,backgroundColor:accent,
        transform:[{translateX:stage.interpolate({inputRange:[0,.4,.41,.78,.79,1],outputRange:[0,0,i*5,i*5,i*10,i*10]})},
          {translateY:stage.interpolate({inputRange:[0,1],outputRange:[0,i===0?-8:-4]})}]}}/>)}
    </Animated.View>}
    {children}</Animated.View>;
}

export function Study({
  state, card, mode, index, total, revealed, lastGrade, exampleIndex = 0, onBack, onUndo,
  canUndo, onFamiliar, onRate, onSpeak, onDetail, onKnow, onForgot, onContinue, busy,
  notebookDeck, addFromExample, onPriority,
}) {
  const { top, bottom, muted, serif, lessMotion: reduced } = useTheme();
  const { height } = useWindowDimensions();
  const title = mode === 'retry' ? '重练错词' : mode === 'review' ? '复习' : mode === 'learn' ? '学新词' : '练习';
  const completed = revealed ? index + 1 : index;
  const teachGesture = state.settings.ratingMode!=='detailed' && height >= 680 && !revealed && !index && !state.events.length;
  const key = card.id + '/' + index + '/' + exampleIndex;
  const previousIndex = useRef(index);
  const direction = Math.sign(index - previousIndex.current);
  useEffect(() => { previousIndex.current = index; }, [index]);
  const { movement, handlers, onPeekChange, dragging } = useStudySwipe({
    key, active: !revealed && !busy && state.settings.ratingMode!=='detailed', reduced, onKnow, onForgot,
  });
  const displacement = movement.interpolate({
    inputRange: [-1, -.64, 0, .64, 1], outputRange: [-24, -19, 0, 19, 24],
  });
  return (
    <View
      style={[styles.page, { paddingTop: Math.max(top, 8), paddingBottom: Math.max(bottom, 18) }]}
      onAccessibilityEscape={onBack}
    >
      <Header {...{ card, index, total, title, completed, revealed, onBack, onUndo, canUndo, onFamiliar, busy, reduced }} />
      <View style={styles.body} {...handlers}>
        <Animated.View style={[styles.fill, !reduced && { transform: [{ translateX: displacement }] }]}>
          <StudyReading
            key={key}
            {...{ state, card, revealed, exampleIndex, onSpeak, onDetail, onPeekChange, notebookDeck, addFromExample, onPriority, busy }}
            reduceMotion={reduced} direction={direction} scrollEnabled={!dragging}
          />
        </Animated.View>
      </View>
      <View style={styles.dock}>
        {teachGesture ? (
          <Text accessibilityLabel="左滑不认识，右滑认识" style={[styles.gestureTip, { color: muted, fontFamily: serif }]}>
            Swipe left if unsure, right if you know it.
          </Text>
        ) : null}
        <DockTransition key={revealed ? 'answer' : 'question'} reduced={reduced}>
          {state.settings.ratingMode==='detailed'
            ? <View style={{gap:6}}><DetailedDecision {...{onRate,busy}} lastGrade={revealed?lastGrade:undefined}/>
              {revealed?<Action title="继续" icon="arrow.right" onPress={onContinue} ownFeedback disabled={busy} primary/>:null}</View>
            : revealed
              ? <Continue {...{ lastGrade, onContinue, onRate, busy }} />
              : <Decision {...{ movement, reduced, onKnow, onForgot, busy }} />}
        </DockTransition>
      </View>
    </View>
  );
}

function cardStatus(card) {
  const kind = status(card);
  if (kind === 'familiar') return '熟词 · 已停止复习';
  if (kind === 'graduated') return '已掌握';
  if (card.priorityAt) return card.schedule?'优先复习':'优先学习';
  if (kind === 'new') return '新词';
  const due = effectiveDue(card.schedule);
  if(due==null)return '复习日期异常 · 待重新安排';
  if (due <= Date.now()) return '待复习';
  const day = new Date(due);
  return '下次复习　' + (day.getMonth() + 1) + ' 月 ' + day.getDate() + ' 日';
}

function confirmChange(card, kind, action, dark) {
  const deleting=kind==='delete';
  Alert.alert(deleting?'删除「'+card.word+'」？':'重新学习「'+card.word+'」？',
    deleting?'这个词和所有学习记录都会被删除。':'这个词的学习记录会被清除，重新作为新词学习。',
    [{text:'取消',style:'cancel'},{text:deleting?'删除':'重置',style:'destructive',onPress:action}],
    {userInterfaceStyle:dark?'dark':'light'});
}

function WordActions({ card, state, onFamiliar, onRegrade, onUndo, onReset, onDelete, busy, onConfirmLayout }) {
  const { ink, muted, body, serif, dark } = useTheme();
  const [confirmation, setConfirmation] = useState(null);
  const latest = getLatest(state, card.id);
  const hasRating = !!latest && !latest.marked;
  const probability=card.schedule?retrievability(state,card):null;
  const remove = confirmation === 'delete';
  const warning = dark ? '#ffd3bc' : '#9d392d';
  function confirm() {
    setConfirmation(null);
    if (remove) onDelete();
    else onReset();
  }
  return (
    <View style={styles.history}>
      <View style={styles.status}>
        <Text style={[styles.stateLabel, { color: ink, fontFamily: body }]}>{cardStatus(card)}{probability!=null?' · 预计记忆率 '+Math.round(probability*100)+'%':''}</Text>
        <TextButton
          title={card.familiar ? '恢复学习' : '标为熟词'}
          accessibilityLabel={card.familiar ? '取消熟词标记，恢复学习' : '标为熟词，停止复习'}
          onPress={onFamiliar}
          disabled={busy}
        />
      </View>
      {!card.familiar && (
        <>
          <Text accessibilityLabel={hasRating ? '上次结果' : '认识这个词吗？'} style={[styles.note, { color: muted, fontFamily: serif }]}>
            {hasRating ? 'Your last answer' : 'Do you know this word?'}
          </Text>
          <GradeChoice selectedGrade={latest?.grade} detailed={state.settings.ratingMode==='detailed'} {...{ hasRating, busy, onRegrade }} />
        </>
      )}
      {Platform.OS==='ios' ? (
        hasRating && !card.familiar ? <View style={styles.links}>
          <TextButton title="撤销上次结果" onPress={onUndo} disabled={busy}/>
        </View> : null
      ) : confirmation ? (
        <View style={styles.confirmation} onLayout={onConfirmLayout}>
          <Text accessibilityRole="alert" style={[styles.message, { fontFamily: body, color: ink }]}>
            {remove
              ? '删除 ' + card.word + ' 和它的全部学习记录？'
              : '清除 ' + card.word + ' 的全部学习记录，重新作为新词学习？'}
          </Text>
          <View style={styles.links}>
            <TextButton title="取消" disabled={busy} onPress={() => setConfirmation(null)} />
            <TextButton title={remove ? '确认删除' : '确认重置'} disabled={busy} color={warning} onPress={confirm} />
          </View>
        </View>
      ) : (
        <View style={styles.links}>
          {hasRating && !card.familiar ? <TextButton title="撤销上次结果" onPress={onUndo} disabled={busy} /> : null}
          {card.schedule ? <TextButton title="重置为新词" disabled={busy} onPress={() => setConfirmation('reset')} /> : null}
          <TextButton title="删除词条" color={warning} disabled={busy} onPress={() => setConfirmation('delete')} />
        </View>
      )}
    </View>
  );
}

export function WordDetail({
  state, card, onSpeak, onDetail, onFamiliar, onUndo, onRegrade, onReset, onEdit,
  onDelete, busy, onClose, protectedWord, nested=false, notebookDeck, addFromExample, onPriority, onAtlas, onExercise,
}) {
  const { body, ink, muted, bottom, lessMotion, dark } = useTheme();
  const reading = useRef(null);
  const panel = React.useContext(CardReading);
  const [frozen,setFrozen] = useState(false);
  const reader = useMemo(()=>detailScroll(reading,setFrozen),[]);
  const key = card.id || card.word;
  return (
    <View style={[styles.page, { paddingTop: 12 }]} onAccessibilityEscape={onClose}>
      {Platform.OS==='ios'?<DetailHeader {...{card,nested,onClose,onEdit,busy}}
        onReset={()=>confirmChange(card,'reset',onReset,dark)}
        onDelete={onDelete?()=>confirmChange(card,'delete',onDelete,dark):undefined}/>:<View style={styles.detailHeader}>
        <IconButton name="chevron.left" size={19} color={ink} label="返回" onPress={onClose} />
        <Text numberOfLines={1} style={[styles.deck, { color: muted, fontFamily: body }]}>{card.deck}</Text>
        {onEdit ? <TextButton title={card.id ? '编辑' : '加入词库'} disabled={busy} onPress={onEdit} /> : null}
      </View>}
      <StudyReading
        key={key}
        detail
        revealed
        reduceMotion
        scrollRef={reading}
        scrollEnabled={!frozen}
        panel={panel}
        detailReader={panel ? reader : undefined}
        inset={Math.max(10, bottom)}
        {...{ card, state, onSpeak, onDetail, protectedWord, notebookDeck, addFromExample, onPriority, busy, onAtlas, onExercise }}
      >
        {card.id && onFamiliar ? (
          <WordActions
            {...{ card, state, onFamiliar, onRegrade, onUndo, onReset, onDelete, busy }}
            onConfirmLayout={() => reading.current?.scrollToEnd({ animated: !lessMotion })}
          />
        ) : null}
      </StudyReading>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { flex: 1, ...Platform.select({ web: { touchAction: 'pan-y' } }) },
  page: { flex: 1, width: '100%', maxWidth: 730, alignSelf: 'center' },
  dock: { paddingHorizontal: 24, paddingVertical: 8 },
  gestureTip: { fontSize: 15, lineHeight: 21, textAlign: 'center', marginBottom: 10 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  action: { minHeight: 57 },
  intent: { position:'absolute',top:-9,alignSelf:'center',flexDirection:'row',gap:3,alignItems:'center' },
  next: { flex: 1.45 },
  detailHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingLeft: 10, paddingRight: 24, gap: 8 },
  deck: { flex: 1, fontSize: 14, lineHeight: 23 },
  history: { marginTop: 20 },
  status: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 9 },
  stateLabel: { fontSize: 16, fontWeight: '500', lineHeight: 24 },
  note: { fontSize: 16, lineHeight: 22, marginTop: 14, marginBottom: 9 },
  links: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', columnGap: 14, marginTop: 4 },
  confirmation: { marginTop: 19 },
  message: { fontSize: 16, lineHeight: 24 },
});
