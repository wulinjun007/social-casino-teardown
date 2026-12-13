// 性能实测：在给定基址上跑若干页面，按网络档位与 CPU 降速取中位数
// 用法：node _src/perf.js <基址> [标签]     例：node _src/perf.js https://wulinjun007.github.io/social-casino-teardown/ live
const { chromium } = require('playwright');
const base = process.argv[2].replace(/\/?$/, '/'), tag = process.argv[3] || 'base';
const PAGES = ['index.html', 'games/coinmaster.html', 'compare.html'];
const NET = {
  wifi: { download: -1, upload: -1, latency: 0 },
  lte: { download: (4 * 1024 * 1024) / 8, upload: (3 * 1024 * 1024) / 8, latency: 40 },          // 普通 4G
  fast3g: { download: (1.6 * 1024 * 1024) / 8, upload: (750 * 1024) / 8, latency: 150 },         // Fast 3G
};
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const [net, n] of Object.entries(NET)) {
    for (const pg of PAGES) {
      const runs = [];
      for (let i = 0; i < (net === 'wifi' ? 1 : 3); i++) {
        const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
        const p = await ctx.newPage();
        const cdp = await ctx.newCDPSession(p);
        await cdp.send('Network.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: net === 'wifi' ? 1 : 4 });
        if (net !== 'wifi') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: n.latency, downloadThroughput: n.download, uploadThroughput: n.upload });
        await p.addInitScript(() => {
          window.__m = { lcp: 0, cls: 0, lt: 0 };
          new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__m.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
          new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__m.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
          new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__m.lt += e.duration; })).observe({ type: 'longtask', buffered: true });
        });
        await p.goto(base + pg, { waitUntil: 'load' });
        await p.waitForTimeout(1500);
        const r = await p.evaluate(() => {
          const nav = performance.getEntriesByType('navigation')[0], res = performance.getEntriesByType('resource');
          const by = {}; let cnt = 0, bytes = 0, raw = 0;
          const kind = (u) => (/\.(webp|png|jpe?g)(\?|$)/.test(u) ? 'img' : /\.(mp4|webm)(\?|$)/.test(u) ? 'media' : /\.css(\?|$)/.test(u) ? 'css' : /\.js(\?|$)/.test(u) ? 'js' : /\.json(\?|$)/.test(u) ? 'json' : 'other');
          for (const e of res) { const k = kind(e.name); by[k] = by[k] || { n: 0, b: 0 }; by[k].n++; by[k].b += e.encodedBodySize || e.transferSize || 0; cnt++; bytes += e.encodedBodySize || e.transferSize || 0; raw += e.decodedBodySize || 0; }
          return {
            ttfb: nav.responseStart, resp: nav.responseEnd, dcl: nav.domContentLoadedEventEnd, load: nav.loadEventEnd,
            lcp: window.__m.lcp, cls: +window.__m.cls.toFixed(4), longtaskMs: Math.round(window.__m.lt),
            docRaw: nav.decodedBodySize, docWire: nav.encodedBodySize, resN: cnt, resBytes: bytes, raw: raw + nav.decodedBodySize,
            by, dom: document.querySelectorAll('*').length, svg: document.querySelectorAll('svg *').length,
          };
        });
        runs.push(r);
        await ctx.close();
      }
      const m = {}; for (const k of ['ttfb', 'resp', 'dcl', 'load', 'lcp', 'longtaskMs', 'docRaw', 'docWire', 'resN', 'resBytes', 'raw', 'dom', 'svg']) m[k] = med(runs.map((r) => r[k]));
      m.cls = Math.max(...runs.map((r) => r.cls)); m.by = runs[0].by;
      out.push({ net, pg, ...m });
      const by = Object.entries(m.by).map(([k, v]) => `${k}×${v.n}/${(v.b / 1024).toFixed(0)}K`).join(' ');
      console.log(`${tag} ${net.padEnd(7)} ${pg.padEnd(24)} TTFB ${m.ttfb.toFixed(0)}ms  LCP ${m.lcp.toFixed(0)}ms  DCL ${m.dcl.toFixed(0)}ms  load ${m.load.toFixed(0)}ms  CLS ${m.cls}  首屏资源 ${m.resN} 个 ${(m.resBytes / 1024).toFixed(0)}KB  HTML ${(m.docRaw / 1024).toFixed(0)}K→线传 ${(m.docWire / 1024).toFixed(0)}K  DOM ${m.dom}  长任务 ${m.longtaskMs}ms | ${by}`);
    }
  }
  await b.close();
  require('fs').writeFileSync(`/tmp/slotsite/perf-${tag}.json`, JSON.stringify(out, null, 1));
})();
