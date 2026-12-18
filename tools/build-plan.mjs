/* 合并 4 批培养方案 → data/plan.json */
import fs from 'node:fs';
import p1 from './plan-1.mjs';
import p2 from './plan-2.mjs';
import p3 from './plan-3.mjs';
import p4 from './plan-4.mjs';
import { matchJobs } from './jobs.mjs';

const base = JSON.parse(fs.readFileSync('data/base.json', 'utf8'));
const jobs = {};
const miss = [];
[...new Set(base.majors.map((m) => m.name))].forEach((n) => {
  const j = matchJobs(n);
  if (j) jobs[n] = j;
  else miss.push(n);
});
if (miss.length) throw new Error('岗位规则未覆盖：' + miss.join('、'));

const out = {
  meta: {
    credit: { 本科: [8, 10, 12, 14, 15, 15, 13, 13], 专科: [10, 12, 15, 18, 20, 25] },
    labels: ['课内', '第二课堂', '认证', '自主', '在岗'],
  },
  jobs,
  families: {},
};

for (const src of [p1, p2, p3, p4]) {
  for (const [k, v] of Object.entries(src)) {
    if (out.families[k]) throw new Error('重复族：' + k);
    if (v.length !== 8) throw new Error(k + ' 学期数不是 8：' + v.length);
    v.forEach((sem, i) => {
      if (sem.no !== i + 1) throw new Error(k + ' 学期序号错：' + sem.no);
      if (!sem.goals || sem.goals.length !== 3) throw new Error(k + ' 第' + sem.no + '学期目标数不是 3');
      sem.goals.forEach((g) => {
        if (!g.s || !g.t || !g.sk || !g.target) throw new Error(k + ' 目标字段缺失');
      });
    });
    out.families[k] = v;
  }
}

fs.writeFileSync('data/plan.json', JSON.stringify(out), 'utf8');
const size = fs.statSync('data/plan.json').size;
const fams = Object.keys(out.families).length;
const goals = Object.values(out.families).reduce((a, v) => a + v.reduce((b, s) => b + s.goals.length, 0), 0);
console.log(JSON.stringify({ families: fams, goals, bytes: size, kb: (size / 1024).toFixed(1) }));
console.log(Object.keys(out.families).join(' '));
