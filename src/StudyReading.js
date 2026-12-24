import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Animated, Easing, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View,
  useWindowDimensions,
} from 'react-native';
import { Fade, fittedHeading, Glyph, pressedText, Raised, useTheme } from './ui';
import { feedback } from './feedback';
import { readingExamples, studyExamples, isTarget, concealedMatch, lookup, partsOfSpeech } from './dictionary';
import { exampleEntry, existingWord, isNotebookWord, normalize } from './exampleWords';
import { ReferenceNotes, Usage } from './ReferenceNotes';
import { guideExamples } from './readingGuide';
import { phrasesFor, phraseForLabel } from './phraseGuide';
import { cardPhonetic } from './ipa';
import { commonMeaning } from './meaningGuide';
import { mask } from './practiceDesk';
import { PriorityAction } from './PriorityAction';
import { rememberLookup } from './searchHistory';
import { primeVoice, stopVoice } from './pronunciation';

const wordPattern = /([a-zÀ-ÖØ-öø-ÿĀ-ž]+(?:['’‐‑-][a-zÀ-ÖØ-öø-ÿĀ-ž]+)*)/gi;
const licenseLinks = {
  'CC BY 2.0 FR': 'https://creativecommons.org/licenses/by/2.0/fr/',
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
};
const ease = Easing.bezier(.22, .68, .23, 1);

// Measure the answer once, outside the flow. On insertion, offset the
// existing example by exactly that distance and settle it on the UI thread.
// Both the English text and its controls stay in place on the first frame.
function Reveal({ content, children }) {
  const [height, setHeight] = useState(0);
  const stage = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!height) return;
    const motion = Animated.timing(stage, {
      toValue: 1, duration: Math.min(265, 201 + .35 * height),
      easing: ease, useNativeDriver: Platform.OS !== 'web',
    });
    motion.start();
    return () => motion.stop();
  }, [stage, height]);
  return (
    <View>
      <Animated.View
        pointerEvents="none"
        style={[!height && styles.measuring, {
          opacity: stage.interpolate({ inputRange: [0, .55, .94, 1], outputRange: [0, 0, 1, 1] }),
        }]}
        onLayout={height ? undefined : e => setHeight(Math.max(1, e.nativeEvent.layout.height))}
      >{content}</Animated.View>
      <Animated.View style={{ transform: [{
        translateY: stage.interpolate({ inputRange: [0, 1], outputRange: [-height, 0] }),
      }] }}>{children}</Animated.View>
    </View>
  );
}

function Insert({ content, children, animate }) {
  if (!animate || !content) return <>{content}{children}</>;
  return <Reveal content={content}>{children}</Reveal>;
}

function SourceLink({ url, children }) {
  const { accent } = useTheme();
  if (!url) return <Text>{children}</Text>;
  return (
    <Text
      accessibilityRole="link"
      style={{ color: accent }}
      onPress={() => Linking.openURL(url).catch(() => Alert.alert('无法打开来源链接', url))}
    >
      {children}
    </Text>
  );
}

function Source({ source }) {
  if (typeof source === 'string') return <Text>{source}</Text>;
  if (source.kind === 'text') return <Text>{source.label}</Text>;
  if (source.kind === 'tatoeba') {
    return (
      <Text>
        Tatoeba
        {['en', 'zh'].map(lang => {
          const id = source[lang + 'Id'];
          if (!Number.isSafeInteger(id) || id < 1) return null;
          const license = source[lang + 'License'];
          return (
            <Text key={lang}>
              {' · '}
              <SourceLink url={'https://tatoeba.org/en/sentences/show/' + id}>
                {lang === 'en' ? '英文' : '译文'} {source[lang + 'Author'] || '#' + id}
              </SourceLink>
              {license ? <SourceLink url={licenseLinks[license]}>{' ' + license}</SourceLink> : null}
            </Text>
          );
        })}
      </Text>
    );
  }
  const license = source.license;
  if (source.kind === 'wiktionary' && source.language === 'zh' && source.title) {
    return (
      <Text>
        <SourceLink url={'https://zh.wiktionary.org/wiki/' + encodeURIComponent(source.title)}>
          中文维基词典贡献者 · {source.title}
        </SourceLink>
        {license ? <SourceLink url={licenseLinks[license]}>{' · ' + license}</SourceLink> : null}
      </Text>
    );
  }
  if (source.kind === 'flores') {
    const validUrl = /^https:\/\/en\.(wikinews|wikibooks|wikivoyage)\.org\/wiki\/[^\s]+$/.test(source.url);
    return (
      <Text>
        <SourceLink url="https://github.com/facebookresearch/flores/tree/main/flores200">
          FLORES-200 · NLLB Team（2022）
        </SourceLink>
        {source.split && source.line ? source.split + ' #' + source.line : null}
        {validUrl ? <SourceLink url={source.url}> · 维基原文</SourceLink> : null}
        {license ? <SourceLink url={licenseLinks[license]}>{' · ' + license}</SourceLink> : null}
      </Text>
    );
  }
  return null;
}

function Attribution({ rows, onMore = undefined }) {
  const { body, muted, accent, lessMotion } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const turn = useRef(new Animated.Value(0)).current;
  function toggle() {
    if (!expanded) feedback('select');
    setExpanded(!expanded);
    Animated.timing(turn, {
      toValue: expanded ? 0 : 1, duration: lessMotion ? 0 : 160,
      easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    }).start();
  }
  const credited=rows.some(row=>row.source);
  if (!credited && !onMore) return null;
  return (
    <View style={styles.attribution}>
      <View style={styles.references}>
      {onMore ? <Pressable onPress={onMore} style={({pressed})=>[styles.more,pressed&&pressedText]} accessibilityRole="button">
        <Text style={[styles.caption, { color: accent, fontFamily: body }]}>完整词条</Text>
        <Glyph name="chevron.right" size={12} color={accent} />
      </Pressable> : null}
      {credited ? <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={({ pressed }) => [styles.disclosure, pressed && pressedText]}
        onPress={toggle}
      >
        <Text style={[styles.caption, { fontFamily: body, color: muted }]}>例句出处</Text>
        <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <Glyph name="chevron.down" size={11} color={muted} />
        </Animated.View>
      </Pressable>:null}
      </View>
      {expanded ? <Animated.View style={{ opacity: turn }}>{rows.map(({ source }, index) => source ? (
        <Text key={index} style={[styles.source, { color: muted, fontFamily: body }]}>
          {rows.length > 1 ? '例句 ' + (index + 1) + '　' : null}
          <Source source={source} />
          {source.zhSimplified ? ' · 繁体转简体' : null}
          {source.enEdited || source.zhEdited ? ' · 已编辑' : null}
        </Text>
      ) : null)}</Animated.View> : null}
    </View>
  );
}

function emphasize(text, focus, color, pixel) {
  const at = focus ? text.indexOf(focus) : -1;
  if (at < 0) return text;
  return <>{text.slice(0, at)}<Text style={{ color, fontWeight: pixel ? '400' : '700' }}>{focus}</Text>{text.slice(at + focus.length)}</>;
}

function spokenMeaning(text, focus) {
  return focus ? text.replace(focus, '常用义，' + focus) : text;
}

export function Definition({ card, compact, detail }) {
  const { ink, muted, accent, body, serif, pixel } = useTheme();
  const { fontScale } = useWindowDimensions();
  // Only the card determines this answer. A new example, review or retry
  // must not change its content, emphasis or order.
  const { meaning, focus, hint } = useMemo(() => commonMeaning(card), [card]);
  const lines = meaning.replace(/([。；])(?=(?:adj|adv|n|v)\.\s+)/g, '$1\n').split(/\r?\n/);
  const senses = lines.map(line => line.match(/^(adj|adv|n|v|vt|vi|prep|conj|pron|det|num|aux|art)\.\s*(.+)$/));
  const dense = compact || detail;
  const textStyle = [styles.definition, dense && styles.definitionCompact, { fontFamily: body, color: ink }];
  // Only align complete dictionary entries. Free-form notes, phrases and
  // accessibility-size text keep their original wrapping and line breaks.
  const primary = focus ? senses.findIndex(row => row?.[2].includes(focus)) : -1;
  const align = fontScale <= 1.25 && senses.every(Boolean) && (!focus || primary >= 0);
  const column = align ? Math.ceil((Math.max(...senses.map(row => row[1].length)) * 8.5 + 7) * fontScale) : 0;
  return (
    <View style={{ paddingTop: dense ? 7 : 12, gap: 4 }}>
      {align ? senses.map(([, part, gloss], index) => (
        <View key={index} accessible accessibilityLabel={index === primary ? spokenMeaning(lines[index], focus) : lines[index]} style={styles.sense}>
          <Text style={[styles.pos, { minWidth: column, fontFamily: serif, color: muted }]}>{part}.</Text>
          <Text style={[textStyle, { flex: 1 }]}>{index === primary ? emphasize(gloss, focus, accent, pixel) : gloss}</Text>
        </View>
      )) : <Text accessibilityLabel={spokenMeaning(meaning, focus)} style={textStyle}>{emphasize(meaning, focus, accent, pixel)}</Text>}
      {!!hint && <Text style={[styles.meaningHint, { fontFamily: body, color: muted }]}>{hint}</Text>}
    </View>
  );
}

function Sentence({ text, headword, concealed, onWord, compact, lookedUp = null }) {
  const { ink, accent, serif } = useTheme();
  let cursor = 0;
  return (
    <Text accessibilityLanguage="en-US" style={[styles.sentence, compact && styles.sentenceCompact, { fontFamily: serif, color: ink }]}>
      {text.split(wordPattern).map((token, index, parts) => {
        const offset = cursor;
        cursor += token.length;
        if (index % 2 === 0) return token;
        // In a browser a tappable word is an atomic inline element. Bind
        // trailing punctuation to it without changing the lookup token.
        const suffix=Platform.OS==='web'?parts[index+1]?.match(/^[.,;:!?]+/)?.[0]:'';
        if (suffix) {
          parts[index+1]=parts[index+1].slice(suffix.length);
          cursor+=suffix.length;
        }
        const target = isTarget(token, headword, text, offset);
        const locked = concealedMatch(token, concealed, text, offset);
        return (
          <Text
            key={index}
            style={[target && { color: accent, fontWeight: '600' }, offset === lookedUp && styles.lookedUp,
              offset === lookedUp && { textDecorationColor: accent }]}
            suppressHighlighting={!!locked}
            accessibilityRole={locked ? undefined : 'button'}
            onPress={locked ? undefined : event => onWord(token, event.nativeEvent, offset)}
          >
            {token}{suffix}
          </Text>
        );
      })}
    </Text>
  );
}

function WordPeek({ result, cards, onDetail, onDismiss, addFromExample, notebookDeck, busy, onPriority }) {
  const { ink, muted, accent, latin, body, pixel, lessMotion } = useTheme();
  const { fontScale } = useWindowDimensions();
  const entrance=useRef(new Animated.Value(lessMotion?1:0)).current;
  useEffect(()=>{
    if(lessMotion){entrance.setValue(1);return;}
    const animation=Animated.timing(entrance,{toValue:1,duration:210,easing:ease,useNativeDriver:Platform.OS!=='web'});
    animation.start();
    return ()=>animation.stop();
  },[entrance,lessMotion]);
  const [height, setHeight] = useState(156);
  const { x, y, bounds, item, token, message, row, offset } = result;
  const [saving,setSaving]=useState(false);
  const [added,setAdded]=useState(false);
  const [failed,setFailed]=useState(false);
  const lock=useRef(false);
  const entry=useMemo(()=>exampleEntry(item,token,row),[item,token,row]);
  const existing=useMemo(()=>existingWord(cards,entry.word,token,notebookDeck),[cards,entry,token,notebookDeck]);
  const saved=!!existing||added;
  const status=added?'已加入单词本':existing&&isNotebookWord(existing)?'已在单词本':existing?'词库已有':
    saving?'正在加入…':failed?'重试加入':entry.meaning?'加入单词本':'补充释义并加入';
  const subtitle=normalize(entry.word)!==normalize(token)
    ? <>原形 <Text style={{fontFamily:latin}}>{entry.word}</Text></>
    : existing?.deck||notebookDeck;
  const disabled=!!busy||saved||saving;
  async function save(meaning) {
    if (disabled||lock.current||!meaning?.trim()) return;
    lock.current=true;
    setSaving(true);
    setFailed(false);
    try {
      const success=await addFromExample({...entry,meaning:meaning.trim()},token,offset);
      setAdded(success);
      setFailed(!success);
    } finally {
      setSaving(false);
      lock.current=false;
    }
  }
  function add() {
    if (entry.meaning) return save(entry.meaning);
    if (Platform.OS==='web') return save(globalThis.prompt('为 '+token+' 填写释义'));
    Alert.prompt(token,'离线词典没有释义，填写后将连同例句加入单词本。',[
      {text:'取消',style:'cancel'},{text:'加入',onPress:save},
    ],'plain-text');
  }
  // Wider than the text below it on both sides, so that no line looks out from
  // behind the card. Its own text continues the column of the page.
  const width = Math.min(440, bounds.width - 16);
  const left = Math.max(8, Math.min(x - width / 2, bounds.width - width - 8));
  const above = y > height + 28;
  const top = above ? y - height - 20 : Math.max(4, Math.min(y + 22, bounds.height - height - 4));
  const selected = existing || item;
  const { meaning, focus } = selected ? commonMeaning(selected) : { meaning: message, focus: '' };
  const pos = selected && partsOfSpeech({ ...selected, meaning });
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={onDismiss}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="收起查词" onPress={onDismiss} />
      <Animated.View style={{position:'absolute',left,top,width,opacity:entrance,
        transformOrigin:[x-left,above?'100%':0,0],transform:[{scale:entrance.interpolate({inputRange:[0,1],outputRange:[.94,1]})}]}}
        onLayout={e=>setHeight(e.nativeEvent.layout.height)}>
        <Raised style={styles.peek}>
          <View style={styles.peekTop}>
            <Text numberOfLines={1} style={[styles.peekWord, { fontFamily: latin, color: ink }]}>{item?.word || token}</Text>
            {pos ? <Text numberOfLines={1} style={[styles.peekPos, { color: muted, fontFamily: body }]}>{pos}</Text> : null}
            {item || existing ? (
              <Pressable accessibilityRole="button" accessibilityLabel={'查看 ' + (existing||item).word + ' 的完整词条'}
                disabled={busy||saving} onPress={() => {rememberLookup(existing||item);onDetail(existing||item);}}
                style={({pressed})=>[styles.peekJump,pressed&&pressedText]}>
                <Glyph name="arrow.up.right" size={18} color={accent} />
              </Pressable>
            ) : null}
          </View>
          <ScrollView style={{maxHeight:Math.max(24,Math.min(bounds.height-112, 92*fontScale))}} bounces={false}>
            <Text accessibilityLabel={spokenMeaning(meaning, focus)}
              style={[styles.peekGloss, { color: ink, fontFamily: body }]}>{emphasize(meaning, focus, accent, pixel)}</Text>
          </ScrollView>
          <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
          <Pressable accessibilityRole={saved?'text':'button'} accessibilityLabel={status}
            accessibilityHint={saved?existing?.deck:'保存到'+notebookDeck+'，后续学新词时优先安排'}
            accessibilityState={{disabled,busy:saving}} accessibilityLiveRegion="polite"
            disabled={disabled} onPress={add} style={({pressed})=>[styles.peekAdd,{flex:1},pressed&&pressedText]}>
            <Glyph name={saved?'checkmark':'plus'} size={17} color={saved?muted:accent}/>
            <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}
              style={[styles.caption,{fontFamily:body,color:saved?muted:accent,fontWeight:pixel?'400':'600'}]}>{status}</Text>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.25}
              style={[styles.peekDeck,{fontFamily:body,color:muted}]}>{subtitle}</Text>
          </Pressable>
          <PriorityAction card={existing} onPriority={onPriority} busy={busy||saving}/>
          </View>
        </Raised>
      </Animated.View>
    </View>
  );
}

// The icon responds to the thumb, not a timer claiming audio is playing.
// Speech may be offline, unavailable or interrupted by another tap.
function VoicePixels({color,pressure}){
  // Fixed cells and a single native value keep the meter attached to the
  // finger. The outer cells rise while the middle ones contract on press.
  return <View pointerEvents="none" accessible={false} style={styles.wave}>
    {[1,3,5,3,1].map((count,i)=><Animated.View key={i} style={{gap:1,
      transform:[{scaleY:pressure.interpolate({inputRange:[0,1],outputRange:[1,[2.2,.78,.46,1.2,2.4][i]]})}]}}>
      {Array.from({length:count},(_,n)=><View key={n} style={{height:3,width:3,backgroundColor:color}}/>)}
    </Animated.View>)}
  </View>;
}
function Listen({ label, onPress, pronunciation = null, sentence = false, iconOnly = false }) {
  const { accent, muted, body, lessMotion } = useTheme();
  const pressure = useRef(new Animated.Value(0)).current;
  useEffect(() => () => pressure.stopAnimation(), [pressure]);
  function press(down) {
    if (lessMotion) return;
    const config = { toValue: down ? 1 : 0, useNativeDriver: Platform.OS !== 'web' };
    if (down) Animated.timing(pressure, { ...config, duration: 78, easing: Easing.out(Easing.quad) }).start();
    else Animated.spring(pressure, { ...config, mass: .5, stiffness: 455, damping: 21 }).start();
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      accessibilityHint="轻点正常朗读，长按慢速朗读"
      onPress={() => { feedback('listen'); onPress(); }}
      onLongPress={() => { feedback('listen'); onPress({rate:.76}); }}
      delayLongPress={350}
      style={({ pressed }) => [sentence ? styles.sentenceAudio : styles.pronunciation, iconOnly && styles.listenOnly,
        pressed && pressedText]}
    >
      {pronunciation ? <Text style={[styles.phonetic, { color: muted }]}>{pronunciation}</Text> : null}
      <Animated.View style={!lessMotion && { transform: [{
        scale: pressure.interpolate({ inputRange: [0, 1], outputRange: [1, .8] }),
      }] }}>
        {sentence?<VoicePixels color={accent} pressure={pressure}/>:<Glyph name="speaker.wave.2.fill" size={20} color={accent}/>}
      </Animated.View>
      {sentence && !iconOnly ? <Text style={[styles.caption, { color: accent, fontFamily: body }]}>听例句</Text> : null}
    </Pressable>
  );
}

function ExampleSwitch({ active, total, onPress }) {
  const { mono, accent, muted, subtle, lessMotion } = useTheme();
  const position = useRef(new Animated.Value(active)).current;
  useEffect(() => {
    if (lessMotion) { position.setValue(active); return; }
    const slide = Animated.spring(position, {
      toValue: active, stiffness: 465, damping: 29, mass: .65,
      overshootClamping: true, useNativeDriver: Platform.OS !== 'web',
    });
    slide.start();
    return () => slide.stop();
  }, [active, lessMotion, position]);
  return (
    <Pressable
      accessibilityLabel={'换一句，当前第 ' + (active + 1) + ' 句，共 ' + total + ' 句'}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.switchExample, pressed && pressedText]}
    >
      <Text style={[styles.counter, { color: muted, fontFamily: mono }]}>
        <Text style={{ color: accent, fontWeight: '600' }}>{active + 1}</Text> / {total}
      </Text>
      {total <= 6 ? (
        <View style={styles.pages} accessible={false}>
          {Array.from({ length: total }, (_, i) =>
            <View key={i} style={[styles.dot, { backgroundColor: subtle }]}/>)}
          <Animated.View style={[styles.marker, { transform:[{ translateX: Animated.multiply(position,10) }] }]}>
            <View style={{backgroundColor:accent,width:4,height:8}}/>
            <View style={{position:'absolute',backgroundColor:accent,width:8,height:4}}/>
          </Animated.View>
        </View>
      ) : <Glyph name="arrow.triangle.2.circlepath" size={16} color={muted} />}
    </Pressable>
  );
}

function Headword({ card, onSpeak, detail, compact, onPriority, busy, recalling, onRecall }) {
  const { ink, latin, accent, dark, body, scene, festival, wallpaper } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const motif = scene?.id || festival?.id || wallpaper;
  const Etching = motif ? require('./ReadingEtching').ReadingEtching : null;
  const stack = onRecall && (width - 48) / fontScale < 200;
  const toggle = recalling ? '恢复释义' : '遮义自测';
  const ipa=cardPhonetic(card);
  const pronunciation=ipa&&(ipa.startsWith('/')||ipa.startsWith('[')?ipa:'/'+ipa+'/');
  const fullPhrase = card.word.length > 19;
  const normal = Math.min(compact ? 46 : detail ? 54 : 71, width * (detail ? .136 : .16));
  // The web preview ignores adjustsFontSizeToFit. Leave long entries free
  // to wrap there, and size the heading for narrow phones and mono fonts.
  const available=Math.min(730,width)-48;
  // Georgia's semibold capitals and arches are wider than the generic RN
  // text estimate. Reserve space on web, where adjustsFontSizeToFit is ignored.
  const headingWidth=Platform.OS==='web'&&/georgia/i.test(latin)?available*.92:available;
  const size = fullPhrase ? 36 : fittedHeading(card.word,headingWidth,normal,latin);
  return (
    <View>
      {Etching && <Etching {...{motif, dark, accent}} small={detail || compact} />}
      <Text
        accessibilityRole="header"
        accessibilityLanguage="en-US"
        adjustsFontSizeToFit={!fullPhrase}
        minimumFontScale={.44}
        numberOfLines={fullPhrase || Platform.OS === 'web' ? undefined : 1}
        style={{ fontFamily: latin, fontSize: size, fontWeight:'600', letterSpacing: -size * .024, color: ink }}
      >
        {card.word}
      </Text>
      <View style={stack ? {alignItems:'flex-start'} : styles.headActions}>
        <View style={{flexShrink:1,maxWidth:'100%'}}>
          <Listen label={'朗读 ' + card.word + (ipa ? ' ' + ipa : '')}
            pronunciation={pronunciation} onPress={options => onSpeak(card.word,options)}/>
        </View>
        {onRecall && <Pressable accessibilityRole="button" accessibilityLabel={toggle}
          accessibilityHint={recalling ? '重新显示原来的词义、例句翻译和搭配' : '只保留英文和发音，随时可以恢复，不改变本次选择'}
          disabled={busy} onPress={onRecall}
          style={({pressed})=>[styles.recall,pressed&&pressedText]}>
          <Text style={[styles.caption,{color:accent,fontFamily:body,fontWeight:recalling?'600':'500'}]}>{toggle}</Text>
        </Pressable>}
        {detail&&<PriorityAction {...{card,onPriority,busy}}/>}
      </View>
    </View>
  );
}

export function StudyReading({
  card, state, revealed, detail = false, protectedWord, onSpeak, onDetail,
  notebookDeck, addFromExample, busy, onPriority, onAtlas, onExercise,
  onPeekChange, exampleIndex = 0, reduceMotion, scrollRef, scrollEnabled = true, children, direction = 0, inset = 0,
  panel, detailReader,
}) {
  const { body, latin, mono, muted, accent, paper, voice } = useTheme();
  const { height, width, fontScale } = useWindowDimensions();
  const box = useRef(null);
  const ownScroll = useRef(null);
  const scroll = scrollRef || ownScroll;
  const request = useRef(0);
  const [peek, setPeek] = useState(null);
  const [exampleStep, setExampleStep] = useState(0);
  // Scoped to the mounted study item. Its recorded choice and the outside
  // navigation/grade controls stay in their post-answer state throughout.
  const [masked, setMasked] = useState(false);
  const canRecall = revealed && !detail && !protectedWord;
  const recalling = canRecall && masked;
  useEffect(() => { if (!canRecall) setMasked(false); }, [canRecall]);
  const rows = useMemo(() => {
    const base=detail ? readingExamples(card) : studyExamples(card);
    return protectedWord ? base : guideExamples(card,base,detail);
  },[card,detail,protectedWord]);
  const active = rows.length ? (exampleIndex + exampleStep) % rows.length : 0;
  const displayed = detail ? rows : rows.slice(active, active + 1);
  const line=displayed[0]?.en;
  useEffect(()=>{
    const timer=setTimeout(()=>{void primeVoice([card.word,line].filter(Boolean),voice).catch(()=>{});},240);
    return ()=>clearTimeout(timer);
  },[card.word,line,voice]);
  const concealed = protectedWord || (!revealed || recalling ? card.word : '');
  const showAnswer = revealed && !recalling && (!protectedWord || (detail && !concealedMatch(card.word, protectedWord)
    && !concealedMatch(card.lemma, protectedWord)));
  const showPhrases = showAnswer && !protectedWord;
  const patterns = useMemo(() => {
    if (!showPhrases) return [];
    const all = phrasesFor(card.word, card.lemma);
    return detail ? all : all.slice(0, 2);
  }, [showPhrases, card.word, card.lemma, detail]);
  const animate = !reduceMotion && !detail;
  const atStart = useRef(revealed);
  const resumed = useRef(revealed);
  const entry = useRef(direction).current;
  const revealMotion = animate && !resumed.current;
  const exampleMotion = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!animate) exampleMotion.setValue(1);
    return () => exampleMotion.stopAnimation();
  }, [animate, exampleMotion]);
  const opacity = useRef(new Animated.Value(animate ? 0 : 1)).current;

  useEffect(() => {
    if (!animate) {
      opacity.setValue(1);
      return;
    }
    const animation = Animated.timing(opacity, { toValue: 1, duration: 208, easing: ease, useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [animate, opacity]);

  function dismissPeek() {
    request.current++;
    setPeek(null);
  }

  function toggleRecall() {
    if (!canRecall || busy) return;
    dismissPeek();
    feedback('select');
    setMasked(value => !value);
  }

  useEffect(() => {
    onPeekChange?.(!!peek);
    return () => onPeekChange?.(false);
  }, [peek, onPeekChange]);

  useEffect(() => {
    dismissPeek();
    if (revealed && !atStart.current) scroll.current?.scrollTo({ y: 0, animated: !reduceMotion });
    if (!revealed) resumed.current = false;
    atStart.current = revealed;
    return () => { request.current++; };
  }, [revealed, concealed, reduceMotion, scroll]);

  async function inspect(token, event, row, offset) {
    const sentence=row.en;
    if (concealedMatch(token, concealed, sentence, offset)) return;
    const { pageX, pageY } = event;
    const serial = ++request.current;
    let item;
    let message = '离线词典未收录这个词';
    try { item = await lookup(token, state.cards); }
    catch { message = '暂时无法读取离线词典'; }
    if (request.current !== serial) return;
    if (concealed && item && (concealedMatch(item.word, concealed, sentence, offset) ||
      (item.lemma && concealedMatch(item.lemma, concealed, sentence, offset)))) return;
    box.current?.measureInWindow((left, top, width, visibleHeight) => {
      if (request.current !== serial || width < 40 || visibleHeight < 40) return;
      feedback('select');
      setPeek({
        token, item, message, row, offset,
        x: Number.isFinite(pageX) ? pageX - left : width / 2,
        y: Number.isFinite(pageY) ? pageY - top : visibleHeight / 2,
        bounds: { width, height: visibleHeight - inset },
      });
    });
  }

  function showDetail(item) {
    dismissPeek();
    onDetail(item);
  }

  async function inspectRelative({word,part,meaning}) {
    if (!detail || !showPhrases || !onDetail || busy) return;
    const serial = ++request.current;
    feedback('select');
    const item = await lookup(word, state.cards).catch(() => null);
    // Ignore a slow lookup if a different word was tapped or the sheet closed.
    if (request.current !== serial) return;
    showDetail(item || {word, meaning:part+' '+meaning, dictionary:true, deck:'离线英汉词典'});
  }

  function changeExample() {
    stopVoice();
    dismissPeek();
    feedback('select');
    if (animate) {
      exampleMotion.setValue(0);
      Animated.timing(exampleMotion, {
        toValue: 1, duration: 185, easing: ease, useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
    setExampleStep(step => step + 1);
  }

  const compact = height < 660 || fontScale>1.25;
  // The detail fade stays fixed over the scroll viewport. Keep the entire
  // ornament clear of it at rest, including on compact accessibility layouts.
  const fadeHeight = 20;
  const paddingTop = detail ? fadeHeight + 2 : compact ? 4 : Math.min(82, (height - 390) * .135) - 30;
  const canExpand=!detail&&showAnswer&&!!onDetail;
  const practice=detail&&revealed&&!protectedWord&&typeof onExercise==='function'
    ? (mode,row)=>{
      if (busy) return;
      dismissPeek();
      onExercise(mode,card,row);
    }:undefined;
  const stackTools=(Math.min(width,730)-48)/fontScale<245;
  return (
    <View ref={box} style={styles.reading} collapsable={false} onLayout={dismissPeek}
      onTouchStart={detailReader ? ()=>{panel.current=peek ? true : detailReader.start();} : undefined}>
      <ScrollView
        ref={scroll}
        {...(detailReader ? {bounces:false,scrollEventThrottle:16,onScroll:detailReader.onScroll} : {})}
        contentContainerStyle={[styles.paper, { paddingTop, paddingBottom: 28 + inset }]}
        showsVerticalScrollIndicator={false}
        directionalLockEnabled
        alwaysBounceVertical={false}
        scrollEnabled={scrollEnabled}
        disableScrollViewPanResponder={!!detailReader||!scrollEnabled}
        contentInsetAdjustmentBehavior="never"
        onScrollBeginDrag={dismissPeek}
      >
        <Animated.View style={{
          opacity: opacity.interpolate({ inputRange: [0, 1], outputRange: [.42, 1] }),
          transform: [
            { translateX: opacity.interpolate({ inputRange: [0, 1], outputRange: [entry * 16, 0] }) },
            { translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [entry ? 0 : 8, 0] }) },
          ],
        }}>
          <Headword {...{card,onSpeak,detail,compact,onPriority,busy,recalling}} onRecall={canRecall ? toggleRecall : undefined} />
          <Insert animate={revealMotion} content={showAnswer ? <Definition {...{card,compact,detail}} /> : null}>
            {detail&&revealed&&!protectedWord&&<View style={{flexDirection:'row',flexWrap:'wrap',columnGap:23,alignItems:'center'}}>
              {onAtlas&&<Pressable accessibilityRole="button" accessibilityLabel="词汇星图" style={({pressed})=>[styles.more,pressed&&pressedText]} onPress={onAtlas}>
                <Glyph name="point.3.connected.trianglepath.dotted" color={accent} size={17}/>
                <Text style={[styles.caption,{fontFamily:body,color:accent}]}>词汇星图</Text>
              </Pressable>}
              {!!line&&<ReadingLoop {...{card,rows,onSpeak}}/>}
            </View>}
            {detail && showAnswer && card.lemma && card.lemma !== card.word ? (
              <View style={styles.root}>
                <Text style={[styles.caption, { fontFamily: body, color: muted }]}>原形　<Text style={{fontFamily:latin}}>{card.lemma}</Text></Text>
                {card.rootMeaning && card.rootMeaning !== card.meaning ? (
                  <Text style={[styles.translation, { fontFamily: body, color: muted }]}>{card.rootMeaning}</Text>
                ) : null}
              </View>
            ) : null}
            {detail && showPhrases && <Usage word={card.word} lemma={card.lemma} patterns={patterns} onPractice={practice} busy={busy}/>}
            <Animated.View style={{
              opacity: exampleMotion.interpolate({ inputRange: [0, 1], outputRange: [.55, 1] }),
              transform: [{ translateX: exampleMotion.interpolate({ inputRange: [0, 1], outputRange: [9, 0] }) }],
            }}>
              {displayed.map((row, index) => {
                const label = showPhrases && row.usage !== row.sense ? row.usage : '';
                const pair = label && phraseForLabel(label);
                // Keep the study list stable when changing examples. Avoid printing the
                // very same bilingual pair again immediately above those two rows.
                const repeated = !detail && pair && patterns.some(([en,zh]) => en === pair[0] && zh === pair[1]);
                const usage = repeated ? null : pair ? <>
                  <Text style={{fontFamily:latin,color:accent,fontWeight:'600'}}>{pair[0]}</Text>
                  {'　'}<Text style={{color:muted,fontWeight:'400'}}>{pair[1]}</Text>
                </> : label && /[a-z]/i.test(label) && !/[\u3400-\u9fff]/.test(label)
                  ? <Text style={{fontFamily:latin}}>{label}</Text> : label;
                return (
                <View key={detail ? index : 'study'} style={detail ? styles.detailExample : compact ? styles.exampleCompact : styles.example}>
                  {detail && showAnswer ? (
                    <View style={[styles.usageLine,stackTools&&styles.usageStack]}>
                      <Text style={[styles.usage, stackTools&&styles.stackedUsage, { fontFamily: body, color: accent }]}>
                        {rows.length > 1 ? <Text style={[styles.ordinal, { color: muted, fontFamily: mono }]}>{String(index + 1).padStart(2, '0')}　</Text> : null}
                        {row.sense || usage || '例句'}
                      </Text>
                      <View style={styles.sentenceTools}>
                        {practice&&row.zh?.trim()&&!!mask(row.en,card.word)?
                          <Pressable accessibilityRole="button" accessibilityLabel={'跟读第 '+(index+1)+' 句'}
                            accessibilityHint="练习当前单词和这条例句" disabled={busy}
                            onPress={()=>practice('repeat',row)}
                            style={({pressed})=>[styles.repeat,pressed&&pressedText]}>
                            <Text style={[styles.caption,{fontFamily:body,color:accent}]}>跟读</Text>
                          </Pressable>:null}
                        <Listen sentence iconOnly label="朗读例句" onPress={options => onSpeak(row.en,options)}/>
                      </View>
                    </View>
                  ) : null}
                  {detail&&row.sense&&usage?<Text style={[styles.context,{fontFamily:body,color:muted}]}>{usage}</Text>:null}
                  <Sentence text={row.en} headword={card.word} concealed={concealed}
                    onWord={(token,event,offset)=>inspect(token,event,row,offset)} compact={compact}
                    lookedUp={peek?.row === row ? peek.offset : null} />
                  <Insert animate={revealMotion} content={showAnswer && !(protectedWord && card.fromExample) && (row.zh || (!detail && (row.sense || usage))) ? (
                    <Text style={[styles.translation, compact && styles.translationCompact, { fontFamily: body, color: muted }]}>
                      {!detail && pair && usage ? <>{usage}{row.sense || row.zh ? '\n' : ''}</> : null}
                      {!detail && row.sense ? <>
                        <Text style={{ color: accent, fontWeight: '600' }}>{!pair && usage ? usage : '本句'}</Text>
                        {'　'}{row.sense}{row.zh ? '\n' : ''}
                      </> : !detail && !pair && usage ? <Text style={{ color: accent, fontWeight: '600' }}>{usage}{row.zh ? '　' : ''}</Text> : null}
                      {row.zh}
                    </Text>
                  ) : null}>
                    {!detail ? (
                      <View style={[styles.exampleControls, compact && styles.controlsCompact]}>
                        <Listen sentence label="朗读例句" onPress={options => onSpeak(row.en,options)}/>
                        {rows.length > 1 ? <ExampleSwitch active={active} total={rows.length} onPress={changeExample}/> : null}
                      </View>
                    ) : null}
                    {!detail && showAnswer ? <Attribution key={active} rows={displayed} onMore={canExpand?()=>showDetail(card):undefined}/> : null}
                  </Insert>
                </View>
                );
              })}
            </Animated.View>
            {detail && showAnswer ? <Attribution rows={displayed}/> : null}
            {canExpand && !displayed.length ? <Attribution rows={[]} onMore={()=>showDetail(card)}/> : null}
            {showPhrases && (detail ? <ReferenceNotes card={card} hasPhrases={patterns.length>0}
              onRelative={onDetail ? inspectRelative : undefined} busy={busy}/> :
              <Usage word={card.word} lemma={card.lemma} patterns={patterns} onPractice={undefined} brief/>)}
            {children}
          </Insert>
        </Animated.View>
      </ScrollView>
      <Fade edge={detail ? 'top' : 'bottom'} height={fadeHeight} color={paper} />
      {peek ? <WordPeek result={peek} cards={state.cards} onDetail={showDetail} onDismiss={dismissPeek}
        {...{addFromExample,notebookDeck,busy,onPriority}} /> : null}
    </View>
  );
}

function ReadingLoop({card,rows,onSpeak}) {
  const {body,accent}=useTheme();
  const [step,setStep]=useState(-1);
  const seq=useRef(0);
  useEffect(()=>()=>{seq.current++;},[]);
  async function run(){
    const id=++seq.current;
    feedback('listen');
    if(step>=0){stopVoice();setStep(-1);return;}
    setStep(0);
    await onSpeak([card.word,...rows.map(r=>r.en)],{rate:.88,gapMs:1050,onStep:i=>{if(id===seq.current)setStep(i);}});
    if(id===seq.current)setStep(-1);
  }
  return <Pressable accessibilityRole="button" onPress={run}
    style={({pressed})=>[styles.more,pressed&&pressedText]}>
    <Glyph name={step>=0?'stop.fill':'waveform'} color={accent} size={15}/>
    <Text style={[styles.caption,{fontFamily:body,color:accent}]}>{step<0?'连听词句':'停止 · '+(step+1)+' / '+(rows.length+1)}</Text>
  </Pressable>;
}
const styles = StyleSheet.create({
  reading: { flex: 1 },
  paper: { paddingHorizontal: 24 },
  measuring: { position: 'absolute', top: 0, left: 0, right: 0 },
  headActions: { flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10 },
  recall: { minHeight:44, minWidth:60, alignItems:'flex-end', justifyContent:'center' },
  pronunciation: { minHeight: 44, minWidth: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 13 },
  phonetic: { flexShrink: 1, fontSize: 18, lineHeight: 26, letterSpacing: .15 },
  sense: { flexDirection: 'row', alignItems: 'baseline', columnGap: 6 },
  definition: { fontSize: 22, lineHeight: 33, fontWeight: '500', letterSpacing: -.15 },
  definitionCompact: { fontSize: 19, lineHeight: 29 },
  meaningHint: { fontSize: 15, lineHeight: 23, marginTop: 3 },
  pos: { fontSize: 16, lineHeight: 24, fontStyle: 'italic', fontWeight: '500' },
  example: { marginTop: 27 },
  exampleCompact: { marginTop: 12 },
  detailExample: { marginTop: 15 },
  root: { marginTop: 14 },
  exampleControls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, columnGap: 16 },
  sentenceAudio: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 7 },
  // The symbol, not its larger target, ends at the edge of the text.
  listenOnly: { width: 44, justifyContent: 'center', marginRight: -13 },
  switchExample: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 44, minWidth: 62, paddingLeft: 10 },
  counter: { fontSize: 14, lineHeight: 21, fontVariant: ['tabular-nums'] },
  pages: { flexDirection: 'row', gap: 6, paddingHorizontal: 2, height: 8, alignItems:'center' },
  dot: { width: 4, height: 4 },
  marker: { position:'absolute',top:0,left:0,width:8,height:8,alignItems:'center',justifyContent:'center' },
  wave: {flexDirection:'row',gap:1,alignItems:'center',height:20},
  sentence: { fontSize: 21, lineHeight: 32 },
  sentenceCompact: { fontSize: 18, lineHeight: 25 },
  controlsCompact: { marginTop: 2 },
  translationCompact: { fontSize: 15, lineHeight: 22, paddingTop: 6 },
  translation: { fontSize: 16, lineHeight: 25, paddingTop: 9 },
  usageLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  usageStack: { flexDirection:'column', alignItems:'stretch', gap:0 },
  stackedUsage: { flex:0 },
  sentenceTools: { flexDirection:'row', alignItems:'center', marginLeft:'auto', gap:4 },
  repeat: { minHeight:44, minWidth:44, alignItems:'center', justifyContent:'center' },
  usage: { flex: 1, fontSize: 16, lineHeight: 23, fontWeight: '600' },
  context: { fontSize: 15, lineHeight: 23, marginBottom: 7 },
  ordinal: { fontSize: 13, fontWeight: '500', fontVariant: ['tabular-nums'] },
  more: { flexDirection: 'row', minHeight: 44, alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  references: { flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',columnGap:15 },
  attribution: { marginTop: 4 },
  disclosure: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  caption: { fontSize: 14, lineHeight: 21, fontWeight: '500' },
  source: { fontSize: 13, lineHeight: 20, marginBottom: 6 },
  // The word that the open card explains.
  lookedUp: { textDecorationLine: 'underline' },
  peek: { paddingHorizontal: 16, paddingTop: 5, paddingBottom: 3 },
  peekAdd: {flexDirection:'row',alignItems:'center',gap:5,minHeight:44,marginTop:3},
  peekDeck: {flex:1,marginLeft:6,textAlign:'right',fontSize:12,lineHeight:18},
  peekTop: { flexDirection: 'row', alignItems: 'center', minHeight: 42 },
  peekWord: { fontSize: 21, fontWeight:'600', letterSpacing: -.3, flexShrink: 1 },
  peekPos: { marginLeft: 9, fontSize: 13, flexShrink: 1 },
  peekJump: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 'auto', marginRight: -13 },
  peekGloss: { fontSize: 15, lineHeight: 22 },
});
