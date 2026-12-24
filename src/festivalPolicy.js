'use strict';

// Names and colours belong to the artwork. Keep selection and appearance
// preferences in the host, so looking up a date can never modify a setting.
const festivals = [
  {
    id: 'spring', title: '春节', subtitle: '灯火归巷',
    detail: '正月初一至初七。烟花照亮胡同的屋脊，一大一小两个人提着灯回家。',
    light: {paper:'#fff2e9',ink:'#411c23',accent:'#ad2833',muted:'#75434a',soft:'#b3432912',buttonInk:'#ffffff',subtle:'#a83b2926'},
    dark: {paper:'#37262e',ink:'#fff0dc',accent:'#ffac94',muted:'#edc5bb',soft:'#ffd7ad1d',buttonInk:'#471924',subtle:'#ffbe9a38'},
  },
  {
    id: 'dragon', title: '端午', subtitle: '竞渡青江',
    detail: '农历五月初五。古塔临江，八支桨齐齐落水，船头挑起一串浪花。',
    light: {paper:'#e9f7f1',ink:'#0b3336',accent:'#006b5d',muted:'#325e5d',soft:'#13706014',buttonInk:'#ffffff',subtle:'#17635928'},
    dark: {paper:'#173238',ink:'#edfff6',accent:'#7fe6c9',muted:'#b4d5cd',soft:'#a1ffe11a',buttonInk:'#073832',subtle:'#a9f2da38'},
  },
  {
    id: 'moon', title: '中秋', subtitle: '桂影浮光',
    detail: '农历八月十五。玉兔坐在瓦檐上，看桂花落进一池碎金。',
    light: {paper:'#eef0fc',ink:'#1b2548',accent:'#4a4ea0',muted:'#48547a',soft:'#38428313',buttonInk:'#ffffff',subtle:'#41458326'},
    dark: {paper:'#262c49',ink:'#fff9eb',accent:'#ffda88',muted:'#ccd0e9',soft:'#ccd3ff1d',buttonInk:'#302341',subtle:'#d9ddff38'},
  },
  {
    id: 'christmas', title: '圣诞', subtitle: '雪夜来信',
    detail: '12 月 24 日和 25 日。极光掠过松林，雪地里的一串脚印通往亮灯的小屋。',
    light: {paper:'#eef6fa',ink:'#142c40',accent:'#116151',muted:'#39576a',soft:'#1f557114',buttonInk:'#ffffff',subtle:'#28587225'},
    dark: {paper:'#1b3042',ink:'#f3fcff',accent:'#a3e6cc',muted:'#bdd4e5',soft:'#b1eeff1a',buttonInk:'#0f332d',subtle:'#b1eeff38'},
  },
  edition('newyear','元旦','零点钟声','12 月 31 日和 1 月 1 日。越过城市的屋顶，在钟塔的指针相遇时看烟花。',
    ['#ecf4ff','#132e53','#2254a0','#39567c'],['#1d2847','#f5f7ff','#ffc878','#bfcff4','#39231a']),
  edition('laba','腊八','粥香暖岁','腊月初八。把红枣和干果撒进一碗热粥，等勺边的热气慢慢散开。',
    ['#fff3e4','#4c241d','#953417','#724836'],['#442b2c','#fff5dc','#ffba74','#edc7a6','#421c14']),
  edition('kitchen','小年','糖瓜剪影','按北方习俗，腊月二十三过小年。剪纸刚贴好，灶糖已经摆上了桌。',
    ['#fff5dc','#492019','#a2271c','#724330'],['#412629','#fff1d2','#ffad80','#f3c7b4','#431d13']),
  edition('eve','除夕','围炉守岁','农历一年的最后一天。窗花映着一桌年夜饭，给最后到家的人留了一双筷子。',
    ['#fff1da','#482025','#9e2035','#724240'],['#42202c','#fff6d9','#ffca73','#f1c1ab','#40161e']),
  edition('lantern','元宵','鱼灯入市','正月十五。一尾鱼灯穿过夜市，身后的整条街也亮了起来。',
    ['#fff2f0','#471d39','#a22a59','#754159'],['#302342','#fff4e5','#ffb777','#f0bedb','#442038']),
  edition('valentine','情人节','玫瑰缄言','2 月 14 日。信封里藏着一瓣玫瑰，写给你的那句话留在了纸上。',
    ['#fff0f3','#46162e','#a01d4b','#80405b'],['#412136','#fff1f5','#ffa7bf','#f3c3d1','#4c1023']),
  edition('women','妇女节','星海领航','3 月 8 日。女航天员回望地球，蓝色的弧线从星海中升起。',
    ['#f2efff','#211947','#5942a7','#544879'],['#212241','#f9f5ff','#b8caff','#d3c5f6','#151d46']),
  edition('arbor','植树节','春泥初绿','3 月 12 日。雨靴旁的土刚刚翻过，一株新苗在风里舒展叶子。',
    ['#edf7e6','#163927','#266336','#3c6046'],['#19392c','#f1ffe6','#b4ea82','#c9e0b7','#183924']),
  edition('qingming','清明','溪桥听雨','清明节气当日。细雨落在柳梢和石桥上，水面一圈圈漾开。',
    ['#edf6f2','#203936','#275d57','#47615e'],['#223638','#e9fcf6','#97d8cc','#c1d9cf','#153e36']),
  edition('easter','复活节','草间寻彩','按西方教会历法，春季的一个星期日。小兔钻进草丛，露出几枚彩蛋。',
    ['#f5f6e6','#293820','#5b6326','#505e43'],['#29372e','#fffae7','#e4e988','#d2dfb8','#2c3715']),
  edition('labor','劳动节','海港晨班','5 月 1 日。岸边的起重机伸向海面，码头迎来清晨第一班船。',
    ['#edf5f7','#183047','#135d7a','#3d576c'],['#203242','#fff8e7','#ffc067','#c0d9ed','#40291c']),
  edition('youth','青年节','梧桐时光','5 月 4 日。校园钟楼的钟声穿过梧桐树，树影铺满了上课的路。',
    ['#f0f6ea','#192f35','#1e6055','#445f54'],['#1c383f','#efffed','#94e2cb','#b5d8c6','#123c3a']),
  edition('mother','母亲节','花房留香','5 月第二个星期日。花房里一簇簇康乃馨，挑一枝带回家。',
    ['#fff2ed','#472236','#9c354d','#774153'],['#3c2939','#fff0ec','#ffbbbd','#f3c7cb','#4a1e32']),
  edition('children','儿童节','云端乐园','6 月 1 日。摩天轮升过游乐园的屋顶，最高处能看见整片天空。',
    ['#eaf8ff','#143250','#175d92','#395d73'],['#242f50','#fff9f2','#ffdc77','#c2d8fa','#3d2742']),
  edition('father','父亲节','并肩出海','6 月第三个星期日。父子俩扬帆出海，把岸边的灯塔记在心里。',
    ['#e7f6ff','#132d49','#005b83','#365876'],['#193344','#f1fcff','#93e0ff','#bed7ed','#093753']),
  edition('qixi','七夕','星河鹊渡','农历七月初七。喜鹊在银河上架起一座桥，让隔岸的两颗星相见。',
    ['#f2efff','#291e49','#6940a1','#5e4e79'],['#282340','#fcf4ff','#f0b6ff','#d4c6ef','#361e50']),
  edition('teachers','教师节','粉笔余音','9 月 10 日。黑板前的课讲完了，窗边的书还翻在那一页。',
    ['#eff6e9','#183432','#155d49','#385d52'],['#1e3735','#fff6da','#ffe095','#c3ddc8','#253823']),
  edition('national','国庆节','京城华彩','10 月 1 日至 3 日。天安门前红旗招展，焰火点亮北京的天际线。',
    ['#fff4df','#461d19','#ac2518','#774432'],['#3e2425','#fff6d9','#ffd273','#f3cfad','#481710']),
  edition('double9','重阳','菊径登高','农历九月初九。沿秋山的小径拾级而上，塔下的菊花正盛。',
    ['#fcf3df','#3d291d','#87421d','#664c36'],['#392f27','#fff6e1','#ffcf7d','#eacfa8','#412212']),
  edition('halloween','万圣夜','南瓜古堡','10 月 31 日。南瓜灯照亮古堡前的小路，今晚的口令是不给糖就捣蛋。',
    ['#f7effe','#301d3d','#743286','#65436e'],['#2c203c','#fff4e0','#ffb262','#ebc9f5','#431f30']),
  edition('thanks','感恩节','谷仓金秋','按美国习俗，11 月第四个星期四。谷仓装满了收成，丰盛的一餐等着大家。',
    ['#fff4dc','#402617','#874015','#704826'],['#3b3028','#fff6dd','#ffc683','#edd0a9','#3e201a']),
  edition('solstice','冬至','雪巷饺香','冬至节气当日。白雪落在巷子里，饺子铺的灯还亮着。',
    ['#edf5fb','#18314a','#2c537e','#3d5571'],['#24364b','#fff9ed','#ffd5a4','#c6d9ef','#352326']),
];

function edition(id,title,subtitle,detail,day,night) {
  const palette=([paper,ink,accent,muted,buttonInk='#ffffff'],dark)=>({
    paper,ink,accent,muted,buttonInk,soft:accent+(dark?'1a':'14'),subtle:accent+(dark?'38':'28'),
  });
  return {id,title,subtitle,detail,light:palette(day,false),dark:palette(night,true)};
}

// Gregorian MMDD for 春节, 端午, 七夕, 中秋, 重阳, 清明, 冬至, 北方小年,
// 腊八 (zero or two occurrences in some civil years). Derived from the first
// regular lunar months and solar terms at https://www.hko.gov.hk/en/gts/time/conversion.htm
// Some older ICU releases disagree by a day, e.g. on Lunar New Year 2027.
const calendar = {
  2024: [210, 610, 810, 917, 1011, 404, 1221, 202, 118],
  2025: [129, 531, 829, 1006, 1029, 404, 1221, 122, 107],
  2026: [217, 619, 819, 925, 1018, 405, 1222, 210, 126],
  2027: [206, 609, 808, 915, 1008, 405, 1222, 130, 115],
  2028: [126, 528, 826, 1003, 1026, 404, 1221, 119, 104],
  2029: [213, 616, 816, 922, 1016, 404, 1221, 206, 122],
  2030: [203, 605, 805, 912, 1005, 405, 1222, 126, 111],
  2031: [123, 624, 824, 1001, 1024, 405, 1222, 116, 101],
  2032: [211, 612, 812, 919, 1012, 404, 1221, 204, 120],
  2033: [131, 601, 801, 908, 1001, 404, 1221, 123, 108],
  2034: [219, 620, 820, 927, 1020, 405, 1222, 211, 127],
  2035: [208, 610, 810, 916, 1009, 405, 1222, 131, 116],
  2036: [128, 530, 828, 1004, 1027, 404, 1221, 120, 105],
  2037: [215, 618, 817, 924, 1017, 404, 1221, 207, 123],
  2038: [204, 607, 807, 913, 1007, 405, 1222, 127, 112],
  2039: [124, 527, 826, 1002, 1026, 405, 1222, 117, 102],
  2040: [212, 614, 814, 920, 1014, 404, 1221, 205, 121],
  2041: [201, 603, 803, 910, 1003, 404, 1221, 125, 110, 1230],
  2042: [122, 622, 822, 928, 1022, 404, 1222, 114, 0],
  2043: [210, 611, 811, 917, 1011, 405, 1222, 202, 118],
  2044: [130, 531, 731, 1005, 1029, 404, 1221, 122, 107],
  2045: [217, 619, 819, 925, 1018, 404, 1221, 209, 125],
  2046: [206, 608, 808, 915, 1008, 404, 1222, 129, 114],
  2047: [126, 529, 827, 1004, 1027, 405, 1222, 118, 103],
  2048: [214, 615, 816, 922, 1016, 404, 1221, 206, 122],
  2049: [202, 604, 805, 911, 1005, 404, 1221, 126, 111],
  2050: [123, 623, 823, 930, 1024, 404, 1222, 116, 101],
};

function fromSystem(year,month,day) {
  try {
    const format=new Intl.DateTimeFormat('en-US-u-ca-chinese-nu-latn',{
      month:'numeric',day:'numeric',timeZone:'Asia/Shanghai',
    });
    if(format.resolvedOptions().calendar!=='chinese')return '';
    const lunar=offset=>{
      // Noon in China on the user's civil date. Do not parse the numeric
      // prefix of a leap month such as "5bis" as a regular month.
      const parts=format.formatToParts(Date.UTC(year,month-1,day+offset,4));
      const m=parts.find(p=>p.type==='month')?.value;
      const d=Number(parts.find(p=>p.type==='day')?.value);
      return Number(m)*100+d;
    };
    const md=lunar(0);
    if(md>=101&&md<=107)return 'spring';
    if(md>=1229&&lunar(1)===101)return 'eve';
    return ({115:'lantern',505:'dragon',707:'qixi',815:'moon',909:'double9',1208:'laba',1223:'kitchen'})[md]||'';
  } catch {
    return '';
  }
}

function traditional(year,month,day) {
  const row=calendar[year];
  if(!row)return fromSystem(year,month,day);
  const [spring,dragon,qixi,moon,double9,qingming,solstice,kitchen,laba,secondLaba]=row;
  const md=month*100+day;
  const since=(Date.UTC(year,month-1,day)-Date.UTC(year,Math.floor(spring/100)-1,spring%100))/86400000;
  if(since===-1)return 'eve';
  if(since>=0&&since<7)return 'spring';
  if(since===14)return 'lantern';
  if(md===dragon)return 'dragon';
  if(md===qixi)return 'qixi';
  if(md===moon)return 'moon';
  if(md===double9)return 'double9';
  if(md===qingming)return 'qingming';
  if(md===solstice)return 'solstice';
  if(md===kitchen)return 'kitchen';
  if(md===laba||md===secondLaba)return 'laba';
  return '';
}

// Gregorian computus. https://aa.usno.navy.mil/faq/easter
function westernEaster(year) {
  const century=Math.floor(year/100),cycle=year%19;
  const correction=Math.floor((century-Math.floor((century+8)/25)+1)/3);
  let moon=(19*cycle+century-Math.floor(century/4)-correction+15)%30;
  if(moon===29||(moon===28&&cycle>=11))moon--;
  const weekday=(year+Math.floor(year/4)+moon+2-century+Math.floor(century/4))%7;
  const marchDay=28+moon-weekday;
  return marchDay<=31?300+marchDay:400+marchDay-31;
}

const fixed={
  101:'newyear',214:'valentine',308:'women',312:'arbor',501:'labor',504:'youth',
  601:'children',910:'teachers',1001:'national',1002:'national',1003:'national',
  1031:'halloween',1224:'christmas',1225:'christmas',1231:'newyear',
};

// Delivery order is deliberate. On an overlap, a traditional festival wins
// automatic selection; the gallery can still offer every edition for today.
/** @param {Date | number} date */
function festivalsOn(date=new Date()) {
  const d=typeof date==='number'?new Date(date):date;
  if(!(d instanceof Date)||!Number.isFinite(d.getTime()))return [];
  const y=d.getFullYear(),m=d.getMonth()+1,day=d.getDate();
  const md=m*100+day,weekday=d.getDay(),week=Math.ceil(day/7);
  const matches=[traditional(y,m,day),fixed[md]];
  if(m===5&&weekday===0&&week===2)matches.push('mother');
  if(m===6&&weekday===0&&week===3)matches.push('father');
  if(m===11&&weekday===4&&week===4)matches.push('thanks');
  if((m===3||m===4)&&y>=1583&&md===westernEaster(y))matches.push('easter');
  return matches.filter(Boolean);
}

/** @param {Date | number} date */
function festivalFor(date=new Date()) {
  return festivalsOn(date)[0]||'';
}

module.exports={festivals,festivalFor,festivalsOn};
