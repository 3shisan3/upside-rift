# 第三方素材许可清单（LICENSES）

本项目所有第三方素材均随仓库一起发布，运行时不加载任何外链 / CDN。
全部素材复用自本地共享库 `E:\Dev\Assets\`（全部 CC0 1.0），原始字节直接 vendor 到 `assets/packs/`，音频保留原 WAV/OGG 字节，背景图仅做裁切。

## 1. Kenney Pixel Platformer 1.2 — CC0

- 来源：https://kenney.nl/assets/pixel-platformer
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0（公共领域，可商用，无需署名；此处署名出于礼貌）
- 用途：地形瓦片、悬空木梁、镜像机关块、单向阀管道、地刺、终点门、三套背景天空、两个角色与移动尖刺巡航敌机、HUD 心形

| 文件 | 说明 |
| --- | --- |
| `assets/packs/pack1/img/tiles.png` | 原 `Tilemap/tilemap_packed.png`（360×162，20×9 格，18px 瓦片） |
| `assets/packs/pack1/img/chars.png` | 原 `Tilemap/tilemap-characters_packed.png`（216×72，24px 角色与锯齿/履带/无人机敌机帧） |
| `assets/packs/pack1/img/bg-sky.png` | 从 `Tilemap/tilemap-backgrounds_packed.png` 裁出的霜蓝天空条（段 1–2） |
| `assets/packs/pack2/img/bg-amber.png` | 从 `Tilemap/tilemap-backgrounds_packed.png` 裁出的琥珀黄昏背景条（48×72，段 3–4） |
| `assets/packs/pack3/img/bg-emerald.png` | 从 `Tilemap/tilemap-backgrounds_packed.png` 裁出的翠影深林背景条（48×72，段 5–6） |
| `assets/packs/core/ui/heart-full.png` | 从 `tilemap_packed.png` 裁出 18×18 心形（满） |
| `assets/packs/core/ui/heart-empty.png` | 从 `tilemap_packed.png` 裁出 18×18 心形（空） |

## 2. Kenney Tiny Dungeon 1.0 — CC0

- 来源：https://kenney.nl/assets/tiny-dungeon
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0
- 用途：可拾取残碑、石砖/铁栅/轨道与圣殿背景纹理

| 文件 | 说明 |
| --- | --- |
| `assets/packs/pack1/img/relic.png` | 从 `Tilemap/tilemap_packed.png` 裁出的 16px 残碑石块（4× 缩放供 18px 世界使用） |
| `assets/packs/pack2/img/dungeon.png` | 原 `Tilemap/tilemap_packed.png`（192×176，16px 地牢砖墙与机关轨道图集） |
| `assets/packs/pack4/img/bg-sanctum.png` | 从 `Tilemap/tilemap_packed.png` 裁出的 64×64 石砌拱廊圣殿背景（段 7–8） |

## 3. Kenney UI Pack 2.0 — CC0

- 来源：https://kenney.nl/assets/ui-pack
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0
- 用途：开始/暂停/结算按钮、触屏方向与动作键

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
- 用途：HUD 与浮层图标（静音、暂停、继续、帮助、关闭、奖杯、方向箭头、重开）

| 文件 | 说明 |
| --- | --- |
| `assets/packs/core/ui/sound-on.png` | `PNG/White/1x/audioOn.png` |
| `assets/packs/core/ui/sound-off.png` | `PNG/White/1x/audioOff.png` |
| `assets/packs/core/ui/pause.png` | `PNG/White/1x/pause.png` |
| `assets/packs/core/ui/play.png` | `PNG/White/1x/forward.png` |
| `assets/packs/core/ui/help.png` | `PNG/White/1x/question.png` |
| `assets/packs/core/ui/close.png` | `PNG/White/1x/cross.png` |
| `assets/packs/core/ui/trophy.png` | `PNG/White/1x/trophy.png` |
| `assets/packs/core/ui/arrow-left.png` | `PNG/White/1x/arrowLeft.png` |
| `assets/packs/core/ui/arrow-right.png` | `PNG/White/1x/arrowRight.png` |
| `assets/packs/core/ui/arrow-up.png` | `PNG/White/1x/arrowUp.png` |
| `assets/packs/core/ui/restart.png` | `PNG/White/1x/backward.png` |

## 5. Kenney RPG Audio — CC0

- 来源：https://kenney.nl/assets/rpg-audio
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0
- 用途：脚步、环境吱呀声、单向阀金属扣锁与闸门环境音（原始 OGG 字节）

| 文件 | 事件 |
| --- | --- |
| `assets/packs/pack1/audio/footstep00.ogg` | 脚步 1 |
| `assets/packs/pack1/audio/footstep02.ogg` | 脚步 2 |
| `assets/packs/pack1/audio/footstep05.ogg` | 脚步 3 |
| `assets/packs/pack1/audio/creak1.ogg` | 环境 1（段 1–2） |
| `assets/packs/pack1/audio/creak2.ogg` | 环境 2（段 1–2） |
| `assets/packs/pack1/audio/creak3.ogg` | 环境 3（段 1–2） |
| `assets/packs/pack2/audio/metalClick.ogg` | 单向阀通行 1（段 3–4） |
| `assets/packs/pack2/audio/metalLatch.ogg` | 单向阀通行 2（段 3–4） |
| `assets/packs/pack2/audio/doorOpen_1.ogg` | 钟楼环境 1（段 3–4） |
| `assets/packs/pack2/audio/doorClose_1.ogg` | 钟楼环境 2（段 3–4） |

## 6. Kenney Interface Sounds — CC0

- 来源：https://kenney.nl/assets/interface-sounds
- 作者：Kenney (www.kenney.nl)
- 许可：CC0 1.0
- 用途：引导开关与镜像平台相变提示音（原始 OGG 字节）

| 文件 | 事件 |
| --- | --- |
| `assets/packs/core/audio/toggle_001.ogg` | 设置/引导切换 1 |
| `assets/packs/core/audio/toggle_002.ogg` | 设置/引导切换 2 |
| `assets/packs/pack1/audio/switch_001.ogg` | 镜像平台切换 1 |
| `assets/packs/pack1/audio/switch_002.ogg` | 镜像平台切换 2 |

## 7. The Essential Retro Video Game Sound Effects Collection (512 sounds) — CC0

- 来源：https://opengameart.org/content/512-sound-effects-8-bit-style
- 作者：Juhani Junkala (SubspaceAudio)
- 许可：CC0 1.0
- 用途：翻转 / 跳跃 / 落地 / 受击 / 死亡 / 拾取 / 暂停 / 换段 / 终章通关 / 失败 / 机关与反向重力区音效（原始 44.1kHz 16bit WAV 字节）

| 文件 | 事件 |
| --- | --- |
| `assets/packs/core/audio/sfx_sounds_button1.wav` | 按键 1 |
| `assets/packs/core/audio/sfx_sounds_button3.wav` | 按键 2 |
| `assets/packs/core/audio/sfx_sounds_fanfare1.wav` | 阶段通关 |
| `assets/packs/core/audio/sfx_sounds_error1.wav` | 失败 |
| `assets/packs/core/audio/sfx_sounds_pause1_in.wav` | 暂停进入 |
| `assets/packs/core/audio/sfx_sounds_pause1_out.wav` | 暂停恢复 |
| `assets/packs/core/audio/sfx_sounds_powerup2.wav` | 换段贯通 |
| `assets/packs/pack1/audio/sfx_movement_portal1.wav` | 翻转 1 |
| `assets/packs/pack1/audio/sfx_movement_portal3.wav` | 翻转 2 |
| `assets/packs/pack1/audio/sfx_movement_jump1.wav` | 跳跃 1 |
| `assets/packs/pack1/audio/sfx_movement_jump10.wav` | 跳跃 2 |
| `assets/packs/pack1/audio/sfx_movement_jump14.wav` | 跳跃 3 |
| `assets/packs/pack1/audio/sfx_movement_jump10_landing.wav` | 落地 1 |
| `assets/packs/pack1/audio/sfx_movement_jump12_landing.wav` | 落地 2 |
| `assets/packs/pack1/audio/sfx_damage_hit1.wav` | 受击 |
| `assets/packs/pack1/audio/sfx_deathscream_robot1.wav` | 死亡 1 |
| `assets/packs/pack1/audio/sfx_deathscream_robot3.wav` | 死亡 2 |
| `assets/packs/pack1/audio/sfx_coin_single1.wav` | 拾取 1 |
| `assets/packs/pack1/audio/sfx_coin_single2.wav` | 拾取 2 |
| `assets/packs/pack1/audio/sfx_coin_single3.wav` | 拾取 3 |
| `assets/packs/pack3/audio/sfx_sounds_interaction12.wav` | 移动尖刺提示 1（段 5–6） |
| `assets/packs/pack3/audio/sfx_sounds_interaction19.wav` | 移动尖刺提示 2（段 5–6） |
| `assets/packs/pack3/audio/sfx_movement_portal4.wav` | 机枢翻转 1（段 5–6） |
| `assets/packs/pack3/audio/sfx_movement_portal5.wav` | 机枢翻转 2（段 5–6） |
| `assets/packs/pack4/audio/sfx_sounds_powerup7.wav` | 反向重力区进出 1（段 7–8） |
| `assets/packs/pack4/audio/sfx_sounds_powerup12.wav` | 反向重力区进出 2（段 7–8） |
| `assets/packs/pack4/audio/sfx_movement_portal6.wav` | 圣殿翻转（段 7–8） |
| `assets/packs/pack4/audio/sfx_sounds_fanfare3.wav` | 八段全通凯旋（段 7–8） |

## 8. 字体

不使用第三方字体文件，界面文字走系统字体栈（system-ui / PingFang SC / Microsoft YaHei），无需额外许可。

## 9. 代码

全部游戏代码为本项目原创（原生 ES Modules + Canvas 2D），无第三方运行库、无 npm 依赖。
