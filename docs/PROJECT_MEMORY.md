# 《头奖狂潮》项目记忆

> 新会话接手先读本文件与 `AGENTS.md`，不要从源码猜结构。数字类事实现算，不抄。

## 一、本机环境

| 项 | 值 |
| --- | --- |
| 运行时 | Node.js 22（`node --version` 现查） |
| 依赖安装 | `npm ci`（`node_modules/` 不入库，首次开工先装） |
| 测试浏览器 | 本机 Chrome，`C:/Program Files/Google/Chrome/Application/chrome.exe`；其它路径用 `CHROME_PATH` 覆盖 |
| Python 打包 | 系统 `python`（`tools/package_game.py` 仅用标准库） |
| 设计烘焙 | Godot 4.4.1 + Blender 2.79b（只在改 `godot/catalog.json` 或 `assets/mint/` 时需要） |

## 二、常用命令

```sh
npm ci                      # 装依赖
npm start                   # 开发服务器 http://127.0.0.1:5173
npm run build               # esbuild 打包 src/graphics.mjs → dist/graphics.js（改 WGSL/GLSL 后必跑）
npm run test:odds           # 纯 Node：摇奖概率与全武器图带
npm run test:slot-lab       # 仅试机台
node tools/verify.mjs --story   # 仅正式局 + 测试局（跳过试机台）
npm test                    # 全量（odds + verify.mjs）；本机约 3–4 分钟
python tools/package_game.py    # 生成 release/Jackpot-Mayhem-web.zip
```

测试用固定种子（LCG 777）跑完整局并手动推帧（`tools/verify-clock.mjs`），结果可重放。

## 三、架构地图（优化前必读）

**技术栈**：纯浏览器 JS，无打包器（仅 `graphics.mjs` 走 esbuild），经典 `<script>` 标签按
`index.html:202-232` 顺序加载，每个模块是挂在 `window` 上的 IIFE。离线 `file://` 可玩，禁止 fetch/模块脚本。

**数据流**：`godot/catalog.json`（设计源）→ `godot/bake.gd`（加波次表 + 地图散点）→ `data/catalog.js`（运行时）。
改 JSON 后必须重烘焙，否则静默分叉。`data/story-park.js` 是正式局专属数据（场馆、批次、巡场）。
`Catalog.tuning` 是调参常量区（玩家动作/接触/磁吸/镜头/自适应画质），改平衡先改这里；
本机无 Godot，改 `catalog.json` 后需手工把同段同步进 `data/catalog.js`（键序按字母序插在 weapons 前）。

**核心模块分层**：

| 层 | 文件 | 职责 |
| --- | --- | --- |
| 模拟核心 | `src/game.js`（1279 行） | 固定步长 `step(1/60)`、输入、刷怪、武器发射、敌人 AI、伤害/掉落、镜头、`render()`、`adapt()` 动态分辨率 |
| 规则 | `src/progression.js`、`src/evolution.js` | XP 曲线、敌人数值、武器 6 形态查表 |
| 摇奖 | `src/story-jackpot.js`、`src/slot-odds.js`、`src/full-pool-reels.js` | 费用递增、5 线判定、保底、发奖 |
| 正式局 | `src/story-run.js`（状态机）、`story-combat.js`（钩子）、`story-actors.js`（追兵/安可） | 场馆进出、追逐、终战 |
| Boss | `src/boss-attacks.js`（23 种招式）、`boss-loot.js`（纪念品） | 招式脚本与被动触发 |
| 世界 | `src/world.js`、`scenery.js`、`story-scenery.js` | 地图、128px 网格碰撞、道具 |
| 表现 | `src/art.js`、`*-art.js`、`graphics.mjs`（WebGPU/WebGL 后处理）、`audio.js` | 纸片 sprite 缓存、光柱/雾/暗角、合成音频 + 内嵌 BGM |
| 界面 | `src/ui.js`（HUD/对话框/键盘/触屏）、`story-ui.js` | 订阅 `Game.on` 事件更新 DOM |
| 图鉴 | `atlas.html` + `src/atlas*.js` | 武器/Boss/纪念品浏览 + 赔率编辑器 |
| 试机台 | `slot-lab.html` + `src/slot-lab.js` | 可独立打开的摇奖实验页 |

**耦合方式**：无事件总线、无 monkey-patch。`Game` 显式调用 `StoryRun/StoryCombat/BossAttacks`，
反向通过 `storyHooks`（`game.js:1253`）回调。`Game.on` 只给 UI 用。

**已知结构债务**（优化时优先处理，详见调研报告）：
1. `game.js` 约 1320 行、`step` 210 行，超出 ≤500 行约定；`story-scenery.js` 1191 行、`style.css` 1728 行同理。
   **拆分建议单独一轮做**：需要把闭包状态改为共享命名空间，且回归要多轮，避免与其他改动混跑难以归因。
2. ~~无投射物空间索引~~（2026-12-31 已修）：`game.js` 有 96px 敌人网格 `rebuildEnemyGrid/forNearby`，
   每 step 重建两次（weapons 前、分离后）；`nearest(x,y,radius,exclude)` 现带半径；半径 ≥3072 或
   武器无 `range` 字段（6 把投射武器）时退化为全表扫描，保持原「无限射程」语义。
3. 模拟路径含 `Math.random()`（刷怪角度、掉落判定、粒子），正常游玩不可重放；测试靠替换 `Math.random` 才稳定。
4. 两套摇奖实现并存：`SlotOdds.sample`（概率抽样，游戏内用）与 `FullPoolReels`（实体滚轴+保底，仅试机台）。
5. 生成范围（0.59W/0.64H 等）、金币音高表等少量常量仍在代码里。
6. ~~HUD 无条件写 DOM~~（2026-12-31 已修）：`ui.js` 的 `hudText` Map 脏检查，reset 时清空。
7. ~~无 DPR 处理~~（2026-12-31 已修）：主 canvas 乘 `min(devicePixelRatio,2)`，overlay 自动跟随。
8. ~~BGM 暂停后从头播~~（复核非 bug：`setScene` 清零仅在新局；`verify-audio.mjs:91` 已断言续播）；
   ~~I 键图鉴返回卡死~~（复核非 bug：打开图鉴即暂停弹菜单，返回后关菜单即恢复，`ui.js:601`）。
9. WebGPU/WebGL 渲染路径与 `adapt()` 动态分辨率测试零覆盖。
10. **图鉴赔率同步**（2026-12-31 已修）：localStorage 按 origin 隔离——`127.0.0.1`≠`localhost`≠`file://`；
    图鉴与游戏必须同一种方式打开。旧结构存档会被 `SlotOdds.loadWithNotice` 逐键补齐并 toast 提示，
    不再静默回退。图鉴赔率页有「生效范围」说明。

## 四、玩法基线（当前实现值，改动前对照）

- 正式局 30 分钟，5 馆随机分配 3 枚幸运 7 + 2 宝箱；每馆 3 批 18/24/30 只怪后出馆主。
- 摇奖费用：正式局第 n 摡花 n 币；测试局固定 5 币。单线默认 50/20/20/10（武器/Buff/红心/未中）。
- 升级：`need = 4 + level×2`，每级 maxHp+8、回 23、power+0.08；武器只能从摇奖获得，6 级满、4 槽满后折成 power。
- 武器 34 把 × 6 形态；Boss 23 种；小怪 4 种基础皮肤 × 按波次 6 形态。
- 追兵不可杀，打空血只停 3 秒；安可先生三幕，重放已领 7 的馆主招式。

## 五、参考游戏（优化时对照）

《以撒的结合》《吸血鬼幸存者》《哈迪斯》《转运军团》——按任务选参考点，结合纸片游乐场/角子机主角/幸运 7 巡游做原创设计。

## 六、文档落点

- 玩法与世界观：`docs/lucky-seven.md`（权威）
- 待优化议题：`docs/optimization-backlog.md`
- 调研 / 设计 / 计划：按 `dev-charter` 模板放 `docs/00_*.md`（尚未建立，首轮优化启动时补）
- 问题单：`docs/issues/NNN-slug.md`
