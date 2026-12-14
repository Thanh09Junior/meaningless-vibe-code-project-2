export type WeaponId = 'R' | 'M' | 'S' | 'L' | 'H';
export type PickupKind = WeaponId | 'B' | 'RF' | 'LIFE';

export type EnemyType =
  | 'runner'
  | 'sniper'
  | 'wall_turret'
  | 'rotating_cannon'
  | 'flyer'
  | 'grenadier'
  | 'ambusher'
  | 'shield_unit'
  | 'mini_boss';

export type DifficultyId = 'easy' | 'normal' | 'hard';
export type GameMode = '1p' | '2p';
export type StageType = 'horizontal' | 'vertical' | 'autoscroll';
export type MedalRank = 'S' | 'A' | 'B' | 'C';

export type GameScreen =
  | 'TITLE'
  | 'MODE_SELECT'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'STAGE_INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'CONTINUE'
  | 'GAME_OVER'
  | 'ENDING'
  | 'CREDITS';

export type InputAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'shoot'
  | 'aimLock'
  | 'pause';

export interface PlayerInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  shoot: boolean;
  aimLock: boolean;
  pause: boolean;
}

export interface FrameInput {
  p1: PlayerInputState;
  p2: PlayerInputState;
  p2Join?: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay: boolean;
  collapsing?: boolean;
}

export interface PitDef {
  x: number;
  w: number;
}

export interface HazardDef {
  id: string;
  kind: 'steam_vent' | 'gantry' | 'laser_gate';
  x: number;
  y: number;
  w: number;
  h: number;
  period: number;
  activeDur: number;
  warnDur: number;
  phaseOffset: number;
}

export interface PropDef {
  kind: 'barrel' | 'barricade' | 'capsule' | 'pod_trigger';
  x: number;
  y: number;
  pickup?: PickupKind;
}

export interface EnemySpawnDef {
  type: EnemyType;
  x: number;
  y: number;
  minDifficulty?: DifficultyId;
}

export interface CheckpointDef {
  id: number;
  triggerPos: number; // x for horizontal/autoscroll, y (descending from bottom) for vertical
  respawnX: number;
  respawnY: number;
}

export interface StageConfig {
  id: number; // 1, 2, 3
  code: string;
  name: string;
  subtitle: string;
  type: StageType;
  width: number;
  height: number;
  groundY: number;
  bossArenaStart: number; // x for horiz/auto, y for vertical
  autoScrollSpeed?: number;
  theme: 'city' | 'reactor' | 'maglev';
  bossId: 'colossus' | 'sentinel' | 'valkyrie';
  bossName: string;
  startX: number;
  startY: number;
  platforms: PlatformDef[];
  pits: PitDef[];
  hazards: HazardDef[];
  props: PropDef[];
  spawns: EnemySpawnDef[];
  checkpoints: CheckpointDef[];
}

export interface KeyBindings {
  left: string;
  right: string;
  up: string;
  down: string;
  jump: string;
  shoot: string;
  aimLock: string;
  pause: string;
}

export interface GamepadBindings {
  jump: number;
  shoot: number;
  aimLock: number;
  pause: number;
}

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  fullscreen: boolean;
  screenShake: boolean;
  reduceFlash: boolean;
  colorblindBullets: boolean;
  assistExtraInvuln: boolean;
  assistKeepWeapon: boolean;
  scanlines: boolean;
  p1Keys: KeyBindings;
  p2Keys: KeyBindings;
  p1Pad: GamepadBindings;
  p2Pad: GamepadBindings;
}

export interface HighScoreEntry {
  name: string;
  score: number;
  difficulty: DifficultyId;
  stageReached: number;
  medal: MedalRank;
  date: string;
}

export interface SaveDataV1 {
  version: 1;
  settings: GameSettings;
  highScores: HighScoreEntry[];
  clearedStages: number[]; // stage IDs cleared (1, 2, 3)
}

export interface StageResult {
  stageId: number;
  score: number;
  kills: number;
  deaths: number;
  elapsedSec: number;
  medal: MedalRank;
}

export interface SimEvent {
  type:
    | 'shoot'
    | 'jump'
    | 'hit'
    | 'explode'
    | 'big_explode'
    | 'pickup'
    | 'player_die'
    | 'boss_laser'
    | 'boss_phase'
    | 'boss_defeat'
    | 'checkpoint'
    | 'stage_clear'
    | 'game_over'
    | 'continue_prompt'
    | 'shield_block'
    | 'telegraph';
  weapon?: WeaponId;
  x?: number;
  y?: number;
  text?: string;
}
