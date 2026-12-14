import { describe, expect, it } from 'vitest';
import { createEmptyFrameInput } from '../src/engine/input';
import { Simulation } from '../src/sim/simulation';

describe('M2 Gameplay Rules (God Mode OFF)', () => {
  it('enforces one-hit death, weapon loss on Normal, safe respawn with 2s invuln, continue, and game over', () => {
    const sim = new Simulation({ seed: 42, difficulty: 'normal', stageId: 1 });
    const p = sim.players[0];
    expect(p.lives).toBe(3);

    // Equip Spread weapon and expire initial invulnerability
    p.weapon = 'S';
    p.invulnTimer = 0;

    // Position over pit to verify pit-fall death + safe non-pit respawn
    p.x = 1240;
    p.y = 300;
    sim.camX = 1100;
    sim.step(createEmptyFrameInput());

    expect(p.alive).toBe(false);
    expect(p.lives).toBe(2);
    expect(p.weapon).toBe('R'); // Lost weapon on death on Normal

    // Wait for respawn timer (0.85s = ~52 ticks)
    for (let i = 0; i < 60; i++) sim.step(createEmptyFrameInput());
    expect(p.alive).toBe(true);
    expect(p.invulnTimer).toBeGreaterThan(1.7);
    // Must not respawn inside pit (1220..1276)
    const center = p.x + p.w / 2;
    expect(center < 1223 || center > 1273).toBe(true);

    // Lose remaining 2 lives -> triggers continue prompt
    for (let death = 0; death < 2; death++) {
      p.invulnTimer = 0;
      p.y = 300;
      sim.step(createEmptyFrameInput());
      for (let i = 0; i < 60; i++) sim.step(createEmptyFrameInput());
    }
    expect(p.lives).toBe(0);
    expect(sim.needsContinue).toBe(true);
    expect(sim.continuesLeft).toBe(3);

    // Use continue -> restores lives
    expect(sim.continueRun()).toBe(true);
    expect(sim.needsContinue).toBe(false);
    expect(p.lives).toBe(3);
    expect(sim.continuesLeft).toBe(2);

    // Exhaust remaining continues -> triggers Game Over
    sim.continuesLeft = 0;
    p.lives = 1;
    p.invulnTimer = 0;
    p.y = 300;
    sim.step(createEmptyFrameInput());
    expect(sim.gameOver).toBe(true);
  });

  it('keeps weapon on death on Easy difficulty and when Assist Keep Weapon is enabled', () => {
    const simEasy = new Simulation({ seed: 10, difficulty: 'easy', stageId: 1 });
    const pe = simEasy.players[0];
    pe.weapon = 'L';
    pe.invulnTimer = 0;
    pe.y = 300;
    simEasy.step(createEmptyFrameInput());
    expect(pe.weapon).toBe('L');

    const simAssist = new Simulation({
      seed: 10,
      difficulty: 'hard',
      stageId: 1,
      assistKeepWeapon: true,
    });
    const pa = simAssist.players[0];
    pa.weapon = 'H';
    pa.invulnTimer = 0;
    pa.y = 300;
    simAssist.step(createEmptyFrameInput());
    expect(pa.weapon).toBe('H');
  });

  it('Barrier blocks enemy bullet damage and Rapid Fire increases fire cadence', () => {
    const sim = new Simulation({ seed: 20, difficulty: 'normal', stageId: 1 });
    const p = sim.players[0];
    p.invulnTimer = 0;
    p.barrierTimer = 5.0;

    // Spawn enemy bullet right on player hurtbox
    const b = sim.enemyBullets.acquire()!;
    const hurt = sim.getPlayerHurtbox(p);
    b.x = hurt.x;
    b.y = hurt.y;
    b.prevX = hurt.x;
    b.prevY = hurt.y;
    b.w = 5;
    b.h = 5;
    b.vx = 0;
    b.vy = 0;
    b.life = 2;

    sim.step(createEmptyFrameInput());
    expect(p.alive).toBe(true);
    expect(p.lives).toBe(3);

    // Rapid Fire reduces cooldown
    const fShoot = createEmptyFrameInput();
    fShoot.p1.shoot = true;
    p.fireCooldown = 0;
    p.rapidFireTimer = 0;
    sim.step(fShoot);
    const normalCd = p.fireCooldown;

    p.fireCooldown = 0;
    p.rapidFireTimer = 5.0;
    sim.step(fShoot);
    const rapidCd = p.fireCooldown;
    expect(rapidCd).toBeLessThan(normalCd);
  });

  it('prevents unwarned off-screen enemy firing and blocks frontal shots on Shield Units unless pierced by Laser', () => {
    const sim = new Simulation({ seed: 30, difficulty: 'normal', stageId: 1 });
    // Put a sniper far off-screen
    sim.enemies.push({
      uid: 9001,
      type: 'sniper',
      x: 700,
      y: 160,
      w: 16,
      h: 24,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: 2,
      maxHp: 2,
      score: 200,
      baseY: 160,
      state: 'patrol',
      timer: 0,
      telegraphTimer: 0,
      aimAngle: Math.PI,
      hitFlash: 0,
      onGround: true,
      burstLeft: 0,
    });
    for (let i = 0; i < 90; i++) sim.step(createEmptyFrameInput());
    expect(sim.enemyBullets.count).toBe(0);

    // Shield unit blocks Rifle from front, takes damage from piercing Laser
    const simShield = new Simulation({ seed: 31, difficulty: 'normal', stageId: 1 });
    const p = simShield.players[0];
    p.x = 60;
    p.y = 184 - p.h;
    simShield.enemies = [
      {
        uid: 9002,
        type: 'shield_unit',
        x: 130,
        y: 184 - 30,
        w: 24,
        h: 30,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: 10,
        maxHp: 10,
        score: 550,
        baseY: 154,
        state: 'patrol',
        timer: 10,
        telegraphTimer: 0,
        aimAngle: Math.PI,
        hitFlash: 0,
        onGround: true,
        burstLeft: 0,
      },
    ];

    const fShoot = createEmptyFrameInput();
    fShoot.p1.shoot = true;
    p.weapon = 'R';
    for (let i = 0; i < 20; i++) simShield.step(fShoot);
    expect(simShield.enemies[0].hp).toBe(10); // Blocked by shield!

    p.weapon = 'L';
    p.fireCooldown = 0;
    for (let i = 0; i < 25; i++) simShield.step(fShoot);
    expect(simShield.enemies[0].hp).toBeLessThan(10); // Pierced by Laser!
  });

  it('continueRun resets camera and boss arena cleanly after camera advancement in vertical and horizontal stages (P0 regression)', () => {
    // Vertical stage (Stage 2): climb past Checkpoint 2 (respawnY=692) to camY=280, lose all lives, continue -> must NOT death-loop
    const simV = new Simulation({ seed: 55, difficulty: 'normal', stageId: 2 });
    simV.activeCheckpointIndex = 1; // Checkpoint 2 (respawnY = 692)
    simV.camY = 280;
    simV.inBossArena = true;
    simV.needsContinue = true;
    simV.players[0].lives = 0;
    simV.players[0].alive = false;

    expect(simV.continueRun()).toBe(true);
    expect(simV.inBossArena).toBe(false);
    expect(simV.camY).toBeGreaterThan(500);
    for (let i = 0; i < 30; i++) simV.step(createEmptyFrameInput());
    expect(simV.players[0].alive).toBe(true);
    expect(simV.players[0].lives).toBe(3);

    // Horizontal stage (Stage 1): advance camera into boss arena, continue at Checkpoint 1 -> camera snaps back cleanly
    const simH = new Simulation({ seed: 56, difficulty: 'normal', stageId: 1 });
    simH.activeCheckpointIndex = 0; // Checkpoint 1 (respawnX = 1380)
    simH.camX = 3840;
    simH.inBossArena = true;
    simH.needsContinue = true;
    simH.players[0].lives = 0;
    simH.players[0].alive = false;

    expect(simH.continueRun()).toBe(true);
    expect(simH.inBossArena).toBe(false);
    expect(simH.camX).toBeLessThan(1500);
    simH.step(createEmptyFrameInput());
    expect(simH.players[0].x).toBeGreaterThanOrEqual(1375);
    expect(simH.players[0].x).toBeLessThanOrEqual(1400);
  });
});

describe('M2 Vertical Slice Completion (God Mode ON — Labeled Bot Run)', () => {
  it('completes Stage 1 (Redline Metropolis) and defeats Boss 1 (Iron Colossus) across all 3 phases', () => {
    const sim = new Simulation({
      seed: 101,
      difficulty: 'normal',
      stageId: 1,
      debugGodMode: true,
    });

    const seenPhases = new Set<number>();
    let ticks = 0;
    const maxTicks = 60 * 140; // 140s cap

    while (!sim.stageCleared && ticks < maxTicks) {
      const f = createEmptyFrameInput();
      const p = sim.players[0];
      f.p1.shoot = true;

      if (!sim.inBossArena) {
        f.p1.right = true;
        // Jump over pits and onto platforms periodically
        const nearPit = sim.stage.pits.some((pit) => p.x + p.w > pit.x - 16 && p.x < pit.x + pit.w);
        f.p1.jump = nearPit || ticks % 90 < 14;
      } else {
        seenPhases.add(sim.boss.phase);
        // Position in boss arena and aim at boss core
        if (p.x < sim.stage.bossArenaStart + 120) {
          f.p1.right = true;
        } else {
          f.p1.right = false;
          p.facing = 1;
          f.p1.aimLock = true;
          f.p1.up = sim.boss.y + 60 < p.y;
          f.p1.right = true;
        }
      }

      sim.step(f);
      ticks++;
    }

    expect(sim.inBossArena).toBe(true);
    expect(seenPhases.has(1)).toBe(true);
    expect(seenPhases.has(2)).toBe(true);
    expect(seenPhases.has(3)).toBe(true);
    expect(sim.boss.defeated).toBe(true);
    expect(sim.stageCleared).toBe(true);
    expect(sim.activeCheckpointIndex).toBeGreaterThanOrEqual(2);
  });
});
