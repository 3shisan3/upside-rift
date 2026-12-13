# 倒悬回廊 (`upside-rift`)

双角色共享一条重力的翻转平台解谜：屏幕上下是镜像的两半回廊，两个角色分别站在两侧地面上。
按翻转键，整条回廊上下对调——一个角色坠落的同时另一个被抛起，玩家必须同时规划两侧落点。

- **技术栈**：原生 ES Modules + Canvas 2D（无 npm、无构建链、无外链 CDN）
- **线上地址**：https://3shisan3.github.io/upside-rift/
- **当前阶段**：P0 可玩骨架（第 1 段回廊 3 个房间）

## 玩法

- 两个角色共用同一组输入，但站位错开 3 格：同一秒里一个在跨断桥，另一个可能还在地刺前。
- **跳跃**：二段跳；离地 0.09 秒内起跳仍算数（土狼时间），落地前 0.11 秒按下会被记住（输入缓冲）。
- **翻转**：上下重力整体反向。翻转瞬间朝新地面吸附 5px；若脚下没有落脚面，角色会穿过中线裂隙坠落。
- **危险**：地刺、断桥缺口、中线通风口。任一角色失手，整段回到段首，体力减一；体力归零即结算失败。
- **残碑**：每段 5 块，多半挂在木梁下面，只有翻转倒挂才够得到。

## 操作

| 动作 | 键盘 | 触屏 |
| --- | --- | --- |
| 左右移动 | ← → / A D | 左下 两个方向键 |
| 跳跃 / 二段跳 | Space / W / K | 右下 粉色「跳跃」 |
| 翻转重力 | Shift / F / J | 右下 绿色「翻转」 |
| 重开本段 | R | 结算页「重来」 |

## 本地运行

项目是纯静态站点，仓库根目录就是产物目录：

```bash
cd E:/WorkSpace/games/upside-rift
python -m http.server 8412
# 浏览器打开 http://127.0.0.1:8412/
```

（必须用 http 服务打开，`file://` 下 ES Modules 会被浏览器拦截。）

## 目录结构

```
index.html            三态界面外壳 + HUD
styles.css            布局、按钮、覆盖层
src/main.js           启动与主循环
src/game.js           状态机：title / playing / dying / result
src/core/config.js    逻辑分辨率与物理常量
src/core/physics.js   轴分离瓦片碰撞
src/core/character.js 角色（重力方向由世界统一给出）
src/core/level.js     关卡网格与查询
src/core/input.js     键盘 + 触屏
src/core/loader.js    资源包加载（core 常驻、回廊按段懒加载）
src/data/segment1.js  第 1 段回廊数据（3 个房间）
src/data/segments.js  段注册表（为 8 段预留）
src/render/renderer.js 镜像双世界渲染
src/audio/audio.js    WebAudio 音效（按事件取变体）
src/ui/ui.js          HUD 与开始/结算界面
assets/packs/core/    常驻资源包（UI 图标、按钮音、通关/失败音）
assets/packs/segment1/ 第 1 段资源包（瓦片、角色、天空、残碑、9 类事件音效）
tools/                验收脚本（Playwright 冒烟 / 自动通关）
```

## 资源分包

`assets/packs/<pack>/manifest.json` 描述该包的图片与音频，`src/core/loader.js` 按需加载。
`core` 在启动时加载，回廊包在进入该段时加载——后续 8 段各占一个包，互不拖累首屏。

## 许可

游戏代码为本项目原创。第三方素材全部 CC0，逐文件来源见 [LICENSES.md](./LICENSES.md)：
Kenney Pixel Platformer / Tiny Dungeon / UI Pack / Game Icons / RPG Audio，以及 Juhani Junkala 的 512 Sound Effects（8-bit）。

## 项目文档

- 开发阶段与验收清单：[PLAN.md](./PLAN.md)
- 当前进度状态：[status.json](./status.json)
