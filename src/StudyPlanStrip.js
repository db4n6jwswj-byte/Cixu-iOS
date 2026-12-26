import React from 'react';
import {Pressable,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {Label,feedback} from './ui';

// A 160-column landscape. Each ridge is sampled in whole pixel steps.
function ridge(points){
  let d='M0 36',j=1;
  for(let x=0;x<160;x++){
    if(x>points[j][0])j++;
    const [a,y]=points[j-1],[b,z]=points[j];
    d+='V'+Math.round(y+(x-a)*(z-y)/(b-a))+'h1';
  }
  return d+'V36Z';
}
const ridges=[
  ridge([[0,28],[16,21],[25,23],[46,13],[51,15],[60,11],[82,21],[110,6],[132,21],[146,15],[160,23]]),
  ridge([[0,21],[21,29],[44,20],[69,27],[82,16],[100,26],[129,12],[153,24],[160,20]]),
  ridge([[0,31],[11,27],[43,35],[58,30],[80,34],[104,28],[119,29],[143,20],[160,26]])];
const pines=[[2,30],[9,28],[14,28],[31,32],[48,33],[60,31],[109,29],[124,28],[134,24],[139,24],[154,26],[159,26]]
  .map(([x,y])=>'M'+x+' '+y+'v-2h-2v-1h1v-2h1v-2h1v2h1v2h1v1h-2v2z').join('');
function Summit({t}){
  const sun=t.dark?'#ffd696':'#ed8544';
  return <View pointerEvents="none" accessible={false} style={{width:'100%',aspectRatio:160/36}}>
    <Svg width="100%" height="100%" viewBox="0 0 160 36">
      <Path fill={sun} d="M90 5h6v1h2v2h1v6h-1v2h-2v1h-6v-1h-2v-2h-1V8h1V6h2z"/>
      <Path fill={t.muted} opacity={.44} d="M1 14h12v1H1zM8 12h8v1H8zM58 5h14v1H58zM64 3h4v1h-4zM126 6h14v1h-14zM135 8h20v1h-20z"/>
      {ridges.map((d,i)=><Path key={i} d={d} fill={i===2?t.ink:t.accent} opacity={[.23,.54,.9][i]}/>)}
      <Path d={pines} fill={t.ink}/>
      <Path d="M109 7V0h1v7zM26 8h2v1h1v1h1V9h2V8h2v1h-2v1h-1v1h-3v-1h-1V9h-1zM35 4h2v1h2V4h2v1h-2v1h-2V5h-2z" fill={t.ink}/>
      <Path d="M110 0h7v1h-2v1h2v1h-7z" fill={sun}/>
      <Path d="M8 33h12v1H8zM68 34h7v1h-7zM128 30h7v1h-7z" fill={t.paper} opacity={.64}/>
    </Svg>
  </View>;
}

export function StudyPlanStrip({t,settings,onGoal,onLearning}){
  const {width,fontScale}=useWindowDimensions();
  const wideText=fontScale>1.32;
  const entries=[
    ['每日新词',settings.goal,'词',onGoal],
    ['每组词数',settings.groupSize??10,'词',()=>onLearning('groupSize')],
    ['保持率',Math.round((settings.retention??.9)*100),'%',()=>onLearning('retention')],
  ];
  return <View style={{width:'100%',paddingVertical:6}}>
    <Summit t={t}/>
    <View style={{flexDirection:wideText?'column':'row',paddingTop:6}}>
      {entries.map(([title,value,unit,go],i)=><Pressable key={title} accessibilityRole="button"
        accessibilityLabel={i===2?'目标记忆保持率':title} accessibilityValue={{text:value+unit}}
        onPress={()=>{feedback('select');go();}}
        style={({pressed})=>[{minHeight:52,paddingVertical:6,opacity:pressed?.62:1,transform:[{translateY:pressed?2:0}]},
          wideText?{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}:{flex:1,alignItems:'center'}]}>
        <Label style={{fontSize:width<360?13:14,color:t.muted}}>{title}</Label>
        <View style={{flexDirection:'row',alignItems:'baseline',gap:3}}>
          <Label style={{fontFamily:t.latin,fontWeight:'700',fontSize:width<360?26:31,color:t.ink,fontVariant:['tabular-nums']}}>{String(value)}</Label>
          <Label style={{fontSize:14,color:t.accent,fontWeight:'600'}}>{unit}</Label>
        </View>
      </Pressable>)}
    </View>
  </View>;
}
