import {controlEdge} from './controlSpacing';
import React,{useMemo,useState} from 'react';
import {View,Pressable,StyleSheet} from 'react-native';
import {PanelScroll} from './PanelScroll';
import {feedback,Glass,Glyph,Label,IconButton,Action,pressedText,useTheme} from './ui';
import {RadioRoom} from './RadioRoom';
import {PressRoom} from './PressRoom';
import {StarRoom} from './StarRoom';
import {scenes,sceneById} from './sceneCatalog';
import {batch,buildGroups,groupSizes,initialGroup,labels,randomPage} from './sceneDeck';
import {readPreference} from './preferences';
import {stopVoice} from './pronunciation';

const rooms={radio:RadioRoom,stars:StarRoom,press:PressRoom};
const relay={
  radio:['stars','连星','#A23917','#FFAC77'],
  stars:['press','排字','#3950A1','#FFC989'],
  press:['radio','听词','#9D3122','#FFA890'],
};
function TextButton({label,active=false,onPress,disabled=false}){
  const t=useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{selected:active,disabled}} disabled={disabled}
    style={({pressed})=>[s.option,pressed&&pressedText,disabled&&{opacity:.35}]} onPress={onPress}>
    <Label style={{color:active?t.accent:t.ink,fontWeight:active?'700':'400',fontSize:16}}>{label}</Label>
    {active&&<View style={{height:3,width:15,borderRadius:2,backgroundColor:t.accent,position:'absolute',bottom:1}}/>}
  </Pressable>;
}
function GroupMenu({groups,pick,apply,close}){
  const t=useTheme();
  const [draft,update]=useState(pick);
  const {source,id,size}=draft;
  const group=groups[source]||[];
  const {page,pages,cards}=batch(group,size,draft.page);
  const select=data=>{feedback('select');update(prev=>({...prev,...data}));};
  const start=page*size+1;
  return <View style={[s.fill,{backgroundColor:t.reduceGlass?t.panel:t.panel+'24'}]} onAccessibilityEscape={close}>
    <View style={[s.line,{paddingHorizontal:controlEdge,paddingTop:10,paddingBottom:8}]}>
      <IconButton glass name="chevron.left" label="取消换组" onPress={close} size={18}/>
      <Label accessibilityRole="header" style={s.heading}>选词与玩法</Label>
      <View style={{width:44}}/>
    </View>
    <PanelScroll contentContainerStyle={[s.body,{paddingBottom:Math.max(24,t.bottom+10)}]}>
      <Label style={[s.note,{color:t.muted}]}>同一组词可以换个玩法，练习不计入复习计划。</Label>
      <View style={[s.wrap,{marginBottom:18}]}>
        {scenes.filter(f=>f.action).map(f=><TextButton key={f.id} active={id===f.id} label={f.title} onPress={()=>select({id:f.id})}/>)}
      </View>
      <Label style={[s.note,{color:t.muted}]}>词源</Label>
      {Object.keys(groups).filter(k=>groups[k].length).map(k=><Pressable key={k} accessibilityRole="radio" accessibilityLabel={labels[k]}
        accessibilityState={{checked:k===source}} onPress={()=>select({source:k,page:0})}
        style={({pressed})=>[s.line,{minHeight:45},pressed&&pressedText]}>
        <Label style={{fontSize:16,color:k===source?t.accent:t.ink,fontWeight:k===source?'600':'400'}}>{labels[k]}</Label>
        <View style={{flex:1}}/>{k===source&&<Glyph name="checkmark" size={16} color={t.accent}/>}
        <Label style={{fontSize:15,color:t.muted,marginLeft:9,fontVariant:['tabular-nums']}}>{groups[k].length} 词</Label>
      </Pressable>)}
      <View style={[s.line,{marginTop:10,flexWrap:'wrap'}]}>
        <Label style={[s.note,{color:t.muted}]}>每组最多</Label>
        <View style={s.wrap}>{groupSizes.map(n=><TextButton key={n} active={n===size} label={n+' 词'} onPress={()=>select({size:n,page:0})}/>)}</View>
      </View>
      <View style={[s.line,{marginVertical:10}]}>
        <TextButton label="上一组" disabled={page===0} onPress={()=>select({page:page-1})}/>
        <TextButton label="随机一组" disabled={pages<2} onPress={()=>select({page:randomPage(page,pages)})}/>
        <TextButton label="下一组" disabled={page+1===pages} onPress={()=>select({page:page+1})}/>
      </View>
      <Glass radius={18} style={{padding:15,marginBottom:20}}>
        <Label style={[s.note,{color:t.muted}]}>{labels[source]} · 第 {start}–{start+cards.length-1} 词　{page+1} / {pages}</Label>
        <Label style={{lineHeight:24,fontSize:16,marginTop:6}}>{cards.map(c=>c.word).join('   ·   ')}</Label>
      </Glass>
      <Action title={'进入'+sceneById(id).title} primary onPress={()=>apply({...draft,page})}/>
    </PanelScroll>
  </View>;
}
export function SceneRoom({initial,state,memo,onClose,onDetail,onSpeak,active}){
  const t=useTheme();
  const groups=useMemo(()=>buildGroups(state,memo.filter,readPreference),[state,memo]);
  const [selection,choose]=useState(()=>memo.pick||{source:initialGroup(groups),size:6,page:0,id:initial});
  const [menu,show]=useState(false);
  const source=groups[selection.source]?.length?selection.source:initialGroup(groups);
  const {id,size}=selection;
  const part=useMemo(()=>batch(groups[source],size,selection.page),[groups,source,size,selection.page]);
  const {page,pages,cards}=part;
  const key=JSON.stringify([source,size,page,cards.map(c=>[c.id,c.word,c.meaning])]);
  if(memo.key!==key){memo.key=key;memo.rooms={};}
  const pick=memo.pick={source,size,page,id};
  const session=memo.rooms[id]??(memo.rooms[id]={});
  const Room=rooms[id];
  if(!cards.length)return <View style={[s.body,{flex:1,justifyContent:'center',gap:24}]}>
    <Label style={s.heading}>{source==='filter'?'筛选的单词已移除':'当前词库里还没有单词'}</Label>
    <Action title="返回" onPress={onClose} primary/>
  </View>;
  if(menu)return <GroupMenu {...{groups,pick}} close={()=>show(false)} apply={value=>{
    feedback('start');choose(value);show(false);
  }}/>;
  const sourceLabel=labels[source]+(pages>1?' · '+(page+1)+'/'+pages:'');
  const [next,title,light,dark]=relay[id],color=t.dark?dark:light;
  const switcher=<Pressable accessibilityRole="button" accessibilityLabel={'用这组词进入'+sceneById(next).title}
      accessibilityHint="切换玩法，再切回来可继续" onPress={()=>{
        stopVoice();feedback('change');choose({...pick,id:next});
      }} style={({pressed})=>[s.relay,pressed&&pressedText]}>
      <Label maxFontSizeMultiplier={1.3} style={{fontWeight:'600',fontSize:14,color}}>{title}</Label>
      <Glyph name="arrow.right" size={14} color={color}/>
    </Pressable>;
  return <Room key={id+key} {...{cards,onSpeak,onClose,onDetail,active,sourceLabel,switcher}} memo={session}
    onSource={()=>{stopVoice();feedback('select');show(true);}}/>;
}
const s=StyleSheet.create({
  fill:{flex:1},body:{paddingHorizontal:23,maxWidth:540,width:'100%',alignSelf:'center',paddingTop:12},
  relay:{minHeight:46,paddingHorizontal:5,flexDirection:'row',alignItems:'center',gap:4},
  line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  wrap:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',columnGap:7},
  option:{minHeight:46,minWidth:44,paddingHorizontal:4,alignItems:'center',justifyContent:'center'},
  note:{fontSize:14,lineHeight:21},heading:{fontSize:18,fontWeight:'600',textAlign:'center'},
});
