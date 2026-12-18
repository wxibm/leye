/* ============================================================
   乐业 · 核心层：数据、图标、工具、路由
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------------- 存储 ---------------- */
  const KEY = 'jingzhi.v1';
  const Store = {
    s: {
      likes: {}, favs: {},
      /* 默认关注：学生 5 / 教师 5 / 企业 5，共 15 个 */
      follows: {
        'student:S03': true, 'student:S04': true, 'student:S05': true, 'student:S01': true, 'student:S11': true,
        'teacher:T01': true, 'teacher:T02': true, 'teacher:T03': true, 'teacher:T04': true, 'teacher:T05': true,
        'company:COM01': true, 'company:COM02': true, 'company:COM03': true, 'company:COM04': true, 'company:COM05': true,
      },
      read: {}, intent: null, targetJob: null, joined: {},
    },
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) this.s = Object.assign(this.s, JSON.parse(raw));
      } catch (e) {}
      return this.s;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch (e) {}
    },
  };

  /* ---------------- 数据 ---------------- */
  const DB = { base: null, works: null, plan: null, ready: false };
  const IDX = { student: {}, work: {}, teacher: {}, company: {}, job: {}, school: {}, major: {}, group: {}, skill: {}, course: {}, comment: {} };

  function loadJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error('数据加载失败：' + url);
      return r.json();
    });
  }

  function buildIdx() {
    (DB.base.schools || []).forEach((x) => (IDX.school[x.id] = x));
    (DB.base.majors || []).forEach((x) => (IDX.major[x.id] = x));
    (DB.base.jobGroups || []).forEach((x) => (IDX.group[x.id] = x));
    (DB.base.skills || []).forEach((x) => (IDX.skill[x.id] = x));
    (DB.base.courses || []).forEach((x) => (IDX.course[x.id] = x));
    (DB.base.teachers || []).forEach((x) => (IDX.teacher[x.id] = x));
    (DB.base.companies || []).forEach((x) => (IDX.company[x.id] = x));
    (DB.base.jobs || []).forEach((x) => (IDX.job[x.id] = x));
    (DB.works.students || []).forEach((x) => (IDX.student[x.id] = x));
    (DB.works.works || []).forEach((x) => (IDX.work[x.id] = x));
    (DB.works.comments || []).forEach((x) => (IDX.comment[x.id] = x));
  }

  /* ---------------- 工具 ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (n) => (n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + 'w' : n >= 1000 ? n.toLocaleString('zh-CN') : String(n == null ? 0 : n));
  const pct = (v) => Math.round(clamp(v, 0, 100));
  const avg = (a) => (a && a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const sortBy = (arr, f, dir) => arr.slice().sort((a, b) => {
    const x = f(a), y = f(b);
    const r = typeof x === 'string' ? String(x).localeCompare(String(y)) : x - y;
    return dir === 'desc' ? -r : r;
  });
  const fmtDate = (s) => String(s || '').slice(0, 10);
  /* 岗位名去掉括号后缀，如「交互设计师（校招）」→「交互设计师」 */
  const jobName = (n) => String(n || '').replace(/（[^）]*）/g, '').trim();
  const relTime = (s) => {
    const t = new Date(String(s).replace(/-/g, '/')).getTime();
    if (!t) return '';
    const d = Date.now() - t;
    if (d < 0) return fmtDate(s);
    const m = Math.floor(d / 60000);
    if (m < 1) return '刚刚';
    if (m < 60) return m + ' 分钟前';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' 小时前';
    const dd = Math.floor(h / 24);
    if (dd < 30) return dd + ' 天前';
    return fmtDate(s);
  };

  /* ---------------- 图标 ---------------- */
  const P = {
    logo: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
    home: '<path d="M3 10l9-7 9 7v10a1 1 0 01-1 1H4a1 1 0 01-1-1z"/>',
    jobs: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2"/><path d="M3 12h18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 01-3.4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    back: '<path d="M15 19l-7-7 7-7"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    chevronDown: '<path d="M5 9l7 7 7-7"/>',
    heart: '<path d="M20.8 5.6a5.4 5.4 0 00-7.6 0L12 6.8l-1.2-1.2a5.4 5.4 0 00-7.6 7.6L12 21.5l8.8-8.3a5.4 5.4 0 000-7.6z"/>',
    star: '<path d="M12 3l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.8 6.1 21l1.2-6.5L2.5 9.9 9.1 9z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    msg: '<path d="M21 12a8 8 0 01-11.6 7.1L4 21l1.9-5.4A8 8 0 1121 12z"/>',
    bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    file: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    pie: '<path d="M12 3a9 9 0 109 9h-9z"/><path d="M12 3v9h9A9 9 0 0012 3z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5v2a3 3 0 003 3M16 6h3v2a3 3 0 01-3 3"/><path d="M12 13v4M9 20h6"/>',
    users: '<circle cx="9" cy="8" r="3.4"/><path d="M2 21c0-3.6 3-6 7-6s7 2.4 7 6"/><path d="M17 8.4a3.4 3.4 0 010 6.6"/><path d="M18 15c2.4.5 4 2.4 4 5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    alert: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    shield: '<path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
    bot: '<rect x="4" y="7" width="16" height="12" rx="3"/><circle cx="9.5" cy="13" r="1.2"/><circle cx="14.5" cy="13" r="1.2"/><path d="M12 3v4M9 19v2M15 19v2"/>',
    reply: '<path d="M9 14L4 9l5-5"/><path d="M4 9h9a6 6 0 010 12H8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    map: '<path d="M12 21s-7-7-7-12a7 7 0 1114 0c0 5-7 12-7 12z"/><circle cx="12" cy="9" r="2.6"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 12h18"/>',
    play: '<path d="M8 5v14l11-7z"/>',
    sort: '<path d="M7 4v16M7 20l-3-3M7 20l3-3"/><path d="M17 20V4M17 4l-3 3M17 4l3 3"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    settings: '<circle cx="12" cy="12" r="3.5"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14.5L7 22l5-3 5 3-1.5-7.5"/>',
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M16 8l-2.5 5.5L8 16l2.5-5.5z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    external: '<path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><path d="M15 3h6v6M10 14L21 3"/>',
    link: '<path d="M10 13a5 5 0 007 0l2-2a5 5 0 00-7-7l-1 1"/><path d="M14 11a5 5 0 00-7 0l-2 2a5 5 0 007 7l1-1"/>',
    camera: '<path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    wifi: '<path d="M5 12a10 10 0 0114 0M8.5 15.5a5.5 5.5 0 017 0"/><circle cx="12" cy="19" r="1.2"/>',
    reload: '<path d="M21 12a9 9 0 11-3-6.7"/><path d="M21 3v6h-6"/>',
  };
  const icon = (n, cls, size) =>
    `<svg class="${cls || 'ico'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"${size ? ` width="${size}" height="${size}"` : ''} aria-hidden="true">${P[n] || P.info}</svg>`;

  /* ---------------- Toast ---------------- */
  const Toast = {
    show(msg) {
      let host = $('.toasts');
      if (!host) { host = document.createElement('div'); host.className = 'toasts'; document.body.appendChild(host); }
      const t = document.createElement('div');
      t.className = 'toast';
      t.innerHTML = icon('check') + `<span>${esc(msg)}</span>`;
      host.appendChild(t);
      setTimeout(() => t.remove(), 2200);
    },
  };

  /* ---------------- 弹层 ---------------- */
  const Sheet = {
    stack: [],
    open(node, opts) {
      const o = Object.assign({ mask: true, onClose: null }, opts || {});
      let mask = null;
      if (o.mask) {
        mask = document.createElement('div');
        mask.className = 'mask';
        mask.addEventListener('click', () => Sheet.close(rec));
        document.body.appendChild(mask);
      }
      document.body.appendChild(node);
      const rec = { node, mask, onClose: o.onClose };
      this.stack.push(rec);
      document.body.style.overflow = 'hidden';
      return rec;
    },
    close(rec) {
      const r = rec || this.stack[this.stack.length - 1];
      if (!r) return;
      if (r.onClose) { try { r.onClose(); } catch (e) {} }
      r.node.remove();
      if (r.mask) r.mask.remove();
      this.stack = this.stack.filter((x) => x !== r);
      if (!this.stack.length) document.body.style.overflow = '';
    },
    closeAll() { while (this.stack.length) this.close(); },
  };

  /* ---------------- 视频 ---------------- */
  function resolveVideo(input) {
    const s = String(input || '').trim();
    if (!s) return null;
    const bv = s.match(/(BV[0-9A-Za-z]{10})/);
    if (bv) return { p: 'bilibili', label: '哔哩哔哩', url: `https://player.bilibili.com/player.html?bvid=${bv[1]}&autoplay=0&high_quality=1` };
    const av = s.match(/av(\d+)/i);
    if (av) return { p: 'bilibili', label: '哔哩哔哩', url: `https://player.bilibili.com/player.html?aid=${av[1]}&autoplay=0` };
    const yt = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
    if (yt) return { p: 'youtube', label: 'YouTube', url: `https://www.youtube.com/embed/${yt[1]}?rel=0` };
    const tx = s.match(/v\.qq\.com\/x\/(?:cover|page)\/(\w+)\.html/) || s.match(/vid=(\w+)/);
    if (tx) return { p: 'tencent', label: '腾讯视频', url: `https://v.qq.com/txp/iframe/player.html?vid=${tx[1]}` };
    const yk = s.match(/v\.youku\.com\/v_show\/id_([\w=]+)\.html/);
    if (yk) return { p: 'youku', label: '优酷', url: `https://player.youku.com/embed/${yk[1]}` };
    if (/\.(mp4|webm|ogg|m3u8)(\?|$)/i.test(s)) return { p: 'file', label: '站内视频', url: s };
    return null;
  }

  /* ---------------- 路由 ---------------- */
  const ROUTES = [];
  const route = (p, h) => ROUTES.push({ p, h });
  function match(path) {
    const parts = path.split('/').filter(Boolean);
    for (const r of ROUTES) {
      const pp = r.p.split('/').filter(Boolean);
      if (pp.length !== parts.length) continue;
      const params = {};
      let ok = true;
      for (let i = 0; i < pp.length; i++) {
        if (pp[i][0] === ':') params[pp[i].slice(1)] = decodeURIComponent(parts[i]);
        else if (pp[i] !== parts[i]) { ok = false; break; }
      }
      if (ok) return { h: r.h, params };
    }
    return null;
  }
  const path = () => location.hash.replace(/^#\/?/, '').split('?')[0].replace(/\/$/, '');

  function render() {
    Sheet.closeAll();
    const p = path();
    const f = match(p);
    const root = $('#app');
    if (!f) {
      root.innerHTML = `<div class="empty">${icon('search')}<b>页面不存在</b><p>请返回首页</p></div>`;
      return;
    }
    try { f.h(f.params, p); }
    catch (e) {
      console.error(e);
      root.innerHTML = `<div style="padding:40px 20px"><h2 style="font-size:16px;font-weight:700">渲染出错</h2><p style="font-size:12px;color:#6b7785;margin-top:6px">${esc(e.message)}</p></div>`;
    }
  }

  /* ---------------- 查询 ---------------- */
  const Q = {
    me: () => IDX.student['S01'],
    work: (id) => IDX.work[id],
    teacher: (id) => IDX.teacher[id],
    company: (id) => IDX.company[id],
    job: (id) => IDX.job[id],
    /* 按可见性过滤成果 */
    visible(w) {
      if (!w || w.status !== 'approved') return false;
      return w.visibility === 'public' || w.schoolId === Q.me().schoolId;
    },
    feed(opts) {
      const o = opts || {};
      let arr = (DB.works.works || []).filter((w) => {
        /* 专业目录补齐的成果只在专业/课程页展示，不进推荐流 */
        if (w.internal && !o.internal) return false;
        /* 按城市浏览时不做 visibility 限制（城市频道本身是公开浏览） */
        if (o.city) {
          const sch = IDX.school[w.schoolId];
          if (!sch || sch.city !== o.city) return false;
        } else if (!Q.visible(w)) return false;
        if (o.scope === 'public' && w.visibility !== 'public') return false;
        if (o.scope === 'school') return w.schoolId === Q.me().schoolId;
        if (o.studentId && w.studentId !== o.studentId) return false;
        if (o.type && o.type !== 'all' && w.type !== o.type) return false;
        return true;
      });
      if (o.scope === 'follow') {
        const f = Store.s.follows;
        arr = (DB.works.works || []).filter((w) => w.status === 'approved' && (f['student:' + w.studentId] || f['teacher:' + w.teacherId]));
      }
      if (o.q) {
        const q = o.q.toLowerCase();
        arr = arr.filter((w) => (w.title + w.summary + (w.tags || []).join('') + (IDX.student[w.studentId] || {}).name).toLowerCase().includes(q));
      }
      const s = o.sort || 'time';
      if (s === 'likes') arr = sortBy(arr, (w) => w.likes, 'desc');
      else if (s === 'comments') arr = sortBy(arr, (w) => w.comments, 'desc');
      else arr = sortBy(arr, (w) => w.publishedAt, 'desc');
      return arr;
    },
    comments(wid) {
      const all = (DB.works.comments || []).filter((c) => c.workId === wid);
      const roots = all.filter((c) => !c.parentId);
      roots.forEach((r) => { r.children = all.filter((c) => c.parentId === r.id); });
      return sortBy(roots, (c) => c.createdAt, 'desc');
    },
    /* 关注动态：关注的学生成果 + 关注的教师推荐成果，按成果去重、按时间倒序 */
    followFeed() {
      const f = Store.s.follows || {};
      const me = IDX.student['S01'] || {};
      const map = new Map();
      const add = (w, via, t) => {
        if (!w || !w.id) return;
        const cur = map.get(w.id);
        if (!cur) map.set(w.id, { w, via, t });
        else if (!cur.via && via) { cur.via = via; cur.t = t; }  // 有推荐人时优先用推荐版本
      };

      (DB.works.students || []).forEach((st) => {
        if (!f['student:' + st.id]) return;
        (DB.works.works || []).forEach((w) => {
          if (w.studentId !== st.id || w.status !== 'approved') return;
          if (!(w.visibility === 'public' || w.schoolId === me.schoolId)) return;
          add(w, null, w.publishedAt);
        });
      });

      (DB.base.teachers || []).forEach((t) => {
        if (!f['teacher:' + t.id]) return;
        (DB.works.dailyRecommend || []).forEach((d) => {
          if (!(d.teacherIds || [d.teacherId]).includes(t.id)) return;
          const w = IDX.work[d.workId];
          if (!w || w.status !== 'approved') return;
          add(w, t.name, d.date + ' 00:00');
        });
      });

      return [...map.values()].sort((a, b) => String(b.t).localeCompare(String(a.t)));
    },
    /* 关注列表：统一成卡片数据（学生 / 教师 / 企业 / 岗位），按最近更新排序 */
    followList() {
      const f = Store.s.follows || {};
      const out = [];

      (DB.works.students || []).forEach((st) => {
        if (!f['student:' + st.id]) return;
        const ws = (DB.works.works || []).filter((w) => w.studentId === st.id && w.status === 'approved');
        const last = ws.length ? sortBy(ws, (w) => w.publishedAt, 'desc')[0] : null;
        out.push({
          kind: 'student', id: st.id, t: last ? last.publishedAt : '2000-01-01',
          href: '#/space/' + st.id, avatar: st.avatar, name: st.name,
          tag: '学生', tagClass: 'tag--stu',
          meta: last ? `最新「${last.title}」` : '暂无公开成果',
        });
      });

      (DB.base.teachers || []).forEach((t) => {
        if (!f['teacher:' + t.id]) return;
        const recs = (DB.works.dailyRecommend || [])
          .filter((d) => (d.teacherIds || [d.teacherId]).includes(t.id));
        const last = recs.length ? sortBy(recs, (d) => d.date, 'desc')[0] : null;
        const wk = last ? IDX.work[last.workId] : null;
        out.push({
          kind: 'teacher', id: t.id, t: last ? last.date : '2000-01-01',
          href: '#/teacher/' + t.id, avatar: t.avatar, name: t.name,
          tag: '教师', tagClass: 'tag--tch',
          meta: wk ? `推荐「${wk.title}」` : `指导 ${t.students || 0} 人`,
        });
      });

      (DB.base.companies || []).forEach((c) => {
        if (!f['company:' + c.id]) return;
        const js = (DB.base.jobs || []).filter((j) => j.companyId === c.id);
        const last = js.length ? sortBy(js, (j) => j.publishedAt, 'desc')[0] : null;
        out.push({
          kind: 'company', id: c.id, t: last ? last.publishedAt : '2000-01-01',
          href: '#/company/' + c.id, avatar: c.logo, logo: true, name: c.short || c.name,
          tag: '企业', tagClass: 'tag--co',
          meta: js.length ? `在招 ${js.length} 个岗位` : '暂无在招岗位',
        });
      });

      Object.keys(f).forEach((k) => {
        if (!k.startsWith('job:')) return;
        const j = IDX.job[k.slice(4)];
        if (!j) return;
        const co = IDX.company[j.companyId] || {};
        out.push({
          kind: 'job', id: j.id, t: j.publishedAt,
          href: '#/job/' + j.id, avatar: co.logo, logo: true, name: j.name,
          tag: '岗位', tagClass: 'tag--b',
          meta: `${co.short || co.name || ''} · ${j.city}`,
        });
      });

      return sortBy(out, (x) => String(x.t), 'desc');
    },
    isLiked: (id) => !!Store.s.likes[id],
    isFav: (id) => !!Store.s.favs[id],
    isFollow: (k) => !!Store.s.follows[k],
    isRead: (id) => !!Store.s.read[id],
    unread: () => (DB.works.notifications || []).filter((n) => !n.read && !Store.s.read[n.id]).length,

    /* 岗位适配度 */
    skills(id) {
      const s = IDX.student[id || 'S01'];
      return (s && s.skills) || [];
    },
    jobMatch(jid, sid) {
      const j = IDX.job[jid];
      if (!j) return 0;
      if (!j.skills || !j.skills.length) return 100;
      const map = Q.skills(sid).reduce((o, x) => ((o[x.skillId] = x.score), o), {});
      let w = 0, acc = 0;
      j.skills.forEach((r) => {
        const g = clamp((map[r.skillId] || 0) / (r.target || 1), 0, 1);
        w += 1; acc += Math.pow(g, 1.3);
      });
      return Math.round((acc / w) * 100);
    },
    jobPass(jid, sid) { return Q.jobMatch(jid, sid) >= 80; },
    /* 差距提示 */
    jobGap(jid, sid) {
      const j = IDX.job[jid];
      const map = Q.skills(sid).reduce((o, x) => ((o[x.skillId] = x.score), o), {});
      /* 列出全部未达标的技能，按差距从大到小 */
      const miss = (j.skills || [])
        .map((r) => ({ d: r.target - (map[r.skillId] || 0), sk: IDX.skill[r.skillId] }))
        .filter((x) => x.d > 0 && x.sk)
        .sort((a, b) => b.d - a.d)
        .map((x) => x.sk.name);
      return miss.length ? `建议补齐：${miss.join('、')}` : '';
    },
    /* 达成度 */
    totalMatch(sid, jid) { return Q.jobMatch(jid, sid); },
    semesterSeries(sid, jid) {
      const total = Q.jobMatch(jid, sid);
      const cur = 5;
      const out = [1, 2, 3, 4, 5].map((n) => ({ n, v: Math.round(total * (0.36 + (n / cur) * 0.64)) }));
      /* 第 6 学期为预测：按前五学期斜率外推，最多到 96 */
      const last = out[out.length - 1].v;
      const prev = out[out.length - 2].v;
      const step = Math.max(2, Math.round((last - prev) * 0.6));
      out.push({ n: 6, v: Math.min(96, last + step) });
      return out;
    },
    /* 仅「专业能力」维度达成度：按岗位权重只取专业能力类技能 */
    profScore(sid, jid) {
      const job = IDX.job[jid] || {};
      const map = (IDX.student[sid || 'S01'].skills || []).reduce((o, x) => ((o[x.skillId] = x.score), o), {});
      const rows = (job.skills || []).filter((r) => (IDX.skill[r.skillId] || {}).dim === '专业能力');
      if (!rows.length) return 0;
      const wsum = rows.reduce((a, r) => a + (r.weight || 1), 0);
      const got = rows.reduce((a, r) => a + Math.min(100, map[r.skillId] || 0) * (r.weight || 1), 0);
      return Math.round(got / (wsum || 1));
    },

    /* 按学期真实累计：该学期通过成果数折算该维度得分 */
    /* 分学期成长：按学期成果占比平滑爬升，终点落在当前真实得分（与达成度一致） */
    semesterDimSeries(sid, dim, finalScore) {
      const ws = (DB.works.works || []).filter((w) => w.studentId === sid && w.status === 'approved');
      const sems = Array.from(new Set(ws.map((w) => w.semester))).sort();
      const typeOfDim = { '专业能力': '专业技能', '综合素养': '综合素养', '特色专长': '特色专长' };
      const t = typeOfDim[dim];
      const total = ws.filter((w) => w.type === t).length || 1;
      const fin = Math.max(1, Math.min(100, Math.round(finalScore || 0)));
      /* 起点约终点的 30%，随累计成果占比线性抬升到终点 */
      const startRatio = 0.3;
      let acc = 0;
      return sems.map((sem) => {
        acc += ws.filter((w) => w.semester === sem && w.type === t).length;
        const v = Math.round(fin * (startRatio + (1 - startRatio) * (acc / total)));
        return { sem, n: acc, v };
      });
    },

    dimScore(sid) {
      const s = IDX.student[sid || 'S01'];
      const dims = DB.base.dimensions;
      const map = (s.skills || []).reduce((o, x) => ((o[x.skillId] = x.score), o), {});
      return dims.map((d) => {
        const items = DB.base.skills.filter((x) => x.dim === d.key);
        const v = items.length ? Math.round(avg(items.map((x) => map[x.id] || 0))) : 0;
        return { key: d.key, value: v, weight: d.weight, color: d.color };
      });
    },
  };

  /* ---------------- 初始化 ---------------- */
  function init() {
    return Promise.all([
      loadJSON('data/base.json'),
      loadJSON('data/works.json'),
      loadJSON('data/plan.json').catch(() => ({ families: {}, meta: {} })),
    ]).then(([base, works, plan]) => {
      DB.base = base;
      DB.works = works;
      DB.plan = plan || { families: {}, meta: {} };
      buildIdx();
      DB.ready = true;
      return DB;
    });
  }

  /* 期望薪资：6000 -> 6K，6500 -> 6.5K；学生本地覆盖优先 */
  function salaryOf(s) {
    if (typeof Store === 'undefined' || !Store) return '—';
    const st = Store.s || {};
    const v = Number(st.expectSalary || (s && s.expectSalary)) || 0;
    if (!v) return '—';
    if (v >= 1000 && v % 1000 === 0) return (v / 1000) + 'K';
    return (v / 1000).toFixed(1) + 'K';
  }

  /* 学期缩写：2025-2026-1 -> 25-26-1 */
  function semShort(v) {
    const parts = String(v || '').split('-');
    if (parts.length < 3) return v || '—';
    return parts[0].slice(-2) + '-' + parts[1].slice(-2) + '-' + parts.slice(2).join('-');
  }

  /* 就业状态标签：只展示「实习」「就业」两种，其余返回空 */
  function empTag(v) {
    const map = { '实习中': ['实习', 'st--ing'], '已录用': ['就业', 'st--ok'] };
    const hit = map[v];
    if (!hit) return '';
    const [t, c] = hit;
    return `<span class="st ${c}">「${t}」</span>`;
  }

  global.App = {
    DB, IDX, Store, Q, empTag,
    $, $$, esc, clamp, num, pct, avg, sortBy, fmtDate, relTime,
    icon, Toast, Sheet, resolveVideo, jobName, salaryOf, semShort,
    route, render, path, init,
  };
})(window);
