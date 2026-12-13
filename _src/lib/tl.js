// 42 个维度的手绘风迷你图渲染器。每个渲染器：(d, w, h) => SVG 字符串
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const r = (v) => Math.round(v * 10) / 10;
const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/;
// 估算文本像素宽：中日韩字符按字号，其余按 0.56 倍
function tw(s, size) { let w = 0; for (const ch of String(s)) w += CJK.test(ch) ? size : size * 0.56; return w; }
function wrapW(s, maxW, size) {
  const out = []; let cur = '';
  for (const ch of String(s)) {
    if (tw(cur + ch, size) > maxW && cur && !/[，。、；：）」！？…]/.test(ch)) { out.push(cur); cur = ch; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}
function T(x, y, s, o = {}) {
  const a = Object.assign({ size: 12, anchor: 'start', w: 500, fill: 'currentColor', op: 1, fam: 'WK' }, o);
  const SYM = /[→×›▲▼]/;
  const body = SYM.test(String(s)) ? [...String(s)].map((ch) => (SYM.test(ch) ? `<tspan font-family="BH">${esc(ch)}</tspan>` : esc(ch))).join('') : esc(s);
  return `<text x="${r(x)}" y="${r(y)}" font-family="${a.fam}" font-size="${a.size}" font-weight="${a.w}" fill="${a.fill}" opacity="${a.op}" text-anchor="${a.anchor}">${body}</text>`;
}
const TL = (x, y, arr, lh, o) => arr.map((s, i) => T(x, y + i * lh, s, o)).join('');
const wrapT = (x, y, s, maxW, lh, o) => TL(x, y, wrapW(s, maxW, (o && o.size) || 12), lh, o);
function shape(tag, inner, seed) { return `<g filter="url(#rk${seed})">${tag}${inner}</g>`; }
function R(x, y, w, h, o = {}) {
  const a = Object.assign({ sw: 1.8, fill: 'none', rx: 6, dash: 0, op: 1, seed: 1 }, o);
  return shape(`<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${a.rx}" fill="${a.fill}" stroke="currentColor" stroke-width="${a.sw}"${a.dash ? ` stroke-dasharray="${a.dash}"` : ''} opacity="${a.op}"/>`, '', a.seed);
}
function L(x1, y1, x2, y2, o = {}) {
  const a = Object.assign({ sw: 1.8, dash: 0, seed: 2, op: 1 }, o);
  return shape(`<line x1="${r(x1)}" y1="${r(y1)}" x2="${r(x2)}" y2="${r(y2)}" stroke="currentColor" stroke-width="${a.sw}"${a.dash ? ` stroke-dasharray="${a.dash}"` : ''} opacity="${a.op}"/>`, '', a.seed);
}
function P(d, o = {}) {
  const a = Object.assign({ sw: 1.8, fill: 'none', dash: 0, seed: 3, op: 1 }, o);
  return shape(`<path d="${d}" fill="${a.fill}" stroke="currentColor" stroke-width="${a.sw}"${a.dash ? ` stroke-dasharray="${a.dash}"` : ''} opacity="${a.op}"/>`, '', a.seed);
}
function C(cx, cy, rr, o = {}) {
  const a = Object.assign({ fill: 'currentColor', sw: 1.8, seed: 2 }, o);
  return shape(`<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rr)}" fill="${a.fill}" stroke="currentColor" stroke-width="${a.sw}"/>`, '', a.seed);
}
const HEADP = (x, y, ang, s = 7) => `${r(x)},${r(y)} ${r(x + Math.cos(ang + 2.58) * s)},${r(y + Math.sin(ang + 2.58) * s)} ${r(x + Math.cos(ang - 2.58) * s)},${r(y + Math.sin(ang - 2.58) * s)}`;
const HEAD = (x, y, ang, s = 7) => shape(`<polygon points="${HEADP(x, y, ang, s)}" fill="currentColor"/>`, '', 2);
function AR(x1, y1, x2, y2, o = {}) {
  const ang = Math.atan2(y2 - y1, x2 - x1), s = o.s || 7;
  let out = L(x1, y1, x2 - Math.cos(ang) * s, y2 - Math.sin(ang) * s, o) + HEAD(x2, y2, ang, s);
  if (o.label) { const mx = (x1 + x2) / 2 + (o.lx || 0), my = (y1 + y2) / 2 + (o.ly || 0); out += T(mx, my, o.label, Object.assign({ size: 11, anchor: 'middle' }, o.lo || {})); }
  return out;
}
function star(cx, cy, R1, r1) {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r1 : R1; d += (i ? 'L' : 'M') + r(cx + Math.cos(a) * rr) + ' ' + r(cy + Math.sin(a) * rr); }
  return P(d + 'Z', { fill: 'currentColor', sw: 1, seed: 2 });
}
// 沿方向裁掉两端盒子半宽，得到箭头起止点
function cut(x, y, ang, bw, bh, pad) {
  const horiz = Math.abs(Math.cos(ang)) > 0.6, k = (horiz ? bw : bh) / 2 + pad;
  return [x + Math.cos(ang) * k, y + Math.sin(ang) * k];
}
function screen(x, y, w, h, regions) {
  let s = R(x, y, w, h, { rx: 10, sw: 2, seed: 3 });
  (regions || []).forEach((g, i) => {
    const rx = x + 6 + g.x * (w - 12), ry = y + 6 + g.y * (h - 12), rw = g.w * (w - 12), rh = g.h * (h - 12);
    const fill = g.k === 'btn' ? 'url(#hatch)' : g.k === 'bar' ? 'url(#dotsLight)' : 'none';
    s += R(rx, ry, rw, rh, { rx: 5, sw: 1.3, fill, dash: g.k === 'list' ? '3 3' : 0, seed: (i % 3) + 1 });
    if (g.n) {
      const w0 = tw(g.n, 11.5), maxW = rw - 8, size = w0 > maxW ? Math.max(8.5, 11.5 * maxW / w0) : 11.5;
      s += T(rx + rw / 2, ry + rh / 2 + 4.5, g.n, { size, anchor: 'middle', w: 500 });
    }
  });
  return s;
}

const REN = {};

// ── 产品经理 · 图表 ──
REN.journey = (d, w, h) => {
  const st = d.stages, n = st.length, x0 = 52, x1 = w - 52, yb = 110, mid = 62;
  const X = (i) => x0 + i * (x1 - x0) / (n - 1), Y = (e) => mid - e * 14;
  let s = L(x0 - 34, mid, x1 + 34, mid, { dash: '3 5', sw: 1, op: .45, seed: 1 }) + T(x1 + 42, mid + 4, '基线', { size: 10, anchor: 'end', op: .55 });
  s += P('M' + st.map((p, i) => `${r(X(i))} ${r(Y(p.e))}`).join(' L'), { sw: 2.2, seed: 3 });
  st.forEach((p, i) => {
    const x = X(i), y = Y(p.e);
    s += C(x, y, 4.6, p.e < 0 ? { fill: 'var(--paper)', sw: 1.8 } : {});
    if (p.k && p.n) s += T(x, p.e >= 0 ? y - 11 : y + 20, p.n, { size: 11, anchor: 'middle', w: 500 });
    s += T(x, yb + 19, p.s, { size: 13, anchor: 'middle', w: 500 });
    if (p.t) s += T(x, yb + 36, p.t, { size: 11.5, anchor: 'middle', op: .72 });
  });
  s += L(x0 - 36, yb + 4, x1 + 36, yb + 4, { sw: 1.2, op: .6, seed: 1 }) + T(6, 14, '情绪', { size: 10.5, op: .6 });
  return s;
};
REN.segments = (d, w, h) => {
  const ox = 46, oy = h - 22, tx = w - 10, ty = 12;
  let s = AR(ox, oy, tx, oy, { sw: 1.4, seed: 1 }) + AR(ox, oy, ox, ty, { sw: 1.4, seed: 1 });
  s += T(tx, oy + 15, d.axes[0], { size: 10.5, anchor: 'end', op: .6 }) + T(ox + 6, ty + 4, d.axes[1], { size: 10.5, op: .6 });
  // 确定性布局：y 四舍五入到 0.2 一档决定行（最多 3 行），同档同行，行内按 x 排序，保证气泡与说明字互不压盖
  const bs = d.segs.map((g) => ({ g, x: ox + 54 + g.x * (tx - ox - 118), lvl: Math.max(0, Math.min(2, Math.round(g.y * 2))), r: 17 + (g.r || .7) * 13 }));
  const lvls = [...new Set(bs.map((b) => b.lvl))].sort();
  const laneH = (oy - ty - 16) / Math.max(lvls.length, 1);
  lvls.forEach((lv, li) => {
    const row = bs.filter((b) => b.lvl === lv).sort((p, q) => p.x - q.x);
    const cy = ty + 10 + laneH * (lvls.length - 1 - li) + laneH / 2 - 6;
    const widths = row.map((b) => Math.max(b.r * 2, b.g.d ? tw(b.g.d, 10.5) : 0) + 14), sumW = widths.reduce((a2, b2) => a2 + b2, 0), avail = tx - ox - 10, k = Math.min(1, avail / sumW);
    let xx = ox + 6 + (avail - sumW * k) * Math.min(1, row[0].x / (tx - ox));
    row.forEach((b, i) => { const wdt = widths[i] * k; b.cx = xx + wdt / 2; b.cy = cy; xx += wdt; });
  });
  bs.forEach(({ g, cx, cy, r }) => {
    s += C(cx, cy, r, { fill: 'var(--paper)', sw: 1.8, seed: 3 });
    s += T(cx, cy + 4.5, g.n, { size: 12, anchor: 'middle', w: 500 });
    if (g.d) s += T(cx, cy + r + 14, g.d, { size: 10.5, anchor: 'middle', op: .75 });
  });
  return s;
};
REN.architecture = (d, w, h) => {
  const n = d.layers.length, rh = (h - 4) / n;
  let s = '';
  d.layers.forEach((ly, i) => {
    const y = 2 + i * rh, bh = rh - 8;
    s += R(4, y, 78, bh, { sw: 2.2, rx: 8, seed: (i % 3) + 1 });
    s += T(43, y + bh / 2 + 4.5, ly.n, { size: 12.5, anchor: 'middle', w: 500 });
    const m = ly.m.length, gap = 8, bw = (w - 98 - gap * (m - 1)) / m;
    ly.m.forEach((mm, j) => {
      const x = 94 + j * (bw + gap);
      s += R(x, y, bw, bh, { sw: 1.5, seed: (j % 3) + 1 });
      s += T(x + bw / 2, y + bh / 2 + 5, mm, { size: 12.5, anchor: 'middle' });
    });
  });
  return s;
};
REN.matrix = (d, w, h) => {
  const lx = 116, hh = 22, rows = d.rows.length, cols = d.cols.length, cw = (w - lx) / cols, rh = (h - hh) / rows;
  let s = L(lx, 2, lx, h - 2, { sw: 1.2, seed: 1 });
  d.cols.forEach((c, j) => { s += T(lx + cw * (j + .5), 15, c, { size: 12, anchor: 'middle', w: 500 }); s += L(lx + cw * j, hh - 3, lx + cw * (j + 1), hh - 3, { sw: 1.2, seed: 1 }); });
  d.rows.forEach((rw, i) => {
    const y = hh + i * rh, cy = y + rh / 2;
    s += T(8, cy + 4.5, rw.n, { size: 12 });
    if (i) s += L(4, y, w - 4, y, { sw: 1, op: .45, seed: 1 });
    [...rw.c].forEach((ch, j) => {
      const x = lx + cw * (j + .5);
      if (ch === '●') s += C(x, cy, 5.5, {});
      else if (ch === '○') s += C(x, cy, 5.5, { fill: 'var(--paper)', sw: 1.6 });
      else if (ch === '★') s += star(x, cy, 9, 4);
      else s += C(x, cy, 2, { op: .4 });
    });
  });
  return s;
};
REN.quadrant = (d, w, h) => {
  const x0 = 46, y0 = 20, x1 = w - 8, y1 = h - 24, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  let s = R(x0, y0, x1 - x0, y1 - y0, { sw: 1.6, seed: 1 });
  s += L(mx, y0, mx, y1, { dash: '4 5', sw: 1.2, op: .7, seed: 2 }) + L(x0, my, x1, my, { dash: '4 5', sw: 1.2, op: .7, seed: 2 });
  s += T(x0 + 6, my - 6, '重要不紧急', { size: 10.5, op: .5 }) + T(x1 - 6, my - 6, '重要且紧急', { size: 10.5, anchor: 'end', op: .5 });
  s += T(x1 - 6, y1 - 6, '紧急不重要', { size: 10.5, anchor: 'end', op: .5 }) + T(x0 + 6, y1 - 6, '不重要不紧急', { size: 10.5, op: .5 });
  s += T(x1, y1 + 16, '紧急度 →', { size: 10.5, anchor: 'end', op: .6 }) + T(x0 + 4, y0 - 7, '重要度 ↑', { size: 10.5, op: .6 });
  // 标签防重叠：按 y 聚类，同一行内若横向重叠则逐个下移一行
  const its = d.items.map((it) => ({ n: it.n, x: x0 + it.x * (x1 - x0), y: y1 - it.y * (y1 - y0) })).sort((p, q) => p.y - q.y || p.x - q.x);
  const lh = 17, placed = [];
  its.forEach((it) => {
    const wdt = tw(it.n, 11.5) + 12;
    let flip = it.x + wdt > x1 - 4, left = flip ? it.x - wdt : it.x;
    let yy = it.y, tries = 0;
    while (tries++ < 12 && placed.some((q) => Math.abs(q.y - yy) < lh && left < q.right && q.left < left + wdt)) { yy = Math.min(...placed.filter((q) => Math.abs(q.y - yy) < lh && left < q.right && q.left < left + wdt).map((q) => q.y)) + lh; }
    placed.push({ y: yy, left, right: left + wdt });
    s += C(it.x, it.y, 3.2, {}) + T(flip ? it.x - 7 : it.x + 7, yy + 4, it.n, { size: 11.5, w: 500, anchor: flip ? 'end' : 'start' });
  });
  return s;
};
REN.gantt = (d, w, h) => {
  const lx = 108, cw = (w - lx - 6) / d.weeks.length, ty = 20, rh = (h - ty) / d.tasks.length;
  let s = '';
  d.weeks.forEach((wk, j) => { s += T(lx + cw * (j + .5), 13, wk, { size: 11, anchor: 'middle', op: .7, fam: 'BH' }); if (j) s += L(lx + cw * j, ty - 5, lx + cw * j, h - 2, { dash: '2 5', sw: 1, op: .5, seed: 1 }); });
  s += L(lx, ty - 5, w - 6, ty - 5, { sw: 1.2, seed: 1 });
  d.tasks.forEach((t, i) => {
    const y = ty + i * rh;
    s += T(6, y + rh / 2 + 4.5, t.n, { size: 12 });
    s += R(lx + t.s * cw + 2, y + rh / 2 - 9, t.d * cw - 4, 18, { fill: 'url(#hatch)', sw: 1.5, rx: 4, seed: (i % 3) + 1 });
  });
  return s;
};

// ── 产品经理 · 模型 ──
REN.rice = (d, w, h) => {
  const rows = d.rows, n = rows.length, hy = 20, rh = (h - hy) / n, cx = [8, 212, 252, 292, 332, 372, 430];
  const heads = ['需求', '覆盖', '影响', '信心', '工作', '得分'];
  let s = heads.map((hd, j) => T(cx[j], 14, hd, { size: 11, op: .6 })).join('') + L(4, hy - 4, w - 4, hy - 4, { sw: 1.2, seed: 1 });
  const es = rows.map((x) => x.R * x.I * x.C / x.E), mx = Math.max(...es);
  rows.forEach((x, i) => {
    const y = hy + i * rh, e = es[i], cy = y + rh / 2 + 4.5;
    s += T(cx[0], cy, x.n, { size: 12.5, w: 500 });
    [x.R, x.I, x.C, x.E].forEach((v, j) => { s += T(cx[j + 1], cy, v, { size: 12.5 }); });
    s += T(cx[5], cy, e.toFixed(1), { size: 12.5, w: 500 });
    s += R(cx[6], y + rh / 2 - 7, Math.max(6, (w - cx[6] - 8) * e / mx), 14, { fill: i === 0 ? 'url(#hatch2)' : 'url(#hatch)', sw: 1.3, rx: 3, seed: (i % 3) + 1 });
    if (i) s += L(4, y, w - 4, y, { sw: 1, op: .45, seed: 1 });
  });
  return s;
};
REN.kano = (d, w, h) => {
  const ox = 42, oy = h - 18, tx = w - 8, ty = 12, mx = (ox + tx) / 2, my = (oy + ty) / 2;
  let s = AR(ox, my, tx, my, { sw: 1.3, seed: 1 }) + AR(mx, oy, mx, ty, { sw: 1.3, seed: 1 });
  s += P(`M${r(ox + 16)} ${r(my - 4)} Q${r(mx + 12)} ${r(my - 6)} ${r(tx - 16)} ${r(ty + 6)}`, { sw: 1.5, op: .55, seed: 3 });
  s += L(ox + 18, oy - 8, tx - 18, ty + 14, { dash: '4 4', sw: 1.2, op: .45, seed: 2 });
  s += P(`M${r(ox + 16)} ${r(oy - 6)} Q${r(mx - 10)} ${r(my + 6)} ${r(tx - 16)} ${r(my + 5)}`, { sw: 1.5, op: .55, seed: 3 });
  s += T(tx, my + 14, '实现度 →', { size: 10.5, anchor: 'end', op: .6 }) + T(mx + 7, ty + 9, '满意度 ↑', { size: 10.5, op: .6, fam: 'BH' });
  const g = { excite: [], must: [], should: [], indiff: [] };
  d.items.forEach((it) => (g[it.k] || g.should).push(it.n));
  const blk = (x, y, name, items, fill, mw) => R(x, y, 11, 11, { fill, sw: 1.4, rx: 2, seed: 1 }) + T(x + 16, y + 10, name, { size: 11.5, w: 500 }) + wrapT(x + 16, y + 25, items.join('、'), mw, 14, { size: 10.5, op: .9 });
  s += blk(52, 14, '兴奋型', g.excite, 'url(#hatch2)', 195);
  s += blk(314, 24, '期望型', g.should, 'url(#hatch)', 215);
  s += blk(52, 102, '基础型', g.must, 'none', 195);
  if (g.indiff.length) s += blk(314, 106, '无差异', g.indiff, 'url(#dots)', 215);
  return s;
};
REN.moscow = (d, w, h) => {
  const keys = ['Must', 'Should', 'Could', 'Wont'], fills = ['var(--ink)', 'url(#hatch)', 'url(#dots)', 'none'], cn = ['必须有', '应该有', '可以有', '这期不做'];
  const gap = 8, cw = (w - gap * 3) / 4;
  let s = '';
  keys.forEach((k, i) => {
    const x = i * (cw + gap);
    s += R(x, 2, cw, 30, { fill: fills[i], sw: 1.6, seed: (i % 3) + 1 });
    s += T(x + cw / 2, 16, k, { size: 12.5, anchor: 'middle', w: 500, fam: 'BH', fill: i === 0 ? 'var(--paper)' : 'currentColor' });
    s += T(x + cw / 2, 28, cn[i], { size: 10.5, anchor: 'middle', op: .8, fill: i === 0 ? 'var(--paper)' : 'currentColor' });
    s += R(x, 2, cw, h - 4, { sw: 1.4, seed: (i % 3) + 1, dash: i === 3 ? '5 4' : 0 });
    (d[k] || []).forEach((it, j) => { s += wrapT(x + 10, 52 + j * 22, '· ' + it, cw - 16, 15, { size: 11.5 }); });
  });
  return s;
};
REN.jtbd = (d, w, h) => {
  const n = d.jobs.length, rh = (h - 4) / n, bw = [164, 188, 164], caps = ['当……时', '我想要……', '以便……'];
  let s = '';
  d.jobs.forEach((j, i) => {
    const y = 2 + i * rh, by = y + (i ? 9 : 20), bh = rh - (i ? 11 : 22);
    let x = 4;
    [j.when, j.want, j.so].forEach((txt, k) => {
      s += R(x, by, bw[k], bh, { sw: 1.5, seed: (k % 3) + 1 });
      s += T(x + bw[k] / 2, by + bh / 2 + 4.5, txt, { size: 11.5, anchor: 'middle' });
      if (!i) s += T(x + bw[k] / 2, by - 7, caps[k], { size: 10.5, anchor: 'middle', op: .6 });
      x += bw[k];
      if (k < 2) { s += AR(x + 3, by + bh / 2, x + 13, by + bh / 2, { sw: 1.5, seed: 2 }); x += 16; }
    });
  });
  return s;
};
REN.first = (d, w, h) => {
  const n = d.steps.length, gap = 22, bw = (w - gap * (n - 1)) / n;
  let s = '';
  d.steps.forEach((st, i) => {
    const x = i * (bw + gap);
    s += R(x, 2, bw, 26, { fill: i === n - 1 ? 'url(#hatch)' : 'none', sw: 1.6, seed: (i % 3) + 1 });
    s += T(x + bw / 2, 20, st.t, { size: 12.5, anchor: 'middle', w: 500 });
    s += R(x, 2, bw, h - 4, { sw: 1.4, seed: (i % 3) + 1 });
    s += wrapT(x + 10, 48, st.d, bw - 20, 17, { size: 11.5 });
    if (i < n - 1) s += AR(x + bw + 3, 15, x + bw + gap - 3, 15, { sw: 1.5, seed: 2 });
  });
  return s;
};
REN.recap = (d, w, h) => {
  let s = '';
  const rh = (h - 8) / d.points.length;
  d.points.forEach((p, i) => {
    const y = 4 + i * rh;
    s += T(6, y + rh / 2 + 10, String(i + 1), { size: 30, fam: 'BH', op: .45 });
    s += wrapT(44, y + rh / 2 - (wrapW(p, w - 56, 13).length - 1) * 8 + 5, p, w - 56, 16, { size: 13, w: 500 });
  });
  return s;
};

// ── 系统策划 · 图表 ──
REN.sysflow = (d, w, h) => {
  const cx = w / 2;
  let s = R(cx - 94, 4, 188, 28, { rx: 14, sw: 1.6, seed: 1 }) + T(cx, 22.5, d.start, { size: 12, anchor: 'middle', w: 500 });
  s += AR(cx, 33, cx, 53, { sw: 1.5, seed: 2 });
  const dy = 84, rx = 88, ry = 28;
  s += P(`M${cx} ${dy - ry} L${cx + rx} ${dy} L${cx} ${dy + ry} L${cx - rx} ${dy} Z`, { sw: 1.7, seed: 3 });
  const ls = wrapW(d.decision, rx * 1.55, 11.5);
  s += TL(cx, dy + 4 - (ls.length - 1) * 7.5, ls, 15, { size: 11.5, anchor: 'middle', w: 500 });
  const bw = 248, y2 = h - 42;
  d.branches.forEach((b, i) => {
    const bx = i ? w - bw - 6 : 6, sx = i ? cx + rx : cx - rx, ex = bx + bw / 2;
    s += P(`M${sx} ${dy} L${ex} ${dy} L${ex} ${y2 - 8}`, { sw: 1.5, seed: 2 }) + HEAD(ex, y2 - 2, Math.PI / 2, 6);
    s += T((sx + ex) / 2, dy - 7, b.c, { size: 11, anchor: 'middle', w: 500 });
    s += R(bx, y2, bw, 38, { fill: i ? 'none' : 'url(#dots)', sw: 1.6, seed: (i % 3) + 1 });
    s += T(bx + 12, y2 + 16, b.r, { size: 13, w: 500 }) + T(bx + 12, y2 + 33, '› ' + b.then, { size: 12.5, op: .85, fam: 'BH' });
  });
  return s;
};
REN.state = (d, w, h) => {
  const st = d.states, bw = 130, bh = 38;
  const pos = [[74, 28], [w - 74, 28], [w - 74, h - 28], [74, h - 28]].slice(0, st.length);
  let s = '';
  st.forEach((name, i) => {
    const [cx, cy] = pos[i];
    s += R(cx - bw / 2, cy - bh / 2, bw, bh, { rx: 16, sw: 1.7, seed: (i % 3) + 1, fill: i === 0 ? 'url(#dots)' : 'none' });
    s += T(cx, cy + 4.5, name, { size: 12.5, anchor: 'middle', w: 500 });
  });
  d.trans.forEach((t, k) => {
    const [x1, y1] = pos[t.f], [x2, y2] = pos[t.t], ang = Math.atan2(y2 - y1, x2 - x1);
    const [sx, sy] = cut(x1, y1, ang, bw, bh, 4), [ex, ey] = cut(x2, y2, ang + Math.PI, bw, bh, 4);
    const off = (k % 2 ? 1 : -1) * 7, nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
    s += AR(sx + nx * off, sy + ny * off, ex + nx * off, ey + ny * off, { sw: 1.5, seed: 2 });
    const mx = (sx + ex) / 2 + nx * (off + (Math.abs(nx) > .5 ? 15 : 0)), my = (sy + ey) / 2 + ny * (off + (Math.abs(ny) > .5 ? 15 : 0)) + 4;
    s += T(mx, my, t.l, { size: 11, anchor: 'middle', w: 500 });
  });
  return s;
};
REN.schema = (d, w, h) => {
  let s = '';
  const gap = 42, wid = (w - gap - 8) / d.tables.length, c1 = Math.round(wid * 0.42), c2 = Math.round(wid * 0.61);
  d.tables.forEach((tb, i) => {
    const x = 4 + i * (wid + gap), rows = tb.rows.length, hh = 26, rh = Math.min(26, (h - hh - 4) / rows);
    s += R(x, 2, wid, hh, { fill: 'url(#hatch)', sw: 1.6, seed: (i % 3) + 1 });
    s += T(x + wid / 2, 20, tb.n, { size: 12, anchor: 'middle', w: 500, fam: 'BH' });
    s += R(x, 2, wid, hh + rows * rh + 2, { sw: 1.5, seed: (i % 3) + 1 });
    tb.rows.forEach((rw, j) => {
      const y = hh + 2 + j * rh + rh / 2 + 4;
      if (j) s += L(x, hh + 2 + j * rh, x + wid, hh + 2 + j * rh, { sw: .8, op: .4, seed: 1 });
      s += T(x + 7, y, rw.f, { size: 11, w: 500 }) + T(x + c1, y, rw.t, { size: 10.5, op: .72, fam: 'BH' }) + T(x + c2, y, rw.d, { size: 10.5, op: .88 });
    });
  });
  if (d.tables.length > 1 && d.fk) s += AR(w / 2 - gap / 2 + 2, 15, w / 2 + gap / 2 - 2, 15, { sw: 1.3, dash: '3 3', seed: 2, label: d.fk, ly: -7, lo: { size: 10 } });
  return s;
};
REN.wire = (d, w, h) => screen(4, 6, 336, h - 12, d.regions) + (d.notes || []).map((n, i) => wrapT(354, 22 + i * 32, '· ' + n, w - 360, 15, { size: 12 })).join('');
REN.tree = (d, w, h) => {
  const n = d.branches.length, slot = (h - 4) / n;
  let s = R(4, h / 2 - 20, 84, 40, { fill: 'url(#dots)', sw: 1.6, seed: 2 }) + T(46, h / 2 + 4.5, d.root, { size: 12, anchor: 'middle', w: 500 });
  d.branches.forEach((b, i) => {
    const by = 2 + i * slot, bh = slot - 8, cy = by + bh / 2;
    s += P(`M88 ${h / 2} C120 ${h / 2}, 118 ${cy}, 146 ${cy}`, { sw: 1.4, seed: 2 }) + HEAD(146, cy, 0, 6);
    s += T(116, (h / 2 + cy) / 2 + (i < n / 2 ? -5 : 11), b.p, { size: 10.5, anchor: 'middle', op: .7, w: 500 });
    s += R(148, by + 4, 118, bh - 8, { sw: 1.5, seed: (i % 3) + 1 });
    s += T(207, cy + 4.5, b.n, { size: 11.5, anchor: 'middle', w: 500 });
    const k = b.kids.length, ks = (bh - 8) / k;
    b.kids.forEach((kd, j) => {
      const ky = by + 4 + j * ks + ks / 2;
      s += P(`M268 ${cy} C298 ${cy}, 298 ${ky}, 326 ${ky}`, { sw: 1.2, seed: 2 }) + HEAD(326, ky, 0, 5);
      s += R(328, ky - ks / 2 + 2, w - 334, ks - 4, { rx: 4, sw: 1.2, seed: (j % 3) + 1 });
      s += T(336, ky + 4, `${kd.n}  ${kd.p}`, { size: 11 });
    });
  });
  return s;
};
REN.dep = (d, w, h) => {
  const bw = 160, bh = 30, cx = w / 2;
  let s = R(cx - 84, h / 2 - 24, 168, 48, { fill: 'url(#hatch)', sw: 2, seed: 3 });
  const cl = wrapW(d.center, 150, 12.5);
  s += TL(cx, h / 2 + 4.5 - (cl.length - 1) * 7.5, cl, 15, { size: 12.5, anchor: 'middle', w: 500 });
  const col = (items, x, dir) => items.forEach((it, i) => {
    const y = 4 + i * (bh + 7);
    s += R(x, y, bw, bh, { sw: 1.5, seed: (i % 3) + 1 });
    s += T(x + bw / 2, y + 19.5, it, { size: 11.5, anchor: 'middle' });
    const x1 = dir > 0 ? x + bw + 3 : cx + 87, x2 = dir > 0 ? cx - 87 : x - 3;
    s += AR(x1, y + bh / 2, x2, h / 2, { sw: 1.3, seed: 2 });
  });
  col(d.in, 4, 1); col(d.out, w - bw - 4, -1);
  if (d.note) s += T(w / 2, h - 3, d.note, { size: 10.5, anchor: 'middle', op: .7 });
  return s;
};

// ── 系统策划 · 模型（高画布）──
REN.systhink = (d, w, h) => {
  // 数据给「环」：nodes 首尾相连成一圈；loops 描述环的性质，放在中心
  const nd = d.nodes, n = nd.length, cx = w / 2, cy = h / 2, rx = w / 2 - 92, ry = h / 2 - 52, bw = 132, bh = 36;
  const pos = nd.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const signs = d.signs || [];
  let s = '';
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [x1, y1] = pos[i], [x2, y2] = pos[j], ang = Math.atan2(y2 - y1, x2 - x1);
    const [sx, sy] = cut(x1, y1, ang, bw, bh, 6), [ex, ey] = cut(x2, y2, ang + Math.PI, bw, bh, 6);
    s += AR(sx, sy, ex, ey, { sw: 1.7, seed: 2 });
    const mx = (sx + ex) / 2, my = (sy + ey) / 2, ux = mx - cx, uy = my - cy, ul = Math.hypot(ux, uy) || 1;
    const lx = mx + ux / ul * 14, ly = my + uy / ul * 14;
    if (signs[i]) s += C(lx, ly, 10, { fill: 'var(--paper)', sw: 1.3, seed: 2 }) + T(lx, ly + 4.5, signs[i], { size: 12.5, anchor: 'middle', w: 500 });
  }
  nd.forEach((nn, i) => {
    const [x, y] = pos[i];
    s += R(x - bw / 2, y - bh / 2, bw, bh, { rx: 14, sw: 1.7, seed: (i % 3) + 1 });
    s += T(x, y + 4.5, nn, { size: 12.5, anchor: 'middle', w: 500 });
  });
  (d.loops || []).forEach((lp, i) => {
    const ls = wrapW(lp, 230, 12.5);
    s += TL(cx, cy - 22 + i * 62 - (ls.length - 1) * 8, ls, 16, { size: 12.5, anchor: 'middle', w: 500 });
  });
  return s;
};
REN.loop = (d, w, h) => {
  const n = d.steps.length, cx = w / 2, cy = h / 2 - 4, rx = w / 2 - 100, ry = h / 2 - 62, bw = 170, bh = 58;
  const pos = d.steps.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  let s = '';
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pos[i], [x2, y2] = pos[(i + 1) % n], ang = Math.atan2(y2 - y1, x2 - x1);
    const [sx, sy] = cut(x1, y1, ang, bw, bh, 6), [ex, ey] = cut(x2, y2, ang + Math.PI, bw, bh, 6);
    s += AR(sx, sy, ex, ey, { sw: 1.8, seed: 2, s: 8 });
  }
  d.steps.forEach((st, i) => {
    const [x, y] = pos[i];
    s += R(x - bw / 2, y - bh / 2, bw, bh, { rx: 12, sw: 1.7, fill: 'url(#dots)', seed: (i % 3) + 1 });
    s += T(x, y - 2, st.n, { size: 15.5, anchor: 'middle', w: 500 });
    if (st.d) s += T(x, y + 17, st.d, { size: 11.5, anchor: 'middle', op: .8 });
  });
  const tl = String(d.time).split(/\s*\n\s*|；|;/).filter(Boolean);
  s += C(cx, cy, 70, { fill: 'var(--paper)', sw: 1.6, seed: 3 });
  s += TL(cx, cy + 6 - (tl.length - 1) * 11, tl, 22, { size: 14.5, anchor: 'middle', w: 500 });
  return s;
};
REN.risk = (d, w, h) => {
  const cols = [150, 216, w - 370], hy = 30, rh = (h - hy) / d.rows.length, heads = ['怎么崩 / 怎么刷', '触发条件与后果', '前置防线'];
  let s = '';
  let x = 4;
  cols.forEach((cw, j) => { s += R(x, 2, cw, 24, { fill: 'url(#hatch)', sw: 1.5, seed: (j % 3) + 1 }); s += T(x + cw / 2, 19, heads[j], { size: 12, anchor: 'middle', w: 500 }); x += cw; });
  d.rows.forEach((rw, i) => {
    const y = hy + i * rh; let xx = 4;
    [rw.r, rw.h, rw.g].forEach((val, j) => {
      const cw = cols[j];
      s += R(xx, y, cw, rh, { sw: 1.3, fill: j === 2 ? 'url(#dotsLight)' : 'none', seed: ( (i + j) % 3 ) + 1 });
      const ls = wrapW(val, cw - 20, 13.5);
      s += TL(xx + 10, y + rh / 2 + 5 - (ls.length - 1) * 9, ls, 18, { size: 13.5, w: j === 0 ? 500 : 400 });
      xx += cw;
    });
  });
  return s;
};

// ── 运营策划 · 图表 ──
REN.eventflow = (d, w, h) => {
  const n = d.stages.length, cw = w / n, y = 36, hh = 34;
  let s = '';
  d.stages.forEach((st, i) => {
    const x = i * cw;
    const pts = `${r(x + 2)},${y} ${r(x + cw - 16)},${y} ${r(x + cw)},${y + hh / 2} ${r(x + cw - 16)},${y + hh} ${r(x + 2)},${y + hh} ${r(x + 16)},${y + hh / 2}`;
    s += shape(`<polygon points="${pts}" fill="${i === 0 ? 'none' : 'url(#hatch)'}" stroke="currentColor" stroke-width="1.5"/>`, '', (i % 3) + 1);
    s += T(x + cw / 2 + 2, y + hh / 2 + 4.5, st.n, { size: 13, anchor: 'middle', w: 500 });
    if (st.t) s += T(x + cw / 2, 22, st.t, { size: 10.5, anchor: 'middle', op: .6, fam: 'BH' });
    s += wrapT(x + cw / 2, y + hh + 18, st.d, cw - 10, 15, { size: 11, anchor: 'middle', op: .85 });
  });
  s += AR(w - 28, h - 8, 28, h - 8, { sw: 1.3, dash: '4 4', seed: 2 });
  s += T(w / 2, h - 13, d.back || '返场 / 复盘', { size: 10.5, anchor: 'middle', op: .6 });
  return s;
};
REN.funnel = (d, w, h) => {
  const n = d.stages.length, rh = (h - 4) / n, fw = w - 150;
  let s = T(fw + 14, 12, '典型流失点', { size: 10.5, op: .55 });
  d.stages.forEach((st, i) => {
    const y = 2 + i * rh, wt = fw * (1 - i * 0.4 / n), wb = fw * (1 - (i + 1) * 0.4 / n), cx = fw / 2 + 2;
    s += shape(`<polygon points="${r(cx - wt / 2)},${r(y)} ${r(cx + wt / 2)},${r(y)} ${r(cx + wb / 2)},${r(y + rh)} ${r(cx - wb / 2)},${r(y + rh)}" fill="${i % 2 ? 'url(#dotsLight)' : 'none'}" stroke="currentColor" stroke-width="1.4"/>`, '', (i % 3) + 1);
    s += T(cx, y + rh / 2 + 4.5, st.n, { size: 12, anchor: 'middle', w: 500 });
    if (st.l) s += T(fw + 14, y + rh / 2 + 4.5, '× ' + st.l, { size: 11, op: .85 });
  });
  return s;
};
REN.timeline = (d, w, h) => {
  const n = d.phases.length, ax = 18, bx = w - 18, y = h / 2;
  let s = AR(ax, y, bx, y, { sw: 1.6, seed: 1 });
  d.phases.forEach((p, i) => {
    const x = ax + 48 + i * (bx - ax - 96) / (n - 1), up = i % 2 === 0;
    s += C(x, y, 5, {}) + L(x, y + (up ? -6 : 6), x, y + (up ? -15 : 15), { sw: 1.2, seed: 2 });
    if (up) {
      const ls = wrapW(p.s, 112, 12);
      s += TL(x, y - 58 - (ls.length - 1) * 15, ls, 15, { size: 12, anchor: 'middle', op: .88 });
      s += T(x, y - 33, p.d, { size: 11.5, anchor: 'middle', op: .7, fam: 'BH' }) + T(x, y - 16, p.n, { size: 13.5, anchor: 'middle', w: 500 });
    } else {
      s += T(x, y + 28, p.n, { size: 13.5, anchor: 'middle', w: 500 }) + T(x, y + 45, p.d, { size: 11.5, anchor: 'middle', op: .7, fam: 'BH' });
      s += wrapT(x, y + 62, p.s, 112, 15, { size: 12, anchor: 'middle', op: .88 });
    }
  });
  return s;
};
REN.reward = (d, w, h) => {
  const n = d.x.length, x0 = 44, x1 = w - 118, y0 = h - 26, y1 = 24, X = (i) => x0 + i * (x1 - x0) / (n - 1), Y = (v) => y0 - v * (y0 - y1) / 3;
  let s = L(x0 - 10, y0, x1 + 10, y0, { sw: 1.3, seed: 1 });
  for (let v = 1; v <= 3; v++) s += L(x0 - 10, Y(v), x1 + 10, Y(v), { dash: '2 6', sw: 1, op: .35, seed: 1 }) + T(x0 - 16, Y(v) + 4, v, { size: 10, anchor: 'end', op: .5 });
  d.x.forEach((lb, i) => { s += T(X(i), y0 + 16, lb, { size: 10.5, anchor: 'middle', op: .7, fam: 'BH' }); });
  const line = (vals, o) => P('M' + vals.map((v, i) => `${r(X(i))} ${r(Y(v))}`).join(' L'), o);
  s += line(d.free, { sw: 1.8, dash: '5 4', seed: 3 });
  d.free.forEach((v, i) => { s += C(X(i), Y(v), 4, { fill: 'var(--paper)', sw: 1.5, seed: 2 }); });
  s += line(d.paid, { sw: 2.2, seed: 3 });
  d.paid.forEach((v, i) => { s += R(X(i) - 4.5, Y(v) - 4.5, 9, 9, { fill: 'currentColor', rx: 1.5, sw: 1, seed: 2 }); });
  const lx = x1 + 18, ly = y1 + 6;
  s += L(lx, ly - 4, lx + 22, ly - 4, { dash: '5 4', sw: 1.8, seed: 3 }) + C(lx + 11, ly - 4, 4, { fill: 'var(--paper)', sw: 1.5, seed: 2 }) + T(lx + 28, ly, '免费', { size: 11 });
  s += L(lx, ly + 16, lx + 22, ly + 16, { sw: 2.2, seed: 3 }) + T(lx + 28, ly + 20, '付费', { size: 11 });
  if (d.note) s += wrapT(lx, ly + 46, d.note, w - lx - 6, 14, { size: 10.5, op: .65 });
  if (d.mark >= 0) { const mi = d.mark; s += L(X(mi), y1 - 2, X(mi), y1 - 16, { sw: 1.4, seed: 2 }) + P(`M${r(X(mi))} ${r(y1 - 16)} l14 4 l-14 4`, { fill: 'currentColor', sw: 1, seed: 2 }); }
  return s;
};
REN.pyramid = (d, w, h) => {
  const n = d.layers.length, rh = (h - 4) / n, cx = 124, wt = 82, wb = 232;
  let s = '';
  d.layers.forEach((ly, i) => {
    const y = 2 + i * rh, w1 = wt + (wb - wt) * i / n, w2 = wt + (wb - wt) * (i + 1) / n;
    s += shape(`<polygon points="${r(cx - w1 / 2)},${r(y)} ${r(cx + w1 / 2)},${r(y)} ${r(cx + w2 / 2)},${r(y + rh)} ${r(cx - w2 / 2)},${r(y + rh)}" fill="${i < 2 ? 'url(#hatch)' : 'none'}" stroke="currentColor" stroke-width="1.5"/>`, '', (i % 3) + 1);
    s += T(cx, y + rh / 2 + 4.5, ly.n, { size: 12, anchor: 'middle', w: 500 });
    s += T(254, y + rh / 2 + 4.5, ly.s, { size: 11.5 });
  });
  return s;
};
REN.recall = (d, w, h) => {
  const n = d.steps.length, gap = 16, bw = (w - 8 - gap * (n - 1)) / n, bh = 38, y = 12;
  let s = '';
  d.steps.forEach((st, i) => {
    const x = 4 + i * (bw + gap);
    s += R(x, y, bw, bh, { rx: 10, sw: 1.6, seed: (i % 3) + 1, fill: i === n - 1 ? 'url(#hatch)' : 'none' });
    s += T(x + bw / 2, y + 23, st.n, { size: 12, anchor: 'middle', w: 500 });
    if (i < n - 1) s += AR(x + bw + 2, y + bh / 2, x + bw + gap - 2, y + bh / 2, { sw: 1.5, seed: 2 });
    if (st.l) s += wrapT(x + bw / 2, y + bh + 20, '× ' + st.l, bw + 8, 14, { size: 10.5, anchor: 'middle', op: .8 });
  });
  if (d.hook) s += T(w / 2, h - 8, '召回钩子：' + d.hook, { size: 12, anchor: 'middle', w: 500 });
  return s;
};

// ── 运营策划 · 模型（宽画布）──
REN.aarrr = (d, w, h) => {
  const n = d.stages.length, cw = w / n, y = 64, hh = 42;
  let s = '';
  d.stages.forEach((st, i) => {
    const x = i * cw;
    const pts = `${r(x + 2)},${y} ${r(x + cw - 20)},${y} ${r(x + cw)},${y + hh / 2} ${r(x + cw - 20)},${y + hh} ${r(x + 2)},${y + hh} ${r(x + 20)},${y + hh / 2}`;
    s += shape(`<polygon points="${pts}" fill="${i === n - 1 ? 'url(#hatch)' : 'none'}" stroke="currentColor" stroke-width="1.6"/>`, '', (i % 3) + 1);
    s += T(x + cw / 2 + 2, y + hh / 2 + 5, st.n, { size: 14, anchor: 'middle', w: 500 });
    s += T(x + cw / 2, y + hh + 24, st.m, { size: 11.5, anchor: 'middle', op: .65, fam: 'BH' });
    s += wrapT(x + cw / 2, 16, st.l, cw - 26, 16, { size: 11.5, anchor: 'middle' });
  });
  return s;
};
REN.lifecycle = (d, w, h) => {
  const n = d.phases.length, cw = (w - 20) / n, x0 = 10, yb = 120, prof = [0.18, 0.82, 0.95, 0.58, 0.3];
  let s = L(x0, yb, w - 10, yb, { sw: 1.3, seed: 1 });
  const pts = [];
  for (let i = 0; i <= n; i++) { const v = i === 0 ? prof[0] : i === n ? prof[n - 1] : (prof[i - 1] + prof[i]) / 2; pts.push([x0 + i * cw, yb - v * (yb - 26)]); }
  s += P('M' + pts.map((p) => `${r(p[0])} ${r(p[1])}`).join(' L'), { sw: 2.2, seed: 3 });
  d.phases.forEach((p, i) => {
    const x = x0 + (i + .5) * cw;
    if (i) s += L(x0 + i * cw, 22, x0 + i * cw, yb, { dash: '3 5', sw: 1, op: .5, seed: 1 });
    s += T(x, 140, p.n, { size: 12.5, anchor: 'middle', w: 500 });
    s += wrapT(x, 156, p.d, cw - 14, 14, { size: 11, anchor: 'middle', op: .85 });
  });
  return s;
};
REN.value = (d, w, h) => {
  const n = d.packs.length, cw = w / n, fills = ['url(#hatch2)', 'url(#hatch)', 'url(#dots)', 'none'];
  let s = '';
  d.packs.forEach((p, i) => {
    const x = i * cw + 16, base = h - 26, segH = 24;
    s += T(x + (cw - 32) / 2, 16, p.n, { size: 12.5, anchor: 'middle', w: 500 });
    p.p.slice(0, 4).forEach((sg, j) => {
      const y = base - (j + 1) * segH;
      s += R(x + 6, y, 56, segH - 2, { fill: fills[j], sw: 1.3, rx: 3, seed: (j % 3) + 1 });
      s += R(x + 128, 28 + j * 22, 12, 12, { fill: fills[j], sw: 1.2, rx: 2, seed: 1 }) + T(x + 146, 38 + j * 22, sg, { size: 11.5 });
    });
    s += R(x + 76, base - 26, 34, 26, { sw: 1.5, rx: 3, seed: 2 });
    s += T(x + 34, base + 15, '感知价值', { size: 10.5, anchor: 'middle', op: .6 }) + T(x + 93, base + 15, '成本', { size: 10.5, anchor: 'middle', op: .6 });
    s += wrapT(x + 128, 36 + p.p.length * 22, '锚：' + p.c, cw - 150, 15, { size: 11, op: .8, w: 500 });
  });
  return s;
};
REN.prob = (d, w, h) => {
  const n = d.prizes.length, x0 = 116, x1 = 470, rh = (h - 8) / n, mx = Math.max(...d.prizes.map((p) => p.p));
  let s = '';
  d.prizes.forEach((p, i) => {
    const y = 4 + i * rh, cy = y + rh / 2;
    s += T(x0 - 10, cy + 4.5, p.n, { size: 12.5, anchor: 'end' });
    s += R(x0, cy - 8, Math.max(4, (x1 - x0) * p.p / mx), 16, { fill: i ? 'url(#hatch)' : 'url(#hatch2)', sw: 1.2, rx: 3, seed: (i % 3) + 1 });
    s += T(x1 + 10, cy + 4.5, p.p + '%', { size: 12.5, w: 500 });
    if (p.v) s += T(x1 + 58, cy + 4.5, p.v, { size: 11.5, op: .75 });
  });
  const px = x1 + 150; let yy = 18;
  [['保底：', d.pity], ['期望：', d.ev], ['注：', d.note]].forEach(([lb, tx]) => {
    if (!tx) return;
    s += T(px, yy, lb, { size: 12, w: 500 });
    const ls = wrapW(tx, w - px - 8 - tw(lb, 11), 11.5);
    s += TL(px + tw(lb, 12), yy, ls, 16, { size: 11.5 });
    yy += ls.length * 16 + 10;
  });
  return s;
};

// ── 交互设计 · 图表 ──
REN.uxflow = (d, w, h) => {
  const n = d.steps.length, gap = 12, bw = (w - 8 - gap * (n - 1)) / n, bh = 36, y = 8;
  let s = '';
  d.steps.forEach((st, i) => {
    const x = 4 + i * (bw + gap);
    s += R(x, y, bw, bh, { rx: 17, sw: 1.6, seed: (i % 3) + 1, fill: i === 0 || i === n - 1 ? 'url(#dots)' : 'none' });
    s += wrapT(x + bw / 2, y + (tw(st, 11.5) > bw - 10 ? 15 : 23), st, bw - 10, 14, { size: 11.5, anchor: 'middle' });
    if (i < n - 1) s += AR(x + bw + 1, y + bh / 2, x + bw + gap - 1, y + bh / 2, { sw: 1.5, seed: 2, s: 5 });
  });
  // 返回逻辑：第一步与第二步之间的小回环
  const x1 = 4 + bw * 1.5 + gap, x0 = 4 + bw / 2, ry = y + bh + 18;
  s += P(`M${r(x1)} ${y + bh + 3} L${r(x1)} ${ry} L${r(x0)} ${ry}`, { sw: 1.3, dash: '4 4', seed: 2 }) + HEAD(x0, y + bh + 5, -Math.PI / 2, 6);
  s += wrapT(x1 + 14, ry + 4, '返回：' + d.back, w - x1 - 18, 15, { size: 11.5, op: .85 });
  // 异常态
  const ey = h - 46, lx = 4 + bw * (n - 0.5) + gap * (n - 1);
  s += P(`M${r(lx)} ${y + bh + 3} L${r(lx)} ${ey}`, { sw: 1.3, dash: '3 3', seed: 2 }) + HEAD(lx, ey, Math.PI / 2, 6);
  s += R(4, ey, w - 8, 42, { sw: 1.5, dash: '5 4', seed: 3 });
  s += wrapT(14, ey + 17, '异常态：' + d.ex, w - 30, 16, { size: 11.5 });
  return s;
};
REN.infotree = (d, w, h) => {
  const n = d.zones.length, slot = (h - 4) / n;
  let s = R(4, h / 2 - 20, 96, 40, { fill: 'url(#dots)', sw: 1.6, seed: 2 }) + T(52, h / 2 + 4.5, d.root, { size: 12, anchor: 'middle', w: 500 });
  d.zones.forEach((z, i) => {
    const by = 2 + i * slot, bh = slot - 8, cy = by + bh / 2;
    s += P(`M100 ${h / 2} C132 ${h / 2}, 130 ${cy}, 158 ${cy}`, { sw: 1.4, seed: 2 }) + HEAD(158, cy, 0, 6);
    s += R(160, by + 4, 132, bh - 8, { sw: 1.5, fill: i === 0 ? 'url(#hatch)' : 'none', seed: (i % 3) + 1 });
    s += T(226, cy + 4.5, z.n, { size: 11.5, anchor: 'middle', w: 500 });
    s += L(292, cy, 318, cy, { sw: 1.2, seed: 2 }) + HEAD(318, cy, 0, 5);
    const ls = wrapW(z.items.join('、'), w - 332, 11);
    s += TL(326, cy + 4 - (ls.length - 1) * 7, ls, 14, { size: 11 });
  });
  return s;
};
REN.hotzone = (d, w, h) => {
  const sx = 4, sy = 6, sw = 330, sh = h - 12;
  let s = R(sx, sy, sw, sh, { rx: 10, sw: 2, seed: 3 });
  d.zones.forEach((z, i) => {
    const rx = sx + 6 + z.x * (sw - 12), ry = sy + 6 + z.y * (sh - 12), rw = z.w * (sw - 12), rh = z.h * (sh - 12);
    s += R(rx, ry, rw, rh, { rx: 5, sw: 1.6, dash: '4 3', fill: i === 0 ? 'url(#dots)' : 'none', seed: (i % 3) + 1 });
    s += C(rx + 11, ry + 11, 8, {}) + T(rx + 11, ry + 15, i + 1, { size: 10, anchor: 'middle', fill: 'var(--paper)', w: 500 });
  });
  d.zones.forEach((z, i) => { s += T(346, 22 + i * 24, `${i + 1}  ${z.n}`, { size: 12.5, w: 500 }) + T(346 + tw(`${i + 1}  ${z.n}`, 12.5) + 6, 22 + i * 24, z.g, { size: 11.5, op: .7 }); });
  // 注释从底部向上排，保证不越界
  const notes = (d.notes || []);
  const nls = notes.map((n) => wrapW('· ' + n, w - 352, 11.5));
  const total = nls.reduce((a, l) => a + l.length * 15 + 8, 0) - 8;
  let ny = h - 6 - total + 12;
  nls.forEach((ls) => { s += TL(346, ny, ls, 15, { size: 11.5, op: .75 }); ny += ls.length * 15 + 8; });
  return s;
};
REN.exception = (d, w, h) => {
  const n = d.states.length, cols = n > 4 ? 3 : 2, rows = Math.ceil(n / cols), gap = 8, cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows;
  let s = '';
  d.states.forEach((st, i) => {
    const x = i % cols * (cw + gap), y = Math.floor(i / cols) * (ch + gap), gx = x + 27, gy = y + 25, k = st.n || '';
    s += R(x, y, cw, ch, { sw: 1.5, seed: (i % 3) + 1 });
    if (/锁/.test(k)) s += R(gx - 9, gy - 1, 18, 13, { sw: 1.5, seed: 2 }) + P(`M${gx - 5} ${gy - 1} v-4 a5 5 0 0 1 10 0 v4`, { sw: 1.5, seed: 2 });
    else if (/加载/.test(k)) s += P(`M${gx + 10} ${gy} a10 10 0 1 1 -4 -8`, { sw: 1.7, seed: 2 }) + HEAD(gx + 10, gy, Math.PI / 2, 5);
    else if (/断网|网络/.test(k)) s += P(`M${gx - 12} ${gy + 6} L${gx - 4} ${gy - 4} L${gx + 4} ${gy + 6} M${gx + 3} ${gy - 9} L${gx + 13} ${gy - 9}`, { sw: 1.6, seed: 2 });
    else if (/空/.test(k)) s += R(gx - 12, gy - 9, 24, 18, { dash: '3 3', sw: 1.3, seed: 2 });
    else s += P(`M${gx - 8} ${gy - 8} L${gx + 8} ${gy + 8} M${gx + 8} ${gy - 8} L${gx - 8} ${gy + 8}`, { sw: 1.8, seed: 2 });
    s += T(x + 48, y + 21, st.n, { size: 12.5, w: 500 });
    s += wrapT(x + 10, y + 42, st.d, cw - 20, 14, { size: 11, op: .85 });
  });
  return s;
};
REN.heatmap = (d, w, h) => {
  const sx = 4, sy = 6, sw = 330, sh = h - 12, fills = ['none', 'url(#dots)', 'url(#hatch)', 'url(#hatch2)'];
  let s = R(sx, sy, sw, sh, { rx: 10, sw: 2, seed: 3 });
  d.zones.forEach((z, i) => {
    const rx = sx + 6 + z.x * (sw - 12), ry = sy + 6 + z.y * (sh - 12), rw = z.w * (sw - 12), rh = z.h * (sh - 12);
    s += R(rx, ry, rw, rh, { rx: 5, sw: 1.2, fill: fills[z.l] || 'none', seed: (i % 3) + 1 });
    if (z.n) s += T(rx + rw / 2, ry + rh / 2 + 4, z.n, { size: 10.5, anchor: 'middle' });
  });
  [1, 2, 3].forEach((l, i) => { s += R(346, 14 + i * 22, 26, 14, { fill: fills[l], sw: 1.2, rx: 2, seed: 1 }) + T(380, 25 + i * 22, ['低', '中', '高'][i], { size: 11.5 }); });
  if (d.note) s += wrapT(346, 98, '注：' + d.note, w - 352, 14, { size: 10.5, op: .65 });
  return s;
};
REN.compare = (d, w, h) => {
  const lx = 150, cols = d.cols.length, cw = (w - lx) / cols, hy = 24, rh = (h - hy) / d.rows.length;
  let s = T(8, 16, '操作任务', { size: 11, op: .6 });
  d.cols.forEach((c, j) => { s += T(lx + cw * (j + .5), 16, c, { size: 11.5, anchor: 'middle', w: 500 }); if (j) s += L(lx + cw * j, hy, lx + cw * j, h - 2, { sw: 1, op: .5, seed: 1 }); });
  s += L(4, hy, w - 4, hy, { sw: 1.3, seed: 1 }) + L(lx, 2, lx, h - 2, { sw: 1.2, seed: 1 });
  d.rows.forEach((rw, i) => {
    const y = hy + i * rh, cy = y + rh / 2 + 4.5;
    if (i) s += L(4, y, w - 4, y, { sw: 1, op: .45, seed: 1 });
    s += T(8, cy, rw.n, { size: 12 });
    rw.v.forEach((v, j) => {
      const x = lx + cw * j, best = rw.win === j;
      if (best) s += R(x + 5, y + 5, cw - 10, rh - 10, { fill: 'url(#dotsLight)', sw: 2, rx: 4, seed: 1 });
      s += T(x + cw / 2, cy, v, { size: 11.5, anchor: 'middle', w: best ? 500 : 400 });
    });
  });
  return s;
};

// ── 交互设计 · 模型 ──
REN.nielsen = (d, w, h) => {
  const half = Math.ceil(d.items.length / 2), rh = (h - 8) / half, colw = w / 2;
  let s = '';
  d.items.forEach((it, i) => {
    const col = i < half ? 0 : 1, row = i % half, x = 6 + col * colw, y = 14 + row * rh;
    if (it.s === 'ok') s += C(x + 9, y, 6.5, { fill: 'none', sw: 1.5, seed: 2 }) + P(`M${r(x + 5.5)} ${y} l2.5 3 l5.5 -6.5`, { sw: 1.7, seed: 2 });
    else if (it.s === 'warn') s += P(`M${r(x + 9)} ${y - 7} L${r(x + 17)} ${y + 6} L${r(x + 1)} ${y + 6} Z`, { sw: 1.5, fill: 'url(#dots)', seed: 2 }) + T(x + 9, y + 4, '!', { size: 9.5, anchor: 'middle', w: 500 });
    else s += P(`M${r(x + 4)} ${y - 5} L${r(x + 14)} ${y + 5} M${r(x + 14)} ${y - 5} L${r(x + 4)} ${y + 5}`, { sw: 1.9, seed: 2 });
    s += T(x + 26, y + 4.5, it.p, { size: 12, w: 500 });
    if (it.d) s += T(x + 26 + tw(it.p, 12) + 8, y + 4.5, it.d, { size: 10.5, op: .75 });
  });
  return s;
};
REN.mental = (d, w, h) => {
  const n = d.pairs.length, hy = 18, rh = (h - hy) / n, lx = 4, rxp = w / 2 + 28, bw = w / 2 - 36, mx = w / 2;
  let s = T(lx + 6, 13, '玩家预期', { size: 11, op: .6, w: 500 }) + T(rxp + 6, 13, '实际设计', { size: 11, op: .6, w: 500 });
  d.pairs.forEach((p, i) => {
    const y = hy + i * rh, cy = y + rh / 2;
    s += R(lx, y + 5, bw, rh - 10, { sw: 1.4, seed: (i % 3) + 1 }) + T(lx + bw / 2, cy + 4.5, p.e, { size: 11.5, anchor: 'middle' });
    s += R(rxp, y + 5, bw, rh - 10, { sw: 1.4, dash: p.ok ? 0 : '4 3', fill: p.ok ? 'none' : 'url(#dotsLight)', seed: (i % 3) + 1 }) + T(rxp + bw / 2, cy + 4.5, p.r, { size: 11.5, anchor: 'middle' });
    s += L(lx + bw + 3, cy, rxp - 3, cy, { sw: 1.2, seed: 1 }) + C(mx, cy, 10, { fill: 'var(--paper)', sw: 1.4, seed: 2 });
    if (p.ok) s += P(`M${mx - 5} ${cy} l3.5 3.5 l7 -8`, { sw: 1.7, seed: 2 });
    else s += P(`M${mx - 4.5} ${cy - 4.5} L${mx + 4.5} ${cy + 4.5} M${mx + 4.5} ${cy - 4.5} L${mx - 4.5} ${cy + 4.5}`, { sw: 1.9, seed: 2 });
  });
  return s;
};
REN.minpath = (d, w, h) => {
  let s = '';
  [['现状', d.cur], ['最少', d.min]].forEach(([lb, steps], ri) => {
    // 步数少时芯片不拉满整行，最大 220px，整体左对齐
    const n = steps.length, lx = 46, gap = 9, bw = Math.min(220, (w - lx - 8 - gap * (n - 1)) / n), y = 12 + ri * 90, bh = 38;
    s += T(6, y + 20, lb, { size: 12.5, w: 500 }) + T(6, y + 36, n + ' 步', { size: 11.5, op: .6, fam: 'BH' });
    steps.forEach((st, i) => {
      const x = lx + i * (bw + gap);
      s += R(x, y, bw, bh, { rx: 8, sw: 1.5, fill: ri ? 'url(#hatch)' : 'none', seed: (i % 3) + 1 });
      s += wrapT(x + bw / 2, y + (tw(st, 11.5) > bw - 10 ? 16 : 24), st, bw - 10, 14, { size: 11.5, anchor: 'middle' });
      if (i < n - 1) s += AR(x + bw + 1.5, y + 19, x + bw + gap - 1.5, y + 19, { sw: 1.4, seed: 2, s: 4 });
    });
  });
  if (d.save) s += T(w - 4, h - 2, d.save, { size: 12, anchor: 'end', w: 500 });
  return s;
};
REN.cogload = (d, w, h) => {
  const n = d.bars.length, x0 = 34, y0 = h - 26, bw = 34, gap = (300 - x0 - n * bw) / (n + 1), mx = Math.max(3, ...d.bars.map((b) => b.v));
  const Y = (v) => y0 - v * (y0 - 24) / mx;
  let s = L(x0, y0, 306, y0, { sw: 1.3, seed: 1 });
  s += L(x0, Y(3), 306, Y(3), { dash: '4 4', sw: 1.2, op: .7, seed: 1 }) + T(306, Y(3) - 5, '参考线 3', { size: 10, anchor: 'end', op: .6 });
  d.bars.forEach((b, i) => {
    const x = x0 + gap + i * (bw + gap);
    s += R(x, Y(b.v), bw, y0 - Y(b.v), { fill: b.v > 3 ? 'url(#hatch2)' : 'url(#hatch)', sw: 1.3, rx: 3, seed: (i % 3) + 1 });
    s += T(x + bw / 2, Y(b.v) - 5, b.v, { size: 11.5, anchor: 'middle', w: 500 });
    s += wrapT(x + bw / 2, y0 + 16, b.n, bw + 30, 13, { size: 10.5, anchor: 'middle' });
  });
  let yy = 22;
  [['内在', d.in], ['外在', d.out]].forEach(([lb, tx]) => {
    s += T(330, yy, lb, { size: 11.5, w: 500 });
    const ls = wrapW(tx, w - 334, 11);
    s += TL(330, yy + 16, ls, 15, { size: 11, op: .85 });
    yy += 18 + ls.length * 15 + 8;
  });
  return s;
};
REN.flowmodel = (d, w, h) => {
  const x0 = 44, y0 = h - 22, x1 = w - 8, y1 = 12;
  const p = (u, v) => `${r(x0 + u * (x1 - x0))} ${r(y0 - v * (y0 - y1))}`;
  let s = AR(x0, y0, x1, y0, { sw: 1.4, seed: 1 }) + AR(x0, y0, x0, y1, { sw: 1.4, seed: 1 });
  s += T(x1, y0 + 16, '挑战 →', { size: 10.5, anchor: 'end', op: .6 }) + T(x0 + 5, y1 + 4, '能力 ↑', { size: 10.5, op: .6 });
  s += P(`M${p(0, 0.2)} L${p(1, 0.78)}`, { dash: '5 4', sw: 1.2, op: .6, seed: 2 }) + P(`M${p(0, 0.02)} L${p(1, 0.5)}`, { dash: '5 4', sw: 1.2, op: .6, seed: 2 });
  s += T(x0 + (x1 - x0) * .6, y0 - (y0 - y1) * .36, '心流通道', { size: 11, anchor: 'middle', op: .6 });
  const px = x0 + d.x * (x1 - x0), py = y0 - d.y * (y0 - y1);
  s += C(px, py, 7, {}) + T(px + 12, py + 4, '本作', { size: 11.5, w: 500 });
  s += wrapT(x0 + 8, 26, '目标：' + d.goal, 180, 14, { size: 10.5, op: .8 });
  s += wrapT(x1 - 8, 26, '反馈：' + d.fb, 180, 14, { size: 10.5, op: .8, anchor: 'end' });
  s += wrapT(x1 - 8, y0 - 34, '挑战：' + d.ch, 200, 14, { size: 10.5, op: .8, anchor: 'end' });
  return s;
};

REN.uxwire = REN.wire;

module.exports = { REN, T, TL, wrapT, wrapW, tw, R, L, P, C, AR, HEAD, star, screen };
