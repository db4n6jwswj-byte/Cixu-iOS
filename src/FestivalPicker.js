import React,{useState} from 'react';
import {Animated,Platform,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import Svg,{Circle,Path,G} from 'react-native-svg';
import {FestivalScene} from './Festival';
import {festivals} from './festivalPolicy';
import {IconButton,Label,useTheme,feedback,pressedText} from './ui';

const wishes={
  spring:['迎春','reunion','团圆','The longest journey ends at a familiar door.','漫长的归途，止于一扇熟悉的门。'],
  dragon:['竞渡','rhythm','节奏','A dozen paddles find a single rhythm.','十余支桨，落在同一个节拍上。'],
  moon:['望月','reflection','倒影','The wind breaks the moon into a thousand pieces.','风把水中的月亮吹成千片。'],
  christmas:['冬信','glow','微光','One bright window turns a house into a welcome.','一扇亮起的窗，仿佛在说欢迎回家。'],
};
function Emblem({id,c,ink}) {
  if(id==='spring')return <View style={[s.seal,{backgroundColor:c}]}><Text style={{fontSize:19,fontWeight:'700',color:ink}}>春</Text></View>;
  return <Svg width="39" height="39" viewBox="0 0 40 40" accessible={false}>
    {id==='dragon'?<G stroke={c} strokeWidth={3} strokeLinecap="round" fill="none">
      <Path d="M3 17Q11 8 20 17T37 17M3 24Q11 15 20 24T37 24M8 31Q13 25 20 31T33 31"/>
    </G>:id==='moon'?<G><Circle cx={20} cy={20} r={16} fill={c} opacity={.16}/>
      <Path d="M28 5A17 17 0 1 0 35 28A16 16 0 0 1 28 5" fill={c}/></G>:
      <Path d="M20 1L24 14L36 6L29 18L40 21L28 25L34 36L23 29L20 40L16 28L5 35L12 24L0 20L12 17L6 6L17 14Z" fill={c}/>}
  </Svg>;
}
export function FestivalImprint({t,learn,goal,due,onPress,shortDate,open,setFlip}) {
  const {id,subtitle}=t.festival;
  const words=wishes[id];
  return <Pressable accessibilityRole="button" accessibilityLabel={open?'收起节日小笺':'查看今天的统计'}
    accessibilityHint="长按拆开节日小笺" delayLongPress={520}
    onPress={()=>open?setFlip(''):onPress()} onLongPress={()=>{feedback('familiar');setFlip(open?'':id);}}
    style={({pressed})=>[{marginBottom:9},pressed&&pressedText]}>
    <View style={{flexDirection:'row',alignItems:'center',gap:10,flexWrap:'wrap'}}>
      <Emblem id={id} c={t.accent} ink={t.buttonInk}/>
      <View style={{flexGrow:1}}>
        <Label style={{color:t.accent,letterSpacing:2,fontWeight:'700',fontSize:16}}>{open?words[1]+' · '+words[2]:subtitle}</Label>
        <Label style={[s.small,{color:t.muted}]}>{open?words[0]+'小笺':t.season===id?shortDate+'　'+t.festival.title:t.festival.title+'特刊'}</Label>
      </View>
      {!open&&<View style={{alignItems:'flex-end'}}>
        <Label style={[s.small,{color:t.ink,fontWeight:'600'}]}>新词 {learn} / {goal}</Label>
        <Label style={[s.small,{color:t.muted}]}>待复习 {due}</Label>
      </View>}
    </View>
    {open&&<View style={{paddingTop:12}}>
      <Label style={{fontFamily:t.serif,fontSize:20,lineHeight:26}}>{words[3]}</Label>
      <Label style={[s.small,{color:t.muted}]}>{words[4]}</Label>
    </View>}
  </Pressable>;
}
// The imprint, paper cut, tide, moon phase and envelope each use a different silhouette.
export function FestivalAction({title,onPress}) {
  const t=useTheme();
  const shape=t.festival.id;
  const tint=t.buttonInk;
  const motion=React.useRef(new Animated.Value(0)).current;
  function press(down) {
    if(t.lessMotion)return;
    Animated.spring(motion,{toValue:down?1:0,stiffness:370,damping:24,mass:.65,useNativeDriver:Platform.OS!=='web'}).start();
  }
  const corner={spring:5,moon:30,christmas:8,dragon:4}[shape];
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
    onPressIn={()=>press(true)} onPressOut={()=>press(false)}>
    <Animated.View style={{backgroundColor:t.accent,borderRadius:corner,overflow:'hidden',minHeight:55,
      borderTopRightRadius:shape==='dragon'?32:corner,borderBottomLeftRadius:shape==='dragon'?32:corner,
      paddingHorizontal:50,paddingVertical:13,justifyContent:'center',alignItems:'center',
      transform:[{scale:motion.interpolate({inputRange:[0,1],outputRange:[1,.974]})}]}}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 344 55" preserveAspectRatio="none" accessible={false}>
          {shape==='spring'?<G stroke={tint} strokeWidth={1.35} fill="none" opacity={.8}>
            <Path d="M31 6H14V18H6V40H14V49H31M26 19L36 28 26 37 16 28Z M26 24L30 28 26 32 22 28Z"/>
            <Path d="M313 6H330V18H338V40H330V49H313M318 19L328 28 318 37 308 28Z M318 24L322 28 318 32 314 28Z"/>
          </G>:shape==='dragon'?<G stroke={tint} strokeWidth={1.6} fill="none" opacity={.75}>
            <Path d="M-10 17C13 18 26 5 39 14S20 34 28 18M0 25Q14 25 23 20M312 33Q330 28 337 20M297 48Q319 50 347 29M314 48Q342 44 349 36"/>
          </G>:shape==='moon'?<G fill={tint}>
            <Circle cx={26} cy={28} r={7}/><Circle cx={45} cy={28} r={2} opacity={.6}/>
            <Path d="M313 19A9 9 0 1 1 312 36A10 10 0 0 0 313 19"/><Circle cx={295} cy={28} r={2} opacity={.6}/>
          </G>:<G stroke={tint} strokeWidth={1.6} fill="none" opacity={.84}>
            <Path d="M14 19H39V36H14ZM14 19L26.5 29 39 19"/>
            <Path d="M316 16V38M306 27H326M309 20L323 34M309 34L323 20M312 18L316 21 320 18M312 36L316 33 320 36"/>
          </G>}
        </Svg>
      </View>
      <Label style={{color:tint,fontSize:17,letterSpacing:shape==='spring'?1.8:.35,fontWeight:'700',textAlign:'center'}}>{title}</Label>
    </Animated.View>
  </Pressable>;
}
export function FestivalPicker({onClose}) {
  const t=useTheme();
  const {width,fontScale}=useWindowDimensions();
  const stacked=width<350||fontScale>1.2;
  const tap=id=>{feedback('detent');t.setFestival(id);};
  return <View style={{flex:1}}>
    <View style={s.bar}>
      <IconButton name="chevron.left" label="返回" onPress={onClose} size={18}/>
      <Label accessibilityRole="header" style={{fontWeight:'600',fontSize:18}}>节日外观</Label>
      <View style={{width:44}}/>
    </View>
    <ScrollView contentContainerStyle={{paddingHorizontal:21,paddingBottom:t.bottom+32,maxWidth:650,width:'100%',alignSelf:'center'}}>
      <View style={{flexDirection:'row',flexWrap:'wrap',columnGap:24}}>
        {[['auto','随节日自动切换'],['off','常规外观']].map(([id,title])=>{
          const active=t.festivalMode===id;
          return <Pressable key={id} accessibilityRole="radio" accessibilityState={{checked:active}} onPress={()=>tap(id)}
            style={({pressed})=>[s.option,pressed&&pressedText]}>
            <Label style={{fontSize:16,color:active?t.accent:t.muted,fontWeight:active?'700':'400'}}>{active?'✓  ':''}{title}</Label>
          </Pressable>;
        })}
      </View>
      <Label style={[s.small,{color:t.muted,marginBottom:18}]}>
        {t.festivalMode==='auto'?'节日期间自动切换，节后恢复壁纸。点选下方画作可常驻使用。':'点一幅画可常驻使用，选「常规外观」恢复壁纸。'}
      </Label>
      {festivals.map(f=>{
        const active=t.festivalMode===f.id;
        const c=f[t.dark?'dark':'light'];
        return <Pressable accessibilityRole="radio" accessibilityLabel={f.title} accessibilityState={{checked:active}} key={f.id} onPress={()=>tap(f.id)}
          style={({pressed})=>[s.item,{flexDirection:stacked?'column':'row'},pressed&&pressedText]}>
          <View pointerEvents="none" style={{width:stacked?'100%':'42%',aspectRatio:1.5,overflow:'hidden',borderRadius:9,backgroundColor:c.paper}}>
            <FestivalScene id={f.id} dark={t.dark} preview/>
          </View>
          <View style={stacked?null:{flex:1}}>
            <Label style={{fontWeight:'700',fontSize:17,color:c.accent,letterSpacing:.5}}>{f.title+' · '+f.subtitle+(active?' ✓':'')}</Label>
            <Label style={[s.small,{color:t.muted,marginTop:5}]}>{f.detail}</Label>
          </View>
        </Pressable>;
      })}
      <Label style={[s.small,{color:t.muted}]}>农历节期按香港天文台公历与农历对照表校订。以设备本地日期为准。</Label>
    </ScrollView>
  </View>;
}
const s=StyleSheet.create({
  bar:{paddingHorizontal:10,paddingTop:12,minHeight:62,alignItems:'center',flexDirection:'row',justifyContent:'space-between'},
  option:{minHeight:48,justifyContent:'center'},
  small:{fontSize:14,lineHeight:21},item:{gap:14,marginBottom:26},
  seal:{alignItems:'center',justifyContent:'center',height:35,width:35,borderRadius:5,transform:[{rotate:'-6deg'}]},
});
