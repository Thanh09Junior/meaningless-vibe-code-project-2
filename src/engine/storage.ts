import type { GameSettings, HighScoreEntry, KeyBindings, SaveDataV1 } from '../types';

export const SAVE_STORAGE_KEY = 'iron_vanguard_save_v1';

export const DEFAULT_P1_KEYS: KeyBindings = {
  left: 'KeyA',
  right: 'KeyD',
  up: 'KeyW',
  down: 'KeyS',
  jump: 'Space',
  shoot: 'KeyJ',
  aimLock: 'ShiftLeft',
  pause: 'Escape',
};

export const DEFAULT_P2_KEYS: KeyBindings = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  jump: 'Numpad0',
  shoot: 'Numpad1',
  aimLock: 'Numpad2',
  pause: 'Pause',
};

export function createDefaultSettings(): GameSettings {
  return {
    musicVolume: 0.55,
    sfxVolume: 0.75,
    muted: false,
    fullscreen: false,
    screenShake: true,
    reduceFlash: false,
    colorblindBullets: false,
    assistExtraInvuln: false,
    assistKeepWeapon: false,
    scanlines: true,
    p1Keys: { ...DEFAULT_P1_KEYS },
    p2Keys: { ...DEFAULT_P2_KEYS },
    p1Pad: { jump: 0, shoot: 2, aimLock: 4, pause: 9 },
    p2Pad: { jump: 0, shoot: 2, aimLock: 4, pause: 9 },
  };
}

export function createDefaultSaveData(): SaveDataV1 {
  return {
    version: 1,
    settings: createDefaultSettings(),
    highScores: [
      {
        name: 'VANGUARD',
        score: 25000,
        difficulty: 'normal',
        stageReached: 3,
        medal: 'A',
        date: '2026-01-01',
      },
      {
        name: 'STRIKER',
        score: 15000,
        difficulty: 'normal',
        stageReached: 2,
        medal: 'B',
        date: '2026-01-01',
      },
      {
        name: 'FALCON',
        score: 8000,
        difficulty: 'easy',
        stageReached: 1,
        medal: 'B',
        date: '2026-01-01',
      },
    ],
    clearedStages: [],
  };
}

function clamp01(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function boolOr(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function sanitizeKeys(raw: unknown, fallback: KeyBindings): KeyBindings {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const r = raw as Record<string, unknown>;
  const out: KeyBindings = { ...fallback };
  (Object.keys(fallback) as Array<keyof KeyBindings>).forEach((k) => {
    if (typeof r[k] === 'string' && r[k].length > 0 && r[k].length <= 32) {
      out[k] = r[k] as string;
    }
  });
  return out;
}

function sanitizePad(
  raw: unknown,
  fallback: { jump: number; shoot: number; aimLock: number; pause: number }
): { jump: number; shoot: number; aimLock: number; pause: number } {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, fb: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 20 ? v : fb;
  return {
    jump: num(r.jump, fallback.jump),
    shoot: num(r.shoot, fallback.shoot),
    aimLock: num(r.aimLock, fallback.aimLock),
    pause: num(r.pause, fallback.pause),
  };
}

function sanitizeHighScores(raw: unknown, fallback: HighScoreEntry[]): HighScoreEntry[] {
  if (!Array.isArray(raw)) return [...fallback];
  const valid: HighScoreEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    if (
      typeof e.name === 'string' &&
      typeof e.score === 'number' &&
      Number.isFinite(e.score) &&
      e.score >= 0 &&
      (e.difficulty === 'easy' || e.difficulty === 'normal' || e.difficulty === 'hard') &&
      typeof e.stageReached === 'number' &&
      (e.medal === 'S' || e.medal === 'A' || e.medal === 'B' || e.medal === 'C')
    ) {
      valid.push({
        name: e.name.slice(0, 12).toUpperCase() || 'PLAYER',
        score: Math.floor(e.score),
        difficulty: e.difficulty,
        stageReached: Math.max(1, Math.min(3, Math.floor(e.stageReached))),
        medal: e.medal,
        date: typeof e.date === 'string' ? e.date.slice(0, 16) : '2026-01-01',
      });
    }
  }
  return valid.sort((a, b) => b.score - a.score).slice(0, 10);
}

export function parseSaveData(jsonStr: string | null): { data: SaveDataV1; recovered: boolean } {
  if (!jsonStr) {
    return { data: createDefaultSaveData(), recovered: false };
  }
  try {
    const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return { data: createDefaultSaveData(), recovered: true };
    }
    const def = createDefaultSaveData();
    const s = (
      parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}
    ) as Record<string, unknown>;

    const settings: GameSettings = {
      musicVolume: clamp01(s.musicVolume, def.settings.musicVolume),
      sfxVolume: clamp01(s.sfxVolume, def.settings.sfxVolume),
      muted: boolOr(s.muted, def.settings.muted),
      fullscreen: boolOr(s.fullscreen, def.settings.fullscreen),
      screenShake: boolOr(s.screenShake, def.settings.screenShake),
      reduceFlash: boolOr(s.reduceFlash, def.settings.reduceFlash),
      colorblindBullets: boolOr(s.colorblindBullets, def.settings.colorblindBullets),
      assistExtraInvuln: boolOr(s.assistExtraInvuln, def.settings.assistExtraInvuln),
      assistKeepWeapon: boolOr(s.assistKeepWeapon, def.settings.assistKeepWeapon),
      scanlines: boolOr(s.scanlines, def.settings.scanlines),
      p1Keys: sanitizeKeys(s.p1Keys, def.settings.p1Keys),
      p2Keys: sanitizeKeys(s.p2Keys, def.settings.p2Keys),
      p1Pad: sanitizePad(s.p1Pad, def.settings.p1Pad),
      p2Pad: sanitizePad(s.p2Pad, def.settings.p2Pad),
    };

    const cleared = Array.isArray(parsed.clearedStages)
      ? Array.from(
          new Set(
            parsed.clearedStages.filter(
              (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 3
            )
          )
        ).sort((a, b) => a - b)
      : [];

    return {
      data: {
        version: 1,
        settings,
        highScores: sanitizeHighScores(parsed.highScores, def.highScores),
        clearedStages: cleared,
      },
      recovered: false,
    };
  } catch {
    return { data: createDefaultSaveData(), recovered: true };
  }
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export class SaveManager {
  private data: SaveDataV1;
  public recoveredFromCorruption = false;

  constructor(private readonly storage: StorageLike | null = SaveManager.getBrowserStorage()) {
    const raw = this.storage ? this.storage.getItem(SAVE_STORAGE_KEY) : null;
    const result = parseSaveData(raw);
    this.data = result.data;
    this.recoveredFromCorruption = result.recovered;
    if (result.recovered) {
      this.save();
    }
  }

  private static getBrowserStorage(): StorageLike | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch {
      // Storage blocked in private/sandbox context
    }
    return null;
  }

  getData(): SaveDataV1 {
    return this.data;
  }

  getSettings(): GameSettings {
    return this.data.settings;
  }

  updateSettings(patch: Partial<GameSettings>): void {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
  }

  recordStageClear(stageId: number): void {
    if (!this.data.clearedStages.includes(stageId)) {
      this.data.clearedStages.push(stageId);
      this.data.clearedStages.sort((a, b) => a - b);
      this.save();
    }
  }

  addHighScore(entry: HighScoreEntry): void {
    this.data.highScores.push(entry);
    this.data.highScores.sort((a, b) => b.score - a.score);
    this.data.highScores = this.data.highScores.slice(0, 10);
    this.save();
  }

  save(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota exceeded
    }
  }
}
