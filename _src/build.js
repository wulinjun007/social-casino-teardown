#!/usr/bin/env node
// 休闲博彩拆解站 · 生成器：数据 JSON + 渲染库 → 静态页面（仓库根目录即站点根目录）
// 用法：node _src/build.js（只读仓库内 data/，输出到仓库根目录）
const fs = require('fs'), path = require('path');
const SRC = __dirname, OUT = path.resolve(SRC, '..');
const L = require('./lib/lib.js');
const { REN } = require('./lib/tl.js');
const { DECKS } = require('./lib/deck.js');
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const IDS = L.GAMES.map((g) => g.id), M = L.MODELS;
const D = {}, X = {}, IT = {};
const STORE = fs.readdirSync(`${OUT}/data/store`).filter((f) => /^itunes-lookup-.*\.json$/.test(f)).sort().pop();
const ITALL = STORE ? J(`${OUT}/data/store/${STORE}`) : {};
IDS.forEach((id) => { D[id] = J(`${OUT}/data/9model/${id}.json`); X[id] = J(`${OUT}/data/dims/${id}.json`); IT[id] = ITALL[id] || {}; });
const COMMON = J(`${OUT}/data/9model/common.json`);
const ED = J(`${SRC}/site-data.json`);

// ---------- 统计（全部由数据现算，不手填） ----------
const tot = {}, s3 = {}, top = {};
M.forEach((m) => { tot[m.id] = 0; s3[m.id] = 0; top[m.id] = 0; });
IDS.forEach((id) => M.forEach((m) => {
  const c = D[id].cells[m.id]; tot[m.id] += c.sev; if (c.sev === 3) s3[m.id]++; if (D[id].top3.some((t) => t.id === m.id)) top[m.id]++;
}));
const EVC = { 核实: 0, 推演: 0, 示意: 0, 结论: 0 };
IDS.forEach((id) => Object.values(X[id].dims).forEach((v) => { EVC[v.ev] = (EVC[v.ev] || 0) + 1; }));
const EVSUM = Object.values(EVC).reduce((a, b) => a + b, 0);
const RATING = IDS.reduce((s, id) => s + (IT[id].userRatingCount || 0), 0);
const SLOT = ['slotomania', 'lightning', 'cashfrenzy', 'lotsa', 'hof', 'jackpotmaster'];

// ---------- 小工具 ----------
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => Number(n).toLocaleString('en-US');
const wan = (n) => (n >= 1e8 ? (n / 1e8).toFixed(2) + ' 亿' : (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + ' 万');
const pad = (n) => String(n).padStart(2, '0');
const EVCLS = { 核实: 'ev-fact', 推演: 'ev-infer', 示意: 'ev-mock', 结论: 'ev-concl' };
const ev = (k) => `<span class="ev ${EVCLS[k] || 'ev-infer'}">${esc(k)}</span>`;
const sev = (n, label) => `<span class="sev" data-s="${n}" role="img" aria-label="烈度${['一', '二', '三'][n - 1]}级"><i></i><i></i><i></i></span>` + (label ? `<span class="sev-lv">${['一级', '二级', '三级'][n - 1]}</span>` : '');
const gname = (id) => L.GAMES[IDS.indexOf(id)].cn;
const nn = (id) => pad(IDS.indexOf(id) + 1);
function ico(name, cls) {
  return `<svg class="${cls || 'ico'}" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${L.ICONS[name] || ''}</g></svg>`;
}
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const PATTERNS = (() => { // 只取 lib.js 里的四个图案定义，不取手绘滤镜
  const src = fs.readFileSync(`${SRC}/lib/lib.js`, 'utf8');
  return (src.match(/<pattern [\s\S]*?<\/pattern>/g) || []).join('');
})();
const HAS_VIDEO = fs.existsSync(`${OUT}/assets/hero.mp4`);
const HAS_POSTER = fs.existsSync(`${OUT}/assets/hero-poster.jpg`);

// 主题感知的图片：默认墨色，脚本按主题切换 src
function tw(l, d, w, h, alt, extra) {
  return `<img src="${d}" data-l="${l}" data-d="${d}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"${extra ? ' ' + extra : ''}>`;
}

// ---------- 口语化：把黑话换成说法（只动文案，不动数据文件） ----------
const JARGON = [
  ['核心抓手', '核心入手点'], ['抓手', '入手点'], ['做到极致', '做得很顺'], ['换卡生态', '换卡环境'], ['全链路', '整条链路'],
  // 2026-12-14 对照 ASA 裁定原文后的修正（数据文件未改，看板图里仍是旧句）
  ['广告承诺「10 转内中 10 万亿」，实际极难命中，英国 ASA 已裁定误导；落差让玩家觉得被操控。',
   '买量广告承诺「10 转内中 10 万亿」，实际极难命中。英国 ASA 在 2024 年 9 月裁定这条广告误导，理由是它暗示能赢取并提现真钱，而不是审查中奖难度。落差让玩家觉得被操控。'],
  ['英国 ASA 已裁定广告误导，口碑反噬是运营的最大风险。', '其中一条广告已被英国 ASA 裁定误导（暗示可提现真钱），口碑反噬是运营的最大风险。'],
  ['破产等待长到被集体诉讼和解条款点名要缩短。', '破产等待长到和解条款专门要求缩短（据 Settlement Insight 整理）。'],
  ['破产后的等待时间很长，和解协议都专门要求缩短；', '破产后的等待时间很长，据二手来源，和解协议专门要求缩短；'],
  ['Cash Frenzy 的诉讼和解条款已把「缩短破产等待」列为整改项。', '据 Settlement Insight 整理，Cash Frenzy 所涉和解的非现金条款里包含「缩短破产等待」。'],
  ['英国 ASA 的两份广告裁决；Zeroo Gravity 与 SpinX 的和解记录；', '英国 ASA 的两份广告裁决；Zeroo Gravity 的和解官网。SpinX 的和解只找到二手整理（Settlement Insight），相关句子已按二手来源标注；'],
];
const humanize = (html) => JARGON.reduce((s, w) => s.split(w[0]).join(w[1]), html);

// ---------- 页面外壳 ----------
const NAV = [['index.html#games', '10 款游戏', 'games'], ['compare.html', '横向对照', 'compare'], ['method.html', '方法与来源', 'method'], ['verify.html', '怎么验证', 'verify']];
const SEGICON = {
  auto: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  light: '<circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  dark: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};
const FAVI = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23ff6a48'/%3E%3Ctext x='32' y='46' font-size='38' text-anchor='middle' fill='%231a0c08' font-family='sans-serif' font-weight='700'%3E拆%3C/text%3E%3C/svg%3E";
function shell(o) {
  const r = o.rel || '';
  const nav = `<header class="nav"><div class="wrap"><a class="brand" href="${r}index.html"><span class="seal" aria-hidden="true">拆</span><span class="t">休闲博彩拆解</span></a><nav aria-label="站内导航">${NAV.map((n) => `<a href="${r}${n[0]}"${o.active === n[2] ? ' aria-current="page"' : ''}>${n[1]}</a>`).join('')}</nav>
<div class="seg" role="radiogroup" aria-label="主题"><span class="thumb" aria-hidden="true" style="transform:translateX(68px)"></span>${['auto', 'light', 'dark'].map((k, i) => `<button type="button" role="radio" aria-checked="${i === 2}" data-mode="${k}" aria-label="${['跟随系统', '浅色主题', '深色主题'][i]}" title="${['跟随系统', '浅色', '深色'][i]}"><svg viewBox="0 0 24 24" aria-hidden="true">${SEGICON[k]}</svg></button>`).join('')}</div></div></header>`;
  const foot = `<footer class="foot"><div class="wrap"><div class="row"><span>休闲博彩拆解 · 第三版 · ${ED.updated} · 作者 <a href="https://github.com/wulinjun007">@wulinjun007</a>（AI 辅助）</span><span><a href="${r}method.html">方法与来源</a> · <a href="${r}verify.html">怎么验证</a> · <a href="https://github.com/wulinjun007/social-casino-teardown">GitHub</a></span></div>
<p>独立研究，与各发行商无关。游戏名称与图标归各自权利人所有，这里只用来指认对象。机制描述来自公开资料，烈度与改法是我的推断；每一格都标了证据等级，示意格没有一手数据。</p></div></footer>`;
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${PATTERNS}</defs></svg>`;
  const lb = o.lightbox ? `<dialog class="lightbox" aria-label="看板大图"><img alt=""><div class="cap"></div><button class="x" type="button" aria-label="关闭">✕</button></dialog>` : '';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${r}assets/og.jpg">
<meta name="color-scheme" content="dark light">
<link rel="icon" href="${FAVI}">
<link rel="stylesheet" href="${r}assets/style.css">
<script>try{var t=localStorage.getItem('sct-theme')||'dark';if(t==='auto')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','dark')}document.documentElement.classList.add('js')</script>
<script src="${r}assets/app.js" defer></script>
</head>
<body>
${nav}
<main>
${o.body}
</main>
${foot}
${defs}
${lb}
</body>
</html>
`;
}
const W = (inner) => `<div class="wrap">${inner}</div>`;

// ---------- 可复用部件 ----------
function bars() {
  const w = 560, rowH = 34, h = rowH * M.length + 6, max = 30, x0 = 96, bw = w - x0 - 56;
  const order = M.slice().sort((a, b) => tot[b.id] - tot[a.id]);
  return `<svg class="bars" viewBox="0 0 ${w} ${h}" role="img" aria-label="九个模型的痛点烈度总分，满分 30。可变比率 28 分最高，持续动机 16 分最低">${order.map((m, i) => { const y = i * rowH + 8; return `<text class="lab" x="0" y="${y + 17}">${esc(m.cn)}</text><rect class="base" x="${x0}" y="${y + 5}" width="${bw}" height="16" rx="8"/><rect class="bar${m.id === 'vr' ? ' top' : ''}" x="${x0}" y="${y + 5}" width="${(bw * tot[m.id] / max).toFixed(1)}" height="16" rx="8"/><text class="val num" x="${w}" y="${y + 19}" text-anchor="end">${tot[m.id]}</text>`; }).join('')}</svg>`;
}
function matrix(id) {
  const hotCol = Object.keys(tot).sort((a, b) => tot[b] - tot[a])[0];
  return `<div class="mx-grid"><div class="mx"><table id="${id}"><caption class="sr">十款游戏在九个模型上的痛点烈度，一级到三级</caption><thead><tr><th scope="col" class="row">游戏</th>${M.map((m) => `<th scope="col" class="col${m.id === hotCol ? ' hotcol' : ''}">${esc(m.s)}</th>`).join('')}</tr></thead><tbody>
${IDS.map((g) => `<tr><th scope="row" class="row"><a href="${rel}games/${g}.html#models">${esc(gname(g))}</a></th>${M.map((m) => { const c = D[g].cells[m.id], hot = D[g].top3.some((t) => t.id === m.id); return `<td><button type="button" class="cell${hot ? ' top' : ''}" data-s="${c.sev}" data-g="${g}" data-m="${m.id}" aria-pressed="false" aria-label="${esc(gname(g))} · ${esc(m.cn)} · ${['一级', '二级', '三级'][c.sev - 1]}${hot ? '，前三大痛点' : ''}"></button></td>`; }).join('')}</tr>`).join('\n')}
</tbody></table></div>
<div class="mx-d" id="mxdetail" aria-live="polite"></div></div>
<div class="mx-key"><span><i class="k"></i>一级</span><span><i class="k k2"></i>二级</span><span><i class="k k3"></i>三级</span><span><i class="kt"></i>该游戏的前三大痛点</span><span>点任意一格看现状与改法</span></div>
<script type="application/json" id="mxdata">${JSON.stringify(Object.fromEntries(IDS.flatMap((g) => M.map((m) => [`${g}/${m.id}`, { g: gname(g), m: m.cn, s: D[g].cells[m.id].sev, top: D[g].top3.some((t) => t.id === m.id), now: D[g].cells[m.id].now, pain: D[g].cells[m.id].pain, dir: D[g].cells[m.id].dir, href: `${rel}games/${g}.html#models` }])))).replace(/</g, '\\u003c')}</script>`;
}
let rel = '';
function archetypes(full) {
  return `<div class="arch">${COMMON.map((a, i) => `<article${full ? '' : ''}><div class="en num">${pad(i + 1)} · ${esc(a.en)}</div><h3>${esc(a.t)}</h3><p><b>为什么是坑：</b>${esc(a.why)}</p><p><b>怎么改：</b>${esc(a.how)}</p>${full ? `<p><b>做得相对好的：</b>${esc(a.best)}</p>` : ''}<div class="gs">${a.games.map((g) => `<span>${esc(g)}</span>`).join('')}</div></article>`).join('')}</div>`;
}
function srcList(id) {
  const it = IT[id], list = [];
  if (it.trackViewUrl) list.push({ k: '商店', t: 'App Store 美区商店页', u: it.trackViewUrl, s: 'seller · 评分 · 版本历史' });
  if (it.sellerUrl) list.push({ k: '官方', t: '发行商官网（商店登记）', u: it.sellerUrl });
  const seen = new Set(list.map((s) => s.u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')));
  (ED.sources[id] || []).forEach((s) => { const k = s.u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); if (!seen.has(k)) { seen.add(k); list.push(s); } });
  return `<div class="srcs">${list.map((s) => `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer"><span class="k">${esc(s.k)}</span><span class="t"><b>${esc(s.t)}</b><span>${esc(s.u.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span></span></a>`).join('')}</div>`;
}
function evbar(c) {
  const t = Object.values(c).reduce((a, b) => a + b, 0);
  return `<div class="evbar" role="img" aria-label="${Object.entries(c).map(([k, v]) => `${k} ${v} 格`).join('，')}">${Object.entries(c).map(([k, v]) => `<i class="e-${EVCLS[k].slice(3)}" style="width:${(v / t * 100).toFixed(2)}%"></i>`).join('')}</div><div class="evleg">${Object.entries(c).map(([k, v]) => `<span>${ev(k)} <b class="num">${v}</b> 格</span>`).join('')}</div>`;
}

// ---------- 首页 ----------
function home() {
  rel = '';
  const slotRows = SLOT.map((g) => `<li><span>${esc(gname(g))}</span>${sev(D[g].cells.fogg.sev)}</li>`).join('');
  const wheelRows = IDS.filter((g) => !SLOT.includes(g)).map((g) => `<li><span>${esc(gname(g))}</span>${sev(D[g].cells.fogg.sev)}</li>`).join('');
  const ends = IDS.map((g) => { const s = D[g].cells.peak.now; const m = s.match(/终＝(.+)$/); return `<tr><td><a href="games/${g}.html#models">${esc(gname(g))}</a></td><td class="w">${esc(m ? m[1] : s)}</td></tr>`; }).join('');
  const stats = [
    [IDS.length, '', '款游戏', '转盘、骰子、老虎机三类都有'],
    [EVSUM, '', '个判断', `核实 ${EVC['核实']} · 推演 ${EVC['推演']} · 示意 ${EVC['示意']} · 结论 ${EVC['结论']}`],
    [EVC['核实'], '', '个可核实', '有公开机制或监管记录可对照'],
    [Math.round(RATING / 1e4), '', '万条美区评分', '10 款合计，App Store，' + ED.retrieved],
  ];
  const video = `<figure class="rv"><div class="stage">${HAS_VIDEO ? `<video autoplay muted loop playsinline preload="auto" width="1280" height="720" poster="${HAS_POSTER ? 'assets/hero-poster.jpg' : ''}" aria-label="十款游戏在九个模型上的痛点烈度动画"><source src="assets/hero.webm" type="video/webm"><source src="assets/hero.mp4" type="video/mp4"></video>` : (HAS_POSTER ? '<img src="assets/hero-poster.jpg" width="1280" height="720" alt="">' : '')}</div><figcaption class="small stage-cap">一段 10 秒的循环：10 × 9 的烈度矩阵逐行出现，最后停在可变比率一列。数据与下面的可点矩阵相同。</figcaption></figure>`;
  const body = `
<section class="hero">${W(`<p class="kicker">独立拆解 · 第三版 · ${ED.updated}</p>
<h1>随机奖励是这类游戏的引擎，<br class="w">也是它最重的那个痛点</h1>
<p class="lede">我用 9 个体验模型和 42 个产品维度拆了 10 款欧美头部的休闲博彩游戏，一共 ${EVSUM} 个判断。每一格都标了证据等级：${EVC['核实']} 格有公开机制可以核实，${EVC['推演']} 格是我做的结构推断，${EVC['示意']} 格拿不到一手数据，只能算示意。</p>
<div class="actions"><a class="btn" href="#games">从一款游戏看起</a><a class="btn ghost" href="compare.html">把 10 款放在一起看</a></div>
${video}
<dl class="stats rv">${stats.map((s) => `<div><dd><span class="num" data-n="${s[0]}">${fmt(s[0])}</span><small>${s[2]}</small></dd><dt>${esc(s[3])}</dt></div>`).join('')}</dl>`)}</section>

<section class="sec" id="findings">${W(`<div class="sec-head rv"><div><p class="kicker">三个横切结论</p><h2>先看这三条，再进单款</h2></div><p class="sub">三条都从 430 个判断里数出来，数的是我自己标的烈度，属于推演。点进每条下面的链接能看到原始判断。</p></div>
<article class="finding rv"><div class="n num">01</div><div class="txt"><h3>可变比率拿了 28 分，满分 30</h3><div class="ev"><span class="tag acc">8 / 10 款三级</span><span class="tag">8 / 10 款列入前三大</span>${ev('推演')}</div><p>10 款里有 8 款把「<strong>随机奖励</strong>」标成三级痛点，同样是 8 款把它列进前三大。玩家连着几十转落空之后，读到的不是概率，是「被操控」。MONOPOLY GO! 的 13 连 Shutdown、Top Tycoon 的「200 转没有奖励」，都落在这一格。</p><p>我的判断：这类落差多半不是概率值的问题，缺的是让落空可预期——保底、看得见的进度、下一档还差多远。</p></div>
<div class="fig">${bars()}</div></article>
<article class="finding rv"><div class="n num">02</div><div class="txt"><h3>三级的弹窗痛点，四个都在老虎机里</h3><div class="ev"><span class="tag acc">福格行为</span><span class="tag">4 款三级</span>${ev('推演')}</div><p>福格行为上是三级痛点的四款——<strong>Slotomania、House of Fun、Cash Frenzy、Lotsa Slots</strong>——全是老虎机。四款转盘、骰子类最高只有二级。我的推断：老虎机的转轴本身不带进度，空档只能靠促销和活动来填，弹窗于是成了默认的填充物。</p></div>
<div class="fig fogglist"><div class="fg"><span class="small">老虎机</span><ul>${slotRows}</ul></div><div class="fg"><span class="small">转盘 · 骰子</span><ul>${wheelRows}</ul></div></div></article>
<article class="finding rv"><div class="n num">03</div><div class="txt"><h3>8 款的会话终点，是资源耗尽</h3><div class="ev"><span class="tag acc">峰终定律</span><span class="tag">25 / 30 分</span>${ev('推演')}</div><p>峰终定律这一格里，10 款有 8 款的「终」写的是余额、骰子或体力耗尽。耗尽是付费意愿最高的一刻，所以没人愿意在它前面放东西。10 款里我给的方向是同一个：<strong>先结算今天的收获，再给一条免费路，商店排第三。</strong></p></div>
<div class="fig tbl-wrap"><table class="tbl ends"><thead><tr><th scope="col">游戏</th><th scope="col">会话的「终」</th></tr></thead><tbody>${ends}</tbody></table></div></article>`)}</section>

<section class="sec" id="matrix">${W(`<div class="sec-head rv"><div><p class="kicker">10 × 9</p><h2>哪款在哪一格最重</h2></div><p class="sub">行是游戏，列是模型。点任意一格，下面会显示那一格的现状、痛点和改法。</p></div>${matrix('mx-home')}`)}</section>

<section class="sec" id="games">${W(`<div class="sec-head rv"><div><p class="kicker">10 款游戏</p><h2>每一款一页</h2></div><p class="sub">评分与版本来自 App Store 美区，${ED.retrieved} 查询。右侧九个点对应九个模型，红是三级、白是二级、空心是一级。</p></div>
<div class="glist">${IDS.map((g, i) => { const d = D[g], it = IT[g]; return `<a class="grow rv" href="games/${g}.html" style="--i:${i % 5}"><span class="i num">${pad(i + 1)}</span><span class="ic"><img src="assets/icons/${g}.png" width="48" height="48" alt="" loading="lazy"></span><span><h3>${esc(gname(g))}</h3><p class="v">${esc(d.verdict)}</p></span><span class="m"><span class="sevstrip" role="img" aria-label="九个模型的烈度：${M.map((m) => m.s + ['一级', '二级', '三级'][d.cells[m.id].sev - 1]).join('，')}">${M.map((m) => `<i data-s="${d.cells[m.id].sev}"></i>`).join('')}</span><span class="num">${it.averageUserRating ? '★ ' + it.averageUserRating.toFixed(2) + ' · ' + wan(it.userRatingCount || 0) : ''}<br>${esc(d.dev)}</span></span></a>`; }).join('')}</div>`)}</section>

<section class="sec" id="common">${W(`<div class="sec-head rv"><div><p class="kicker">八个原型</p><h2>反复出现的坑，跨游戏看</h2></div><p class="sub">同一类问题在四到五款里都出现过。每一款游戏页只讲它自己，这一节讲它们共用的部分。</p></div>${archetypes(false)}<p class="mt-32"><a class="btn ghost" href="compare.html">看八个原型的完整改法与整版看板</a></p>`)}</section>

<section class="sec" id="how">${W(`<div class="sec-head rv"><div><p class="kicker">怎么读</p><h2>三步，十分钟能读完重点</h2></div></div><ol class="steps rv">
<li><div><h3>先读每款的一句话结论</h3><p>游戏页最上面那句。它回答的是「这款游戏的结构是什么、最该先改哪一件事」。</p></div></li>
<li><div><h3>再点最红的那个模型</h3><p>九个模型里烈度最高的那一个，默认已经替你选好。每格都分现状、痛点、方向，下面还收着具体的机制、交互和指标。</p></div></li>
<li><div><h3>最后看整版看板</h3><p>每款 8 张 1920×1080 的手绘看板，按产品、系统、运营、交互四个岗位排。想核对我的依据，去「方法与来源」。</p></div></li>
</ol><p class="mt-48"><a class="btn" href="method.html">我用了什么数据，哪些没核实</a></p>`)}</section>`;
  return shell({ title: '休闲博彩拆解 · 10 款游戏 × 9 个模型 × 42 个维度', desc: '用 9 个体验模型和 42 个产品维度拆 10 款欧美休闲博彩游戏，430 个判断逐格标注证据等级。', body, active: 'games', rel: '' });
}

// ---------- 横向对照 ----------
function compare() {
  rel = '';
  const board = (l, d, t, cap) => `<figure class="board rv"><button type="button" data-zoom data-cap="${esc(cap)}">${tw(`assets/boards/${l}.webp`, `assets/boards/${d}.webp`, 1920, 1080, t)}</button><figcaption><div class="l1"><h4>${esc(t)}</h4></div><div class="l2">${esc(cap)}</div></figcaption></figure>`;
  const body = `
<section class="ghead">${W(`<p class="kicker">横向对照</p><h1 style="font-size:clamp(36px,5.6vw,68px);line-height:1.07;letter-spacing:-.024em;margin-top:16px">把 10 款放在一张表里</h1><p class="lede mt-24">单款页面回答「它是什么」。这一页回答「它们像在哪、差在哪」：九个模型的总分、10 × 9 的矩阵、八个跨游戏的原型，最后是我用来核对这些结论的 20 个思维模型。</p>`)}</section>
<section class="sec" id="totals">${W(`<div class="sec-head rv"><div><p class="kicker">模型总分</p><h2>引擎最重，社交最轻</h2></div><p class="sub">每个模型在 10 款上的烈度合计，满分 30。持续动机只有 16 分：不是这类游戏社交做得好，是玩家对它没有期待。</p></div><div class="two">${bars()}<div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">模型</th><th scope="col">总分</th><th scope="col">三级</th><th scope="col">前三大</th></tr></thead><tbody>${M.slice().sort((a, b) => tot[b.id] - tot[a.id]).map((m) => `<tr${m.id === 'vr' ? ' class="hot"' : ''}><td>${esc(m.cn)}</td><td class="num">${tot[m.id]}</td><td class="num">${s3[m.id]} 款</td><td class="num">${top[m.id]} 款</td></tr>`).join('')}</tbody></table></div></div>`)}</section>
<section class="sec" id="matrix">${W(`<div class="sec-head rv"><div><p class="kicker">10 × 9</p><h2>矩阵</h2></div></div>${matrix('mx-compare')}`)}</section>
<section class="sec" id="common">${W(`<div class="sec-head rv"><div><p class="kicker">八个原型</p><h2>同一类坑，不同的写法</h2></div></div>${archetypes(true)}`)}</section>
<section class="sec" id="boards">${W(`<div class="sec-head rv"><div><p class="kicker">整版看板</p><h2>三张总图</h2></div><p class="sub">1920×1080，手绘风。点开看原图。</p></div><div class="boards">${board('all-matrix-light', 'all-matrix-dark', '全景矩阵', '10 款 × 9 模型的痛点全景，红格为前三大痛点')}${board('all-common-light', 'all-common-dark', '共性痛点与解法', '八个跨游戏原型，各自的代价、改法和相对做得好的一款')}${board('all-tools-light', 'all-tools-dark', '42 维度工具全景地图', '四个岗位、42 个维度分别对应哪张图、哪个模型，什么时候用')}</div>`)}</section>
<section class="sec" id="lenses">${W(`<div class="sec-head rv"><div><p class="kicker">20 个思维模型</p><h2>我拿它们核对这些结论</h2></div><p class="sub">九个模型是用来诊断的，这 20 个是用来挑毛病的：同一个现象换一个镜头看，结论还站不站得住。最后三个是我发现原清单不够用时补的。</p></div><div>${ED.lenses.map((l) => `<div class="lens${l.en2 ? ' extra' : ''} rv"><h3>${esc(l.n)}<small>${esc(l.en)}${l.en2 ? ' · ' + esc(l.en2) : ''}</small></h3><p>${l.say}</p></div>`).join('')}</div>`)}</section>`;
  return shell({ title: '横向对照 · 休闲博彩拆解', desc: '九个模型的总分、10×9 矩阵、八个跨游戏原型，以及用来核对结论的 20 个思维模型。', body, active: 'compare', rel: '', lightbox: true });
}

// ---------- 游戏页 ----------
function loopSVG(id) {
  const lp = ED.loops[id], cx = 380, cy = 170, rx = 236, ry = 92;
  const ang = [18, -54, -126, 162, 90]; // 从右侧起，顺时针，最后落在底部
  const on = (a, ax, ay) => [cx + ax * Math.cos(a * Math.PI / 180), cy + ay * Math.sin(a * Math.PI / 180)];
  const P = lp.steps.map((t, j) => { const q = on(ang[j], rx + 62, ry + 50); return { s: t, x: q[0], y: q[1], end: false }; });
  P.push({ s: lp.end, x: cx, y: cy + ry + 50, end: true });
  const ring = ang.map((a) => on(a, rx, ry));
  const d = 'M' + ring.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L') + ' Z';
  return `<svg viewBox="0 0 760 384" role="img" aria-label="${esc(gname(id))} 的核心循环示意：${esc(lp.steps.join(' → '))} → ${esc(lp.end)}">
<path class="lp-path" d="${d}"/>
<text x="${cx}" y="${cy - 6}" text-anchor="middle" class="lp-s" font-size="12">一次会话</text>
<text x="${cx}" y="${cy + 16}" text-anchor="middle" class="lp-s" font-size="12">机制示意 · 不是实际界面</text>
${P.map((p) => { const w = Math.max(78, p.s.length * 14 + 30); return `<g class="lp-nodeg"><rect class="lp-node${p.end ? ' end' : ''}" x="${(p.x - w / 2).toFixed(1)}" y="${(p.y - 23).toFixed(1)}" width="${w}" height="46" rx="12"/><text class="${p.end ? 'lp-end-t' : 'lp-t'}" x="${p.x.toFixed(1)}" y="${(p.y + 5).toFixed(1)}" text-anchor="middle">${esc(p.s)}</text>${p.end ? `<text class="lp-s" x="${p.x}" y="${p.y + 50}" text-anchor="middle">之后：${esc(lp.next)}</text>` : ''}</g>`; }).join('')}
<circle class="lp-tok" r="6" transform="translate(${ring[0][0].toFixed(1)},${ring[0][1].toFixed(1)})"/>
</svg>`;
}
function game(id, i) {
  rel = '../';
  const d = D[id], x = X[id], it = IT[id], g = L.GAMES[i];
  const cells = d.cells;
  const store = [
    ['美区评分', it.averageUserRating ? `★ ${it.averageUserRating.toFixed(2)} <small class="small">(${fmt(it.userRatingCount)})</small>` : '—'],
    ['当前版本', it.version ? `v${esc(it.version)} <small class="small">${String(it.currentVersionReleaseDate).slice(5, 10)}</small>` : '—'],
    ['首发', it.releaseDate ? String(it.releaseDate).slice(0, 10) : '—'],
    ['安装包', it.fileSizeBytes ? `${Math.round(it.fileSizeBytes / 1048576)} MB` : '—'],
    ['年龄分级', it.contentAdvisoryRating ? esc(it.contentAdvisoryRating) + ' <small class="small">（美区）</small>' : '—'],
    ['商店页', it.trackViewUrl ? `<a href="${esc(it.trackViewUrl)}" target="_blank" rel="noopener noreferrer">App Store ↗</a>` : ''],
  ].filter((s) => s[1]);
  const evc = {}; Object.values(x.dims).forEach((v) => { evc[v.ev] = (evc[v.ev] || 0) + 1; });
  const dimsCount = Object.keys(x.dims).length;
  const board = (l, d2, t, l2, cap) => `<figure class="board rv"><button type="button" data-zoom data-cap="${esc(cap)}" aria-label="放大查看：${esc(t)}">${tw(`../assets/boards/${l}.webp`, `../assets/boards/${d2}.webp`, 1920, 1080, t)}</button><figcaption><div class="l1"><span class="rn num">${nn(id)} · ${esc(t)}</span>${l2}</div><div class="l2">${esc(cap)}</div></figcaption></figure>`;
  const body = `
<section class="ghead">${W(`<a class="back" href="../index.html#games">← 10 款游戏</a>
<div class="gtitle"><span class="ic"><img src="../assets/icons/${id}.png" width="96" height="96" alt=""></span><div><p class="kicker num">${pad(i + 1)} / 10 · ${esc(d.dev)}</p><h1>${esc(g.cn)}</h1><p class="t">${esc(d.type)}</p></div></div>
<dl class="store">${store.map((s) => `<div><dt>${s[0]}</dt><dd class="num">${s[1]}</dd></div>`).join('')}</dl>
${it.releaseNotes ? `<p class="small mt-16">最近一次更新说明（${String(it.currentVersionReleaseDate).slice(0, 10)}）：${esc(clip(it.releaseNotes, 120))}</p>` : ''}`)}</section>

<section class="sec" id="verdict">${W(`<p class="kicker">一句话结论</p><p class="verdict mt-16 rv">${esc(d.verdict)}</p>
<p class="lede mt-32 rv"><span class="small" style="display:block;margin-bottom:6px">策略主线</span>${esc(d.strategy_line)}</p>
<div class="order rv">${d.order.map((o) => `<div><span>${esc(o)}</span><em>第 ${['一', '二', '三', '四'][d.order.indexOf(o)]}步</em></div>`).join('')}</div>`)}</section>

<section class="sec" id="loop">${W(`<div class="sec-head rv"><div><p class="kicker">核心循环</p><h2>钱和进度怎么转一圈</h2></div><p class="sub">四个主要环节取自这款游戏的业务架构（核实），最后一格是我在峰终定律里记下的会话终点（推演）。光点走一圈约 6 秒。</p></div>
<figure class="loop-fig rv">${loopSVG(id)}<figcaption class="small">循环图是我的示意，节点名称来自「业务架构图」那一格的模块。</figcaption></figure>`)}</section>

<section class="sec" id="models">${W(`<div class="sec-head rv"><div><p class="kicker">9 个模型</p><h2>哪里最重，先改哪里</h2></div><p class="sub">默认打开的是烈度最高的「${esc(M.find((m) => m.id === d.max).cn)}」。每一格的烈度和改法都是我的推断。</p></div>
<div class="tabs rv" role="tablist" aria-label="九个模型">${M.map((m, j) => { const c = cells[m.id], hot = d.top3.some((t) => t.id === m.id); return `<button type="button" role="tab" id="tab-${m.id}" aria-controls="panel-${m.id}" aria-selected="${m.id === d.max}" tabindex="${m.id === d.max ? 0 : -1}" data-hot="${hot ? 1 : 0}">${esc(m.s)}<span class="sev" data-s="${c.sev}" aria-hidden="true"><i></i><i></i><i></i></span></button>`; }).join('')}</div>
${M.map((m) => { const c = cells[m.id]; return `<div class="tp rv in" role="tabpanel" id="panel-${m.id}" aria-labelledby="tab-${m.id}" tabindex="0"${m.id === d.max ? '' : ' hidden'}>
<div class="hd">${ico(m.id, 'ico')}<h3>${esc(m.cn)}</h3><span class="en num">${esc(m.en)}</span>${sev(c.sev, true)}${d.top3.some((t) => t.id === m.id) ? '<span class="tag acc">前三大痛点</span>' : ''}${ev('推演')}</div>
<div class="grid3"><div><h4>现状</h4><p>${esc(c.now)}</p></div><div class="pain"><h4>痛点</h4><p>${esc(c.pain)}</p></div><div><h4>方向</h4><p>${esc(c.dir)}</p></div></div>
<details class="fix"><summary>具体改法、交互落点与观察指标</summary><div class="bd"><div><b>机制</b>${esc(c.mech)}</div><div><b>交互</b>${esc(c.ux)}</div><div><b>指标</b>${esc(c.metric)}</div></div></details>
</div>`; }).join('')}`)}</section>

<section class="sec" id="dims">${W(`<div class="sec-head rv"><div><p class="kicker">42 个维度</p><h2>四个岗位各看两张</h2></div><p class="sub">整版看板是手绘风的 1920×1080，每张放 3 到 6 个维度。往下展开是逐维的文字和矢量小图，共 ${dimsCount} 格。</p></div>
<div class="boards">${DECKS.map((dk) => board(`${nn(id)}-${dk.id}-light`, `${nn(id)}-${dk.id}-dark`, dk.label, `<span class="tag">${esc(dk.role)}</span>${x.foot[dk.id].map((f) => `<span class="tag">${esc(f)}</span>`).join('')}`, x.verdicts[dk.id])).join('')}</div>
<h3 class="mt-48" style="font-size:22px">上一版的两张总图</h3><p class="small mt-8">9 个模型的痛点诊断和策略拆解，${ED.updated} 之前的版本。</p>
<div class="boards mt-24">${board(`${nn(id)}-diag-light`, `${nn(id)}-diag-dark`, '痛点诊断', '<span class="tag">9 模型</span>', '九个模型各一格的痛点与机制')}${board(`${nn(id)}-fix-light`, `${nn(id)}-fix-dark`, '策略拆解', '<span class="tag">9 模型</span>', '每一格对应的改法、交互落点与指标')}</div>
<h3 class="mt-48" style="font-size:22px">逐维展开</h3>
${DECKS.map((dk) => `<div class="role-h"><h3>${esc(dk.role)}</h3><span>${esc(dk.label)} · ${esc(dk.en)}</span></div>${dk.cards.map((c) => { const v = x.dims[c.k]; let svg = ''; try { const vw = dk.layout === 'g22' ? 864 : 560, vh = dk.layout === 'g31' ? 474 : dk.layout === 'g22' ? 178 : 176; svg = `<svg class="dchart" viewBox="0 0 ${vw} ${vh}" role="img" aria-label="${esc(c.t)}示意图">${REN[c.k](v.d, vw, vh).replace(/ filter="url\(#[^)]*\)"/g, '')}</svg>`; } catch (e) { svg = `<p class="small">这一格的小图渲染失败：${esc(e.message)}</p>`; } return `<details class="dim"><summary><span class="n num">${esc(c.n)}</span><span class="t">${esc(c.t)}<small>${esc(c.en)} · ${esc(c.use)}</small></span><span class="r">${ev(v.ev)}</span><span class="o">${esc(v.obs)}</span></summary><div class="bd">${svg}<div class="pa"><div class="pain"><b>发现</b>${esc(v.pain)}</div><div><b>建议</b>${esc(v.act)}</div></div></div></details>`; }).join('')}`).join('')}
<div class="mt-32">${evbar(evc)}</div>`)}</section>

<section class="sec" id="sources">${W(`<div class="sec-head rv"><div><p class="kicker">来源</p><h2>这款游戏我看了什么</h2></div><p class="sub">商店数据是 ${ED.retrieved} 从 Apple 的 iTunes 接口取的；其余链接在 ${ED.retrieved} 逐条确认过可达。监管与诉讼记录是一手来源，媒体与攻略是二手来源。</p></div>${srcList(id)}<p class="mt-32"><a class="btn ghost" href="../method.html">全站的证据口径与更正记录</a></p>`)}</section>`;
  return shell({ title: `${g.cn} 拆解 · 9 个模型与 42 个维度`, desc: clip(d.verdict, 90), body, active: 'games', rel: '../', lightbox: true });
}

// ---------- 方法页 ----------
function method() {
  rel = '';
  const rows = IDS.map((id) => { const it = IT[id]; return `<tr><td>${esc(gname(id))}</td><td class="w">${esc(it.sellerName || '')}</td><td class="num">${it.averageUserRating ? it.averageUserRating.toFixed(2) : ''}</td><td class="num">${fmt(it.userRatingCount || 0)}</td><td class="num">v${esc(it.version || '')}<br><span class="small">${String(it.currentVersionReleaseDate || '').slice(0, 10)}</span></td><td class="num">${String(it.releaseDate || '').slice(0, 10)}</td><td>${esc(it.contentAdvisoryRating || '')}</td><td><a href="https://itunes.apple.com/lookup?id=${esc(it.trackId)}&country=us" target="_blank" rel="noopener noreferrer">lookup</a></td></tr>`; }).join('');
  const body = `
<section class="ghead">${W(`<p class="kicker">方法与来源</p><h1 style="font-size:clamp(36px,5.6vw,68px);line-height:1.07;letter-spacing:-.024em;margin-top:16px">哪些是事实，哪些是我的推断</h1><p class="lede mt-24">这一页说清楚三件事：证据怎么分级、数据从哪来、我在过程中改错过什么。不读这一页，前面的结论只能信一半。</p>`)}</section>
<section class="sec" id="evidence">${W(`<div class="sec-head rv"><div><p class="kicker">证据分级</p><h2>${EVSUM} 个判断，${EVC['核实']} 个能核实</h2></div><p class="sub">每个维度格的右上角有一个角标。四种角标的含义如下，数量由 data 目录逐格统计。</p></div>${evbar(EVC)}
<div class="grid3 mt-48" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div>${ev('核实')}<h4 class="mt-8">公开机制</h4><p>规则、系统、版本信息能在商店页、官方帮助中心或监管记录里对上。</p></div><div>${ev('推演')}<h4 class="mt-8">结构推断</h4><p>从公开信息推出结构关系，没有内部数据佐证。九个模型的烈度全部属于这一档。</p></div><div>${ev('示意')}<h4 class="mt-8">相对档位</h4><p>没有一手数据，数值只表示相对高低：RICE 打分、漏斗、奖励分布、概率、热力图、分群、金字塔、甘特。</p></div><div>${ev('结论')}<h4 class="mt-8">一句话结论</h4><p>每款「产品三条铁律」那一格，是前 11 个产品维度的归纳，不是新证据。</p></div></div>`)}</section>
<section class="sec" id="sources">${W(`<div class="sec-head rv"><div><p class="kicker">来源分层</p><h2>三个层级，能用程度不同</h2></div></div>
<div class="grid3" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><h4>一手</h4><p>App Store 的 iTunes 接口（评分、版本、卖家、更新说明）；英国 ASA 的两份广告裁决；Zeroo Gravity 与 SpinX 的和解记录；各游戏的官方帮助中心与服务条款。</p></div><div><h4>二手</h4><p>PocketGamer.biz、GameRefinery、Deconstructor of Fun、Naavik、扬帆出海、白鲸出海等行业媒体。用来定位事实，再回到一手来源核对。</p></div><div><h4>玩家评论</h4><p>App Store 的 RSS 评论、Google Play 页面展示的评论。样本小、以近期为主，只能归纳「出现过什么抱怨」，不能代表比例。</p></div></div>
<p class="mt-32 small">调研简报里共 82 条来源链接，${ED.retrieved} 逐条访问：76 条正常返回，2 条拦截自动访问（AppBrain、MobileGamer.biz），4 条握手失败或拒绝（Crazy Fox FAQ 三条、Facebook 一条）。失效的没有收进这个站。</p>`)}</section>
<section class="sec" id="store">${W(`<div class="sec-head rv"><div><p class="kicker">商店数据</p><h2>10 款，${fmt(RATING)} 条美区评分</h2></div><p class="sub">全部来自 Apple 的公开接口，${ED.retrieved} 查询。任何人点最后一列的链接都能得到同一份数据。</p></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">游戏</th><th scope="col">iOS 卖家</th><th scope="col">评分</th><th scope="col">评分数</th><th scope="col">当前版本</th><th scope="col">首发</th><th scope="col">分级</th><th scope="col">复核</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="mt-24 small">评分是美区、当时点的快照。值得注意的一行是 MONOPOLY GO!：美区分级 9+，内购含骰子包。这一条只是商店登记的事实，怎么解读是读者的事。</p>
<pre><code>curl -s "https://itunes.apple.com/lookup?id=406889139&country=us" | python3 -m json.tool</code></pre>`)}</section>
<section class="sec" id="log">${W(`<div class="sec-head rv"><div><p class="kicker">更正记录</p><h2>我改错过什么</h2></div><p class="sub">每一条都是先写错、后来核实改掉的。留着它们，是因为知道哪里容易错，比只看对的更有用。</p></div>${ED.corrections.map((c) => `<div class="log rv"><time>${esc(c.d)}</time><p>${c.t}</p></div>`).join('')}</div>`)}</section>
<section class="sec" id="limits">${W(`<div class="sec-head rv"><div><p class="kicker">局限</p><h2>我没做的，和做不到的</h2></div></div><ol class="steps">
<li><div><h3>没有内部数据</h3><p>没有留存、付费、概率配置。所有数值格都是相对档位，不是实测。</p></div></li>
<li><div><h3>没有实机录屏</h3><p>做这个站的环境装不了游戏。所有界面描述来自公开截图、帮助中心与评论，没有我自己操作的录屏。要做真正的拆解，这是下一步。</p></div></li>
<li><div><h3>五款只核了身份和主要差评</h3><p>Coin Master、Slotomania、House of Fun、Lightning Link、Jackpot Master 的细规则没有逐一核实。Lightning Link 的 43 格里有 27 格是推演，是资料最弱的一款。</p></div></li>
<li><div><h3>162 张看板没有逐张目检</h3><p>自动排版检查全部通过，我抽看了约 20 张。小概率还有压字或错位。</p></div></li>
</ol>`)}</section>
<section class="sec" id="made">${W(`<div class="sec-head rv"><div><p class="kicker">怎么做的</p><h2>AI 辅助，人定标准</h2></div></div><div class="two">
<div><p>维度框架和评价口径是作者给的：9 个体验模型是他自己的框架，42 个维度是他按四个岗位列的清单。检索、归纳、写格子和出图由 AI 辅助完成，再由作者看结论、定取舍。每一格标了证据等级，更正记录原样保留。</p><p class="mt-16">站点的视觉规则不是凭感觉定的，下面列出每一处取自哪里，都对照过原文。</p></div>
<div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">取自</th><th scope="col">用在哪</th><th scope="col">核对</th></tr></thead><tbody>
<tr><td>Apple Human Interface Guidelines · Typography</td><td class="w">字号档位：正文 17/22，标题一 28/34，大标题 34/41；最小 11</td><td class="w">developer.apple.com 文档数据</td></tr>
<tr><td>Open Props（GitHub）</td><td class="w">缓动曲线 ease-4、ease-out-4、ease-out-3</td><td class="w">仓库 src/props.easing.css</td></tr>
<tr><td>WAI-ARIA Authoring Practices（w3c/aria-practices）</td><td class="w">选项卡的方向键、Home / End、aria-selected、aria-controls</td><td class="w">w3.org 规范页</td></tr>
<tr><td>WCAG 2.2 · 1.4.11 非文本对比度</td><td class="w">焦点环与状态标记按 3:1 做对比</td><td class="w">w3.org 理解文档</td></tr>
</tbody></table></div></div>
<p class="mt-32 small">GitHub 上按 star 检索了设计规范与组件类仓库（检索词 design-system、ui-components、component-library、ui-kit、design-tokens、ui-library 等 7 个 topic，去重后 529 个，${ED.retrieved}）。前 60 名里以 React / Vue 组件库为主，和这个纯静态站直接相关的只有令牌与规范层面的少数几项，所以只取了上面四条，没有硬凑。</p>`)}</section>
<section class="sec" id="reading">${W(`<div class="sec-head rv"><div><p class="kicker">延伸阅读</p><h2>想自己拆，可以从这里开始</h2></div></div>${srcListFromList(ED.readings)}`)}</section>`;
  return shell({ title: '方法与来源 · 休闲博彩拆解', desc: '证据怎么分级、数据从哪来、改错过什么、没做到什么。', body, active: 'method', rel: '' });
}
function srcListFromList(list) {
  return `<div class="srcs">${list.map((s) => `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer"><span class="k">链接</span><span class="t"><b>${esc(s.t)}</b><span>${esc(s.s)}</span></span></a>`).join('')}</div>`;
}

// ---------- 验证页 ----------
function verify() {
  rel = '';
  const body = `
<section class="ghead">${W(`<p class="kicker">最后一页</p><h1 style="font-size:clamp(36px,5.6vw,68px);line-height:1.07;letter-spacing:-.024em;margin-top:16px">这个站值不值得做，怎么验</h1><p class="lede mt-24">做它花了时间，所以得说清楚：它解决谁的问题、怎么知道解决了、数据错了怎么发现。下面五条，每条都给了能真的去做一遍的方法，不是口号。</p>`)}</section>
<section class="sec">${W(`<div class="sec-head rv"><div><p class="kicker">价值</p><h2>它到底对谁有用</h2></div></div>
<article class="finding rv"><div class="n num">01</div><div><h3>假设：能在面试或评审里当证据用</h3><div class="ev"><span class="tag acc">价值假设 A</span></div></div><div class="txt"><p><strong>验证：</strong>把链接发给 3 位做过社交博彩或座舱交互的从业者，只问一句：「看完五分钟，你能说出哪一款最该先改哪一件事吗？」3 人里至少 2 人答对，说明首页的三个结论和每款的一句话结论成立。</p><p><strong>不成立时：</strong>说明结论埋得深，回头改首页，不加内容。</p></div></article>
<article class="finding rv"><div class="n num">02</div><div><h3>假设：结论经得起同行挑错</h3><div class="ev"><span class="tag acc">价值假设 B</span></div></div><div class="txt"><p><strong>验证：</strong>请 1 位做过这类产品的策划，在「方法与来源」和任意两款游戏页上，把他认为判断错的格子标出来。错格超过 10%，回到数据重标那一批烈度。</p><p><strong>不成立时：</strong>错的多半是推演格，不是核实格。那就把错的那类从「推演」降为「示意」。</p></div></article>
<article class="finding rv"><div class="n num">03</div><div><h3>假设：比直接看 162 张图更快</h3><div class="ev"><span class="tag acc">必要性</span></div></div><div class="txt"><p><strong>验证：</strong>找 2 个没看过的人。一个人给压缩包，一个人给这个站，问同一个问题：「哪四款的弹窗问题最严重？」记各自用时。用站的人中位用时不到用图的一半，这个站才有必要存在。</p><p><strong>不成立时：</strong>删掉站，只留图。</p></div></article>`)}</section>
<section class="sec">${W(`<div class="sec-head rv"><div><p class="kicker">数据</p><h2>数字错了，怎么发现</h2></div></div>
<article class="finding rv"><div class="n num">04</div><div><h3>商店数据：一条命令复现</h3><div class="ev"><span class="tag acc">可复现</span></div></div><div class="txt"><p>「方法与来源」页的商店表，最后一列每一行都是 iTunes 接口的原始链接。点开得到的评分、版本、卖家，和页面上的不一致，就是页面错了。</p><pre><code>for id in 406889139 1621328561 1574142720 6739124364 586634331 1578212119 1404165333 1356045010 1243005112 447553564; do
  curl -s "https://itunes.apple.com/lookup?id=$id&country=us" | python3 -c "import json,sys;r=json.load(sys.stdin)['results'][0];print(r['trackName'],r['sellerName'],r['averageUserRating'],r['userRatingCount'],r['version'])"
done</code></pre></div></article>
<article class="finding rv"><div class="n num">05</div><div><h3>证据角标：逐格可数</h3><div class="ev"><span class="tag acc">可复现</span></div></div><div class="txt"><p>首页写的「${EVC['核实']} 核实 · ${EVC['推演']} 推演 · ${EVC['示意']} 示意 · ${EVC['结论']} 结论」是从 data/dims 目录的 10 份文件里数出来的，不是手填的。</p><pre><code>python3 - <<'PY'
import json, glob, collections
c = collections.Counter()
for f in glob.glob('data/dims/*.json'):
    for v in json.load(open(f, encoding='utf-8'))['dims'].values():
        c[v['ev']] += 1
print(dict(c))
PY</code></pre></div></article>
<article class="finding rv"><div class="n num">06</div><div><h3>持续有效：每月复查一次</h3><div class="ev"><span class="tag acc">有效期</span></div></div><div class="txt"><p>商店数据每天在变，Top Tycoon 的卖家名就在这两周里换过一次。每月 1 日重跑上面的命令，有差异就更新页面并在更正记录里加一行。三个月没人复查，这个站的商店数据就该标「过期」。</p></div></article>`)}</section>
<section class="sec">${W(`<div class="sec-head rv"><div><p class="kicker">底线</p><h2>什么情况下我会把它下掉</h2></div></div><ol class="steps rv">
<li><div><h3>同行挑出的错格超过 10%</h3><p>先下线对应游戏页，重标后再上。</p></div></li>
<li><div><h3>有人指出某条事实错了</h3><p>在更正记录里公开改，不悄悄改。</p></div></li>
<li><div><h3>它被当成了官方或内部资料</h3><p>页脚的免责声明不够的话，加到每页开头。</p></div></li>
</ol>`)}</section>`;
  return shell({ title: '怎么验证 · 休闲博彩拆解', desc: '这个站的价值假设、数据的复现方法，以及什么情况下应该下线。', body, active: 'verify', rel: '' });
}

// ---------- 写出 ----------
fs.mkdirSync(`${OUT}/games`, { recursive: true });
const put = (f, h) => fs.writeFileSync(`${OUT}/${f}`, humanize(h));
put('index.html', home());
put('compare.html', compare());
IDS.forEach((id, i) => put(`games/${id}.html`, game(id, i)));
put('method.html', method());
put('verify.html', verify());
fs.copyFileSync(`${SRC}/style.css`, `${OUT}/assets/style.css`);
fs.copyFileSync(`${SRC}/app.js`, `${OUT}/assets/app.js`);
console.log(`写出 ${4 + IDS.length} 个页面 · 判断 ${EVSUM}（${Object.entries(EVC).map(([k, v]) => k + ' ' + v).join(' / ')}）· 评分合计 ${fmt(RATING)} · 模型总分 ${M.map((m) => m.s + tot[m.id]).join(' ')}`);
