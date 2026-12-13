# 第三方素材许可清单（LICENSES）

本项目所有第三方素材均随仓库一起发布，运行时不加载任何外链 / CDN。
原始字节直接 vendor 到 `assets/packs/`，未转码、未降质（音频保留原 WAV/OGG 字节，图片仅做裁切）。

## 1. Kenney Pixel Platformer 1.2 — CC0

- 来源：https://kenney.nl/assets/pixel-platformer
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0（公共领域，可商用，无需署名；此处署名出于礼貌）
- 用途：地形瓦片、悬空木梁、地刺、终点门、背景天空、两个角色（青架 / 绛架）、HUD 心形

| 文件 | 说明 |
| --- | --- |
| `assets/packs/segment1/img/tiles.png` | 原 `Tilemap/tilemap_packed.png` 原字节（360×162，20×9 格，18px 瓦片） |
| `assets/packs/segment1/img/chars.png` | 原 `Tilemap/tilemap-characters_packed.png` 原字节（216×72，24px 角色帧） |
| `assets/packs/segment1/img/bg-sky.png` | 从 `Tilemap/tilemap-backgrounds_packed.png` 裁出的 80×72 天空条 |
| `assets/packs/core/ui/heart-full.png` | 从 tiles.png 裁出 18×18 心形（满） |
| `assets/packs/core/ui/heart-empty.png` | 从 tiles.png 裁出 18×18 心形（空） |

## 2. Kenney Tiny Dungeon 1.0 — CC0

- 来源：https://kenney.nl/assets/tiny-dungeon
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0
- 用途：可拾取道具「残碑」

| 文件 | 说明 |
| --- | --- |
| `assets/packs/segment1/img/relic.png` | 从 `Tilemap/tilemap_packed.png` 裁出的 16px 石块，放大 4 倍供 18px 世界使用 |

## 3. Kenney UI Pack 2.0 — CC0

- 来源：https://kenney.nl/assets/ui-pack
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0
- 用途：开始/结算按钮、触屏方向与动作键

| 文件 | 说明 |
| --- | --- |
| `assets/packs/core/ui/btn.png` | `PNG/Blue/Default/button_rectangle_depth_flat.png` |
| `assets/packs/core/ui/btn-border.png` | `PNG/Blue/Default/button_rectangle_depth_border.png` |
| `assets/packs/core/ui/pad.png` | `PNG/Blue/Default/button_round_flat.png` |
| `assets/packs/core/ui/pad-depth.png` | `PNG/Blue/Default/button_round_depth_flat.png` |

## 4. Kenney Game Icons — CC0

- 来源：https://kenney.nl/assets/game-icons
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0
- 用途：HUD 图标（静音、暂停、方向箭头、重开）

| 文件 | 说明 |
| --- | --- |
| `assets/packs/core/ui/sound-on.png` | `PNG/White/1x/audioOn.png` |
| `assets/packs/core/ui/sound-off.png` | `PNG/White/1x/audioOff.png` |
| `assets/packs/core/ui/pause.png` | `PNG/White/1x/pause.png` |
| `assets/packs/core/ui/arrow-left.png` | `PNG/White/1x/arrowLeft.png` |
| `assets/packs/core/ui/arrow-right.png` | `PNG/White/1x/arrowRight.png` |
| `assets/packs/core/ui/arrow-up.png` | `PNG/White/1x/arrowUp.png` |
| `assets/packs/core/ui/restart.png` | `PNG/White/1x/backward.png` |

## 5. Kenney RPG Audio — CC0

- 来源：https://kenney.nl/assets/rpg-audio
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0
- 用途：脚步与环境吱呀声（原始 OGG 字节）

| 文件 | 事件 |
| --- | --- |
| `assets/packs/segment1/audio/footstep00.ogg` | 脚步 1 |
| `assets/packs/segment1/audio/footstep02.ogg` | 脚步 2 |
| `assets/packs/segment1/audio/footstep05.ogg` | 脚步 3 |
| `assets/packs/segment1/audio/creak1.ogg` | 环境 1 |
| `assets/packs/segment1/audio/creak2.ogg` | 环境 2 |
| `assets/packs/segment1/audio/creak3.ogg` | 环境 3 |

## 6. The Essential Retro Video Game Sound Effects Collection (512 sounds) — CC0

- 来源：https://opengameart.org/content/512-sound-effects-8-bit-style
- 作者：Juhani Junkala (SubspaceAudio)
- 许可：CC0 1.0
- 用途：翻转 / 跳跃 / 落地 / 受击 / 死亡 / 拾取 / 通关 / 失败 / 按键（原始 44.1kHz 16bit WAV 字节）

| 文件 | 事件 |
| --- | --- |
| `assets/packs/segment1/audio/sfx_movement_portal1.wav` | 翻转 1 |
| `assets/packs/segment1/audio/sfx_movement_portal3.wav` | 翻转 2 |
| `assets/packs/segment1/audio/sfx_movement_jump1.wav` | 跳跃 1 |
| `assets/packs/segment1/audio/sfx_movement_jump10.wav` | 跳跃 2 |
| `assets/packs/segment1/audio/sfx_movement_jump14.wav` | 跳跃 3 |
| `assets/packs/segment1/audio/sfx_movement_jump10_landing.wav` | 落地 1 |
| `assets/packs/segment1/audio/sfx_movement_jump12_landing.wav` | 落地 2 |
| `assets/packs/segment1/audio/sfx_damage_hit1.wav` | 受击 |
| `assets/packs/segment1/audio/sfx_deathscream_robot1.wav` | 死亡 1 |
| `assets/packs/segment1/audio/sfx_deathscream_robot3.wav` | 死亡 2 |
| `assets/packs/segment1/audio/sfx_coin_single1.wav` | 拾取 1 |
| `assets/packs/segment1/audio/sfx_coin_single2.wav` | 拾取 2 |
| `assets/packs/segment1/audio/sfx_coin_single3.wav` | 拾取 3 |
| `assets/packs/core/audio/sfx_sounds_fanfare1.wav` | 通关 |
| `assets/packs/core/audio/sfx_sounds_error1.wav` | 失败 |
| `assets/packs/core/audio/sfx_sounds_button1.wav` | 按键 1 |
| `assets/packs/core/audio/sfx_sounds_button3.wav` | 按键 2 |

## 7. 字体

不使用第三方字体文件，界面文字走系统字体栈（system-ui / PingFang SC / Microsoft YaHei），无需额外许可。

## 8. 代码

全部游戏代码为本项目原创（原生 ES Modules + Canvas 2D），无第三方运行库、无 npm 依赖。
