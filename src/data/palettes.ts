/**
 * Cohesive original 16-color military sci-fi palette for IRON VANGUARD.
 * Includes high-contrast enemy projectile palette + colorblind-safe alternative.
 */
export const PALETTE = {
  ink: '#090b16',
  void: '#131628',
  slateDark: '#232942',
  slateMid: '#3d4766',
  steel: '#7685a8',
  silver: '#c8d4eb',
  white: '#f7f9ff',

  p1Armor: '#2d6cdf',
  p1Trim: '#6ea8fe',
  p1Band: '#ef233c',

  p2Armor: '#2a9d8f',
  p2Trim: '#72efdd',
  p2Band: '#ffd166',

  skin: '#f4b886',
  skinShade: '#c98657',

  crimson: '#ff2a54',
  amber: '#ff9f1c',
  gold: '#ffd166',
  cyan: '#00e5ff',
  emerald: '#52e396',
  violet: '#9d4edd',
} as const;

export const ENEMY_BULLET_COLORS = {
  standard: {
    outer: '#ff2a54',
    core: '#fff5f7',
    grenade: '#ff9f1c',
    beam: '#ff2a54',
  },
  colorblind: {
    outer: '#ff7b00', // bright orange outer ring
    core: '#ffffff',  // pure white center
    grenade: '#e040fb', // vivid magenta for grenades
    beam: '#ff7b00',
  },
} as const;
