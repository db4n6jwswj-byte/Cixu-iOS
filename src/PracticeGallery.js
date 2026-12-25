import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {SvgXml} from 'react-native-svg';
import {Label, pressedText, useTheme} from './ui';
import {SheetBar, Thing} from './Room';
import {roomColors} from './roomColors';
import {PixelSurface} from './PixelSurface';
import {Wash} from './GlassField';
import {Fading} from './Fading';
import {PressArt, RecordArt, StarArt} from './roomArt';
import {VerdantiaArt} from './VerdantiaArt';
import {plateAt, plates, pressPlate} from './postcardArt';
import {feedback} from './feedback';
import {ranges, sources} from './practice';

// Paper by day and by night, then the ink on it.
const papers={
  match:[['#33509e','#33509e'],['#0b1134','#0b1134'],'#fffced','#fffced'],
  letters:[['#fbf3df','#f5dfb4'],['#2b2d37','#3b3236'],'#243641','#fff0ce'],
  radio:[['#ffe3a0','#ffa64f','#f0582b'],['#6b2433','#a83a22','#dd6a28'],'#3a1a14','#fff0c7'],
};
const inkOf=(mode,dark)=>papers[mode][dark?3:2];

// The whole picture is the button.
function Card({title,detail,disabled,onPress,style=undefined,children}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={detail} accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
    style={({pressed})=>[styles.card,style,pressed&&{opacity:.82,transform:[{scale:.985}]},disabled&&{opacity:.5}]}>
    <View pointerEvents="none" style={styles.fill}>{children}</View>
  </Pressable>;
}
function Name({title,detail,ink,small=false}) {
  return <View style={{gap:small?4:7}}>
    <Label maxFontSizeMultiplier={1.25} numberOfLines={1} adjustsFontSizeToFit style={{fontSize:small?20:32,fontWeight:'700',color:ink}}>{title}</Label>
    <Label maxFontSizeMultiplier={1.25} style={{fontSize:16,lineHeight:22,color:ink,opacity:.8}}>{detail}</Label>
  </View>;
}

function Match({dark,...name}) {
  const [sky]=papers.match[dark?1:0];
  return <View style={[styles.fill,{backgroundColor:sky}]}>
    <View style={{position:'absolute',left:0,right:0,bottom:0,aspectRatio:2.39}}>
      <StarArt dark={dark} progress={.68}/>
      <Wash colors={[sky,sky+'00']} locations={[0,.42]}/>
    </View>
    <View style={styles.name}><Name {...name} ink={inkOf('match',dark)}/></View>
  </View>;
}
function Letters({dark,...name}) {
  return <View style={styles.fill}>
    <Wash angle={120} colors={papers.letters[dark?1:0]}/>
    <View style={{position:'absolute',right:'-13%',bottom:4,width:'74%',aspectRatio:2.39}}><PressArt dark={dark} progress={.73}/></View>
    <View style={[styles.name,{width:'52%'}]}><Name {...name} ink={inkOf('letters',dark)}/></View>
  </View>;
}
function Radio({dark,...name}) {
  return <View style={styles.fill}>
    <Wash angle={118} colors={papers.radio[dark?1:0]}/>
    <View style={{position:'absolute',width:'62%',aspectRatio:1,left:'54%',top:-12,transform:[{rotate:'12deg'}]}}><RecordArt dark={dark}/></View>
    <View style={[styles.name,{width:'56%'}]}><Name {...name} ink={inkOf('radio',dark)}/></View>
  </View>;
}
function Walk({dark,...name}) {
  const shade=dark?'#0d2430':'#0b3a33';
  return <View style={styles.fill}>
    <VerdantiaArt dark={dark}/>
    <Wash colors={[shade+'00',shade+'b8',shade+'f0']} locations={[.38,.72,1]}/>
    <View style={[styles.name,{position:'absolute',bottom:0,left:0,right:0}]}><Name {...name} ink="#fffff0"/></View>
  </View>;
}
function Days({dark,...name}) {
  const xml=useMemo(()=>pressPlate(plateAt(Date.now(),0,plates.length),dark),[dark]);
  return <View style={[styles.fill,{backgroundColor:dark?'#303d4b':'#fffaf0'}]}>
    <View style={{position:'absolute',left:0,right:0,bottom:0,aspectRatio:360/190}}><SvgXml xml={xml} width="100%" height="100%"/></View>
    <View style={styles.small}><Name small {...name} ink={dark?'#fffaed':'#202e36'}/></View>
  </View>;
}
function Still({mode,dark,...name}) {
  const {high,low,ink}=roomColors(mode,dark);
  return <View style={styles.fill}>
    <Wash angle={150} colors={[high,low]}/>
    <Thing mode={mode} size={112} style={styles.object}/>
    <View style={styles.small}><Name small {...name} ink={ink}/></View>
  </View>;
}

const wide={match:Match,letters:Letters,radio:Radio,walk:Walk};
const rows=/** @type {const} */ ([
  [['match','连词义','把单词和意思连起来']],
  [['choice','选词填空','句子里少了哪个词'],['pairs','搭配补全','常用搭配少了哪个词']],
  [['letters','排字母','看意思，拼出单词']],
  [['listen','听音拼写','听一遍，写下来'],['phonetic','看音标拼写','只看音标，写出单词']],
  [['radio','听单词','单词和例句连着放']],
  [['days','随手刷','翻一翻今天的词卡'],['shadow','跟读','听一句，跟着说一遍']],
  [['walk','漫游绿茵地','在五处街景里读十五个词']],
]);

/** The exercises beside the plan, each behind a picture of it. */
export function PracticeGallery({state,onPractice,busy,frame}) {
  const t=useTheme();
  const {width}=useWindowDimensions();
  const found=useMemo(()=>sources(state),[state]);
  const [range,setRange]=useState(()=>['today','learned'].find(id=>found[id].length>=5)||'all');
  const items=ranges(found);
  const room=Math.min(width,620)-2*edge;
  return <View style={styles.fill}>
    <SheetBar title={frame.title} onClose={frame.onClose} error={frame.error}/>
    <Fading top={14} style={styles.fill}><ScrollView style={styles.fill} contentContainerStyle={[styles.content,{paddingBottom:t.bottom+24}]} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}>
      {items.length>1?<View style={styles.ranges} accessibilityRole="radiogroup" accessibilityLabel="练哪些词">
        {items.map(([id,label,count])=>{
          const chosen=id===range;
          return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={label+'，'+count} accessibilityState={{checked:chosen}}
            onPress={()=>{if (!chosen) {feedback('select');setRange(id);}}} style={({pressed})=>[styles.range,pressed&&pressedText]}>
            {chosen?<PixelSurface t={t} tone="action" compact flat/>:null}
            <Label maxFontSizeMultiplier={1.2} numberOfLines={1} style={{fontSize:16,color:chosen?t.buttonInk:t.muted}}>{label}</Label>
          </Pressable>;
        })}
      </View>:null}
      {rows.map(row=><View key={row[0][0]} style={styles.row}>
        {row.map(([mode,title,detail])=>{
          const Art=wide[mode]||(mode==='days'?Days:Still);
          const height=mode==='match'?room*.42+62:wide[mode]?room*(mode==='walk'?.52:.43):Math.max(174,room*.42);
          return <Card key={mode} {...{title,detail}} disabled={busy||!items.length} onPress={()=>onPractice(mode,found[range])} style={{flex:1,height}}>
            <Art {...{mode,title,detail}} dark={t.dark}/>
          </Card>;
        })}
      </View>)}
      <Label style={{fontSize:14,color:t.muted,textAlign:'center',marginTop:4}}>练习不影响复习安排</Label>
    </ScrollView></Fading>
  </View>;
}

const edge=16;
const styles=StyleSheet.create({
  fill:{flex:1},
  content:{paddingHorizontal:edge,gap:12,width:'100%',maxWidth:620,alignSelf:'center'},
  ranges:{flexDirection:'row',flexWrap:'wrap',marginLeft:-2},
  range:{minHeight:44,paddingHorizontal:14,alignItems:'center',justifyContent:'center'},
  row:{flexDirection:'row',gap:12},
  card:{borderRadius:22,borderCurve:'continuous',overflow:'hidden'},
  name:{paddingHorizontal:20,paddingVertical:18},
  small:{paddingHorizontal:15,paddingVertical:14},
  object:{position:'absolute',right:-4,bottom:-8},
});
