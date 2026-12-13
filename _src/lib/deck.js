// 4 岗位 × 42 维度（每款 8 张 1920×1080 看板 + 1 张工具全景地图）
const fs = require('fs');
const lib = require('./lib.js');
const { REN } = require('./tl.js');

const W = 1920, H = 1080;
const DECK_CSS = fs.readFileSync(__dirname + '/deck.css', 'utf8');
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

// 8 张板的定义（涵盖用户表的全部 42 项维度，外加 P2 的 1 格决策复盘 recap）
const DECKS = [
  {
    id: 'P1', role: '游戏产品经理', kind: '图表', label: '产品图表', en: 'PM · CHARTS',
    layout: 'g32', pageNum: '1 / 8',
    verdictLabel: '产品视角',
    cards: [
      { k: 'journey', n: '01', t: '用户旅程图', en: 'User Journey', ev: '推演', use: '情绪曲线 · 触点与流失断层' },
      { k: 'segments', n: '02', t: '用户画像与分群', en: 'Player Segments', ev: '示意', use: '分层诉求 · 付费与活跃象限' },
      { k: 'architecture', n: '03', t: '业务架构图', en: 'Business Arch', ev: '核实', use: '核心玩法 / 成长 / 商业化 / 社交' },
      { k: 'matrix', n: '04', t: '功能矩阵图', en: 'Feature Matrix', ev: '核实', use: '功能 × 玩家生命周期覆盖' },
      { k: 'quadrant', n: '05', t: '优先级四象限', en: 'Eisenhower Matrix', ev: '推演', use: '重要度 × 紧急度排期决策' },
      { k: 'gantt', n: '06', t: '版本甘特图', en: 'Roadmap Gantt', ev: '示意', use: '整改路线 · 6 周示意排期' },
    ],
  },
  {
    id: 'P2', role: '游戏产品经理', kind: '模型', label: '产品模型', en: 'PM · MODELS',
    layout: 'g32', pageNum: '2 / 8',
    verdictLabel: '决策框架',
    cards: [
      { k: 'rice', n: '07', t: 'RICE 评分模型', en: 'Reach×Impact×Conf/Effort', ev: '示意', use: '候选需求量化排序（示意分值）' },
      { k: 'kano', n: '08', t: 'KANO 需求模型', en: 'KANO Classification', ev: '推演', use: '基础 / 期望 / 兴奋 / 无差异' },
      { k: 'moscow', n: '09', t: 'MoSCoW 优先级', en: 'Scope Cut', ev: '推演', use: '版本范围边界 · 砍需求依据' },
      { k: 'jtbd', n: '10', t: 'JTBD 待办任务', en: 'Jobs To Be Done', ev: '推演', use: '真实场景下的雇佣动机拆解' },
      { k: 'first', n: '11', t: '第一性原理', en: 'First Principles', ev: '推演', use: '剥离表象直达本作不可替核心' },
      { k: 'recap', n: '★', t: '产品三条铁律', en: 'PM Key Takeaways', ev: '结论', use: '基于 11 项产品维度的核心抓手' },
    ],
  },
  {
    id: 'S1', role: '系统策划', kind: '图表', label: '系统图表', en: 'SYSTEM · CHARTS',
    layout: 'g32', pageNum: '3 / 8',
    verdictLabel: '系统架构',
    cards: [
      { k: 'sysflow', n: '12', t: '系统流程图', en: 'System Flow', ev: '核实', use: '核心操作触发 · 判定分支 · 结算' },
      { k: 'state', n: '13', t: '状态机图', en: 'State Machine', ev: '推演', use: '核心资源 / 局内状态合法流转' },
      { k: 'schema', n: '14', t: '配置表结构图', en: 'Data Schema', ev: '推演', use: '核心配置表字段 · 主外键关系' },
      { k: 'wire', n: '15', t: '原型线框图', en: 'Low-Fi Wireframe', ev: '核实', use: '主界面结构块与规则映射' },
      { k: 'tree', n: '16', t: '分支逻辑树', en: 'Decision Tree', ev: '推演', use: '多条件随机 / 掉落 / 惩罚分支' },
      { k: 'dep', n: '17', t: '依赖关系图', en: 'Dependency Graph', ev: '核实', use: '核心产出与消耗的上下游耦合' },
    ],
  },
  {
    id: 'S2', role: '系统策划', kind: '模型', label: '系统模型', en: 'SYSTEM · MODELS',
    layout: 'g31', pageNum: '4 / 8',
    verdictLabel: '系统推演',
    cards: [
      { k: 'systhink', n: '18', t: '系统思维模型', en: 'Causal Loop Diagram', ev: '推演', use: '正负反馈环 · 通胀与阻塞来源' },
      { k: 'loop', n: '19', t: '反馈闭环模型', en: 'Core Feedback Loop', ev: '核实', use: '目标→行动→反馈→强化闭环时长' },
      { k: 'risk', n: '20', t: '风险前置推演', en: 'Pre-Mortem & Anti-Abuse', ev: '推演', use: '逆向推演崩盘、刷漏洞与前置防线' },
    ],
  },
  {
    id: 'O1', role: '运营策划', kind: '图表', label: '运营图表', en: 'LIVEOPS · CHARTS',
    layout: 'g32', pageNum: '5 / 8',
    verdictLabel: '运营打法',
    cards: [
      { k: 'eventflow', n: '21', t: '活动流程图', en: 'LiveOps Event Flow', ev: '核实', use: '曝光→参与→进度→结算→返场' },
      { k: 'funnel', n: '22', t: '投放与转化漏斗', en: 'Conversion Funnel', ev: '示意', use: '曝光→点击→进入→参与→领奖→付费' },
      { k: 'timeline', n: '23', t: '活动节奏时间轴', en: 'LiveOps Calendar', ev: '推演', use: '预热 / 上线 / 高峰 / 收尾 / 返场' },
      { k: 'reward', n: '24', t: '奖励投放分布图', en: 'Reward Pacing', ev: '示意', use: '免费 vs 付费产出节奏与卡点' },
      { k: 'pyramid', n: '25', t: '玩家分层金字塔', en: 'Player Pyramid', ev: '示意', use: '大R / 中R / 小R / 免费分层策略' },
      { k: 'recall', n: '26', t: '召回链路图', en: 'Win-Back Flow', ev: '推演', use: '流失识别→触达→回流→再留存' },
    ],
  },
  {
    id: 'O2', role: '运营策划', kind: '模型', label: '运营模型', en: 'LIVEOPS · MODELS',
    layout: 'g22', pageNum: '6 / 8',
    verdictLabel: '增长与数值',
    cards: [
      { k: 'aarrr', n: '27', t: 'AARRR 增长模型', en: 'Pirate Metrics', ev: '推演', use: '获客 / 激活 / 留存 / 变现 / 传播卡点' },
      { k: 'lifecycle', n: '28', t: '玩家生命周期模型', en: 'Player Lifecycle', ev: '推演', use: '新手 / 成长 / 成熟 / 衰退 / 流失策略' },
      { k: 'value', n: '29', t: '价值感知模型', en: 'Perceived Value', ev: '推演', use: '礼包锚点 · 感知收益 vs 成本拆解' },
      { k: 'prob', n: '30', t: '概率与期望模型', en: 'Odds & EV (Illustrative)', ev: '示意', use: '抽卡 / 转盘保底与期望回报示意' },
    ],
  },
  {
    id: 'U1', role: '交互设计师（UX）', kind: '图表', label: '交互图表', en: 'UX · CHARTS',
    layout: 'g32', pageNum: '7 / 8',
    verdictLabel: '交互体验',
    cards: [
      { k: 'uxflow', n: '31', t: '交互流程图', en: 'Interaction Flow', ev: '核实', use: '核心任务页面流转 · 返回与异常态' },
      { k: 'uxwire', n: '32', t: '线框原型图', en: 'Interaction Wireframe', ev: '核实', use: '关键弹窗 / 结算态交互布局拆解' },
      { k: 'infotree', n: '33', t: '信息层级结构图', en: 'Info Architecture', ev: '核实', use: '主视觉 / 操作区 / 辅助信息权重' },
      { k: 'hotzone', n: '34', t: '热区与手势标注', en: 'Touch & Gesture Map', ev: '推演', use: '拇指可达区 · 点击 / 长按 / 滑动防误触' },
      { k: 'exception', n: '35', t: '异常状态说明图', en: 'Edge & Error States', ev: '推演', use: '加载 / 空态 / 断网 / 锁定 / 报错处理' },
      { k: 'heatmap', n: '36', t: '玩家操作热力图', en: 'Tap Heatmap (Est.)', ev: '示意', use: '基于操作频次推演的点击热区示意' },
    ],
  },
  {
    id: 'U2', role: '交互设计师（UX）', kind: '模型与对比', label: '交互模型', en: 'UX · MODELS',
    layout: 'g32', pageNum: '8 / 8',
    verdictLabel: '体验法则',
    cards: [
      { k: 'compare', n: '37', t: '竞品交互对比表', en: 'UX Benchmark', ev: '核实', use: '高频操作路径与同类代表作对比' },
      { k: 'nielsen', n: '38', t: '尼尔森十大原则', en: 'Nielsen 10 Heuristics', ev: '推演', use: '10 项可用性逐条体检（✓ / ! / ×）' },
      { k: 'mental', n: '39', t: '心智模型对齐', en: 'Mental Model', ev: '推演', use: '玩家直觉预期 vs 实际界面反馈' },
      { k: 'minpath', n: '40', t: '最小操作路径', en: 'Minimum Path', ev: '核实', use: '高频目标现状步数 vs 压缩后步数' },
      { k: 'cogload', n: '41', t: '认知负荷理论', en: 'Cognitive Load', ev: '推演', use: '主界面并行负担（内在 vs 外在）' },
      { k: 'flowmodel', n: '42', t: '心流模型', en: 'Flow Channel', ev: '推演', use: '挑战—能力落点 · 目标与即时反馈' },
    ],
  },
];

function wrapPage(body, light) {
  const html = lib.page(body, light);
  return html.replace('</style>', `\n${DECK_CSS}</style>`);
}

function evClass(ev) {
  if (ev === '核实' || ev === '结论') return 'ev-fact';
  if (ev === '示意') return 'ev-mock';
  return 'ev-inf';
}

function posOf(layout, i) {
  if (layout === 'g32') return { left: 56 + (i % 3) * 608, top: 214 + Math.floor(i / 3) * 412, cw: 592, ch: 404, vw: 560, vh: 176 };
  if (layout === 'g31') return { left: 56 + i * 608, top: 214, cw: 592, ch: 806, vw: 560, vh: 474 };
  return { left: 56 + (i % 2) * 912, top: 214 + Math.floor(i / 2) * 412, cw: 896, ch: 404, vw: 864, vh: 178 };
}

function renderDeck(game, deck, data, idx, light) {
  const verdict = (data.verdicts && data.verdicts[deck.id]) || data.verdict || '';
  const footTags = (data.foot && data.foot[deck.id]) || [deck.role, deck.label, '42 维度拆解'];
  const cardsHtml = deck.cards.map((c, i) => {
    const p = posOf(deck.layout, i);
    const cell = data.dims[c.k];
    if (!cell) throw new Error(`Missing dim ${c.k} in ${game.id}`);
    const fn = REN[c.k];
    if (!fn) throw new Error(`Missing renderer ${c.k}`);
    const svgInner = fn(cell.d, p.vw, p.vh);
    const ev = cell.ev || c.ev;
    const obsL = c.k === 'recap' ? '定性' : '现状';
    const painL = c.k === 'recap' ? '红线' : '发现';
    const actL = c.k === 'recap' ? '先做' : '建议';
    return `<div class="dcard ${deck.layout} r${i % 3}" style="left:${p.left}px;top:${p.top}px" data-k="${c.k}">
      ${lib.frame(p.cw, p.ch, 'cf', 2.2, (i % 3) + 1)}
      <div class="dch"><span class="dn">${c.n}</span><span class="dt">${esc(c.t)}</span><span class="den">${esc(c.en)}</span><span class="ev ${evClass(ev)}">${esc(ev)}</span></div>
      <div class="viz"><svg viewBox="0 0 ${p.vw} ${p.vh}" width="${p.vw}" height="${p.vh}">${svgInner}</svg></div>
      <div class="dsep"></div>
      <p class="obs"><b class="lb">${obsL}</b>${esc(cell.obs)}</p>
      <p class="pain"><b class="lb x">${painL}</b>${esc(cell.pain)}</p>
      <p class="act"><b class="lb a">${actL}</b>${esc(cell.act)}</p>
    </div>`;
  }).join('');

  const uw = Math.round(game.en.length * 31);
  const headLeft = `${lib.icon(game.icon, 'gico')}<div><div class="ttl">${esc(game.en)}<svg class="uline" width="${uw}" height="14" viewBox="0 0 ${uw} 14"><path d="M2 8c40-5 80-3 120-4s80 4 120 2 80-3 120 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" filter="url(#rkBig)" transform="scale(${uw / 482} 1)"/></svg></div>
    <div class="sub">${esc([data.dev, data.type, `${deck.role} · ${deck.kind}`].filter(Boolean).join(' · '))}</div></div>`;

  const body = `<div class="outer">${lib.frame(W, H, 'of', 3, 3)}
    <div class="hd dk-hd">
      <div class="hd-l">${headLeft}</div>
      <div class="hd-r">
        <div class="stamp">${lib.frame(340, 64, 'stampf', 2.6, 2)}<div class="stamp-t"><b>${esc(deck.id + ' ' + deck.label)}</b><span>${esc(deck.en)}</span></div></div>
        <div class="idx">${idx}<span> / 10</span></div>
      </div>
    </div>
    <div class="verdict dk-verdict">${lib.frame(1808, 48, 'vf', 2.2, 1)}<div class="v-in"><b>${esc(deck.verdictLabel)}</b><span class="vt">${esc(verdict)}</span></div></div>
    ${cardsHtml}
    <div class="ft dk-ft">
      <div class="ft-l"><b>本页要点</b>${footTags.map((t, i) => `<span class="tag ${i === 0 ? 'hot-tag' : ''}">${esc(t)}</span>`).join('')}</div>
      <div class="ft-r">图鉴 ${deck.pageNum} · 角标：核实=公开机制 ｜ 推演=结构推断 ｜ 示意=缺一手数据，附验证口径</div>
    </div>
  </div>`;
  return wrapPage(body, light);
}

// 00-42维度工具全景地图：4 个岗位并排，列清全部 42 个工具与对应板号
function toolMapBoard(light) {
  const roles = [
    { name: '游戏产品经理', en: 'PRODUCT MANAGER', count: '11 项 · P1/P2', decks: ['P1', 'P2'] },
    { name: '系统策划', en: 'SYSTEM DESIGNER', count: '9 项 · S1/S2', decks: ['S1', 'S2'] },
    { name: '运营策划', en: 'LIVEOPS PLANNER', count: '10 项 · O1/O2', decks: ['O1', 'O2'] },
    { name: '交互设计师', en: 'GAME UX DESIGNER', count: '11 项 · U1/U2', decks: ['U1', 'U2'] },
  ];
  const cols = roles.map((rl, i) => {
    const left = 56 + i * 456;
    const secs = rl.decks.map((did) => {
      const dk = DECKS.find((x) => x.id === did);
      const list = dk.cards.filter((c) => c.k !== 'recap').map((c) =>
        `<div class="tm-item"><i>${c.n}</i><b>${esc(c.t)}</b><s>${esc(c.use)}</s></div>`
      ).join('');
      return `<div class="tm-sec">${esc(dk.id)} · ${esc(dk.kind)}<span>${esc(dk.en)}</span></div><div class="tm-list">${list}</div>`;
    }).join('');
    return `<div class="tm-col r${i % 3}" style="left:${left}px">
      ${lib.frame(440, 844, 'cf', 2.4, (i % 3) + 1)}
      <div class="tm-h"><b>${esc(rl.name)}</b><span>${esc(rl.en)}</span><em>${esc(rl.count)}</em></div>
      <div class="tm-body">${secs}</div>
    </div>`;
  }).join('');

  const body = `<div class="outer">${lib.frame(W, H, 'of', 3, 3)}
    <div class="hd dk-hd">
      <div class="hd-l">${lib.icon('grid', 'gico')}<div><div class="ttl">4 岗位 × 42 维度</div><div class="sub">10 款休闲博彩全量作图总导航 · 每款 8 张 1920×1080（P1–P2 / S1–S2 / O1–O2 / U1–U2），共 81 张 × 浅底/深底双主题</div></div></div>
      <div class="hd-r"><div class="stamp">${lib.frame(340, 64, 'stampf', 2.6, 2)}<div class="stamp-t"><b>工具全景地图</b><span>42 DIMENSIONS</span></div></div></div>
    </div>
    ${cols}
    <div class="ft dk-ft">
      <div class="ft-l"><b>编号规则</b><span class="tag hot-tag">P1–P2 产品</span><span class="tag">S1–S2 系统</span><span class="tag">O1–O2 运营</span><span class="tag">U1–U2 交互</span></div>
      <div class="ft-r">全套每格均为对应游戏的真实结构小图 · 标「示意」者缺一手数据，非实测数值</div>
    </div>
  </div>`;
  return wrapPage(body, light);
}

module.exports = { DECKS, renderDeck, toolMapBoard };
