/* ============================================================
   乐业 · 组件层
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.App;
  const { icon, esc, Q, Store, IDX, num, fmtDate, relTime, pct, clamp, $, $$, jobName } = A;

  const ME = 'S01';

  /* ---------------- 顶部栏 ---------------- */
  function head(opts) {
    const o = opts || {};
    if (o.back) {
      /* search: 在标题与右侧按钮之间插一条可输入的搜索框（页面内过滤，不跳转） */
      const bar = o.search
        ? `<div class="hd__bar hd__bar--search">
            <button class="hd__back" data-back aria-label="返回">${icon('back')}</button>
            <div class="hd__title">${esc(o.title || '')}</div>
            <div class="hd__search hd__search--inp">
              ${icon('search')}<input id="hdq" placeholder="${esc(o.search.ph || '')}" value="${esc(o.search.value || '')}" autocomplete="off">
            </div>
            ${o.right || ''}
          </div>`
        : `<div class="hd__bar">
            <button class="hd__back" data-back aria-label="返回">${icon('back')}</button>
            <div class="hd__title">${esc(o.title || '')}</div>
            ${o.right || ''}
          </div>`;
      return `<header class="hd">${bar}</header>`;
    }
    const un = Q.unread();
    return `<header class="hd">
      <div class="hd__bar">
        <div class="hd__brand">
          <span class="hd__logo">${icon('logo')}</span>
          <span class="hd__name">乐业</span>
        </div>
        ${o.noSearch ? '<span class="hd__spacer"></span>' : `<a class="hd__search" href="#/search" data-link>${icon('search')}<span>搜索成果、岗位、同学</span></a>`}
        <a class="hd__btn hd__btn--bell" href="#/notifications" data-link aria-label="消息">
          ${icon('bell')}${un ? `<i class="hd__dot">${un}</i>` : ''}
        </a>
      </div>
      ${o.channel ? channels(o.channel, { city: o.city }) : ''}
    </header>`;
  }

  const CHANNELS = [
    { k: 'follow', t: '关注' },
    { k: 'recommend', t: '推荐' },
    { k: 'city', t: '本市' },
    { k: 'school', t: '本校' },
    { k: 'rank', t: '榜单' },
  ];

  function channels(active, opts) {
    const o = opts || {};
    /* 「本市」标签显示当前城市名（切换城市后同步） */
    const label = (c) => (c.k === 'city' && o.city ? String(o.city).replace('市', '') : c.t);
    return `<nav class="ch" id="channels">${CHANNELS.map((c) =>
      `<button class="ch__i${c.k === active ? ' on' : ''}" data-ch="${c.k}">${esc(label(c))}</button>`).join('')}</nav>`;
  }

  /* ---------------- 底部导航 ---------------- */
  const TABS = [
    { k: 'home', t: '首页', i: 'home', href: '#/' },
    { k: 'jobs', t: '岗位', i: 'jobs', href: '#/jobs' },
    { k: 'publish', t: '发布', i: 'plus', href: '#/publish', fab: true },
    { k: 'msg', t: '消息', i: 'msg', href: '#/notifications', num: () => Q.unread() },
    { k: 'me', t: '我的', i: 'user', href: '#/me' },
  ];

  function tabbar(active) {
    return `<nav class="tb">${TABS.map((t) => {
      if (t.fab) {
        return `<a class="tb__fab" href="${t.href}" aria-label="${t.t}"><i>${icon(t.i)}</i></a>`;
      }
      const n = t.num ? t.num() : 0;
      return `<a class="tb__i${t.k === active ? ' on' : ''}" href="${t.href}">
        ${icon(t.i)}<span>${t.t}</span>${n ? `<span class="tb__num">${n}</span>` : ''}</a>`;
    }).join('')}</nav>`;
  }

  /* ---------------- 成果视频卡（双列流） ---------------- */
  /**
   * 参考小红书/抖音的信息流：封面为主体，叠加播放键、时长、播放量，
   * 下方三行——标题、作者（头像+姓名）、专业。
   */
  /* 只取姓（列表页保留隐私，想看全名点进简历） */
  function surname(n) {
    const t = String(n || '').trim();
    if (!t) return '';
    const two = ['欧阳', '司马', '上官', '诸葛', '东方', '皇甫',
      '公孙', '慕容', '长孙', '宇文', '司徒', '夏侯', '尉迟'];
    if (two.includes(t.slice(0, 2))) return t.slice(0, 2);
    return t.slice(0, 1);
  }

  /* 点赞数紧凑格式：1213 → 1.2k，省出横向空间给教师名 */
  function likeNum(n) {
    const v = Number(n) || 0;
    if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + 'w';
    if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(v);
  }

  /* 点赞按钮：卡片内共用，带实时状态 */
  function likeBtn(w, withNum) {
    const on = Q.isLiked('w:' + w.id);
    const n = (w.likes || 0) + (on ? 1 : 0);
    return `<button class="vc__act vc__like${on ? ' on' : ''}" data-cact="like" data-w="${w.id}" aria-label="点赞">${icon('heart', 'ico', 16)}<i>${likeNum(n)}</i></button>`;
  }

  function vcard(w, opts) {
    const o = opts || {};
    if (o.wide) return vcardWide(w, o);
    const st = IDX.student[w.studentId] || {};
    const mj = IDX.major[w.majorId] || {};
    const sch = IDX.school[w.schoolId] || {};
    const tc = IDX.teacher[w.teacherId] || {};
    const shots = (w.images || [w.cover]).slice(0, 3);
    return `<article class="vc" data-w="${w.id}">
      <a class="vc__media" href="#/work/${w.id}" data-link style="aspect-ratio:${o.ratio || '4 / 3'}">
        <img class="vc__main" src="${esc(shots[0])}" alt="${esc(w.title)}" loading="lazy">
        ${shots.length > 1 ? `<img class="vc__sub" src="${esc(shots[1])}" alt="" loading="lazy">` : ''}
        ${shots.length > 2 ? `<img class="vc__sub vc__sub--2" src="${esc(shots[2])}" alt="" loading="lazy">` : ''}
        <span class="vc__play">${icon('play', 'ico', 15)}</span>
      </a>
      <div class="vc__body">
        <a class="vc__t" href="#/work/${w.id}" data-link>${esc(w.title)}</a>
        <div class="vc__org">${o.onlyCollege
          ? esc(mj.name || '')
          : `${esc(sch.name || '')}<i>·</i>${esc(mj.name || '')}`}</div>
        ${o.author
          ? `<div class="vc__who">
              <a class="vc__wholink" href="#/space/${st.id}" data-link>
                <img src="${esc(st.avatar || '')}" alt="" loading="lazy"><b>${esc(st.name || '')}</b>
              </a>
              <i class="sep">·</i>
              <a class="vc__whoT n--tch" href="#/teacher/${tc.id}" data-link>${esc(tc.name || '—')}</a>
              ${likeBtn(w)}
            </div>`
          : `<div class="vc__au">
              <a class="vc__aun n--stu" href="#/space/${st.id}" data-link>${esc(st.name || '')}</a><i class="sep">·</i><a class="vc__aut n--tch" href="#/teacher/${tc.id}" data-link>${esc(tc.name || '—')}</a>
              ${likeBtn(w)}
            </div>`}
      </div>
    </article>`;
  }

  /* 学校名：一律使用全称，溢出交给 CSS 省略号处理 */
  function shortSchool(n) {
    return String(n || '');
  }

  /* 学院简称：去掉「学院」后缀，压缩到 4-6 字 */
  function shortCollege(n) {
    return String(n || '')
      .replace('电子信息工程学院', '电子信息')
      .replace('物联网工程学院', '物联网')
      .replace('通信工程学院', '通信工程')
      .replace('光电工程学院', '光电工程')
      .replace('信息安全学院', '信息安全')
      .replace('信息工程学院', '信息工程')
      .replace('物联网技术学院', '物联网技术')
      .replace('人工智能与数据科学学院', '人工智能')
      .replace('数字创意与动画学院', '数字创意')
      .replace('网络空间安全学院', '网络安全')
      .replace('影视与传媒学院', '影视传媒')
      .replace('计算机学院', '计算机');
  }

  /* 专业简称：保证双列宽度下不截断 */
  function shortMajor(n) {
    return String(n || '')
      .replace('数字媒体艺术', '数媒艺术')
      .replace('计算机科学与技术', '计算机')
      .replace('视觉传达设计', '视传设计')
      .replace('电子信息工程', '电信工程')
      .replace('机械设计制造及其自动化', '机械设计')
      .replace('新闻传播学', '新闻传播');
  }

  /* 双列瀑布：按累计高度分列，制造轻微错落 */
  function feed(list, opts) {
    const o = opts || {};
    if (!list || !list.length) return '';
    const cols = [[], []];
    let h0 = 0, h1 = 0;
    list.forEach((w, i) => {
      const est = (i % 3 === 1 ? 250 : 210) + 18;   /* 标题单行 + 学校学院行 */
      if (h0 <= h1) { cols[0].push(w); h0 += est; }
      else { cols[1].push(w); h1 += est; }
    });
    if (o.wide) return `<div class="vflow vflow--one">${list.map((w) => vcardWide(w, o)).join('')}</div>`;
    const ratios = ['4 / 3', '1 / 1', '4 / 3', '3 / 4'];
    return `<div class="vflow">${cols.map((col, ci) =>
      `<div class="vflow__col">${col.map((w, i) => vcard(w, { ratio: ratios[(i + ci) % 4], author: o.author, stats: o.stats, onlyCollege: o.onlyCollege })).join('')}</div>`
    ).join('')}</div>`;
  }

  /* ---------------- 今日推荐：纵向列表 ---------------- */
  function dailyTop() {
    const list = (A.DB.works.dailyRecommend || []).slice(0, 5);
    if (!list.length) return '';
    return `<section class="top5">
      <div class="top5__hd">
        <h2>今日推荐</h2>
        <a href="#/rank" data-link>更多推荐 ${icon('chevron', 'ico', 13)}</a>
      </div>
      <div class="top5__list">
        ${list.map((d, i) => {
          const s = IDX.student[d.studentId] || {};
          const sch = IDX.school[s.schoolId] || {};
          const mj = IDX.major[s.majorId] || {};
          const job = IDX.job[s.targetJob] || {};
          const works = (A.DB.works.works || []).filter((w) => w.studentId === s.id && w.status === 'approved');
          const rec = (A.DB.works.dailyRecommend || []).find((x) => x.studentId === s.id);
          const rc = rec ? (rec.teacherIds || [rec.teacherId]).filter(Boolean).length : 0;
          return `<a class="t5r" href="#/space/${s.id}" data-link>
            <span class="t5r__no t5r__no--${i + 1}">${i + 1}</span>
            <div class="t5r__main">
              <div class="t5r__l1">
                <b>${esc(s.name || '')}</b>
                <span class="t5r__sch">${esc(sch.short || '')}</span>
                <span class="t5r__job">${esc(jobName(job.name) || '未设定')}</span>
              </div>
              <div class="t5r__l2">
                <span class="t5r__n">${icon('film', 't5r__ic', 14)}<i>${works.length}</i></span>
                <span class="t5r__n">${icon('user', 't5r__ic', 14)}<i>${rc}</i></span>
                <span class="t5r__one">“${esc(s.oneLiner || '')}”</span>
              </div>
            </div>
          </a>`;
        }).join('')}
      </div>
    </section>`;
  }

  /* ---------------- 岗位卡 ---------------- */
  /* 今日推荐：横向 10 人 */
  function recStrip(n) {
    const recs = (A.DB.works.dailyRecommend || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const seen = new Set();
    const list = [];
    recs.forEach((d) => {
      if (seen.has(d.studentId)) return;
      seen.add(d.studentId);
      const st = IDX.student[d.studentId];
      if (st) list.push(st);
    });
    const arr = list.slice(0, n || 10);
    if (!arr.length) return '';
    return `<section class="recstrip">
      <div class="recstrip__hd">
        <h2>今日推荐</h2>
        <a href="#/rank" data-link>更多推荐 ${icon('chevron', 'ico', 13)}</a>
      </div>
      <div class="recstrip__row">
        ${arr.map((st) => {
          const job = (jobName((IDX.job[st.targetJob] || {}).name) || '未设定')
            .replace(/工程师$/, '').replace(/专员$/, '');
          return `<a class="recstrip__it" href="#/space/${st.id}" data-link>
            <img src="${esc(st.avatar || '')}" alt="" loading="lazy">
            <div class="recstrip__n">
              <b>${esc(surname(st.name))}</b>
              <i class="sep">·</i>
              <span>${esc(st.degree || '—')}</span>
            </div>
            <span class="recstrip__job">${esc(job)}</span>
          </a>`;
        }).join('')}
      </div>
    </section>`;
  }

  /* 头部统计：label / value / 可选链接（数字自动格式化，字符串原样输出） */
  function stats(items) {
    return `<div class="me-hd__nums">${items.map(([label, value, href]) => (href
      ? `<a href="${href}" data-link><b>${num(value)}</b><span>${label}</span></a>`
      : `<div><b>${num(value)}</b><span>${label}</span></div>`)).join('')}</div>`;
  }

  /* 宽版成果卡：单列、16:9，标题左日期右，学校专业左、作者与指导教师右 */
  function vcardWide(w, opts) {
    const o = opts || {};
    const st = IDX.student[w.studentId] || {};
    const mj = IDX.major[w.majorId] || {};
    const sch = IDX.school[w.schoolId] || {};
    const tc = IDX.teacher[w.teacherId] || {};
    const shots = (w.images || [w.cover]).slice(0, 3);
    const date = String(w.publishedAt || '').slice(5, 10);
    return `<article class="vc vc--wide" data-w="${w.id}">
      <a class="vc__media" href="#/work/${w.id}" data-link style="aspect-ratio:16 / 9">
        <img class="vc__main" src="${esc(shots[0])}" alt="${esc(w.title)}" loading="lazy">
        ${shots.length > 1 ? `<img class="vc__sub" src="${esc(shots[1])}" alt="" loading="lazy">` : ''}
        <span class="vc__play">${icon('play', 'ico', 16)}</span>
      </a>
      <div class="vc__body">
        <div class="vc__trow">
          <a class="vc__t2" href="#/work/${w.id}" data-link>${esc(w.title)}</a>
          <span class="vc__acts">
            ${likeBtn(w, true)}
            <button class="vc__act" data-cact="cmt" data-w="${w.id}">${icon('msg', 'ico', 16)}<i>${num(w.comments)}</i></button>
          </span>
        </div>
        <div class="vc__mrow">
          <span class="vc__ml">${esc(sch.name || '')}·${esc(mj.name || '')}</span>
          <span class="vc__mr">
            <a class="n--stu" href="#/space/${st.id}" data-link>${esc(st.name || '')}</a><i class="sep">·</i><a class="n--tch" href="#/teacher/${tc.id}" data-link>${esc(tc.name || '—')}</a>
          </span>
        </div>
      </div>
    </article>`;
  }

  /* 关注条目：学生 / 教师 / 企业 / 岗位 共用一套骨架 */
  function followCard(x) {
    const cls = x.kind === 'teacher' ? ' fl--tch' : x.kind === 'company' || x.kind === 'job' ? ' fl--co' : '';
    const img = x.logo ? 'fl__logo' : '';
    return `<div class="fl${cls}">
      <a class="fl__hit" href="${esc(x.href)}" data-link>
        <img src="${esc(x.avatar || '')}" alt=""${img ? ` class="${img}"` : ''}>
        <div class="g1">
          <div class="fl__n"><b class="n--${x.kind === 'teacher' ? 'tch' : x.kind === 'company' || x.kind === 'job' ? 'co' : 'stu'}">${esc(x.name || '')}</b></div>
          <div class="fl__k">${esc(x.meta || '')}</div>
        </div>
      </a>
      <button class="fl__btn${Q.isFollow(x.kind + ':' + x.id) ? ' on' : ''}" data-fk="${esc(x.kind + ':' + x.id)}">${Q.isFollow(x.kind + ':' + x.id) ? '已关注' : '关注'}</button>
    </div>`;
  }

  function jobCard(j, opts) {
    const o = opts || {};
    const co = IDX.company[j.companyId] || {};
    const m = Q.jobMatch(j.id, ME);
    const pass = m >= 80;
    const gap = pass || j.general ? '' : Q.jobGap(j.id, ME);
    const tone = j.general ? 'var(--ink-4)' : pass ? 'var(--jade)' : m >= 60 ? 'var(--brand)' : 'var(--ink-4)';
    return `<article class="job" data-j="${j.id}">
      <a href="#/job/${j.id}" data-link>
        <div class="job__top">
          <img class="job__logo" src="${esc(co.logo || '')}" alt="">
          <div class="g1">
            <div class="job__n">
              <b>${esc(jobName(j.name))}</b>
              <em class="job__req">${esc(j.edu)}<i class="sep">·</i>招 ${j.headcount} 人</em>
            </div>
            <div class="job__co job__co--co">
              <span class="job__coname" data-co="${esc(j.companyId || '')}" role="link" tabindex="0">${esc(co.name)}</span>
            </div>
            ${(co.honors || []).length ? `<div class="job__honors">
              ${co.honors.map((h) => `<span class="honor">${esc(h)}</span>`).join('')}
            </div>` : ''}
          </div>
          <div class="job__right">
            <div class="job__sal">${esc(j.salary)}</div>
            ${j.general
              ? '<div class="job__pct none">无需准入</div>'
              : `<div class="job__pct ${m >= 80 ? 'hi' : m >= 60 ? 'mid' : 'low'}">${m}%</div>`}
            <div class="job__date">${fmtDate(j.publishedAt)}</div>
          </div>
        </div>
        ${gap ? `<div class="job__gap job__gap--one">${icon('info')}<span>${esc(gap)}</span></div>` : ''}
      </a>
    </article>`;
  }

  /* ---------------- 图表 ---------------- */
  function lineChart(o) {
    const W = 320, H = 170, P = { t: 16, r: 12, b: 24, l: 28 };
    const iw = W - P.l - P.r, ih = H - P.t - P.b;
    const n = o.labels.length;
    const max = o.max || 100, min = o.min || 0;
    const x = (i) => P.l + (n <= 1 ? iw / 2 : (iw * i) / (n - 1));
    const y = (v) => P.t + ih - ((v - min) / (max - min)) * ih;
    let g = '';
    for (let i = 0; i <= 3; i++) {
      const v = min + ((max - min) * i) / 3, yy = y(v);
      g += `<line class="g-grid" x1="${P.l}" y1="${yy}" x2="${W - P.r}" y2="${yy}"/>`;
      g += `<text class="g-axis" x="${P.l - 5}" y="${yy + 3}" text-anchor="end">${Math.round(v)}</text>`;
    }
    o.labels.forEach((lb, i) => {
      g += `<text class="g-axis g-x" x="${x(i)}" y="${H - 7}" text-anchor="middle">${esc(lb)}</text>`;
    });
    (o.series || []).forEach((s) => {
      const seg = [];
      s.data.forEach((v, i) => { if (v != null) seg.push({ i, v, p: [x(i), y(v)] }); });
      if (!seg.length) return;
      const d = seg.map((o2, i) => (i ? 'L' : 'M') + o2.p[0].toFixed(1) + ' ' + o2.p[1].toFixed(1)).join(' ');
      if (s.area) {
        g += `<path d="${d} L${seg[seg.length - 1].p[0].toFixed(1)} ${P.t + ih} L${seg[0].p[0].toFixed(1)} ${P.t + ih} Z" fill="${s.color}" opacity=".1"/>`;
      }
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${s.dashed ? ' stroke-dasharray="5 4"' : ''}/>`;
      seg.forEach((o2) => {
        g += `<circle cx="${o2.p[0].toFixed(1)}" cy="${o2.p[1].toFixed(1)}" r="3" fill="#fff" stroke="${s.color}" stroke-width="2"/>`;
        if (s.label) {
          g += `<text class="g-val" x="${o2.p[0].toFixed(1)}" y="${(o2.p[1] - 8).toFixed(1)}" text-anchor="middle" fill="${s.color}">${o2.v}</text>`;
        }
      });
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || '趋势图')}">${g}</svg>`;
  }

  function radarChart(o) {
    const S = o.size || 200, cx = S / 2, cy = S / 2;
    const n = o.data.length;
    const R = S * (n <= 4 ? 0.27 : 0.31);
    const ang = (i) => -Math.PI / 2 + (Math.PI * 2 * i) / n;
    const pt = (i, v) => [cx + Math.cos(ang(i)) * R * (v / 100), cy + Math.sin(ang(i)) * R * (v / 100)];
    let g = '';
    [0.25, 0.5, 0.75, 1].forEach((f) => {
      const p = o.data.map((_, i) => pt(i, 100 * f).map((v) => v.toFixed(1)).join(',')).join(' ');
      g += `<polygon points="${p}" fill="none" stroke="#e9eef4" stroke-width="1"/>`;
    });
    o.data.forEach((_, i) => {
      const p = pt(i, 100);
      g += `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="#eef2f7"/>`;
    });
    if (o.compare) {
      const p = o.compare.map((d, i) => pt(i, d.value).map((v) => v.toFixed(1)).join(',')).join(' ');
      g += `<polygon points="${p}" fill="none" stroke="#a8b3bf" stroke-width="1.3" stroke-dasharray="4 3"/>`;
    }
    const dp = o.data.map((d, i) => pt(i, d.value).map((v) => v.toFixed(1)).join(',')).join(' ');
    g += `<polygon points="${dp}" fill="${o.color || '#0a4e8b'}" fill-opacity=".14" stroke="${o.color || '#0a4e8b'}" stroke-width="2" stroke-linejoin="round"/>`;
    o.data.forEach((d, i) => {
      const p = pt(i, d.value);
      g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="#fff" stroke="${o.color || '#0a4e8b'}" stroke-width="1.8"/>`;
      const sa = Math.sin(ang(i));
      const ca = Math.cos(ang(i));
      /* 上方顶点：标签在顶点之上；下方两顶点：标签分别向左下/右下偏移，数值紧跟标签 */
      const lx = cx + ca * R * 1.02;
      const baseY = cy + sa * R * 1.02;
      let ly, valY;
      if (sa < -0.5) { ly = baseY - 20; valY = ly - 14; }
      else { ly = baseY + 20; valY = ly + 15; }
      g += `<text class="g-lbl" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle">${esc(d.label)}</text>`;
      g += `<text class="g-val" x="${lx.toFixed(1)}" y="${valY.toFixed(1)}" text-anchor="middle" fill="${o.color || '#0a4e8b'}">${d.value}</text>`;
    });
    return `<svg class="radar-svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="img" aria-label="能力雷达图">${g}</svg>`;
  }

  function donut(o) {
    const S = o.size || 130, th = o.thickness || 18;
    const r = (S - th) / 2, cx = S / 2, cy = S / 2, C = 2 * Math.PI * r;
    const total = o.data.reduce((a, b) => a + b.value, 0) || 1;
    let acc = 0, g = '';
    o.data.forEach((d) => {
      const len = (d.value / total) * C;
      g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${th}"
        stroke-dasharray="${Math.max(len - 1.5, 0)} ${C - len + 1.5}" stroke-dashoffset="${-acc}" transform="rotate(-90 ${cx} ${cy})"/>`;
      acc += len;
    });
    return `<div style="position:relative;width:${S}px;height:${S}px;flex:0 0 auto">
      <svg viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="img" aria-label="占比图">${g}</svg>
      <div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center">
        <div><b style="font-size:17px;font-weight:700;letter-spacing:-.4px;display:block">${esc(o.center || '')}</b>
        <span style="font-size:10px;color:var(--ink-4)">${esc(o.label || '')}</span></div>
      </div></div>`;
  }

  function barChart(o) {
    const W = 320, H = 140, P = { t: 14, r: 8, b: 26, l: 8 };
    const iw = W - P.l - P.r, ih = H - P.t - P.b;
    const max = o.max || 100;
    const bw = iw / o.data.length;
    const w = Math.min(26, bw * 0.46);
    let g = '';
    o.data.forEach((d, i) => {
      const cx = P.l + bw * i + bw / 2;
      const h = Math.max(3, (d.value / max) * ih);
      g += `<rect x="${(cx - w / 2).toFixed(1)}" y="${(P.t + ih - h).toFixed(1)}" width="${w}" height="${h}" rx="3" fill="${d.color || '#0a4e8b'}"/>`;
      g += `<text class="g-val" x="${cx.toFixed(1)}" y="${(P.t + ih - h - 5).toFixed(1)}" text-anchor="middle">${d.value}</text>`;
      g += `<text class="g-axis" x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(d.label)}</text>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="分布图">${g}</svg>`;
  }

  /* ---------------- 空态 ---------------- */
  function empty(title, desc, ico) {
    return `<div class="empty">${icon(ico || 'grid')}<b>${esc(title)}</b><p>${esc(desc || '')}</p></div>`;
  }

  global.UI = {
    head, tabbar, vcard, feed, dailyTop, jobCard, followCard, stats, recStrip, likeNum,
    lineChart, radarChart, donut, barChart, empty, channels, CHANNELS,
    me: ME,
  };
})(window);
