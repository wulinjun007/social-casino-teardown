// 首页数据动画视频：逐帧截图 → MP4(H.264) + WebM(VP9) + 封面图
// 用法：node _src/video.js
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const SRC = __dirname, OUT = path.resolve(SRC, '..');
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const lib = require('./lib/lib.js');
const IDS = lib.GAMES.map((g) => g.cn), M = lib.MODELS;
const sev = IDS.map((g, i) => M.map((m) => J(`${OUT}/data/9model/${lib.GAMES[i].id}.json`).cells[m.id].sev));
fs.writeFileSync(`${SRC}/hero-data.js`, 'window.MX=' + JSON.stringify({ rows: IDS, cols: M.map((m) => m.s), sev }) + ';');

const FPS = 30, DUR = 10, TMP = '/tmp/slotsite/frames';
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(SRC, 'hero.html'));
  await p.waitForFunction(() => typeof window.renderAt === 'function');
  for (let f = 0; f < FPS * DUR; f++) {
    await p.evaluate((t) => window.renderAt(t), f / FPS);
    await p.screenshot({ path: `${TMP}/f${String(f).padStart(4, '0')}.png` });
  }
  await p.evaluate(() => window.renderAt(6.4));
  await p.screenshot({ path: `${OUT}/assets/hero-poster.jpg`, type: 'jpeg', quality: 84 });
  await b.close();
  const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
  ff(['-framerate', String(FPS), '-i', `${TMP}/f%04d.png`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${OUT}/assets/hero.mp4`]);
  ff(['-framerate', String(FPS), '-i', `${TMP}/f%04d.png`, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${OUT}/assets/hero.webm`]);
  const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
  console.log(`视频 ${FPS * DUR} 帧 | hero.mp4 ${kb(`${OUT}/assets/hero.mp4`)} | hero.webm ${kb(`${OUT}/assets/hero.webm`)} | 封面 ${kb(`${OUT}/assets/hero-poster.jpg`)}`);
})();
