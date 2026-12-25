const fs=require('node:fs');
const path=require('node:path');
const {withXcodeProject}=require('expo/config-plugins');

const name='CixuWidgets';
function installTarget(p,expo,ios) {
  const objects=p.hash.project.objects;
  const app=p.getFirstTarget().firstTarget;
  const appID=expo.ios.bundleIdentifier;
  // CocoaPods writes the project again, without the quotes.
  const old=Object.values(objects.PBXNativeTarget).find(t=>String(t.productName).replace(/"/g,'')===name);
  if (old) {
    for (const ref of objects.XCConfigurationList[old.buildConfigurationList].buildConfigurations)
      Object.assign(objects.XCBuildConfiguration[ref.value].buildSettings,{MARKETING_VERSION:expo.version,CURRENT_PROJECT_VERSION:expo.ios.buildNumber});
    return;
  }
  // New Expo projects don't normally have any inter-target dependencies.
  objects.PBXTargetDependency??={};
  objects.PBXContainerItemProxy??={};
  const {uuid,pbxNativeTarget:target}=p.addTarget(name,'app_extension',name,appID+'.widgets');
  const config=objects.XCConfigurationList[target.buildConfigurationList];
  for(const ref of config.buildConfigurations) {
    const build=objects.XCBuildConfiguration[ref.value].buildSettings;
    Object.assign(build,{
      INFOPLIST_FILE:'"../widgets/Info.plist"',
      CODE_SIGN_ENTITLEMENTS:'"../widgets/Widgets.entitlements"',
      MARKETING_VERSION:expo.version,CURRENT_PROJECT_VERSION:expo.ios.buildNumber,
      IPHONEOS_DEPLOYMENT_TARGET:'16.4',TARGETED_DEVICE_FAMILY:'"1,2"',
      SWIFT_VERSION:'5.0',APPLICATION_EXTENSION_API_ONLY:'YES',
      GENERATE_INFOPLIST_FILE:'NO',SDKROOT:'iphoneos',
      SWIFT_EMIT_LOC_STRINGS:'NO',SKIP_INSTALL:'YES'
    });
  }
  const sources=['../widgets/CixuWidgets.swift','../widgets/WidgetViews.swift',
    '../modules/cixu-widgets/ios/SharedWidgetFile.swift'];
  const resources=['CixuWidgetSamples.json'];
  // Use the exact card ID of the bundled entry. No copy of a user's database
  // goes into the extension; these are offline suggestions for a new learner.
  const {cards}=require('../src/readingBook');
  const samples=cards.map(({id,word,phonetic='',meaning,example=''})=>({
    id,word,phonetic,meaning,example
  })).filter(c=>c.example && c.phonetic && c.word.length<=14 && c.meaning.length<=55 &&
                c.example.length>=44 && c.example.length<=108).slice(0,60);
  if(samples.length<12)throw Error('Widget offline samples missing');
  fs.writeFileSync(path.join(ios,resources[0]),JSON.stringify(samples));
  for (const file of [...sources,...resources]) {
    if (!fs.existsSync(path.resolve(ios,file))) throw Error('Missing widget file: '+file);
  }

  const group=p.addPbxGroup([],name);
  delete group.pbxGroup.path;
  // Don't let node-xcode serialize an absent file type as the literal
  // "undefined". Xcode gives explicitFileType precedence over its detector.
  function normalizeFile(item){
    for (const key of Object.keys(item)) if (item[key]===undefined) delete item[key];
  }
  normalizeFile(objects.PBXFileReference[target.productReference]);
  p.addToPbxGroup(group.uuid,p.getFirstProject().firstProject.mainGroup);
  for(const [paths,isa,comment] of [
    [sources,'PBXSourcesBuildPhase','Sources'],[[],'PBXFrameworksBuildPhase','Frameworks'],
    [resources,'PBXResourcesBuildPhase','Resources']
  ]) {
    const {buildPhase}=p.addBuildPhase(paths,isa,comment,uuid);
    for(const file of buildPhase.files) {
      const ref=objects.PBXBuildFile[file.value].fileRef;
      const item=objects.PBXFileReference[ref];
      normalizeFile(item);
      item.sourceTree='SOURCE_ROOT';
      group.pbxGroup.children.push({value:ref,comment:item.name.replace(/"/g,'')});
    }
  }
  // Embed before the bundler and CocoaPods shell phases to prevent target cycles.
  const phases=app.buildPhases;
  const index=phases.findIndex(e=>objects.PBXCopyFilesBuildPhase[e.value]?.files.some(f=>
    objects.PBXBuildFile[f.value].fileRef===target.productReference));
  if(index<0 || !app.dependencies.some(d=>objects.PBXTargetDependency[d.value].target===uuid))
    throw Error('Widget target is not embedded');
  const [embed]=phases.splice(index,1);
  const pos=phases.findIndex(e=>objects.PBXResourcesBuildPhase[e.value]);
  phases.splice(pos+1,0,embed);
}

module.exports=config=>withXcodeProject(config,mod=>{
  installTarget(mod.modResults,mod,mod.modRequest.platformProjectRoot);
  return mod;
});
module.exports.installTarget=installTarget;
