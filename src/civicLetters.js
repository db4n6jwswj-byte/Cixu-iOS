'use strict';

const pages={
  newyear:[
    ['countdown','n.','倒计时','The {countdown} began in the square.','广场上响起了倒计时。'],
    ['chime','v.','鸣响','The clock {chimed} twelve times.','钟楼的钟敲了十二下。'],
    ['erupt','v.','突然爆发','The crowd {erupted} in cheers.','人群中爆发出欢呼声。'],
    ['dazzle','v.','使目眩','The fireworks {dazzled} us for a moment.','烟花让我们一时眼花缭乱。'],
    ['resolution','n.','决心','My first {resolution} was to swim daily.','我的第一条新年计划是每天游泳。'],
    ['commitment','n.','承诺','I made a {commitment} to keep a diary.','我承诺要坚持写日记。'],
  ],
  labor:[
    ['cargo','n.','货物','The ship took on a {cargo} of grain.','货轮装上了一批谷物。'],
    ['crane','n.','起重机','A {crane} lifted the steel beams.','起重机吊起了钢梁。'],
    ['shift','n.','轮班','Her night {shift} ends at six.','她的夜班在六点结束。'],
    ['examine','v.','仔细检查','We {examined} every cable before dawn.','天亮前我们检查了每根缆绳。'],
    ['coordinate','v.','协调','One signal {coordinated} all three crews.','一个信号协调了三组工人的行动。'],
    ['precision','n.','精确','The pilot docked the ship with {precision}.','引航员让船精准靠岸。'],
  ],
  children:[
    ['admission','n.','入场费','The park charges no {admission} today.','今天游乐园免门票。'],
    ['queue','n.','队伍','We joined the {queue} for the ride.','我们排队等着坐游乐设施。'],
    ['ascend','v.','上升','Our cabin slowly {ascended}.','我们的座舱缓缓上升。'],
    ['magnificent','adj.','壮丽的','The view from the top was {magnificent}.','从最高处望去，景色壮丽。'],
    ['delight','n.','喜悦','She clapped her hands in {delight}.','她开心得拍起了手。'],
    ['souvenir','n.','纪念品','I kept the ticket as a {souvenir}.','我留下票根作纪念。'],
  ],
  national:[
    ['ceremony','n.','典礼','We arrived early for the flag {ceremony}.','我们早早赶来参加升旗仪式。'],
    ['anthem','n.','颂歌','The national {anthem} filled the square.','国歌响彻广场。'],
    ['flutter','v.','飘动','The flag {fluttered} in the breeze.','旗帜在微风中飘动。'],
    ['solemn','adj.','庄严的','A {solemn} silence fell over the crowd.','人群庄严地静了下来。'],
    ['salute','v.','向……敬礼','The guards {saluted} the flag.','卫兵向国旗敬礼。'],
    ['landmark','n.','地标','We sketched the city’s famous {landmark}.','我们画下了这座城市的著名地标。'],
  ],
  teachers:[
    ['mentor','n.','导师','My {mentor} read every draft.','我的导师读过每一稿。'],
    ['margin','n.','页边空白','She wrote a question in the {margin}.','她在页边写了一个问题。'],
    ['clarify','v.','阐明','A diagram {clarified} the idea.','一张图把这个想法讲清楚了。'],
    ['insight','n.','深刻见解','His remark gave me a fresh {insight}.','他的话让我有了新的领悟。'],
    ['revise','v.','修改','I {revised} the ending after class.','我在课后修改了结尾。'],
    ['acknowledge','v.','致谢','I {acknowledged} her help in the preface.','我在前言中感谢了她的帮助。'],
  ],
  youth:[
    ['initiative','n.','主动性','She took the {initiative} to start a club.','她主动发起了一个社团。'],
    ['debate','n.','辩论','Our {debate} spilled into the hallway.','我们的辩论一直延续到走廊里。'],
    ['conviction','n.','坚定信念','He spoke with quiet {conviction}.','他的话语平静而坚定。'],
    ['challenge','v.','质疑','We {challenged} a popular assumption.','我们质疑了一个流行的假设。'],
    ['aspiration','n.','志向','We put our {aspirations} on paper.','我们把志向写在纸上。'],
    ['launch','v.','推出','Students {launched} a campus radio show.','学生们推出了一档校园广播节目。'],
  ],
  arbor:[
    ['cultivate','v.','耕作','We {cultivated} a patch of bare soil.','我们开垦了一小块荒地。'],
    ['sapling','n.','树苗','Two stakes support the {sapling}.','两根木桩撑着树苗。'],
    ['absorb','v.','吸收','Fine roots {absorb} water from the soil.','细根从土壤中吸收水分。'],
    ['retain','v.','保持','Dead leaves help the soil {retain} moisture.','枯叶能帮助土壤保持水分。'],
    ['erosion','n.','侵蚀','Tree roots reduce soil {erosion}.','树根能减轻土壤侵蚀。'],
    ['thrive','v.','茁壮生长','The young trees {thrived} by the stream.','幼树在小溪旁茁壮成长。'],
  ],
};
const titles={newyear:'零点钟声',labor:'港口日志',children:'乐园票根',national:'广场晨记',teachers:'页边批注',youth:'校园来稿',arbor:'树苗日记'};
module.exports={pages,titles};
