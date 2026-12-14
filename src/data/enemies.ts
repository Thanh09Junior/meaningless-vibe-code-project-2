import type { EnemyType } from '../types';

export interface EnemySpec {
  type: EnemyType;
  w: number;
  h: number;
  hp: number;
  score: number;
  speed: number;
  telegraphSec: number;
  cooldownSec: number;
  bulletSpeed: number;
  knockbackResistance: number; // 0..1 (1 = immovable)
  hasFrontShield?: boolean;
  isFlying?: boolean;
  isWallMounted?: boolean;
}

export const ENEMY_SPECS: Record<EnemyType, EnemySpec> = {
  runner: {
    type: 'runner',
    w: 16,
    h: 24,
    hp: 1.2,
    score: 120,
    speed: 74,
    telegraphSec: 0.25,
    cooldownSec: 2.2,
    bulletSpeed: 135,
    knockbackResistance: 0.1,
  },
  sniper: {
    type: 'sniper',
    w: 16,
    h: 24,
    hp: 2.0,
    score: 220,
    speed: 0,
    telegraphSec: 0.55,
    cooldownSec: 2.1,
    bulletSpeed: 175,
    knockbackResistance: 0.4,
  },
  wall_turret: {
    type: 'wall_turret',
    w: 20,
    h: 20,
    hp: 4.5,
    score: 300,
    speed: 0,
    telegraphSec: 0.5,
    cooldownSec: 2.3,
    bulletSpeed: 145,
    knockbackResistance: 1.0,
    isWallMounted: true,
  },
  rotating_cannon: {
    type: 'rotating_cannon',
    w: 22,
    h: 22,
    hp: 6.0,
    score: 380,
    speed: 0,
    telegraphSec: 0.45,
    cooldownSec: 1.9,
    bulletSpeed: 150,
    knockbackResistance: 1.0,
    isWallMounted: true,
  },
  flyer: {
    type: 'flyer',
    w: 20,
    h: 16,
    hp: 2.8,
    score: 280,
    speed: 44,
    telegraphSec: 0.42,
    cooldownSec: 2.0,
    bulletSpeed: 145,
    knockbackResistance: 0.25,
    isFlying: true,
  },
  grenadier: {
    type: 'grenadier',
    w: 18,
    h: 24,
    hp: 3.5,
    score: 320,
    speed: 22,
    telegraphSec: 0.52,
    cooldownSec: 2.4,
    bulletSpeed: 135,
    knockbackResistance: 0.5,
  },
  ambusher: {
    type: 'ambusher',
    w: 18,
    h: 20,
    hp: 3.0,
    score: 300,
    speed: 118,
    telegraphSec: 0.48,
    cooldownSec: 1.5,
    bulletSpeed: 140,
    knockbackResistance: 0.2,
  },
  shield_unit: {
    type: 'shield_unit',
    w: 24,
    h: 30,
    hp: 10.0,
    score: 550,
    speed: 24,
    telegraphSec: 0.55,
    cooldownSec: 2.2,
    bulletSpeed: 148,
    knockbackResistance: 0.85,
    hasFrontShield: true,
  },
  mini_boss: {
    type: 'mini_boss',
    w: 44,
    h: 40,
    hp: 34.0,
    score: 1800,
    speed: 32,
    telegraphSec: 0.65,
    cooldownSec: 2.1,
    bulletSpeed: 158,
    knockbackResistance: 1.0,
  },
};
