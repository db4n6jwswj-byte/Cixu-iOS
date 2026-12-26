import {controlEdge} from './controlSpacing';
import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Animated,Easing,Platform,Pressable,StyleSheet,useWindowDimensions,View} from 'react-native';
import {PanelScroll} from './PanelScroll';
import Svg,{Circle,ClipPath,Defs,Ellipse,G,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import {Label,Glyph,IconButton,pressedText,useTheme} from './ui';
import {feedback} from './feedback';
import {commonMeaning} from './meaningGuide';
import {SearchField} from './SearchField';
import {normalize,lookup,search,referenceEntry} from './dictionary';
import {atlasIndex,wordRelations,selectNodes,sameEvidence,starLayout,kinds,pageSize,paperLimit,visitWord,restoreTrail} from './wordRelations';

const labels={all:'全部',sense:'近义',phrase:'搭配',form:'词形',paper:'同卷'};
const night={sense:'#88dfff',phrase:'#80dfc7',form:'#d7b9ff',paper:'#ffba8a'};
const day={sense:'#0d599c',phrase:'#076858',form:'#714790',paper:'#a14120'};
const web=Platform.OS==='web';

// Seven stars of the Northern Dipper. The four node shapes are repeated in
// the key, the chart and the evidence, so color is never the only encoding.
function Dipper({color}) {
  const stars=[[2,6],[9,3],[15,6],[21,7],[32,5],[30,14],[22,15]];
  return <Svg width={34} height={20} viewBox="0 0 34 20">
    <Path d="M2 6L9 3 15 6 21 7 32 5 30 14 22 15 21 7" stroke={color} strokeWidth={1.1} fill="none"/>
    {stars.map(([x,y],i)=><Circle key={i} cx={x} cy={y} r={i===4?2:1.55} fill={color}/>)}
  </Svg>;
}

function Mark({kind,color}) {
  if (kind==='phrase') return <Path d="M0 -6L5 0 0 6 -5 0Z" fill={color}/>;
  if (kind==='paper') return <Rect x={-4} y={-4} width={8} height={8} rx={1.3} fill={color}/>;
  if (kind==='form') return <Path d="M0 -6L5 4 -5 4Z" fill={color}/>;
  return <Circle r={4.4} fill={color}/>;
}
function Key({kind,color}) {
  return <Svg width={14} height={14} viewBox="-7 -7 14 14">
    <Mark kind={kind} color={color}/>
  </Svg>;
}

function Legend({rows,filter,choose,colors}) {
  const t=useTheme();
  return <View style={s.legend}>
    {['all',...kinds].map(kind=>{
      const active=filter===kind;
      const count=kind==='all'?rows.length:rows.filter(n=>n.links.some(l=>l.kind===kind)).length;
      const color=colors[kind]||t.ink;
      return <Pressable key={kind} onPress={()=>choose(kind)} disabled={!count}
        accessibilityRole="button" accessibilityState={{selected:active,disabled:!count}}
        accessibilityLabel={labels[kind]+'，'+count+' 个词'}
        style={({pressed})=>[s.filter,!count&&s.unavailable,pressed&&pressedText]}>
        {kind!=='all'&&<Key kind={kind} color={color}/>}
        <Label style={{fontSize:15,fontWeight:active?'700':'400',color:active?color:t.muted}}>{labels[kind]}</Label>
        {active&&<View style={[s.bar,{backgroundColor:color}]}/>}
      </Pressable>;
    })}
  </View>;
}

function Graticule({x,y,r,color,accent}) {
  const ticks=useMemo(()=>Array.from({length:72},(_,i)=>{
    const a=i*Math.PI/36,u=Math.cos(a),v=Math.sin(a),to=r+(i%6?2:6);
    return 'M'+(x+r*u)+' '+(y+r*v)+'L'+(x+to*u)+' '+(y+to*v);
  }).join(''),[x,y,r]);
  return <>
    <Defs>
      <ClipPath id="spaceForHeadword">
        <Rect x={0} y={0} width={x*2} height={y-22}/>
        <Rect x={0} y={y+22} width={x*2} height={y-22}/>
      </ClipPath>
      <RadialGradient id="atlasHalo" cx=".5" cy=".5" rx=".5" ry=".5">
        <Stop offset="0" stopColor={accent} stopOpacity=".13"/>
        <Stop offset="1" stopColor={accent} stopOpacity="0"/>
      </RadialGradient>
    </Defs>
    <Circle cx={x} cy={y} r={r*1.2} fill="url(#atlasHalo)"/>
    <G fill="none" stroke={color} strokeWidth={.8} strokeOpacity={.14}>
      <Circle cx={x} cy={y} r={r}/>
      <Circle cx={x} cy={y} r={r*.68}/>
      <Path d={ticks}/>
      <Ellipse cx={x} cy={y} rx={r*1.15} ry={r*.54} transform={'rotate(-19 '+x+' '+y+')'}/>
    </G>
  </>;
}

function StarMap({word,nodes,current,choose,open,colors}) {
  const t=useTheme();
  const {fontScale,width:windowWidth}=useWindowDimensions();
  const [w,setWidth]=useState(Math.min(windowWidth-20,560));
  const h=Math.round(Math.min(380,Math.max(280,w*.92))*(nodes.length<=4?.79:1)+
    Math.max(0,Math.min(.45,fontScale-1))*80);
  const slots=starLayout(w,h,nodes.length);
  const x=w/2,y=h/2,r=Math.min(w,h)*.39;
  const active=nodes.indexOf(current);
  const hub=slots[active],color=colors[current.link.kind];
  const motion=useRef(new Animated.Value(0)).current;
  useLayoutEffect(()=>{
    if (t.lessMotion) {motion.setValue(1);return;}
    motion.setValue(0);
    const animation=Animated.timing(motion,{toValue:1,duration:275,easing:Easing.out(Easing.cubic),useNativeDriver:!web});
    animation.start();
    return ()=>animation.stop();
  },[motion,nodes,t.lessMotion]);
  const bridge=nodes.some(n=>n!==current&&sameEvidence(n,current));
  return <>
    <Animated.View onLayout={e=>setWidth(e.nativeEvent.layout.width)}
      style={{height:h,opacity:motion.interpolate({inputRange:[0,1],outputRange:[.4,1]}),
        transform:[{scale:motion.interpolate({inputRange:[0,1],outputRange:[.95,1]})}]}}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width={w} height={h}>
          <Graticule {...{x,y,r}} color={t.muted} accent={color}/>
          {nodes.map((n,i)=>{
            const p=slots[i],chosen=n===current,ink=colors[n.link.kind];
            const end=p.y<y?y-22:y+22;
            return <G key={n.key}>
              <Path d={'M'+x+' '+end+' Q'+(x*.55+p.x*.45)+' '+(end*.3+p.y*.7)+' '+p.x+' '+p.y}
                fill="none" stroke={ink} strokeWidth={chosen?2:1.15} strokeOpacity={chosen?.92:.46}/>
              {!chosen&&sameEvidence(n,current)&&<Path
                clipPath="url(#spaceForHeadword)"
                d={'M'+hub.x+' '+hub.y+' Q'+(x+(hub.x+p.x-2*x)*.48)+' '+((hub.y+p.y)/2)+' '+p.x+' '+p.y}
                fill="none" stroke={ink} strokeOpacity={.64} strokeWidth={1.2} strokeDasharray="3 4"/>}
              <G x={p.x} y={p.y}>
                {chosen&&<Circle r={10} stroke={ink} strokeWidth={1.3} fill={t.paper}/>}
                <Mark kind={n.link.kind} color={ink}/>
              </G>
            </G>;
          })}
          {[-22,22].map(d=><Path key={d} d={'M'+x+' '+(y+d)+'m-5 0q5 0 5 -6q0 6 5 6q-5 0 -5 6q0 -6 -5 -6'} fill={color}/>)}
        </Svg>
      </View>
      <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={'中心词 '+word+'，打开词条'}
        style={({pressed})=>[s.center,{left:w*.08,width:w*.84,top:y-22},pressed&&pressedText]}>
        <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.53} maxFontSizeMultiplier={1.15}
          style={[s.sun,{fontSize:Math.min(29,w*1.25/Math.max(14,word.length))}]}>{word}</Label>
      </Pressable>
      {nodes.map((node,i)=>{
        const {left,top,width,height}=slots[i],chosen=node===current;
        const ink=colors[node.link.kind];
        const shrink=Math.min(17,Math.max(12,(width-6)/Math.max(1,node.word.length*.54)));
        return <Pressable key={node.key} accessibilityRole="button" accessibilityState={{selected:chosen}}
          accessibilityLabel={node.word+'，'+labels[node.link.kind]} accessibilityHint="在星图下方显示关联依据"
          onPress={()=>choose(node.key)}
          style={({pressed})=>[s.star,{left,top,width,height},pressed&&pressedText]}>
          <Label numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.81} maxFontSizeMultiplier={1.24}
            style={[s.starName,{fontSize:shrink,color:chosen?ink:t.ink,fontWeight:chosen?'700':'500'}]}>
            {node.word}
          </Label>
        </Pressable>;
      })}
    </Animated.View>
    <Label style={[s.caption,{color:t.muted}]}>
      {bridge?'虚线连接与所选词共享同一条依据的词':'实线连接中心词与关联词，加粗表示选中'}
    </Label>
  </>;
}

function FindWord({cards,visit}) {
  const t=useTheme();
  const input=useRef(null);
  const ticket=useRef(0);
  const searching=useRef(null),submitting=useRef(null);
  const [text,setText]=useState('');
  const [found,setFound]=useState(null);
  const [retry,setRetry]=useState(0);
  const term=normalize(text);
  useEffect(()=>{input.current?.focus();return ()=>{ticket.current++;searching.current?.abort();submitting.current?.abort();};},[]);
  useEffect(()=>{
    if (!term) return;
    let live=true;
    const controller=searching.current=new AbortController();
    const timer=setTimeout(()=>{
      search(term,cards,15,{signal:controller.signal}).then(rows=>{if (live&&!controller.signal.aborted) setFound({term,rows});})
        .catch(()=>{if (live) setFound({term,error:true});});
    },100);
    return ()=>{clearTimeout(timer);live=false;controller.abort();};
  },[term,cards,retry]);
  const results=term&&found?.term===term?found.rows:null;
  async function submit(value) {
    const request=++ticket.current;
    submitting.current?.abort();
    const controller=submitting.current=new AbortController();
    const submitted=normalize(value);
    if (!submitted) return;
    if(!(submitted===term&&results))searching.current?.abort();
    const rows=submitted===term&&results?results:await search(submitted,cards,1,{signal:controller.signal}).catch(()=>[]);
    if(request!==ticket.current)return;
    if(rows.length)visit(rows[0]);else setRetry(n=>n+1);
  }
  return <View style={s.find}>
    <SearchField ref={input} value={text} onChangeText={value=>{ticket.current++;submitting.current?.abort();if(normalize(value)!==term)searching.current?.abort();else if(searching.current?.signal.aborted)setRetry(n=>n+1);setText(value);}}
      placeholder="英文单词或中文释义" onSubmit={submit}/>
    <PanelScroll keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
      {!!term&&found?.term===term&&!results?.length&&<Label style={[s.tip,{color:t.muted}]}>
        {found.error?'离线词典暂时不可用':'没有找到这个词'}
      </Label>}
      {(results||(term?[]:cards.slice(0,10))).map((item,i)=><Pressable
        key={item.word+i} accessibilityRole="button" onPress={()=>visit(item)}
        style={({pressed})=>[s.hit,pressed&&pressedText]}>
        <View style={s.wordRow}>
          <Label style={s.hitWord}>{item.word}</Label>
          {!!item.id&&<Label numberOfLines={1} style={[s.deck,{color:t.muted}]}>{item.deck}</Label>}
        </View>
        <Label numberOfLines={1} style={{color:t.muted,fontSize:14}}>{commonMeaning(item).meaning}</Label>
      </Pressable>)}
    </PanelScroll>
  </View>;
}

function Details({node,colors,cards,deck,visit,onDetail,onSpeak}) {
  const t=useTheme();
  const [resolved,setResolved]=useState(null);
  useEffect(()=>{
    let live=true;
    const local=deck&&cards.find(c=>c.deck===deck&&normalize(c.word)===node.key);
    if (local) {setResolved({card:local});return;}
    lookup(node.word,cards).then(card=>{if (live) setResolved({card});})
      .catch(()=>{if (live) setResolved({card:null});});
    return ()=>{live=false;};
  },[node.word,cards,deck]);
  const active=resolved?.card;
  const [expanded,setExpanded]=useState(false);
  const links=[node.link,...node.links.filter(link=>link!==node.link)];
  return <View style={s.explanation} accessibilityLiveRegion="polite">
    <View style={s.wordRow}>
      <Label selectable style={s.selected}>{node.word}</Label>
      <IconButton name="speaker.wave.2" size={20} color={t.accent} label={'朗读 '+node.word}
        onPress={()=>{feedback('listen');onSpeak(node.word);}}/>
      {active&&<Pressable accessibilityRole="button" accessibilityLabel={'查看 '+node.word+' 的词条'}
        onPress={()=>{feedback('select');onDetail(active);}} style={({pressed})=>[s.inline,pressed&&pressedText]}>
        <Label style={{color:t.accent}}>词条</Label><Glyph name="chevron.right" size={14} color={t.accent}/>
      </Pressable>}
    </View>
    {!!active?.meaning&&<Label numberOfLines={3} style={[s.meaning,{color:t.muted}]}>{commonMeaning(active).meaning}</Label>}
    {!!resolved&&!active&&<Label style={[s.meaning,{color:t.muted}]}>离线词典暂无独立词条</Label>}
    <Pressable accessibilityRole="button" accessibilityLabel={'以 '+node.word+' 为中心继续探索'} disabled={!resolved}
      style={({pressed})=>[s.explore,pressed&&pressedText]}
      onPress={()=>visit(active||{word:node.word,dictionary:true})}>
      <Glyph name="scope" color={t.accent} size={19}/><Label style={{color:t.accent,fontWeight:'600'}}>以此词为中心</Label>
    </Pressable>
    {links.slice(0,expanded?undefined:1).map(link=><View key={link.kind} style={s.fact}>
      <View style={s.link}>
        <Key kind={link.kind} color={colors[link.kind]}/>
        <Label style={[s.kind,{color:colors[link.kind]}]}>{labels[link.kind]+' · '+link.title}</Label>
      </View>
      <Label selectable style={[s.detail,{color:t.muted}]}>{link.detail}</Label>
    </View>)}
    {links.length>1&&<Pressable accessibilityRole="button" accessibilityState={{expanded}}
      style={({pressed})=>[s.inline,pressed&&pressedText]} onPress={()=>{feedback('select');setExpanded(!expanded);}}>
      <Label style={{fontSize:15,color:t.accent}}>{expanded?'收起':'另有 '+(links.length-1)+' 条关联依据'}</Label>
    </Pressable>}
  </View>;
}

export function WordAtlas({state,card,onDetail,onSpeak,onClose,memo}) {
  const t=useTheme();
  const colors=t.dark?night:day;
  const scroll=useRef(null);
  const [trail,setTrail]=useState(()=>restoreTrail(memo?.trail,state.cards,card));
  const [find,setFind]=useState(false);
  const [result,setResult]=useState(null);
  const [retry,setRetry]=useState(0);
  const current=trail[trail.length-1];
  const {word}=current.card;
  const key=current.card.id?'card:'+current.card.id:'word:'+normalize(word);
  const {filter,picked}=current;
  const ready=result?.key===key;
  const rows=ready?result.rows:null;
  useLayoutEffect(()=>{if (memo) memo.trail=trail;},[trail,memo]);
  useEffect(()=>{
    let live=true;
    Promise.all([atlasIndex(),referenceEntry(current.card)]).then(([index,info])=>{
      if (live) setResult({key,rows:wordRelations(index,word,info)});
    }).catch(()=>{if (live) setResult({key,error:true});});
    return ()=>{live=false;};
  },[current.card,retry]);
  const visible=useMemo(()=>rows?selectNodes(rows,filter):[],[rows,filter]);
  const pages=Math.ceil(visible.length/pageSize);
  const page=Math.max(0,Math.min(current.page,pages-1));
  const nodes=useMemo(()=>visible.slice(page*pageSize,(page+1)*pageSize),[visible,page]);
  const node=nodes.find(n=>n.key===picked)||nodes[0];
  function change(fields) {
    feedback('select');
    setTrail([...trail.slice(0,-1),{...current,...fields}]);
  }
  function navigate(path) {
    feedback('change');
    scroll.current?.scrollTo({y:0,animated:false});
    setTrail(path);
    setFind(false);
  }
  function visit(item) {
    navigate(visitWord(trail,item));
  }
  function close() {
    if (find) {feedback('select');setFind(false);}
    else onClose();
  }
  return <View style={[s.root,{backgroundColor:t.reduceGlass?t.panel:t.panel+'42'}]} onAccessibilityEscape={close}>
    <View style={s.header}>
      <IconButton glass name="chevron.left" size={19} label={find?'取消选词':'返回'} onPress={close}/>
      <View style={s.identity}>
        <Dipper color={colors.paper}/>
        <Label accessibilityRole="header" style={s.title}>{find?'选择中心词':'词汇星图'}</Label>
      </View>
      <IconButton glass name={find?'xmark':'magnifyingglass'} size={20} label={find?'收起搜索':'搜索中心词'}
        onPress={()=>{feedback('select');setFind(!find);}}/>
    </View>
    {find?<FindWord cards={state.cards} visit={visit}/>:
      <PanelScroll ref={scroll} contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[s.content,{paddingBottom:Math.max(t.bottom,18)+24}]}>
        {trail.length>1&&<View style={s.trail}>
          <Pressable accessibilityRole="button" accessibilityLabel={'回到起始词 '+trail[0].card.word}
            onPress={()=>navigate(trail.slice(0,1))} style={({pressed})=>[s.inline,{flex:1},pressed&&pressedText]}>
            <Glyph name="arrow.counterclockwise" size={16} color={t.accent}/>
            <Label numberOfLines={1} style={{fontSize:15,color:t.accent,flexShrink:1}}>{'起点  '+trail[0].card.word}</Label>
          </Pressable>
          {trail.length>2&&<Pressable accessibilityRole="button" accessibilityLabel={'回到上一词 '+trail[trail.length-2].card.word}
            onPress={()=>navigate(trail.slice(0,-1))} style={({pressed})=>[s.inline,pressed&&pressedText]}>
            <Glyph name="arrow.uturn.backward" size={16} color={t.accent}/>
            <Label style={{fontSize:15,color:t.accent}}>上一词</Label>
          </Pressable>}
        </View>}
        {!!rows?.length&&<Legend rows={rows} filter={filter} colors={colors}
          choose={kind=>{if (kind!==filter) change({filter:kind,picked:'',page:0});}}/>}
        {!ready?<ActivityIndicator style={s.loading} color={t.muted} accessibilityLabel="正在整理词汇关系"/>:
          node?<View>
            <StarMap {...{word,nodes,colors}} current={node} choose={id=>change({picked:id})} open={()=>onDetail(current.card)}/>
            <View style={s.browse}>
              <IconButton name="speaker.wave.2" label={'朗读中心词 '+word} color={t.accent} size={19}
                onPress={()=>{feedback('listen');onSpeak(word);}}/>
              <Label style={[s.help,{color:t.muted}]}>{pages>1?'点词看关联':'点词看关联，点中心查看词条'}</Label>
              {pages>1&&<>
                <IconButton name="chevron.left" size={15} label="上一组关联词" disabled={!page}
                  onPress={()=>change({page:page-1,picked:''})}/>
                <Label style={{fontSize:14,color:t.muted,fontVariant:['tabular-nums']}}>{(page+1)+' / '+pages}</Label>
                <IconButton name="chevron.right" size={15} label="下一组关联词" disabled={page===pages-1}
                  onPress={()=>change({page:page+1,picked:''})}/>
              </>}
            </View>
            <Details key={key+node.key+node.link.kind} node={node} colors={colors} cards={state.cards}
              deck={current.card.id?current.card.deck:state.homeDeck}
              {...{visit,onDetail,onSpeak}}/>
            {rows.some(r=>r.links.some(l=>l.kind==='paper'))&&<Label style={[s.tip,{color:t.muted}]}>
              {'同卷只看正文，优先展示北京真题和模拟卷，最多列出 '+paperLimit+' 个词。'}
            </Label>}
          </View>:<View style={s.empty}>
            <Dipper color={colors.paper}/>
            <Label style={s.selected}>{word}</Label>
            <Label style={{color:t.muted}}>{result.error?'词汇关系暂时无法读取':'还没有找到可靠的关联词'}</Label>
            <Pressable accessibilityRole="button" style={({pressed})=>[s.inline,pressed&&pressedText]}
              onPress={()=>{if (result.error) {setResult(null);setRetry(retry+1);} else setFind(true);}}>
              <Label style={{color:t.accent}}>{result.error?'再试一次':'换个词探索'}</Label>
            </Pressable>
          </View>}
      </PanelScroll>}
  </View>;
}

const s=StyleSheet.create({
  root:{flex:1},
  header:{flexDirection:'row',paddingHorizontal:controlEdge,paddingTop:12,minHeight:60,alignItems:'center'},
  identity:{flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center',flex:1},
  title:{fontSize:18,fontWeight:'600',letterSpacing:.4,flexShrink:1},
  content:{width:'100%',maxWidth:580,alignSelf:'center',paddingHorizontal:10},
  loading:{marginTop:120},
  legend:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-evenly',alignItems:'center'},
  filter:{minWidth:44,paddingHorizontal:4,minHeight:44,flexDirection:'row',gap:3,alignItems:'center',justifyContent:'center'},
  bar:{position:'absolute',bottom:2,height:2.5,width:24,borderRadius:2},
  unavailable:{opacity:.47},
  center:{position:'absolute',height:44,alignItems:'center',justifyContent:'center'},
  sun:{fontSize:28,fontWeight:'600',letterSpacing:-.5,textAlign:'center'},
  star:{position:'absolute',alignItems:'center',justifyContent:'center',paddingHorizontal:2},
  starName:{letterSpacing:-.18,textAlign:'center'},
  caption:{textAlign:'center',fontSize:12,paddingVertical:4},
  browse:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:3},
  help:{flex:1,paddingLeft:3,fontSize:14},
  trail:{paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:10},
  inline:{flexDirection:'row',alignItems:'center',gap:5,minHeight:44},
  explanation:{paddingHorizontal:12,paddingTop:9},
  wordRow:{flexDirection:'row',alignItems:'center',gap:6},
  selected:{fontSize:24,fontWeight:'600',letterSpacing:-.5,flexShrink:1},
  meaning:{fontSize:16,lineHeight:23},
  explore:{flexDirection:'row',alignItems:'center',minHeight:46,gap:6,alignSelf:'flex-start'},
  fact:{marginTop:10,gap:5},
  link:{flexDirection:'row',alignItems:'center',gap:6},
  kind:{fontSize:16,fontWeight:'600',flex:1},
  detail:{fontSize:16,lineHeight:24},
  tip:{fontSize:13,lineHeight:19,paddingHorizontal:12,paddingTop:22},
  empty:{alignItems:'center',marginTop:76,gap:14},
  find:{paddingHorizontal:20,flex:1,width:'100%',maxWidth:580,alignSelf:'center'},
  hit:{paddingVertical:10,paddingHorizontal:5,gap:3,minHeight:48},
  hitWord:{fontSize:18,fontWeight:'500',flexShrink:1},
  deck:{maxWidth:'46%',fontSize:12,marginLeft:'auto'},
});
