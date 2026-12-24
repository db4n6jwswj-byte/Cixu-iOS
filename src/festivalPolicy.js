'use strict';

// Names and colours belong to the artwork. Keep selection and appearance
// preferences in the host, so looking up a date can never modify a setting.
const festivals = [
  {
    id: 'spring', title: '春节', subtitle: '灯暖新岁',
    detail: '正月初一至初七。朱红窗花映着两盏纱灯，剪纸里的梅花一直开到窗外。',
    light: {paper:'#fff2e9',ink:'#411c23',accent:'#ad2833',muted:'#75434a',soft:'#b3432912',buttonInk:'#ffffff',subtle:'#a83b2926'},
    dark: {paper:'#37262e',ink:'#fff0dc',accent:'#ffac94',muted:'#edc5bb',soft:'#ffd7ad1d',buttonInk:'#471924',subtle:'#ffbe9a38'},
  },
  {
    id: 'dragon', title: '端午', subtitle: '竞渡青江',
    detail: '农历五月初五。桨尖齐齐入水，龙舟划过青绿的江面，岸边菖蒲的长叶也随风俯下身。',
    light: {paper:'#e9f7f1',ink:'#0b3336',accent:'#006b5d',muted:'#325e5d',soft:'#13706014',buttonInk:'#ffffff',subtle:'#17635928'},
    dark: {paper:'#173238',ink:'#edfff6',accent:'#7fe6c9',muted:'#b4d5cd',soft:'#a1ffe11a',buttonInk:'#073832',subtle:'#a9f2da38'},
  },
  {
    id: 'moon', title: '中秋', subtitle: '桂影浮光',
    detail: '农历八月十五。月亮升到桂枝旁，玉兔抬头望月，水面留下一道细碎的金光。',
    light: {paper:'#eef0fc',ink:'#1b2548',accent:'#4a4ea0',muted:'#48547a',soft:'#38428313',buttonInk:'#ffffff',subtle:'#41458326'},
    dark: {paper:'#262c49',ink:'#fff9eb',accent:'#ffda88',muted:'#ccd0e9',soft:'#ccd3ff1d',buttonInk:'#302341',subtle:'#d9ddff38'},
  },
  {
    id: 'christmas', title: '圣诞', subtitle: '雪夜来信',
    detail: '12 月 24 日、25 日。借用老式圣诞贺卡里的雪景与常青树，一颗星照着林间亮灯的小屋。',
    light: {paper:'#eef6fa',ink:'#142c40',accent:'#116151',muted:'#39576a',soft:'#1f557114',buttonInk:'#ffffff',subtle:'#28587225'},
    dark: {paper:'#1b3042',ink:'#f3fcff',accent:'#a3e6cc',muted:'#bdd4e5',soft:'#b1eeff1a',buttonInk:'#0f332d',subtle:'#b1eeff38'},
  },
];

// Gregorian month * 100 + day for 正月初一, 五月初五, 八月十五.
// https://www.hko.gov.hk/en/gts/time/conversion.htm
// Keep these civil dates authoritative even on devices with Chinese-calendar
// support. Some ICU releases place Lunar New Year 2027 and 2030 a day off.
const calendar = {
  2024: [210,610,917], 2025: [129,531,1006], 2026: [217,619,925],
  2027: [206,609,915], 2028: [126,528,1003], 2029: [213,616,922],
  2030: [203,605,912], 2031: [123,624,1001], 2032: [211,612,919],
  2033: [131,601,908], 2034: [219,620,927], 2035: [208,610,916],
  2036: [128,530,1004],
};

function fromSystem(year, month, day) {
  try {
    const format = new Intl.DateTimeFormat('en-US-u-ca-chinese-nu-latn', {
      month:'numeric', day:'numeric', timeZone:'Asia/Shanghai',
    });
    if (format.resolvedOptions().calendar !== 'chinese') return '';
    // Evaluate noon in China on the user's local civil date. Comparing the
    // whole month token also avoids matching a leap month such as "5bis".
    const parts = format.formatToParts(Date.UTC(year,month-1,day,4));
    const lunar = parts.find(p=>p.type==='month')?.value;
    const date = Number(parts.find(p=>p.type==='day')?.value);
    if (lunar==='1' && date>=1 && date<=7) return 'spring';
    if (lunar==='5' && date===5) return 'dragon';
    if (lunar==='8' && date===15) return 'moon';
  } catch {
    // Some engines cannot format lunar dates at all.
  }
  return '';
}

/** @param {Date | number} date */
function festivalFor(date = new Date()) {
  const d = typeof date==='number' ? new Date(date) : date;
  if (!(d instanceof Date) || !Number.isFinite(d.getTime())) return '';
  const y = d.getFullYear(), m = d.getMonth()+1, day = d.getDate();
  if (m===12 && (day===24 || day===25)) return 'christmas';
  if (![1,2,5,6,9,10].includes(m)) return '';
  const dates = calendar[y];
  if (!dates) return fromSystem(y,m,day);
  if (m<=2) {
    // Count days across 31 January without DST or timezone offsets.
    const ordinal = md => md > 200 ? md-200+31 : md-100;
    const age = ordinal(m*100+day)-ordinal(dates[0]);
    return age>=0 && age<7 ? 'spring' : '';
  }
  if (dates[1]===m*100+day) return 'dragon';
  if (dates[2]===m*100+day) return 'moon';
  return '';
}

module.exports = {festivals, festivalFor};
