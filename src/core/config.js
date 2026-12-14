// 全局常量：逻辑分辨率、瓦片尺寸、物理参数、计分与存档常量
export const TS = 18;                 // 瓦片边长（逻辑像素）
export const LANE_ROWS = 18;          // 单侧回廊高度（瓦片行数）
export const LANE_H = TS * LANE_ROWS; // 324
export const VIEW_W = 360;            // 逻辑视口宽（20 格）
export const VIEW_H = LANE_H * 2;     // 648，上下两条回廊

export const PHYS = {
  GRAV: 1500,
  MOVE: 190,
  ACCEL: 1600,
  FRICTION: 2400,
  JUMP: 520,
  DJUMP: 430,
  MAX_FALL: 900,
  COYOTE: 0.09,   // 离开地面后的起跳宽限
  BUFFER: 0.11,   // 落地前预输入
  FLIP_CD: 0.18,  // 翻转冷却（防连点）
  SNAP: 5,        // 翻转后向新地面吸附的最大距离（px）
  CHAR_W: 12,
  CHAR_H: 18,
};

export const SCORE = {
  RELIC: 100,
  ROOM: 50,
  SEG_BASE: 500,
  LIFE_BONUS: 80,
  NO_DEATH_BONUS: 200,
  TIME_PAR: 90,
  TIME_RATE: 6,
  CAMPAIGN_CLEAR: 1000,
};

export const SEGMENT_TOTAL = 8;   // 全集 8 段回廊
export const LIVES = 3;           // 每段体力
export const STEP = 1 / 120;      // 固定物理步长
export const SAVE_KEY = 'upside-rift:save:v1';
export const MUTE_KEY = 'upside-rift:mute';
export const VERSION = 'p1-20261214';
