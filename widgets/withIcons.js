const fs=require('node:fs/promises');
const path=require('node:path');
const {withXcodeProject,IOSConfig}=require('expo/config-plugins');
const {generateImageAsync}=require('@expo/image-utils');

// The primary AppIcon remains Expo's assets/icon.png. UIKit restores it with nil.
const icons={
  plush:'CixuPlush',celadon:'CixuCeladon',chrome:'CixuChrome',
  woodcut:'CixuWoodcut',midnight:'CixuMidnight',modern:'CixuModern',
};

async function installIcons(project,{projectRoot,platformProjectRoot,projectName}) {
  const {target}=project.getTarget('com.apple.product-type.application');
  const appName=projectName||IOSConfig.XcodeUtils.unquote(target.name);
  const catalog=path.join(platformProjectRoot,appName,'Images.xcassets');
  // Use the catalog already linked to the app. Adding a second resources phase
  // risks collisions with the main AppIcon and the widget extension.
  await fs.access(catalog);
  for (const [key,name] of Object.entries(icons)) {
    const directory=path.join(catalog,name+'.appiconset');
    const filename=name+'.png';
    const src=path.join(projectRoot,'assets','alternate-icons',key+'.png');
    // As in Expo's default iOS icon set, actool derives iPhone and iPad
    // variants from one opaque 1024px source during the native build.
    const {source}=await generateImageAsync({projectRoot},{
      src,name:filename,width:1024,height:1024,resizeMode:'cover',removeTransparency:true,
    });
    const contents={
      images:[{filename,idiom:'universal',platform:'ios',size:'1024x1024'}],
      info:{version:1,author:'expo'},
    };
    await fs.mkdir(directory,{recursive:true});
    await fs.writeFile(path.join(directory,filename),source);
    await fs.writeFile(path.join(directory,'Contents.json'),JSON.stringify(contents,null,2));
  }
  const configurations=IOSConfig.XcodeUtils.getBuildConfigurationsForListId(project,target.buildConfigurationList);
  if (!configurations.length) throw Error('Missing iOS application build configurations');
  for (const [,configuration] of configurations) {
    // Let Xcode populate CFBundleIcons and CFBundleIcons~ipad in Info.plist.
    configuration.buildSettings.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES=Object.values(icons);
  }
}

module.exports=config=>withXcodeProject(config,async mod=>{
  await installIcons(mod.modResults,mod.modRequest);
  return mod;
});
module.exports.installIcons=installIcons;
