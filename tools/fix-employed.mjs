/* 按年级补齐学生去向状态（确定性，可重复执行） */
import fs from 'node:fs';

const FILE = 'data/works.json';
const db = JSON.parse(fs.readFileSync(FILE, 'utf8'));

/* 目标比例：大四就业多、大三以实习为主、大二少量实习 */
const PLAN = {
  2022: { 已录用: 0.35, 实习中: 0.18 },
  2023: { 已录用: 0.08, 实习中: 0.05 },
  2024: { 已录用: 0, 实习中: 0.01 },
};

/* 大二不该有「已录用」，先归正为实习中 */
let fixed = 0;
db.students.forEach((s) => {
  if (Number(s.grade) === 2024 && s.employed === '已录用') { s.employed = '实习中'; fixed++; }
});

const byGrade = {};
db.students.forEach((s) => {
  const g = Number(s.grade) || 0;
  (byGrade[g] = byGrade[g] || []).push(s);
});

const stats = {};
Object.keys(byGrade).forEach((g) => {
  const list = byGrade[g].slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const plan = PLAN[g] || { 已录用: 0, 实习中: 0 };
  const res = {};
  Object.keys(plan).forEach((kind) => {
    const target = Math.round(list.length * plan[kind]);
    const have = list.filter((s) => s.employed === kind).length;
    let need = Math.max(0, target - have);
    for (const s of list) {
      if (need <= 0) break;
      if (s.employed) continue;             /* 已有状态不覆盖 */
      s.employed = kind;
      need--;
    }
    res[kind] = list.filter((s) => s.employed === kind).length;
  });
  /* 未列入 plan 的状态（如 2024 的已录用）已在上方归正 */
  stats[g] = { total: list.length, ...res, 空: list.filter((s) => !s.employed).length };
});

fs.writeFileSync(FILE, JSON.stringify(db), 'utf8');

const all = { 已录用: 0, 实习中: 0, 空: 0 };
db.students.forEach((s) => { all[s.employed || '空']++; });
console.log('归正大二已录用：', fixed, '人');
console.log('分年级：', JSON.stringify(stats));
console.log('全站：', JSON.stringify(all), '总计', db.students.length);
console.log('就业占比', (all['已录用'] / db.students.length * 100).toFixed(1) + '%',
  '实习占比', (all['实习中'] / db.students.length * 100).toFixed(1) + '%');
