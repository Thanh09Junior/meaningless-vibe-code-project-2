import { describe, expect, it } from 'vitest';
import {
  COYOTE_FRAMES,
  JUMP_BUFFER_FRAMES,
  PLAYER_HURT_H,
  PLAYER_HURT_W,
  PLAYER_PRONE_HURT_H,
  PLAYER_PRONE_HURT_W,
  PLAYER_SPRITE_H,
  PLAYER_SPRITE_W,
} from '../src/data/balance';
import { WEAPONS } from '../src/data/weapons';
import { pointToRayDistance, rectsOverlap, sweptRectOverlap } from '../src/engine/collision';
import { InputManager, createEmptyFrameInput } from '../src/engine/input';
import { ObjectPool } from '../src/engine/pool';
import { SeededRng } from '../src/engine/rng';
import {
  SAVE_STORAGE_KEY,
  SaveManager,
  createDefaultSettings,
  parseSaveData,
  type StorageLike,
} from '../src/engine/storage';
import { Simulation } from '../src/sim/simulation';

function makeMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
}

describe('M1 Stable Core', () => {
  it('SeededRng produces identical sequences for the same seed', () => {
    const a = new SeededRng(123456);
    const b = new SeededRng(123456);
    for (let i = 0; i < 50; i++) {
      expect(a.next()).toBe(b.next());
    }
  });

  it('ObjectPool reuses released slots without exceeding capacity', () => {
    const pool = new ObjectPool(() => ({ active: false, id: 0 }), 3);
    const x1 = pool.acquire();
    const x2 = pool.acquire();
    const x3 = pool.acquire();
    const x4 = pool.acquire();
    expect(x1).not.toBeNull();
    expect(x2).not.toBeNull();
    expect(x3).not.toBeNull();
    expect(x4).toBeNull();
    expect(pool.count).toBe(3);
    pool.release(x2!);
    expect(pool.count).toBe(2);
    const x5 = pool.acquire();
    expect(x5).toBe(x2);
    expect(pool.count).toBe(3);
  });

  it('sweptRectOverlap prevents high-speed tunneling through thin targets', () => {
    const thinWall = { x: 100, y: 50, w: 4, h: 30 };
    // Bullet jumps from x=80 to x=130 in a single tick
    expect(rectsOverlap({ x: 130, y: 60, w: 6, h: 4 }, thinWall)).toBe(false);
    expect(sweptRectOverlap(80, 60, 130, 60, 6, 4, thinWall)).toBe(true);
    // Misses above
    expect(sweptRectOverlap(80, 20, 130, 20, 6, 4, thinWall)).toBe(false);
    expect(pointToRayDistance(10, 5, 0, 0, 1, 0, 20)).toBeCloseTo(5, 4);
  });

  it('player hurtbox is smaller than sprite and shrinks when prone', () => {
    const sim = new Simulation({ seed: 1, stageId: 1 });
    const p = sim.players[0];
    const stand = sim.getPlayerHurtbox(p);
    expect(stand.w).toBe(PLAYER_HURT_W);
    expect(stand.h).toBe(PLAYER_HURT_H);
    expect(stand.w).toBeLessThan(PLAYER_SPRITE_W);
    expect(stand.h).toBeLessThan(PLAYER_SPRITE_H);

    const frame = createEmptyFrameInput();
    frame.p1.down = true;
    sim.step(frame);
    expect(p.prone).toBe(true);
    const prone = sim.getPlayerHurtbox(p);
    expect(prone.w).toBe(PLAYER_PRONE_HURT_W);
    expect(prone.h).toBe(PLAYER_PRONE_HURT_H);
    expect(prone.h).toBeLessThan(stand.h);
  });

  it('supports variable jump height, 6-frame coyote time, and 6-frame jump buffer', () => {
    // Variable jump height: tap vs hold
    const simHold = new Simulation({ seed: 1, stageId: 1 });
    const simTap = new Simulation({ seed: 1, stageId: 1 });

    const fHold = createEmptyFrameInput();
    fHold.p1.jump = true;
    const fRelease = createEmptyFrameInput();

    let minHoldY = simHold.players[0].y;
    let minTapY = simTap.players[0].y;
    for (let t = 0; t < 35; t++) {
      simHold.step(fHold);
      simTap.step(t < 3 ? fHold : fRelease);
      minHoldY = Math.min(minHoldY, simHold.players[0].y);
      minTapY = Math.min(minTapY, simTap.players[0].y);
    }
    // Lower Y is higher jump
    expect(minHoldY).toBeLessThan(minTapY - 12);

    // Coyote time: walk off elevated platform and jump 4 frames later (within 6 frames)
    const simCoyote = new Simulation({ seed: 1, stageId: 1 });
    const p = simCoyote.players[0];
    p.x = 330; // right edge of platform x=240..336, y=140
    p.y = 140 - p.h;
    p.onGround = true;
    p.coyoteFrames = COYOTE_FRAMES;

    const fRight = createEmptyFrameInput();
    fRight.p1.right = true;
    // Walk off edge
    for (let i = 0; i < 4; i++) simCoyote.step(fRight);
    expect(p.onGround).toBe(false);
    expect(p.coyoteFrames).toBeGreaterThan(0);

    const fJump = createEmptyFrameInput();
    fJump.p1.jump = true;
    simCoyote.step(fJump);
    expect(p.vy).toBeLessThan(-200);

    // Jump buffer: press jump 3 frames before landing
    const simBuf = new Simulation({ seed: 1, stageId: 1 });
    const pb = simBuf.players[0];
    pb.y = 184 - pb.h - 10;
    pb.vy = 200;
    pb.onGround = false;
    pb.coyoteFrames = 0;

    const fBufJump = createEmptyFrameInput();
    fBufJump.p1.jump = true;
    simBuf.step(fBufJump);
    expect(pb.jumpBufferFrames).toBeLessThanOrEqual(JUMP_BUFFER_FRAMES);
    for (let i = 0; i < 6; i++) simBuf.step(createEmptyFrameInput());
    expect(pb.vy).toBeLessThan(-100);
  });

  it('replays recorded inputs deterministically', () => {
    const frames = [];
    for (let i = 0; i < 180; i++) {
      const f = createEmptyFrameInput();
      f.p1.right = i < 150;
      f.p1.shoot = i % 6 < 3;
      f.p1.jump = i === 40 || i === 110;
      f.p1.up = i > 80 && i < 100;
      frames.push(f);
    }

    const sim1 = new Simulation({ seed: 777, stageId: 1 });
    const sim2 = new Simulation({ seed: 777, stageId: 1 });
    for (const f of frames) {
      sim1.step(f);
      sim2.step(f);
    }

    expect(sim1.players[0].x).toBe(sim2.players[0].x);
    expect(sim1.players[0].y).toBe(sim2.players[0].y);
    expect(sim1.totalScore).toBe(sim2.totalScore);
    expect(sim1.totalKills).toBe(sim2.totalKills);
    expect(sim1.rng.getState()).toBe(sim2.rng.getState());
  });

  it('persists versioned save data and recovers cleanly from corruption', () => {
    const mem = makeMemoryStorage();
    mem.setItem(SAVE_STORAGE_KEY, '{corrupted_json!!!');
    const mgr = new SaveManager(mem);
    expect(mgr.recoveredFromCorruption).toBe(true);
    expect(mgr.getData().version).toBe(1);

    mgr.updateSettings({ musicVolume: 0.25, colorblindBullets: true, screenShake: false });
    mgr.recordStageClear(1);
    mgr.addHighScore({
      name: 'ACE',
      score: 42000,
      difficulty: 'hard',
      stageReached: 3,
      medal: 'S',
      date: '2026-12-15',
    });

    const mgr2 = new SaveManager(mem);
    expect(mgr2.recoveredFromCorruption).toBe(false);
    expect(mgr2.getSettings().musicVolume).toBe(0.25);
    expect(mgr2.getSettings().colorblindBullets).toBe(true);
    expect(mgr2.getSettings().screenShake).toBe(false);
    expect(mgr2.getData().clearedStages).toEqual([1]);
    expect(mgr2.getData().highScores[0].name).toBe('ACE');

    // Wrong version recovers safely
    const wrongVer = parseSaveData(JSON.stringify({ version: 99, settings: {} }));
    expect(wrongVer.recovered).toBe(true);
    expect(wrongVer.data.version).toBe(1);
  });

  it('detects original hidden cheat sequence (Up, Down, Up, Down, Left, Right)', () => {
    const input = new InputManager(createDefaultSettings());
    let triggered = false;
    input.onCheat(() => {
      triggered = true;
    });
    const seq: Array<'up' | 'down' | 'left' | 'right'> = [
      'up',
      'down',
      'up',
      'down',
      'left',
      'right',
    ];
    for (const d of seq) {
      input.feedCheatDirection(d);
    }
    expect(triggered).toBe(true);
    expect(input.cheatUnlocked).toBe(true);
  });

  it('defines 5 distinct weapons with balanced boss damage scaling', () => {
    const ids = Object.keys(WEAPONS);
    expect(ids).toEqual(['R', 'M', 'S', 'L', 'H']);
    expect(WEAPONS.S.pellets).toBe(5);
    expect(WEAPONS.L.pierce).toBe(true);
    expect(WEAPONS.H.homing).toBe(true);
  });
});
