'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const xcode=require('xcode');
const {installIcons}=require('../widgets/withIcons');
const {installTarget}=require('../widgets/withWidgets');

const projectRoot=path.resolve(__dirname,'..');
test('the pixel book is the real primary app asset and the original book remains selectable',()=>{
  const expo=require('../app.json').expo;
  assert.equal(expo.icon,'./assets/icon.png');
  const main=fs.readFileSync(path.join(projectRoot,expo.icon));
  const old=fs.readFileSync(path.join(projectRoot,'assets/alternate-icons/modern.png'));
  assert.equal(main.readUInt32BE(16),main.readUInt32BE(20));
  assert.ok(main.readUInt32BE(16)>=1024);
  assert.equal(main[25],2,'opaque RGB, no alpha');
  assert.equal(main.equals(old),false);
  assert.equal(require('../src/iconPolicy').iconNames.modern,'CixuModern');
  const swift=fs.readFileSync(path.join(projectRoot,'modules/cixu-widgets/ios/CixuAppIconsModule.swift'),'utf8');
  assert.match(swift,/"primary": "pixel"/);
});
function createProject(t) {
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'cixu-native-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const platformProjectRoot=path.join(temp,'ios');
  fs.mkdirSync(platformProjectRoot);
  const projectName='HelloWorld';
  const pbx=path.join(platformProjectRoot,'project.pbxproj');
  const template=path.join(projectRoot,'node_modules/expo/template.tgz');
  fs.writeFileSync(pbx,execFileSync('tar',['-xOf',template,'package/ios/HelloWorld.xcodeproj/project.pbxproj']));
  const catalog=path.join(platformProjectRoot,projectName,'Images.xcassets');
  fs.mkdirSync(path.join(catalog,'AppIcon.appiconset'),{recursive:true});
  const project=xcode.project(pbx);
  project.parseSync();
  return {platformProjectRoot,projectName,pbx,catalog,project};
}

test('the iOS catalog preserves the Expo primary icon and includes six alternates with the original book',async t=>{
  const {platformProjectRoot,projectName,pbx,catalog,project}=createProject(t);
  await installIcons(project,{projectRoot,platformProjectRoot,projectName});
  fs.writeFileSync(pbx,project.writeSync());
  const parsed=xcode.project(pbx);
  parsed.parseSync();
  const names=['CixuPlush','CixuCeladon','CixuChrome','CixuWoodcut','CixuMidnight','CixuModern'];
  const configs=Object.values(parsed.pbxXCBuildConfigurationSection())
    .filter(x=>x.buildSettings?.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES);
  assert.deepEqual(configs.map(x=>x.name).sort(),['Debug','Release']);
  for (const {buildSettings} of configs) {
    assert.equal(buildSettings.ASSETCATALOG_COMPILER_APPICON_NAME,'AppIcon');
    assert.deepEqual(buildSettings.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES,names);
  }
  assert.deepEqual(fs.readdirSync(path.join(catalog,'AppIcon.appiconset')),[]);
  for (const name of names) {
    const dir=path.join(catalog,name+'.appiconset');
    const {images}=JSON.parse(fs.readFileSync(path.join(dir,'Contents.json'),'utf8'));
    assert.deepEqual(images,[{filename:name+'.png',idiom:'universal',platform:'ios',size:'1024x1024'}]);
    const png=fs.readFileSync(path.join(dir,images[0].filename));
    assert.equal(png.readUInt32BE(0),0x89504e47);
    assert.equal(png.readUInt32BE(16),1024);
    assert.equal(png.readUInt32BE(20),1024);
    assert.equal(png[25],2,'RGB without alpha');
  }
  assert.deepEqual(fs.readdirSync(catalog).sort(),
    ['AppIcon',...names].map(name=>name+'.appiconset').sort());
});

test('WidgetKit embeds offline samples without any image files',t=>{
  const {platformProjectRoot,pbx,project}=createProject(t);
  for (const file of ['widgets/CixuWidgets.swift','widgets/WidgetViews.swift','widgets/DeskViews.swift',
                     'modules/cixu-widgets/ios/SharedWidgetFile.swift']) {
    const destination=path.resolve(platformProjectRoot,'..',file);
    fs.mkdirSync(path.dirname(destination),{recursive:true});
    fs.copyFileSync(path.join(projectRoot,file),destination);
  }
  installTarget(project,require('../app.json').expo,platformProjectRoot);
  fs.writeFileSync(pbx,project.writeSync());
  const parsed=xcode.project(pbx);
  parsed.parseSync();
  const objects=parsed.hash.project.objects;
  const {target}=parsed.getTarget('com.apple.product-type.app-extension');
  const phases=target.buildPhases.map(({value})=>objects.PBXResourcesBuildPhase[value]).filter(Boolean);
  assert.equal(phases.length,1);
  const resources=phases[0].files.map(({value})=>{
    const ref=objects.PBXBuildFile[value].fileRef;
    return objects.PBXFileReference[ref].path.replaceAll('"','');
  });
  assert.deepEqual(resources,['CixuWidgetSamples.json','DeskPixels.json']);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(platformProjectRoot,'DeskPixels.json'),'utf8')),
    require('../widgets/DeskPixels.json'));
  const samples=JSON.parse(fs.readFileSync(path.join(platformProjectRoot,resources[0]),'utf8'));
  assert.ok(samples.length>=12);
  const words=new Map(require('../src/readingBook').cards.map(card=>[card.id,card.word]));
  for (const sample of samples) assert.equal(sample.word,words.get(sample.id));
});
