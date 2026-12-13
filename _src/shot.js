// 截图核对工具：node shot.js <页面路径> <输出.jpg> <宽> <高> [位置: top|选择器|像素Y] [主题 dark|light] [整页 0|1] [dpr]
const { chromium } = require(process.env.PW || 'playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [file, out, W = '1280', H = '800', at = 'top', theme = 'dark', full = '0', dpr = '1', click = ''] = process.argv.slice(2);
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dpr, reducedMotion: 'reduce' });
  await ctx.addInitScript((t) => { try { localStorage.setItem('sct-theme', t); } catch (e) {} }, theme);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('requestfailed', (r) => errs.push('404/failed: ' + r.url().split('/').slice(-2).join('/')));
  await p.goto('file://' + path.resolve(file));
  await p.waitForLoadState('load');
  await p.waitForTimeout(500);
  await p.evaluate(async () => { // 让进场元素全部显示，避免截到透明态
    document.querySelectorAll('.rv').forEach((el) => el.classList.add('in'));
    document.querySelectorAll('[data-n]').forEach((el) => el.textContent = (+el.getAttribute('data-n')).toLocaleString('en-US'));
    const wait = Promise.all([...document.images].filter((i) => !i.loading || i.loading !== 'lazy').map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })));
    await Promise.race([wait, new Promise((r) => setTimeout(r, 2500))]);
  });
  await p.waitForTimeout(300);
  if (click) { for (const sel of click.split('>>')) { const el = p.locator(sel).filter({ visible: true }).first(); if (await el.count()) { await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await el.click({ timeout: 3000 }).catch(() => {}); } else errs.push('点击目标未找到: ' + sel); } await p.waitForTimeout(350); }
  let y = 0;
  if (at !== 'top') {
    if (/^\d+$/.test(at)) y = +at;
    else y = await p.evaluate((s) => { const el = document.querySelector(s); if (!el) return -1; return el.getBoundingClientRect().top + scrollY - 70; }, at);
    if (y < 0) errs.push('选择器未找到: ' + at);
    await p.evaluate((v) => scrollTo(0, v), y);
    await p.waitForTimeout(250);
    await p.evaluate(() => Promise.race([Promise.all([...document.images].filter((i) => i.getBoundingClientRect().top < innerHeight * 1.2 && getComputedStyle(i).display !== 'none').map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))), new Promise((r) => setTimeout(r, 2500))]));
  }
  await p.screenshot({ path: out, type: 'jpeg', quality: 62, fullPage: full === '1' });
  const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h: document.documentElement.scrollHeight, title: document.title }));
  console.log(JSON.stringify({ out, ...m, overflowX: m.sw > m.cw ? m.sw - m.cw : 0, errs: errs.slice(0, 8) }));
  await b.close();
})();
