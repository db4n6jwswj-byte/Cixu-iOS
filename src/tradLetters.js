'use strict';

const pages={
  eve:[
    ['detour','n.','绕行','We took a {detour} to pick up Grandpa.','我们绕道去接爷爷。'],
    ['vacant','adj.','空着的','Only his seat was still {vacant}.','只剩他的座位还空着。'],
    ['retrieve','v.','取出','He {retrieved} a photo from his wallet.','他从钱包里取出一张照片。'],
    ['resemble','v.','与……相像','I {resemble} my aunt in that photo.','那张照片里我长得像姑姑。'],
    ['banquet','n.','宴席','The tiny kitchen produced a {banquet}.','小小的厨房做出了一桌盛宴。'],
    ['reserve','v.','留出','We {reserved} the last peach for him.','我们把最后一个桃子留给了他。'],
  ],
  lantern:[
    ['suspend','v.','悬挂','We {suspended} fish lanterns on wires.','我们用铁丝把鱼灯悬挂起来。'],
    ['procession','n.','行进的队伍','A {procession} of lights wound uphill.','游灯队伍蜿蜒上山。'],
    ['crimson','adj.','深红色的','The lanterns cast a {crimson} glow.','花灯映出深红的光。'],
    ['riddle','n.','谜语','A paper strip bore a {riddle}.','纸条上写着一则谜语。'],
    ['clue','n.','线索','The final rhyme gave me a {clue}.','末尾的韵脚给了我一条线索。'],
    ['unravel','v.','解开','We {unravelled} the mystery together.','我们一起解开了谜团。'],
  ],
  qingming:[
    ['drizzle','n.','毛毛雨','A fine {drizzle} blurred the hills.','蒙蒙细雨模糊了山影。'],
    ['slippery','adj.','湿滑的','Wet moss made the steps {slippery}.','湿苔让台阶变得很滑。'],
    ['arch','n.','拱洞','Our boat slipped under the stone {arch}.','小船悄然穿过石拱。'],
    ['commemorate','v.','纪念','We planted a tree to {commemorate} her.','我们种了一棵树纪念她。'],
    ['recollect','v.','回忆起','Dad {recollected} her favourite song.','爸爸想起了她最喜欢的歌。'],
    ['subside','v.','逐渐减弱','The rain {subsided} on our way home.','归途中雨渐渐小了。'],
  ],
  qixi:[
    ['legend','n.','传说','Grandma retold the {legend} of Qixi.','奶奶又讲起七夕的传说。'],
    ['weave','v.','编织','She {wove} a scarf from silver thread.','她用银线织了一条围巾。'],
    ['separate','v.','使分隔','A river of stars {separated} the pair.','一道星河把两人隔开。'],
    ['flock','n.','鸟群','A {flock} of magpies filled the sky.','一群喜鹊飞满了天空。'],
    ['span','v.','横跨','A bridge of wings {spanned} the river.','羽翼搭成的桥横跨河面。'],
    ['annual','adj.','一年一度的','The stars kept their {annual} date.','两颗星赴了一年一度的约。'],
  ],
  double9:[
    ['ascent','n.','攀登','Our {ascent} began before sunrise.','我们在日出前开始登山。'],
    ['steep','adj.','陡峭的','We paused on a {steep} slope.','我们在一段陡坡上歇脚。'],
    ['stride','n.','步幅','I shortened my {stride} to match hers.','我缩小步幅配合她的脚步。'],
    ['summit','n.','山顶','She reached the {summit} ahead of me.','她比我先登上山顶。'],
    ['ridge','n.','山脊','Mist rolled over the next {ridge}.','雾气翻过前方的山脊。'],
    ['descend','v.','下山','We {descended} through golden woods.','我们穿过金黄的树林下山。'],
  ],
  solstice:[
    ['scarce','adj.','稀少的','Daylight is {scarce} in midwinter.','隆冬时节，日照很少。'],
    ['knead','v.','揉捏','She {kneaded} the dough until smooth.','她把面团揉得光滑细腻。'],
    ['squeeze','v.','挤出','I {squeezed} the water out of the cabbage.','我挤掉白菜里的水分。'],
    ['seal','v.','封住','I pinched the edges to {seal} each one.','我捏紧每个饺子的边缘封口。'],
    ['split','v.','裂开','One dumpling {split} in the pot.','一个饺子在锅里破了皮。'],
    ['thaw','v.','暖和起来','My fingers {thawed} around the bowl.','我捧着碗，手指慢慢暖和了。'],
  ],
  laba:[
    ['ingredient','n.','食材','Each family chose its own {ingredients}.','各家选用的食材都不同。'],
    ['soak','v.','浸泡','We {soaked} the red beans overnight.','我们把红豆泡了一夜。'],
    ['discard','v.','丢弃','She {discarded} a handful of husks.','她丢掉了一把谷壳。'],
    ['simmer','v.','用小火煮','The porridge {simmered} for hours.','粥用小火熬了好几个小时。'],
    ['aroma','n.','香气','The {aroma} of dates filled the room.','屋里满是红枣的香气。'],
    ['distribute','v.','分发','We {distributed} hot porridge at dawn.','天刚亮，我们就开始分发热粥。'],
  ],
  kitchen:[
    ['ritual','n.','仪式','Cleaning the stove was a family {ritual}.','擦灶台是全家的年节仪式。'],
    ['scrub','v.','用力擦洗','I {scrubbed} soot off the tiles.','我擦掉了瓷砖上的烟灰。'],
    ['brittle','adj.','易碎的','The candy grew {brittle} as it cooled.','灶糖冷却后变得酥脆易碎。'],
    ['symmetry','n.','对称','Folding the paper ensured {symmetry}.','把纸对折就能保证图案对称。'],
    ['intricate','adj.','精巧复杂的','She cut an {intricate} paper flower.','她剪出一朵精巧繁复的纸花。'],
    ['attach','v.','贴上','We {attached} it to the kitchen window.','我们把它贴在了厨房的窗户上。'],
  ],
};
const titles={
  eve:'旧照围炉',lantern:'鱼灯谜面',qingming:'柳岸追思',qixi:'银河相会',
  double9:'登高同行',solstice:'面团里的冬天',laba:'一碗晨香',kitchen:'灶边剪影',
};
module.exports={pages,titles};
