/* ============================================================
   乐业 · 启动入口
   ============================================================ */
(function (global) {
  'use strict';
  const A = global.App;

  function boot() {
    A.Store.load();
    A.init().then(() => {
      if (!location.hash) location.hash = '#/';
      A.render();
    }).catch((e) => {
      document.getElementById('app').innerHTML = `<div style="padding:40px 24px;text-align:center;font-family:sans-serif">
        <p style="font-size:15px;font-weight:600;color:#101820">数据加载失败</p>
        <p style="font-size:12.5px;color:#6b7785;margin-top:8px;line-height:1.7">${e.message}<br>请通过本地服务器访问（如 <code>python -m http.server 8899</code>）</p>
      </div>`;
    });
  }

  window.addEventListener('hashchange', () => A.render());

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) { e.preventDefault(); history.back(); return; }
    /* 岗位卡内的企业名：拦截冒泡，跳到企业页而非岗位页 */
    const co = e.target.closest('[data-co]');
    if (co && co.dataset.co) {
      e.preventDefault(); e.stopPropagation();
      A.Sheet.closeAll();
      location.hash = '#/company/' + co.dataset.co;
      return;
    }
    const go = e.target.closest('[data-go]');
    if (go) { A.Sheet.closeAll(); location.hash = go.dataset.go; return; }
    const link = e.target.closest('a[data-link]');
    if (link) A.Sheet.closeAll();
  });

  /* 卡片操作：点赞 / 留言 / 转发（全局委托，推荐/关注/本校通用） */
  document.addEventListener('click', (e) => {
    const act = e.target.closest('[data-cact]');
    if (!act) return;
    e.preventDefault();
    e.stopPropagation();
    const wid = act.dataset.w;
    const w = A.IDX.work[wid];
    if (!w) return;
    const kind = act.dataset.cact;

    if (kind === 'like') {
      const k = 'w:' + wid;
      const on = !A.Q.isLiked(k);
      if (on) A.Store.s.likes[k] = true; else delete A.Store.s.likes[k];
      A.Store.save();
      /* 同一成果在页面里可能有多个按钮，全部同步 */
      document.querySelectorAll(`[data-cact="like"][data-w="${wid}"]`).forEach((b) => {
        b.classList.toggle('on', on);
        const i = b.querySelector('i');
        if (i) i.textContent = window.UI.likeNum((w.likes || 0) + (on ? 1 : 0));
      });
      A.Toast.show(on ? '已点赞' : '已取消点赞');
      return;
    }

    if (kind === 'cmt') {
      if (window.PagesA && window.PagesA.openComments) window.PagesA.openComments(w, (n) => {
        document.querySelectorAll(`[data-cact="cmt"][data-w="${wid}"] i`).forEach((i) => { i.textContent = A.num(n); });
      });
      return;
    }

    if (kind === 'share') {
      if (window.PagesA && window.PagesA.openShare) window.PagesA.openShare(w);
      return;
    }
  });

  /* 卡片级交互：关注 / 点赞（全局委托，切频道后仍有效） */
  document.addEventListener('click', (e) => {
    const fb = e.target.closest('[data-follow]');
    if (fb) {
      e.preventDefault();
      e.stopPropagation();
      const k = 'student:' + fb.dataset.follow;
      const on = !A.Q.isFollow(k);
      if (on) A.Store.s.follows[k] = true; else delete A.Store.s.follows[k];
      A.Store.save();
      fb.classList.toggle('on', on);
      fb.textContent = on ? '已关注' : '关注';
      A.Toast.show(on ? '已关注' : '已取消关注');
      return;
    }
    const flb = e.target.closest('.fl__btn');
    if (flb) {
      e.preventDefault();
      e.stopPropagation();
      const k = flb.dataset.fk;
      const on = !A.Q.isFollow(k);
      if (on) A.Store.s.follows[k] = true; else delete A.Store.s.follows[k];
      A.Store.save();
      flb.classList.toggle('on', on);
      flb.textContent = on ? '已关注' : '关注';
      A.Toast.show(on ? '已关注' : '已取消关注');
      return;
    }
    const lb = e.target.closest('[data-like]');
    if (lb) {
      e.preventDefault();
      e.stopPropagation();
      const wid = lb.dataset.like;
      const id = 'w:' + wid;
      const on = !A.Q.isLiked(id);
      if (on) A.Store.s.likes[id] = true; else delete A.Store.s.likes[id];
      A.Store.save();
      lb.classList.toggle('on', on);
      const w = A.IDX.work[wid];
      lb.innerHTML = A.icon('heart') + A.num((w ? w.likes : 0) + (on ? 1 : 0));
      return;
    }
    const cl = e.target.closest('[data-cmtlike]');
    if (cl) {
      e.preventDefault();
      e.stopPropagation();
      const c = A.IDX.comment[cl.dataset.cmtlike];
      const id = 'c:' + cl.dataset.cmtlike;
      const on = !A.Store.s.likes[id];
      if (on) A.Store.s.likes[id] = true; else delete A.Store.s.likes[id];
      A.Store.save();
      cl.classList.toggle('on', on);
      cl.innerHTML = A.icon('heart') + ((c ? c.likes : 0) + (on ? 1 : 0));
      return;
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
