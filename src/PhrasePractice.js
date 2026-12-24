import React,{useMemo,useState} from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import {PanelScroll} from './PanelScroll';
import {Label,Action,useTheme,feedback,pressedText} from './ui';
import {puzzles} from './practiceDesk';
import {Print} from './PracticeMark';

export function PhrasePractice({card,color,onClose}) {
  const t=useTheme();
  const list=useMemo(()=>puzzles(card.word),[card.word]);
  const [pos,setPos]=useState(0);
  const [used,setUsed]=useState([]);
  const [result,setResult]=useState('');
  const item=list[pos];
  if(!item)return <View style={s.pad}><Label>这个词还没有可拼合的搭配。</Label></View>;
  const done=result==='ok'||result==='reveal';
  const full=used.length===item.answer.length;
  function take(index){
    if(done)return;
    feedback('detent');
    setResult('');
    setUsed(prev=>prev.includes(index)?prev.filter(n=>n!==index):[...prev,index]);
  }
  function check(){
    if(done){
      if(pos+1===list.length){onClose();return;}
      setPos(pos+1);setResult('');setUsed([]);feedback('next');
    }else{
      const ok=item.answer.every((value,i)=>value===item.bag[used[i]]);
      setResult(ok?'ok':'again');feedback(ok?'know':'miss');
    }
  }
  return <PanelScroll contentContainerStyle={[s.pad,{paddingBottom:t.bottom+30}]}>
    <View style={s.top}>
      <Print index={3} color={color} size={34}/>
      <Label style={{fontSize:16,color,fontWeight:'600',flex:1}}>{card.word}</Label>
      <Label style={{color:t.muted}}>{pos+1} / {list.length}</Label>
    </View>
    <Label style={{fontSize:24,fontWeight:'600',marginTop:28}}>{item.zh}</Label>
    <Label style={{fontSize:14,color:t.muted,marginTop:10}}>{done?'完整搭配':'依次点词拼出搭配，点已选的词可以撤回。'}</Label>
    {done?<Label style={{fontFamily:t.serif,fontSize:26,lineHeight:35,color,marginVertical:28}}>{item.en}</Label>:
      <View style={[s.wrap,{marginVertical:24}]}>
        {item.parts.map((part,i)=>{
          const index=item.slots.indexOf(i);
          if(index<0)return <Label key={i} style={{fontSize:22}}>{part}</Label>;
          const tile=used[index];
          const value=item.bag[tile];
          return <Pressable key={i} disabled={!value} accessibilityRole="button" accessibilityLabel={value?'撤回 '+value:'待填'}
            onPress={()=>take(tile)} style={[s.line,{borderBottomColor:value?color:t.muted}]}>
            <Label style={{fontFamily:t.serif,fontSize:23,color}}>{value||' '}</Label>
          </Pressable>;
        })}
      </View>}
    {!done&&<View style={s.wrap}>{item.bag.map((word,i)=>{
      const held=used.includes(i);
      return <Pressable key={i} accessibilityRole="button" accessibilityLabel={word} accessibilityState={{selected:held}}
        onPress={()=>take(i)} style={({pressed})=>[s.tile,{backgroundColor:held?'transparent':t.soft},pressed&&pressedText]}>
        <Label style={{fontSize:19,color:held?t.muted:t.ink,textDecorationLine:held?'line-through':'none'}}>{word}</Label>
      </Pressable>;
    })}</View>}
    <Label accessibilityLiveRegion="polite" style={{minHeight:42,color,marginTop:24}}>{result==='again'?'顺序还差一点，点一下单词换个位置。':result==='ok'?'拼对了':done?'记住这个表达，下次再试。':''}</Label>
    <Action primary disabled={!full&&!done} title={done?(pos+1===list.length?'回到词条':'下一个搭配'):'核对搭配'} onPress={check}/>
    {!done&&<View style={[s.top,{justifyContent:'space-between'}]}>
      <Pressable accessibilityRole="button" onPress={()=>{setResult('reveal');feedback('select');}} style={s.tool}>
        <Label style={{color:t.muted}}>看答案</Label>
      </Pressable>
      {!!used.length&&<Pressable accessibilityRole="button" onPress={()=>{setUsed([]);setResult('');feedback('undo');}} style={s.tool}>
        <Label style={{color}}>重拼</Label>
      </Pressable>}
    </View>}
  </PanelScroll>;
}
const s=StyleSheet.create({
  pad:{paddingHorizontal:24,paddingTop:22,maxWidth:620,width:'100%',alignSelf:'center'},
  top:{flexDirection:'row',alignItems:'center',gap:12},
  wrap:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:12},
  line:{minHeight:44,minWidth:40,maxWidth:'100%',alignItems:'center',justifyContent:'center',borderBottomWidth:1},
  tile:{maxWidth:'100%',paddingHorizontal:13,paddingVertical:10,minHeight:46,justifyContent:'center',borderRadius:7},
  tool:{minHeight:50,justifyContent:'center'},
});
