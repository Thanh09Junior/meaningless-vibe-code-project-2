import type { DifficultyId, MedalRank } from '../types';

export const LOGICAL_W = 384;
export const LOGICAL_H = 216;
export const FIXED_DT = 1 / 60;

export const GRAVITY = 780;
export const MAX_FALL_SPEED = 360;
export const PLAYER_SPEED = 118;
export const PLAYER_JUMP_VELOCITY = -298;
export const PLAYER_JUMP_CUT_MULTIPLIER = 0.48;

export const COYOTE_FRAMES = 6;
export const JUMP_BUFFER_FRAMES = 6;
export const RESPAWN_INVULN_SEC = 2.0;
export const ASSIST_RESPAWN_INVULN_SEC = 3.5;

export const PLAYER_SPRITE_W = 20;
export const PLAYER_SPRITE_H = 28;
// Forgiving hurtbox smaller than visual sprite
export const PLAYER_HURT_W = 10;
export const PLAYER_HURT_H = 20;
export const PLAYER_PRONE_HURT_W = 16;
export const PLAYER_PRONE_HURT_H = 10;

export const BARRIER_DURATION_SEC = 8.0;
export const RAPID_FIRE_DURATION_SEC = 10.0;
export const RAPID_FIRE_MULTIPLIER = 0.62; // ~60% faster cadence

export const DEFAULT_CONTINUES = 3;
export const CHEAT_LIVES = 10;

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  lives: number;
  keepWeaponOnDeath: boolean;
  enemyHpMul: number;
  bulletSpeedMul: number;
  fireRateMul: number; // <1 means enemies shoot faster
  bossHpMul: number;
  densityRank: number; // 0=easy, 1=normal, 2=hard
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'EASY',
    lives: 5,
    keepWeaponOnDeath: true,
    enemyHpMul: 0.8,
    bulletSpeedMul: 0.8,
    fireRateMul: 1.25,
    bossHpMul: 0.8,
    densityRank: 0,
  },
  normal: {
    id: 'normal',
    label: 'NORMAL',
    lives: 3,
    keepWeaponOnDeath: false,
    enemyHpMul: 1.0,
    bulletSpeedMul: 1.0,
    fireRateMul: 1.0,
    bossHpMul: 1.0,
    densityRank: 1,
  },
  hard: {
    id: 'hard',
    label: 'HARD',
    lives: 2,
    keepWeaponOnDeath: false,
    enemyHpMul: 1.2,
    bulletSpeedMul: 1.22,
    fireRateMul: 0.78,
    bossHpMul: 1.25,
    densityRank: 2,
  },
};

export function difficultyRank(d: DifficultyId): number {
  return DIFFICULTIES[d].densityRank;
}

export function computeStageMedal(score: number, deaths: number, elapsedSec: number): MedalRank {
  let pts = 0;
  if (score >= 9000) pts += 3;
  else if (score >= 6000) pts += 2;
  else if (score >= 3000) pts += 1;

  if (deaths === 0) pts += 3;
  else if (deaths <= 1) pts += 2;
  else if (deaths <= 3) pts += 1;

  if (elapsedSec <= 210) pts += 2;
  else if (elapsedSec <= 300) pts += 1;

  if (pts >= 7) return 'S';
  if (pts >= 5) return 'A';
  if (pts >= 3) return 'B';
  return 'C';
}
