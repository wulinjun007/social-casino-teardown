/* 休闲博彩拆解站 · 交互（无依赖） */
(function () {
  var d = document, root = d.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* ---------- 主题：默认墨色，记住选择；「自动」跟随系统 ---------- */
  var KEY = 'sct-theme', mode = 'dark';
  try { mode = localStorage.getItem(KEY) || 'dark'; } catch (e) {}
  function system() { return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; }
  function resolved() { return mode === 'auto' ? system() : mode; }
  function applyTheme(animate) {
    var t = resolved();
    root.setAttribute('data-theme', t);
    applyImages(t);
    var seg = d.querySelector('.seg'), thumb = seg && seg.querySelector('.thumb');
    if (seg) {
      var idx = ['auto', 'light', 'dark'].indexOf(mode);
      seg.querySelectorAll('button').forEach(function (b, i) {
        b.setAttribute('aria-checked', i === idx ? 'true' : 'false');
        b.tabIndex = i === idx ? 0 : -1;
      });
      if (thumb) thumb.style.transform = 'translateX(' + idx * 34 + 'px)';
    }
    if (animate && !reduced && d.startViewTransition) { /* 主题切换不接管整页过渡，保持原生 */ }
  }
  function applyImages(t) {
    d.querySelectorAll('img[data-l]').forEach(function (img) {
      var want = t === 'light' ? img.getAttribute('data-l') : img.getAttribute('data-d');
      if (want && img.getAttribute('src') !== want) img.setAttribute('src', want);
    });
  }
  root.setAttribute('data-theme', resolved()); // 尽早执行，避免首屏闪色
  d.addEventListener('DOMContentLoaded', function () {
    applyTheme(false);
    var seg = d.querySelector('.seg');
    if (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        mode = b.getAttribute('data-mode');
        try { localStorage.setItem(KEY, mode); } catch (err) {}
        applyTheme(true);
      });
      seg.addEventListener('keydown', function (e) {
        var btns = Array.prototype.slice.call(seg.querySelectorAll('button'));
        var i = btns.indexOf(d.activeElement); if (i < 0) return;
        var j = e.key === 'ArrowRight' ? (i + 1) % btns.length : e.key === 'ArrowLeft' ? (i + btns.length - 1) % btns.length : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : -1;
        if (j < 0) return; e.preventDefault(); btns[j].focus(); btns[j].click();
      });
    }

    /* ---------- 进场 ---------- */
    var els = d.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window) || reduced) { els.forEach(function (el) { el.classList.add('in'); }); }
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      els.forEach(function (el) { io.observe(el); });
    }

    /* ---------- 数字滚动 ---------- */
    var nums = d.querySelectorAll('[data-n]');
    function setNum(el, p) {
      var n = parseFloat(el.getAttribute('data-n')), dec = (el.getAttribute('data-n').split('.')[1] || '').length;
      var v = n * p, txt = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
      el.textContent = el.getAttribute('data-pre') ? el.getAttribute('data-pre') + txt : txt;
    }
    if (nums.length) {
      if (reduced) nums.forEach(function (el) { setNum(el, 1); });
      else {
        var nio = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            if (!en.isIntersecting) return; nio.unobserve(en.target);
            var el = en.target, t0 = performance.now(), ease = function (x) { return 1 - Math.pow(1 - x, 4); };
            (function tick(t) { var p = Math.min(1, (t - t0) / 900); setNum(el, ease(p)); if (p < 1) requestAnimationFrame(tick); })(t0);
          });
        }, { threshold: 0.4 });
        nums.forEach(function (el) { setNum(el, 0); nio.observe(el); });
      }
    }

    /* ---------- 10 × 9 矩阵 ---------- */
    var mx = d.getElementById('mxdata'), panel = d.getElementById('mxdetail');
    if (mx && panel) {
      var data = JSON.parse(mx.textContent);
      var cells = d.querySelectorAll('.cell');
      function show(btn, focus) {
        var c = data[btn.getAttribute('data-g') + '/' + btn.getAttribute('data-m')]; if (!c) return;
        cells.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        panel.innerHTML = '<div class="hd"><a href="' + c.href + '">' + c.g + '</a><span class="tag">' + c.m + '</span>' +
          '<span class="sev" data-s="' + c.s + '"><i></i><i></i><i></i></span><span class="sev-lv">' + ['一级', '二级', '三级'][c.s - 1] + (c.top ? ' · 前三大痛点' : '') + '</span><span class="ev ev-infer">推演</span></div>' +
          '<p><b>现状</b>　' + c.now + '</p><p><b>痛点</b>　' + c.pain + '</p><p><b>方向</b>　' + c.dir + '</p>';
        if (focus && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
      }
      d.querySelector('.mx').addEventListener('click', function (e) { var b = e.target.closest('.cell'); if (b) show(b, true); });
      d.querySelector('.mx').addEventListener('mouseover', function (e) { var b = e.target.closest('.cell'); if (b && window.matchMedia('(hover: hover)').matches) show(b, false); });
      d.querySelector('.mx').addEventListener('focusin', function (e) { var b = e.target.closest('.cell'); if (b) show(b, false); });
      var first = d.querySelector('.cell[data-g="jackpotmaster"][data-m="vr"]') || cells[0];
      if (first) show(first, false);
    }

    /* ---------- 选项卡（APG：方向键移动焦点并激活） ---------- */
    d.querySelectorAll('[role="tablist"]').forEach(function (list) {
      var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
          var p = d.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = !on;
        });
        if (focus) tab.focus();
      }
      list.addEventListener('click', function (e) { var t = e.target.closest('[role="tab"]'); if (t) select(t, false); });
      list.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(d.activeElement); if (i < 0) return;
        var n = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
        if (n < 0) return; e.preventDefault(); select(tabs[n], true);
      });
    });

    /* ---------- 核心循环：光点沿环走，离屏或减少动效时暂停 ---------- */
    var tok = d.querySelector('.lp-tok'), path = d.querySelector('.lp-path');
    if (tok && path && !reduced) {
      var nodes = Array.prototype.slice.call(d.querySelectorAll('.lp-nodeg')), LEN = path.getTotalLength(), run = false, t0 = performance.now();
      var vio = new IntersectionObserver(function (es) { run = es[0].isIntersecting; if (run) { t0 = performance.now() - 0; requestAnimationFrame(frame); } }, { threshold: 0.2 });
      vio.observe(path.closest('svg'));
      function frame(t) {
        if (!run) return;
        var cycle = 6400, ms = (t - t0) % cycle, k = ms / cycle;          // 一圈 6.4 秒
        var seg = k * 5, i = Math.floor(seg), f = seg - i;                // 5 个节点（含耗尽）
        var f2 = f < .72 ? f / .72 * 1 : 1;                                // 每段前 72% 时间移动，后段停留
        var f3 = f2 < .5 ? 2 * f2 * f2 : 1 - Math.pow(-2 * f2 + 2, 2) / 2; // ease-in-out
        var a = path.getPointAtLength(LEN * ((i + f3) / 5)), b = path.getPointAtLength(LEN * (((i + f3 + 0.01) / 5) % 1));
        var r = tok.r.baseVal.value;
        tok.setAttribute('transform', 'translate(' + a.x + ',' + a.y + ') rotate(' + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90) + ')');
        nodes.forEach(function (g, j) { g.classList.toggle('on', j === i || (i === 4 && f > .72 && j === 4)); });
        requestAnimationFrame(frame);
      }
    }

    /* ---------- 灯箱 ---------- */
    var lb = d.querySelector('.lightbox');
    if (lb) {
      var img = lb.querySelector('img'), cap = lb.querySelector('.cap');
      d.addEventListener('click', function (e) {
        var b = e.target.closest('[data-zoom]'); if (!b) return;
        var src = b.querySelector('img'); if (!src) return;
        img.src = src.currentSrc || src.src; cap.textContent = b.getAttribute('data-cap') || '';
        if (lb.showModal) lb.showModal(); else window.open(img.src);
      });
      lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.x')) lb.close(); });
    }

    /* ---------- 子导航高亮 ---------- */
    var sub = d.querySelector('.subnav');
    if (sub && 'IntersectionObserver' in window) {
      var links = Array.prototype.slice.call(sub.querySelectorAll('a'));
      var sio = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) { if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (a) { var s = d.getElementById(a.getAttribute('href').slice(1)); if (s) sio.observe(s); });
    }
  });
})();
