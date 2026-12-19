/* ============================================================
   乐业 · 页面：首页 / 成果 / 岗位 / 我的
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.App, UI = global.UI;
  const { icon, esc, Q, Store, IDX, DB, route, $, $$, Toast, Sheet, num, fmtDate, relTime, pct, clamp, jobName, empTag, salaryOf } = A;
  const ME = 'S01';

  function mount(html, opts) {
    const o = opts || {};
    document.title = (o.title ? o.title + ' · ' : '') + '乐业';
    $('#app').innerHTML = html;
    if (o.scroll !== false) window.scrollTo(0, 0);
    if (o.after) o.after();
  }

  /* ============================================================
     首页
     ============================================================ */
  /* ============================================================
     榜单正文（推荐档案 + 学生榜 + 教师榜）
     首页「榜单」频道与 #/rank 共用同一份渲染
     ============================================================ */
  function rankBody() {
    const me = Q.me();
    const myCity = (IDX.school[me.schoolId] || {}).city || '无锡市';
    const cityIds = DB.base.schools.filter((x) => x.city === myCity).map((x) => x.id);
    const works = DB.works.works || [];

    /* 推荐记录：同城范围 */
    const recs = (DB.works.dailyRecommend || []).filter((r) => {
      const st = IDX.student[r.studentId];
      return st && cityIds.includes(st.schoolId);
    });

    /* 最近 5 天，倒序 */
    const dates = Array.from(new Set(recs.map((r) => r.date))).sort().reverse().slice(0, 14);
    const dayLabel = (d) => {
      if (d === dates[0]) return '今天';
      if (d === dates[1]) return '昨天';
      const [, m, dd] = d.split('-');
      return `${+m} 月 ${+dd} 日`;
    };

    /* 教师：当天的推荐教师，按审核成果数降序 */
    const teacherCnt = (t) => works.filter((w) => w.teacherId === t.id && w.status === 'approved').length;
    const teacherOfDay = (d) => {
      const ids = new Set();
      recs.filter((r) => r.date === d)
        .forEach((r) => (r.teacherIds || [r.teacherId]).filter(Boolean).forEach((t) => ids.add(t)));
      return Array.from(ids).map((id) => IDX.teacher[id]).filter(Boolean)
        .sort((a, b) => teacherCnt(b) - teacherCnt(a));
    };

    const studentRow = (s, isToday) => {
      const mj = IDX.major[s.majorId] || {};
      const sch = IDX.school[s.schoolId] || {};
      const cnt = works.filter((w) => w.studentId === s.id && w.status === 'approved').length;
      const tids = new Set();
      recs.filter((r) => r.studentId === s.id)
        .forEach((r) => (r.teacherIds || [r.teacherId]).filter(Boolean).forEach((t) => tids.add(t)));
      /* 第一行：应聘 + 岗位（无岗位时退回专业）；第二行：学校 · 成果 · 推荐 */
      const jobNm = jobName((IDX.job[s.targetJob] || {}).name) || mj.name || '';
      /* 角标只在历史分组出现：当天推荐还在找机会，不该标“已有去向” */
      const ok = !isToday && !!s.employed;
      return `<a class="rk rk--ava" href="#/space/${s.id}" data-link>
        <span class="rk__avw">
          <img class="rk__av" src="${esc(s.avatar || '')}" alt="">
          ${ok ? '<i class="rk__ok" aria-label="已有去向"></i>' : ''}
        </span>
        <b class="rk__n"><span class="rk__nm">${esc(s.name || '')}</span></b>
        <div class="rk__meta">
          <span class="rk__sub"><i class="rk__ap">应聘</i>${esc(jobNm)}</span>
          <span class="rk__st">${esc(sch.name || '')}<i class="sep">·</i>成果 ${cnt}<i class="sep">·</i>推荐 ${tids.size}</span>
        </div>
      </a>`;
    };

    const teacherRow = (t, cnt) => {
      const sch = IDX.school[t.schoolId] || {};
      return `<a class="rk rk--ava" href="#/teacher/${t.id}" data-link>
        <img class="rk__av" src="${esc(t.avatar || '')}" alt="">
        <div class="rk__bd rk__2c">
          <b class="rk__n">${esc(t.name)}</b>
          <span class="rk__sub">${esc(sch.name || '')}<i class="sep">·</i>${esc((t.majors || []).join('、') || t.dept || '')}</span>
          <span class="rk__stc">${t.title ? `<span class="rk__title">${esc(t.title)}</span>` : ''}</span>
          <span class="rk__st">审核成果 ${cnt} 件<i class="sep">·</i>指导学生 ${t.students || 0} 人</span>
        </div>
      </a>`;
    };

    const stuTotal = new Set(recs.map((r) => r.studentId)).size;
    const tchTotal = DB.base.teachers.filter((t) => cityIds.includes(t.schoolId)).length;

    /* 按天分组，默认只展开第一天（最新一天 = 今天） */
    const groupByDay = (rowsOf, emptyText) => dates.map((d, i) => {
      const rows = rowsOf(d, i === 0);
      const open = i === 0;
      return `<div class="rgroup${open ? ' on' : ''}" data-day="${d}">
        <button class="rgroup__hd">
          <span class="rgroup__d">${dayLabel(d)}</span>
          <span class="rgroup__n">${rows.length} 位</span>
          ${icon('chevron', 'ico', 14)}
        </button>
        <div class="rgroup__bd">
          <div class="card" style="padding:0 14px">
            ${rows.length ? rows.join('') : UI.empty(emptyText, '', 'users')}
          </div>
        </div>
      </div>`;
    }).join('');

    return `
      <div class="sec"><h2>学生榜<em>${esc(myCity)}<i class="sep">·</i>共 ${stuTotal} 位</em></h2></div>
      <div class="px">
        ${groupByDay((d, today) => recs.filter((r) => r.date === d)
          .map((r) => IDX.student[r.studentId]).filter(Boolean)
          .map((s) => studentRow(s, today)), '当日暂无推荐')}
      </div>

      <div class="sec"><h2>教师榜<em>${esc(myCity)}<i class="sep">·</i>共 ${tchTotal} 位</em></h2></div>
      <div class="px" style="padding-bottom:24px">
        ${groupByDay((d) => teacherOfDay(d).map((t) => teacherRow(t, teacherCnt(t))), '暂无教师')}
      </div>`;
  }

  route('', () => {
    let state = { ch: 'recommend', type: 'all', sort: 'time', college: 'all', city: '', pickedSchools: null };

    const curCity = () => {
      if (state.city) return state.city;
      const me0 = Q.me();
      const sc0 = IDX.school[me0.schoolId] || {};
      return sc0.city || '';
    };
    const shell = () => `
      ${UI.head({ channel: state.ch, city: curCity(), noSearch: state.ch === 'rank' })}
      <main class="main" id="feedMain"></main>
      ${UI.tabbar('home')}`;

    function paint() {
      const main = $('#feedMain');
      if (!main) return;

      /* 城市频道：初始化默认选中本校 */
      if (state.ch === 'city' && !state.pickedSchools) {
        const me0 = Q.me();
        const has = (DB.works.works || []).some((w) => w.schoolId === me0.schoolId && w.status === 'approved');
        state.pickedSchools = has ? [me0.schoolId] : [];
      }

      /* 同步频道栏文字（城市频道显示已选学校） */
      const chCity = $('#channels [data-ch="city"]');
      if (chCity) {
        const ids = state.pickedSchools || [];
        if (!ids.length) chCity.textContent = '城市';
        else if (ids.length === 1) {
          const sc = DB.base.schools.find((x) => x.id === ids[0]) || {};
          chCity.textContent = sc.short || sc.name || '城市';
        } else chCity.textContent = `${ids.length} 校`;
      }

      /* 榜单频道隐藏搜索框，其它频道恢复 */
      const hdBar = document.querySelector('.hd__bar');
      if (hdBar) {
        const box = hdBar.querySelector('.hd__search');
        const sp = hdBar.querySelector('.hd__spacer');
        const hide = state.ch === 'rank';
        if (hide && box) {
          const s2 = document.createElement('span');
          s2.className = 'hd__spacer';
          box.parentNode.replaceChild(s2, box);
        } else if (!hide && sp) {
          const a = document.createElement('a');
          a.className = 'hd__search';
          a.href = '#/search';
          a.setAttribute('data-link', '');
          a.innerHTML = icon('search') + '<span>搜索成果、岗位、同学</span>';
          sp.parentNode.replaceChild(a, sp);
        }
      }

      /* ---------- 推荐：前五名卡片 + 视频流 ---------- */
      if (state.ch === 'recommend') {
        const list = Q.feed({ sort: 'time' });
        main.innerHTML = `
          ${UI.recStrip(10)}
          ${list.length ? UI.feed(list, { author: true }) : UI.empty('暂无公开成果', '', 'grid')}`;
      }

      /* ---------- 关注：学生 / 教师 / 企业 混排 ---------- */
      else if (state.ch === 'follow') {
        /* 关注动态：关注学生的成果 + 关注教师推荐的成果（按成果去重，时间倒序） */
        const list = Q.followFeed().map((r) => r.w);
        main.innerHTML = list.length
          ? `<div class="px" style="padding-top:12px">${UI.feed(list, { wide: true, stats: true })}</div>`
          : `<div style="padding-top:24px">${UI.empty('关注的人还没有发布内容', '去「推荐」看看同学们的成果', 'users')}</div>
             <div class="px"><a class="btn btn--pri btn--blk btn--lg" href="#/" data-link>去推荐看看</a></div>`;
      }

      /* ---------- 本市：城市筛选（默认本城，可切换任意城市） ---------- */
      else if (state.ch === 'city') {
        const me = Q.me();
        const mySchool = IDX.school[me.schoolId] || {};
        /* 城市 → 学校（拼音排序，城市按拼音） */
        const cityMap = {};
        DB.base.schools.forEach((sc) => {
          const n = (DB.works.works || []).filter((w) => w.schoolId === sc.id && w.status === 'approved').length;
          if (n > 0) {
            (cityMap[sc.city] = cityMap[sc.city] || []).push({ id: sc.id, name: sc.name, short: sc.short, n });
          }
        });
        const cities = Object.keys(cityMap).sort((a, c) => a.localeCompare(c, 'zh-CN'));
        cities.forEach((c) => cityMap[c].sort((a2, c2) => a2.name.localeCompare(c2.name, 'zh-CN')));

        /* 默认选中本校 */
        if (!state.pickedSchools) {
          const myN = (DB.works.works || []).filter((w) => w.schoolId === me.schoolId && w.status === 'approved').length;
          state.pickedSchools = myN > 0 ? [me.schoolId] : (cityMap[mySchool.city] || []).length ? [cityMap[mySchool.city][0].id] : [];
        }
        const picked = state.pickedSchools;

        let list = (DB.works.works || []).filter((w) => w.status === 'approved' && picked.includes(w.schoolId));
        list = A.sortBy(list, (w) => String(w.publishedAt || ''), 'desc');

        main.innerHTML = list.length
          ? UI.feed(list, { stats: true })
          : UI.empty(picked.length ? '所选学校暂无成果' : '请选择学校', '点上方「城市」选择城市与学校', 'grid');
      }

      /* ---------- 本校：学院筛选 + 视频流 ---------- */
      else if (state.ch === 'school') {
        const me = Q.me();
        const mySchool = IDX.school[me.schoolId] || {};
        const myMajor = IDX.major[me.majorId] || {};
        /* 学院来自本校所有专业 */
        const colleges = Array.from(new Set(DB.base.majors.filter((m) => m.schoolId === me.schoolId).map((m) => m.college)));
        if (state.college !== 'all' && !colleges.includes(state.college)) state.college = 'all';

        let list = Q.feed({ scope: 'school' });
        if (state.college !== 'all') {
          const mids = DB.base.majors.filter((m) => m.college === state.college).map((m) => m.id);
          list = list.filter((w) => mids.includes(w.majorId));
        }
        /* 组内按作者达成度降序 */
        list = A.sortBy(list, (w) => { const st = IDX.student[w.studentId]; return st ? Q.jobMatch(st.targetJob, st.id) : 0; }, 'desc');

        main.innerHTML = `
          <div class="subnav" id="subnav">
            <button data-col="all" class="${state.college === 'all' ? 'on' : ''}">${esc(mySchool.short || '本校')}</button>
            ${colleges.map((c) => `<button data-col="${esc(c)}" class="${state.college === c ? 'on' : ''}">${esc(shortCollege(c))}</button>`).join('')}
          </div>
          ${list.length ? UI.feed(list, { stats: true, onlyCollege: true }) : UI.empty('暂无成果', '换个学院看看', 'grid')}`;

        $('#subnav').addEventListener('click', (e) => {
          const b = e.target.closest('[data-col]');
          if (b) { state.college = b.dataset.col; paint(); }
        });
      }

      /* ---------- 榜单：学生榜 + 教师榜 ---------- */
      else {
        main.innerHTML = rankBody();
        main.querySelectorAll('.rgroup__hd').forEach((h) => h.addEventListener('click', () => {
          h.closest('.rgroup').classList.toggle('on');
        }));
      }
    }

    mount(shell(), {
      title: '首页',
      after() {
        paint();
        $('#channels').addEventListener('click', (e) => {
          const b = e.target.closest('[data-ch]');
          if (!b) return;
          const k = b.dataset.ch;
          const wasCity = state.ch === 'city';
          const clickCityBtn = k === 'city';
          state.ch = k;
          $$('#channels [data-ch]').forEach((x) => x.classList.toggle('on', x === b));
          paint();
          /* 城市频道：首次点击进入频道看学校成果，再次点击才弹出选择器 */
          if (clickCityBtn && wasCity) {
            openCityPickerSheet(state.pickedSchools || [], (next) => { state.pickedSchools = next; paint(); });
          }
        });
      },
    });
  });

  /* ============================================================
     榜单（独立页，从「更多推荐」进入）
     ============================================================ */
  route('rank', () => {
    const html = `
      ${UI.head({ back: true, title: '榜单' })}
      <main class="main" id="rankMain">${rankBody()}</main>
      ${UI.tabbar('home')}`;
    mount(html, {
      title: '榜单',
      after() {
        $$('#rankMain .rgroup__hd').forEach((h) => h.addEventListener('click', () => {
          h.closest('.rgroup').classList.toggle('on');
        }));
      },
    });
  });

  /* ============================================================
     关注流单条：三类身份，单行
     学生 → N 人推荐 · N 件成果
     教师 → 指导 N 人 · N 件成果
     企业 → 城市 · 行业 · 在招 N 个岗位
     ============================================================ */



  /* 学院简称 */
  function shortCollege(c) {
    const MAP = {
      '电子信息工程学院': '电子信息',
      '物联网工程学院': '物联网',
      '物联网技术学院': '物联网',
      '通信工程学院': '通信',
      '光电工程学院': '光电',
      '信息安全学院': '信息安全',
      '人工智能与数据科学学院': '人工智能',
      '数字创意与动画学院': '动画',
      '网络空间安全学院': '网络安全',
      '影视与传媒学院': '影视传媒',
      '交互设计学院': '交互设计',
      '信息工程学院': '信息工程',
      '计算机科学与技术学院': '计算机',
      '数字媒体艺术学院': '数媒艺术',
      '软件工程学院': '软件工程',
      '设计学院': '设计',
    };
    if (MAP[c]) return MAP[c];
    return c.replace(/学院$/, '')
      .replace('计算机科学与技术', '计算机')
      .replace('电子信息', '电子')
      .replace('机械工程', '机械')
      .replace('数字媒体艺术', '数媒艺术')
      .replace('视觉传达设计', '视传')
      .replace('物联网应用技术', '物联网')
      .replace('数字媒体技术', '数媒技术')
      .replace('软件工程', '软件')
      .replace('软件技术', '软件')
      .replace('电子商务', '电商');
  }

  /* ============================================================
     成果详情
     ============================================================ */
  route('work/:id', (p) => {
    /* 抖音式全屏播放：进入即播，上下滑切换成果，右侧信息叠在视频上 */
    const list = Q.feed({ sort: 'time' });
    const idx = Math.max(0, list.findIndex((x) => x.id === p.id));
    const cur = list[idx] || IDX.work[p.id];
    if (!cur) return;

    const html = `
      <div class="tp" id="tp">
        <button class="tp__back" data-back aria-label="返回">${icon('back')}</button>
        <div class="tp__feed" id="tpFeed">
          ${list.map((w, i) => feedItem(w, i === idx)).join('')}
        </div>
        <div class="tp__hint">上滑看下一个</div>
      </div>`;

    mount(html, {
      title: cur.title,
      after() {
        const feed = $('#tpFeed');
        const items = $$('.tp__item', feed);

        /* 只用 scrollTop 定位，不用 scrollIntoView（会带动整页滚动导致错位） */
        const jumpTo = (k) => {
          feed.scrollTop = 0;
          requestAnimationFrame(() => {
            feed.scrollTop = k * feed.clientHeight;
          });
        };
        jumpTo(idx);

        const playOnly = (el) => {
          if (!el) return;
          items.forEach((it) => {
            const v = it.querySelector('video');
            if (!v) return;
            if (it === el) {
              v.muted = true;               /* 移动端自动播放必须静音 */
              v.play().catch(() => {});
            } else {
              v.pause();
              try { v.currentTime = 0; } catch (e) {}
            }
          });
        };

        /* 首次进入自动播放当前条 */
        setTimeout(() => playOnly(items[idx]), 260);

        /* 滚动结束后切换播放 */
        let timer = null;
        feed.addEventListener('scroll', () => {
          clearTimeout(timer);
          timer = setTimeout(() => {
            const k = Math.round(feed.scrollTop / feed.clientHeight);
            if (items[k]) {
              playOnly(items[k]);
              const wid = items[k].dataset.w;
              if (wid && location.hash !== '#/work/' + wid) history.replaceState(null, '', '#/work/' + wid);
            }
          }, 140);
        }, { passive: true });

        /* 点击视频暂停/继续 */
        feed.addEventListener('click', (e) => {
          if (e.target.closest('[data-act]')) return;
          const v = e.target.closest('.tp__item')?.querySelector('video');
          if (!v) return;
          if (v.paused) { v.play().catch(() => {}); e.currentTarget.querySelectorAll('.tp__pause').forEach((x) => x.classList.remove('on')); }
          else { v.pause(); e.target.closest('.tp__item').querySelector('.tp__pause').classList.add('on'); }
        });

        /* 点赞 / 收藏 */
        feed.addEventListener('click', (e) => {
          const b = e.target.closest('[data-act]');
          if (!b) return;
          e.preventDefault(); e.stopPropagation();
          const act = b.dataset.act;
          const wid = b.dataset.w;
          const id = 'w:' + wid;
          if (act === 'like') {
            const on = !Q.isLiked(id);
            if (on) Store.s.likes[id] = true; else delete Store.s.likes[id];
            Store.save();
            b.classList.toggle('on', on);
            const w = IDX.work[wid];
            b.querySelector('span').textContent = num(w.likes + (on ? 1 : 0));
          } else if (act === 'fav') {
            const on = !Q.isFav(id);
            if (on) Store.s.favs[id] = true; else delete Store.s.favs[id];
            Store.save();
            b.classList.toggle('on', on);
            Toast.show(on ? '已收藏' : '已取消收藏');
          } else if (act === 'cmt') {
            commentListSheet(IDX.work[wid], (n) => {
              const el = document.querySelector(`.tp__item[data-w="${wid}"] [data-act="cmt"] span`);
              if (el) el.textContent = num(n);
            });
          } else if (act === 'share') {
            shareSheet(IDX.work[wid]);
          } else if (act === 'follow') {
            const k = 'student:' + b.dataset.sid;
            const on = !Q.isFollow(k);
            if (on) Store.s.follows[k] = true; else delete Store.s.follows[k];
            Store.save();
            b.classList.toggle('on', on);
            b.textContent = on ? '已关注' : '关注';
          }
        });
      },
    });
  });

  /* 单条全屏视频 */
  function feedItem(w, active) {
    const st = IDX.student[w.studentId] || {};
    const sch = IDX.school[w.schoolId] || {};
    const mj = IDX.major[w.majorId] || {};
    const t = IDX.teacher[w.teacherId] || {};
    const v = w.video ? A.resolveVideo(w.video) : null;
    const liked = Q.isLiked('w:' + w.id);
    const fav = Q.isFav('w:' + w.id);
    const followed = Q.isFollow('student:' + w.studentId);

    const media = v && v.p === 'file'
      ? `<video src="${esc(v.url)}" poster="${esc(w.cover)}" playsinline webkit-playsinline loop preload="metadata"${active ? ' autoplay muted' : ''}></video>`
      : v
        ? `<iframe src="${esc(v.url)}&autoplay=${active ? 1 : 0}" allow="autoplay; fullscreen" allowfullscreen scrolling="no" frameborder="0"></iframe>`
        : `<img src="${esc(w.cover)}" alt="">`;

    return `<div class="tp__item" data-w="${w.id}">
      <div class="tp__media">${media}</div>
      <div class="tp__pause">${icon('play', 'ico', 34)}</div>
      <div class="tp__shade"></div>

      <div class="tp__side">
        <button class="tp__act" data-act="like" data-w="${w.id}">
          ${icon('heart')}<span>${num(w.likes + (liked ? 1 : 0))}</span>
        </button>
        <button class="tp__act" data-act="cmt" data-w="${w.id}">
          ${icon('msg')}<span>${num(w.comments)}</span>
        </button>
        <button class="tp__act" data-act="share" data-w="${w.id}">
          ${icon('share')}<span>分享</span>
        </button>
        <button class="tp__act${fav ? ' on' : ''}" data-act="fav" data-w="${w.id}">
          ${icon('star')}<span>收藏</span>
        </button>
      </div>

      <div class="tp__info">
        <div class="tp__who">
          <a class="tp__avlink" href="#/space/${esc(st.id || w.studentId || '')}" data-link>
            <img src="${esc(st.avatar || '')}" alt="">
            <b>${esc(st.name || '')}</b>
          </a>
          <button class="tp__fl${followed ? ' on' : ''}" data-act="follow" data-w="${w.id}" data-sid="${w.studentId}">${followed ? '已关注' : '关注'}</button>
        </div>
        ${t.name ? `<div class="tp__tch">指导教师 ${
          t.id ? `<a href="#/teacher/${esc(t.id)}" data-link>${esc(t.name)}</a>` : esc(t.name)
        }</div>` : ''}
        <h2 class="tp__t">${esc(w.title)}</h2>
        <p class="tp__sum">${esc(w.summary)}</p>
        <div class="tp__tags">
          ${(w.tags || []).slice(0, 3).map((t) => `<span>#${esc(t)}</span>`).join('')}
        </div>
        <div class="tp__more"><a href="#/work/${w.id}/detail" data-link>查看图文详情 ${icon('chevron', 'ico', 12)}</a></div>
      </div>
    </div>`;
  }

  /* ============================================================
     图文详情（从全屏播放页进入）
     ============================================================ */
  route('work/:id/detail', (p) => {
    const w = IDX.work[p.id];
    if (!w) return;
    const st = IDX.student[w.studentId] || {};
    const t = IDX.teacher[w.teacherId] || {};
    const sch = IDX.school[w.schoolId] || {};
    const mj = IDX.major[w.majorId] || {};
    const liked = Q.isLiked('w:' + w.id);
    const fav = Q.isFav('w:' + w.id);
    const followed = Q.isFollow('student:' + w.studentId);
    const imgs = w.images || [w.cover];

    const html = `
      ${UI.head({ back: true, title: '成果详情' })}
      <main class="main" style="padding-bottom:calc(64px + env(safe-area-inset-bottom))">
        <div class="wd__hd">
          <h1 class="wd__t">${esc(w.title)}</h1>
          <div class="wd__line wd__org">
            <a class="wd__clink" href="#/school/${esc(w.schoolId || '')}" data-link>${esc(sch.name || '')}</a>
            <a class="wd__clink" href="#/major/${esc(w.majorId || '')}" data-link>${esc(mj.name || '')}</a>
          </div>
          <div class="wd__line wd__org">
            ${w.semester ? `<span>${esc(w.semester)}</span>` : ''}
            ${w.courseId && IDX.course[w.courseId]
              ? `<a class="wd__clink" href="#/course/${esc(w.courseId)}" data-link>${esc(IDX.course[w.courseId].name)}</a>`
              : '<span>—</span>'}
          </div>
          <div class="wd__line wd__line--meta">
            <a class="wd__clink" href="#/space/${esc(st.id || '')}" data-link>${esc(st.name || '')}</a>
            ${t.name ? `<a class="wd__clink" href="#/teacher/${esc(t.id || '')}" data-link>${esc(t.name)}</a>` : ''}
            ${w.buildTime ? `<span>${w.buildTime * 8} 小时</span>` : ''}
            ${w.teacherScore ? `<span>${w.teacherScore} 分</span>` : ''}
          </div>
        </div>

        <div class="gal" id="gal">
          <div class="gal__main" id="galMain">
            <img src="${esc(imgs[0])}" alt="">
            ${w.video ? `<button class="gal__play" id="galPlay">${icon('play', 'ico', 26)}</button>` : ''}
          </div>
          ${imgs.length > 1 ? `<div class="gal__th">${imgs.map((src, i) =>
            `<img src="${esc(src)}" alt="" class="${i === 0 ? 'on' : ''}" data-i="${i}">`).join('')}</div>` : ''}
        </div>

        <div class="wd__body">${String(w.summary).split(/\n+/).map((x) => `<p>${esc(x)}</p>`).join('')}</div>

        <div class="sc">
          <div class="sc__hd"><b>评分</b></div>

          <div class="sc__blk">
            <div class="sc__top">
              <span class="sc__k">AI 初评</span>
              <b class="sc__v">${w.aiScore || '—'}<em>分</em></b>
            </div>
            <div class="sc__bar sc__bar--ai"><i style="width:${clamp(w.aiScore || 0, 0, 100)}%"></i></div>
            <p class="sc__p">${esc(w.aiComment || '—')}</p>
          </div>

          <div class="sc__blk sc__blk--tch">
            <div class="sc__top">
              <span class="sc__k">教师复核${t.name ? `<i>${esc(t.name)}</i>` : ''}</span>
              <b class="sc__v">${w.teacherScore || '—'}<em>分</em></b>
            </div>
            <div class="sc__bar"><i style="width:${clamp(w.teacherScore || 0, 0, 100)}%"></i></div>
            <p class="sc__p">${esc(w.teacherComment || '指导教师尚未填写评语。')}</p>
            ${(w.teacherScore && w.aiScore) ? `<p class="sc__diff">较 AI 初评 ${w.teacherScore - w.aiScore >= 0 ? '+' : ''}${w.teacherScore - w.aiScore} 分</p>` : ''}
          </div>
        </div>

        <div style="background:#fff;margin-top:12px;padding:16px">
          <div class="between" style="margin-bottom:8px">
            <b style="font-size:15px">评论 <span style="color:var(--ink-4);font-weight:400">${(DB.works.comments || []).filter((c) => c.workId === w.id).length}</span></b>
            <a href="#/work/${w.id}" style="font-size:12.5px;color:var(--ink-3)">${icon('play', 'ico', 12)} 看视频</a>
          </div>
          <div id="cmtList"></div>
        </div>
      </main>

      <div class="act">
        <button class="act__i${liked ? ' on' : ''}" id="likeBtn">${icon('heart')}<span id="likeNum">${w.likes + (liked ? 1 : 0)}</span></button>
        <button class="act__i" id="cmtBtn">${icon('msg')}<span>评论</span></button>
        <button class="act__i${fav ? ' on' : ''}" id="favBtn">${icon('star')}<span>${fav ? '已藏' : '收藏'}</span></button>
        <a class="btn btn--pri" href="#/work/${w.id}" data-link>${icon('play')}看视频</a>
      </div>`;

    mount(html, {
      title: w.title,
      after() {
        const gal = $('#gal');
        if (gal) gal.addEventListener('click', (e) => {
          const th = e.target.closest('[data-i]');
          if (th) {
            $$('#gal .gal__th img').forEach((x) => x.classList.remove('on'));
            th.classList.add('on');
            const m = $('#galMain');
            const v = m.querySelector('video');
            if (v) v.remove();
            m.querySelector('img').style.display = '';
            const pl = m.querySelector('#galPlay');
            if (pl) pl.style.display = '';
            m.querySelector('img').src = imgs[+th.dataset.i];
          }
        });

        /* 点击封面 → 换成 video 播放 */
        const playBtn = $('#galPlay');
        if (playBtn) playBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const m = $('#galMain');
          const img = m.querySelector('img');
          const v = A.resolveVideo(w.video);
          if (img) img.style.display = 'none';
          playBtn.style.display = 'none';
          const video = document.createElement('video');
          video.src = v ? v.url : w.video;
          video.controls = true;
          video.autoplay = true;
          video.playsInline = true;
          video.setAttribute('webkit-playsinline', '');
          video.className = 'gal__video';
          m.appendChild(video);
          /* 移动端自动播放需静音；有声音时用户点控件开启 */
          video.muted = true;
          video.play().catch(() => {
            video.muted = false;
            video.play().catch(() => {});
          });
        });
        $('#likeBtn').addEventListener('click', () => {
          const id = 'w:' + w.id;
          const on = !Q.isLiked(id);
          if (on) Store.s.likes[id] = true; else delete Store.s.likes[id];
          Store.save();
          $('#likeBtn').classList.toggle('on', on);
          $('#likeNum').textContent = w.likes + (on ? 1 : 0);
        });
        $('#favBtn').addEventListener('click', () => {
          const id = 'w:' + w.id;
          const on = !Q.isFav(id);
          if (on) Store.s.favs[id] = true; else delete Store.s.favs[id];
          Store.save();
          $('#favBtn').classList.toggle('on', on);
          $('#favBtn').innerHTML = icon('star') + `<span>${on ? '已藏' : '收藏'}</span>`;
          Toast.show(on ? '已收藏' : '已取消收藏');
        });
        const cmtSheet = () => commentSheet(w, paintCmt);
        $('#cmtBtn').addEventListener('click', cmtSheet);
        function paintCmt() {
          const arr = Q.comments(w.id);
          $('#cmtList').innerHTML = arr.length ? arr.map((c) => cmtItem(c)).join('') : `<p style="font-size:13px;color:var(--ink-4);padding:10px 0">还没有评论，来说两句</p>`;
        }
        paintCmt();
      },
    });
  });

  function cmtItem(c, isReply) {
    const u = cmtUser(c.userId);
    const href = userHref(c.userId);
    const av = `<img src="${esc(u.avatar)}" alt="">`;
    const nm = `<b class="${u.cls || 'n--stu'}">${esc(u.name)}</b>`;
    return `<div class="cmt">
      ${href ? `<a class="cmt__av" href="${esc(href)}" data-link aria-label="${esc(u.name)}">${av}</a>` : `<span class="cmt__av">${av}</span>`}
      <div class="cmt__b">
        <div class="cmt__h">${href ? `<a class="cmt__nm" href="${esc(href)}" data-link>${nm}</a>` : nm}<time>${relTime(c.createdAt)}</time></div>
        <div class="cmt__trow">
          <span class="cmt__t">${esc(c.content)}</span>
          <span class="cmt__f">
            <button data-cmtlike="${c.id}">${icon('heart')}${c.likes}</button>
            ${isReply ? '' : '<button data-creply="' + c.id + '">回复</button>'}
          </span>
        </div>
        ${c.children && c.children.length ? `<div class="cmt__re">${c.children.map((x) => cmtItem(x, true)).join('')}</div>` : ''}
      </div>
    </div>`;
  }

  /* 用户主页地址：学生 / 教师 / 企业 */
  function userHref(id) {
    if (IDX.student[id]) return '#/space/' + id;
    if (IDX.teacher[id]) return '#/teacher/' + id;
    if (IDX.company[id]) return '#/company/' + id;
    return '';
  }

  function cmtUser(id) {
    const s = IDX.student[id];
    if (s) return { name: s.name, avatar: s.avatar, cls: 'n--stu', roleTag: '' };
    const t = IDX.teacher[id];
    if (t) return { name: t.name, avatar: t.avatar, cls: 'n--tch', roleTag: '' };
    const c = IDX.company[id];
    if (c) return { name: c.name, avatar: c.logo, cls: 'n--co', roleTag: '' };
    return { name: '匿名', avatar: 'assets/img/avatars/avatar-24.svg', roleTag: '' };
  }

  /* 评论弹层 */
  /* 留言面板：清单 + 底部输入，支持回复 */
  function commentListSheet(w, onCount) {
    const node = document.createElement('div');
    node.className = 'sheet sheet--cmt';
    let replyTo = null;

    const listHTML = () => {
      const arr = Q.comments(w.id);
      if (!arr.length) return `<p class="cs__empty">还没有留言，来说两句</p>`;
      return arr.map((c) => cmtItem(c)).join('');
    };

    node.innerHTML = `
      <div class="sheet__h">
        <h3>留言 <em id="csNum">${num(w.comments || 0)}</em></h3>
        <button class="xbtn" data-close>${icon('close')}</button>
      </div>
      <div class="cs__list" id="csList">${listHTML()}</div>
      <div class="cs__bar">
        <div class="cs__reply" id="csReply" hidden>
          回复 <b id="csReplyName"></b>
          <button data-cancel-reply>取消</button>
        </div>
        <div class="cs__input">
          <input id="csInput" placeholder="写留言…" maxlength="120" autocomplete="off">
          <button class="cs__send" id="csSend" disabled>发布</button>
        </div>
      </div>`;

    const rec = Sheet.open(node);
    node.querySelector('[data-close]').addEventListener('click', () => Sheet.close(rec));

    const list = node.querySelector('#csList');
    const input = node.querySelector('#csInput');
    const send = node.querySelector('#csSend');
    const replyBar = node.querySelector('#csReply');

    const syncNum = () => {
      node.querySelector('#csNum').textContent = num(w.comments || 0);
      onCount && onCount(w.comments || 0);
    };

    input.addEventListener('input', () => { send.disabled = !input.value.trim(); });

    const cancelReply = () => {
      replyTo = null;
      replyBar.hidden = true;
      input.placeholder = '写留言…';
    };
    node.querySelector('[data-cancel-reply]').addEventListener('click', cancelReply);

    /* 回复：点列表里的「回复」 */
    list.addEventListener('click', (e) => {
      const rb = e.target.closest('[data-creply]');
      if (rb) {
        const id = rb.dataset.creply;
        const c = (DB.works.comments || []).find((x) => x.id === id);
        if (!c) return;
        const u = cmtUser(c.userId);
        replyTo = c.id;
        replyBar.hidden = false;
        node.querySelector('#csReplyName').textContent = u.name;
        input.placeholder = '回复 ' + u.name + '…';
        input.focus();
        return;
      }
      const lb = e.target.closest('[data-cmtlike]');
      if (lb) {
        const id = lb.dataset.cmtlike;
        const c = (DB.works.comments || []).find((x) => x.id === id);
        if (!c) return;
        const on = !c.__liked;
        c.__liked = on;
        lb.classList.toggle('on', on);
        const n = (c.likes || 0) + (on ? 1 : 0);
        lb.innerHTML = icon('heart') + n;
      }
    });

    const submit = () => {
      const v = input.value.trim();
      if (!v) return;
      DB.works.comments.push({
        id: 'C' + Date.now(),
        workId: w.id,
        userId: ME,
        content: v,
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        likes: 0,
        parentId: replyTo,
      });
      w.comments = (w.comments || 0) + 1;
      input.value = '';
      send.disabled = true;
      cancelReply();
      list.innerHTML = listHTML();
      list.scrollTop = 0;
      syncNum();
      Toast.show('留言已发布');
    };
    send.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  }

  /* 分享链接 */
  function shareUrl(w) {
    return location.origin + location.pathname + '#/work/' + w.id;
  }

  /* 复制文本：优先 Clipboard API，失败则退回 execCommand */
  async function copyText(t) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(t);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = t;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* 复制失败时的兜底：弹出手动复制框 */
  function manualCopy(t) {
    const node = document.createElement('div');
    node.className = 'sheet';
    node.innerHTML = `
      <div class="sheet__h"><h3>复制链接</h3><button class="xbtn" data-close>${icon('close')}</button></div>
      <div class="sheet__b">
        <p style="font-size:13px;color:var(--ink-3);margin-bottom:9px">长按下方链接，选择「复制」</p>
        <input class="inp" id="mUrl" value="${esc(t)}" readonly>
      </div>
      <div class="sheet__f"><button class="btn btn--pri btn--blk" data-close>我知道了</button></div>`;
    const rec = Sheet.open(node);
    const inp = node.querySelector('#mUrl');
    setTimeout(() => { inp.focus(); inp.select(); }, 120);
    node.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => Sheet.close(rec)));
  }

  /* 唤起系统分享（移动端会带出微信 / 朋友圈） */
  async function nativeShare(w, channel) {
    const url = shareUrl(w);
    const data = {
      title: w.title,
      text: channel === 'moments'
        ? `推荐一个成果：${w.title}`
        : `${w.title} — 乐业`,
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return 'shared';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancel';
      }
    }
    return 'unsupported';
  }

  /* 生成分享海报（canvas 绘制，可保存为图片） */
  function makePoster(w, cb) {
    const st = IDX.student[w.studentId] || {};
    const sch = IDX.school[w.schoolId] || {};
    const mj = IDX.major[w.majorId] || {};
    const W = 640, H = 860;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    /* 背景 */
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0a2a4a');
    g.addColorStop(1, '#123f6b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    /* 顶部品牌 */
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.font = '700 26px system-ui, "Microsoft YaHei", sans-serif';
    ctx.fillText('乐业', 44, 66);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.font = '400 16px system-ui, "Microsoft YaHei", sans-serif';
    ctx.fillText('高校就业能力平台 · 成果分享', 120, 66);

    /* 封面 */
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const draw = () => {
      const cw = W - 88, ch = Math.round(cw * 9 / 16);
      const cx = 44, cy = 100;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cx, cy, cw, ch, 14) : ctx.rect(cx, cy, cw, ch);
      ctx.clip();
      if (img.complete && img.naturalWidth) {
        const r = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
        const dw = img.naturalWidth * r, dh = img.naturalHeight * r;
        ctx.drawImage(img, cx + (cw - dw) / 2, cy + (ch - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.10)';
        ctx.fillRect(cx, cy, cw, ch);
      }
      ctx.restore();

      /* 标题（自动换行，最多 2 行） */
      const ty = cy + ch + 62;
      ctx.fillStyle = '#fff';
      ctx.font = '600 34px system-ui, "Microsoft YaHei", sans-serif';
      const maxW = W - 88;
      let line = '', lines = [];
      for (const ch2 of String(w.title || '')) {
        if (ctx.measureText(line + ch2).width > maxW) { lines.push(line); line = ch2; if (lines.length === 2) break; }
        else line += ch2;
      }
      if (lines.length < 2 && line) lines.push(line);
      lines.forEach((l, i) => ctx.fillText(l, 44, ty + i * 46));

      /* 作者信息 */
      const ay = ty + lines.length * 46 + 30;
      ctx.fillStyle = 'rgba(255,255,255,.86)';
      ctx.font = '500 22px system-ui, "Microsoft YaHei", sans-serif';
      ctx.fillText(`${st.name || ''}　·　${shortName(sch.short || '')}`, 44, ay);

      ctx.fillStyle = 'rgba(255,255,255,.52)';
      ctx.font = '400 18px system-ui, "Microsoft YaHei", sans-serif';
      ctx.fillText(`${mj.name || ''}　·　${w.type || ''}`, 44, ay + 32);

      /* 底部链接 */
      ctx.fillStyle = 'rgba(255,255,255,.38)';
      ctx.font = '400 15px system-ui, "Microsoft YaHei", sans-serif';
      const link = shareUrl(w).replace(/^https?:\/\//, '');
      ctx.fillText(link.length > 54 ? link.slice(0, 54) + '…' : link, 44, H - 46);

      cb(cv.toDataURL('image/png'));
    };
    img.onload = draw;
    img.onerror = draw;
    img.src = w.cover;
  }

  function shortName(s) { return String(s || ''); }

  /* 分享面板 */
  function shareSheet(w) {
    const node = document.createElement('div');
    node.className = 'sheet';
    const items = [
      ['wechat', '微信好友', 'share'],
      ['moments', '朋友圈', 'share'],
      ['link', '复制链接', 'link'],
      ['poster', '生成海报', 'grid'],
    ];
    node.innerHTML = `
      <div class="sheet__h"><h3>分享成果</h3><button class="xbtn" data-close>${icon('close')}</button></div>
      <div class="sh__grid">
        ${items.map(([k, t, ic]) => `<button class="sh__it" data-sh="${k}"><i>${icon(ic)}</i><span>${t}</span></button>`).join('')}
      </div>
      <div class="sh__foot">「${esc(w.title)}」</div>`;
    const rec = Sheet.open(node);
    node.querySelector('[data-close]').addEventListener('click', () => Sheet.close(rec));

    node.querySelectorAll('[data-sh]').forEach((b) => b.addEventListener('click', async () => {
      const k = b.dataset.sh;
      const url = shareUrl(w);

      if (k === 'link') {
        const ok = await copyText(url);
        Sheet.close(rec);
        if (ok) Toast.show('链接已复制');
        else manualCopy(url);
        return;
      }

      if (k === 'poster') {
        Toast.show('海报生成中…');
        makePoster(w, (dataUrl) => {
          Sheet.close(rec);
          const imgSheet = document.createElement('div');
          imgSheet.className = 'sheet';
          imgSheet.innerHTML = `
            <div class="sheet__h"><h3>保存海报</h3><button class="xbtn" data-close>${icon('close')}</button></div>
            <div class="ps__wrap"><img src="${dataUrl}" alt="分享海报"></div>
            <div class="sheet__f">
              <button class="btn" data-close>关闭</button>
              <a class="btn btn--pri" href="${dataUrl}" download="乐业-${esc(w.title)}.png">保存图片</a>
            </div>`;
          const r2 = Sheet.open(imgSheet);
          imgSheet.querySelectorAll('[data-close]').forEach((x) => x.addEventListener('click', () => Sheet.close(r2)));
        });
        return;
      }

      /* 微信好友 / 朋友圈：优先系统分享，退回复制链接 */
      const r = await nativeShare(w, k);
      Sheet.close(rec);
      if (r === 'shared') Toast.show(k === 'wechat' ? '已分享' : '已分享到朋友圈');
      else if (r === 'cancel') return;
      else {
        const ok = await copyText(url);
        if (ok) {
          Toast.show(k === 'wechat' ? '链接已复制，粘贴给微信好友即可' : '链接已复制，粘贴到朋友圈即可');
        } else {
          manualCopy(url);
        }
      }
    }));
  }

  function commentSheet(w, onDone) {
    const node = document.createElement('div');
    node.className = 'sheet';
    node.innerHTML = `
      <div class="sheet__h"><h3>发表评论</h3><button class="xbtn" data-close>${icon('close')}</button></div>
      <div class="sheet__b">
        <div class="rowf" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">
          ${['支持', '有收获', '想请教', '学习了'].map((e) => `<button class="chip" data-fill="${e}">${e}</button>`).join('')}
        </div>
        <textarea class="inp" id="cmtInput" placeholder="写下你的看法，可以具体说说哪一部分打动了你"></textarea>
        <div class="cnt"><span id="cmtCnt">0</span>/200</div>
      </div>
      <div class="sheet__f">
        <button class="btn" data-close>取消</button>
        <button class="btn btn--pri" id="cmtSend">发布</button>
      </div>`;
    const rec = Sheet.open(node);
    node.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => Sheet.close(rec)));
    const ta = node.querySelector('#cmtInput');
    ta.addEventListener('input', () => { node.querySelector('#cmtCnt').textContent = ta.value.length; });
    node.querySelectorAll('[data-fill]').forEach((b) => b.addEventListener('click', () => {
      ta.value = b.dataset.fill + '：';
      ta.focus();
    }));
    node.querySelector('#cmtSend').addEventListener('click', () => {
      const v = ta.value.trim();
      if (!v) { Toast.show('请先输入评论内容'); return; }
      DB.works.comments.push({
        id: 'C' + Date.now(), workId: w.id, userId: ME, content: v,
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '), likes: 0, parentId: null,
      });
      w.comments = (w.comments || 0) + 1;
      Sheet.close(rec);
      Toast.show('评论已发布');
      onDone && onDone();
    });
  }

  /* ============================================================
     岗位
     ============================================================ */
  route('jobs', () => {
    let tab = 'match';
    let q = '';            /* 顶栏搜索词：四个 tab 共用，切换时保留 */
    const jobs = DB.base.jobs;

    const html = `
      ${UI.head({ back: true, title: '岗位',
        search: { ph: '搜索岗位名称、公司、政策', value: q },
        right: `<a class="hd__btn" href="#/me/progress" data-link>${icon('target')}</a>` })}
      <div class="tabs" id="tabs">
        <button data-tab="match" class="on">推荐</button>
        <button data-tab="follow">关注</button>
        <button data-tab="all">招聘</button>
        <button data-tab="policy">政策</button>
      </div>
      <main class="main" id="jmain"></main>
      ${UI.tabbar('jobs')}`;

    function paint() {
      const main = $('#jmain');

      if (tab === 'match') {
        const matchOf = (j) => Q.jobMatch(j.id, ME);
        const pass = A.sortBy(jobs.filter((j) => !j.general && matchOf(j) >= 80), matchOf, 'desc');
        const adv = A.sortBy(jobs.filter((j) => !j.general && matchOf(j) >= 60 && matchOf(j) < 80), matchOf, 'desc');
        const general = jobs.filter((j) => j.general);
        const degraded = pass.length === 0;
        const dirName = (DIRS.find((d) => d.name === Store.s.dir)
          || A.sortBy(DIRS.map((d) => ({ d, v: dirScore(ME, d) })), (x) => x.v, 'desc')[0].d).name;

        const block = (title, em, list) => (list.length ? `
          <div class="sec"><h2>${title}<em>${em}</em></h2></div>
          <div class="px">${list.map((j) => UI.jobCard(j)).join('')}</div>` : '');

        main.innerHTML = `
          ${degraded ? `<div class="note note--a jobnote">${icon('alert')}
            <span>你暂未满足专业岗位的准入要求，以下为进阶岗位与通用辅助岗。补齐能力后可见更多岗位。</span></div>` : ''}
          ${block('达标岗位', `${pass.length} 个<i class="sep">·</i>可直接投递`, pass)}
          ${block('进阶岗位', `${adv.length} 个<i class="sep">·</i>补齐能力后可投递`, adv)}
          ${block('通用辅助岗', `${general.length} 个<i class="sep">·</i>无需能力准入`, general)}
          ${(!pass.length && !adv.length && !general.length) ? `<div class="px">${UI.empty('暂无可投递岗位', '', 'jobs')}</div>` : ''}`;
      }

      else if (tab === 'follow') {
        const fk = Object.keys(Store.s.follows);
        const favs = Object.keys(Store.s.favs).filter((k) => k.startsWith('job:')).map((k) => k.slice(4));
        const pool = jobs.filter((j) =>
          favs.includes(j.id) || fk.includes('job:' + j.id) || fk.includes('company:' + j.companyId) || fk.includes('group:' + j.group));
        main.innerHTML = pool.length ? `
          <div class="px" style="padding-top:12px">${pool.map((j) => UI.jobCard(j)).join('')}</div>`
          : `<div style="padding-top:28px">${UI.empty('还没有关注的岗位', '去「招聘」看看，关注心仪的岗位', 'bookmark')}</div>
             <div class="px"><button class="btn btn--pri btn--blk btn--lg" id="goAll">去招聘看看</button></div>`;
        const g = $('#goAll');
        if (g) g.addEventListener('click', () => { tab = 'all'; paint(); $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === 'all')); });
      }

      else if (tab === 'policy') {
        const ps = DB.base.policies || [];
        const pCities = Array.from(new Set(ps.map((p) => p.city)));
        const DEGS = ['本科', '硕士', '博士'];
        const SORTS = [['amount', '金额从高到低'], ['date', '最新发布']];
        const pst = { city: 'all', deg: 'all', sort: 'amount' };

        main.innerHTML = `
          <div class="jfilt" id="pfilt"></div>
          <div id="plist" class="px" style="padding-top:12px;padding-bottom:24px"></div>`;

        const pLabel = { city: '地域', deg: '学历', sort: '排序' };
        const drawP = () => {
          const defs = {
            city: [['all', '地域']].concat(pCities.map((c) => [c, c])),
            deg: [['all', '学历']].concat(DEGS.map((d) => [d, d])),
            sort: SORTS,
          };
          $('#pfilt').innerHTML = ['city', 'deg', 'sort'].map((k) => {
            const cur = pst[k];
            const hit = defs[k].find(([v]) => v === cur);
            const on = k === 'sort' ? cur !== 'amount' : cur !== 'all';
            return `<button class="chip${on ? ' on' : ''}" data-popen="${k}">${esc(hit ? hit[1] : pLabel[k])}</button>`;
          }).join('') + (pst.city !== 'all' || pst.deg !== 'all' || q
            ? '<button class="chip chip--clear" id="pClear">重置</button>' : '');
          const pc = $('#pClear');
          if (pc) pc.addEventListener('click', () => {
            pst.city = 'all'; pst.deg = 'all'; q = ''; syncHead();
            drawP(); paintP();
          });
        };

        const paintP = () => {
          let arr = ps.map((p, i) => ({ p, i }));
          if (pst.city !== 'all') arr = arr.filter((x) => x.p.city === pst.city);
          if (pst.deg !== 'all') arr = arr.filter((x) => (x.p.degrees || []).includes(pst.deg));
          if (q) {
            arr = arr.filter((x) => {
              const p = x.p;
              return (p.title + p.city + (p.tags || []).join('') + p.desc).toLowerCase().includes(q);
            });
          }
          if (pst.sort === 'amount') {
            arr = arr.sort((a, b) => (b.p.amountWan || 0) - (a.p.amountWan || 0));
          } else {
            arr = arr.sort((a, b) => String(b.p.effective || '').localeCompare(String(a.p.effective || '')));
          }
          $('#plist').innerHTML = arr.length ? arr.map(({ p, i }) => `<a class="pol" href="#/policy/${i}" data-link>
              <div class="pol__top">
                <span class="pol__city">${esc(p.city)}</span>
                <span class="pol__lv">${esc(p.level)}</span>
                ${p.hot ? '<span class="pol__hot">热门</span>' : ''}
                <span class="pol__amt">${esc(p.amount)}</span>
              </div>
              <b class="pol__t">${esc(p.title)}</b>
              <div class="pol__tags">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
            </a>`).join('')
            : UI.empty('没有符合条件的政策', '试试放宽筛选或换个关键词', 'search');
        };

        drawP();
        paintP();


        $('#pfilt').addEventListener('click', (e) => {
          const b = e.target.closest('[data-popen]');
          if (!b) return;
          const k = b.dataset.popen;
          const opts = k === 'city' ? [['all', '不限地域']].concat(pCities.map((c) => [c, c]))
            : k === 'deg' ? [['all', '不限学历']].concat(DEGS.map((d) => [d, d]))
            : SORTS;
          pickSheet(pLabel[k], opts, pst[k], (v) => { pst[k] = v; drawP(); paintP(); });
        });
      }
      else {
        initAll();
      }
    }

    /* 招聘：搜索 + 地域 + 学历 + 薪资 + 岗位群 */
    function initAll() {
      const main = $('#jmain');
      const cities = Array.from(new Set(jobs.map((j) => j.city)));
      const edus = ['不限', '大专', '本科', '硕士'];
      const SAL = [['all', '不限'], ['0-8000', '8K 以下'], ['8000-12000', '8-12K'], ['12000-18000', '12-18K'], ['18000-0', '18K 以上']];
      const st = { city: 'all', edu: 'all', sal: 'all', group: 'all' };

      main.innerHTML = `
        <div class="jfilt" id="jfilt">
          <button class="chip on" data-k="city" data-v="all">地域</button>
          <button class="chip" data-k="edu" data-v="all">学历</button>
          <button class="chip" data-k="sal" data-v="all">薪资</button>
          <button class="chip" data-k="group" data-v="all">岗位群</button>
        </div>
        <div id="jlist" class="px" style="padding-top:12px"></div>`;

      const label = { city: '地域', edu: '学历', sal: '薪资', group: '岗位群' };
      const drawChips = () => {
        const defs = {
          city: [['all', '地域']].concat(cities.map((c) => [c, c])),
          edu: edus.map((e) => [e, e === '不限' ? '学历' : e]),
          sal: SAL,
          group: [['all', '岗位群']].concat(DB.base.jobGroups.filter((g) => g.id !== 'JG09').map((g) => [g.id, g.short])),
        };
        $('#jfilt').innerHTML = Object.keys(defs).map((k) => {
          const cur = st[k];
          const name = defs[k].find(([v]) => v === cur);
          const on = cur !== 'all';
          /* 未选择时显示维度名（薪资而非「不限」） */
          const text = on && name ? name[1] : label[k];
          return `<button class="chip${on ? ' on' : ''}" data-open="${k}">${esc(text)}</button>`;
        }).join('') + (Object.values(st).some((v) => v !== 'all' && v !== '')
          ? `<button class="chip chip--clear" id="clearF">重置</button>` : '');
        const cf = $('#clearF');
        if (cf) cf.addEventListener('click', () => { Object.keys(st).forEach((k) => (st[k] = 'all')); q = ''; syncHead(); drawChips(); paintList(); });
      };

      const paintList = () => {
        let arr = jobs.slice();
        if (q) arr = arr.filter((j) => (j.name + (IDX.company[j.companyId] || {}).name + (j.tags || []).join('') + (j.skills || []).join('')).toLowerCase().includes(q));
        if (st.city !== 'all') arr = arr.filter((j) => j.city === st.city);
        if (st.edu !== 'all') arr = arr.filter((j) => j.edu === st.edu || j.edu === '不限');
        if (st.group !== 'all') arr = arr.filter((j) => j.group === st.group);
        if (st.sal !== 'all') {
          const [lo, hi] = st.sal.split('-').map(Number);
          arr = arr.filter((j) => hi === 0 ? j.salaryMax >= lo : (j.salaryMax >= lo && j.salaryMin <= hi));
        }
        if (q) {
          arr = arr.filter((j) => (j.name + (IDX.company[j.companyId] || {}).name + (j.tags || []).join('') + (j.skills || []).join('')).toLowerCase().includes(q));
        }
        arr = A.sortBy(arr, (j) => j.publishedAt, 'desc');
        $('#jlist').innerHTML = arr.length
          ? arr.map((j) => UI.jobCard(j)).join('')
          : UI.empty('没有符合条件的岗位', '试试放宽筛选或换个关键词', 'search');
      };

      drawChips();
      paintList();



      $('#jfilt').addEventListener('click', (e) => {
        const b = e.target.closest('[data-open]');
        if (!b) return;
        const k = b.dataset.open;
        const opts = k === 'city' ? [['all', '不限地域']].concat(cities.map((c) => [c, c]))
          : k === 'edu' ? edus.map((x) => [x, x === '不限' ? '不限学历' : x])
          : k === 'sal' ? SAL
          : [['all', '不限岗位群']].concat(DB.base.jobGroups.filter((g) => g.id !== 'JG09').map((g) => [g.id, g.name]));
        pickSheet(label[k], opts, st[k], (v) => { st[k] = v; drawChips(); paintList(); });
      });
    }

    /* 顶栏搜索框：把当前关键词/焦点同步回输入框 */
    function syncHead() {
      const el = $('#hdq');
      if (!el) return;
      if (el.value !== q) el.value = q;
    }

    mount(html, {
      title: '岗位',
      after() {
        const hq = $('#hdq');
        if (hq) {
          hq.addEventListener('input', () => { q = hq.value.trim(); paint(); });
        }
        paint();
        $('#tabs').addEventListener('click', (e) => {
          const b = e.target.closest('[data-tab]');
          if (!b) return;
          tab = b.dataset.tab;
          $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
          paint();
        });
      },
    });
  });

  /* 政策详情 */
  route('policy/:i', (p) => {
    const pol = (DB.base.policies || [])[+p.i];
    if (!pol) return;
    const html = `
      ${UI.head({ back: true, title: '引才政策' })}
      <main class="main">
        <div style="background:#fff;padding:18px 16px">
          <div class="rowf" style="gap:8px;flex-wrap:wrap">
            <span class="pol__city">${esc(pol.city)}</span>
            <span class="pol__lv">${esc(pol.level)}</span>
            ${pol.hot ? '<span class="pol__hot">热门</span>' : ''}
          </div>
          <h1 style="font-size:21px;font-weight:700;margin-top:11px;line-height:1.4">${esc(pol.title)}</h1>
          <div style="font-size:15px;color:var(--brand);font-weight:700;margin-top:9px">${esc(pol.amount)}</div>
        </div>
        <div class="card" style="margin:12px 14px;padding:16px">
          <b style="font-size:16px;display:block;margin-bottom:9px">政策要点</b>
          <p style="font-size:15px;line-height:1.85;color:var(--ink-2)">${esc(pol.desc)}</p>
        </div>
        <div class="card" style="margin:12px 14px;padding:16px">
          <b style="font-size:16px;display:block;margin-bottom:10px">覆盖内容</b>
          <div class="rowf" style="gap:7px;flex-wrap:wrap">
            ${pol.tags.map((t) => `<span class="tag tag--b" style="height:26px;padding:0 11px;font-size:13.5px">${esc(t)}</span>`).join('')}
          </div>
          <div style="font-size:13.5px;color:var(--ink-4);margin-top:13px">生效日期：${esc(pol.effective)}</div>
        </div>
        <div style="padding:14px 16px 24px">
          <a class="btn btn--pri btn--blk btn--lg" href="#/jobs" data-link>查看${esc(pol.city)}在招岗位</a>
        </div>
      </main>
      ${UI.tabbar('jobs')}`;
    mount(html, { title: pol.title });
  });

  /* 底部选择弹层 */
  function pickSheet(title, opts, cur, onPick) {
    const node = document.createElement('div');
    node.className = 'sheet';
    node.innerHTML = `
      <div class="sheet__h"><h3>${esc(title)}</h3><button class="xbtn" data-close>${icon('close')}</button></div>
      <div class="sheet__b" style="padding:8px 16px 16px">
        ${opts.map(([v, t]) => `<button class="pickitem${v === cur ? ' on' : ''}" data-v="${esc(v)}">${esc(t)}<span class="pickitem__c">${v === cur ? icon('check', 'ico', 16) : ''}</span></button>`).join('')}
      </div>`;
    const rec = Sheet.open(node);
    node.querySelector('[data-close]').addEventListener('click', () => Sheet.close(rec));
    node.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => {
      onPick(b.dataset.v);
      Sheet.close(rec);
    }));
  }

  /* 岗位详情 */
  route('job/:id', (p) => {
    const j = IDX.job[p.id];
    if (!j) return;
    const co = IDX.company[j.companyId] || {};
    const m = Q.jobMatch(j.id, ME);
    const pass = m >= 80;
    const mal = Q.skills(ME).reduce((o, x) => ((o[x.skillId] = x.score), o), {});
    const fav = Q.isFav('job:' + j.id);
    const fg = Q.isFollow('job:' + j.id);
    const fc = Q.isFollow('company:' + j.companyId);

    const html = `
      ${UI.head({ back: true, title: '岗位详情' })}
      <main class="main" style="padding-bottom:calc(58px + env(safe-area-inset-bottom))">
        <div style="background:#fff;padding:15px 14px">
          <div class="rowf" style="gap:11px;align-items:flex-start">
            <img src="${esc(co.logo)}" alt="" style="width:44px;height:44px;border-radius:11px;flex:0 0 auto">
            <div class="g1">
              <div style="font-size:17px;font-weight:700;line-height:1.4">${esc(j.name)}</div>
              <div class="job__co" style="margin-top:5px"><a class="job__colink" href="#/company/${esc(j.companyId || '')}" data-link>${esc(co.name)}</a>${co.verified ? `<i>${icon('shield')}已认证</i>` : ''}</div>
              <div class="job__co">${esc(j.city)}<i class="sep">·</i>${esc(j.edu)}<i class="sep">·</i>招 ${j.headcount} 人</div>
            </div>
          </div>
          <div class="between mt12">
            <b style="font-size:19px;font-weight:700;color:#b8791a">${esc(j.salary)}</b>
            <div style="text-align:right">
              <b style="font-size:18px;font-weight:700;color:${pass ? 'var(--jade)' : 'var(--brand)'}">${m}%</b>
              <div style="font-size:10.5px;color:var(--ink-4)">你的适配度</div>
            </div>
          </div>
          <div class="job__tags mt12">
            <span class="tag tag--b">${esc((IDX.group[j.group] || {}).name || '')}</span>
            ${(j.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
          </div>
        </div>

        ${pass ? `<div class="note note--b">${icon('shield')}<span>你已满足该岗位的能力准入要求</span></div>`
          : `<div class="note note--a">${icon('alert')}<span>${esc(Q.jobGap(j.id, ME) || '能力项尚未全部达标')}</span></div>`}

        <div class="card" style="margin:11px 14px;padding:14px">
          <b style="font-size:13.5px;display:block;margin-bottom:8px">岗位职责</b>
          ${(j.duty || []).map((d) => `<div style="font-size:13px;line-height:1.8;color:var(--ink-2);padding-left:11px;position:relative;margin-bottom:5px"><span style="position:absolute;left:0;top:9px;width:3px;height:3px;border-radius:50%;background:var(--brand-l)"></span>${esc(d)}</div>`).join('')}
        </div>

        <div class="card" style="margin:11px 14px;padding:14px">
          <b style="font-size:13.5px;display:block;margin-bottom:8px">任职要求</b>
          ${(j.require || []).map((d) => `<div style="font-size:13px;line-height:1.8;color:var(--ink-2);padding-left:11px;position:relative;margin-bottom:5px"><span style="position:absolute;left:0;top:9px;width:3px;height:3px;border-radius:50%;background:var(--amber)"></span>${esc(d)}</div>`).join('')}
        </div>

        ${(j.skills || []).length ? `<div class="card" style="margin:11px 14px;padding:14px">
          <div class="between" style="margin-bottom:11px">
            <b style="font-size:13.5px">能力要求对照</b>
            <span class="tag ${pass ? 'tag--j' : 'tag--a'}">匹配 ${m}%</span>
          </div>
          ${j.skills.map((r) => {
            const sk = IDX.skill[r.skillId] || {};
            const got = mal[r.skillId] || 0;
            const ok = got >= r.target;
            return `<div style="margin-bottom:11px">
              <div class="between" style="font-size:12px;margin-bottom:4px">
                <span>${esc(sk.name)}</span>
                <span style="color:${ok ? 'var(--jade)' : 'var(--amber)'}"><b>${got}</b><span style="color:var(--ink-4)"> / ${r.target}</span></span>
              </div>
              <div class="bar" style="position:relative">
                <i style="width:${clamp(got, 0, 100)}%;background:${ok ? 'var(--jade)' : 'var(--amber)'}"></i>
                <span style="position:absolute;left:${r.target}%;top:-2px;width:2px;height:9px;background:var(--ink-2);border-radius:1px"></span>
              </div>
            </div>`;
          }).join('')}
        </div>` : `<div class="note note--n" style="margin:11px 14px;border-radius:8px">${icon('info')}<span>通用辅助外包类岗位，不设专业能力准入要求</span></div>`}

        <div class="card" style="margin:11px 14px;padding:14px">
          <b style="font-size:13.5px;display:block;margin-bottom:7px">企业信息</b>
          <p style="font-size:12.5px;line-height:1.8;color:var(--ink-3)">${esc(co.intro)}</p>
          <div class="rowf mt12" style="gap:14px;font-size:11.5px;color:var(--ink-4);flex-wrap:wrap">
            <span>${esc(co.industry)}</span><span>${esc(co.size)}</span><span>${esc(co.city)}</span>
          </div>
        </div>
      </main>

      <div class="act">
        <button class="act__i${fg ? ' on' : ''}" id="favJob">${icon('bookmark')}<span>${fg ? '已关注' : '关注'}</span></button>
        <button class="act__i${fc ? ' on' : ''}" id="favCo">${icon('building')}<span>企业</span></button>
        <button class="btn btn--pri" id="apply">${icon('file')}投递简历</button>
      </div>`;

    mount(html, {
      title: j.name,
      after() {
        $('#favJob').addEventListener('click', () => {
          const k = 'job:' + j.id;
          const on = !Q.isFollow(k);
          if (on) Store.s.follows[k] = true; else delete Store.s.follows[k];
          Store.save();
          $('#favJob').classList.toggle('on', on);
          $('#favJob').innerHTML = icon('bookmark') + `<span>${on ? '已关注' : '关注'}</span>`;
          Toast.show(on ? '已关注该岗位' : '已取消关注');
        });
        $('#favCo').addEventListener('click', () => {
          const k = 'company:' + j.companyId;
          const on = !Q.isFollow(k);
          if (on) Store.s.follows[k] = true; else delete Store.s.follows[k];
          Store.save();
          $('#favCo').classList.toggle('on', on);
          Toast.show(on ? '已关注该企业' : '已取消关注');
        });
        $('#apply').addEventListener('click', () => {
          applyToJob(j, co);
        });
      },
    });
  });

  /* 已选学校的标签文案 */
  function pickedLabel(ids, db) {
    if (!ids || !ids.length) return '选择学校';
    const names = ids.map((id) => {
      const sc = db.schools.find((x) => x.id === id) || {};
      return sc.short || sc.name || '';
    }).filter(Boolean);
    if (names.length === 1) return names[0];
    if (names.length === 2) return names.join('、');
    return `${ids.length} 所学校`;
  }

  /* 城市 + 学校 左右分栏多选弹层 */
  function schoolPicker(opts) {
    const { cityMap, picked, onConfirm } = opts;
    const cities = Object.keys(cityMap).sort((a, c) => a.localeCompare(c, 'zh-CN'));
    cities.forEach((c) => cityMap[c].sort((a2, c2) => a2.name.localeCompare(c2.name, 'zh-CN')));
    let sel = new Set(picked || []);
    /* 当前查看的城市：优先已选学校所在城市 */
    let curCity = cities.find((c) => cityMap[c].some((x) => sel.has(x.id))) || cities[0] || '';

    const node = document.createElement('div');
    node.className = 'sheet sheet--picker';
    const countIn = (c) => cityMap[c].filter((x) => sel.has(x.id)).length;

    const render = () => {
      const schools = cityMap[curCity] || [];
      node.innerHTML = `
        <div class="sheet__h"><h3>选择城市与学校</h3><button class="xbtn" data-close>${icon('close')}</button></div>
        <div class="pk-bar">
          <button class="pk-mini" data-all>全选</button>
          <button class="pk-mini" data-none>清空</button>
          <span class="pk-count">已选 ${sel.size} 校</span>
        </div>
        <div class="pk2">
          <div class="pk2__cities">
            ${cities.map((c) => {
              const n = countIn(c);
              return `<button class="pk2__city${c === curCity ? ' on' : ''}" data-cur="${esc(c)}">
                <span>${esc(c.replace('市', ''))}</span>
                ${n ? `<i>${n}</i>` : ''}
              </button>`;
            }).join('')}
          </div>
          <div class="pk2__schools">
            <div class="pk2__shd">
              <span>${esc(curCity.replace('市', ''))}<i class="sep">·</i>${schools.length} 所</span>
              <button class="pk2__all" data-cityall>${schools.every((x) => sel.has(x.id)) ? '取消全选' : '全选'}</button>
            </div>
            ${schools.map((x) => `<button class="pk-school${sel.has(x.id) ? ' on' : ''}" data-sid="${esc(x.id)}">
              <span class="pk-check">${sel.has(x.id) ? icon('check', 'ico', 13) : ''}</span>
              <span class="pk-school__n">${esc(x.name)}</span>
              <span class="pk-school__c">${x.n} 件</span>
            </button>`).join('')}
          </div>
        </div>
        <div class="pk-foot">
          <button class="btn btn--pri btn--blk btn--lg" data-ok>确定${sel.size ? `（${sel.size} 校）` : ''}</button>
        </div>`;
      bind();
    };

    function bind() {
      const rec0 = node.__rec;
      node.querySelector('[data-close]').addEventListener('click', () => Sheet.close(rec0));
      node.querySelector('[data-all]').addEventListener('click', () => { cities.forEach((c) => cityMap[c].forEach((x) => sel.add(x.id))); render(); });
      node.querySelector('[data-none]').addEventListener('click', () => { sel.clear(); render(); });
      node.querySelectorAll('[data-cur]').forEach((b) => b.addEventListener('click', () => { curCity = b.dataset.cur; render(); }));
      node.querySelector('[data-cityall]').addEventListener('click', () => {
        const schools = cityMap[curCity] || [];
        const allOn = schools.every((x) => sel.has(x.id));
        schools.forEach((x) => { if (allOn) sel.delete(x.id); else sel.add(x.id); });
        render();
      });
      node.querySelectorAll('[data-sid]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.sid;
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        render();
      }));
      node.querySelector('[data-ok]').addEventListener('click', () => { Sheet.close(rec0); onConfirm(Array.from(sel)); });
    }

    render();
    const rec = Sheet.open(node);
    node.__rec = rec;
  }

  /* 城市/学校选择器入口（页面调用） */
  function openCityPickerSheet(picked, onConfirm) {
    const cityMap = {};
    DB.base.schools.forEach((sc) => {
      const n = (DB.works.works || []).filter((w) => w.schoolId === sc.id && w.status === 'approved').length;
      if (n > 0) (cityMap[sc.city] = cityMap[sc.city] || []).push({ id: sc.id, name: sc.name, short: sc.short, n });
    });
    const cities = Object.keys(cityMap).sort((a, c) => a.localeCompare(c, 'zh-CN'));
    cities.forEach((c) => cityMap[c].sort((a2, c2) => a2.name.localeCompare(c2.name, 'zh-CN')));
    schoolPicker({ cityMap, cities, picked: picked || [], onConfirm });
  }

  /* ============================================================
     投递简历：写入申请记录 + 生成消息
     ============================================================ */
  function applyToJob(j, co) {
    DB.works.applications = DB.works.applications || [];
    const exist = DB.works.applications.find((a) => a.jobId === j.id && a.studentId === ME);
    if (exist) {
      Toast.show('已投递过该岗位，可在「我的投递」查看进度');
      setTimeout(() => { location.hash = '#/me/applications'; }, 600);
      return;
    }
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
      + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
    const ap = {
      id: 'AP' + Date.now(),
      jobId: j.id,
      companyId: j.companyId,
      studentId: ME,
      status: '已投递',
      createdAt: stamp,
      updatedAt: stamp,
      note: '等待企业查看',
      resumeSnapshot: { skills: (IDX.major[IDX.student[ME].majorId] || {}).name || '', degree: IDX.student[ME].degree, works: 0, gpa: IDX.student[ME].gpa || '' },
    };
    DB.works.applications.unshift(ap);

    const jn = String(j.name || '').replace(/（[^）]*）/g, '');
    DB.works.notifications = DB.works.notifications || [];
    DB.works.notifications.unshift({
      id: 'N' + Date.now(),
      type: 'apply',
      fromUserId: ME,
      text: `你已投递「${jn}」给 ${co.short || co.name}`,
      createdAt: stamp,
      read: false,
      targetType: 'job',
      targetId: j.id,
      companyId: j.companyId,
    });
    Toast.show('简历已投递给 ' + (co.short || co.name));
    setTimeout(() => { location.hash = '#/me/applications'; }, 700);
  }

  /* ============================================================
     我的
     ============================================================ */
  /* 岗位方向：按技能加权计算达成度（权重来自各方向的核心技能） */
  const DIRS = [
    { name: '研发创新类', w: { SK04: 3, SK01: 3, SK11: 2, SK03: 2, SK09: 1 } },
    { name: '工程技术类', w: { SK11: 3, SK04: 3, SK08: 2, SK07: 1 } },
    { name: '商务运营类', w: { SK06: 3, SK03: 2, SK05: 2, SK08: 2, SK02: 1 } },
    { name: '职能管理类', w: { SK08: 3, SK07: 3, SK06: 2, SK10: 1 } },
    { name: '基础服务实操类', w: { SK06: 3, SK05: 2, SK02: 2, SK07: 1 } },
    { name: '通用辅助外包类', w: { SK07: 2, SK06: 2, SK02: 2, SK10: 1 } },
  ];

  function dirScore(sid, dir) {
    const map = Q.skills(sid).reduce((o, x) => ((o[x.skillId] = x.score), o), {});
    let w = 0, acc = 0;
    Object.keys(dir.w).forEach((k) => {
      w += dir.w[k];
      acc += dir.w[k] * (map[k] || 0);
    });
    return w ? Math.round(acc / w) : 0;
  }

  /* 我的投递：列表 + 状态 */
  route('me/applications', () => {
    const apps = (DB.works.applications || []).filter((a) => a.studentId === ME)
      .slice().sort((x, y) => String(y.updatedAt).localeCompare(String(x.updatedAt)));
    const ST = {
      '已投递': ['已投递', 'st'],
      '已查看': ['已查看', 'vw'],
      '感兴趣': ['感兴趣', 'in'],
      '邀请面试': ['邀请面试', 'iv'],
      '进入笔试': ['笔试中', 'iv'],
      '不合适': ['不合适', 'no'],
      '已录用': ['已录用', 'of'],
    };
    const counts = apps.reduce((o, a) => { o[a.status] = (o[a.status] || 0) + 1; return o; }, {});
    const pending = (counts['邀请面试'] || 0) + (counts['感兴趣'] || 0);

    const html = `
      ${UI.head({ back: true, title: '我的投递' })}
      <main class="main">
        ${apps.length ? `
        <div class="note note--n apnote">${icon('info')}<span>共 <b>${apps.length}</b> 份投递${pending ? `，其中 <b>${pending}</b> 个等待你处理` : ''}</span></div>
        <div class="aprow">
          ${['已投递', '已查看', '感兴趣', '邀请面试', '进入笔试', '已录用'].map((k) => `
            <div class="aprow__i">
              <b>${counts[k] || 0}</b>
              <span>${k === '进入笔试' ? '笔试中' : k}</span>
            </div>`).join('')}
        </div>
        <div class="px" style="padding-bottom:20px">
          ${apps.map((a) => {
            const j = IDX.job[a.jobId] || {};
            const co = IDX.company[a.companyId] || {};
            const st = ST[a.status] || ['未知', 'st'];
            return `<a class="card ap" href="#/job/${a.jobId}" data-link>
              <div class="ap__top">
                <img src="${esc(co.logo || '')}" alt="" class="ap__logo">
                <div class="g1">
                  <b class="ap__job">${esc(jobName(j.name) || '岗位已下线')}</b>
                  <span class="ap__co">${esc(co.name || co.short || '')}</span>
                </div>
                <span class="nbadge nbadge--${st[1]}">${st[0]}</span>
              </div>
              <div class="ap__meta">
                <span>${esc(j.city || '')}</span>
                ${j.salary ? `<span>${esc(j.salary)}</span>` : ''}
                <span>投于 ${esc(String(a.createdAt).slice(5, 16))}</span>
              </div>
              ${a.note && /面试|笔试|截止|要求/.test(a.note) ? `<div class="ap__note">${icon('info')}${esc(a.note)}</div>` : ''}
            </a>`;
          }).join('')}
        </div>`
        : `<div style="padding-top:40px">${UI.empty('还没有投递记录', '去岗位页看看匹配的机会', 'jobs')}</div>
           <div class="px" style="margin-top:16px"><a class="btn btn--pri btn--blk btn--lg" href="#/jobs" data-link>去看岗位</a></div>`}
      </main>
      ${UI.tabbar('me')}`;
    mount(html, { title: '我的投递' });
  });

  route('me', () => {
    const s = IDX.student[ME];
    const sch = IDX.school[s.schoolId] || {};
    const mj = IDX.major[s.majorId] || {};
    const myWorks = (DB.works.works || []).filter((w) => w.studentId === ME);
    const passed = myWorks.filter((w) => w.status === 'approved');
    const pending = myWorks.filter((w) => w.status === 'pending').length;

    /* 培养矩阵只覆盖前 6 个学期 */
    const g = Number(s.grade) || 2022;
    const allSems = [];
    for (let i = 0; i < 4; i += 1) {
      allSems.push(`${g + i}-${g + i + 1}-1`, `${g + i}-${g + i + 1}-2`);
    }
    /* 培养方案：本科 8 学期 / 专科 6 学期 */
    const isZk = (s.degree || '本科') === '专科';
    const semCount = isZk ? 6 : 8;
    const sems = allSems.slice(0, semCount);

    const perSem = sems.map((n) => passed.filter((w) => w.semester === n).length);
    const totalWorks = perSem.reduce((a, b) => a + b, 0) || 1;

    const tone = (v) => (v >= 80 ? 'hi' : v >= 60 ? 'mid' : 'low');
    const skillMap = Q.skills(ME).reduce((o, x) => ((o[x.skillId] = x.score), o), {});

    /* 达成度随累计成果推进；目标/缺项来自培养矩阵（仅研发创新类） */
    /* 当前适合的岗位：目标岗位优先，否则取匹配度最高 */
    const tgtJob = IDX.job[Store.s.targetJob || s.targetJob] || {};
    const fitName = jobName(tgtJob.name) || (() => {
      const best = (DB.base.jobs || [])
        .filter((x) => !x.general)
        .map((x) => ({ n: jobName(x.name), m: Q.jobMatch(x.id, ME) }))
        .sort((a, b) => b.m - a.m)[0];
      return best ? best.n : '总达成度';
    })();

    /* 分学期培养方案：按专业族取（本科 8 学期 / 专科 6 学期，学分来自 meta） */
    const planRoot = DB.plan || {};
    const famPlan = ((planRoot.families || {})[mj.family] || []);
    const outLabels = ((planRoot.meta || {}).labels || ['课内', '第二课堂', '认证', '自主', '在岗']);
    const credits = (((planRoot.meta || {}).credit || {})[isZk ? '专科' : '本科']) || [];
    const planRows = famPlan.slice(0, semCount).map((sem, i) => {
      const goals = (sem.goals || []).map((g) => {
        const got = skillMap[g.sk] || 0;
        return { s: g.s, t: g.t, got, target: g.target, done: got >= g.target };
      });
      const rate = goals.length
        ? Math.round(goals.reduce((a, g) => a + Math.min(100, g.target ? (g.got / g.target) * 100 : 0), 0) / goals.length)
        : 0;
      const outCount = outLabels.reduce((a, k) => a + ((sem.out || {})[k] || []).length, 0);
      return { no: sem.no, module: sem.module || '', credit: credits[i] || 0, goals, rate, works: perSem[i] || 0, out: sem.out || {}, outCount };
    });
    const totalCredit = planRows.reduce((a, r) => a + r.credit, 0) || 1;
    const totalRate = Math.round(planRows.reduce((a, r) => a + r.rate * r.credit, 0) / totalCredit);
    /* 对口岗位：按专业名取（同族内不同专业岗位不同） */
    const myJobs = ((planRoot.jobs || {})[mj.name]) || [];
    const mainJob = myJobs[0] || mj.name || '培养方案';

    const bodyHtml = () => planRows.map((r) => `<tr class="plan-row" data-sem="${r.no}">
      <td class="c-sem"><b>第 ${r.no} 学期</b><i>${r.credit} 学分</i></td>
      <td class="c-goal">
        <ol class="g-lab">${r.goals.map((g, i) => `<li class="${g.done ? 'ok' : 'gap'}"><span class="g-n">${i + 1}</span><span class="g-t">${esc(g.t)}</span></li>`).join('')}</ol>
      </td>
      <td class="c-num">${r.works}</td>
      <td class="c-num pct ${tone(r.rate)}">${r.rate}%</td>
    </tr>`).join('') + `<tr class="sum">
      <td class="c-sem"><b>总计</b><i>${totalCredit} 学分</i></td>
      <td class="c-cap c-none"><span class="c-fit">${esc(fitName)}</span></td>
      <td class="c-num">${totalWorks}</td>
      <td class="c-num pct ${tone(totalRate)}">${totalRate}%</td>
    </tr>`;

    const hasMx = (d) => !!(DB.base.trackMatrix || {})[d.name];
    const picked = DIRS.find((d) => d.name === Store.s.dir)
      || DIRS.find(hasMx)
      || A.sortBy(DIRS.map((d) => ({ d, v: dirScore(ME, d) })), (x) => x.v, 'desc')[0].d;
    const intent = Store.s.intent || s.intent;
    const dirRate = dirScore(ME, picked);

    const html = `
      ${UI.head({ back: true, title: '我的', right: `<a class="hd__btn" href="#/settings" data-link>${icon('settings')}</a>` })}
      <main class="main">
        <div class="me-hd">
          <div class="me-hd__top">
            <img src="${esc(s.avatar)}" alt="">
            <div class="me-hd__n">
              <h1>${esc(s.name)}</h1>
              <p>${esc(sch.name || '')}<i class="sep">·</i>${esc(mj.name || '')}<i class="sep">·</i>${esc(s.grade)}级</p>
            </div>
            <a class="me-hd__fav" href="#/me/favs" data-link aria-label="我的收藏">${icon('bookmark', 'ico', 20)}</a>
          </div>

          ${UI.stats([
            ['成果', passed.length, '#/me/works'],
            ['关注', Object.keys(Store.s.follows).length, '#/me/follow'],
            ['粉丝', s.followers, '#/me/follow?tab=fans'],
            ['获赞', s.likes],
          ])}
        </div>

        <div class="me-sel">
          <button class="me-sel__i" id="pickIntent">
            <span>毕业去向<i class="me-sel__v">${icon('chevron')}</i></span>
            <b><em id="valIntent">${esc(intent)}</em></b>
          </button>
          <button class="me-sel__i" id="pickDir">
            <span>岗位方向<i class="me-sel__v">${icon('chevron')}</i></span>
            <b><em id="valDir">${esc(picked.name)}</em></b>
          </button>
        </div>


        <div class="me-sel" style="margin-top:10px">
          <div class="me-sel__i me-sel__i--ro">
            <span>岗位达成度<i class="me-sel__v">${icon('chevron')}</i></span>
            <b><em class="me-sel__ro">${dirRate}%</em></b>
          </div>
          <button class="me-sel__i" id="pickSalary">
            <span>期望薪资<i class="me-sel__v">${icon('chevron')}</i></span>
            <b><em id="valSalary">${salaryOf(s)}</em></b>
          </button>
        </div>

        <div class="me-sel" style="margin-top:10px">
          <a class="me-sel__i" href="#/resume/${ME}" data-link>
            <span>电子简历<i class="me-sel__v">${icon('chevron')}</i></span>
            <b><em>${passed.length} 件成果</em></b>
          </a>
          <a class="me-sel__i" href="#/me/progress" data-link>
            <span>能力画像<i class="me-sel__v">${icon('chevron')}</i></span>
            <b><em>轨迹与同专业对比</em></b>
          </a>
        </div>

        <div class="grp" style="margin-top:12px">
          <a class="cell" href="#/me/applications" data-link>
            <span class="cell__ico b">${icon('file')}</span>
            <div class="cell__b"><b>我的投递</b><span>${(DB.works.applications || []).length} 份简历<i class="sep">·</i>${(DB.works.applications || []).filter((x) => x.status === '邀请面试' || x.status === '感兴趣').length} 个待处理</span></div>
            <span class="cell__v">${icon('chevron')}</span>
          </a>
          <a class="cell" href="#/me/works" data-link>
            <span class="cell__ico j">${icon('film')}</span>
            <div class="cell__b"><b>我的成果</b><span>${myWorks.length} 件${pending ? `<i class="sep">·</i>${pending} 件待审核` : ''}</span></div>
            <span class="cell__v">${icon('chevron')}</span>
          </a>
          <a class="cell" href="#/settings" data-link>
            <span class="cell__ico">${icon('settings')}</span>
            <div class="cell__b"><b>设置</b><span>账号与隐私</span></div>
            <span class="cell__v">${icon('chevron')}</span>
          </a>
        </div>

        <div class="me-tbl">
          <div class="me-tbl__hd" id="tblTitle">${esc(mainJob)}<span>分学期培养</span></div>
          <div class="me-tbl__scroll">
            <table class="tbl-plan">
              <thead><tr><th>学期</th><th>能力目标</th><th>成果</th><th>达成度</th></tr></thead>
              <tbody id="tblBody">${bodyHtml()}</tbody>
            </table>
          </div>
        </div>

        <div style="padding:18px 16px 24px">
          <button class="btn btn--blk" id="resetData">重置演示数据</button>
        </div>
      </main>
      ${UI.tabbar('me')}`;

    mount(html, {
      title: '我的',
      after() {
        $('#pickIntent').addEventListener('click', () => {
          pickSheet('毕业去向', DB.base.intents.map((t) => [t, t]), Store.s.intent || s.intent, (v) => {
            Store.s.intent = v;
            Store.save();
            $('#valIntent').textContent = v;
          });
        });

        $('#pickDir').addEventListener('click', () => {
          pickSheet('岗位方向', DIRS.map((d) => [d.name, d.name]), Store.s.dir || picked.name, (v) => {
            const d = DIRS.find((x) => x.name === v);
            if (!d) return;
            Store.s.dir = d.name;
            Store.save();
            $('#valDir').textContent = d.name;
          });
        });

        $('#pickSalary').addEventListener('click', () => {
          const OPTS = [3000, 5000, 6000, 7000, 8000, 10000, 12000, 15000, 18000, 20000];
          const cur = String(Number(Store.s.expectSalary || s.expectSalary) || '');
          pickSheet(
            '期望薪资',
            OPTS.map((v) => [String(v), salaryOf({ expectSalary: v })]),
            cur,
            (val) => {
              const v = Number(val);
              Store.s.expectSalary = v;
              Store.save();
              $('#valSalary').textContent = salaryOf({ expectSalary: v });
            },
          );
        });

        /* 学期明细弹层：完整能力目标 + 成果产出 */
        const openSem = (no) => {
          const r = planRows.find((x) => x.no === no);
          if (!r) return;
          const node = document.createElement('div');
          node.className = 'sheet sheet--sem';
          node.innerHTML = `
            <div class="sheet__h"><h3>第 ${r.no} 学期</h3><button class="xbtn" data-close>${icon('close')}</button></div>
            <div class="sheet__b">
              <p class="sem-mod">${esc(r.module)}</p>
              <div class="sem-blk">
                <b class="sem-t">能力目标</b>
                <ol class="sem-goals">${r.goals.map((g, i) => `<li class="${g.done ? 'ok' : 'gap'}">
                  <span class="sg-n">${i + 1}</span>
                  <div class="sg-b"><p>${esc(g.t)}</p></div>
                </li>`).join('')}</ol>
              </div>
              <div class="sem-blk">
                <b class="sem-t">成果产出</b>
                <div class="sem-out">${outLabels.filter((k) => (r.out[k] || []).length).map((k) => `<div class="so-r"><span>${esc(k)}</span><p>${(r.out[k] || []).map(esc).join('、')}</p></div>`).join('') || '<p class="so-none">—</p>'}</div>
              </div>
            </div>`;
          const rec = Sheet.open(node);
          node.querySelector('[data-close]').addEventListener('click', () => Sheet.close(rec));
        };
        $$('.plan-row').forEach((tr) => tr.addEventListener('click', () => openSem(Number(tr.dataset.sem))));

        $('#resetData').addEventListener('click', () => {
          Store.s = { likes: {}, favs: {}, follows: {}, read: {}, intent: null, targetJob: null, dir: null, joined: {}, expectSalary: null };
          Store.save();
          Toast.show('演示数据已重置');
          setTimeout(() => location.reload(), 600);
        });
      },
    });
  });

  /* ============================================================
     岗位达成度
     ============================================================ */
  route('me/progress', () => {
      const s = IDX.student[ME];
      const job = IDX.job[Store.s.targetJob || s.targetJob] || {};
      const total = Q.jobMatch(job.id, ME);
      const profPct = Q.profScore(ME, job.id);
      const dims = Q.dimScore(ME);
      const mal = Q.skills(ME).reduce((o, x) => ((o[x.skillId] = x.score), o), {});
      const groups = (IDX.major[s.majorId] || {}).groups || [];
      const nat = { '专业能力': 71, '综合素养': 76, '特色专长': 62 };

      /* 成果：专业技能（累计时长）、综合素养、特色专长（件数） */
      const allW = (DB.works.works || []).filter((w) => w.studentId === ME && w.status === 'approved');
      const profWorks = allW.filter((w) => w.type === '专业技能');
      const socWorks = allW.filter((w) => w.type === '综合素养');
      const spWorks = allW.filter((w) => w.type === '特色专长');
      const profHours = profWorks.reduce((sum, w) => sum + (w.buildTime ? w.buildTime * 8 : 0), 0);

      /* 分学期轨迹：专业能力（实际）+ 培养目标（参考线） */
      const profSeries = Q.semesterDimSeries(ME, '专业能力', profPct);
      const sems = profSeries.map((x) => x.sem);
      const gradeBase = Number(s.grade) || 2022;
      const semIdx = (sem) => {
        const p2 = String(sem).split('-');
        return (Number(p2[0]) - gradeBase) * 2 + (Number(p2[2]) - 1);
      };
      const semLabel = (sem) => {
        const i2 = semIdx(sem);
        const names = ['大一', '大二', '大三', '大四', '大五', '大六'];
        const nm = names[Math.floor(i2 / 2)];
        if (!(i2 >= 0) || !nm) return String(sem).split('-')[0].slice(2) + (String(sem).slice(-1) === '1' ? '上' : '下');
        return nm + (i2 % 2 ? '下' : '上');
      };
      /* 参考线：该专业培养方案每学期的能力目标均分 */
      const mjNow = IDX.major[s.majorId] || {};
      const planFam = ((DB.plan || {}).families || {})[mjNow.family] || [];
      const refSeries = sems.map((sem) => {
        const row = planFam[semIdx(sem)];
        if (!row || !(row.goals || []).length) return null;
        return Math.round(row.goals.reduce((a, gg) => a + gg.target, 0) / row.goals.length);
      });
      const hasRef = refSeries.some((v) => v != null);

      /* 排名：全校 + 同专业，按岗位达成度 */
      /* 全校=所有学校；同专业=同校同专业 */
      const allStu = DB.works.students || [];
      const sameStu = allStu.filter((x) => x.schoolId === s.schoolId && x.majorId === s.majorId);
      const rankOf = (arr) => {
        const scores = arr.map((x) => ({ id: x.id, v: x.targetJob ? Q.jobMatch(x.targetJob, x.id) : 0 }))
          .sort((a, b) => b.v - a.v);
        const idx = scores.findIndex((x) => x.id === ME);
        return { rank: idx < 0 ? arr.length : idx + 1, total: arr.length };
      };
      const schoolRank = rankOf(allStu);
      const majorRank = rankOf(sameStu);
      const beatPct = Math.round(((schoolRank.total - schoolRank.rank) / Math.max(1, schoolRank.total - 1)) * 100);

      /* 当前能力最匹配的岗位（排除意向岗位本身，按达成度降序） */
      const allJobs = (DB.base.jobs || []).filter((x) => !x.general);
      const intentName = jobName(job.name);
      const cand = allJobs
        .map((x) => ({ j: x, m: Q.jobMatch(x.id, ME) }))
        .filter((x) => x.j.id !== job.id && jobName(x.j.name) !== intentName)
        .sort((a, b) => b.m - a.m);
      const best = cand[0] || { j: job, m: total };

      /* 能力现状 vs 意向岗位：超出则表扬，不足则鼓励 */
      const gapVal = best.m - profPct;
      let verdict = '';
      let verdictTone = 'ahead';
      if (gapVal >= 5) {
        verdictTone = 'ahead';
        verdict = `你的能力已经能覆盖更高要求的「${jobName(best.j.name) || '相关'}」岗位，达成度 ${best.m}%，比意向岗位高出 ${gapVal} 个百分点——把目标往上调一档，机会更大。`;
      } else if (gapVal <= -5) {
        verdictTone = 'behind';
        verdict = `距意向岗位还差 ${Math.abs(gapVal)} 个百分点，主要缺口在个别专业能力上。补齐这几项，下一轮就能达标，别急。`;
      } else {
        verdictTone = 'flat';
        verdict = `你的能力与意向岗位基本吻合（${profPct}%），先把现有成果打磨透，再往更高要求的岗位试探。`;
      }

      const html = `
        ${UI.head({ back: true, title: '能力画像' })}
        <main class="main">
          <div class="px" style="padding-top:12px">
            <div class="pg-plan">
              <div class="pg-plan__hd">
                <span class="pg-plan__tag pg-plan__tag--a">意向</span>
                <div class="pg-plan__cells">
                  <div class="pg-plan__c">
                    <span>岗位</span>
                    <b>${esc(jobName(job.name) || '未设定')}</b>
                  </div>
                  <div class="pg-plan__c">
                    <span>达成度</span>
                    <b class="tone-brand">${profPct}<em>%</em></b>
                  </div>
                  <div class="pg-plan__c">
                    <span>期望薪资</span>
                    <b class="tone-wine">${salaryOf(s)}</b>
                  </div>
                </div>
              </div>

              <div class="pg-plan__verdict pg-plan__verdict--${verdictTone}">
                ${icon(verdictTone === 'ahead' ? 'sparkle' : verdictTone === 'behind' ? 'target' : 'info', 'ico', 15)}
                <p>${esc(verdict)}</p>
              </div>

              <div class="pg-plan__hd pg-plan__hd--b">
                <span class="pg-plan__tag pg-plan__tag--b">匹配</span>
                <div class="pg-plan__cells">
                  <div class="pg-plan__c">
                    <span>岗位</span>
                    <b>${esc(jobName(best.j.name) || '—')}</b>
                  </div>
                  <div class="pg-plan__c">
                    <span>达成度</span>
                    <b class="tone-brand">${best.m}<em>%</em></b>
                  </div>
                  <div class="pg-plan__c">
                    <span>薪资</span>
                    <b class="tone-jade">${esc(best.j.salary || '—')}</b>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="card pg-sec" style="margin:12px 14px;padding:16px">
            <b class="pg-sec__t">能力构成</b>
            <div class="pg-caps">
              <div class="pg-cap">
                <span class="pg-cap__n">专业能力<i class="pg-cap__d"></i></span>
                <b class="pg-cap__v">${profWorks.length}<em>件</em></b>
                <u class="pg-cap__u">${profHours} 小时</u>
              </div>
              <div class="pg-cap">
                <span class="pg-cap__n">综合素养<i class="pg-cap__d pg-cap__d--jade"></i></span>
                <b class="pg-cap__v">${socWorks.length}<em>件</em></b>
                <u class="pg-cap__u">素养类作品</u>
              </div>
              <div class="pg-cap">
                <span class="pg-cap__n">特色专长<i class="pg-cap__d pg-cap__d--gold"></i></span>
                <b class="pg-cap__v">${spWorks.length}<em>件</em></b>
                <u class="pg-cap__u">${spWorks.length ? '专项作品' : '持续积累'}</u>
              </div>
            </div>
            <p class="pg-note">专业能力达成度只统计岗位要求的专业能力类技能，不含素养与专长</p>
          </div>

          <div class="card pg-sec pg-rankcard" style="margin:12px 14px;padding:16px">
            <b class="pg-sec__t">排名</b>
            <div class="pg-rank">
              <div class="pg-rank__i">
                <span>全校排名</span>
                <b>${schoolRank.rank}<em>/ ${schoolRank.total}</em></b>
              </div>
              <div class="pg-rank__i">
                <span>同专业排名</span>
                <b>${majorRank.rank}<em>/ ${majorRank.total}</em></b>
              </div>
            </div>
            <p class="pg-note">按各人意向岗位的达成度计算<i class="sep">·</i>超过全校 ${beatPct}% 的同学</p>
          </div>

          <div class="card pg-sec" style="margin:12px 14px;padding:16px">
            <b class="pg-sec__t">成长轨迹</b>
            <p class="pg-note2">实线为实际专业能力，虚线为培养目标参考线</p>
            <div class="rowf" style="gap:14px;margin:4px 0 8px">
              <span class="pg-lgd">
                <span class="pg-lgd__d" style="background:#0a4e8b"></span>专业能力
              </span>
              ${hasRef ? `<span class="pg-lgd">
                <span class="pg-lgd__d pg-lgd__d--ref"></span>培养目标
              </span>` : ''}
            </div>
            ${sems.length ? UI.lineChart({
              labels: sems.map(semLabel),
              series: [
                { name: '专业能力', color: '#0a4e8b', area: true, data: profSeries.map((x) => x.v) },
                ...(hasRef ? [{ name: '培养目标', color: '#b8860b', dashed: true, data: refSeries }] : []),
              ],
              max: 100, min: 0, title: '分学期达成度',
            }) : UI.empty('暂无学期数据', '', 'chart')}
          </div>

        </main>
        ${UI.tabbar('me')}`;

      mount(html, { title: '能力画像' });
    });

  global.PagesA = { mount, commentSheet, cmtUser, cmtItem, userHref, openComments: commentListSheet, openShare: shareSheet };
})(window);
