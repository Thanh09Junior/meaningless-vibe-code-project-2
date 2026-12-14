import type { StageConfig } from '../types';

/**
 * Stage 1: REDLINE METROPOLIS (Horizontal Run-and-Gun)
 * Pacing:
 * - Zone 1 (0..1000): Safe introduction to movement, 8-way aim, explosive barrels, runners, first weapon pod (Machine Gun).
 * - Zone 2 (1000..1900): Introduces first small pit safely, elevated platforms, snipers, wall turrets, Spread pod, Checkpoint 1.
 * - Zone 3 (1900..2900): Industrial overpass with flyers, grenadiers, barricades, Laser capsule, Barrier pod, Shield units, Checkpoint 2.
 * - Zone 4 (2900..3650): Armored Walker Mini-Boss encounter + Homing pod & Rapid Fire capsule.
 * - Zone 5 (3650..4200): Final gauntlet into Boss Arena (x=3840) vs IRON COLOSSUS.
 */
export const STAGE_1: StageConfig = {
  id: 1,
  code: 'STAGE 01',
  name: 'REDLINE METROPOLIS',
  subtitle: 'OCCUPIED HIGHWAY SECTOR',
  type: 'horizontal',
  width: 4224,
  height: 216,
  groundY: 184,
  bossArenaStart: 3840,
  theme: 'city',
  bossId: 'colossus',
  bossName: 'IRON COLOSSUS',
  startX: 44,
  startY: 184 - 28,
  platforms: [
    // Zone 1: Safe elevated catwalks
    { x: 240, y: 140, w: 96, h: 6, oneWay: true },
    { x: 520, y: 140, w: 104, h: 6, oneWay: true },
    { x: 680, y: 104, w: 96, h: 6, oneWay: true },

    // Zone 2: Bridge gap crossing (safe wide jump + high catwalk)
    { x: 980, y: 140, w: 120, h: 6, oneWay: true },
    { x: 1140, y: 102, w: 108, h: 6, oneWay: true },
    { x: 1310, y: 140, w: 120, h: 6, oneWay: true },
    { x: 1520, y: 140, w: 104, h: 6, oneWay: true },
    { x: 1680, y: 100, w: 110, h: 6, oneWay: true },

    // Zone 3: Overpass & turret tiers
    { x: 1960, y: 140, w: 124, h: 6, oneWay: true },
    { x: 2150, y: 100, w: 112, h: 6, oneWay: true },
    { x: 2340, y: 140, w: 116, h: 6, oneWay: true },
    { x: 2560, y: 140, w: 116, h: 6, oneWay: true },
    { x: 2730, y: 102, w: 110, h: 6, oneWay: true },

    // Zone 4: Mini-boss courtyard & upper flanking decks
    { x: 3000, y: 140, w: 104, h: 6, oneWay: true },
    { x: 3200, y: 104, w: 110, h: 6, oneWay: true },
    { x: 3440, y: 140, w: 116, h: 6, oneWay: true },
    { x: 3620, y: 104, w: 110, h: 6, oneWay: true },

    // Boss Arena platforms (for dodging sweeping laser & hitting head/core)
    { x: 3876, y: 142, w: 72, h: 6, oneWay: true },
    { x: 3972, y: 102, w: 72, h: 6, oneWay: true },
  ],
  pits: [
    // Introduced safely after Zone 1 with overhead platform option
    { x: 1220, w: 56 },
    { x: 2475, w: 62 },
  ],
  hazards: [],
  props: [
    // Zone 1 barrels & Machine Gun flying pod
    { kind: 'barrel', x: 220, y: 184 - 22 },
    { kind: 'barrel', x: 460, y: 184 - 22 },
    { kind: 'pod_trigger', x: 380, y: 66, pickup: 'M' },

    // Zone 2 Spread capsule & Barrier flying pod
    { kind: 'capsule', x: 1185, y: 74, pickup: 'S' },
    { kind: 'barrel', x: 1460, y: 184 - 22 },
    { kind: 'pod_trigger', x: 1620, y: 62, pickup: 'B' },

    // Zone 3 barricades, Laser capsule, Rapid Fire pod
    { kind: 'barricade', x: 1930, y: 184 - 28 },
    { kind: 'capsule', x: 2195, y: 72, pickup: 'L' },
    { kind: 'barricade', x: 2310, y: 184 - 28 },
    { kind: 'pod_trigger', x: 2620, y: 66, pickup: 'RF' },

    // Zone 4 Homing capsule & barrel
    { kind: 'barrel', x: 3090, y: 184 - 22 },
    { kind: 'capsule', x: 3245, y: 76, pickup: 'H' },
    { kind: 'pod_trigger', x: 3580, y: 64, pickup: 'S' },
  ],
  checkpoints: [
    { id: 1, triggerPos: 1360, respawnX: 1380, respawnY: 184 - 28 },
    { id: 2, triggerPos: 2680, respawnX: 2700, respawnY: 184 - 28 },
    { id: 3, triggerPos: 3740, respawnX: 3760, respawnY: 184 - 28 },
  ],
  spawns: [
    // Zone 1: Runners & first sniper
    { type: 'runner', x: 320, y: 184 - 24 },
    { type: 'runner', x: 480, y: 184 - 24 },
    { type: 'sniper', x: 560, y: 140 - 24 },
    { type: 'runner', x: 640, y: 184 - 24 },
    { type: 'runner', x: 760, y: 184 - 24, minDifficulty: 'normal' },
    { type: 'sniper', x: 720, y: 104 - 24, minDifficulty: 'hard' },

    // Zone 2: Wall turrets, ambushers, snipers
    { type: 'wall_turret', x: 960, y: 184 - 20 },
    { type: 'runner', x: 1040, y: 184 - 24 },
    { type: 'ambusher', x: 1120, y: 184 - 20 },
    { type: 'sniper', x: 1180, y: 102 - 24 },
    { type: 'flyer', x: 1390, y: 74 },
    { type: 'runner', x: 1490, y: 184 - 24 },
    { type: 'wall_turret', x: 1620, y: 184 - 20, minDifficulty: 'normal' },
    { type: 'ambusher', x: 1750, y: 184 - 20 },

    // Zone 3: Flyers, grenadiers, rotating cannon, shield unit
    { type: 'grenadier', x: 2010, y: 140 - 24 },
    { type: 'flyer', x: 2110, y: 66 },
    { type: 'rotating_cannon', x: 2220, y: 184 - 22 },
    { type: 'shield_unit', x: 2380, y: 184 - 30 },
    { type: 'flyer', x: 2540, y: 70, minDifficulty: 'normal' },
    { type: 'grenadier', x: 2610, y: 140 - 24 },
    { type: 'sniper', x: 2770, y: 102 - 24 },
    { type: 'runner', x: 2840, y: 184 - 24, minDifficulty: 'hard' },

    // Zone 4: Mounted Mini-Boss + support
    { type: 'mini_boss', x: 3180, y: 184 - 40 },
    { type: 'flyer', x: 3120, y: 64, minDifficulty: 'normal' },
    { type: 'runner', x: 3340, y: 184 - 24 },

    // Zone 5: Final approach to Iron Colossus
    { type: 'shield_unit', x: 3500, y: 184 - 30 },
    { type: 'rotating_cannon', x: 3600, y: 184 - 22 },
    { type: 'ambusher', x: 3680, y: 184 - 20, minDifficulty: 'normal' },
    { type: 'flyer', x: 3720, y: 68, minDifficulty: 'hard' },
  ],
};

export const STAGE_2: StageConfig = {
  id: 2,
  code: 'STAGE 02',
  name: 'REACTOR SHAFT ZERO',
  subtitle: 'VERTICAL CORE ASCENT',
  type: 'vertical',
  width: 384,
  height: 1460,
  groundY: 1440,
  bossArenaStart: 0,
  theme: 'reactor',
  bossId: 'sentinel',
  bossName: 'CORE SENTINEL',
  startX: 180,
  startY: 1440 - 28,
  platforms: [
    // Lower climb (y=1400 down to y=1040) — 40px vertical step spacing (max jump ~57px)
    { x: 40, y: 1400, w: 120, h: 6, oneWay: true },
    { x: 224, y: 1400, w: 120, h: 6, oneWay: true },
    { x: 120, y: 1360, w: 144, h: 6, oneWay: true },
    { x: 30, y: 1320, w: 112, h: 6, oneWay: true },
    { x: 242, y: 1320, w: 112, h: 6, oneWay: true },
    { x: 130, y: 1280, w: 124, h: 6, oneWay: true },
    { x: 32, y: 1240, w: 120, h: 6, oneWay: true },
    { x: 232, y: 1240, w: 120, h: 6, oneWay: true },
    { x: 116, y: 1200, w: 152, h: 6, oneWay: true },
    { x: 36, y: 1160, w: 110, h: 6, oneWay: true },
    { x: 238, y: 1160, w: 110, h: 6, oneWay: true },
    { x: 110, y: 1120, w: 164, h: 6, oneWay: true },
    // Checkpoint 1 full deck
    { x: 24, y: 1080, w: 336, h: 6, oneWay: true },

    // Mid climb (y=1040 down to y=640)
    { x: 44, y: 1040, w: 112, h: 6, oneWay: true },
    { x: 228, y: 1040, w: 112, h: 6, oneWay: true },
    { x: 124, y: 1000, w: 136, h: 6, oneWay: true },
    { x: 28, y: 960, w: 116, h: 6, oneWay: true },
    { x: 240, y: 960, w: 116, h: 6, oneWay: true },
    { x: 120, y: 920, w: 144, h: 6, oneWay: true },
    { x: 36, y: 880, w: 118, h: 6, oneWay: true },
    { x: 230, y: 880, w: 118, h: 6, oneWay: true },
    { x: 112, y: 840, w: 160, h: 6, oneWay: true },
    { x: 28, y: 800, w: 112, h: 6, oneWay: true },
    { x: 244, y: 800, w: 112, h: 6, oneWay: true },
    { x: 116, y: 760, w: 152, h: 6, oneWay: true },
    // Checkpoint 2 full deck (Mini-boss landing)
    { x: 24, y: 720, w: 336, h: 6, oneWay: true },

    // Upper climb (y=680 down to Boss Arena floor y=184)
    { x: 40, y: 680, w: 116, h: 6, oneWay: true },
    { x: 228, y: 680, w: 116, h: 6, oneWay: true },
    { x: 120, y: 640, w: 144, h: 6, oneWay: true },
    { x: 32, y: 600, w: 118, h: 6, oneWay: true },
    { x: 234, y: 600, w: 118, h: 6, oneWay: true },
    { x: 116, y: 560, w: 152, h: 6, oneWay: true },
    { x: 36, y: 520, w: 112, h: 6, oneWay: true },
    { x: 236, y: 520, w: 112, h: 6, oneWay: true },
    { x: 116, y: 480, w: 152, h: 6, oneWay: true },
    { x: 32, y: 440, w: 118, h: 6, oneWay: true },
    { x: 234, y: 440, w: 118, h: 6, oneWay: true },
    { x: 120, y: 400, w: 144, h: 6, oneWay: true },
    { x: 36, y: 360, w: 116, h: 6, oneWay: true },
    { x: 232, y: 360, w: 116, h: 6, oneWay: true },
    { x: 116, y: 320, w: 152, h: 6, oneWay: true },
    { x: 40, y: 280, w: 112, h: 6, oneWay: true },
    { x: 232, y: 280, w: 112, h: 6, oneWay: true },
    { x: 112, y: 240, w: 160, h: 6, oneWay: true },
    // Boss Arena Main Floor + dodging side ledges
    { x: 20, y: 192, w: 344, h: 6, oneWay: true },
    { x: 44, y: 150, w: 80, h: 6, oneWay: true },
    { x: 260, y: 150, w: 80, h: 6, oneWay: true },
  ],
  pits: [],
  hazards: [
    // Rhythmic plasma steam vents (telegraphed warn glow before active jet)
    {
      id: 'sv1',
      kind: 'steam_vent',
      x: 16,
      y: 1226,
      w: 88,
      h: 12,
      period: 3.4,
      activeDur: 0.85,
      warnDur: 0.9,
      phaseOffset: 0,
    },
    {
      id: 'sv2',
      kind: 'steam_vent',
      x: 280,
      y: 946,
      w: 88,
      h: 12,
      period: 3.2,
      activeDur: 0.85,
      warnDur: 0.9,
      phaseOffset: 1.2,
    },
    {
      id: 'sv3',
      kind: 'steam_vent',
      x: 16,
      y: 586,
      w: 88,
      h: 12,
      period: 3.0,
      activeDur: 0.85,
      warnDur: 0.9,
      phaseOffset: 0.6,
    },
    {
      id: 'sv4',
      kind: 'steam_vent',
      x: 280,
      y: 346,
      w: 88,
      h: 12,
      period: 3.0,
      activeDur: 0.85,
      warnDur: 0.9,
      phaseOffset: 1.8,
    },
  ],
  props: [
    { kind: 'capsule', x: 184, y: 1336, pickup: 'S' },
    { kind: 'capsule', x: 56, y: 1136, pickup: 'H' },
    { kind: 'capsule', x: 184, y: 976, pickup: 'L' },
    { kind: 'capsule', x: 300, y: 776, pickup: 'B' },
    { kind: 'capsule', x: 184, y: 536, pickup: 'RF' },
    { kind: 'capsule', x: 64, y: 256, pickup: 'M' },
  ],
  checkpoints: [
    { id: 1, triggerPos: 1080, respawnX: 180, respawnY: 1080 - 28 },
    { id: 2, triggerPos: 720, respawnX: 180, respawnY: 720 - 28 },
    { id: 3, triggerPos: 240, respawnX: 180, respawnY: 240 - 28 },
  ],
  spawns: [
    { type: 'wall_turret', x: 22, y: 1310 },
    { type: 'sniper', x: 270, y: 1240 - 24 },
    { type: 'flyer', x: 190, y: 1180 },
    { type: 'rotating_cannon', x: 336, y: 1110 },
    { type: 'wall_turret', x: 22, y: 1030 },
    { type: 'grenadier', x: 260, y: 960 - 24 },
    { type: 'flyer', x: 150, y: 890, minDifficulty: 'normal' },
    { type: 'rotating_cannon', x: 336, y: 830 },
    { type: 'mini_boss', x: 170, y: 720 - 40 },
    { type: 'sniper', x: 60, y: 600 - 24 },
    { type: 'wall_turret', x: 338, y: 550 },
    { type: 'shield_unit', x: 170, y: 480 - 30 },
    { type: 'flyer', x: 120, y: 420 },
    { type: 'rotating_cannon', x: 22, y: 350, minDifficulty: 'normal' },
    { type: 'grenadier', x: 260, y: 280 - 24, minDifficulty: 'hard' },
  ],
};

export const STAGE_3: StageConfig = {
  id: 3,
  code: 'STAGE 03',
  name: 'ORBITAL MAGLEV EXPRESS',
  subtitle: 'HIGH-SPEED RAIL INTERCEPT',
  type: 'autoscroll',
  width: 3456,
  height: 216,
  groundY: 184,
  bossArenaStart: 3072,
  autoScrollSpeed: 54,
  theme: 'maglev',
  bossId: 'valkyrie',
  bossName: 'VALKYRIE-X DREADNOUGHT',
  startX: 54,
  startY: 184 - 28,
  platforms: [
    // Raised cargo car roofs (alternative routes above train deck)
    { x: 320, y: 140, w: 110, h: 6, oneWay: true },
    { x: 680, y: 140, w: 120, h: 6, oneWay: true },
    { x: 1080, y: 140, w: 112, h: 6, oneWay: true },
    { x: 1420, y: 140, w: 124, h: 6, oneWay: true },
    { x: 1820, y: 140, w: 120, h: 6, oneWay: true },
    { x: 2220, y: 140, w: 116, h: 6, oneWay: true },
    { x: 2640, y: 140, w: 120, h: 6, oneWay: true },
    // Boss arena elevated roof ledges
    { x: 3120, y: 140, w: 80, h: 6, oneWay: true },
    { x: 3228, y: 104, w: 76, h: 6, oneWay: true },
  ],
  pits: [
    // Train car coupling gaps (44-52px wide — clean crisp jumps!)
    { x: 520, w: 46 },
    { x: 980, w: 48 },
    { x: 1620, w: 50 },
    { x: 2120, w: 50 },
    { x: 2540, w: 52 },
  ],
  hazards: [
    // Low overhead rail gantries: bottom edge at y=168 -> standing player hits, PRONE ducks cleanly under!
    {
      id: 'gn1',
      kind: 'gantry',
      x: 860,
      y: 132,
      w: 42,
      h: 36,
      period: 1,
      activeDur: 1,
      warnDur: 0,
      phaseOffset: 0,
    },
    {
      id: 'gn2',
      kind: 'gantry',
      x: 1320,
      y: 132,
      w: 42,
      h: 36,
      period: 1,
      activeDur: 1,
      warnDur: 0,
      phaseOffset: 0,
    },
    {
      id: 'gn3',
      kind: 'gantry',
      x: 2020,
      y: 132,
      w: 46,
      h: 36,
      period: 1,
      activeDur: 1,
      warnDur: 0,
      phaseOffset: 0,
    },
    {
      id: 'gn4',
      kind: 'gantry',
      x: 2440,
      y: 132,
      w: 46,
      h: 36,
      period: 1,
      activeDur: 1,
      warnDur: 0,
      phaseOffset: 0,
    },
  ],
  props: [
    { kind: 'pod_trigger', x: 280, y: 66, pickup: 'M' },
    { kind: 'barrel', x: 640, y: 184 - 22 },
    { kind: 'pod_trigger', x: 1040, y: 62, pickup: 'H' },
    { kind: 'capsule', x: 1470, y: 112, pickup: 'L' },
    { kind: 'pod_trigger', x: 1840, y: 64, pickup: 'B' },
    { kind: 'barrel', x: 2290, y: 184 - 22 },
    { kind: 'pod_trigger', x: 2660, y: 64, pickup: 'S' },
    { kind: 'capsule', x: 2940, y: 112, pickup: 'RF' },
  ],
  checkpoints: [
    { id: 1, triggerPos: 1140, respawnX: 1160, respawnY: 184 - 28 },
    { id: 2, triggerPos: 2200, respawnX: 2220, respawnY: 184 - 28 },
    { id: 3, triggerPos: 2960, respawnX: 2980, respawnY: 184 - 28 },
  ],
  spawns: [
    { type: 'runner', x: 340, y: 184 - 24 },
    { type: 'flyer', x: 460, y: 74 },
    { type: 'sniper', x: 720, y: 140 - 24 },
    { type: 'ambusher', x: 780, y: 184 - 20 },
    { type: 'flyer', x: 1120, y: 66 },
    { type: 'grenadier', x: 1140, y: 140 - 24 },
    { type: 'rotating_cannon', x: 1260, y: 184 - 22 },
    { type: 'shield_unit', x: 1480, y: 184 - 30 },
    { type: 'flyer', x: 1720, y: 72, minDifficulty: 'normal' },
    { type: 'wall_turret', x: 1880, y: 140 - 20 },
    { type: 'runner', x: 1940, y: 184 - 24 },
    { type: 'mini_boss', x: 2300, y: 184 - 40 },
    { type: 'flyer', x: 2680, y: 68 },
    { type: 'shield_unit', x: 2740, y: 184 - 30 },
    { type: 'ambusher', x: 2860, y: 184 - 20, minDifficulty: 'normal' },
    { type: 'sniper', x: 2920, y: 184 - 24, minDifficulty: 'hard' },
  ],
};

export const STAGES: StageConfig[] = [STAGE_1, STAGE_2, STAGE_3];

export function getStageById(id: number): StageConfig {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
