import { describe, expect, it } from 'vitest';
import { createEmptyFrameInput } from '../src/engine/input';
import { Simulation } from '../src/sim/simulation';

describe('M5 Performance & Soak Budgets', () => {
  it('stays well below 16.7ms p99 tick time in a 150+ live entity stress scene', () => {
    const sim = new Simulation({ seed: 900, difficulty: 'hard', stageId: 1, debugGodMode: true });

    // Populate 150+ live entities: 30 enemies + 60 player bullets + 60 enemy bullets + 80 particles = 230 live entities
    for (let i = 0; i < 30; i++) {
      sim.enemies.push({
        uid: 5000 + i,
        type: i % 2 === 0 ? 'flyer' : 'runner',
        x: 60 + (i % 10) * 28,
        y: 50 + Math.floor(i / 10) * 32,
        w: 18,
        h: 18,
        vx: 20,
        vy: 0,
        facing: -1,
        hp: 20,
        maxHp: 20,
        score: 100,
        baseY: 60,
        state: 'patrol',
        timer: 0.4,
        telegraphTimer: 0,
        aimAngle: Math.PI,
        hitFlash: 0,
        onGround: false,
        burstLeft: 0,
      });
    }

    for (let i = 0; i < 60; i++) {
      const pb = sim.playerBullets.acquire()!;
      pb.x = 40 + (i % 15) * 20;
      pb.y = 40 + Math.floor(i / 15) * 20;
      pb.prevX = pb.x;
      pb.prevY = pb.y;
      pb.vx = 180;
      pb.vy = 0;
      pb.life = 2.0;

      const eb = sim.enemyBullets.acquire()!;
      eb.x = 340 - (i % 15) * 18;
      eb.y = 40 + Math.floor(i / 15) * 20;
      eb.prevX = eb.x;
      eb.prevY = eb.y;
      eb.vx = -120;
      eb.vy = 0;
      eb.life = 2.0;
    }

    for (let i = 0; i < 80; i++) {
      const pt = sim.particles.acquire()!;
      pt.x = 100 + (i % 20) * 10;
      pt.y = 100;
      pt.vx = 20;
      pt.vy = -20;
      pt.life = 2.0;
      pt.maxLife = 2.0;
    }

    const totalEntities =
      sim.enemies.length + sim.playerBullets.count + sim.enemyBullets.count + sim.particles.count;
    expect(totalEntities).toBeGreaterThanOrEqual(150);

    const frameTimesMs: number[] = [];
    const f = createEmptyFrameInput();
    f.p1.shoot = true;

    for (let i = 0; i < 180; i++) {
      const t0 = performance.now();
      sim.step(f);
      const t1 = performance.now();
      frameTimesMs.push(t1 - t0);
    }

    frameTimesMs.sort((a, b) => a - b);
    const p99 = frameTimesMs[Math.floor(frameTimesMs.length * 0.99)];
    expect(p99).toBeLessThan(16.7);
  });

  it('passes a 30-minute (108,000-tick) headless soak test with bounded pools and zero leaks', () => {
    const sim = new Simulation({ seed: 901, difficulty: 'normal', stageId: 1, debugGodMode: true });
    const f = createEmptyFrameInput();

    let maxBullets = 0;
    let maxParticles = 0;
    let maxPopups = 0;

    // 30 minutes at 60 Hz = 108,000 fixed simulation ticks
    const totalTicks = 30 * 60 * 60;
    for (let t = 0; t < totalTicks; t++) {
      f.p1.shoot = t % 10 < 4;
      f.p1.right = t % 120 < 60;
      f.p1.left = t % 120 >= 60;
      sim.step(f);
      sim.drainEvents();

      if (t % 600 === 0) {
        maxBullets = Math.max(maxBullets, sim.playerBullets.count + sim.enemyBullets.count);
        maxParticles = Math.max(maxParticles, sim.particles.count);
        maxPopups = Math.max(maxPopups, sim.popups.length);
      }
      if (sim.stageCleared) {
        sim.loadStage((sim.stage.id % 3) + 1, true);
      }
    }

    expect(maxBullets).toBeLessThanOrEqual(360);
    expect(maxParticles).toBeLessThanOrEqual(360);
    expect(maxPopups).toBeLessThanOrEqual(48);
    expect(sim.enemies.length).toBeLessThan(100);
  });
});
