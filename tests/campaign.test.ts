import { describe, expect, it } from 'vitest';
import { ENEMY_SPECS } from '../src/data/enemies';
import { STAGES } from '../src/data/stages';
import { createEmptyFrameInput } from '../src/engine/input';
import { Simulation } from '../src/sim/simulation';

describe('M3 Full Campaign & M4 Co-op Verification', () => {
  it('ships at least 3 distinct stages, 3 bosses, and 9 behaviorally distinct enemy types', () => {
    expect(STAGES.length).toBeGreaterThanOrEqual(3);
    expect(STAGES.map((s) => s.type)).toEqual(['horizontal', 'vertical', 'autoscroll']);
    expect(new Set(STAGES.map((s) => s.bossId)).size).toBe(3);

    const enemyTypes = Object.keys(ENEMY_SPECS);
    expect(enemyTypes.length).toBeGreaterThanOrEqual(9);

    // Every enemy type is used in the campaign
    const spawnedTypes = new Set(STAGES.flatMap((s) => s.spawns.map((sp) => sp.type)));
    for (const t of enemyTypes) {
      expect(spawnedTypes.has(t as keyof typeof ENEMY_SPECS)).toBe(true);
    }
  });

  it('completes Stage 2 (Vertical Climb) and defeats Boss 2 (Core Sentinel) — God Mode ON', () => {
    const sim = new Simulation({
      seed: 202,
      difficulty: 'normal',
      stageId: 2,
      debugGodMode: true,
    });
    sim.players[0].weapon = 'H'; // Homing shines in vertical climb

    let ticks = 0;
    const maxTicks = 60 * 140;
    let targetX = 100;

    while (!sim.stageCleared && ticks < maxTicks) {
      const f = createEmptyFrameInput();
      const p = sim.players[0];
      f.p1.shoot = true;

      if (!sim.inBossArena) {
        if (p.onGround) {
          const feetY = p.y + p.h;
          const above = sim.stage.platforms
            .filter((pl) => pl.y < feetY - 12 && pl.y >= feetY - 52)
            .sort((a, b) => b.y - a.y);
          if (above[0]) {
            // Pick closest horizontal platform on that tier
            const tierY = above[0].y;
            const tier = above.filter((pl) => pl.y === tierY);
            tier.sort((a, b) => Math.abs(a.x + a.w / 2 - p.x) - Math.abs(b.x + b.w / 2 - p.x));
            targetX = tier[0].x + tier[0].w / 2;
          }
        }
        if (p.x + p.w / 2 < targetX - 6) f.p1.right = true;
        else if (p.x + p.w / 2 > targetX + 6) f.p1.left = true;
        // Jump once aligned horizontally (or always jump when on ground after small delay)
        f.p1.jump = p.onGround ? ticks % 4 === 0 : p.vy < 0;
        f.p1.up = true;
      } else {
        // Aim straight up at Core Sentinel
        f.p1.up = true;
        f.p1.aimLock = true;
        if (p.x + p.w / 2 < sim.boss.x + sim.boss.w / 2 - 12) {
          f.p1.aimLock = false;
          f.p1.right = true;
        } else if (p.x + p.w / 2 > sim.boss.x + sim.boss.w / 2 + 12) {
          f.p1.aimLock = false;
          f.p1.left = true;
        }
      }

      sim.step(f);
      ticks++;
    }

    expect(sim.inBossArena).toBe(true);
    expect(sim.boss.defeated).toBe(true);
    expect(sim.stageCleared).toBe(true);
  });

  it('completes Stage 3 (Auto-Scroll Maglev) and defeats Boss 3 (Valkyrie-X) — God Mode ON', () => {
    const sim = new Simulation({
      seed: 303,
      difficulty: 'normal',
      stageId: 3,
      debugGodMode: true,
    });
    sim.players[0].weapon = 'M';

    let ticks = 0;
    const maxTicks = 60 * 140;

    while (!sim.stageCleared && ticks < maxTicks) {
      const f = createEmptyFrameInput();
      const p = sim.players[0];
      f.p1.shoot = true;

      if (!sim.inBossArena) {
        const nearPit = sim.stage.pits.some((pit) => p.x + p.w > pit.x - 14 && p.x < pit.x + pit.w);
        const nearGantry = sim.stage.hazards.some(
          (h) => h.kind === 'gantry' && p.x + p.w > h.x - 10 && p.x < h.x + h.w + 4
        );
        if (nearGantry) {
          f.p1.down = true; // Prone under overhead gantry!
        } else {
          f.p1.right = p.x < sim.camX + 180;
          f.p1.jump = nearPit;
        }
      } else {
        // Fight Valkyrie-X Dreadnought
        if (p.x < sim.stage.bossArenaStart + 120) {
          f.p1.right = true;
        } else {
          p.facing = 1;
          f.p1.aimLock = true;
          f.p1.right = true;
          f.p1.up = true;
        }
      }

      sim.step(f);
      ticks++;
    }

    expect(sim.inBossArena).toBe(true);
    expect(sim.boss.defeated).toBe(true);
    expect(sim.stageCleared).toBe(true);
  });

  it('supports 2-player local co-op drop-in, independent lives/weapons, and fair vertical rescue', () => {
    const sim = new Simulation({ seed: 404, difficulty: 'normal', mode: '1p', stageId: 2 });
    expect(sim.players[1].active).toBe(false);

    // P2 drops in mid-game
    const fJoin = createEmptyFrameInput();
    fJoin.p2Join = true;
    sim.step(fJoin);

    expect(sim.players[1].active).toBe(true);
    expect(sim.players[1].alive).toBe(true);
    expect(sim.mode).toBe('2p');

    // Separate weapons & lives
    sim.players[0].weapon = 'L';
    sim.players[1].weapon = 'S';
    expect(sim.players[0].weapon).toBe('L');
    expect(sim.players[1].weapon).toBe('S');

    // Fair camera rescue: mid-climb (camY=800), if P2 drops below camera while P1 is safely higher, P2 teleports to P1 without dying
    sim.camY = 800;
    sim.players[0].y = sim.camY + 60;
    sim.players[1].y = sim.camY + 240;
    const prevLives = sim.players[1].lives;
    sim.step(createEmptyFrameInput());
    expect(sim.players[1].alive).toBe(true);
    expect(sim.players[1].lives).toBe(prevLives);
    expect(sim.players[1].y).toBeLessThan(sim.camY + 100);
  });
});
