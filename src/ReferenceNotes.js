import React,{useEffect,useMemo,useState} from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import {Label,Text,Glyph,pressedText,useTheme} from './ui';
import {feedback} from './feedback';
import {evidence,guideFor,referenceEntry,topicFor} from './reference';

function Part({title,children}) {
  const t=useTheme();
  return <View style={s.part}>
    <Label accessibilityRole="header" style={[s.title,{color:t.muted}]}>{title}</Label>
    {children}
  </View>;
}
function More({open=false,onPress,label}) {
  const t=useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} style={({pressed})=>[s.more,pressed&&pressedText]}
    onPress={()=>{feedback('select');onPress();}}>
    <Label style={{fontSize:15,color:t.accent}}>{open?'收起':label}</Label>
  </Pressable>;
}

function Definitions({senses,root}) {
  const t=useTheme();
  const [all,setAll]=useState(false);
  return <Part title={root?'英文释义 · '+root:'英文释义'}>
    {senses.slice(0,all?undefined:2).map(([pos,definition,near])=><View key={pos+definition} style={s.sense}>
      <Text selectable accessibilityLanguage="en-US" style={[s.english,{fontFamily:t.serif,color:t.ink}]}>
        <Text style={{fontStyle:'italic',color:t.muted}}>{pos+' '}</Text>{definition}
      </Text>
      {near.length?<Text selectable style={[s.near,{fontFamily:t.body,color:t.muted}]}>近义　<Text style={{fontFamily:t.latin}}>{near.join(', ')}</Text></Text>:null}
    </View>)}
    {senses.length>2?<More open={all} onPress={()=>setAll(!all)} label={'其余 '+(senses.length-2)+' 个义项'}/>:null}
  </Part>;
}

function Papers({word}) {
  const t=useTheme();
  const found=useMemo(()=>evidence(word),[word]);
  const [shown,setShown]=useState(0);
  if (!found) return null;
  const {rows,real,mock,only}=found;
  return <Part title="试卷记录">
    <Label style={[s.copy,{color:t.ink}]}>{[real?'真题 '+real+' 份':'',mock?'模拟卷 '+mock+' 份':'',only?'只在题目里 '+only+' 份':''].filter(Boolean).join(' · ')}</Label>
    {rows.slice(0,shown).map(row=><Label key={row.id} style={[s.copy,{color:t.muted}]}>{row.title+(row.only?'（题目）':'')}</Label>)}
    {shown>0&&shown<rows.length?<More onPress={()=>setShown(shown+12)} label="再看一些"/>:null}
    <More open={shown>0} onPress={()=>setShown(shown?0:8)} label="看看是哪些卷子"/>
  </Part>;
}

/** What the reference books say, below the card's own text. */
export function ReferenceNotes({card,onAtlas=undefined,busy=false}) {
  const t=useTheme();
  const {word,lemma}=card;
  const [found,setFound]=useState(null);
  useEffect(()=>{
    let live=true;
    referenceEntry({word,lemma}).then(data=>{if (live) setFound({word,data});}).catch(()=>{});
    return ()=>{live=false;};
  },[word,lemma]);
  const info=found?.word===word?found.data:null;
  const root=info&&info.key!==word.trim().toLowerCase()?info.key:'';
  const guide=guideFor(word)||guideFor(lemma||root), topic=topicFor(word);
  const forms=info?.forms||[], senses=info?.senses||[];
  return <>
    {guide?<Part title="常用词组">
      {guide.patterns.map(([en,zh])=><View key={en} style={s.pattern}>
        <Text selectable accessibilityLanguage="en-US" style={[s.phrase,{fontFamily:t.latin,color:t.ink}]}>{en}</Text>
        <Label selectable style={[s.copy,{color:t.muted}]}>{zh}</Label>
      </View>)}
      {guide.note?<Label style={[s.copy,s.note,{color:t.ink}]}>{guide.note}</Label>:null}
    </Part>:null}
    {topic?<Part title={topic[2]}><Label style={[s.copy,{color:t.ink}]}>{topic[0]}</Label></Part>:null}
    {forms.length?<Part title={root?'词形变化 · '+root:'词形变化'}>
      {forms.map(([label,form])=><View key={form} style={s.form}>
        <Label style={[s.copy,{color:t.muted}]}>{label}</Label>
        <Text selectable accessibilityLanguage="en-US" style={[s.phrase,{fontFamily:t.latin,color:t.ink}]}>{form}</Text>
      </View>)}
    </Part>:null}
    {senses.length?<Definitions key={word} {...{senses,root}}/>:null}
    <Papers key={'papers-'+word} word={word}/>
    {onAtlas?<Pressable accessibilityRole="button" disabled={busy} onPress={()=>{feedback('select');onAtlas();}}
      style={({pressed})=>[s.atlas,pressed&&pressedText]}>
      <Glyph name="stars" size={22} color={t.accent}/>
      <Label style={s.link}>词汇星图</Label>
      <Label numberOfLines={1} style={[s.hint,{color:t.muted}]}>近义、搭配和同卷的词</Label>
      <Glyph name="chevron.right" size={12} color={t.muted}/>
    </Pressable>:null}
  </>;
}

const s=StyleSheet.create({
  part:{marginTop:24,gap:6},
  title:{fontSize:15,lineHeight:22,marginBottom:2},
  copy:{fontSize:16,lineHeight:24},
  note:{marginTop:6},
  pattern:{flexDirection:'row',flexWrap:'wrap',alignItems:'baseline',columnGap:14},
  phrase:{fontSize:17,lineHeight:25},
  form:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignItems:'baseline',columnGap:12},
  sense:{gap:2,marginBottom:4},
  english:{fontSize:17,lineHeight:25},
  near:{fontSize:16,lineHeight:24},
  more:{minHeight:44,justifyContent:'center',alignSelf:'flex-start',paddingRight:16},
  atlas:{flexDirection:'row',alignItems:'center',gap:10,minHeight:52,marginTop:20},
  link:{fontSize:16},
  hint:{flex:1,fontSize:16,textAlign:'right'},
});
