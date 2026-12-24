import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, TextInput, View} from 'react-native';
import {Action, Glyph, Label, Row, useTheme} from './ui';
export const VoiceInput=()=>null;

// Metro selects FormControls.ios.js on iPhone. Web keeps the same data actions.
export function SettingsForm({children,busy}) {
  const t=useTheme();
  return <ScrollView keyboardShouldPersistTaps="handled" pointerEvents={busy?'none':'auto'}
    contentContainerStyle={{paddingHorizontal:24,paddingTop:19,paddingBottom:Math.max(t.bottom+20,48)}}>
    {children}
  </ScrollView>;
}

export function Group({title='',footer='',children}) {
  const t=useTheme();
  return <View style={{gap:9,marginBottom:21}}>
    {!!title&&<Label accessibilityRole="header" style={{fontSize:14,color:t.muted}}>{title}</Label>}
    {children}
    {!!footer&&<Label style={{fontSize:14,lineHeight:21,color:t.muted}}>{footer}</Label>}
  </View>;
}

export function FormButton({label,icon=undefined,onPress,disabled=false,primary=false,destructive=false}) {
  const t=useTheme();
  if (destructive) return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={{minHeight:46,justifyContent:'center',alignItems:'center'}}>
    <Label style={{color:t.dark?'#f7b5a3':'#a1322a'}}>{label}</Label>
  </Pressable>;
  if (primary||!icon) return <Action title={label} primary={primary} disabled={disabled} onPress={onPress}/>;
  return <Row icon={icon} label={label} onPress={onPress} disabled={disabled}/>;
}

export function FormText({title='',text,large=false}) {
  const t=useTheme();
  return <View style={{gap:4}}>
    {!!title&&<Label style={large?{fontFamily:t.serif,fontSize:34}:{fontWeight:'600'}}>{title}</Label>}
    <Label style={{fontSize:15,lineHeight:23,color:large||!title?t.ink:t.muted}}>{text}</Label>
  </View>;
}

export function DeckPicker({items,more=[],value,onChange}) {
  const t=useTheme();
  const row=adding=>([id,count])=><Pressable key={id} accessibilityRole="radio" accessibilityState={{checked:id===value}}
    style={styles.choice} onPress={()=>onChange(id)}>
    <Label style={{flex:1}}>{id||'全部词库'}</Label>
    <Label style={{fontSize:14,color:t.muted}}>{count} 词</Label>
    {adding||id===value?<Glyph name={adding?'plus':'checkmark'} color={t.accent} size={18}/>:<View style={{width:18}}/>}
  </Pressable>;
  return <>
    <View style={{marginBottom:10}}>{items.map(row(false))}</View>
    {more.length>0&&<Group title="内置词库">{more.map(row(true))}</Group>}
  </>;
}

export function DeckRemover({decks,onRemove}) {
  const [open,setOpen]=useState(false);
  return <>
    <Row icon="trash" label="移除词库" onPress={()=>setOpen(!open)}/>
    {open&&decks.map(([name])=><Row key={name} label={name} onPress={()=>onRemove(name)}/>)}
  </>;
}

export function DeckInput({value,onChange,books}) {
  const t=useTheme();
  const [open,setOpen]=useState(false);
  return <>
    <TextInput accessibilityLabel="导入到词库" value={value} onChangeText={onChange}
      autoCorrect={false} autoCapitalize="none" style={[styles.field,{color:t.ink,fontFamily:t.body,backgroundColor:t.soft}]}/>
    {books.length>0&&<Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)}
      style={{minHeight:44,justifyContent:'center'}}>
      <Label style={{color:t.accent}}>{open?'收起已有词库':'选取已有词库'}</Label>
    </Pressable>}
    {open&&<DeckPicker items={books} value={value} onChange={name=>{onChange(name);setOpen(false);}}/>}
  </>;
}

export function GoalInput({value,onChange,presets}) {
  const t=useTheme();
  return <>
    <TextInput accessibilityLabel="每天最多学习的新词数" value={value} keyboardType="number-pad"
      onChangeText={v=>onChange(v.replace(/[^0-9]/g,'').slice(0,3))}
      style={[styles.field,{color:t.ink,fontFamily:t.body,backgroundColor:t.soft}]}/>
    <View style={{flexDirection:'row',justifyContent:'space-between',gap:6}}>
      {presets.map(n=><Pressable key={n} onPress={()=>onChange(String(n))} accessibilityRole="button"
        accessibilityState={{selected:Number(value)===n}} style={[styles.goal,{backgroundColor:Number(value)===n?t.accent:t.soft}]}>
        <Label style={{color:Number(value)===n?t.buttonInk:t.ink}}>{n}</Label>
      </Pressable>)}
    </View>
  </>;
}

const styles=StyleSheet.create({
  choice:{flexDirection:'row',alignItems:'center',gap:12,minHeight:60},
  field:{borderRadius:16,fontSize:17,minHeight:46,paddingHorizontal:15,paddingVertical:12},
  goal:{flex:1,minHeight:46,borderRadius:17,alignItems:'center',justifyContent:'center'},
});
