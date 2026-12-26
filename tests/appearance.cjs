const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {readAppearance,wallpaperNames}=require('../src/appearance');
const {iconNames,iconKey,selectIcon}=require('../src/iconPolicy');

test('legacy combinations converge without losing the display, speech and haptic settings',()=>{
  for (const theme of ['meadow','backrooms','verdantia','scp']) {
    for (const material of Object.keys(iconNames)) {
      for (const scheme of ['dark','light','auto']) {
        const expected={scheme,haptics:'gentle',speak:true,voice:'gb'};
        const previous={...expected,theme,material};
        expected.wallpaper='ice';
        const result=readAppearance(previous);
        assert.deepEqual(result,expected);
        assert.deepEqual(readAppearance(result),result);
        assert.equal(previous.theme,theme);
      }
    }
  }
  for (const prefs of [null,{}, {scheme:'bad',haptics:false,voice:'unknown',speak:1}]) {
    assert.deepEqual(readAppearance(prefs),{wallpaper:'ice',scheme:'auto',haptics:'distinct',voice:'alba',speak:false});
  }
});

test('wallpapers round-trip independently and unsupported artwork falls back to ice',()=>{
  const prefs={scheme:'dark',haptics:'off',speak:true,voice:'us'};
  assert.deepEqual(Object.keys(wallpaperNames),['ice','tide','dawn','frost','iris']);
  for(const wallpaper of Object.keys(wallpaperNames)) {
    const previous={...prefs,wallpaper};
    assert.deepEqual(readAppearance({...previous,theme:'meadow',material:'woodcut'}),previous);
    assert.deepEqual(readAppearance(JSON.parse(JSON.stringify(previous))),previous);
  }
  for(const wallpaper of ['default','scp','constructor','__proto__',null,['tide'],{},true,0]) {
    assert.deepEqual(readAppearance({...prefs,wallpaper}),{...prefs,wallpaper:'ice'});
  }
});

test('native controls and tab labels use system symbols independently of the launcher icon',()=>{
  const src=file=>fs.readFileSync(require.resolve('../src/'+file),'utf8');
  const symbols=src('Symbols.ios.js');
  const names=new Set([...fs.readFileSync(require.resolve('sf-symbols-typescript/dist/index.d.ts'),'utf8')
    .matchAll(/\| '([^']+)'/g)].map(match=>match[1]));
  const tabs=symbols.match(/const tabs=\[(.+?)\]/)[1].replaceAll("'","").split(',');
  assert.equal(new Set(tabs).size,4);
  for (const name of tabs) assert.ok(names.has(name),name);
  assert.match(symbols,/<Image systemName=\{name\}/);
  assert.match(symbols,/<SymbolView name=\{name\}/);
  assert.doesNotMatch(src('DesktopIcons.ios.js'),/setOption/);
  assert.doesNotMatch(src('Navigation.ios.js'),/assetName|t\.material/);
  for (const file of ['ui.js','Apple.ios.js','Pages.js','NativeScreens.ios.js','Sheets.js','Symbols.ios.js']) {
    const source=src(file);
    assert.doesNotMatch(source,/assets\/pictures|MaterialControl|MaterialInk|SymbolPaths|materialStyle|MaterialSample|t\.(theme|material)\b/);
    for (const m of source.matchAll(/(?:systemName|systemImage|icon|name)="([\w.]+)"/g)) assert.ok(names.has(m[1]),file+': '+m[1]);
  }
});

test('six UIKit names and nil restore agree with the bridge and every change is read back',async()=>{
  const swift=fs.readFileSync(require.resolve('../modules/cixu-widgets/ios/CixuAppIconsModule.swift'),'utf8');
  let name='',changes=[];
  const ios={readIcon:async()=>({supported:'yes',current:name,primary:'pixel'}),changeIcon:async v=>{changes.push(v); name=v;}};
  assert.equal(iconKey(''), 'classic');
  assert.equal(iconKey('Other'),undefined);
  for(const key of [...Object.keys(iconNames),'classic','classic']) {
    if(iconNames[key]) assert.ok(swift.includes('"'+iconNames[key]+'"'));
    assert.equal(await selectIcon(ios,key),key);
    assert.equal(iconKey(name),key);
  }
  assert.deepEqual(changes,[...Object.keys(iconNames).filter(x=>x!=='classic').map(x=>iconNames[x]),'']);
});

test('unavailable, refused or unconfirmed changes cannot create a false selection',async()=>{
  let changes=0;
  const ios={readIcon:async()=>({supported:'no',current:''}),changeIcon:async()=>{changes++;}};
  await assert.rejects(selectIcon(null,'plush'));
  await assert.rejects(selectIcon(ios,'toString'));
  await assert.rejects(selectIcon(ios,'plush'));
  assert.equal(changes,0);
  ios.readIcon=async()=>({supported:'yes',current:''});
  await assert.rejects(selectIcon(ios,'modern'),/Unavailable/);
  assert.equal(changes,0);
  await assert.rejects(selectIcon(ios,'plush'),/confirm/);
  assert.equal(changes,1);
  ios.changeIcon=async()=>{throw Error('busy');};
  await assert.rejects(selectIcon(ios,'plush'),/busy/);
});

test('gradient stops use offsets that react-native-svg accepts on iOS',()=>{
  // ".65" parses in browsers but becomes 0 natively, cutting a hard edge
  // across the backdrop. Keep the leading zero.
  const source=fs.readFileSync(require.resolve('../src/GlassField.js'),'utf8');
  const offsets=[...source.matchAll(/offset="([^"]*)"/g)].map(m=>m[1]);
  assert.ok(offsets.length>20);
  for (const offset of offsets) assert.match(offset,/^\d+(?:\.\d+)?%?$/,offset);
});

const {palette}=require('../src/appearance');
const {festivals}=require('../src/festivalPolicy');
const {scenes,scenePalette}=require('../src/sceneCatalog');
const {alpha,contrast,studioColors,glassRecipe,panelPalette,pixelColors}=require('../src/glassPalette');

test('studio and panel materials follow each festival and scene in both appearances',()=>{
  for(const dark of [false,true]){
    const variants=[{},...festivals.map(festival=>({festival,...festival[dark?'dark':'light']})),
      ...scenes.map(scene=>({scene,...scenePalette(scene,dark)}))];
    for(const variant of variants){
      const t={...palette(dark),...variant,dark};
      Object.assign(t,panelPalette(t,dark?'#416398':'#afccfb'));
      if(t.festival||t.scene)assert.equal(t.panel,t.paper);
      for(const surface of [t.panel,t.panelCard,t.card,t.raised]){
        assert.match(surface,/^#[0-9a-f]{6}$/i);
        assert.ok(contrast(t.ink,surface)>=4.5,JSON.stringify([surface,t.ink]));
      }
      for(let i=0;i<4;i++){
        const {action,letter}=studioColors(t,i);
        assert.ok(contrast(action,t.buttonInk)>=5.4);
        assert.ok(contrast(letter,t.panel)>=6);
      }
    }
  }
});

test('standalone lenses, fields, menus and prominent actions have ordered densities',()=>{
  const t={...palette(true),dark:true};
  const recipes=['lens','control','field','popup','action'].map(tone=>glassRecipe(t,tone));
  for(const key of ['native','back']){
    const levels=recipes.map(r=>parseInt(r[key].slice(7),16));
    assert.ok(levels.every((level,i)=>!i||level>levels[i-1]));
  }
  assert.equal(alpha('#112233aa',.5),'#11223380');
  assert.equal(glassRecipe(t,'action','#112233aa').color,'#112233');
});

test('pixel faces keep flat fills and readable labels across themes and studio modes',()=>{
  for(const dark of [false,true]){
    for(const variant of [{},...festivals.map(festival=>({festival,...festival[dark?'dark':'light']})),
        ...scenes.map(scene=>({scene,...scenePalette(scene,dark)}))]){
      const t={...palette(dark),...variant,dark};
      Object.assign(t,panelPalette(t,dark?'#416398':'#afccfb'));
      function check(tone,foreground,tint){
        const {face,edge}=pixelColors(t,tone,tint);
        for(const fill of [face,edge])assert.match(fill,/^#[0-9a-f]{6}$/i);
        assert.ok(contrast(face,foreground)>=4.5,JSON.stringify({tone,face,foreground}));
      }
      check('action',t.buttonInk);
      check('control',t.ink);
      for(let i=0;i<4;i++){
        const {action,letter}=studioColors(t,i);
        check('selection',letter,letter);
        check('action',t.buttonInk,action);
      }
    }
  }
});

test('shared pixel signs have a visible silhouette and consistent two-ink paths',()=>{
  const {marks,pixelMark}=require('../src/pixelMarks');
  for(const key of ['magnifyingglass','speaker.wave.2.fill','pin','pin.fill','plus','checkmark.circle',
    'waveform','chevron.right','chevron.left','gearshape','book','disc','link','stars','mail']){
    assert.ok(pixelMark(key)?.[0],key);
  }
  assert.notDeepEqual(pixelMark('pin'),pixelMark('pin.fill'));
  for(const [name,shape] of Object.entries(marks)){
    assert.equal(shape.length,2);
    for(const path of shape){
      assert.match(path,/^(M\d+ \d+H\d+v1H\d+Z)*$/,name);
      for(const [,start,y,end] of path.matchAll(/M(\d+) (\d+)H(\d+)/g)){
        assert.ok(+start<+end&&+end<=16&&+y<16,name);
      }
    }
  }
});

test('pixel UI, English reading and IPA choose independent fonts with safe fallbacks',()=>{
  const {pixelName,typefaces,labelFace}=require('../src/typography');
  const ios=typefaces('ios',true,false);
  assert.equal(ios.body,pixelName);
  assert.equal(labelFace(ios,'学习',ios.serif).fontFamily,pixelName);
  assert.equal(labelFace(ios,'新词 40/20').fontWeight,'normal');
  assert.equal(labelFace(ios,'Choose the missing word.').fontFamily,'Georgia');
  assert.equal(labelFace(ios,['Tap to pin. ', 'History stays on this device.']).fontFamily,'Georgia');
  assert.equal(labelFace(ios,'witness',ios.serif),null);
  assert.equal(ios.serif,'Baskerville');
  for(const str of ['/fliː/','[fɪt]','/bed/','[tip]','ˈwɪtnəs']){
    assert.equal(labelFace(ios,str,ios.serif).fontFamily,'System');
  }
  assert.equal(typefaces('ios',false,false).body,'System');
  assert.equal(typefaces('ios',true,true).body,'System');
  assert.equal(typefaces('ios',true,true).latin,'System');
  const font=fs.readFileSync(require.resolve('../assets/fonts/'+pixelName+'.ttf'));
  assert.equal(font.readUInt32BE(0),0x10000);
  assert.ok(font.includes(Buffer.from(pixelName,'utf16le').swap16()));
  assert.match(require('../assets/fonts/licenses.json').pixel,/SIL OPEN FONT LICENSE/);
});

test("real-time Alba preference persists independently",()=>{assert.equal(readAppearance({voice:"alba-live"}).voice,"alba-live");assert.equal(readAppearance({voice:"alba"}).voice,"alba");});
