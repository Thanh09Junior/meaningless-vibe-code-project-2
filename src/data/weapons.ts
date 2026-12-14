import type { PickupKind, WeaponId } from '../types';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  short: string;
  fireInterval: number; // seconds between shots
  bulletSpeed: number;
  damage: number;
  pellets: number;
  spreadAngle: number; // radians between outer pellets or recoil jitter
  pierce: boolean;
  homing: boolean;
  bulletW: number;
  bulletH: number;
  lifeSec: number;
  color: string;
  cbColor: string; // colorblind-safe color
  bossDamageScale: number; // prevents any single weapon from trivializing bosses
  description: string;
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  R: {
    id: 'R',
    name: 'RIFLE',
    short: 'R',
    fireInterval: 0.16,
    bulletSpeed: 330,
    damage: 1.2,
    pellets: 1,
    spreadAngle: 0,
    pierce: false,
    homing: false,
    bulletW: 6,
    bulletH: 4,
    lifeSec: 1.35,
    color: '#ffd166',
    cbColor: '#fff275',
    bossDamageScale: 1.0,
    description: 'Balanced standard issue pulse rifle.',
  },
  M: {
    id: 'M',
    name: 'MACHINE GUN',
    short: 'M',
    fireInterval: 0.085,
    bulletSpeed: 360,
    damage: 0.95,
    pellets: 1,
    spreadAngle: 0.035,
    pierce: false,
    homing: false,
    bulletW: 7,
    bulletH: 3,
    lifeSec: 1.25,
    color: '#ff9f1c',
    cbColor: '#56cfe1',
    bossDamageScale: 0.9,
    description: 'High-cadence sustained stream for suppressing fire.',
  },
  S: {
    id: 'S',
    name: 'SPREAD',
    short: 'S',
    fireInterval: 0.25,
    bulletSpeed: 300,
    damage: 0.85,
    pellets: 5,
    spreadAngle: 0.56,
    pierce: false,
    homing: false,
    bulletW: 5,
    bulletH: 5,
    lifeSec: 1.1,
    color: '#ff4d6d',
    cbColor: '#64dfdf',
    bossDamageScale: 0.52, // wide fan excels at crowds/anti-air, balanced against big boss hitboxes
    description: '5-pellet wide fan. Dominates crowds and aerials.',
  },
  L: {
    id: 'L',
    name: 'LASER',
    short: 'L',
    fireInterval: 0.34,
    bulletSpeed: 500,
    damage: 3.1,
    pellets: 1,
    spreadAngle: 0,
    pierce: true,
    homing: false,
    bulletW: 16,
    bulletH: 4,
    lifeSec: 0.95,
    color: '#00f5d4',
    cbColor: '#80ffdb',
    bossDamageScale: 0.82,
    description: 'High-impact piercing beam. Cuts through shields and lines.',
  },
  H: {
    id: 'H',
    name: 'HOMING',
    short: 'H',
    fireInterval: 0.23,
    bulletSpeed: 235,
    damage: 1.5,
    pellets: 1,
    spreadAngle: 0,
    pierce: false,
    homing: true,
    bulletW: 6,
    bulletH: 6,
    lifeSec: 1.8,
    color: '#80ed99',
    cbColor: '#b8f2e6',
    bossDamageScale: 0.85,
    description: 'Auto-tracking micro-missiles for mobile threats.',
  },
};

export const PICKUP_LABELS: Record<PickupKind, { short: string; label: string; color: string }> = {
  R: { short: 'R', label: 'RIFLE', color: '#ffd166' },
  M: { short: 'M', label: 'MACHINE GUN', color: '#ff9f1c' },
  S: { short: 'S', label: 'SPREAD', color: '#ff4d6d' },
  L: { short: 'L', label: 'LASER', color: '#00f5d4' },
  H: { short: 'H', label: 'HOMING', color: '#80ed99' },
  B: { short: 'B', label: 'BARRIER', color: '#4cc9f0' },
  RF: { short: 'F', label: 'RAPID FIRE', color: '#f72585' },
  LIFE: { short: '1U', label: '1-UP', color: '#c7f9cc' },
};
