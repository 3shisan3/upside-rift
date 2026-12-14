# 倒悬回廊 (`upside-rift`)

> **一句话卖点**：双角色错开 3 格共享一条重力，一键翻转上下镜像世界，跨越 8 段生态回廊与 4 重联动机关，同时护住两侧冲过终点光门。

- **正式版本**：`v1.0.0`
- **线上即玩**：https://3shisan3.github.io/upside-rift/
- **代码仓库**：https://github.com/3shisan3/upside-rift
- **技术栈**：原生 ES Modules + Canvas 2D + Web Audio（零 npm 依赖、零构建链、零外链 CDN）

## 宣传截图

| 实机场景 | 路径 | 亮点说明 |
| --- | --- | --- |
| 移动端双世界重力翻转 | `docs/shot-gameplay-flip.png` | 390×844 纯触屏实机：一键翻转倒挂木梁，中线裂隙实时展示进度轨与重力极性 |
| 倒悬圣殿四重机关 | `docs/shot-sanctum-mechanics.png` | 第 7 段实机：反向重力区、巡航锯齿、单向阀与双角色异步穿越 |
| 八段全通评级回顾 | `docs/shot-campaign-recap.png` | 终章结算实机：S/A/B 分段评级、得分明细与 S1–S8 全程逐段回顾表 |

![移动端双世界重力翻转](./docs/shot-gameplay-flip.png)
![倒悬圣殿四重机关](./docs/shot-sanctum-mechanics.png)
![八段全通评级回顾](./docs/shot-campaign-recap.png)

## 玩法与 8 段回廊

屏幕上下是镜像的两半回廊，下界「青架」与上界「绛架」共用同一组输入且站位水平错开 3 格。按翻转键时整条回廊的重力方向同步对调，玩家需要同时预判两侧地形与落点：

- **核心操作机制**：支持二段跳、0.09 秒土狼时间（Coyote Time）、0.11 秒起跳输入缓冲与翻转吸附，兼顾手感与解谜精度。
- **裂隙进度轨与极性指示**：中线裂隙内置本段推进条、房间节点刻度、残碑点位与当前重力极性（正向 / 倒悬）。
- **四重递进机关（8 段 4 套生态）**：
  1. **段 1–2 · 苔石回廊（`pack1`）**：入口长廊（重力翻转教学）与镜像浅廊（**镜像平台**：金色正向凝实、青色翻转凝实）。
  2. **段 3–4 · 琥珀钟楼（`pack2`）**：单向闸门与错位双桥（**单向阀**：顺箭头穿过、回落即锁实站稳）。
  3. **段 5–6 · 翠影机枢（`pack3`）**：巡刃回廊与机枢裂谷（**移动尖刺**：履带、旋转锯齿与无人机巡航）。
  4. **段 7–8 · 倒悬圣殿（`pack4`）**：逆流禁区与倒悬终章（**反向重力区**：局部重力倒置，四重机关合奏）。
- **评级、结算回顾与失败指导**：每段 3 点体力、5 块隐藏残碑；过关结算展示 S/A/B 评级、得分明细与终章 8 段逐段回顾，标题选段持久化保留各段最高评级；体力耗尽时自动诊断失误角色与障碍并给出本段针对提示。

## 操作说明

| 动作 | 键盘 | 触屏（390×844 竖屏 / 844×390 横屏） |
| --- | --- | --- |
| 左右移动 | `←` `→` / `A` `D` | 左下角方向按键 |
| 跳跃 / 二段跳 | `Space` / `W` / `↑` / `K` | 右下角「跳跃」键 |
| 翻转重力 | `Shift` / `F` / `J` | 右下角「翻转」键 |
| 暂停 / 继续 | `P` / `Esc` | 顶部 HUD 暂停图标（切后台自动暂停） |
| 静音 / 开启声音 | `M` | 顶部 HUD 音量图标 / 暂停菜单 |
| 开关新手引导 | `H` | 引导条「不再提示」或标题/暂停页切换 |
| 重开本段 | `R` | 暂停页或结算页「重来本段」 |

## 构建与本地运行

本项目采用纯静态原生 ES Modules，**无需安装 npm 依赖，也无需编译构建**，仓库根目录即直接可部署的静态产物目录。

使用任意本地静态 HTTP 服务启动（请勿直接双击 `file://` 打开，浏览器会拦截 ES Modules 与音频加载）：

```bash
# 方式一：Python 3（推荐）
cd E:/WorkSpace/games/upside-rift
python -m http.server 8412
# 浏览器访问 http://127.0.0.1:8412/
```

```bash
# 方式二：Node.js（若本机已安装 npx）
npx serve -l 8412 .
```

自动化回归验收（需安装 Python Playwright）：

```bash
python tools/verify_p3.py
```

## 目录结构与资源分包

```text
index.html              三态界面外壳（标题/暂停/结算）+ HUD + 触控板 + 版本标记
styles.css              响应式布局（桌面端、390×844 竖屏与 844×390 横屏零溢出）
src/main.js             启动入口、首屏加载、切后台自动暂停与主循环
src/game.js             核心状态机、计分评级、8 段回顾与失败诊断
src/core/config.js      逻辑分辨率、物理常量、计分参数与版本号（v1.0.0）
src/core/physics.js     轴分离瓦片碰撞、单向阀与镜像块判定
src/core/character.js   双角色物理、反向重力区与受击/死亡事件
src/core/level.js       关卡网格、巡航尖刺与残碑查询
src/core/input.js       键盘与多点触屏按键输入
src/core/loader.js      分包资源加载器（core + pack1 首屏，pack2–pack4 按段懒加载）
src/core/storage.js     本地存档（最高分、解锁进度、最快全通、各段最佳评级）
src/data/segments.js    8 段回廊与 4 套生态注册表
src/data/pack1..4Levels.js  第 1–8 段关卡数据
src/render/renderer.js  双世界镜像渲染、裂隙进度轨与粒子/冲击波对象池
src/audio/audio.js      Web Audio 真实音效解码、变体调度与静音控制
src/ui/ui.js            HUD、选段评级预览、引导条、暂停与结算回顾层
assets/packs/core/      常驻 UI 图标与系统音效
assets/packs/pack1..4/  4 套生态按段懒加载贴图与真实 WAV/OGG 音效
docs/                   宣传截图与 P3 验收证据
tools/                  Playwright 自动化实玩与回归验证脚本
```

`src/core/loader.js` 根据 `assets/packs/<pack>/manifest.json` 按需加载：启动仅拉取 `core` 与 `pack1`（第 1–2 段），进入第 3 / 5 / 7 段时再懒加载 `pack2` / `pack3` / `pack4`，避免首屏阻塞。

## 许可

- **原创代码**：本项目全部 HTML / CSS / JavaScript 代码为原创实现，无第三方运行库或外链 CDN。
- **第三方素材**：`assets/` 内全部 67 个图片与音频素材均为 **CC0 1.0**（公共领域），取自 Kenney（Pixel Platformer / Tiny Dungeon / UI Pack / Game Icons / RPG Audio / Interface Sounds）及 Juhani Junkala 的 *512 Sound Effects (8-bit)*。逐文件来源与许可清单详见 [LICENSES.md](./LICENSES.md)。

## 项目文档

- 开发计划与阶段验收：[PLAN.md](./PLAN.md)
- 当前进度状态：[status.json](./status.json)
- 第三方素材许可清单：[LICENSES.md](./LICENSES.md)
