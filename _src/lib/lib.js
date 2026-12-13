// 黑白手绘风 1920×1080 看板生成库：数据 → HTML
const fs = require('fs');
const W = 1920, H = 1080;
const ROOT = '/Users/mac/.zcode/workspace/draft-96878cb0-9404-42fd-b84f-fe8ace646600';

const MODELS = [
  { id: 'flow', n: '01', cn: '心流', s: '心流', en: 'Flow' },
  { id: 'hook', n: '02', cn: '上瘾模型', s: '上瘾', en: 'Hook' },
  { id: 'fogg', n: '03', cn: '福格行为', s: '福格', en: 'B = MAP' },
  { id: 'peak', n: '04', cn: '峰终定律', s: '峰终', en: 'Peak–End' },
  { id: 'load', n: '05', cn: '认知负荷', s: '负荷', en: 'Cognitive Load' },
  { id: 'vr', n: '06', cn: '可变比率', s: '变率', en: 'Variable Ratio' },
  { id: 'journey', n: '07', cn: '旅程地图', s: '旅程', en: 'Journey' },
  { id: 'oct', n: '08', cn: '八角行为', s: '八角', en: 'Octalysis' },
  { id: 'sdt', n: '09', cn: '持续动机', s: '动机', en: 'SDT' },
];

// 手绘涂鸦图标（线稿，viewBox 0 0 48 48）
const ICONS = {
  flow: `<rect x="6" y="17" width="36" height="15" rx="4"/><path d="M10 25c3-5 6-5 9 0s6 5 9 0 6-5 10 0"/><circle cx="24" cy="8" r="3.2"/><path d="M24 11v4"/>`,
  hook: `<path d="M38 15a16 16 0 1 0 4 12"/><path d="M42 7v9h-9"/><circle cx="24" cy="24" r="4.5"/>`,
  fogg: `<circle cx="17" cy="18" r="9"/><circle cx="31" cy="18" r="9"/><circle cx="24" cy="31" r="9"/>`,
  peak: `<path d="M4 40c6 0 9-26 15-27s7 14 12 15 8-9 13-8"/><path d="M19 13v-7l6 2-6 2"/><circle cx="44" cy="20" r="2.6"/><path d="M4 44h40"/>`,
  load: `<path d="M14 34a11 11 0 1 1 20 0v6H14z"/><rect x="13" y="4" width="22" height="6" rx="2"/><rect x="11" y="12" width="26" height="6" rx="2"/><rect x="14" y="20" width="20" height="6" rx="2"/>`,
  vr: `<rect x="5" y="12" width="11" height="22" rx="3"/><rect x="18.5" y="12" width="11" height="22" rx="3"/><rect x="32" y="12" width="11" height="22" rx="3"/><path d="M8 19h5l-4 9M23 20c0-3 5-3 5 0 0 2-2 2-2 5M24 30v.5M35 19h5l-4 9"/>`,
  journey: `<path d="M5 38c6-22 14 6 20-14 4-13 12-8 18-10" stroke-dasharray="4 5"/><circle cx="5" cy="38" r="3"/><circle cx="22" cy="28" r="3"/><circle cx="43" cy="14" r="3"/><path d="M43 14v-9l5 2-5 2"/>`,
  oct: `<path d="M17 6h14l11 11v14L31 42H17L6 31V17z"/><circle cx="24" cy="24" r="5"/>`,
  sdt: `<circle cx="24" cy="11" r="6"/><circle cx="11" cy="35" r="6"/><circle cx="37" cy="35" r="6"/><path d="M20 16l-6 13M28 16l6 13M17 35h14"/>`,
  slot: `<rect x="8" y="10" width="32" height="30" rx="4"/><rect x="13" y="15" width="22" height="11" rx="2"/><path d="M20 15v11M27.5 15v11M16 33h16M40 16h5M45 16v-7"/><circle cx="45" cy="7" r="3"/>`,
  bolt: `<path d="M27 4L12 27h9l-3 17 18-25h-10z"/>`,
  cash: `<rect x="5" y="13" width="38" height="22" rx="3"/><circle cx="24" cy="24" r="6"/><path d="M24 20v8M22 21.5h3.5a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h3.5"/><circle cx="11" cy="24" r="1.4"/><circle cx="37" cy="24" r="1.4"/>`,
  coins: `<ellipse cx="20" cy="36" rx="12" ry="5"/><path d="M8 36v-6c0-2.8 5.4-5 12-5s12 2.2 12 5v6"/><ellipse cx="29" cy="25" rx="12" ry="5"/><path d="M17 25v-6c0-2.8 5.4-5 12-5s12 2.2 12 5v6c0 2.8-5.4 5-12 5"/><path d="M8 30c0 2.8 5.4 5 12 5"/>`,
  fox: `<path d="M9 6l3 12 12-3 12 3 3-12-8 5-7-2-7 2z"/><path d="M12 18c-3 4-3 12 2 17 3 3 6 5 10 5s7-2 10-5c5-5 5-13 2-17"/><circle cx="18" cy="25" r="1.6"/><circle cx="30" cy="25" r="1.6"/><path d="M22 33l2 2 2-2z"/>`,
  city: `<path d="M6 42V22h10v20M16 42V12h12v30M28 42V20h12v22M4 42h40"/><path d="M9 27h4M9 33h4M20 17h4M20 23h4M20 29h4M20 35h4M32 25h4M32 31h4"/>`,
  house: `<path d="M7 22L24 8l17 14"/><path d="M11 20v20h26V20"/><rect x="20" y="27" width="8" height="13"/><circle cx="34" cy="27" r="2.5"/>`,
  crown: `<path d="M7 34l-2-18 10 8 9-14 9 14 10-8-2 18z"/><path d="M7 38h34"/><circle cx="24" cy="28" r="2"/>`,
  coin: `<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="13"/><path d="M30 18a8 8 0 1 0 0 12"/><path d="M42 9v6h-6"/>`,
  dice: `<rect x="6" y="14" width="20" height="20" rx="4" transform="rotate(-10 16 24)"/><rect x="24" y="16" width="18" height="18" rx="4" transform="rotate(12 33 25)"/><circle cx="12" cy="20" r="1.5"/><circle cx="20" cy="28" r="1.5"/><circle cx="12" cy="28" r="1.5"/><circle cx="20" cy="20" r="1.5"/><circle cx="33" cy="25" r="1.8"/>`,
  grid: `<rect x="6" y="6" width="36" height="36" rx="4"/><path d="M18 6v36M30 6v36M6 18h36M6 30h36"/>`,
  star: `<path d="M24 5l5 13 14 1-11 9 4 14-12-8-12 8 4-14L5 19l14-1z"/>`,
};

const GAMES = [
  { id: 'slotomania', en: 'Slotomania', cn: 'Slotomania', icon: 'slot' },
  { id: 'lightning', en: 'Lightning Link', cn: 'Lightning Link', icon: 'bolt' },
  { id: 'cashfrenzy', en: 'Cash Frenzy', cn: 'Cash Frenzy', icon: 'cash' },
  { id: 'lotsa', en: 'Lotsa Slots', cn: 'Lotsa Slots', icon: 'coins' },
  { id: 'crazyfox', en: 'Crazy Fox', cn: 'Crazy Fox', icon: 'fox' },
  { id: 'toptycoon', en: 'Top Tycoon', cn: 'Top Tycoon', icon: 'city' },
  { id: 'hof', en: 'House of Fun', cn: 'House of Fun', icon: 'house' },
  { id: 'jackpotmaster', en: 'Jackpot Master', cn: 'Jackpot Master', icon: 'crown' },
  { id: 'coinmaster', en: 'Coin Master', cn: 'Coin Master', icon: 'coin' },
  { id: 'monopolygo', en: 'MONOPOLY GO!', cn: 'MONOPOLY GO!', icon: 'dice' },
];

function icon(name, cls = '') {
  return `<svg class="ico ${cls}" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#rk${(name.length % 3) + 1})">${ICONS[name] || ''}</g></svg>`;
}

// 手绘矩形：主线 + 一条轻微错位的复线，模拟起笔重描
function frame(w, h, cls = '', sw = 2.4, seed = 1, fill = 'none') {
  return `<svg class="frame ${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <g fill="${fill}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" filter="url(#rk${seed})">
      <rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="7"/>
    </g>
    <g fill="none" stroke="currentColor" stroke-width="${Math.max(1, sw * 0.45)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#rk${(seed % 3) + 1})" opacity=".5" transform="rotate(0.45 ${w / 2} ${h / 2})">
      <rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="6"/>
    </g>
  </svg>`;
}

function sevDots(n) {
  let s = '';
  for (let i = 1; i <= 3; i++) s += `<circle cx="${i * 17}" cy="9" r="5.6" ${i <= n ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2"'}/>`;
  return `<svg class="sev" width="58" height="18" viewBox="0 0 58 18" aria-label="烈度 ${n}/3"><g filter="url(#rk2)">${s}</g></svg>`;
}

const DEFS = `<svg width="0" height="0" style="position:absolute">
  <defs>
    <filter id="rk1" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves="4" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>
    <filter id="rk2" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6"/></filter>
    <filter id="rk3" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="5" seed="27" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.2"/></filter>
    <filter id="rkBig" x="-4%" y="-20%" width="108%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7"/></filter>
    <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><line x1="0" y1="0" x2="0" y2="9" stroke="currentColor" stroke-width="2.2"/></pattern>
    <pattern id="hatch2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><line x1="0" y1="0" x2="0" y2="7" stroke="currentColor" stroke-width="2.2"/></pattern>
    <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.7" fill="currentColor"/></pattern>
    <pattern id="dotsLight" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.1" fill="currentColor" opacity=".28"/></pattern>
  </defs>
</svg>`;

const GRAIN = (light) => {
  const c = light ? '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 0' : '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 0';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='${c}'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

const CSS = (light) => `
@font-face{font-family:'MSZ';src:url('file://${ROOT}/fonts/MaShanZheng-Regular.ttf')}
@font-face{font-family:'WK';font-weight:500;src:url('file:///Users/mac/Library/Fonts/LXGWWenKai-Medium.ttf')}
@font-face{font-family:'WK';font-weight:400;src:url('file:///Users/mac/Library/Fonts/LXGWWenKai-Regular.ttf')}
@font-face{font-family:'BH';src:url('file:///System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf')}
*{box-sizing:border-box}
${light ? '.light' : '.dark'}{--paper:${light ? '#f6f4ee' : '#121214'};--ink:${light ? '#141414' : '#f3f1ea'};--ink2:${light ? '#4a4a4a' : '#c6c4bd'};--ink3:${light ? '#8a8a8a' : '#8d8c87'}}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
body{position:relative;background:var(--paper);color:var(--ink);font-family:'WK';font-weight:500;-webkit-font-smoothing:antialiased}
.grain{position:absolute;inset:0;pointer-events:none;opacity:${light ? 0.075 : 0.06};background-image:${GRAIN(light)}}
${fs.readFileSync(__dirname + '/boards.css', 'utf8')}
`;

function page(body, light) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>board</title><style>${CSS(light)}</style></head>
<body class="${light ? 'light' : 'dark'}"><div class="grain"></div>${DEFS}${body}</body></html>`;
}

function header(left, stampLabel, stampEn, idx) {
  return `<div class="hd">
    <div class="hd-l">${left}</div>
    <div class="hd-r"><div class="stamp">${frame(300, 64, 'stampf', 2.6, 2)}<div class="stamp-t"><b>${stampLabel}</b><span>${stampEn}</span></div></div>
      ${idx ? `<div class="idx">${idx}<span> / 10</span></div>` : ''}</div>
  </div>`;
}

function gameHead(g) {
  const uw = Math.round(g.en.length * 34);
  return `${icon(g.icon, 'gico')}<div><div class="ttl">${g.en}<svg class="uline" width="${uw}" height="14" viewBox="0 0 ${uw} 14"><path d="M2 8c40-5 80-3 120-4s80 4 120 2 80-3 120 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" filter="url(#rkBig)" transform="scale(${uw / 482} 1)"/></svg></div>
    <div class="sub">${[g.cn !== g.en ? g.cn : '', g.dev, g.type].filter(Boolean).join(' · ')}</div></div>`;
}

function cardHead(m, sev, hot) {
  return `<div class="ch">${icon(m.id, 'mic')}<span class="mn">${m.n}</span><span class="mname">${m.cn}</span><span class="men">${m.en}</span>${sevDots(sev)}${hot ? '<span class="topbadge">TOP</span>' : ''}</div>`;
}

const L = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// 单游戏 · 诊断板
function diagBoard(g, d, idx, light) {
  const cards = MODELS.map((m, i) => {
    const c = d.cells[m.id];
    const hot = d.hot.includes(m.id);
    return `<div class="card ${hot ? 'is-hot' : ''} r${i % 3}" style="left:${56 + (i % 3) * 614}px;top:${226 + Math.floor(i / 3) * 270}px">
      ${frame(596, 254, 'cf', hot ? 3.8 : 2.2, (i % 3) + 1)}
      ${cardHead(m, c.sev, hot)}
      <p class="now"><b class="lb">现状</b>${L(c.now)}</p>
      <p class="pain"><b class="lb x">痛点</b>${L(c.pain)}</p>
      <p class="fix"><b class="lb a">策略</b>${L(c.dir)}</p>
    </div>`;
  }).join('');
  const body = `<div class="outer">${frame(W, H, 'of', 3, 3)}
    ${header(gameHead(g), '痛点诊断', 'DIAGNOSIS', idx)}
    <div class="verdict">${frame(1808, 48, 'vf', 2.2, 1)}<div class="v-in"><b>一句话诊断</b><span class="vt">${L(d.verdict)}</span></div></div>
    ${cards}
    <div class="ft"><div class="ft-l"><b>本作最痛 Top3</b>${d.top3.map((t, i) => `<span class="tag ${i === 0 ? 'hot-tag' : ''}">${i + 1}. ${L(MODELS.find((m) => m.id === t.id).s)}｜${L(t.t)}</span>`).join('')}</div>
      <div class="ft-r">机制＝公开资料核实 · 烈度与策略＝设计推断，非实测</div></div>
  </div>`;
  return page(body, light);
}

// 单游戏 · 策略板
function fixBoard(g, d, idx, light) {
  const cards = MODELS.map((m, i) => {
    const c = d.cells[m.id];
    return `<div class="card r${(i + 1) % 3}" style="left:${56 + (i % 3) * 614}px;top:${226 + Math.floor(i / 3) * 270}px">
      ${frame(596, 254, 'cf', 2.2, (i % 3) + 1)}
      ${cardHead(m, c.sev, false)}
      <p class="pain s"><b class="lb">痛点</b>${L(c.pain)}</p>
      <p class="mech"><b class="lb a">机制</b>${L(c.mech)}</p>
      <p class="ux"><b class="lb a">交互</b>${L(c.ux)}</p>
      <p class="metric"><b class="lb m">指标</b>${L(c.metric)}</p>
    </div>`;
  }).join('');
  const body = `<div class="outer">${frame(W, H, 'of', 3, 3)}
    ${header(gameHead(g), '策略拆解', 'STRATEGY', idx)}
    <div class="verdict">${frame(1808, 48, 'vf', 2.2, 1)}<div class="v-in"><b>策略主线</b><span class="vt">${L(d.strategy_line)}</span></div></div>
    ${cards}
    <div class="ft"><div class="ft-l"><b>落地顺序</b>${d.order.map((t, i) => `<span class="tag">${i + 1}. ${L(t)}</span>`).join('')}</div>
      <div class="ft-r">机制＝规则与数值 · 交互＝界面与流程 · 指标＝上线后验证口径</div></div>
  </div>`;
  return page(body, light);
}

// 全景矩阵：10 款 × 9 模型烈度
function matrixBoard(games, light) {
  const X0 = 326, CW = 90;
  const heads = MODELS.map((m, i) => `<div class="mh" style="left:${X0 + i * CW}px">${m.s}</div>`).join('');
  const rows = games.map((g, r) => {
    const top = 52 + r * 72;
    const cells = MODELS.map((m, i) => {
      const v = g.cells[m.id].sev;
      const fill = v >= 3 ? 'url(#hatch2)' : v === 2 ? 'url(#hatch)' : v === 1 ? 'url(#dots)' : 'none';
      return `<svg class="mx-cell" style="left:${X0 + i * CW + 4}px" width="84" height="56" viewBox="0 0 84 56"><g filter="url(#rk${(i + r) % 3 + 1})"><rect x="3" y="3" width="78" height="50" rx="8" fill="${fill}" stroke="currentColor" stroke-width="${g.max === m.id ? 4 : 1.8}"/></g></svg>`;
    }).join('');
    return `<div class="mx-row" style="top:${top}px">${frame(330, 70, 'gf', 2, (r % 3) + 1)}
      <div class="gname">${g.en}</div><div class="gsub">${L(g.dev || '')}</div>
      ${cells}
      ${frame(658, 70, 'pf', 2, (r + 1) % 3 + 1)}
      <div class="ptxt" style="left:1150px;width:658px"><b class="one">${MODELS.find((m) => m.id === g.max).s}</b>${L(g.maxPain)}</div>
    </div>`;
  }).join('');
  const box = (fill, sw) => `<svg viewBox="0 0 30 22"><rect x="2" y="2" width="26" height="18" rx="4" fill="${fill}" stroke="currentColor" stroke-width="${sw}"/></svg>`;
  const leg = `<div class="legend"><i>${box('url(#dots)', 1.6)}轻微</i><i>${box('url(#hatch)', 1.6)}明显</i><i>${box('url(#hatch2)', 1.6)}严重</i><i>${box('none', 4)}该作最痛</i></div>`;
  const body = `<div class="outer">${frame(W, H, 'of', 3, 3)}
    ${header(`${icon('grid', 'gico')}<div><div class="ttl">10 款 × 9 模型</div><div class="sub">全景矩阵 · 每格＝该模型下的痛点烈度（设计推断）· 右侧＝该作最痛的一处</div></div>`, '全景矩阵', 'MATRIX', '')}
    <div class="mx"><div class="mx-h">${heads}<div class="lab" style="left:16px">游戏 / 发行商</div><div class="lab" style="left:1166px">最痛处</div></div>${rows}</div>
    <div class="ft"><div class="ft-l">${leg}</div><div class="ft-r">烈度由 9 模型逐项诊断得出，依据见各游戏诊断板</div></div>
  </div>`;
  return page(body, light);
}

// 共性板：8 个跨游戏痛点原型 × 解法（4×2）
function commonBoard(items, light) {
  const cards = items.map((it, i) => `<div class="cm-card r${i % 3}" style="left:${56 + (i % 4) * 456}px;top:${176 + Math.floor(i / 4) * 396}px">
      ${frame(440, 384, 'cf', 2.2, (i % 3) + 1)}
      <div class="cm-h"><span class="cm-num">${String(i + 1).padStart(2, '0')}</span><span class="cm-t">${L(it.t)}</span><span class="cm-en">${L(it.en)}</span></div>
      <div class="cm-g">${it.games.map((g) => `<span>${L(g)}</span>`).join('')}</div>
      <p class="why"><b class="lb">根因</b>${L(it.why)}</p>
      <p class="how"><b class="lb a">解法</b>${L(it.how)}</p>
      <p class="best"><b>标杆</b>${L(it.best)}</p>
    </div>`).join('');
  const body = `<div class="outer">${frame(W, H, 'of', 3, 3)}
    ${header(`${icon('star', 'gico')}<div><div class="ttl">共性痛点 × 解法</div><div class="sub">跨 10 款游戏提炼的 8 个痛点原型 · 哪些作都有 · 机制根因 · 通用解法 · 已有标杆</div></div>`, '共性提炼', 'PATTERNS', '')}
    ${cards}
    <div class="ft"><div class="ft-l"><b>读法</b><span class="tag">先看原型是否命中自家产品</span><span class="tag">再拆机制根因</span><span class="tag">最后抄标杆做法</span></div><div class="ft-r">标杆＝该作公开可见的设计，不代表其数据表现已被核实</div></div>
  </div>`;
  return page(body, light);
}

module.exports = { MODELS, GAMES, ICONS, icon, frame, sevDots, page, diagBoard, fixBoard, matrixBoard, commonBoard };
