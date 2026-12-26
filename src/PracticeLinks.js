import React,{useEffect,useRef} from 'react';
import {Animated,Easing,Platform,Pressable,View,StyleSheet,useWindowDimensions} from 'react-native';
import {Label,pressedText} from './ui';
import {Print} from './PracticeMark';

// The same ink marks reappear on the postcard, record and open book.
// The actions belong to the filtered list. A tap captures that exact list.
function Inline({t,index,title,action,label,iconOnly=false}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label}
    style={({pressed})=>[s.link,iconOnly&&{width:44,justifyContent:'center'},pressed&&pressedText]} onPress={action}>
    <Print index={index} size={22} color={t.accent}/>
    {!iconOnly&&<Label maxFontSizeMultiplier={index===0?1.35:undefined} style={[s.text,{color:t.accent}]}>{title}</Label>}
  </Pressable>;
}
export function TodayLink({t,onDaily,short=false,iconOnly=false}) {
  const {width,fontScale}=useWindowDimensions();
  const compact=width/fontScale<300;
  return <Inline t={t} index={0} title={compact||short?'随手刷':'今日随手刷'} iconOnly={iconOnly} label="今日随手刷" action={()=>onDaily()}/>;
}
// The spines carry the fraction of this deck left after filtering.
// One shared animation for the whole shelf, independent of the recycled rows.
function Shelf({t,amount,total}){
  const fraction=Math.min(1,amount/Math.max(1,total));
  const visible=useRef(new Animated.Value(fraction)).current;
  useEffect(()=>{
    if(t.lessMotion){visible.setValue(fraction);return;}
    const effect=Animated.timing(visible,{toValue:fraction,duration:190,easing:Easing.out(Easing.quad),useNativeDriver:Platform.OS!=='web'});
    effect.start();
    return ()=>effect.stop();
  },[visible,fraction,t.lessMotion]);
  return <View style={s.shelf} pointerEvents="none" accessible={false}>
    {[11,15,13,10,14].map((height,i)=><Animated.View key={i} style={{height,width:3,backgroundColor:t.accent,
      opacity:visible.interpolate({inputRange:[i/5,(i+1)/5],outputRange:[.23,1],extrapolate:'clamp'})}}>
      <View style={{marginTop:3,height:2,backgroundColor:t.paper,opacity:.6}}/>
    </Animated.View>)}
  </View>;
}
export function LibraryLinks({t,cards,onDrill,total=cards.length}) {
  const {width,fontScale}=useWindowDimensions();
  if(!cards.length)return null;
  const tight=(width-42)/fontScale<322;
  const themed=t.scene?.action;
  const context=cards.some(card=>!!(card.example||card.examples?.length||card.inNotebook||card.id?.startsWith('book-')));
  return <View style={[s.line,{columnGap:tight||themed?10:19}]}>
    <View style={s.count} accessible accessibilityLabel={cards.length===total?total+' 词':'已筛选 '+cards.length+' 词，本词库共 '+total+' 词'}>
      {!tight&&!themed&&<Shelf {...{t,total}} amount={cards.length}/>}
      <Label style={{fontSize:13,color:t.muted,fontVariant:['tabular-nums'],fontWeight:'500'}}>{cards.length.toLocaleString()} 词</Label>
    </View>
    <View style={s.space}/>
    {context&&<Inline t={t} index={2} title={tight||themed?'选词':'语境选词'} label="用筛选结果练语境选词"
      action={()=>onDrill('context',cards)}/>}
    <Inline t={t} index={4} title={tight||themed?'听写':'听音拼写'} label="用筛选结果练听音拼写"
      action={()=>onDrill('dictation',cards)}/>
    {themed&&<Inline t={t} index={{radio:5,press:3,stars:1}[t.scene.id]} title={{radio:'电台',press:'排字',stars:'连星'}[t.scene.id]}
      label={'用筛选结果打开'+t.scene.title} action={()=>onDrill(t.scene.id,cards)}/>}
  </View>;
}
const s=StyleSheet.create({
  count:{flexDirection:'row',alignItems:'center',gap:6},
  shelf:{flexDirection:'row',alignItems:'flex-end',gap:1.5},
  link:{minHeight:44,flexDirection:'row',alignItems:'center',gap:6},
  line:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',minHeight:45},
  space:{flex:1},text:{fontSize:14,fontWeight:'500'},
});
