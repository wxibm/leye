/* ============================================================
   乐业 · 页面：发布 / 消息 / 简历 / 各项二级页
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.App, UI = global.UI;
  const { icon, esc, Q, Store, IDX, DB, route, $, $$, Toast, Sheet, num, fmtDate, relTime, pct, clamp, empTag, jobName, salaryOf, semShort } = A;
  const ME = 'S01';

  function mount(html, opts) {
    const o = opts || {};
    document.title = (o.title ? o.title + ' · ' : '') + '乐业';
    $('#app').innerHTML = html;
    if (o.scroll !== false) window.scrollTo(0, 0);
    if (o.after) o.after();
  }

  /* 教师行：头像 + 姓名 + 成果数 / 学生数（学校页、专业页、教师列表页共用） */
  function tRow(t, w, st) {
    return `<a class="trow" href="#/teacher/${esc(t.id)}" data-link>
      <img src="${esc(t.avatar || '')}" alt="">
      <div class="trow__b">
        <b>${esc(t.name)}</b>
        <span>学生 ${st} 位<i class="sep">·</i>成果 ${w} 件</span>
      </div>
      ${icon('chevron', 'ico', 14)}
    </a>`;
  }

  /* 按教师汇总成果数与去重学生数 */
  function tSum(list) {
    const m = new Map();
    list.forEach((w) => {
      if (!w.teacherId) return;
      const o = m.get(w.teacherId) || { n: 0, st: new Set() };
      o.n++; o.st.add(w.studentId); m.set(w.teacherId, o);
    });
    return m;
  }

  /* ============================================================
     发布成果（单页流程）
     ============================================================ */
  route('publish', () => {
    const s = IDX.student[ME];
    const courses = DB.base.courses.filter((c) => c.schoolId === s.schoolId);
    const teachers = DB.base.teachers.filter((t) => t.schoolId === s.schoolId);
    const sem = 5;

    const html = `
      ${UI.head({ back: true, title: '提交成果' })}
      <main class="main" style="padding-bottom:calc(60px + env(safe-area-inset-bottom))">
        <div class="note note--b">${icon('info')}<span>提交后先由 AI 初评，再由指导教师复核。默认仅本校师生可见，需教师推荐才对外公开。</span></div>

        <div class="px" style="margin-top:12px"><div class="card" style="padding:16px 14px 2px">
          <div class="field">
            <div class="field__l">成果类型 <em>*</em></div>
            <div class="opts" id="typeOpts">
              ${['专业技能', '综合素养', '特色专长'].map((t, i) => `<button class="opt${i === 0 ? ' on' : ''}" data-type="${t}">${t}</button>`).join('')}
            </div>
          </div>

          <div class="field">
            <div class="field__l">所属学期 <em>*</em></div>
            <select class="inp" id="fSem">
              ${['2025-2026-1', '2025-2026-2', '2024-2025-1', '2024-2025-2'].map((x) => `<option${x === '2025-2026-1' ? ' selected' : ''}>${x}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <div class="field__l">成果标题 <em>*</em></div>
            <input class="inp" id="fTitle" placeholder="例如：校园二手交易平台前端实现" maxlength="40">
            <div class="cnt"><span id="tCnt">0</span>/40</div>
          </div>

          <div class="field">
            <div class="field__l">成果简介 <em>*</em><span>说清楚做了什么、怎么做的</span></div>
            <textarea class="inp" id="fSum" placeholder="介绍成果的背景、你的具体工作、使用的技术与方法、最终成果。至少 50 字，300 字以内。" maxlength="300"></textarea>
            <div class="cnt"><span id="sCnt">0</span>/300</div>
          </div>

          <div class="field" id="courseField">
            <div class="field__l">关联课程 <em>*</em></div>
            <select class="inp" id="fCourse">
              <option value="">请选择课程</option>
              ${courses.map((c) => `<option value="${c.id}">${esc(c.name)} · ${c.credit} 学分</option>`).join('')}
            </select>
          </div>

          <div class="field" id="durField">
            <div class="field__l">制作时长 <em>*</em><span>按 1 天 = 8 小时换算</span></div>
            <div class="dur">
              <div class="dur__val">
                <b id="durDay">0 天</b>
                <span id="durHour">0 小时</span>
              </div>
              <input type="range" id="fDur" min="1" max="100" step="1" value="1" class="dur__range">
              <div class="dur__scale"><span>1 天</span><span>25 天</span><span>50 天</span><span>75 天</span><span>100 天</span></div>
            </div>
          </div>

          <div class="field" id="socialField" style="display:none">
            <div class="field__l">综合素养类型 <em>*</em></div>
            <select class="inp" id="fSocial">
              <option value="">请选择类型</option>
              ${DB.base.socialTypes.map((t) => `<option>${esc(t)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <div class="field__l">指导教师 <em>*</em></div>
            <select class="inp" id="fTeacher">
              ${teachers.map((t) => `<option value="${t.id}"${t.id === s.teacherId ? ' selected' : ''}>${esc(t.name)} · ${esc(t.title)} · ${esc(t.dept)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <div class="field__l">成果视频 <em>*</em><span>MP4 / MOV · 100MB 内 · 50–90 秒</span></div>
            <input type="file" id="fVideoFile" accept="video/*" style="display:none">
            <button class="upload" id="vDrop">
              ${icon('film', 'ico', 26)}
              <b>点击上传成果视频</b>
              <span>从相册选择或直接拍摄</span>
            </button>
            <video id="vPreview" style="display:none;width:100%;border-radius:10px;margin-top:10px;background:#000" controls playsinline></video>
          </div>

          <div class="field" style="border-bottom:0">
            <div class="field__l">成果图片 <span>首张作为封面</span></div>
            <input type="file" id="fImgFile" accept="image/*" multiple style="display:none">
            <div class="rowf" style="gap:9px;flex-wrap:wrap" id="imgWrap"></div>
            <button class="upimg upimg--wide" id="imgAdd">
              ${icon('plus', 'ico', 22)}<b>添加成果图片</b><span>最多 3 张，首张作为封面</span>
            </button>
          </div>
        </div></div>

        <div style="padding:16px 14px 24px;display:flex;gap:9px">
          <button class="btn btn--lg" style="flex:0 0 96px">存草稿</button>
          <button class="btn btn--pri btn--lg g1" id="submitBtn">提交并送 AI 初评</button>
        </div>
      </main>
      ${UI.tabbar('publish')}`;

    mount(html, {
      title: '提交成果',
      after() {
        let type = '专业技能';

        $('#typeOpts').addEventListener('click', (e) => {
          const b = e.target.closest('[data-type]');
          if (!b) return;
          type = b.dataset.type;
          $$('#typeOpts .opt').forEach((x) => x.classList.toggle('on', x === b));
          $('#courseField').style.display = type === '专业技能' ? '' : 'none';
          $('#durField').style.display = type === '专业技能' ? '' : 'none';
          $('#socialField').style.display = type === '综合素养' ? '' : 'none';
        });

        /* 制作时长滑动条：显示天与换算小时（1 天 = 8 小时） */
        const durRange = $('#fDur');
        const syncDur = () => {
          const d = Number(durRange.value) || 0;
          $('#durDay').textContent = d + ' 天';
          $('#durHour').textContent = (d * 8) + ' 小时';
          durRange.style.setProperty('--pct', ((d - 1) / 99 * 100) + '%');
        };
        durRange.addEventListener('input', syncDur);
        syncDur();

        $('#fTitle').addEventListener('input', (e) => { $('#tCnt').textContent = e.target.value.length; });
        $('#fSum').addEventListener('input', (e) => { $('#sCnt').textContent = e.target.value.length; });

        /* 视频上传 */
        let videoUrl = null, videoName = '';
        $('#vDrop').addEventListener('click', () => $('#fVideoFile').click());
        $('#fVideoFile').addEventListener('change', (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          if (!/^video\//.test(f.type)) { Toast.show('请选择视频文件'); return; }
          if (f.size > 100 * 1024 * 1024) { Toast.show('视频超过 100MB，请压缩后再上传'); return; }
          videoName = f.name;
          videoUrl = URL.createObjectURL(f);
          $('#vDrop').classList.add('done');
          $('#vDrop').innerHTML = `${icon('check', 'ico', 26)}<b>${esc(f.name)}</b><span>${(f.size / 1048576).toFixed(1)} MB · 点击可替换</span>`;
          const pv = $('#vPreview');
          pv.src = videoUrl; pv.style.display = 'block';
        });

        /* 图片上传 */
        let imgs = [];
        const drawImgs = () => {
          const wrap = $('#imgWrap');
          wrap.innerHTML = imgs.map((src, i) => `
            <div class="upimg upimg--fill">
              <img src="${src}" alt="">
              <button class="upimg__x" data-del="${i}">${icon('close', 'ico', 12)}</button>
              ${i === 0 ? '<span class="upimg__cover">封面</span>' : ''}
            </div>`).join('');
          const wide = $('#imgAdd');
          if (wide) wide.style.display = imgs.length >= 3 ? 'none' : '';
          wrap.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', (e) => {
            e.stopPropagation();
            imgs.splice(+btn.dataset.del, 1);
            drawImgs();
          }));
        };
        drawImgs();
        $('#imgAdd').addEventListener('click', () => $('#fImgFile').click());
        $('#fImgFile').addEventListener('change', (e) => {
          const fs2 = Array.prototype.slice.call(e.target.files || []);
          fs2.forEach((f) => {
            if (!/^image\//.test(f.type)) return;
            if (imgs.length >= 3) { Toast.show('最多 3 张图片'); return; }
            imgs.push(URL.createObjectURL(f));
          });
          drawImgs();
          e.target.value = '';
        });

        $('#submitBtn').addEventListener('click', () => {
          const title = $('#fTitle').value.trim();
          const sum = $('#fSum').value.trim();
          const course = $('#fCourse').value;
          const semVal = $('#fSem').value;
          if (!title) { Toast.show('请填写成果标题'); return; }
          if (sum.length < 50) { Toast.show('成果简介至少 50 字'); return; }
          if (!videoUrl) { Toast.show('请上传成果视频'); return; }
          if (type === '专业技能' && !course) { Toast.show('专业技能类需关联课程'); return; }
          if (type === '专业技能' && !(Number($('#fDur').value) > 0)) { Toast.show('请设置制作时长'); return; }
          if (type === '综合素养' && !$('#fSocial').value) { Toast.show('请选择综合素养类型'); return; }

          const useImgs = imgs.length ? imgs : ['assets/img/covers/cover-01.svg'];
          const w = {
            id: 'W' + Date.now(), title, studentId: ME, schoolId: s.schoolId, majorId: s.majorId,
            teacherId: $('#fTeacher').value, courseId: course || null, type, semester: semVal,
            publishedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
            cover: useImgs[0], images: useImgs, summary: sum,
            visibility: 'school', status: 'pending', aiScore: 0, teacherScore: null, similarity: 0,
            views: 0, likes: 0, favs: 0, comments: 0, aiComment: '', teacherComment: null,
            tags: [type], endorsed: false, video: videoUrl,
            duration: type === '专业技能'
              ? `${$('#fDur').value} 天（${Number($('#fDur').value) * 8} 小时）`
              : '',
          };
          DB.works.works.unshift(w);
          IDX.work[w.id] = w;
          successSheet(w);
        });
      },
    });
  });

  function successSheet(w) {
    const node = document.createElement('div');
    node.className = 'sheet';
    const t = IDX.teacher[w.teacherId] || {};
    node.innerHTML = `
      <div class="sheet__h"><h3>提交成功</h3><button class="xbtn" data-close>${icon('close')}</button></div>
      <div class="sheet__b">
        <div style="text-align:center;padding:6px 0 14px">
          <div style="width:52px;height:52px;border-radius:50%;background:var(--jade-pale);display:grid;place-items:center;margin:0 auto 10px;color:var(--jade)">${icon('check', 'ico', 26)}</div>
          <b style="font-size:15px">已进入复核队列</b>
          <p style="font-size:12px;color:var(--ink-3);margin-top:4px;line-height:1.7">成果默认仅本校可见，需教师推荐后对外公开</p>
        </div>
        <div class="card" style="padding:12px;margin-bottom:12px">
          <div style="font-size:12.5px;font-weight:600;margin-bottom:9px">处理进度</div>
          ${[
            ['已提交', '刚刚', true],
            ['AI 初评', '预计 1 分钟内', false],
            ['教师复核<i class="sep">·</i>' + esc(t.name || ''), '预计 1 个工作日内', false],
          ].map(([n, d, done], i) => `
            <div style="display:flex;gap:10px;padding-bottom:${i < 2 ? '12px' : '0'};position:relative">
              <div style="display:flex;flex-direction:column;align-items:center;flex:0 0 auto">
                <span style="width:16px;height:16px;border-radius:50%;background:${done ? 'var(--brand)' : 'var(--line)'};display:grid;place-items:center;color:#fff">${done ? icon('check', 'ico', 10) : ''}</span>
                ${i < 2 ? '<span style="flex:1;width:1.5px;background:var(--line);margin-top:3px"></span>' : ''}
              </div>
              <div style="padding-bottom:2px">
                <b style="font-size:12.5px;color:${done ? 'var(--ink)' : 'var(--ink-3)'}">${n}</b>
                <div style="font-size:11px;color:var(--ink-4);margin-top:1px">${d}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>
      <div class="sheet__f">
        <button class="btn" data-close>继续提交</button>
        <button class="btn btn--pri" id="goMy">查看我的成果</button>
      </div>`;
    const rec = Sheet.open(node);
    node.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => Sheet.close(rec)));
    node.querySelector('#goMy').addEventListener('click', () => { Sheet.close(rec); location.hash = '#/me/works'; });
  }

  /* ============================================================
     消息
     ============================================================ */
  route('notifications', () => {
    const GROUPS = {
      all: null,
      act: ['like', 'comment', 'reply', 'fav'],
      follow: ['follow', 'cofollow'],
      job: ['view', 'interest', 'interview', 'status', 'offer', 'recommend', 'apply'],
    };
    const TYPES = [['all', '全部'], ['act', '互动'], ['follow', '关注'], ['job', '求职']];
    let type = 'all';

    const html = `
      ${UI.head({ back: true, title: '消息', right: `<button class="hd__btn" id="readAll">${icon('check')}</button>` })}
      <main class="main">
        <div class="subnav" id="ntabs">
          ${TYPES.map(([k, t], i) => `<button data-t="${k}" class="${i === 0 ? 'on' : ''}">${t}</button>`).join('')}
        </div>
        <div id="nlist"></div>
      </main>
      ${UI.tabbar('msg')}`;

    function paint() {
      const all = DB.works.notifications || [];
      const keys = GROUPS[type];
      const arr = keys ? all.filter((n) => keys.includes(n.type)) : all;
      $('#nlist').innerHTML = arr.length ? arr.map((n) => {
        const u = PagesA.cmtUser(n.fromUserId);
        const unread = !n.read && !Q.isRead(n.id);
        /* 点击去向：成果 → 成果详情；人员 → 主页；评论 → 所属成果 */
        let href = '';
        if (n.targetType === 'work') href = '#/work/' + n.targetId;
        else if (n.targetType === 'user') href = PagesA.userHref(n.fromUserId);
        else if (n.targetType === 'student') href = '#/space/' + n.targetId;
        else if (n.targetType === 'job') href = '#/job/' + n.targetId;
        else if (n.targetType === 'company') href = '#/company/' + n.targetId;
        else if (n.targetType === 'comment') {
          const c = (DB.works.comments || []).find((x) => x.id === n.targetId);
          if (c && c.workId) href = '#/work/' + c.workId;
        }
        /* 求职类加状态徽标 */
        const STBADGE = {
          interview: ['面试邀请', 'iv'],
          interest: ['感兴趣', 'in'],
          offer: ['录用意向', 'of'],
          status: ['进度', 'st'],
          view: ['已查看', 'vw'],
          cofollow: ['企业关注', 'cf'],
          recommend: ['岗位推荐', 'rc'],
        };
        const badge = STBADGE[n.type];
        const tag = href ? 'a' : 'div';
        return `<${tag}${href ? ` href="${href}" data-link` : ''} class="card nmsg${unread ? ' nmsg--un' : ''}">
          <img src="${esc(u.avatar)}" alt=""${u.cls === 'n--co' ? ' class="nmsg__logo"' : ''}>
          <div class="g1">
            <div class="nmsg__hd">
              <b class="${u.cls || 'n--stu'}">${esc(u.name)}</b>
              ${badge ? `<span class="nbadge nbadge--${badge[1]}">${badge[0]}</span>` : ''}
              ${unread ? '<i class="nmsg__dot"></i>' : ''}
              <time>${relTime(n.createdAt)}</time>
            </div>
            <div class="nmsg__t">${esc(n.text)}</div>
            ${n.targetType === 'job' ? `<div class="nmsg__more">查看岗位 ${icon('chevron', 'ico', 11)}</div>` : ''}
          </div>
        </${tag}>`;
      }).join('') : UI.empty('暂无消息', '有人点赞或评论时会在这里通知你', 'bell');
    }

    mount(html, {
      title: '消息',
      after() {
        paint();
        $('#ntabs').addEventListener('click', (e) => {
          const b = e.target.closest('[data-t]');
          if (!b) return;
          type = b.dataset.t;
          $$('#ntabs button').forEach((x) => x.classList.toggle('on', x === b));
          paint();
        });
        $('#readAll').addEventListener('click', () => {
          (DB.works.notifications || []).forEach((n) => { Store.s.read[n.id] = true; });
          Store.save();
          paint();
          Toast.show('已全部标为已读');
        });
      },
    });
  });

  /* ============================================================
     电子简历
     ============================================================ */
  route('resume/:id', (p) => {
    const s = IDX.student[p.id] || IDX.student[ME];
    const isMe = s.id === ME;
    const sch = IDX.school[s.schoolId] || {};
    const mj = IDX.major[s.majorId] || {};
    const dims = Q.dimScore(s.id);
    const total = Q.jobMatch(s.targetJob, s.id);
    const job = IDX.job[s.targetJob] || {};
    const works = (DB.works.works || []).filter((w) => w.studentId === s.id && w.status === 'approved');
    const pendings = isMe ? (DB.works.works || []).filter((w) => w.studentId === s.id && w.status === 'pending') : [];

    const html = `
      ${UI.head({ back: true, title: '电子简历', right: `<button class="hd__btn" data-share>${icon('share')}</button>` })}
      <main class="main">
        <div style="background:#fff;padding:16px 14px;border-bottom:1px solid var(--line)">
          <div class="rowf" style="gap:12px">
            <img src="${esc(s.avatar)}" alt="" style="width:58px;height:58px;border-radius:14px">
            <div class="g1">
              <div style="font-size:19px;font-weight:700;letter-spacing:-.2px">${esc(s.name)}${empTag(s.employed)}</div>
              <div class="cv-line3">
                <span class="cv-rate">岗位达成度 <b>${total}%</b></span>
                <span class="cv-salary">期望薪资 <b>${salaryOf(s)}</b></span>
              </div>
              ${s.oneLiner ? `<div class="cv-one">${esc(s.oneLiner)}</div>` : ''}
            </div>
          </div>
          <div class="cv-contact">
            <span>${esc(sch.name)}<i class="sep">·</i>${esc(mj.name)}</span>
            <span><i>电话</i>${esc(s.phone)}</span>
            <span><i>email</i>${esc(s.email)}</span>
          </div>
          <div class="cv-info">
            <div class="cv-info__row">
              <span><i>性别</i>${esc(s.gender || '—')}</span>
              <span><i>年龄</i>${esc(s.age || '—')}</span>
              <span><i>籍贯</i>${esc(s.origin || '—')}</span>
            </div>
            <div class="cv-info__row">
              <span><i>计算机水平</i>${esc(s.computerLevel || '—')}</span>
              <span><i>英语水平</i>${esc(s.englishLevel || '—')}</span>
            </div>
          </div>
        </div>

        <div class="card" style="margin:11px 14px;padding:14px">
          <div class="cv-duo">
            <div class="cv-duo__i">
              <span>毕业去向</span>
              <b>${esc(Store.s.intent || s.intent || '—')}</b>
            </div>
            <div class="cv-duo__i">
              <span>意向岗位</span>
              <b>${esc(jobName(job.name) || '—')}</b>
            </div>
          </div>
        </div>

        ${(() => {
          const prof = works.filter((w) => w.type === '专业技能');
          const soc = works.filter((w) => w.type !== '专业技能');
          const courseOf = (w) => {
            if (w.courseName) return w.courseName;
            const c = IDX.course[w.courseId];
            return c ? c.name : '—';
          };
          const typeOf = (w) => w.socialType || (w.type === '特色专长' ? '特色专长' : '综合素养');
          /* 专业技能：两行布局（名称+时长 / 学期·课程·教师），适配手机不横向滚动 */
          const rowProf = (w, mid) => {
            const tc = IDX.teacher[w.teacherId] || {};
            const hrs = w.buildTime ? w.buildTime * 8 : 0;
            return `<div class="cv-p">
              <div class="cv-p__top">
                <a class="cv-p__t" href="#/work/${w.id}" data-link>${esc(w.title)}</a>
                <span class="cv-p__h">${hrs ? hrs + ' h' : '—'}</span>
              </div>
              <div class="cv-p__sub cv-p__sub--tight">
                <span>${esc(semShort(w.semester))}</span>
                <i class="sep">·</i>
                ${w.courseId && IDX.course[w.courseId]
                  ? `<a class="cv-clink" href="#/course/${esc(w.courseId)}" data-link>${esc(IDX.course[w.courseId].name)}</a>`
                  : `<span>${esc(mid(w))}</span>`}
                <i class="sep">·</i>
                ${w.teacherId
                  ? `<a href="#/teacher/${w.teacherId}" data-link>${esc(tc.name || '—')}</a>`
                  : `<span>${esc(tc.name || '—')}</span>`}
              </div>
            </div>`;
          };

          /* 综合素养：两行卡片，与专业能力一致 */
          const row = (w, mid) => {
            const tc = IDX.teacher[w.teacherId] || {};
            return `<div class="cv-p">
              <div class="cv-p__top">
                <a class="cv-p__t" href="#/work/${w.id}" data-link>${esc(w.title)}</a>
                <span class="cv-p__type">${esc(mid(w))}</span>
              </div>
              <div class="cv-p__sub">
                <span>${esc(semShort(w.semester))}</span>
                <i class="sep">·</i>
                ${w.teacherId
                  ? `<a href="#/teacher/${w.teacherId}" data-link>${esc(tc.name || '—')}</a>`
                  : `<span>${esc(tc.name || '—')}</span>`}
              </div>
            </div>`;
          };
          /* 专业技能累计时长（小时） */
          const profHours = prof.reduce((sum, w) => sum + (w.buildTime ? w.buildTime * 8 : 0), 0);
          return `
          <div class="cv-sec">
            <div class="cv-sec__hd">
              <b>专业能力</b>
              <em>${prof.length} 项<i class="sep">·</i>累计 ${profHours} 小时</em>
            </div>
            <div class="cv-pth">
              <span>成果名称</span>
              <span>时长</span>
            </div>
            <div class="cv-plist">
              ${prof.length ? prof.map((w) => rowProf(w, courseOf)).join('') : '<div class="cv-empty">暂无</div>'}
            </div>
          </div>

          <div class="cv-sec">
            <div class="cv-sec__hd"><b>综合素养</b><em>${soc.length} 项</em></div>
            <div class="cv-pth">
              <span>成果名称</span>
              <span>类型</span>
            </div>
            <div class="cv-plist">
              ${soc.length ? soc.map((w) => row(w, typeOf)).join('') : '<div class="cv-empty">暂无</div>'}
            </div>
          </div>`;
        })()}

        ${isMe ? `<div style="padding:14px 14px 24px">
          <button class="btn btn--blk btn--lg" id="regen">${icon('reload')}重新生成简历</button>
          <p style="font-size:11px;color:var(--ink-4);text-align:center;margin-top:8px;line-height:1.7">简历由平台根据已通过的成果自动生成，数据变化时实时同步</p>
        </div>` : `<div style="padding:14px 14px 24px">
          <button class="btn btn--pri btn--blk btn--lg" id="invite">${icon('msg')}发起面试邀约</button>
        </div>`}
      </main>
      ${UI.tabbar('me')}`;

    mount(html, {
      title: '电子简历',
      after() {
        $('[data-share]').addEventListener('click', () => Toast.show('简历链接已复制'));
        const r = $('#regen');
        if (r) r.addEventListener('click', () => Toast.show('简历已重新生成'));
        const i = $('#invite');
        if (i) i.addEventListener('click', () => Toast.show('邀约已发送'));
      },
    });
  });

  /* ============================================================
     专业选择
     ============================================================ */
  route('me/major', () => {
    const s = IDX.student[ME];
    const majors = DB.base.majors.filter((m) => m.schoolId === s.schoolId);
    const cur = IDX.major[s.majorId] || {};

    const html = `
      ${UI.head({ back: true, title: '专业选择' })}
      <main class="main">
        <div class="note note--n">${icon('info')}<span>选择学校、专业与入学年份后，系统列出该专业适配的岗位群与具体岗位</span></div>
        <div style="background:#fff;margin-top:10px">
          <div class="field">
            <div class="field__l">学校</div>
            <select class="inp" id="fSchool">
              ${DB.base.schools.map((x) => `<option value="${x.id}"${x.id === s.schoolId ? ' selected' : ''}>${esc(x.name)} · ${esc(x.city)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <div class="field__l">专业</div>
            <select class="inp" id="fMajor">
              ${majors.map((m) => `<option value="${m.id}"${m.id === s.majorId ? ' selected' : ''}>${esc(m.name)} · ${esc(m.level)}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="border-bottom:0">
            <div class="field__l">入学年份</div>
            <div class="opts">
              ${[2022, 2023, 2024].map((y) => `<button class="opt${y === s.grade ? ' on' : ''}" data-y="${y}"><b>${y} 级</b></button>`).join('')}
            </div>
          </div>
        </div>

        <div class="card" style="margin:11px 14px;padding:14px">
          <b style="font-size:13.5px;display:block;margin-bottom:6px">${esc(cur.name || '')}</b>
          <p style="font-size:12px;line-height:1.8;color:var(--ink-3)">${esc(cur.intro || '')}</p>
          <div class="rowf mt12" style="gap:6px;flex-wrap:wrap">
            <span class="tag tag--b">${esc(cur.level || '')}</span>
            <span class="tag">${esc(cur.discipline || '')}</span>
            <span class="tag">${esc(cur.category || '')}</span>
          </div>
        </div>

        <div class="sec"><h2>适配岗位群<em>点击进入岗位列表</em></h2></div>
        <div class="px">
          ${(cur.groups || []).map((gid) => {
            const g = IDX.group[gid] || {};
            const js = DB.base.jobs.filter((j) => j.group === gid && !j.general);
            const best = js.length ? Math.max.apply(null, js.map((j) => Q.jobMatch(j.id, ME))) : 0;
            return `<a class="card" href="#/jobs" data-link style="display:block;padding:13px;margin-bottom:9px">
              <div class="between" style="margin-bottom:7px">
                <b style="font-size:13.5px">${esc(g.name)}</b>
                <span style="font-size:12px;color:var(--ink-4)">${js.length} 个岗位 ${icon('chevron')}</span>
              </div>
              <div class="bar"><i style="width:${best}%"></i></div>
              <div class="between" style="font-size:11px;color:var(--ink-4);margin-top:5px">
                <span>最高适配 ${best}%</span><span>${best >= 80 ? '已达标' : '待补齐'}</span>
              </div>
            </a>`;
          }).join('')}
        </div>

        <div class="sec"><h2>分学期技能目标<em>AI 生成</em></h2></div>
        <div class="px" style="padding-bottom:20px">
          <div class="card" style="padding:13px">
            ${(DB.works.semesterGoals || []).map((g) => `
              <div style="margin-bottom:11px">
                <div class="between" style="font-size:12px;margin-bottom:5px">
                  <span>第 ${g.semester} 学期</span>
                  <span style="color:var(--ink-4)">${Object.values(g.skills).length} 项技能</span>
                </div>
                <div class="rowf" style="gap:4px;flex-wrap:wrap">
                  ${Object.entries(g.skills).map(([k, v]) => `<span class="tag">${esc((IDX.skill[k] || {}).name || '')} ${v}</span>`).join('')}
                </div>
              </div>`).join('')}
          </div>
        </div>
      </main>
      ${UI.tabbar('me')}`;

    mount(html, {
      title: '专业选择',
      after() {
        $$('[data-y]').forEach((b) => b.addEventListener('click', () => {
          $$('[data-y]').forEach((x) => x.classList.toggle('on', x === b));
        }));
        $('#fSchool').addEventListener('change', () => Toast.show('已切换学校，请选择专业'));
      },
    });
  });

  /* ============================================================
     毕业去向
     ============================================================ */
  route('me/intent', () => {
    const s = IDX.student[ME];
    let picked = Store.s.intent || s.intent;

    const html = `
      ${UI.head({ back: true, title: '毕业去向' })}
      <main class="main">
        <div class="note note--n">${icon('info')}<span>选择「单位就业」后可跨专业浏览全部岗位；其余去向仅影响院校统计，不影响浏览</span></div>
        <div class="px" style="padding-top:12px" id="opts">
          ${DB.base.intents.map((t) => `<button class="optitem${t === picked ? ' on' : ''}" data-i="${t}" style="width:100%;margin-bottom:8px">
            <div class="optitem__r"><b>${esc(t)}</b>${t === '单位就业' ? '<span>可跨专业浏览全部岗位</span>' : ''}</div>
          </button>`).join('')}
        </div>
        <div style="padding:8px 14px 24px">
          <button class="btn btn--pri btn--blk btn--lg" id="save">保存</button>
        </div>
      </main>
      ${UI.tabbar('me')}`;

    mount(html, {
      title: '毕业去向',
      after() {
        $('#opts').addEventListener('click', (e) => {
          const b = e.target.closest('[data-i]');
          if (!b) return;
          picked = b.dataset.i;
          $$('#opts [data-i]').forEach((x) => x.classList.toggle('on', x === b));
        });
        $('#save').addEventListener('click', () => {
          Store.s.intent = picked;
          Store.save();
          Toast.show('去向已保存');
          setTimeout(() => history.back(), 500);
        });
      },
    });
  });

  /* ============================================================
     我的成果（按状态）
     ============================================================ */
  route('me/works', () => {
    let st = 'all';
    const all = (DB.works.works || []).filter((w) => w.studentId === ME);

    const html = `
      ${UI.head({ back: true, title: '我的成果', right: `<a class="hd__btn" href="#/publish" data-link>${icon('plus')}</a>` })}
      <div class="subnav" id="wtabs">
        ${[['all', '全部'], ['approved', '已通过'], ['pending', '待审核'], ['rejected', '被退回']].map(([k, t], i) =>
          `<button data-s="${k}" class="${i === 0 ? 'on' : ''}">${t}</button>`).join('')}
      </div>
      <main class="main"><div id="wlist" class="px" style="padding-top:12px"></div></main>
      ${UI.tabbar('me')}`;

    function paint() {
      const arr = st === 'all' ? all : all.filter((w) => w.status === st);
      $('#wlist').innerHTML = arr.length ? arr.map((w) => {
        const badge = w.status === 'pending' ? '<span class="tag tag--a">待审核</span>'
          : w.status === 'rejected' ? '<span class="tag tag--w">已退回</span>' : '<span class="tag tag--j">已通过</span>';
        const act = w.status === 'rejected'
          ? `<button class="btn btn--sm" data-edit="${w.id}">修改重提</button>`
          : w.status === 'pending'
            ? '<span style="font-size:13px;color:var(--ink-4)">等待教师复核</span>'
            : `<a class="btn btn--sm" href="#/resume/${ME}" data-link>已入简历</a>`;
        return `<div class="card" style="padding:12px;margin-bottom:10px">
          <a href="#/work/${w.id}/detail" data-link style="display:flex;gap:12px">
            <img src="${esc(w.cover)}" alt="" style="width:88px;height:66px;object-fit:cover;border-radius:8px;flex:0 0 auto">
            <div class="g1" style="min-width:0">
              <div style="font-size:15.5px;font-weight:600;line-height:1.45">${esc(w.title)}</div>
              <div style="font-size:13px;color:var(--ink-4);margin-top:4px">${esc(w.type)}<i class="sep">·</i>${esc(w.semester)}</div>
              <div class="rowf" style="gap:6px;margin-top:6px">${badge}
                ${w.status === 'approved' ? `<span style="font-size:13px;color:var(--ink-4)">复核 ${w.teacherScore} 分</span>` : ''}
              </div>
            </div>
          </a>
          ${w.status === 'rejected' ? `<div class="note note--a" style="margin:10px -12px -12px;padding:10px 12px">${icon('alert')}<span>退回原因：${esc(w.teacherComment || '内容需进一步完善')}</span></div>` : ''}
          <div style="display:flex;justify-content:flex-end;margin-top:10px">${act}</div>
        </div>`;
      }).join('') : `<div style="padding-top:20px">${UI.empty('暂无成果', st === 'all' ? '提交第一件成果，让能力有据可查' : '这个状态下暂无成果', 'film')}</div>
        <div style="padding-top:6px"><a class="btn btn--pri btn--blk btn--lg" href="#/publish" data-link>去提交成果</a></div>`;
    }

    mount(html, {
      title: '我的成果',
      after() {
        paint();
        $('#wtabs').addEventListener('click', (e) => {
          const b = e.target.closest('[data-s]');
          if (!b) return;
          st = b.dataset.s;
          $$('#wtabs button').forEach((x) => x.classList.toggle('on', x === b));
          paint();
        });
        $('#wlist').addEventListener('click', (e) => {
          const b = e.target.closest('[data-edit]');
          if (b) { Toast.show('已进入编辑，可修改后重新提交'); location.hash = '#/publish'; }
        });
      },
    });
  });

  /* ============================================================
     我的收藏
     ============================================================ */
  route('me/favs', () => {
    const favKeys = Object.keys(Store.s.favs);
    const wIds = favKeys.filter((k) => !k.startsWith('job:')).map((k) => k);
    const jIds = favKeys.filter((k) => k.startsWith('job:')).map((k) => k.slice(4));
    const works = wIds.map((k) => IDX.work[k.split(':')[1]]).filter(Boolean);
    const jobs = jIds.map((id) => IDX.job[id]).filter(Boolean);

    const html = `
      ${UI.head({ back: true, title: '我的收藏' })}
      <main class="main">
        <div class="sec"><h2>成果<em>${works.length} 件</em></h2></div>
        ${works.length ? UI.feed(works) : `<div class="px">${UI.empty('还没有收藏成果', '在成果详情页点收藏', 'star')}</div>`}
        <div class="sec"><h2>岗位<em>${jobs.length} 个</em></h2></div>
        <div class="px" style="padding-bottom:20px">${jobs.length ? jobs.map((j) => UI.jobCard(j)).join('') : UI.empty('还没有收藏岗位', '在岗位详情页点收藏', 'briefcase')}</div>
      </main>
      ${UI.tabbar('me')}`;

    mount(html, { title: '我的收藏' });
  });

  /* ============================================================
     关注与粉丝
     ============================================================ */
  route('me/follow', () => {
    /* 从「粉丝」入口进来时直接激活粉丝 tab */
    let tab = /[?&]tab=fans/.test(location.hash) ? 'fans' : 'following';

    const html = `
      ${UI.head({ back: true, title: '关注与粉丝' })}
      <div class="tabs" id="ftabs">
        <button data-t="following" class="${tab === 'following' ? 'on' : ''}">我的关注</button>
        <button data-t="fans" class="${tab === 'fans' ? 'on' : ''}">我的粉丝</button>
      </div>
      <main class="main"><div id="flist" class="px" style="padding-top:11px"></div></main>
      ${UI.tabbar('me')}`;

    function paint() {
      if (tab === 'following') {
        /* 人员列表：可点进主页、可取消关注 */
        const items = Q.followList();
        $('#flist').innerHTML = items.length
          ? items.map((x) => UI.followCard(x)).join('')
          : UI.empty('还没有关注', '关注同学、老师或企业，动态会出现在首页', 'users');
      } else {
        const s6 = IDX.student['S06'] || {};
        const c2 = IDX.company['COM02'] || {};
        const fans = [
          { kind: 'student', id: 'S06', href: '#/space/S06', avatar: s6.avatar, name: s6.name,
            tag: '学生', tagClass: 'tag--stu', meta: s6.className || '' },
          { kind: 'company', id: 'COM02', href: '#/company/COM02', avatar: c2.logo, logo: true, name: c2.name,
            tag: '企业', tagClass: 'tag--co', meta: c2.industry || '' },
        ];
        $('#flist').innerHTML = fans.map((x) => UI.followCard(x)).join('');
      }
    }

    mount(html, {
      title: '关注与粉丝',
      after() {
        paint();
        $('#ftabs').addEventListener('click', (e) => {
          const b = e.target.closest('[data-t]');
          if (!b) return;
          tab = b.dataset.t;
          $$('#ftabs button').forEach((x) => x.classList.toggle('on', x === b));
          paint();
        });
      },
    });
  });

  /* ============================================================
     搜索
     ============================================================ */
  route('search', () => {
    const html = `
      ${UI.head({ back: true, title: '搜索' })}
      <main class="main">
        <div style="background:#fff;padding:11px 14px;border-bottom:1px solid var(--line)">
          <input class="inp" id="sq" placeholder="搜索成果标题、标签、学生姓名" autofocus>
        </div>
        <div style="padding:10px 14px 0;display:flex;gap:6px;flex-wrap:wrap">
          ${['交互设计', '品牌', '前端', '影像', '数据'].map((t) => `<button class="chip" data-q="${t}">${t}</button>`).join('')}
        </div>
        <div id="sres" class="px" style="padding-top:10px"></div>
      </main>
      ${UI.tabbar('home')}`;

    function paint(q) {
      if (!q) { $('#sres').innerHTML = UI.empty('输入关键词开始搜索', '试试成果标题、标签或同学姓名', 'search'); return; }
      const arr = Q.feed({ q });
      $('#sres').innerHTML = arr.length
        ? `<div style="padding:0 14px 2px;font-size:12px;color:var(--ink-4)">找到 ${arr.length} 件成果</div>` + UI.feed(arr)
        : UI.empty('没有找到相关成果', '换个关键词试试', 'search');
    }

    mount(html, {
      title: '搜索',
      after() {
        paint('');
        $('#sq').addEventListener('input', (e) => paint(e.target.value.trim()));
        $$('[data-q]').forEach((b) => b.addEventListener('click', () => {
          $('#sq').value = b.dataset.q;
          paint(b.dataset.q);
        }));
      },
    });
  });

  /* ============================================================
     学生主页
     ============================================================ */
  route('space/:id', (p) => {
    const s = IDX.student[p.id];
    if (!s) return;
    const sch = IDX.school[s.schoolId] || {};
    const mj = IDX.major[s.majorId] || {};
    const works = (DB.works.works || []).filter((w) => w.studentId === s.id && w.status === 'approved' && (w.visibility === 'public' || w.schoolId === Q.me().schoolId));
    const followed = Q.isFollow('student:' + s.id);

    const html = `
      ${UI.head({ back: true, title: '学生主页' })}
      <main class="main">
        <div class="me-hd">
          <div class="me-hd__top">
            <img src="${esc(s.avatar)}" alt="">
            <div class="me-hd__n">
              <h1>${esc(s.name)}${empTag(s.employed)}</h1>
              <p>${sch.id ? `<a class="me-hd__lk" href="#/school/${esc(sch.id)}" data-link>${esc(sch.short)}</a>` : esc(sch.short || '')}${s.grade ? `<i class="sep">·</i><span class="me-hd__grade">${esc(String(s.grade))} 级</span>` : ''}</p>
              ${s.oneLiner ? `<p class="me-hd__one">${esc(s.oneLiner)}</p>` : ''}
            </div>
            <button class="btn btn--sm" id="fbtn" style="margin-left:auto;flex:0 0 auto;background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.28);color:#fff">${followed ? '已关注' : '关注'}</button>
          </div>
          ${UI.stats([['成果', works.length], ['粉丝', s.followers], ['获赞', s.likes]])}
        </div>
        <div class="px" style="padding-top:11px">
          <a class="btn btn--soft btn--blk" href="#/resume/${s.id}" data-link>${icon('file')}查看电子简历</a>
        </div>
        <div class="sec"><h2>成果<em>${works.length} 件</em></h2></div>
        ${works.length ? UI.feed(works) : UI.empty('暂无公开成果', '', 'film')}
      </main>
      ${UI.tabbar('home')}`;

    mount(html, {
      title: '学生主页',
      after() {
        $('#fbtn').addEventListener('click', () => {
          const k = 'student:' + s.id;
          const on = !Q.isFollow(k);
          if (on) Store.s.follows[k] = true; else delete Store.s.follows[k];
          Store.save();
          $('#fbtn').textContent = on ? '已关注' : '关注';
          Toast.show(on ? '已关注' : '已取消关注');
        });
      },
    });
  });

  /* ============================================================
     教师主页
     ============================================================ */
  route('teacher/:id', (p) => {
    const t = IDX.teacher[p.id];
    if (!t) return;
    const sch = IDX.school[t.schoolId] || {};
    const works = (DB.works.works || []).filter((w) => w.teacherId === t.id && w.status === 'approved' && w.visibility === 'public');
    /* 按作品反推：指导过其作品的都算该教师的学生（一学生可属多位教师） */
    const stuIdSet = new Set(works.map((w) => w.studentId));
    const myStudents = (DB.works.students || []).filter((s) => stuIdSet.has(s.id));
    const followed = Q.isFollow('teacher:' + t.id);

    /* 就业状态：纯文字，无外框符号 */
    const stText = (v) => {
      if (v === '已录用') return '<span class="gt-stw gt-stw--ok">就业</span>';
      if (v === '实习中') return '<span class="gt-stw gt-stw--ing">实习</span>';
      return '';
    };

    /* 按学期分组（新→旧），同组内按学生聚合 */
    const semesters = Array.from(new Set(works.map((w) => w.semester))).sort().reverse();
    const bySemester = semesters.map((sem) => {
      const list = works.filter((w) => w.semester === sem)
        .sort((a, c) => String((IDX.student[a.studentId] || {}).name || '').localeCompare(String((IDX.student[c.studentId] || {}).name || '')));
      return { sem, list };
    });

    /* 按学期分组（可折叠），最新在上 */
    const tableHTML = () => {
      if (!works.length) return UI.empty('暂无公开成果', '', 'grid');
      return `<div class="px">
        <div class="card gt gt--one">
          ${bySemester.map((g, gi) => {
            const open = gi === 0;
            return `<div class="gsec${open ? ' on' : ''}">
              <button class="gsec__hd">
                <b>${esc(g.sem || '—')} 学期</b>
                <em>${g.list.length} 件</em>
                ${icon('chevron', 'ico', 14)}
              </button>
              <div class="gsec__bd">
                <div class="gt-row gt-hd">
                  <span class="gt-stu">指导学生</span>
                  <span class="gt-work">成果名称</span>
                </div>
                ${g.list.map((w) => {
                  const st = IDX.student[w.studentId] || {};
                  const tcls = w.type === '专业技能' ? 'tp--skill' : w.type === '综合素养' ? 'tp--soc' : 'tp--sp';
                  const tlabel = w.type === '专业技能' ? '技能' : w.type === '综合素养' ? '素养' : '专长';
                  return `<div class="gt-row">
                    <span class="gt-stu"><a href="#/space/${st.id}" data-link>${esc(st.name || '')}</a>${stText(st.employed)}</span>
                    <span class="gt-work"><a href="#/work/${w.id}" data-link>${esc(w.title)}</a><span class="gt-tp ${tcls}">${tlabel}</span></span>
                  </div>`;
                }).join('')}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
    };

    const html = `
      ${UI.head({ back: true, title: '教师主页' })}
      <main class="main">
        <div class="me-hd">
          <div class="me-hd__top">
            <img src="${esc(t.avatar)}" alt="">
            <div class="me-hd__n">
              <h1>${esc(t.name)} <span style="font-size:12px;font-weight:400;opacity:.75">${esc(t.title)}</span></h1>
              <p>${sch.id ? `<a class="me-hd__lk" href="#/school/${esc(sch.id)}" data-link>${esc(sch.short)}</a>` : esc(sch.short || '')}</p>
              <p class="me-hd__mj">${(t.majors && t.majors.length)
                ? t.majors.map((n) => {
                    const mm = IDX.major && Object.values(IDX.major).find((x) => x && x.name === n && x.schoolId === t.schoolId);
                    return mm ? `<a class="me-hd__lk" href="#/major/${esc(mm.id)}" data-link>${esc(n)}</a>` : esc(n);
                  }).join('、')
                : esc(t.dept || '')}</p>
            </div>
            <button class="btn btn--sm" id="fbtn" style="margin-left:auto;flex:0 0 auto;background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.28);color:#fff">${followed ? '已关注' : '关注'}</button>
          </div>
          ${UI.stats([['指导', myStudents.length + ' 人'], ['成果', works.length + ' 件'], ['粉丝', t.followers]])}
        </div>
        <div class="card" style="margin:11px 14px;padding:14px">
          <b style="font-size:13.5px;display:block;margin-bottom:6px">个人简介</b>
          <p style="font-size:12.5px;line-height:1.8;color:var(--ink-3)">${esc(t.intro)}</p>
        </div>
        <div class="sec"><h2>指导成果</h2></div>
        ${tableHTML()}
      </main>
      ${UI.tabbar('home')}`;

    mount(html, {
      title: '教师主页',
      after() {
        $('#fbtn').addEventListener('click', () => {
          const k = 'teacher:' + t.id;
          const on = !Q.isFollow(k);
          if (on) Store.s.follows[k] = true; else delete Store.s.follows[k];
          Store.save();
          $('#fbtn').textContent = on ? '已关注' : '关注';
          Toast.show(on ? '已关注' : '已取消关注');
        });
        $$('.gsec__hd').forEach((h) => h.addEventListener('click', () => {
          h.closest('.gsec').classList.toggle('on');
        }));
      },
    });
  });

  /* ============================================================
     课程详情
     ============================================================ */
  route('school/:id', (p) => {
    const sc = IDX.school[p.id];
    if (!sc) return;
    const majors = DB.base.majors.filter((m) => m.schoolId === sc.id);
    const teachers = DB.base.teachers.filter((t) => t.schoolId === sc.id);
    const students = DB.works.students.filter((s) => s.schoolId === sc.id);
    const works = (DB.works.works || []).filter((w) => w.schoolId === sc.id && w.status === 'approved');

    /* 参与情况：指导过成果的教师 / 有成果的学生 */
    const tSet = new Set(works.map((w) => w.teacherId));
    const sSet = new Set(works.map((w) => w.studentId));
    const tStat = tSum(works);
    /* 有成果的教师，按成果数降序（学校页只展示前 6 位，全部见教师列表页） */
    const tJoinList = teachers
      .filter((t) => tStat.has(t.id))
      .map((t) => ({ t, n: tStat.get(t.id).n, st: tStat.get(t.id).st.size }))
      .sort((a, b) => b.n - a.n);
    const tJoin = tJoinList.length;
    const sJoin = students.filter((s) => sSet.has(s.id)).length;
    const statT = sc.statTeachers || teachers.length;
    const statS = sc.statStudents || students.length;
    const statM = sc.statMajors || majors.length;
    const tRate = statT ? Math.round(tJoin / statT * 100) : 0;
    const sRate = statS ? Math.round(sJoin / statS * 100) : 0;

    /* 王牌专业（人工指定，按名称去重） */
    const starSeen = new Set();
    const stars = majors.filter((m) => {
      if (!m.featured || starSeen.has(m.name)) return false;
      starSeen.add(m.name); return true;
    }).sort((a, b) => (a.starRank || 9) - (b.starRank || 9)).slice(0, 2);

    const html = `
      ${UI.head({ back: true, title: '学校简介' })}
      <main class="main">
        <div class="card" style="margin:12px 14px;padding:16px">
          <div class="sch-hd">
            <img src="${esc(sc.logo || '')}" alt="">
            <div class="sch-hd__b">
              <h2>${esc(sc.name)}</h2>
              ${stars.length ? `<div class="sch-chips">
                ${stars.map((m) => `<a href="#/major/${esc(m.id)}" data-link>${esc(m.name)}</a>`).join('')}
              </div>` : ''}
            </div>
          </div>

          <div class="sch-join">
            <div class="sch-join__r">
              <div class="sch-join__hd">
                <span>参与指导的学生</span>
                <b>${sJoin}<em>/ ${statS} 人</em></b>
              </div>
              <div class="sch-bar"><i style="width:${sRate}%"></i></div>
            </div>
            <div class="sch-join__r">
              <div class="sch-join__hd">
                <span>参与指导的教师</span>
                <b>${tJoin}<em>/ ${statT} 位</em></b>
              </div>
              <div class="sch-bar sch-bar--t"><i style="width:${tRate}%"></i></div>
            </div>
          </div>
        </div>

        <div class="sec"><h3>学校介绍</h3></div>
        <div class="px">
          <div class="card" style="padding:16px">
            <p class="course-intro">${esc(sc.intro || '暂无学校介绍。')}</p>
          </div>
        </div>

        ${majors.length ? `<div class="sec">
          <h3>开设专业<em>${majors.length} 个</em></h3>
          ${majors.length > 6 ? `<a class="sec__more" href="#/school/${esc(sc.id)}/majors" data-link>全部 ${majors.length} 个${icon('chevron', 'ico', 12)}</a>` : ''}
        </div>
        <div class="px">
          <div class="card mjr-list">
            ${majors.slice(0, 6).map((m) => `<a class="mjr" href="#/major/${esc(m.id)}" data-link>
                <b class="mjr__n">${esc(m.name)}</b>
                <span class="mjr__m">${[`学生 ${m.statStudents || 0} 人`, `教师 ${m.statTeachers || 0} 位`].map(esc).join('<i class="sep">·</i>')}</span>
                ${icon('chevron', 'ico', 14)}
              </a>`).join('')}
          </div>
        </div>` : UI.empty('暂无专业', '', 'grid')}

        ${tJoinList.length ? `<div class="sec"><h3>指导教师<em>${tJoinList.length} 位</em></h3></div>
        <div class="px" style="padding-bottom:24px">
          <div class="card tlist">
            ${tJoinList.map((x) => tRow(x.t, x.n, x.st)).join('')}
          </div>
        </div>` : ''}
      </main>
      ${UI.tabbar('home')}`;
    mount(html, { title: sc.name });
  });

  /* 学校：全部开设专业 */
  route('school/:id/majors', (p) => {
    const sc = IDX.school[p.id];
    if (!sc) return;
    const majors = DB.base.majors.filter((m) => m.schoolId === sc.id);
    const html = `
      ${UI.head({ back: true, title: '开设专业' })}
      <main class="main">
        <div class="sec"><h3>${esc(sc.name)}<em>${majors.length} 个专业</em></h3></div>
        <div class="px" style="padding-bottom:24px">
          ${majors.length ? `<div class="card mjr-list">
            ${majors.map((m) => `<a class="mjr" href="#/major/${esc(m.id)}" data-link>
                <b class="mjr__n">${esc(m.name)}</b>
                <span class="mjr__m">${[`学生 ${m.statStudents || 0} 人`, `教师 ${m.statTeachers || 0} 位`].map(esc).join('<i class="sep">·</i>')}</span>
                ${icon('chevron', 'ico', 14)}
              </a>`).join('')}
          </div>` : UI.empty('暂无专业', '', 'grid')}
        </div>
      </main>
      ${UI.tabbar('home')}`;
    mount(html, { title: '开设专业' });
  });

  /* 学校：全部指导教师（仅统计有成果的教师） */
  route('school/:id/teachers', (p) => {
    const sc = IDX.school[p.id];
    if (!sc) return;
    const teachers = DB.base.teachers.filter((t) => t.schoolId === sc.id);
    const works = (DB.works.works || []).filter((x) => x.schoolId === sc.id && x.status === 'approved');
    const stat = tSum(works);
    const list = teachers
      .filter((t) => stat.has(t.id))
      .map((t) => ({ t, n: stat.get(t.id).n, st: stat.get(t.id).st.size }))
      .sort((a, b) => b.n - a.n);
    const html = `
      ${UI.head({ back: true, title: '指导教师' })}
      <main class="main">
        <div class="sec"><h3>${esc(sc.name)}<em>${list.length} 位参与指导</em></h3></div>
        <div class="px" style="padding-bottom:24px">
          ${list.length ? `<div class="card tlist">
            ${list.map((x) => tRow(x.t, x.n, x.st)).join('')}
          </div>` : UI.empty('暂无指导教师', '', 'grid')}
        </div>
      </main>
      ${UI.tabbar('home')}`;
    mount(html, { title: '指导教师' });
  });

  route('major/:id', (p) => {
    const mj = IDX.major[p.id];
    if (!mj) return;
    const sc = IDX.school[mj.schoolId] || {};
    const courses = DB.base.courses.filter((c) => (c.majors || []).includes(mj.name) && c.schoolId === mj.schoolId);
    const roles = (DB.base.jobRoles || {})[mj.family] || [];
    const worksAll = (DB.works.works || []).filter((w) => w.majorId === mj.id && w.status === 'approved');
    /* 只保留本校学生的成果：避免跨校引用错配混入本专业清单与人数统计 */
    const works = worksAll.filter((w) => (IDX.student[w.studentId] || {}).schoolId === mj.schoolId);
    /* 合作企业：本专业课程关联的企业，去重后取前 3 家 */
    const coIds = [];
    courses.forEach((c) => (c.partnerCompanies || []).forEach((id) => { if (!coIds.includes(id)) coIds.push(id); }));
    const cos = coIds.map((id) => IDX.company[id]).filter(Boolean).slice(0, 3);

    /* 参与情况：有成果的学生 / 指导过成果的教师 */
    const students = DB.works.students.filter((x) => x.majorId === mj.id);
    const statS = mj.statStudents || students.length || 0;
    const statT = mj.statTeachers || 0;
    const sJoin = new Set(works.map((x) => x.studentId)).size;
    const tJoin = new Set(works.map((x) => x.teacherId)).size;
    const sRate = statS ? Math.round(sJoin / statS * 100) : 0;
    const tRate = statT ? Math.round(tJoin / statT * 100) : 0;

    /* 成果按学期分组（新→旧） */
    const sems = Array.from(new Set(works.map((x) => x.semester || '—'))).sort().reverse();
    const groups = sems.map((sem) => ({ sem, list: works.filter((x) => (x.semester || '—') === sem) }));

    /* 本专业全部指导教师（有成果即列出，按成果数降序） */
    const mjStat = tSum(works);
    const mjTeachers = DB.base.teachers
      .filter((t) => t.schoolId === mj.schoolId && mjStat.has(t.id))
      .map((t) => ({ t, n: mjStat.get(t.id).n, st: mjStat.get(t.id).st.size }))
      .sort((a, b) => b.n - a.n);

    const html = `
      ${UI.head({ back: true, title: '专业简介' })}
      <main class="main">
        <div class="card mjr-hd" style="margin:12px 14px;padding:16px">
          ${sc.id ? `<a class="mjr-hd__s" href="#/school/${esc(sc.id)}" data-link>${esc(sc.name || sc.short || '')}</a>` : ''}
          <h2>${esc(mj.name)}</h2>
        </div>

        <div class="card" style="margin:0 14px 10px;padding:14px 16px">
          <div class="sch-join" style="margin-top:0;padding-top:0;border-top:0">
            <div class="sch-join__r">
              <div class="sch-join__hd">
                <span>参与指导的学生</span>
                <b>${sJoin}<em>/ ${statS} 人</em></b>
              </div>
              <div class="sch-bar"><i style="width:${sRate}%"></i></div>
            </div>
            <div class="sch-join__r">
              <div class="sch-join__hd">
                <span>参与指导的教师</span>
                <b>${tJoin}<em>/ ${statT} 位</em></b>
              </div>
              <div class="sch-bar sch-bar--t"><i style="width:${tRate}%"></i></div>
            </div>
          </div>
        </div>

        <div class="sec"><h3>专业介绍</h3></div>
        <div class="px">
          <div class="card" style="padding:16px">
            <p class="course-intro">${esc(mj.intro || '暂无专业介绍。')}</p>
          </div>
        </div>

        ${roles.length ? `<div class="sec"><h3>从事岗位<em>${roles.length} 个</em></h3></div>
        <div class="px">
          <div class="card mjr-list">
            ${roles.map((r) => `<div class="role">
              <div class="role__b">
                <b class="role__n">${esc(r.name)}</b>
                <p class="role__d">${esc(r.duty)}</p>
              </div>
              <span class="role__s">${esc(r.salary)}</span>
            </div>`).join('')}
          </div>
        </div>` : ''}

        ${cos.length ? `<div class="sec"><h3>合作企业<em>${cos.length} 家</em></h3></div>
        <div class="px">
          <div class="card co-list">
            ${cos.map((co) => `<a class="co-row" href="#/company/${co.id}" data-link>
              <img src="${esc(co.logo || '')}" alt="">
              <div class="co-row__b">
                <b>${esc(co.name)}</b>
                <span>${esc(co.industry || '')}<i class="sep">·</i>${esc(co.city || '')}</span>
              </div>
              ${icon('chevron', 'ico', 14)}
            </a>`).join('')}
          </div>
        </div>` : ''}

        ${courses.length ? `<div class="sec"><h3>专业课程<em>${courses.length} 门</em></h3></div>
        <div class="px">
          <div class="card mjr-list">
            ${courses.map((c) => {
              const cw = works.filter((x) => x.courseId === c.id).length;
              return `<a class="cls-row" href="#/course/${esc(c.id)}" data-link>
                <b class="cls-row__n">${esc(c.name)}</b>
                <span class="cls-row__c${cw ? '' : ' cls-row__c--zero'}">${cw} 件</span>
              </a>`;
            }).join('')}
          </div>
        </div>` : ''}

        ${mjTeachers.length ? `<div class="sec"><h3>指导教师<em>${mjTeachers.length} 位</em></h3></div>
        <div class="px">
          <div class="card tlist">
            ${mjTeachers.map((x) => tRow(x.t, x.n, x.st)).join('')}
          </div>
        </div>` : ''}

        ${works.length ? `<div class="sec"><h3>成果清单<em>${works.length} 件</em></h3></div>
        <div class="px" style="padding-bottom:24px">
          ${groups.map((g, gi) => `<div class="msec${gi === 0 ? ' on' : ''}">
            <button class="msec__hd">
              <b>${esc(g.sem)} 学期</b>
              <em>${g.list.length} 件</em>
              ${icon('chevron', 'ico', 14)}
            </button>
            <div class="msec__bd">
              <div class="card mg-list">
                ${g.list.map((x) => {
                  const st = IDX.student[x.studentId] || {};
                  const tn = IDX.teacher[x.teacherId] || {};
                  return `<div class="mg-row">
                    <a class="mg-t" href="#/work/${x.id}" data-link>${esc(x.title)}</a>
                    <span class="mg-a">${esc(st.name || '—')}<i class="sep">·</i>${esc(tn.name || '—')}</span>
                  </div>`;
                }).join('')}
              </div>
            </div>
          </div>`).join('')}
        </div>` : ''}

      </main>
      ${UI.tabbar('home')}`;
    mount(html, {
      title: `${sc.short || ''} ${mj.name}`.trim(),
      after() {
        $$('.msec__hd').forEach((b) => b.addEventListener('click', () => {
          b.closest('.msec').classList.toggle('on');
        }));
      },
    });
  });

  route('course/:id', (p) => {
    const c = IDX.course[p.id];
    if (!c) return;
    const sch = IDX.school[c.schoolId] || {};
    const tc = IDX.teacher[c.teacherId] || {};
    const partners = (c.partnerCompanies || []).map((id) => IDX.company[id]).filter(Boolean);
    const works = (DB.works.works || []).filter((w) => w.courseId === c.id && w.status === 'approved');

    const html = `
      ${UI.head({ back: true, title: '课程简介' })}
      <main class="main">
        <div class="card" style="margin:12px 14px;padding:16px">
          <h2 style="font-size:19px;font-weight:700;line-height:1.35">${esc(c.name)}</h2>
          <div class="course-grid">
            <div class="course-grid__i">
              <span>开课学校</span>
              <b>${esc(sch.name || '—')}</b>
            </div>
            <div class="course-grid__i">
              <span>适用专业</span>
              <b>${(c.majors && c.majors.length) ? c.majors.map(esc).join('、') : '—'}</b>
            </div>
            <div class="course-grid__i">
              <span>课程性质</span>
              ${c.category ? `<b>${esc(c.category)}</b>` : '<b>—</b>'}
              ${c.assess ? `<em>${esc(c.assess)}</em>` : ''}
            </div>
            <div class="course-grid__i">
              <span>学分</span>
              <b>${c.credit ? c.credit + ' 学分' : '—'}</b>
            </div>
            <div class="course-grid__i">
              <span>课时</span>
              <b>${c.hours ? esc(c.hours + ' 学时') : '—'}</b>
            </div>
          </div>
        </div>

        ${partners.length ? `<div class="sec"><h2>合作企业<em>${partners.length} 家</em></h2></div>
        <div class="px">
          <div class="card co-list">
            ${partners.map((co) => `<a class="co-row" href="#/company/${co.id}" data-link>
              <img src="${esc(co.logo || '')}" alt="">
              <div class="co-row__b">
                <b>${esc(co.name)}</b>
                <span>${esc(co.industry || '')}<i class="sep">·</i>${esc(co.city || '')}</span>
              </div>
              ${icon('chevron', 'ico', 14)}
            </a>`).join('')}
          </div>
        </div>` : ''}

        <div class="sec"><h2>课程说明</h2></div>
        <div class="px">
          <div class="card" style="padding:16px">
            <p class="course-intro">${esc(c.intro || '暂无课程介绍。')}</p>
          </div>
        </div>

        ${works.length ? `<div class="sec"><h2>相关成果<em>${works.length} 件</em></h2></div>
        <div class="px" style="padding-bottom:24px">
          <div class="card co-works">
            <div class="cw-th">
              <span>成果名称</span>
              <span>学期</span>
            </div>
            ${works.map((w) => {
              const st = IDX.student[w.studentId] || {};
              const tn = IDX.teacher[w.teacherId] || {};
              return `<div class="cw-row">
                <div class="cw-main">
                  <a class="cw-t" href="#/work/${w.id}" data-link>${esc(w.title)}</a>
                  <div class="cw-sub">
                    <span class="cw-stu">${esc(st.name || '—')}</span>
                    <i class="sep">·</i>
                    <span class="cw-tch">${esc(tn.name || '—')}</span>
                  </div>
                </div>
                <span class="cw-sem">${esc(w.semester || '—')}</span>
              </div>`;
            }).join('')}
          </div>
        </div>` : ''}
      </main>
      ${UI.tabbar('home')}`;
    mount(html, { title: c.name });
  });

  /* ============================================================
     企业主页
     ============================================================ */
  route('company/:id', (p) => {
    const c = IDX.company[p.id];
    if (!c) return;
    const js = (DB.base.jobs || []).filter((j) => j.companyId === c.id);

    const html = `
      ${UI.head({ back: true, title: '企业简介' })}
      <main class="main">
        <div class="card" style="margin:12px 14px;padding:16px">
          <div class="co-hd">
            <img src="${esc(c.logo)}" alt="">
            <div class="co-hd__b">
              <h2>${esc(c.short || c.name)}</h2>
              ${(c.honors && c.honors.length) ? `<div class="co-chips">
                ${c.honors.slice(0, 3).map((x) => `<span>${esc(x)}</span>`).join('')}
              </div>` : ''}
            </div>
            ${c.verified ? `<span class="co-ind">${esc(c.industry || '—')}</span>` : ''}
          </div>
        </div>

        <div class="sec"><h3>企业介绍</h3></div>
        <div class="px">
          <div class="card" style="padding:16px">
            <p class="course-intro">${esc(c.intro || '暂无企业介绍。')}</p>
          </div>
        </div>

        <div class="sec"><h3>在招岗位<em>${js.length} 个</em></h3></div>
        <div class="px" style="padding-bottom:24px">
          ${js.length ? js.map((j) => UI.jobCard(j)).join('') : UI.empty('暂无在招岗位', '', 'jobs')}
        </div>
      </main>
      ${UI.tabbar('home')}`;
    mount(html, { title: c.short || c.name });
  });

  route('settings', () => {
    const html = `
      ${UI.head({ back: true, title: '设置' })}
      <main class="main">
        <div class="grp" style="margin-top:10px">
          <div class="cell"><span class="cell__ico">${icon('user')}</span>
            <div class="cell__b"><b>账号资料</b><span>王景浩<i class="sep">·</i>软件 2201</span></div>
            <span class="cell__v">${icon('chevron')}</span></div>
          <div class="cell"><span class="cell__ico j">${icon('shield')}</span>
            <div class="cell__b"><b>隐私与可见性</b><span>成果默认仅本校可见</span></div>
            <span class="cell__v">${icon('chevron')}</span></div>
          <div class="cell"><span class="cell__ico a">${icon('bell')}</span>
            <div class="cell__b"><b>通知设置</b><span>点赞、评论、关注</span></div>
            <span class="cell__v">${icon('chevron')}</span></div>
        </div>
        <div class="px" style="padding:16px 14px">
          <button class="btn btn--blk" id="reset">重置演示数据</button>
          <button class="btn btn--blk" style="margin-top:9px;color:var(--wine)">${icon('logout')}退出登录</button>
        </div>
        <p style="font-size:11px;color:var(--ink-4);text-align:center;padding-bottom:24px">乐业 v1.0 · 演示环境</p>
      </main>
      ${UI.tabbar('me')}`;

    mount(html, {
      title: '设置',
      after() {
        $('#reset').addEventListener('click', () => {
          A.Store.s = { likes: {}, favs: {}, follows: {}, read: {}, intent: null, targetJob: null, joined: {} };
          A.Store.save();
          Toast.show('已重置');
          setTimeout(() => location.reload(), 600);
        });
      },
    });
  });

  global.PagesB = { mount };
})(window);
