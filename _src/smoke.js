// 站点体检：报错 / 断链 / 缺图 / 横向溢出 / 交互实测
// 用法：NODE_PATH=~/.local/lib/node_modules node _src/smoke.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const PAGES = ['index.html', 'compare.html', 'method.html', 'verify.html', ...fs.readdirSync(`${ROOT}/games`).map((f) => 'games/' + f)];
const u = (p) => 'file://' + path.join(ROOT, p);
const ok = [], bad = [];
const t = (name, cond, info) => (cond ? ok : bad).push(name + (info ? ' · ' + info : ''));
(async () => {
  const b = await chromium.launch();
  for (const w of [1280, 390]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    p.on('requestfailed', (r) => errs.push('failed ' + r.url().split('/').slice(-2).join('/')));
    for (const pg of PAGES) {
      errs.length = 0;
      await p.goto(u(pg)); await p.waitForLoadState('load'); await p.waitForTimeout(250);
      const r = await p.evaluate(() => {
        const root = document.documentElement;
        const imgs = [...document.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().width > 0);
        return {
          overflow: root.scrollWidth - root.clientWidth,
          title: document.title.length,
          h1: document.querySelectorAll('h1').length,
          imgs: imgs.length,
          broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).length,
          links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => !/^(https?:|mailto:|#|data:)/.test(h)),
          assets: [...document.querySelectorAll('img[data-l]')].flatMap((i) => [i.getAttribute('data-l'), i.getAttribute('data-d')]),
          hidden: [...document.querySelectorAll('.js .rv:not(.in)')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length,
        };
      });
      t(`${w} ${pg} 无报错`, errs.length === 0, errs.slice(0, 2).join(' | '));
      t(`${w} ${pg} 无横向溢出`, r.overflow <= 0, '溢出 ' + r.overflow + 'px');
      t(`${w} ${pg} 有且仅有一个 h1`, r.h1 === 1, String(r.h1));
      t(`${w} ${pg} 图片可解码`, r.broken === 0, r.broken + ' 张失败');
      const miss = [...r.links, ...r.assets].filter((h) => h && !fs.existsSync(path.resolve(ROOT, path.dirname(pg), h.split('#')[0])));
      t(`${w} ${pg} 站内链接与图片文件存在`, miss.length === 0, miss.slice(0, 3).join(' , '));
    }
    await ctx.close();
  }
  // 交互实测（桌面）
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  await p.goto(u('index.html')); await p.waitForLoadState('load'); await p.waitForTimeout(300);
  const before = await p.textContent('#mxdetail .hd a');
  await p.click('.cell[data-g="toptycoon"][data-m="oct"]');
  const after = await p.textContent('#mxdetail .hd a');
  t('矩阵：点击格子后详情更新', before !== 'Top Tycoon' && after === 'Top Tycoon', `${before} → ${after}`);
  const pressed = await p.getAttribute('.cell[data-g="toptycoon"][data-m="oct"]', 'aria-pressed');
  t('矩阵：选中格子带按下状态', pressed === 'true');
  await p.click('.seg button[data-mode="light"]');
  const th = await p.evaluate(() => ({ t: document.documentElement.dataset.theme, l: localStorage.getItem('sct-theme') }));
  t('主题：切到浅色并记住', th.t === 'light' && th.l === 'light');
  await p.goto(u('games/coinmaster.html')); await p.waitForLoadState('load'); await p.waitForTimeout(300);
  t('主题：跨页面保持', (await p.evaluate(() => document.documentElement.dataset.theme)) === 'light');
  await p.evaluate(() => document.querySelector('.boards img').scrollIntoView());
  await p.waitForTimeout(500);
  const srcL = await p.getAttribute('.boards img', 'src');
  t('主题：看板图切到浅色版', /-light\.webp$/.test(srcL), srcL.split('/').pop());
  await p.click('.seg button[data-mode="dark"]');
  const srcD = await p.getAttribute('.boards img', 'src');
  t('主题：切回深色版', /-dark\.webp$/.test(srcD), srcD.split('/').pop());
  const sel0 = await p.getAttribute('[role="tab"][aria-selected="true"]', 'id');
  await p.focus('[role="tab"][aria-selected="true"]');
  await p.keyboard.press('ArrowRight');
  const st = await p.evaluate(() => { const s = document.querySelector('[role="tab"][aria-selected="true"]'); return { id: s.id, focused: document.activeElement === s, panel: !document.getElementById(s.getAttribute('aria-controls')).hidden, others: [...document.querySelectorAll('[role="tab"]')].filter((x) => x !== s && x.getAttribute('aria-selected') === 'true').length }; });
  t('选项卡：右方向键移动并激活', st.focused && st.panel && st.others === 0 && st.id !== sel0, `${sel0} → ${st.id}`);
  await p.keyboard.press('Home');
  t('选项卡：Home 回到第一项', (await p.evaluate(() => document.activeElement.id)) === 'tab-flow');
  await p.click('.tp:not([hidden]) .fix summary');
  t('展开：具体改法可展开', await p.evaluate(() => document.querySelector('.tp:not([hidden]) .fix').open));
  await p.evaluate(() => document.querySelector('.dim').scrollIntoView());
  await p.click('.dim summary');
  const dim = await p.evaluate(() => { const d = document.querySelector('.dim[open]'); return { open: !!d, svg: !!d.querySelector('svg.dchart'), txt: d.querySelectorAll('.pa > div').length }; });
  t('逐维展开：出现矢量小图与发现/建议', dim.open && dim.svg && dim.txt === 2);
  await p.evaluate(() => document.querySelector('[data-zoom]').scrollIntoView());
  await p.click('[data-zoom]');
  const lb = await p.evaluate(() => { const d = document.querySelector('.lightbox'); return { open: d.open, src: d.querySelector('img').currentSrc.split('/').pop() }; });
  t('灯箱：点击看板打开大图', lb.open && /webp$/.test(lb.src), lb.src);
  await p.keyboard.press('Escape');
  t('灯箱：Esc 关闭', !(await p.evaluate(() => document.querySelector('.lightbox').open)));
  const fm = await p.evaluate(() => { const c = document.querySelector('.cell, [role="tab"]'); return getComputedStyle(document.documentElement).getPropertyValue('--focus').trim(); });
  t('焦点环颜色已定义', /^#/.test(fm), fm);
  const red = await p.evaluate(async () => { const v = document.querySelector('video'); return v ? { src: [...v.querySelectorAll('source')].map((s) => s.getAttribute('src').split('/').pop()), poster: (v.poster || '').split('/').pop() } : null; });
  await p.goto(u('index.html'));
  const vid = await p.evaluate(() => { const v = document.querySelector('video'); return v ? { w: v.videoWidth, h: v.videoHeight, dur: Math.round(v.duration * 10) / 10, paused: v.paused, muted: v.muted, loop: v.loop } : null; });
  t('首页视频：可解码、自动静音循环', vid && vid.w === 1280 && vid.h === 720 && vid.dur === 10 && vid.muted && vid.loop, JSON.stringify(vid));
  await ctx.close();
  await b.close();
  console.log(`通过 ${ok.length} 项，未通过 ${bad.length} 项`);
  bad.forEach((x) => console.log('  ✗ ' + x));
})();
