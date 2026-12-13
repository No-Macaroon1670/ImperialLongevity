// 交接月体检：同一政权里，后帝的即位月早于前帝的卒月，多半是「农历月份数字配了公历卒日」。
//
// 2026-12 审出 41 处：前帝卒日已换算成公历（如唐太宗 649-07-10），后帝即位却照抄史书的
// 农历月份（高宗「六月」即位记成 649-06），于是后帝比前帝早一个月登基。这类错误肉眼难查，
// 泳道图又会把 0.5 年内的重叠就地挤压掉，所以单独立此检。
//
// 用法（仓库根目录）：node tools/lint-handover.mjs
// 判据只用月份：后帝首段在位起月 < 前帝卒月，且前帝没有记退位日（z）。
// 真并立、复辟、记录顺序不按即位先后的几处列在 KNOWN，各注理由；新增例外须写明为何不是换算错。

import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { EMPERORS } = await import(pathToFileURL(resolve(ROOT, 'js/data.js')).href);

const KNOWN = new Map([
  ['东昏侯>齐和帝', '并立：和帝 501 年于江陵称帝，东昏侯年底才在建康被杀'],
  ['隋炀帝>隋恭帝', '并立：李渊 617 年于长安立恭帝，炀帝 618 年才在江都被弑'],
  ['唐中宗>唐睿宗', '睿宗两段在位，首段 684 年早于中宗复辟'],
  ['闽景宗>闽天德帝', '并立：王延政 943 年于建州称帝'],
  ['天顺帝>元文宗', '并立：两都之战，文宗 1328 年 10 月于大都即位，上都 11 月才降'],
  ['元文宗>元明宗', '记录顺序：文宗两段在位，夹着明宗 1329 年的短暂在位'],
  ['明英宗>明代宗', '记录顺序：英宗两段在位，代宗在土木之变后即位'],
  ['绍武帝>永历帝', '并立：绍武与永历同年分别在广州、肇庆称帝'],
]);

const ym = (p) => p.year * 12 + p.month;
const fmt = (p) => (p.year <= 0 ? '前' + (1 - p.year) : p.year) + '-' + String(p.month).padStart(2, '0');
let bad = 0, known = 0;
for (let i = 1; i < EMPERORS.length; i++) {
  const p = EMPERORS[i - 1], s = EMPERORS[i];
  if (p.dynKey !== s.dynKey) continue;
  const sa = s.reigns[0].s, pe = p.reigns[p.reigns.length - 1].e;
  if (!sa || !sa.month || !p.death || !p.death.month || pe) continue;
  if (ym(sa) >= ym(p.death)) continue;
  const key = (p.temple || p.name) + '>' + (s.temple || s.name);
  if (KNOWN.has(key)) { known++; continue; }
  bad++;
  console.log(`  ✗ ${s.dynKey}  ${p.temple || p.name} 卒 ${fmt(p.death)}，${s.temple || s.name} 即位 ${fmt(sa)}：即位月早于前帝卒月，多半是农历月份未换算`);
}
console.log(`交接月体检：${bad} 处问题（另有 ${known} 处已知并立／复辟，见 KNOWN）`);
process.exit(bad ? 1 : 0);
