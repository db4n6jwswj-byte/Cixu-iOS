import React,{useEffect,useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {useTheme,pressedText,Glyph} from './ui';
import {feedback} from './feedback';
import {referenceEntry,normalize} from './dictionary';
import {evidence,guideFor,topicFor} from './readingGuide';
import {phrasesFor,spokenSense} from './phraseGuide';
import {familyFor} from './wordFamilies';
import {mask} from './practiceDesk';
import {commonMeaning,editorial} from './meaningGuide';

function Heading({children}) {
  const t=useTheme();
  return <Text accessibilityRole="header" style={[s.title,{fontFamily:t.body,color:t.ink}]}>{children}</Text>;
}
function More({open,setOpen,label}) {
  const t=useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{expanded:open}}
    style={({pressed})=>[s.more,pressed&&pressedText]} onPress={()=>{feedback('select');setOpen(!open);}}>
    <Text style={{fontSize:15,color:t.accent,fontFamily:t.body}}>{open?'收起':label}</Text>
  </Pressable>;
}

export function Usage({word,lemma,patterns,brief=false,onPractice,busy=false}) {
  const t=useTheme();
  const item=guideFor(word);
  const note=brief&&(item||guideFor(lemma))?.note;
  if (!patterns.length&&!note) return null;
  // Practice uses the headword's own drills, never an inferred root or a related expression.
  const canPractice=!brief&&onPractice&&item?.patterns.some(([en,zh])=>zh?.trim()&&mask(en,word));
  return <View style={brief?s.short:s.section}>
    {!brief&&<View style={s.usageHeading}>
      <Heading>常用词组</Heading>
      {canPractice&&<Pressable accessibilityRole="button" accessibilityLabel="练搭配"
        accessibilityHint={'用 '+word+' 练习搭配补全'} disabled={busy}
        onPress={()=>onPractice('pairs')} style={({pressed})=>[s.practice,pressed&&pressedText]}>
        <Glyph name="pencil" size={15} color={t.accent}/>
        <Text style={{fontSize:15,fontFamily:t.body,color:t.accent}}>练搭配</Text>
      </Pressable>}
    </View>}
    {patterns.map(([pattern,zh])=><View style={s.pattern} key={pattern}>
      <Text selectable={!brief} style={[s.expression,{fontFamily:t.latin,color:t.accent}]}>{pattern}</Text>
      <Text selectable={!brief} style={[s.copy,{fontFamily:t.body,color:t.ink}]}>{zh}</Text>
    </View>)}
    {!!note&&<Text style={[s.copy,{fontFamily:t.body,color:t.muted}]}>{note}</Text>}
  </View>;
}

function Family({word,lemma,onRelative,busy}) {
  const t=useTheme();
  const rows=useMemo(()=>familyFor(word,lemma),[word,lemma]);
  const [more,setMore]=useState(false);
  if (!rows.length) return null;
  return <View style={s.section}>
    <Heading>派生词</Heading>
    {rows.slice(0,more?undefined:3).map(row=>
      <Pressable key={row.word} disabled={busy} accessibilityRole="button"
        accessibilityLabel={row.word+'，'+row.part+' '+row.meaning} accessibilityHint="查看完整词条"
        onPress={()=>onRelative(row)} style={({pressed})=>[s.relative,pressed&&pressedText]}>
        <View style={s.relativeText}>
          <Text accessibilityLanguage="en-US" style={[s.english,{fontFamily:t.latin,color:t.accent,fontWeight:'500'}]}>{row.word}</Text>
          <Text style={[s.copy,{fontFamily:t.body,color:t.ink}]}>
            <Text style={{fontFamily:t.serif,fontStyle:'italic',color:t.muted}}>{row.part+'　'}</Text>{row.meaning}
          </Text>
        </View>
        <Glyph name="chevron.right" size={12} color={t.muted}/>
      </Pressable>)}
    {rows.length>3&&<More open={more} setOpen={setMore} label={'其余 '+(rows.length-3)+' 个派生词'}/>}
  </View>;
}

function PaperHistory({word}) {
  const data=useMemo(()=>evidence(word),[word]);
  const [expanded,setExpanded]=useState(false);
  const [amount,setAmount]=useState(8);
  const t=useTheme();
  if (!data) return null;
  const text=[s.copy,{fontFamily:t.body,color:t.muted}];
  const bj=[data.beijing.length?'北京真题正文 '+data.beijing.join('、')+' 年':'',
    data.beijingMock?'北京模拟正文 '+data.beijingMock+' 份':''].filter(Boolean).join(' · ');
  return <View style={s.section}>
    <Heading>试卷记录</Heading>
    {!!bj&&<Text style={[text,{color:t.accent}]}>{bj}</Text>}
    <Text style={text}>{'全部样本正文　真题 '+data.real+' 份 · 模拟 '+data.mock+' 份'}</Text>
    {!!data.only&&<Text style={text}>{'另有 '+data.only+' 份仅匹配题面或选项'}</Text>}
    {expanded&&<View style={{gap:9}}>
      <Text style={text}>按词形匹配，每份卷只计一次。出现次数不代表考点或考查义项。</Text>
      {data.rows.slice(0,amount).map((row,i)=><View key={row.id+'-'+i}>
        <Text style={[text,{color:t.ink}]}>{row.title}</Text>
        <Text style={[text,{fontSize:13}]}>{row.year+' · '+(row.real?'真题':'模拟')+' · '+(row.only?'仅题面或选项':'正文')}</Text>
      </View>)}
      {amount<data.rows.length&&<More open={false} setOpen={()=>setAmount(n=>n+12)} label="再看更多试卷"/>}
    </View>}
    <More open={expanded} setOpen={setExpanded} label="查看试卷名称"/>
  </View>;
}

const commonPOS=text=>new Set(text.split(/\r?\n/).map(line=>line.match(/^([a-z]+)\./i)?.[1])
  .filter(Boolean).map(code=>({vt:'v',vi:'v',a:'adj',ad:'adv'}[code]||code)));
function additionalChinese(card,info) {
  if (!info||card.dictionary) return '';
  if (editorial(card.word)&&commonMeaning(card).focus) return '';
  if (info.supplement) return info.supplement;
  const known=commonPOS(card.meaning);
  if (!known.size) return info.dictionaryMeaning===card.meaning?'':info.dictionaryMeaning;
  return info.dictionaryMeaning.split(/\r?\n/).filter(line=>{
    if (!/^(?:n|v|vi|vt|a|adj|adv|prep|conj)\.\s*/.test(line)||!/[一-鿿]/.test(line)) return false;
    return !known.has([...commonPOS(line)][0])&&!line.includes('人名');
  }).join('\n');
}
export function ReferenceNotes({card,hasPhrases,onRelative,busy}) {
  const t=useTheme();
  const [resolved,setResolved]=useState(null);
  const [more,setMore]=useState(false);
  const {word,meaning}=card;
  const topic=topicFor(word);
  const spoken=spokenSense(word);
  useEffect(()=>{
    let live=true;
    referenceEntry({word,meaning,lemma:card.lemma}).then(data=>{
      if (live) setResolved({word,meaning,data});
    }).catch(()=>{});
    return ()=>{live=false;};
  },[word,meaning,card.lemma]);
  const info=resolved?.word===word&&resolved.meaning===meaning?resolved.data:null;
  const gloss=additionalChinese(card,info);
  const text=[s.copy,{fontFamily:t.body,color:t.muted}];
  const senses=info?.senses||[];
  const root=info?.key!==normalize(word)?info?.key:null;
  const note=(guideFor(word)||guideFor(card.lemma)||guideFor(root))?.note;
  return <>
    {!hasPhrases&&!!root&&root!==card.lemma&&<Usage word={root} patterns={phrasesFor(root)}/>}
    {spoken&&!spoken[1]&&spoken[0]!==meaning&&<View style={s.section}>
      <Heading>口语与缩写</Heading>
      <Text selectable style={[text,{color:t.ink}]}>{spoken[0]}</Text>
    </View>}
    {!!note&&<View style={s.section}>
      <Heading>用法辨析</Heading>
      <Text style={[s.copy,{fontFamily:t.body,color:t.ink}]}>{note}</Text>
    </View>}
    {!!onRelative&&<Family word={word} lemma={card.lemma||root} onRelative={onRelative} busy={busy}/>}
    {!!topic&&<View style={s.section}>
      <Heading>{topic[2]}</Heading>
      {topic[0]!==meaning&&<Text style={[text,{color:t.ink}]}>{topic[0]}</Text>}
      <Text style={text}>{topic[1]}</Text>
    </View>}
    {!!gloss&&gloss!==topic?.[0]&&<View style={s.section}>
      <Heading>{info.supplement?'阅读释义':'英汉补义'}</Heading>
      <Text selectable style={text}>{gloss}</Text>
    </View>}
    {!!info?.forms.length&&<View style={s.section}>
      <Heading>{root?<>原形与变化 · <Text style={{fontFamily:t.latin}}>{root}</Text></>:'词形变化'}</Heading>
      {info.forms.map(([label,form])=><View key={form} style={s.forms}>
        <Text style={text}>{label}</Text><Text selectable style={[text,{fontFamily:t.latin,color:t.ink,fontWeight:'500'}]}>{form}</Text>
      </View>)}
    </View>}
    {senses.length>(topic?1:0)&&<View style={s.section}>
      <Heading>英文释义</Heading>
      {!!root&&<Text style={text}>原形 <Text style={{fontFamily:t.latin}}>{root}</Text></Text>}
      {senses.slice(topic?1:0,more?undefined:topic?3:2).map(([pos,definition,near])=>
        <View style={s.gloss} key={definition}>
          <Text selectable style={[s.english,{fontFamily:t.serif,color:t.ink}]}>
            <Text style={{fontStyle:'italic',color:t.accent}}>{pos+'  '}</Text>{definition}
          </Text>
          {!!near.length&&<Text selectable style={text}>该义近义词　<Text style={{fontFamily:t.latin}}>{near.join(' · ')}</Text></Text>}
        </View>)}
      {senses.length>(topic?3:2)&&<More open={more} setOpen={setMore} label={'其余 '+(senses.length-(topic?3:2))+' 个义项'}/>}
    </View>}
    {!!info?.levels.length&&<Text style={[text,{marginTop:14,fontSize:14}]}>
      词汇等级参考　<Text style={{fontFamily:t.mono}}>{info.levels.map(([pos,level])=>pos+' '+level).join(' · ')}</Text>
    </Text>}
    <PaperHistory word={word}/>
  </>;
}
const s=StyleSheet.create({
  section:{marginTop:25,gap:8},short:{marginTop:10,gap:7},
  usageHeading:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',columnGap:12},
  practice:{minHeight:44,minWidth:44,flexDirection:'row',alignItems:'center',gap:5},
  title:{fontSize:18,lineHeight:25,fontWeight:'600',letterSpacing:-.3},
  copy:{fontSize:15,lineHeight:23},expression:{fontSize:16,lineHeight:23,fontWeight:'500'},
  pattern:{flexDirection:'row',flexWrap:'wrap',alignItems:'baseline',columnGap:14,rowGap:2,marginBottom:3},
  relative:{minHeight:44,flexDirection:'row',alignItems:'center',columnGap:10},
  relativeText:{flex:1,flexDirection:'row',alignItems:'baseline',flexWrap:'wrap',columnGap:14,rowGap:2},
  gloss:{gap:4,marginTop:3},english:{fontSize:17,lineHeight:25},
  forms:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',columnGap:8},
  more:{minHeight:44,justifyContent:'center',alignSelf:'flex-start',paddingRight:12},
});
