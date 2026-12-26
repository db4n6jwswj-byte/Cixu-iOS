import React,{memo,useEffect,useMemo,useRef} from 'react';
import {Animated,Easing,Platform,StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {Image} from 'expo-image';
import {particlesFor,pixelField,filmLayout} from './particleMotion';
import films from './festivalFilms';

const strips={
  skiff:require('../assets/festivals/live/skiff.png'),
  wisp:require('../assets/festivals/live/wisp.png'),
  leaf:require('../assets/festivals/live/leaf.png'),
  butterfly:require('../assets/festivals/live/butterfly.png'),
  bat:require('../assets/festivals/live/bat.png'),
  plane:require('../assets/festivals/live/plane.png'),
  balloon:require('../assets/festivals/live/balloon.png'),
  satellite:require('../assets/festivals/live/satellite.png'),
  lantern:require('../assets/festivals/live/lantern.png'),
  comet:require('../assets/festivals/live/comet.png'),
  fox:require('../assets/festivals/live/fox.png'),
  carp:require('../assets/festivals/live/carp.png'),
  fly:require('../assets/festivals/live/fly.png'),
  lotus:require('../assets/festivals/live/lotus.png'),
  blossom:require('../assets/festivals/live/blossom.png'),
};

// Static pixel clusters. Each colour is one path, regardless of the number
// of sparks in a firework or lights on a branch.
const sprites={
  mist:['..ww.','...w.','..ww.','.ww..','.w...','..w..','..ww.'],
  rain:['..q','..q','.q.','.q.','q..'],
  sprig:['..gww','gggg.','rgg..','r....'],
  streak:['......qw','....qww.','..qqw...','.qq.....','q.......'],
  swallow:['w......w','.w....w.','..wwww..','...ww...'],
  heart:['.pp.pp.','pwwpppp','pwppppp','.ppppp.','..ppp..','...p...'],
  wick:['.w.','gwg','.g.','.a.','...','.g.','.a.'],
  petal:['..ppa','.pwwp','pggp.','ap...'],
  spray:['.w....w...','..q...ww..','....w..q..','...ww...ww','....q....q'],
  wake:['...qq...wwwww.....','wwwww.wwwwwwwwwwqq','.......qq..qq.....'],
  foam:['....w.....w...w','..w..w..ww.....','....qw...www..q','ww...wwwwwwwwq.','...qqqq....q...'],
  bloom:['..w..','.gwg.','wgarw','.rgr.','..g..'],
  ripple:['...gg.....gg...','www...wwwww..ww','....gg...gg....'],
  light:['..g..','..w..','gwwwg','..w..','..g..'],
  glint:['...w...','...w...','..qwq..','wwwwwww','..qwq..','...w...','...w...'],
  snow:['..w..','.qwq.','wwwww','.qwq.','..w..'],
  frost:['.w.','www','.q.'],
  paw:['....ss.','ss...w.','.w.....'],
  breath:['..w....','.www...','wwwww.w','.ww..ww'],
  flash:['....g....','.g..w..g.','..gwwwg..','..wwwww..','gwwwwwwwg','..wwwww..','..gwwwg..','.g..w..g.','....g....'],
};

function pattern(width,height,draw) {
  const rows=Array.from({length:height},()=>Array(width).fill('.'));
  draw((x,y,c)=>{
    const a=Math.round(x),b=Math.round(y);
    if(a>=0&&a<width&&b>=0&&b<height)rows[b][a]=c;
  });
  return rows.map(row=>row.join(''));
}

// Different rings light in sequence. Leave an opening at the top of
// the largest burst, just below the handset's book selector.
/** @type {[string, number, number, number, number, number][]} */
const bursts=[
  ['rays',19,19,8,8,12],['crown',35,29,15,8,16],['embers',35,29,16,8,16],['ring',17,17,7,7,10],
];
for(const [kind,width,height,radius,origin,spokes] of bursts){
  sprites[kind]=pattern(width,height,put=>{
    for(let i=0;i<spokes;i++){
      const angle=i*Math.PI*2/spokes+.09;
      const length=radius*(i%2?.81:1);
      const end=kind==='embers';
      for(const t of (end?[.94,1]:[.57,.74,.88,1])){
        const x=(width-1)/2+Math.cos(angle)*length*t;
        const y=origin+Math.sin(angle)*length*t+radius*.18*t*t;
        put(x,y,t===1?'w':i%3?'g':'a');
        if(t===1&&!end)put(x,y+1,'a');
      }
    }
  });
}

sprites.flurry=pattern(56,42,put=>{
  for(const [x,y] of [[4,17],[13,3],[23,36],[31,12],[39,28],[48,7],[52,40],[15,25]])put(x,y,'w');
});

sprites.star=pattern(15,15,put=>{
  for(let i=-7;i<=7;i++) {
    const c=Math.abs(i)>5?'g':'w';
    put(i+7,7,c);put(7,i+7,c);
    if(Math.abs(i)<=3) {
      put(7+i,7+i,'w');put(7+i,7-i,'w');
      put(6,7+i,'w');put(8,7+i,'w');
    }
  }
});

// Match the four strings painted in festivals/winter.js. Alternate lamps
// along each string so no two neighbours flash at the same time.
for(const [index,kind] of ['bulbsA','bulbsB'].entries()){
  sprites[kind]=pattern(33,39,put=>{
    for(let i=0;i<4;i++) {
      const w=5+3*i;
      for(let x=-w+4*index;x<=w;x+=8) {
        const y=67+i*11+Math.round(Math.sin((x/w+1)*1.6)*3+x*.18)-66;
        for(let k=-2;k<=2;k++){
          const c=Math.abs(k)<2?'w':i%2?'g':'q';
          put(x+16+k,y,c);put(x+16,y+k,c);
        }
      }
    }
  });
}

function compile(rows) {
  const paths={};
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      const key=row[x];
      if(key!=='.')paths[key]=(paths[key]||'')+'M'+x+' '+y+'h1v1h-1z';
    }
  });
  return {viewBox:'0 0 '+rows[0].length+' '+rows.length,paths:Object.entries(paths)};
}
const compiled=Object.fromEntries(Object.entries(sprites).map(([key,rows])=>[key,compile(rows)]));
const colors=dark=>({w:'#fffef5',s:dark?'#274673':'#6387ae',g:dark?'#ffdf6e':'#ffb930',a:dark?'#ff9153':'#ed5c2c',
  p:dark?'#ff7278':'#bd2a4a',r:dark?'#ffb43d':'#bc681c',q:dark?'#8bfbf8':'#80def4'});

function Detail({kind,dark}) {
  const {viewBox,paths}=compiled[kind];
  const palette=colors(dark);
  return <Svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="none" focusable={false}>
    {paths.map(([key,d])=><Path key={key} fill={palette[key]} d={d}/>)}
  </Svg>;
}

function motionStyle(clock,inputRange,{width,height,frames}) {
  // Only wrapper opacity and translations animate. Neither React nor the
  // SVG renderer needs to redraw the clusters while they move.
  const opacity=clock.interpolate({inputRange,outputRange:frames.map(f=>f.opacity)});
  /** @type {any[]} */
  const transform=[
    {translateX:pixelField(clock,frames,'x')},{translateY:pixelField(clock,frames,'y')},
  ];
  return {width,height,opacity,transform};
}

function actorStyle(clock,inputRange,{kind,frames,width,height,count}){
  function field(key,suffix=''){
    return clock.interpolate({inputRange,outputRange:frames.map(f=>suffix?f[key]+suffix:f[key])});
  }
  // Move the entire clipped view smoothly, but advance the poses by
  // discrete cells. There is no image source swap or per-frame JS work.
  /** @type {any[]} */
  const transform=[{translateX:field('x')},{translateY:field('y')}];
  if(frames.some(f=>f.angle!==0))transform.push({rotate:field('angle','deg')});
  const shift=pixelField(clock,frames.map(f=>({u:-f.cell*width})),'u');
  return {kind,box:{width,height,opacity:field('opacity'),transform},
    strip:{width:width*count,height,transform:[{translateX:shift}]}};
}

// Only the little patches of paint that change are animated. The mask is
// local to the image, under the reading wash and behind foreground snow.
function Film({id,dark,top,clock}){
  const {width,height}=useWindowDimensions();
  const clips=useMemo(()=>(films[id]?.[dark?1:0]||[]).map(clip=>{
    const {box,sheet,frames}=filmLayout(clip,{width,height},top);
    return {source:clip.source,box,strip:{...sheet,transform:[
      {translateX:pixelField(clock,frames,'x')},{translateY:pixelField(clock,frames,'y')},
    ]}};
  }),[clock,id,dark,top,width,height]);
  return <>{clips.map(({box,strip,source},i)=>
    <View key={id+i} pointerEvents="none" style={[styles.sprite,styles.mask,box]}>
      <Animated.View style={[styles.sprite,strip]}>
        <Image source={source} transition={0} contentFit="fill" cachePolicy="disk"
          allowDownscaling={false} accessible={false} style={StyleSheet.absoluteFill}/>
      </Animated.View>
    </View>)}</>;
}
export const FestivalFilm=memo(Film);

function Particles({id,dark,top,active=true,clock}) {
  const {width,height,fontScale}=useWindowDimensions();
  const paused=useRef(0);
  const plan=useMemo(()=>{
    const spec=particlesFor(id,{width,height,fontScale},top);
    if (!spec) return null;
    return {ms:spec.ms,actors:spec.actors.map(a=>actorStyle(clock,spec.inputRange,a)),
      tracks:[...spec.tracks,...spec.near].map(track=>({
      kind:track.kind,style:motionStyle(clock,spec.inputRange,track),
    }))};
  },[clock,id,width,height,fontScale,top]);

  useEffect(()=>{
    if (!plan||!active) return;
    // Keep the last frame when covered. No swapping the background print
    // or animating behind a search, another tab, a sheet, or the lock screen.
    let cancelled=false;
    const timing=duration=>Animated.timing(clock,{
      toValue:1,duration,easing:Easing.linear,
      useNativeDriver:Platform.OS!=='web',isInteraction:false,
    });
    let running;
    function repeat(){
      if(cancelled)return;
      clock.setValue(0);
      running=Animated.loop(timing(plan.ms));
      running.start();
    }
    const from=paused.current;
    if(from>0&&from<1){
      running=timing(Math.max(1,Math.round((1-from)*plan.ms)));
      running.start(({finished})=>{if(finished)repeat();});
    }else repeat();
    return ()=>{
      cancelled=true;
      running.stop();
      clock.stopAnimation(value=>{paused.current=value;});
    };
  },[clock,plan,active]);

  if (!plan) return null;
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={styles.layer}>
    {plan.actors.map(({kind,box,strip},index)=>
      <Animated.View key={kind+index} style={[styles.sprite,styles.mask,box]}>
        <Animated.View style={[styles.sprite,strip]}>
          <Image source={strips[kind]} transition={0} contentFit="fill" accessible={false}
            allowDownscaling={false} style={StyleSheet.absoluteFill}/>
        </Animated.View>
      </Animated.View>)}
    {plan.tracks.map(({kind,style},index)=>
      <Animated.View key={index} style={[styles.sprite,style]}>
        <Detail kind={kind} dark={dark}/>
      </Animated.View>)}
  </View>;
}
const styles=StyleSheet.create({
  layer:{...StyleSheet.absoluteFill,overflow:'hidden'},
  mask:{overflow:'hidden'},
  sprite:{position:'absolute',left:0,top:0},
});
export const FestivalParticles=memo(Particles);
