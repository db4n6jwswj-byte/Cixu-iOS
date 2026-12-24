'use strict';

// The word is the bookmark. Reordering the route should not move a reader
// to an unrelated note. Coordinates are fractions of the full city plate.
const stops=[
  {place:'城市麦田',x:.56,y:.71,notes:[
    ['terrace','/ˈterəs/','n. 露台','Wheat grows on the terrace above the shops.','店铺上方的露台种着一片麦子。'],
    ['sway','/sweɪ/','v. 摇曳','The ripe ears of wheat sway in the breeze.','成熟的麦穗在微风里轻轻摇曳。'],
    ['overlook','/ˌəʊvəˈlʊk/','v. 俯瞰','Two benches overlook the path through the wheat.','坐在这两张长椅上，能俯瞰穿过麦田的小径。'],
  ]},
  {place:'高架列车',x:.57,y:.39,notes:[
    ['commute','/kəˈmjuːt/','n. 通勤路程','This view is my favourite part of the morning commute.','每天早上去上班，我最喜欢的就是这段风景。'],
    ['glimpse','/ɡlɪmps/','n. 一瞥','From the train, I catch a glimpse of the falls.','在列车上，我瞥见了远处的瀑布。'],
    ['span','/spæn/','v. 横跨','Footbridges span the gaps between the buildings.','一座座步桥横跨在楼宇之间。'],
  ]},
  {place:'空中跑道',x:.79,y:.35,notes:[
    ['pace','/peɪs/','n. 步速','She slows her pace so we can run side by side.','她放慢脚步，好和我并肩跑。'],
    ['relay','/ˈriːleɪ/','n. 接力赛','My sister runs the last leg of the relay.','妹妹在接力赛里跑最后一棒。'],
    ['sprint','/sprɪnt/','v. 冲刺','The runners round the bend and sprint for the line.','选手们转过弯道，向终点线冲刺。'],
  ]},
  {place:'层叠瀑布',x:.33,y:.37,notes:[
    ['cascade','/kæˈskeɪd/','v. 倾泻','Streams of water cascade over the stone ledges.','一股股水流从层层石台上倾泻而下。'],
    ['mist','/mɪst/','n. 水雾','A fine mist rises from the foot of the falls.','细密的水雾从瀑布底部升起。'],
    ['drift','/drɪft/','v. 飘移','We watch a veil of spray drift across the bridge.','我们望着纱一般的水雾飘过桥面。'],
  ]},
  {place:'树下街巷',x:.15,y:.75,notes:[
    ['emerge','/ɪˈmɜːdʒ/','v. 从……中出来','We emerge from the shade into a busy little street.','我们走出树荫，来到一条热闹的小街。'],
    ['shelter','/ˈʃeltə/','v. 躲避','Cyclists shelter from the rain under a shop awning.','骑车的人在店铺的遮篷下避雨。'],
    ['linger','/ˈlɪŋɡə/','v. 逗留','We linger by the bakery until the rain stops.','我们在面包店旁逗留，直到雨停。'],
  ]},
];

const notes=stops.flatMap(({notes:items,place},stop)=>items.map(([word,ipa,meaning,en,zh])=>({
  word,ipa,meaning,en,zh,place,stop,
})));
const bookmark='verdantiaWalk';
const noteIndex=word=>Math.max(0,notes.findIndex(note=>note.word===word));
const step=(index,delta)=>((index+delta)%notes.length+notes.length)%notes.length;

// Always resolve a tap against the result of the preceding tap, including
// multiple presses delivered to React before the next native frame.
function turn(position,action){
  const {index,story}=position;
  if(action.type==='step')return story?position:{index:step(index,action.by),story:false};
  if(action.type==='story')return {index,story:!story};
  if(action.type==='pin'){
    const group=stops[action.stop].notes;
    const current=notes[index];
    const i=!story&&current.stop===action.stop
      ?(group.findIndex(row=>row[0]===current.word)+1)%group.length:0;
    if(story&&current.stop===action.stop)return {index,story:false};
    return {index:noteIndex(group[i][0]),story:false};
  }
  return position;
}

module.exports={stops,notes,bookmark,noteIndex,step,turn};
