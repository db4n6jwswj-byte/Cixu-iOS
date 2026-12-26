import React,{useMemo} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import sheet from '../widgets/DeskPixels.json';
import {useTheme} from './ui';

// The preview and the WidgetKit target use identical 28 × 28 artwork.
function paths(sprite){
  const colors={};
  sprite.forEach((row,y)=>{
    for(let x=0;x<row.length;){
      const start=x,c=row[x++];
      while(row[x]===c)x++;
      if(c!=='.')colors[c]=(colors[c]||'')+'M'+start+' '+y+'h'+(x-start)+'v1H'+start+'Z';
    }
  });
  return Object.entries(colors);
}
export function DeskSprite({name,size}){
  const shapes=useMemo(()=>paths(sheet.sprites[name]),[name]);
  return <Svg width={size} height={size} viewBox="0 0 28 28" accessible={false}>
    {shapes.map(([id,d])=><Path key={id} fill={'#'+sheet.colors[id]} d={d}/>)}
  </Svg>;
}

export function DeskPreview({day,mail,medium,narrow}){
  const {dark}=useTheme();
  const paper=mail?(dark?'#38282f':'#fff0d9'):(dark?'#173033':'#e3f5e6');
  const color=dark?'#f4f5f4':'#242e36';
  const tint=mail?(dark?'#ffbf9b':'#993d2c'):(dark?'#99e8c2':'#10644f');
  const left=day.learn+day.due,done=day.learned+day.reviewed;
  const title=mail?'今日随手刷':left?'今日待办':'今日已练';
  const count=mail?day.brush:left||done;
  const stage=!done?0:!left?3:done>=left?2:1;
  const name=mail?(day.brush?'mail':'empty'):'plant'+stage;
  const rows=mail?[['全部',day.brush],['没记牢',day.missed]]:[['学新词',day.learn],['复习',day.due]];
  const caption=mail?(!count?'先去学几个词':day.missed?'没记牢 '+day.missed+' 词':'轻点随手刷'):
    '新词 '+day.learn+'   复习 '+day.due;
  const summary=<View style={{minWidth:0,flexShrink:1}}>
    <Text style={{fontSize:narrow?11:13,color,opacity:.8}} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
    <Text style={[s.number,{color:tint,fontSize:narrow?27:32}]} numberOfLines={1} adjustsFontSizeToFit>{count}</Text>
  </View>;
  return <View accessible accessibilityLabel={title+' '+count+'，'+caption} style={[s.card,
    {backgroundColor:paper,padding:narrow?12:16},medium?s.wide:s.small]}>
    {medium?<><DeskSprite name={name} size={narrow?56:84}/>{summary}
      <View style={{minWidth:narrow?95:121,gap:15}}>
        {rows.map(([label,n])=><View key={label} style={s.row}>
          <Text style={{color,fontSize:14}}>{label}</Text>
          <Text style={{color:tint,fontWeight:'600',fontSize:16,fontVariant:['tabular-nums']}}>{n}{n?' ›':''}</Text>
        </View>)}
      </View>
    </>:<>
      <View style={[s.row,{flex:1}]}>{summary}<DeskSprite name={name} size={narrow?42:56}/></View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:narrow?11:13,color,fontWeight:'500'}}>{caption}</Text>
    </>}
  </View>;
}
const s=StyleSheet.create({
  number:{fontVariant:['tabular-nums'],fontWeight:'700',marginTop:4},
  card:{borderRadius:24,justifyContent:'space-between'},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:2},
  wide:{minHeight:136,flexDirection:'row',alignItems:'center',gap:6},
  small:{flex:1,aspectRatio:1,gap:6,maxWidth:190},
});
