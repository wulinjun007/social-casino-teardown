# 休闲博彩拆解 · 10 款游戏 × 9 个模型 × 42 个维度

用 9 个体验模型和 42 个产品维度拆 10 款欧美头部的休闲博彩游戏：Slotomania、Lightning Link、Cash Frenzy、Lotsa Slots、Crazy Fox、Top Tycoon、House of Fun、Jackpot Master、Coin Master、MONOPOLY GO!。

共 430 个判断，逐格标注证据等级：核实 109、推演 231、示意 80、结论 10。

**站点：** https://wulinjun007.github.io/social-casino-teardown/

## 目录

| 路径 | 内容 |
| --- | --- |
| `index.html` `compare.html` `method.html` `verify.html` `games/*.html` | 14 个静态页面，无框架、无构建依赖 |
| `assets/boards/` | 206 张看板（WebP，1600 宽，深浅两套） |
| `assets/hero.*` | 首页 10 秒数据动画（MP4 / WebM） |
| `data/9model/` | 9 个模型的痛点数据（每款 9 格 + 8 个跨游戏原型） |
| `data/dims/` | 42 个维度的数据（每款 43 格） |
| `data/store/` | App Store iTunes Lookup 接口的原始返回（2026-12-14） |
| `_src/` | 生成器、样式、交互脚本、视频渲染、截图与体检脚本 |

## 重新生成

```bash
node _src/build.js            # 生成 14 个页面
node _src/smoke.js            # 体检：报错 / 断链 / 缺图 / 溢出 / 交互
node _src/video.js            # 重渲染首页视频（需要 ffmpeg）
```

脚本依赖 Playwright（`NODE_PATH` 指向全局安装目录）。

## 复核商店数据

```bash
curl -s "https://itunes.apple.com/lookup?id=406889139&country=us"
```

页面上的评分、版本、卖家都来自这个接口，`data/store/` 里是当时的原始返回。

## 声明

独立研究，与各发行商无关。游戏名称与图标归各自权利人所有，这里只用来指认对象。机制描述来自公开资料；烈度与改法是推断。内容与制图由 AI 辅助完成，评价口径由作者给定。详见站内「方法与来源」。
