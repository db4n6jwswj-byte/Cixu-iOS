const test = require('node:test');
const assert = require('node:assert/strict');
const {festivalFor, festivals, festivalsOn} = require('../src/festivalPolicy');
const {particlesFor} = require('../src/particleMotion');

test('festivals start and end on the local civil date, accounting for overlaps', ()=>{
  for (const [year,month,day,id,length] of [
    [2025,1,29,'spring',7], [2025,10,6,'moon',1],
    [2026,1,26,'laba',1], [2026,2,10,'kitchen',1], [2026,2,16,'eve',1],
    [2026,2,17,'spring',7], [2026,3,3,'lantern',1], [2026,4,5,'qingming',1],
    [2026,5,10,'mother',1], [2026,6,19,'dragon',1], [2026,6,21,'father',1],
    [2026,8,19,'qixi',1], [2026,9,25,'moon',1], [2026,10,1,'national',3],
    [2026,10,18,'double9',1], [2026,11,26,'thanks',1], [2026,12,22,'solstice',1],
    [2026,12,24,'christmas',2], [2026,12,31,'newyear',2], [2027,2,6,'spring',7],
    [2027,3,28,'easter',1], [2027,6,9,'dragon',1], [2027,9,15,'moon',1],
    [2028,5,28,'dragon',1], [2030,2,3,'spring',7], [2033,1,31,'spring',7],
    [2034,1,27,'laba',1], [2041,12,30,'laba',1], [2050,1,23,'spring',7],
  ]) {
    const at = i => new Date(year,month-1,day+i);
    assert.ok(!festivalsOn(at(0).getTime()-1).includes(id));
    for (let i=0; i<length; i++) {
      assert.equal(festivalFor(at(i)),id);
      assert.equal(festivalFor(at(i+1).getTime()-1),id);
    }
    assert.ok(!festivalsOn(at(length)).includes(id));
  }
  assert.equal(festivalFor(new Date(2028,5,27)),''); // Leap fifth month
  for (const bad of [null, {}, NaN, new Date(NaN)]) {
    assert.equal(festivalFor(bad),'');
    assert.deepEqual(festivalsOn(bad),[]);
  }
});

test('automatic selection prefers the traditional festival without hiding other matches', ()=>{
  for(const [year,month,day,...ids] of [
    [2024,2,14,'spring','valentine'], [2026,4,5,'qingming','easter'],
    [2031,10,1,'moon','national'], [2033,6,1,'dragon','children'],
    [2033,10,1,'double9','national'], [2041,9,10,'moon','teachers'],
  ]){
    const date=new Date(year,month-1,day,12);
    assert.deepEqual(festivalsOn(date),ids);
    assert.equal(festivalFor(date),ids[0]);
  }
});

test('complete offline calendar, including leap months and the two Laba dates in 2041', t=>{
  t.mock.method(Intl,'DateTimeFormat',function () {throw Error('no lunar calendar');});
  for(let year=2024;year<=2050;year++){
    const expected=Object.fromEntries(festivals.map(f=>[f.id,1]));
    Object.assign(expected,{spring:7,christmas:2,newyear:2,national:3});
    if(year===2041)expected.laba=2;
    if(year===2042)delete expected.laba;
    const tally={};
    for(let d=new Date(year,0,1);d.getFullYear()===year;d.setDate(d.getDate()+1)){
      for(const id of festivalsOn(d))tally[id]=(tally[id]||0)+1;
    }
    assert.deepEqual(tally,expected,String(year));
  }
});

test('system lunar dates are optional outside the almanac',t=>{
  const sample=new Date(2023,0,22);
  if(new Intl.DateTimeFormat('en-u-ca-chinese').resolvedOptions().calendar==='chinese'){
    assert.equal(festivalFor(sample),'spring');
    assert.equal(festivalFor(new Date(2023,0,21)),'eve');
  }
  t.mock.method(Intl,'DateTimeFormat',function () {throw Error('no lunar calendar');});
  assert.equal(festivalFor(sample),'');
  assert.equal(festivalFor(new Date(2023,11,25)),'christmas');
});

function luminance(hex) {
  const values = hex.slice(1).match(/../g).map(v=>Number.parseInt(v,16)/255);
  const [r,g,b] = values.map(v=>v<=0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4);
  return 0.2126*r+0.7152*g+0.0722*b;
}
function contrast(a,b) {
  const ratio=(luminance(a)+0.05)/(luminance(b)+0.05);
  return Math.max(ratio,1/ratio);
}
test('every festival has distinct artwork metadata and readable day and night palettes', ()=>{
  assert.equal(festivals.length,26);
  for(const key of ['id','title','subtitle','detail'])assert.equal(new Set(festivals.map(f=>f[key])).size,26);
  for (const f of festivals) {
    assert.ok(f.title && f.subtitle && f.detail);
    assert.equal([...f.subtitle].length,4);
    for (const p of [f.light,f.dark]) {
      for (const token of [p.paper,p.ink,p.muted,p.accent,p.buttonInk]) {
        assert.match(token,/^#[a-f\d]{6}$/i);
      }
      for (const token of [p.soft,p.subtle]) assert.match(token,/^#[a-f\d]{8}$/i);
      for (const text of [p.ink,p.muted,p.accent]) {
        assert.ok(contrast(p.paper,text)>=4.5, f.id+' on '+p.paper+' with '+text);
      }
      assert.ok(contrast(p.accent,p.buttonInk)>=4.5, f.id+' main action');
    }
  }
});

function loadJsx(file,mocks) {
  const fs = require('node:fs');
  const ts = require('typescript');
  const code = ts.transpileModule(fs.readFileSync(require.resolve('../src/'+file),'utf8'),{
    fileName:file+'.jsx',
    compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
  }).outputText;
  const out = {};
  new Function('require','exports',code)(name=>mocks[name]||require(name),out);
  return out;
}

test('each season has original day and night plates with crisp 6 x 6 pixels, reproducible from source',()=>{
  const fs=require('node:fs');
  const {PNG}=require('pngjs');
  const {render}=require('../scripts/render-festivals.cjs');
  const seen=new Set();
  for(const id of ['spring','river','moon','winter'])for(const dark of [false,true]){
    const name=id+(dark?'-night':'-day')+'.png';
    const image=PNG.sync.read(fs.readFileSync(require.resolve('../assets/festivals/'+name)));
    assert.equal(image.width,1200);
    assert.equal(image.height,2544);
    const original={
      'moon-day.png':'5719b5fc18d8084722ad1a4b7157cf68ab44442be64e66bad7cddba6eacd8e74',
      'moon-night.png':'effa11f3cef5cf7cf4c43d7f5ba437f84b51dbec331ec77dbd75b1b518f96f4d',
      'river-day.png':'c7186b8757c4b3d56f742b68cf04d30bc1595f008ee23e6cf46f3628d6368dd8',
      'river-night.png':'392bbe4e543a4cc9d81d3361bab33c567b8266cab575436e7e592964030c5418',
      'spring-day.png':'23f4667474a64fa56a2092ac6634e1408dd8daa60e0d6dae45f5342a0aa351d5',
      'spring-night.png':'eee474bbf0582782c931ab5c90c534476a898fd703c114ecec78fcb86e23dc5d',
      'winter-day.png':'67b17f47ef996c5ca969ec36a9c152a24669e9c9fe57483515f30e420bb5f078',
      'winter-night.png':'e26119f388ff8b226976ed4ad7962fd46eb0e87fc461bdc05e95a2dc8313ac24',
    };
    // The old dragon boat ended in a 12-row fade to the solid panel.
    // Lock the original subject and scenery above that transition.
    const preserved=(id==='river'?140:152)*6;
    const top=image.data.subarray(0,1200*preserved*4);
    assert.equal(require('node:crypto').createHash('sha256').update(top).digest('hex'),original[name]);
    for(let y=preserved;y<image.height;y+=6){
      const row=image.data.subarray(y*4800,(y+1)*4800);
      assert.ok(row.some((c,i)=>i%4!==3&&c>0),'empty foreground row '+name+' '+y);
    }
    assert.ok(PNG.sync.read(render(id,dark)).data.equals(image.data),name);
    const hash=require('node:crypto').createHash('sha256').update(image.data).digest('hex');
    assert.ok(!seen.has(hash));seen.add(hash);
    for(let y=0;y<image.height;y+=42)for(let x=0;x<image.width;x+=42){
      const sample=(dx,dy)=>image.data.readUInt32BE(((y+dy)*image.width+x+dx)*4);
      assert.equal(sample(0,0),sample(5,5));
    }
  }
});

test('scene, picker and quiet backgrounds use the correct image and stay aligned to the particle grid',()=>{
  const React=require('react');
  const {renderToStaticMarkup}=require('react-dom/server');
  const {sceneFrame}=require('../src/festivalFrame');
  const viewport={height:852,width:393,fontScale:1};
  const drawn=[];
  const mocks={'react-native':{Animated:{View:({children})=>children},StyleSheet:{absoluteFill:{}},View:({children})=>children,useWindowDimensions:()=>viewport},
    'expo-image':{Image:props=>{drawn.push(props);return null;}},
    './festivalPolicy':{festivals},'./festivalFrame':{sceneFrame},'./GlassField':{Wash:()=>null}};
  const plates=festivals.map(({id})=>({dragon:'river',christmas:'winter'})[id]||id);
  for(const key of plates)for(const mode of ['day','night']){
    const file=key+'-'+mode+'.png';
    mocks['../assets/festivals/'+file]=file;
    mocks['../assets/festivals/live/'+file]='live/'+file;
  }
  const {FestivalScene}=loadJsx('Festival',mocks);
  const draw=props=>renderToStaticMarkup(React.createElement(FestivalScene,props));
  draw({id:'bad'});assert.equal(drawn.length,0);
  for(const [i,{id}] of festivals.entries())for(const dark of [true,false])for(const props of [{},{preview:true},{quiet:true},{full:true},{live:true}]){
    draw({id,dark,top:59,...props});
    assert.equal(drawn.length,1,'one continuous image, including the foreground');
    const result=drawn.pop();
    assert.equal(result.source,(props.live&&['dragon','moon','christmas'].includes(id)?'live/':'')+plates[i]+(dark?'-night':'-day')+'.png');
    assert.equal(result.contentFit,props.full?'contain':props.preview?'cover':'fill');
    assert.equal(result.accessible,false);
  }
});

test('each particle path loops without a seam and stays clear of the toolbar and study controls', ()=>{
  const {sceneFrame}=require('../src/festivalFrame');
  const families={spring:['wick','flash','rays','crown','embers','petal'],
    dragon:['wake','spray','foam'],moon:['bloom','light','ripple'],christmas:['snow','star','bulbsA','bulbsB']};
  for (const [width,height,top,fontScale] of [
    [320,568,20,1],[375,667,20,1],[393,852,59,1],[430,932,59,1],
    [375,812,44,1.2],[393,852,0,1],[768,1024,24,1],
  ]) {
    const window={width,height,fontScale};
    const scene=sceneFrame(window,top);
    assert.ok(Math.abs(scene.y+scene.height-height)<.001);
    assert.ok(scene.x>=-.001&&scene.y>=0);
    assert.ok(Math.abs(scene.unitY*424-scene.height)<.001);
    const isPixel=value=>Math.abs(value-Math.round(value))<1e-8;
    for (const {id} of festivals) {
      const plan=particlesFor(id,window,top);
      // Winter has one extra static opacity track for alternating tree bulbs.
      assert.ok(plan.ms>=6000 && plan.tracks.length<=(id==='christmas'?11:10));
      const kinds=new Set(plan.tracks.map(t=>t.kind));
      assert.ok(kinds.size&&plan.tracks.length>=4,id+' active scene');
      for (const kind of families[id]||[]) assert.ok(kinds.has(kind),id+' '+kind+' '+width);
      assert.equal(plan.inputRange[0],0);
      assert.equal(plan.inputRange.at(-1),1);
      for (const track of plan.tracks) {
        const {frames}=track;
        assert.equal(frames.length,plan.inputRange.length);
        assert.deepEqual(frames[0],frames.at(-1));
        assert.ok(frames.some(f=>f.opacity===0));
        assert.ok(frames.some(f=>f.opacity>0));
        for (const f of frames) {
          assert.ok(Object.values(f).every(Number.isFinite));
          assert.ok(f.opacity>=0&&f.opacity<1);
          assert.ok(isPixel((f.x-scene.x)/scene.unit)&&isPixel((f.y-scene.y)/scene.unitY));
          if (!f.opacity) continue;
          assert.ok(f.y>top+48&&f.y+track.height<=scene.cutoff+.001,id+' vertical position');
          assert.ok(f.x>=0&&f.x+track.width<=width,id+' horizontal position');
        }
      }
    }
  }
  assert.equal(particlesFor('unknown',{width:390,height:800}),null);
  assert.equal(particlesFor('moon',{width:0,height:0}),null);
});

test('the living foreground has no painted duplicate, and every pose is complete and reproducible',()=>{
  const fs=require('node:fs'),{PNG}=require('pngjs');
  const {render}=require('../scripts/render-festivals.cjs');
  const strips=require('../scripts/render-actors.cjs');
  const {actors}=require('../src/festivalActors');
  const file=name=>fs.readFileSync(require.resolve('../assets/festivals/'+name+'.png'));
  for(const id of ['winter','moon','river'])for(const dark of [true,false]){
    const key=id+(dark?'-night':'-day');
    const live=PNG.sync.read(file('live/'+key)).data;
    const still=PNG.sync.read(file(key)).data;
    assert.ok(live.equals(PNG.sync.read(render(id,dark,6,true)).data));
    assert.ok(!still.equals(live));
    assert.ok(still.subarray(0,1200*912*4).equals(live.subarray(0,1200*912*4)));
  }
  for(const [kind,[w,h,count]] of Object.entries(actors)){
    const image=PNG.sync.read(file('live/'+kind));
    assert.equal(image.width,5*w*count);
    assert.equal(image.height,5*h);
    assert.ok(PNG.sync.read(strips.render(kind)).data.equals(image.data));
    for(let i=0;i<count;i++){
      let visible=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const alpha=image.data[4*(y*5*image.width+(w*i+x)*5)+3];
        if(alpha)visible++;
        if(x===0||x===w-1)assert.equal(alpha,0,kind+' guard pixels');
      }
      assert.ok(visible>10,kind+' frame '+i);
    }
  }
});

test('foreground loops, turns and lane limits keep moving when canvas size changes',()=>{
  const {sceneFrame}=require('../src/festivalFrame');
  for(const [width,height,top] of [[320,568,20],[393,852,59],[440,956,62],[768,1024,24]]){
    const screen={width,height},frame=sceneFrame(screen,top);
    for(const {id} of festivals){
      const {actors,near,inputRange}=particlesFor(id,screen,top);
      assert.ok(near.length>=2&&near.every(t=>t.frames.every(f=>f.y>frame.cutoff)));
      assert.ok(actors.length&&actors.length<=4);
      if(id==='moon')assert.equal(actors.filter(a=>a.kind==='lotus').length,3);
      for(const actor of actors){
        const {frames,kind,count}=actor;
        assert.equal(frames.length,inputRange.length);
        assert.equal(new Set(frames.map(f=>f.cell)).size,count);
        assert.ok(Math.max(...frames.map(f=>f.x))-Math.min(...frames.map(f=>f.x))>=frame.unit*10);
        assert.deepEqual(frames[0],{...frames.at(-1),angle:frames.at(-1).angle%360 || 0});
        for(const [i,f] of frames.entries()){
          assert.ok(f.opacity>=0&&f.opacity<=1&&f.y>frame.cutoff);
          if(kind==='fox'||kind==='lotus'){
            const centre=(f.y+actor.height/2-frame.y)/frame.unitY;
            assert.ok(centre>=349&&centre<=360);
          }
          if(!i)continue;
          const last=frames[i-1];
          assert.ok(Math.abs(f.angle-last.angle)<17,kind+' heading');
          if(f.opacity||last.opacity)assert.ok(Math.abs(f.x-last.x)<frame.unit*6,kind+' position');
        }
      }
    }
  }
});

test('pixel steps hold between ticks and sprite lights, splashes and petals match the scene',()=>{
  const {pixelField}=require('../src/particleMotion');
  const clock={interpolate:config=>config};
  const at=({inputRange,outputRange},t)=>{
    const i=inputRange.findIndex(x=>x>=t);
    if(i===0)return outputRange[0];
    if(i<0)return outputRange.at(-1);
    const u=(t-inputRange[i-1])/(inputRange[i]-inputRange[i-1]);
    return outputRange[i-1]+u*(outputRange[i]-outputRange[i-1]);
  };
  // 2x display, original canvas origin. Each flash follows the previous
  // one, and the two alternating tree light tracks share the painted tree.
  const scene=id=>particlesFor(id,{width:400,height:848,fontScale:1},0).tracks;
  const centre=({frames,width,height},i)=>[(frames[i].x+width/2-1)/2,(frames[i].y+height/2-1)/2];
  const first=track=>track.frames.findIndex(f=>f.opacity>0);
  const spring=scene('spring');
  const stages=['flash','rays','crown','embers'].map(kind=>first(spring.find(track=>track.kind===kind)));
  assert.equal(new Set(stages).size,4);
  assert.deepEqual(stages,[...stages].sort((a,b)=>a-b));
  const spray=scene('dragon').filter(t=>t.kind==='spray');
  assert.deepEqual(spray.map(track=>centre(track,first(track)-1)[0]),[38.5,60.5,82.5,104.5]);
  for(const track of spray)assert.ok(Math.max(...track.frames.map(f=>f.y))-Math.min(...track.frames.map(f=>f.y))>=12);
  const winter=scene('christmas');
  const star=winter.find(t=>t.kind==='star');
  assert.deepEqual(centre(star,0),[51,53]);
  assert.equal(typeof pixelField(clock,star.frames,'x'),'number');
  assert.notDeepEqual(winter.at(-2).frames,winter.at(-1).frames);
  const moon=scene('moon');
  for(const [i,track] of moon.entries()) {
    if(track.kind!=='bloom')continue;
    const ripple=moon[i+1];
    assert.equal(ripple.kind,'ripple');
    assert.equal(Math.max(...track.frames.map(f=>f.x)),Math.max(...ripple.frames.map(f=>f.x))+10);
    const positions=pixelField(clock,track.frames,'y');
    for(let k=0;k<track.frames.length-1;k++){
      assert.equal(at(positions,(k+.95)/(track.frames.length-1)),track.frames[k].y);
    }
  }
});

test('only visible home runs the single non-blocking native clock, stopped on cleanup', ()=>{
  const React=require('react');
  const {renderToStaticMarkup}=require('react-dom/server');
  const effects=[];
  const calls=[];
  const native={
    Animated:{
      Value:class {
        interpolate({inputRange,outputRange}) {
          assert.equal(inputRange.length,outputRange.length);
          return outputRange[0];
        }
        setValue(value) { assert.equal(value,0); }
        stopAnimation(cb) {cb(.375);}
      },
      loop:()=>({start:()=>calls.push('start'),stop:()=>calls.push('stop')}),
      timing:(_,config)=>{calls.push(config);},
      View:({children})=>children,
    },
    Platform:{OS:'ios'},Easing:{linear:x=>x},StyleSheet:{create:v=>v,absoluteFill:{}},
    View:({children})=>children,useWindowDimensions:()=>({width:393,height:852,fontScale:1}),
  };
  const live=Object.fromEntries(Object.keys(require('../src/festivalActors').actors)
    .map(name=>['../assets/festivals/live/'+name+'.png',name]));
  const layers=loadJsx('FestivalParticles',{
    './festivalFilms':{},
    ...live,'expo-image':{Image:()=>null},
    react:{...React,useEffect:fn=>effects.push(fn)},'react-native':native,
    'react-native-svg':{__esModule:true,default:'svg',Path:'path'},'./particleMotion':require('../src/particleMotion'),
  });
  const {FestivalBackground,FestivalMotionContext}=loadJsx('seasonal',{
    './sceneCatalog':require('../src/sceneCatalog'),
    'react-native':native,'./festivalPolicy':{festivals,festivalFor},'./festivalSelection':require('../src/festivalSelection'),'./preferences':{},
    './FestivalParticles':layers,'./Festival':{FestivalScene:()=>null},
  });
  function render(visible,home,settings={}) {
    const scene=React.createElement(FestivalBackground,{home,t:{top:59,festival:festivals[0],paper:'#efffff',...settings}});
    return renderToStaticMarkup(visible==null?scene:React.createElement(FestivalMotionContext.Provider,{value:visible},scene));
  }
  render(null,true);
  render(true,false);
  render(false,true);
  for (const option of ['lessMotion','reader','reduceGlass']) render(true,true,{[option]:true});
  for(const mount of effects.splice(0))assert.equal(mount(),undefined);
  assert.equal(calls.length,0);
  for (const festival of festivals) {
    render(true,true,{festival});
    assert.equal(effects.length,1);
    const stop=effects.pop()();
    const config=calls.shift();
    assert.equal(config.isInteraction,false);
    assert.equal(config.useNativeDriver,true);
    assert.equal(config.toValue,1);
    stop();
    assert.deepEqual(calls.splice(0),['start','stop']);
  }
});
test('gallery has a single home for every print, including both civil and lunar holidays',()=>{
  const {shelves,profiles}=require('../src/festivalEditions');
  const ids=shelves.flatMap(([,group])=>group);
  assert.equal(ids.length,26);
  assert.deepEqual(ids.sort(),festivals.map(f=>f.id).sort());
  assert.deepEqual(Object.keys(profiles).sort(),ids);
  assert.equal(new Set(Object.values(profiles)).size,7);
});
test('both rose canes run from the envelope into the tied bouquet',()=>{
  const {render}=require('../scripts/render-festivals.cjs');
  const {PNG}=require('pngjs');
  for(const dark of [true,false]){
    const {data,width}=PNG.sync.read(render('valentine',dark,1));
    // Blossoms can conceal a short part of a stem. The empty seam between
    // separate garlands used to have no green pixels for a much longer run.
    for(const start of [0,width-31]){
      let gap=0;
      for(let y=86;y<330;y++){
        let leaves=false;
        for(let x=start;x<start+31;x++){
          const i=(y*width+x)*4;
          if(data[i+1]>data[i]+2&&data[i+1]>data[i+2]-10)leaves=true;
        }
        gap=leaves?0:gap+1;
        assert.ok(gap<=24,'broken garland near '+start+','+y);
      }
    }
  }
});
function filmCatalog(){
  const file=require.resolve('../src/festivalFilms');
  const target={exports:{}};
  new Function('module','require',require('node:fs').readFileSync(file,'utf8'))(target,path=>require.resolve(path));
  return target.exports;
}
test('every festival animates the actual print, with matching day/night sheets, bounded textures and a closed loop',()=>{
  const {filmLayout}=require('../src/particleMotion');
  const {scripts}=require('../scripts/render-film.cjs');
  const catalog=filmCatalog();
  const ids=festivals.map(f=>f.id).sort();
  assert.deepEqual(Object.keys(catalog).sort(),ids);
  for(const id of ids)for(const mode of [0,1]){
    const clips=catalog[id][mode];
    assert.ok(clips.length&&clips.length===scripts[id].length);
    let pixels=0;
    for(const [j,clip] of clips.entries()){
      const {w,h,count,repeats,cols,source}=clip;
      const [cue,n,r]=scripts[id][j];
      assert.ok(source.endsWith(id+'-'+cue+(mode?'-night':'-day')+'.png'));
      assert.equal(count,n);assert.equal(repeats,r);
      const png=require('node:fs').readFileSync(source);
      const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
      const scale=width/(cols*w);
      assert.ok(Number.isInteger(scale)&&scale>=2);
      assert.equal(height,Math.ceil(count/cols)*h*scale);
      pixels+=width*height;
      for(const [sw,sh,top] of [[320,568,20],[393,852,59],[768,1024,24]]){
        const {frames,box,sheet}=filmLayout(clip,{width:sw,height:sh},top);
        assert.deepEqual(frames[0],frames.at(-1));
        const visited=new Set();
        for(const [tick,{x,y}] of frames.entries()){
          const col=Math.round(-x/box.width),row=Math.round(-y/box.height);
          assert.ok(Math.abs(x+col*box.width)<.0001&&Math.abs(y+row*box.height)<.0001);
          assert.ok(box.width-x<=sheet.width+.0001&&box.height-y<=sheet.height+.0001);
          const cell=row*cols+col;
          assert.equal(cell,Math.floor(tick*count*repeats/(frames.length-1))%count);
          visited.add(cell);
        }
        assert.equal(visited.size,count);
      }
    }
    assert.ok(pixels<=4600000,id+' texture budget');
  }
});

test('the window light, cat and smoke composite back onto the exact winter print without stray pixels',()=>{
  const {PNG}=require('pngjs'),{draw}=require('../scripts/render-film.cjs');
  const catalog=filmCatalog(),id='christmas',base=draw(id,true,'',0);
  for(const [index,cue] of ['aurora','hearth'].entries()){
    const {w,h,x,y,count,cols,source}=catalog[id][1][index];
    const {width,data}=PNG.sync.read(require('node:fs').readFileSync(source));
    const scale=width/(w*cols),seen=new Set();
    for(const cell of [0,Math.floor(count*.37),count-1]){
      const rows=draw(id,true,cue,cell/count);
      const left=cell%cols*w,top=Math.floor(cell/cols)*h;
      let painted=0;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const a=x+i,b=y+j;
        const color=rows[b]?.[a];
        const pixel=data.readUInt32BE(4*scale*((top+j)*width+left+i));
        assert.equal(pixel,color===base[b]?.[a]?0:parseInt(color.slice(1),16)*256+255);
        if(pixel)painted++;
      }
      seen.add(painted);
    }
    assert.ok(seen.size>1);
  }
});
test('the fox leaves stationary tracks on landing, never while it waits',()=>{
  const {fox}=require('../src/festivalActors');
  const {near}=particlesFor('christmas',{width:400,height:848},0);
  const tracks=near.filter(t=>t.kind==='paw');
  assert.ok(tracks.length>=6);
  for(const {frames,width} of tracks){
    const tick=frames.findIndex((f,i)=>f.opacity===0&&frames[i+1]?.opacity>0);
    const [x,,cell]=fox(tick);
    assert.ok(cell===0||cell===6);
    const mark=(frames[tick].x+width/2-1)/2;
    assert.ok(Math.abs(mark-x-(cell===0?-9:8))<=.5);
    assert.equal(new Set(frames.map(f=>f.x+','+f.y)).size,1);
    assert.deepEqual(frames.at(-1),frames[0]);
  }
});

test('the harbour skiffs stay in the water during the full animation',()=>{
  for(const id of ['father','labor']){
    const {actors}=particlesFor(id,{width:200,height:424,fontScale:1},0);
    const boat=actors.find(a=>a.kind==='skiff');
    for(const {x,y,opacity} of boat.frames){
      if(!opacity)continue;
      // The labour-day boat also needs to clear the near mooring lines.
      if(id==='labor'){
        const right=x+boat.width;
        const u=(x-35)/165,v=Math.max(0,(right-153)/47);
        const farRope=363-142*u+92*u*(1-u);
        const nearRope=383-112*v+52*v*(1-v);
        const hawser=360+(x-29)*18/170;
        assert.ok(x>90&&right<165);
        assert.ok(y>farRope+1,'skiff overlaps the far line');
        assert.ok(y+boat.height<Math.min(nearRope,hawser),'skiff overlaps a mooring line');
      }
      assert.ok(y+boat.height<(id==='labor'?349+.17*x:371),id+' skiff reached the dock at '+x);
    }
  }
});
test('the reading area retains scene detail in every day and night print',()=>{
  const {PNG}=require('pngjs');
  const {render}=require('../scripts/render-festivals.cjs');
  const aliases={dragon:'river',christmas:'winter'};
  for(const {id} of festivals)for(const dark of [false,true]){
    const {width,data}=PNG.sync.read(render(aliases[id]||id,dark,1));
    // A full-width gradient can look varied vertically. Measure horizontal
    // variation at each scanline, ignoring the border and isolated sparks.
    const spans=[];
    let flat=0;
    for(let y=165;y<292;y++){
      const span=Math.max(...[0,1,2].map(channel=>{
        const row=Array.from({length:width-16},(_,i)=>data[4*(y*width+8+i)+channel]);
        row.sort((a,b)=>a-b);
        return row.at(-6)-row[5];
      }));
      spans.push(span);
      flat=span<3?flat+1:0;
      assert.ok(flat<12,id+' '+(dark?'night':'day')+' flat band at row '+y);
    }
    assert.ok(spans.sort((a,b)=>a-b)[Math.floor(spans.length/2)]>=16,id);
  }
});
test('new day and night prints match the offline artwork and use different scenes',()=>{
  const fs=require('node:fs'),crypto=require('node:crypto');
  const {render}=require('../scripts/render-festivals.cjs');
  const seen=new Set();
  for(const {id} of festivals.slice(4))for(const dark of [false,true]){
    const name=id+(dark?'-night':'-day')+'.png';
    const packed=fs.readFileSync(require.resolve('../assets/festivals/'+name));
    assert.equal(packed.readUInt32BE(16),1200);
    assert.equal(packed.readUInt32BE(20),2544);
    const hash=crypto.createHash('sha256').update(render(id,dark,1)).digest('hex');
    assert.ok(!seen.has(hash),name);seen.add(hash);
    const {PNG}=require('pngjs');
    const src=PNG.sync.read(render(id,dark,1)),dest=PNG.sync.read(packed);
    for(let y=0;y<424;y++)for(let x=0;x<200;x++){
      const pixel=src.data.readUInt32BE((y*200+x)*4);
      assert.equal(pixel,dest.data.readUInt32BE((y*7200+x*6)*4),name);
    }
  }
});

test('gallery uses six distinct pixel landscapes, covers each screen and stays on an integer grid',()=>{
  const {galleryRegion,galleryPixels,landscapes}=require('../src/galleryPixels');
  const regions=[0,1,2,3].map(i=>galleryRegion('festival',i)).concat(galleryRegion('play',0),galleryRegion('quiet',0));
  assert.deepEqual(regions,[0,1,2,3,4,5]);
  assert.equal(landscapes.length,6);
  assert.equal(galleryPixels(0,0,0),null);
  for(const [width,height] of [[320,568],[393,852],[1024,1366]]){
    const distinct=new Set();
    for(const region of regions){
      const picture=galleryPixels(width,height,region);
      assert.ok(picture.width>=width&&picture.height>=height);
      assert.equal(picture.lights.length,2);
      const [, ,w,h]=picture.box.split(' ').map(Number);
      assert.ok(w<=206&&h<=460);
      const encoded=Object.values(picture.paths).join('');
      assert.doesNotMatch(encoded,/NaN|undefined|\./);
      const area=[...encoded.matchAll(/h(\d+)v1/g)].reduce((sum,m)=>sum+Number(m[1]),0);
      assert.equal(area,w*h);
      distinct.add(encoded);
    }
    assert.equal(distinct.size,6);
  }
  assert.deepEqual(galleryPixels(393,852,2),galleryPixels(393,852,2));
});

test('gallery body maintains readable text across all festival backgrounds in light and dark',()=>{
  const {galleryPalette}=require('../src/galleryPixels');
  const {contrast}=require('../src/glassPalette');
  for(const festival of require('../src/festivalPolicy').festivals)for(const dark of [true,false]){
    const t={...festival[dark?'dark':'light'],dark};
    for(let region=0;region<6;region++){
      const colors=galleryPalette(t,region);
      for(const [key,color] of Object.entries(colors)){
        assert.match(color,/^#[\da-f]{6}$/i);
        if(+key>=32&&+key<64)continue;
        for(const ink of [t.ink,t.muted,t.accent])
          assert.ok(contrast(color,ink)+.001>=Math.min(4.5,contrast(t.paper,ink)),festival.id+' '+color+' '+ink);
      }
    }
  }
});
