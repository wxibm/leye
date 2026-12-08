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
    const go = e.target.closest('[data-go]');
    if (go) { A.Sheet.closeAll(); location.hash = go.dataset.go; return; }
    const link = e.target.closest('a[data-link]');
    if (link) A.Sheet.closeAll();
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
