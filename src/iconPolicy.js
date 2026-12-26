const iconNames=Object.freeze({
  classic:'',plush:'CixuPlush',celadon:'CixuCeladon',chrome:'CixuChrome',
  woodcut:'CixuWoodcut',midnight:'CixuMidnight',modern:'CixuModern',
});
const iconKey=name=>Object.keys(iconNames).find(key=>iconNames[key]===name);

// SpringBoard owns the actual selection, including after restoring a backup.
// Never infer a desktop icon from the saved in-app material.
async function selectIcon(native,key) {
  if (!native||!Object.hasOwn(iconNames,key)) throw Error('Unknown icon');
  const desired=iconNames[key];
  const before=await native.readIcon();
  if (before.supported!=='yes'||key==='modern'&&before.primary!=='pixel') throw Error('Unavailable');
  if (before.current!==desired) await native.changeIcon(desired);
  const after=await native.readIcon();
  if (after.current!==desired) throw Error('iOS did not confirm the icon');
  return key;
}

module.exports={iconNames,iconKey,selectIcon};
