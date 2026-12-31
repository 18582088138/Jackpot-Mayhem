# Git 提交操作单（当前待执行）

> 生成于 2026-12-31 技术优化轮收尾。全部改动已通过 `npm test` 全量回归（固定种子整局 + 各专项全绿）。
> 执行前先 `npm test` 再跑一遍确认工作区与验证时一致。按序执行，每笔提交后可独立回退。
> **注意**：`art-source/`、`docs/00_STAGE_SUMMARY.md`、`docs/00_research_agent-sprite-forge.md`、
> `docs/01_art_pipeline.md` 是美术管线调研的独立工作，不属于本清单任何一笔。

## 第 1 笔 · 图鉴赔率存档同步修复

```powershell
git add src/slot-odds.js src/story-jackpot.js src/atlas-odds.js atlas.html atlas.css
git commit -m "修复图鉴赔率存档同步：逐键补齐旧结构不再静默回退，赔率页注明生效范围与打开方式"
```

内容：`SlotOdds.load` 对缺失武器/增益权重的存档逐键补默认值（不再整体回退）；
`loadWithNotice` 供游戏侧感知修复；图鉴赔率页新增「生效范围」说明（localhost/127.0.0.1/file:// 互不相通），
「应用到游戏」成功消息注明正式局/测试局。

## 第 2 笔 · 调参常量区

```powershell
git add godot/catalog.json data/catalog.js
git commit -m "新增 Catalog.tuning 调参区：玩家动作、接触、磁吸、镜头、自适应画质与刷怪范围"
```

内容：平衡调参从代码字面量集中到设计源；`data/catalog.js` 手工同步（下次 Godot 烘焙会原样带出）。

## 第 3 笔 · 战斗核心重构

```powershell
git add src/game.js src/game-combat.js src/game-actors.js src/game-render.js src/boss-loot.js index.html
git commit -m "战斗核心重构：敌人空间索引、高 DPI 渲染、game.js 按职责拆分为 combat/actors/render"
```

内容：
- 96px 敌人网格（每 step 重建两次），`nearest` 带半径，投射物/环绕/AOE 查询走网格，消除 O(n·m)；
  无 `range` 字段的 6 把武器保留无限射程语义（半径 ≥3072 时退化为全表扫描）。
- 主画布按 `min(devicePixelRatio, 2)` 渲染，Retina 屏清晰化，慢机由自适应 renderScale 兜底。
- `game.js` 从 1320 行拆到 500 行；三个新模块经 `init(env)` 注入运行时上下文，无全局可变状态。
- 接入第 1 笔的存档修复提示（游戏内首摇 toast）。
- 验收：固定种子整局结果由 kills 318 漂移到 304（穿透结算顺序等价重排），胜负与掉落断言全过。

## 第 4 笔 · HUD 脏检查

```powershell
git add src/ui.js
git commit -m "HUD 按值脏检查：数值不变不写 DOM，缓存随 reset 清空"
```

## 第 5 笔 · 项目文档

```powershell
git add docs/PROJECT_MEMORY.md
git commit -m "docs：记录架构地图、调参入口与本轮复核结论"
```

## 第 6 笔 · 你的美术调研配套（自行确认内容后提交）

```powershell
git add .gitignore
git commit -m "忽略美术调研的第三方克隆与帧缓存目录"
```

## 推送

```powershell
git push origin main
```
