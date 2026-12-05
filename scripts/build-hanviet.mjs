// Builds src/data/hanviet.json: the Hán-Việt reading of every word of the course.
// Source: the readings shown on nhaihsk.com's HSK 4 vocabulary lessons (used with the site owner's permission),
// saved as data-raw/nhaihsk/part*.json ({ L<n>: [[hanzi, 'HÁN VIỆT'], ...] }).
// A word nhaihsk does not have is composed from the readings of its characters seen in nhaihsk's words
// (the most frequent one), with a few characters and words set by hand below.
// Run: node scripts/build-hanviet.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ALL_WORDS } from '../src/lessons.js';

const RAW = 'data-raw/nhaihsk';
const HAN = /[㐀-鿿]/;

// characters nhaihsk's words never show
const CHAR = {
  刚: 'CƯƠNG', 麻: 'MA', 像: 'TƯỢNG', 厌: 'YẾM', 顿: 'ĐỐN', 挺: 'ĐĨNH', 们: 'MÔN', 判: 'PHÁN', 赚: 'TRÁM', 沙: 'SA',
  白: 'BẠCH', 馒: 'MAN', 肤: 'PHU', 尝: 'THƯỜNG', 幅: 'PHÚC', 血: 'HUYẾT', 掉: 'TRẠO', 纸: 'CHỈ', 傅: 'PHÓ', 馆: 'QUÁN',
  命: 'MỆNH', 弃: 'KHÍ', 篇: 'THIÊN', 拜: 'BÁI', 橡: 'TƯỢNG', 糖: 'ĐƯỜNG', 农: 'NÔNG', 村: 'THÔN', 乡: 'HƯƠNG', 吹: 'XUY',
  勺: 'CHƯỚC', 半: 'BÁN', 遍: 'BIẾN', 稍: 'SAO', 膏: 'CAO', 丢: 'ĐÂU', 桶: 'DŨNG', 响: 'HƯỞNG', 厕: 'XÍ', 弄: 'LỘNG',
  敲: 'XAO', 骗: 'PHIẾN', 懒: 'LÃN', 羞: 'TU', 谅: 'LƯỢNG', 输: 'THÂU', 云: 'VÂN', 竞: 'CẠNH', 秒: 'MIỂU', 桥: 'KIỀU',
  危: 'NGUY', 险: 'HIỂM', 警: 'CẢNH', 饺: 'GIẢO', 刀: 'ĐAO', 舞: 'VŨ', 蹈: 'ĐẠO', 抬: 'ĐÀI', 胳: 'CÁCH', 膊: 'BÁC',
  占: 'CHIẾM', 羽: 'VŨ', 怜: 'LIÊN', 鸭: 'ÁP', 杯: 'BÔI', 存: 'TỒN', 钥: 'THƯỢC', 匙: 'THI',
};
// words whose characters read differently here (by their pinyin)
const WORD = { 假: 'GIẢ', 放暑假: 'PHÓNG THỬ GIÁ', 干: 'CÁN', 干活儿: 'CÁN HOẠT NHI', 干杯: 'CAN BÔI', 当: 'ĐƯƠNG' };
// no settled Hán-Việt reading: left out
const SKIP = new Set(['嗯', '咱们', '脏']);

const words = {};
for (const f of fs.readdirSync(RAW).filter((f) => f.endsWith('.json')).sort()) {
  for (const rows of Object.values(JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')))) {
    for (const [h, r] of rows) words[h] ??= r.trim().replace(/\s+/g, ' ').toUpperCase();
  }
}
const seen = {};
for (const [h, r] of Object.entries(words)) {
  const cs = [...h].filter((c) => HAN.test(c));
  const ss = r.split(' ');
  if (cs.length === ss.length) cs.forEach((c, i) => ((seen[c] ??= {})[ss[i]] = (seen[c][ss[i]] || 0) + 1));
}
const charReading = (c) => CHAR[c] || (seen[c] && Object.entries(seen[c]).sort((a, b) => b[1] - a[1])[0][0]);

const out = {};
const missing = [];
for (const [h] of ALL_WORDS) {
  if (SKIP.has(h)) continue;
  if (WORD[h] || words[h]) {
    out[h] = WORD[h] || words[h];
    continue;
  }
  const syl = [...h].filter((c) => HAN.test(c)).map(charReading);
  if (syl.length && syl.every(Boolean)) out[h] = syl.join(' ');
  else missing.push(h);
}
fs.writeFileSync('src/data/hanviet.json', JSON.stringify(out, null, 0).replace(/","/g, '",\n"') + '\n');
console.log(`${Object.keys(out).length}/${ALL_WORDS.length} từ có Hán-Việt` + (missing.length ? `; thiếu: ${missing.join(' ')}` : ''));
