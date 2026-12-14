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

export const STAGES: StageConfig[] = [STAGE_1];

export function getStageById(id: number): StageConfig {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
