import React from 'react';
import {StyleSheet,Text,View} from 'react-native';
import {Image} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import Svg,{Path} from 'react-native-svg';
import {feedback} from './feedback';
import {Appear,Tile} from './ui';
import {wallpapers} from './wallpapers';

function IcePreview({dark}) {
  return <LinearGradient style={StyleSheet.absoluteFill} start={{x:0,y:0}} end={{x:.85,y:1}}
    locations={[0,.39,.46,.48,.54,1]} colors={dark?
      ['#355781','#3476b5','#9ceaff','#4773ac','#304861','#1d2736']:
      ['#deefff','#86cdf9','#f5ffff','#79baff','#d4e9ff','#ebf1f8']}/>;
}

export function WallpaperPicker({t}) {
  return <View collapsable={false} style={{width:'100%'}}>
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="背景">
      {wallpapers.map(({id,title,source})=>{
        const checked=id===t.wallpaper;
        return <Tile key={id} accessibilityRole="radio" accessibilityLabel={title+'背景'}
          aria-checked={checked} accessibilityState={{checked}} onPress={()=>{
            if (checked) return;
            feedback('select');
            t.setOption('wallpaper',id);
          }}
          style={styles.choice}>
          <View pointerEvents="none" style={styles.preview}>
            <View style={[styles.crop,{backgroundColor:t.soft}]}>
              {source?<Image source={source} contentFit="cover" accessible={false}
                enforceEarlyResizing allowDownscaling style={StyleSheet.absoluteFill}/>:<IcePreview dark={t.dark}/>}
            </View>
            <Appear shown={checked} style={StyleSheet.absoluteFill}>
              <Svg width="100%" height="100%" viewBox="0 0 48 56" preserveAspectRatio="none" accessible={false}>
                <Path fill={t.accent} d="M0 3h3V0h11v2H5v2H2v10H0z M48 3h-3V0H34v2h9v2h3v10h2z M0 53h3v3h11v-2H5v-2H2V42H0z M48 53h-3v3H34v-2h9v-2h3V42h2z"/>
              </Svg>
            </Appear>
          </View>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.5} adjustsFontSizeToFit
            style={[styles.name,{fontFamily:t.body,fontWeight:checked?'600':'400',color:checked?t.accent:t.muted}]}>
            {title}
          </Text>
        </Tile>;
      })}
    </View>
    {t.reduceGlass&&<Text style={{fontSize:13,color:t.muted,marginTop:8,textAlign:'center'}}>
      已开启降低透明度，背景暂时隐藏
    </Text>}
  </View>;
}

const styles=StyleSheet.create({
  row:{width:'100%',flexDirection:'row',justifyContent:'center'},
  choice:{flex:1,minWidth:44,minHeight:44,maxWidth:88,alignItems:'center',gap:3},
  preview:{width:'96%',maxWidth:67,aspectRatio:.85,padding:4},
  crop:{flex:1,borderRadius:8,borderCurve:'continuous',overflow:'hidden'},
  name:{fontSize:12,lineHeight:17},
});
