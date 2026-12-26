import React from 'react';
import {Platform,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Wash} from './GlassField';
import {Glyph,Label,feedback,pressedText,useTheme} from './ui';
import Svg,{Circle,Defs,G,LinearGradient,Path,Stop} from 'react-native-svg';
import {StarArt} from './StarRoom';
import {PressArt} from './PressRoom';
import {StillArt} from './StillArt';
import {scenes,scenePalette} from './sceneCatalog';
import {VerdantiaArt} from './VerdantiaArt';

// Full-bleed plates share the paper edge but not a template. Keep the radio
// selection and preview as siblings, so trying a room never sets the theme.
const ruled=Array.from({length:78},(_,i)=>'M'+(i*4+5)+' 0v'+(i%5===0?10:4)).join('');
const stars=Array.from({length:62},(_,i)=>'M'+(i*79%319)+' '+((i*i*13+i*7)%136)+'h'+(i%6===0?1.6:.7)).join('');
const grain=Array.from({length:210},(_,i)=>'M'+((i*61)%320)+' '+((i*i*13+i*7)%204)+'h'+(i%7===0?2:.7)).join('');
const song=Platform.OS==='ios'?'Songti SC':'serif';
const mono=Platform.OS==='ios'?'Menlo':'monospace';
function Folio({f,ink,active}){
  return <View style={[s.action,{minHeight:20}]}>
    {active&&<Glyph name="checkmark" size={15} color={ink} weight="bold"/>}
    <Label maxFontSizeMultiplier={1.3} style={[s.index,{color:ink,fontFamily:active?undefined:mono}]}>{active?'使用中':f.code}</Label>
  </View>;
}
function Preview({f,play,color,style}){
  return <Pressable onPress={()=>play(f.id)} accessibilityRole="button" accessibilityLabel={'体验'+f.title}
    style={({pressed})=>[s.action,s.preview,style,pressed&&pressedText]}>
    <Label maxFontSizeMultiplier={1.35} style={{fontSize:16,fontWeight:'700',letterSpacing:1,color}}>体验</Label>
    <Glyph name="arrow.right" size={18} color={color} weight="bold"/>
  </Pressable>;
}
function Record({dark}){
  const key='groove'+React.useId().replace(/[^a-z0-9]/gi,'');
  const label=dark?'#FFB55B':'#FF7234';
  return <Svg width="100%" height="100%" viewBox="-112 -112 224 224">
    <Defs>
      <LinearGradient id={key} x1="0%" y1="100%" x2="100%" y2="0%">
        {['#151628','#393144','#161625','#0E0F1C','#464254','#171727'].map((c,i)=>
          <Stop key={i} offset={[0,.22,.39,.61,.77,1][i]} stopColor={c}/>)}
      </LinearGradient>
    </Defs>
    <Circle r={111} fill={'url(#'+key+')'}/>
    <G fill="none" stroke="#FFF6D7">
      {Array.from({length:28},(_,i)=><Circle key={i} r={43+i*2.36} strokeWidth={i%7===0?.87:.42} opacity={i%7===0?.42:.2}/>)}
      <Circle r={110} strokeWidth={1.2} opacity={.58}/>
      <Circle r={77} strokeWidth={1.2} opacity={.32} strokeDasharray={[65,45,28,80,45,97]}/>
    </G>
    <Path d="M0 0L-96 -52A109 109 0 0 1 -60 -91ZM0 0L96 52A109 109 0 0 1 60 91Z" fill="#FFDAA9" opacity={.078}/>
    <Circle r={39} fill={label}/>
    <Path d="M-38 0A38 38 0 0 1 38 0Z" fill="#FFF1BA"/>
    <Path d="M-36 4h72M-35 9h70M-34 14h68M-31 19h62" stroke="#C03522" strokeWidth={3}/>
    <G fill="#211C29">
      <Path d="M-15 -23h12v3h-8v3h6v3h-6v6h-4ZM0 -23h4l4 6 4-6h4v15h-4v-9l-4 6-4-6v9H0Z"/>
      <Circle r={4.2}/>
    </G>
  </Svg>;
}
function Broadcast({f,dark,active,play,large}){
  const ink=dark?'#FFF0C7':'#331a17';
  return <>
    <View pointerEvents="none" style={{overflow:'hidden',paddingLeft:23,paddingTop:24,paddingBottom:62,minHeight:226}}>
      <Wash angle={118} colors={dark?['#722635','#B2361C','#F07829']:['#FFE29B','#FFA249','#EC4B21']}/>
      <View style={{position:'absolute',width:'68%',aspectRatio:1,left:'54%',top:-9,transform:[{rotate:'12deg'}]}}>
        <Record dark={dark}/>
      </View>
      <View style={{width:'48%',gap:9}}>
        <Folio {...{f,ink,active}}/>
        <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
          style={{fontSize:large?42:35,color:ink,letterSpacing:-1.2,fontWeight:'900'}}>{f.title}</Label>
        <Label style={{color:ink,fontSize:14,lineHeight:21,fontWeight:'500'}}>{f.detail}</Label>
      </View>
      <View style={{height:13,position:'absolute',bottom:0,left:0,right:0}}>
        <Svg width="100%" height="100%" viewBox="0 0 320 13" preserveAspectRatio="none">
          <Path d={ruled} stroke={ink} strokeWidth={1} opacity={.78}/>
          <Path d="M47 0h10l-5 9Z" fill={ink}/>
        </Svg>
      </View>
    </View>
    <Preview {...{f,play}} color={ink} style={{left:23,bottom:15}}/>
  </>;
}
function Observatory({f,dark,active,play,large}){
  const sky=dark?'#0B1134':'#213A79';
  return <>
    <View pointerEvents="none" style={{overflow:'hidden',backgroundColor:sky}}>
      <View style={[StyleSheet.absoluteFill,{bottom:'31%'}]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 136" preserveAspectRatio="none">
          <Path d={stars} stroke="#E3F0FF" strokeWidth={.85} opacity={.64}/>
          <G fill="none" stroke="#C4DCF9" strokeWidth={.65} opacity={.24}>
            {[24,36,53,60,90,104,120,128,173,192,220,233].map((r,i)=>
              <Circle key={r} r={r} cx={257} cy={141} strokeDasharray={[r*.62,r*.25,r*.43,r*.17]} transform={'rotate('+(i*39)+' 257 141)'}/>)}
          </G>
          <Path d="M38 60L92 29 41 61Z" fill="#FFE4B5" opacity={.8}/>
        </Svg>
      </View>
      <View style={{paddingHorizontal:23,paddingTop:20}}>
        <Folio {...{f,active}} ink="#FFE1A4"/>
        <Label adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.25}
          style={{color:'#FFFCED',textAlign:'center',fontFamily:song,letterSpacing:6,fontWeight:'700',fontSize:large?35:30,marginTop:18}}>{f.title}</Label>
        <Label style={{marginTop:8,alignSelf:'center',textAlign:'center',fontSize:14,lineHeight:21,color:'#DEE8FF',maxWidth:250}}>{f.detail}</Label>
      </View>
      <View style={{width:'100%',aspectRatio:2.5}}>
        <StarArt dark={dark} progress={.68}/>
        <Wash colors={[sky,sky+'00']} locations={[0,.39]}/>
      </View>
    </View>
    <Preview {...{f,play}} color="#FFE1A4" style={{right:21,top:8}}/>
  </>;
}
function PrintShop({f,dark,active,play,large}){
  const c=scenePalette(f,dark);
  const ink=dark?'#FFA08B':'#A02E19';
  const size=large?43:34;
  return <>
    <View pointerEvents="none" style={{backgroundColor:c.paper,overflow:'hidden'}}>
      <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 320 204" preserveAspectRatio="none">
          <Path d={grain} stroke={c.ink} opacity={.18} strokeWidth={.75}/>
          <Path d="M0 0h320v3H0ZM11 6h298v1H11Z" fill={ink}/>
          <Path d="M70 18v120m3-120v120" fill="none" stroke={ink} opacity={.46} strokeWidth={.75}/>
          <Path d="M292 19v14m-7-7h14M9 146h14m-7-7v14" stroke={ink} opacity={.82} strokeWidth={1}/>
        </Svg>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',paddingTop:21,paddingBottom:8}}>
        <View style={{width:'22%',alignItems:'center'}}>
          <Label maxFontSizeMultiplier={1.12} style={{fontFamily:song,color:ink,fontSize:size,lineHeight:size+3,fontWeight:'900'}}>{Array.from(f.title).join('\n')}</Label>
        </View>
        <View style={{flex:1}}>
          <View style={{paddingLeft:20}}><Folio {...{f,active}} ink={ink}/></View>
          <View style={{width:'115%',aspectRatio:320/134,marginTop:4,marginLeft:'-6%'}}>
            <PressArt dark={dark} transparent compact progress={.73}/>
          </View>
        </View>
      </View>
      <Label style={{fontSize:14,lineHeight:22,color:c.ink,paddingLeft:23,paddingRight:99,paddingBottom:25,paddingTop:6}}>{f.detail}</Label>
    </View>
    <Preview {...{f,play}} color={ink} style={{right:21,bottom:22}}/>
  </>;
}
function VerdantiaCover({f,dark,active,play}){
  const {paper,ink,muted,accent}=scenePalette(f,dark);
  return <>
    <View pointerEvents="none" style={{backgroundColor:paper,paddingBottom:21}}>
      <View style={{aspectRatio:1.62,width:'100%'}}>
        <VerdantiaArt dark={dark}/>
        <Wash colors={[paper+'00',paper+'38',paper]} locations={[.68,.8,1]}/>
      </View>
      <View style={{paddingHorizontal:24,marginTop:-22}}>
        <View style={[s.action,{columnGap:14}]}>
          <Label maxFontSizeMultiplier={1.2} style={{color:ink,fontFamily:song,fontWeight:'700',fontSize:30,letterSpacing:3}}>绿茵地</Label>
          <Folio {...{f,active}} ink={accent}/>
        </View>
        <Label style={[s.note,{color:muted,paddingRight:78,paddingTop:8}]}>{f.detail}</Label>
      </View>
    </View>
    <Preview {...{f,play}} color={accent} style={{right:22,bottom:20}}/>
  </>;
}
const plates={verdantia:VerdantiaCover,radio:Broadcast,stars:Observatory,press:PrintShop};
function InteractiveSpread({dark,apply,play}){
  const t=useTheme();
  const {width}=useWindowDimensions();
  return <View>
    <Label style={[s.note,{color:t.muted,marginBottom:17}]}>点画面设为首页，点「体验」单独试玩。练习不改变复习计划。</Label>
    <View style={{marginHorizontal:-22}}>
      {scenes.filter(f=>f.action||f.walk).map(f=>{
        const Plate=plates[f.id],active=t.scene?.id===f.id;
        return <View key={f.id}>
          <Pressable accessibilityLabel={'使用'+f.title} accessibilityRole="radio" accessibilityState={{checked:active}}
            onPress={()=>apply(f.id)} style={({pressed})=>[StyleSheet.absoluteFill,{zIndex:1},pressed&&{backgroundColor:'#00000016'}]}/>
          <Plate {...{f,dark,active,play}} large={width>=414}/>
        </View>;
      })}
    </View>
  </View>;
}
const annotations={
  cape:[['headland','海岬'],['beacon','航标灯'],['horizon','地平线'],['ripple','涟漪'],['coastline','海岸线'],['shimmer','微光闪烁']],
  folio:[['frond','蕨叶'],['venation','叶脉分布'],['umbel','伞形花序'],['botanical','植物学的'],['specimen','标本'],['pinnate','羽状的']]
};
// Half a page or a thin strip can remain between the toolbar and the word.
// Never reserve height for the captions or move the actions below them.
function Annotation({id,dark}){
  const cape=id==='cape',items=annotations[id];
  const d=new Date(),[word,gloss]=items[(d.getDate()-1)%items.length];
  const ink=cape?(dark?'#FFEBC5':'#12394E'):(dark?'#CCF4ED':'#164778');
  const serial=String(d.getMonth()+1).padStart(2,'0')+' · '+String(d.getDate()).padStart(2,'0');
  return <View style={{position:'absolute',left:'6%',width:'28%',top:cape?'19%':'30%'}}>
    {cape?<Svg width={52} height={14} viewBox="0 0 52 14">
      <Path d="M0 2q6 -3 12 0t12 0t12 0t12 0M0 7q6 -3 12 0t12 0t12 0t12 0M0 12q6 -3 12 0t12 0t12 0t12 0"
        stroke={ink} strokeWidth={.88} fill="none" opacity={.73}/>
    </Svg>:<Label style={{fontFamily:mono,fontSize:11,letterSpacing:.8,color:ink}}>{'No. '+serial}</Label>}
    <Label numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.12} style={{fontFamily:Platform.OS==='ios'?'Georgia':'serif',
      fontSize:cape?20:22,fontStyle:cape?'normal':'italic',color:ink,marginTop:5}}>{word}</Label>
    <Label numberOfLines={1} maxFontSizeMultiplier={1.15} style={{fontSize:13,color:ink,letterSpacing:1.8,marginTop:3}}>{gloss}</Label>
  </View>;
}
export function SceneHero({mini}){
  const t=useTheme(),f=t.scene;
  const {width,fontScale}=useWindowDimensions();
  const [height,setHeight]=React.useState(0);
  const w=Math.min(width,660);
  const frame=height>0?320*height/w:mini?118:175;
  const caption=!mini&&width>=365&&height>=169&&frame>=133&&fontScale<=1.16;
  return <View pointerEvents="none" style={[s.hero,{width:w}]}>
    <View onLayout={e=>setHeight(e.nativeEvent.layout.height)}
      style={{width:'100%',height:'100%',maxHeight:w/(mini?2.55:1.67),overflow:'hidden'}}>
      <StillArt id={f.id} dark={t.dark} frame={frame} home/>
      <Wash colors={[t.paper,t.paper+'00',t.paper+'00',t.paper]} locations={[0,.16,.78,1]}/>
      {caption&&<>
        <Wash angle={90} colors={[t.paper+'DB',t.paper+'7A',t.paper+'00']} locations={[0,.22,.37]}/>
        <Annotation id={f.id} dark={t.dark}/>
      </>}
    </View>
  </View>;
}
const tabs=[['play','互动'],['quiet','静景'],['festival','节日']];
export function GalleryTabs({tab,change}){
  const t=useTheme();
  return <View style={s.tabs} accessibilityRole="tablist">
    {tabs.map(([key,title])=>{
      const active=tab===key;
      return <Pressable key={key} accessibilityLabel={title} accessibilityRole="tab" aria-selected={active} accessibilityState={{selected:active}}
        onPress={()=>{if(!active){feedback('select');change(key);}}} style={({pressed})=>[s.tab,pressed&&pressedText]}>
        <Label style={{fontWeight:active?'800':'500',fontSize:17,color:active?t.accent:t.muted}}>{title}</Label>
        {active&&<View pointerEvents="none" style={{position:'absolute',bottom:2}}>
            <Svg width={40} height={6} viewBox="0 0 40 6"><Path fill={t.accent} d="M0 2h3v2H0zM6 2h11V0h6v2h11v2H23v2h-6V4H6zM37 2h3v2h-3z"/></Svg>
        </View>}
      </Pressable>;
    })}
  </View>;
}
function QuietCover({f,dark,active}){
  const cape=f.id==='cape';
  const c=scenePalette(f,dark);
  const title=cape?c.ink:'#DEF7FD';
  return <View pointerEvents="none" style={{overflow:'hidden',backgroundColor:cape?c.paper:dark?'#11233E':'#123869'}}>
    {cape?<View style={{paddingHorizontal:24,paddingTop:22}}>
      <View style={s.row}>
        <Label style={{color:title,fontSize:29,fontWeight:'800',letterSpacing:2}}>{f.title}</Label>
        <Folio f={f} ink={c.accent} active={active}/>
      </View>
      <Label style={[s.note,{color:c.muted,marginTop:8}]}>{f.detail}</Label>
    </View>:null}
    <View style={{width:'100%',aspectRatio:cape?320/145:320/164}}>
      <StillArt id={f.id} dark={dark} frame={cape?145:164}/>
      {cape?<Wash colors={[c.paper,c.paper+'00']} locations={[0,.22]}/>:<>
        <Wash angle={90} colors={['#102747BD','#12335C99','#10345700']} locations={[0,.25,.48]}/>
        <View style={{position:'absolute',left:23,top:'26%',gap:10}}>
          <Folio {...{f,active}} ink="#BEECEE"/>
          <Label maxFontSizeMultiplier={1.13} style={{fontFamily:song,fontWeight:'700',fontSize:29,letterSpacing:5,color:title,lineHeight:36}}>
            {'蓝晒\n植物志'}
          </Label>
        </View>
        <Wash colors={[dark?'#11233E00':'#12386900',dark?'#11233E':'#123869']} locations={[.77,1]}/>
      </>}
    </View>
    {!cape&&<Label style={[s.note,{color:'#D1EBFA',paddingHorizontal:23,paddingTop:2,paddingBottom:22}]}>{f.detail}</Label>}
  </View>;
}
export function SceneGallery({dark,quiet,apply,play}){
  const t=useTheme();
  if(!quiet)return <InteractiveSpread {...{dark,apply,play}}/>;
  return <View>
    <Label style={[s.note,{color:t.muted,marginBottom:18}]}>
      只换风景和配色，保留熟悉的学习操作。
    </Label>
    <View style={{marginHorizontal:-22}}>
      {scenes.filter(f=>!f.action&&!f.walk).map(f=>{
        const active=t.scene?.id===f.id;
        return <Pressable key={f.id} accessibilityLabel={'使用'+f.title} accessibilityRole="radio"
          accessibilityHint={f.detail} accessibilityState={{checked:active}} onPress={()=>apply(f.id)}
          style={({pressed})=>pressed&&pressedText}>
          <QuietCover {...{f,dark,active}}/>
        </Pressable>;
      })}
    </View>
  </View>;
}
const s=StyleSheet.create({
  hero:{flex:1,minHeight:0,justifyContent:'center',alignSelf:'center',width:'100%'},
  tabs:{flexDirection:'row',marginTop:2,marginBottom:8},
  tab:{flex:1,alignItems:'center',justifyContent:'center',minHeight:46},
  preview:{position:'absolute',minHeight:44,minWidth:63,zIndex:2,justifyContent:'center'},
  index:{fontSize:12,fontWeight:'600',letterSpacing:1.6},
  action:{flexDirection:'row',alignItems:'center',gap:5},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'},
  note:{fontSize:14,lineHeight:21}
});
