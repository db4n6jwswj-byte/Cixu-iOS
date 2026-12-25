import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Image} from 'expo-image';
import {alarm, IconButton, Label, useTheme} from './ui';

const things={choice:require('../assets/studio-book.webp'),pairs:require('../assets/studio-pairs.webp'),
  listen:require('../assets/studio-disc.webp'),shadow:require('../assets/studio-mic.webp')};
// The sign for the vowel of "the", as thick as the other objects.
function Schwa({size,dark}) {
  const side=dark?'#8a6413':'#b87d0c', s=size/112;
  return <View style={{width:size,height:size}}>
    {[6,5,4,3,2,1,0].map(depth=><Label key={depth} allowFontScaling={false} style={[styles.sign,{fontSize:60*s,lineHeight:76*s,top:22*s,
      color:depth?side:'#ffc13d',transform:[{translateX:depth*.8*s},{translateY:depth*s},{rotate:'-8deg'}]}]}>/ə/</Label>)}
  </View>;
}
/** The object that stands for an exercise. */
export function Thing({mode,size=52,style=undefined}) {
  const {dark}=useTheme();
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={style}>
    {things[mode]?<Image source={things[mode]} accessible={false} contentFit="contain" transition={0} style={{width:size,height:size}}/>:
      mode==='phonetic'?<Schwa size={size} dark={dark}/>:null}
  </View>;
}

// What every exercise has at its top: the way out, and where one is.
export function RoomBar({title,onClose,label='结束练习',thing=''}) {
  const t=useTheme();
  return <View style={[styles.toolbar,{paddingTop:Math.max(t.top,8)}]}>
    <IconButton glass label={label} name="xmark" onPress={onClose}/>
    <Label numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" style={styles.counter}>{title}</Label>
    <View style={{width:44}}>{thing?<Thing mode={thing} style={styles.thing}/>:null}</View>
  </View>;
}

/** What went wrong in a panel. The page behind it could not show it. */
export function SheetError({text}) {
  const t=useTheme();
  return text?<Label accessibilityRole="alert" style={{color:alarm(t),marginHorizontal:20,marginBottom:12,textAlign:'center'}}>{text}</Label>:null;
}
/** The top of a panel full of pictures. */
export function SheetBar({title,onClose,error=''}) {
  return <><View style={styles.sheet}>
    <IconButton name="xmark" label="关闭" onPress={onClose} size={18}/>
    <Label accessibilityRole="header" style={styles.heading}>{title}</Label>
    <View style={{width:44}}/>
  </View><SheetError text={error}/></>;
}

const styles=StyleSheet.create({
  toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',width:'100%',alignSelf:'center',maxWidth:620,paddingHorizontal:24,paddingBottom:6},
  thing:{position:'absolute',left:-4,top:-26},
  sign:{position:'absolute',left:0,right:0,textAlign:'center',fontFamily:'Georgia',fontWeight:'700'},
  sheet:{flexDirection:'row',alignItems:'center',paddingHorizontal:14,paddingTop:14,minHeight:62},
  heading:{flex:1,textAlign:'center',fontSize:20,fontWeight:'600'},
  counter:{fontSize:17,fontWeight:'600',fontVariant:['tabular-nums'],flexShrink:1},
});
