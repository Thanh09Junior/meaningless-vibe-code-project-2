import { LOGICAL_H, LOGICAL_W } from '../data/balance';
import { ENEMY_BULLET_COLORS, PALETTE } from '../data/palettes';
import { PICKUP_LABELS, WEAPONS } from '../data/weapons';
import type {
  BossEntity,
  EnemyEntity,
  FlyingPodEntity,
  PickupEntity,
  PlayerEntity,
  PropEntity,
  Simulation,
} from '../sim/simulation';
import type { GameSettings } from '../types';

/**
 * Crisp 384x216 pixel-art renderer for IRON VANGUARD.
 * All art is original procedural pixel art using our cohesive 16-color palette.
 */
export class Renderer {
  constructor(private readonly ctx: CanvasRenderingContext2D) {
    this.ctx.imageSmoothingEnabled = false;
  }

  render(sim: Simulation, settings: GameSettings): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (settings.screenShake && sim.shakeTimer > 0) {
      const mag = sim.shakeIntensity * Math.min(1, sim.shakeTimer * 4);
      const ox = Math.round((Math.sin(sim.time * 73) * mag) / 1.4);
      const oy = Math.round((Math.cos(sim.time * 91) * mag) / 1.4);
      ctx.translate(ox, oy);
    }

    this._drawBackground(sim);
    this._drawPlatformsAndGround(sim);
    this._drawCheckpoints(sim);
    this._drawHazards(sim);

    for (const prop of sim.props) this._drawProp(sim, prop);
    for (const pod of sim.flyingPods) this._drawFlyingPod(sim, pod);
    for (const pk of sim.pickups) this._drawPickup(sim, pk);
    for (const e of sim.enemies) this._drawEnemy(sim, e);

    this._drawBoss(sim, sim.boss);
    this._drawDebris(sim);

    for (const p of sim.players) {
      if (p.active && p.alive) {
        this._drawPlayer(sim, p);
      }
    }

    this._drawBullets(sim, settings);
    this._drawParticles(sim);

    if (sim.flashTimer > 0) {
      const maxAlpha = settings.reduceFlash ? 0.2 : 0.72;
      ctx.fillStyle = `rgba(247,249,255,${Math.min(maxAlpha, sim.flashTimer * 2.2)})`;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    ctx.restore();
    this._drawHUD(sim);
  }

  private _drawBackground(sim: Simulation): void {
    const ctx = this.ctx;
    const { theme } = sim.stage;
    const cx = sim.camX;
    const cy = sim.camY;
    const t = sim.time;

    if (theme === 'city') {
      const grad = ctx.createLinearGradient(0, 0, 0, sim.stage.groundY);
      grad.addColorStop(0, '#090b16');
      grad.addColorStop(0.5, '#191430');
      grad.addColorStop(0.85, '#3b1b32');
      grad.addColorStop(1, '#5c262b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      ctx.fillStyle = '#c8d4eb';
      for (let i = 0; i < 24; i++) {
        const sx = (((i * 53 - Math.floor(cx * 0.05)) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W;
        const sy = 14 + ((i * 29) % 62);
        if ((i + Math.floor(t * 2)) % 5 !== 0) {
          ctx.fillRect(sx, sy, 1, 1);
        }
      }

      ctx.save();
      ctx.globalAlpha = 0.09;
      for (let i = 0; i < 3; i++) {
        const bx =
          ((((i * 150 - cx * 0.12) % (LOGICAL_W + 100)) + (LOGICAL_W + 100)) % (LOGICAL_W + 100)) -
          50;
        const sway = Math.sin(t * 0.8 + i * 2.1) * 42;
        ctx.fillStyle = i % 2 === 0 ? PALETTE.cyan : PALETTE.crimson;
        ctx.beginPath();
        ctx.moveTo(bx, sim.stage.groundY);
        ctx.lineTo(bx + sway - 24, 0);
        ctx.lineTo(bx + sway + 24, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      const farOff = -(cx * 0.2) % 96;
      for (let x = farOff - 96; x < LOGICAL_W + 96; x += 48) {
        const idx = Math.abs(Math.floor((x - farOff + cx * 0.2) / 48));
        const h = 44 + ((idx * 37) % 72);
        const bx = Math.floor(x);
        ctx.fillStyle = '#151329';
        ctx.fillRect(bx, sim.stage.groundY - h, 42, h);
        if (idx % 3 === 0) {
          ctx.fillRect(bx + 20, sim.stage.groundY - h - 10, 2, 10);
          ctx.fillStyle = PALETTE.crimson;
          ctx.fillRect(bx + 20, sim.stage.groundY - h - 11, 2, 2);
        }
        ctx.fillStyle = '#2e274d';
        for (let wy = sim.stage.groundY - h + 6; wy < sim.stage.groundY - 14; wy += 8) {
          if ((idx + wy) % 3 !== 0) ctx.fillRect(bx + 6, wy, 4, 3);
          if ((idx + wy) % 2 === 0) ctx.fillRect(bx + 24, wy, 4, 3);
        }
      }

      const midOff = -(cx * 0.45) % 128;
      for (let x = midOff - 128; x < LOGICAL_W + 128; x += 64) {
        const idx = Math.abs(Math.floor((x - midOff + cx * 0.45) / 64));
        const h = 36 + ((idx * 53) % 58);
        const bx = Math.floor(x);
        ctx.fillStyle = '#1f1c36';
        ctx.fillRect(bx, sim.stage.groundY - h, 56, h);
        ctx.fillStyle = '#332d52';
        ctx.fillRect(bx, sim.stage.groundY - h, 56, 3);
        ctx.fillStyle = '#131124';
        for (let wy = sim.stage.groundY - h + 16; wy < sim.stage.groundY - 8; wy += 12) {
          ctx.fillRect(bx + 8, wy, 10, 6);
          ctx.fillRect(bx + 34, wy, 10, 6);
        }
        if (idx % 2 === 0) {
          const neon = idx % 4 === 0 ? PALETTE.cyan : PALETTE.crimson;
          const flick = Math.sin(t * 8 + idx) > -0.8 ? 1 : 0.3;
          ctx.save();
          ctx.globalAlpha = flick;
          ctx.fillStyle = neon;
          ctx.fillRect(bx + 8, sim.stage.groundY - h + 6, 22, 4);
          ctx.restore();
        }
      }
      return;
    }

    if (theme === 'reactor') {
      ctx.fillStyle = '#0c101d';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      const pipeOff = -(cy * 0.35) % 48;
      ctx.fillStyle = '#171f33';
      ctx.fillRect(24, 0, 20, LOGICAL_H);
      ctx.fillRect(LOGICAL_W - 44, 0, 20, LOGICAL_H);
      ctx.fillRect(LOGICAL_W / 2 - 22, 0, 44, LOGICAL_H);

      const pulse = 0.55 + Math.sin(t * 5) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillRect(LOGICAL_W / 2 - 6, 0, 12, LOGICAL_H);
      ctx.restore();

      ctx.fillStyle = '#25304d';
      for (let y = pipeOff - 48; y < LOGICAL_H + 48; y += 48) {
        const ry = Math.floor(y);
        ctx.fillRect(0, ry, LOGICAL_W, 5);
        ctx.fillStyle = '#3d4766';
        ctx.fillRect(0, ry, LOGICAL_W, 2);
        ctx.fillStyle = '#25304d';
      }
      ctx.fillStyle = '#1d2438';
      ctx.fillRect(0, 0, 16, LOGICAL_H);
      ctx.fillRect(LOGICAL_W - 16, 0, 16, LOGICAL_H);
      ctx.fillStyle = '#3d4766';
      ctx.fillRect(14, 0, 2, LOGICAL_H);
      ctx.fillRect(LOGICAL_W - 16, 0, 2, LOGICAL_H);
      return;
    }

    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    grad.addColorStop(0, '#070a18');
    grad.addColorStop(0.55, '#1b1d3d');
    grad.addColorStop(1, '#4a2545');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    const speedScroll = t * 240;
    ctx.fillStyle = '#7685a8';
    for (let i = 0; i < 18; i++) {
      const sx = (((i * 67 - speedScroll * 0.4) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W;
      const sy = 16 + ((i * 23) % 70);
      ctx.fillRect(Math.floor(sx), sy, 6, 1);
    }

    const ridgeOff = -(speedScroll * 0.35) % 96;
    ctx.fillStyle = '#191933';
    for (let x = ridgeOff - 96; x < LOGICAL_W + 96; x += 64) {
      const rx = Math.floor(x);
      ctx.beginPath();
      ctx.moveTo(rx, sim.stage.groundY);
      ctx.lineTo(rx + 28, sim.stage.groundY - 58);
      ctx.lineTo(rx + 64, sim.stage.groundY);
      ctx.closePath();
      ctx.fill();
    }

    const pylonOff = -(speedScroll * 1.4) % 96;
    ctx.fillStyle = '#2a2e47';
    for (let x = pylonOff - 96; x < LOGICAL_W + 96; x += 96) {
      ctx.fillRect(Math.floor(x), sim.stage.groundY + 12, 10, LOGICAL_H - sim.stage.groundY);
    }
  }

  private _drawPlatformsAndGround(sim: Simulation): void {
    const ctx = this.ctx;
    const cx = sim.camX;
    const cy = sim.camY;
    const { groundY, pits, platforms, theme } = sim.stage;

    if (sim.stage.type !== 'vertical') {
      const gy = Math.floor(groundY - cy);
      let segStart = Math.floor(cx);
      const viewEnd = Math.ceil(cx + LOGICAL_W);

      const sortedPits = [...pits].sort((a, b) => a.x - b.x);
      const drawSeg = (x0: number, x1: number) => {
        if (x1 <= x0) return;
        const sx = Math.floor(x0 - cx);
        const sw = Math.ceil(x1 - x0);
        if (theme === 'maglev') {
          ctx.fillStyle = '#2c354f';
          ctx.fillRect(sx, gy, sw, LOGICAL_H - gy);
          ctx.fillStyle = '#7685a8';
          ctx.fillRect(sx, gy, sw, 3);
          ctx.fillStyle = PALETTE.amber;
          ctx.fillRect(sx, gy + 5, sw, 2);
          const panelOff = -Math.floor((cx + sim.time * 40) % 28);
          ctx.fillStyle = '#1b2136';
          for (let px = sx + panelOff; px < sx + sw; px += 28) {
            if (px >= sx && px + 14 <= sx + sw) {
              ctx.fillRect(px, gy + 10, 14, 12);
            }
          }
          ctx.fillStyle = PALETTE.cyan;
          ctx.fillRect(sx, gy + 26, sw, 2);
        } else {
          ctx.fillStyle = '#232942';
          ctx.fillRect(sx, gy, sw, LOGICAL_H - gy);
          ctx.fillStyle = '#4c577a';
          ctx.fillRect(sx, gy, sw, 3);
          ctx.fillStyle = '#161a2b';
          ctx.fillRect(sx, gy + 3, sw, 2);
          const dashOff = -(Math.floor(cx) % 32);
          ctx.fillStyle = PALETTE.gold;
          for (let rx = dashOff; rx < LOGICAL_W; rx += 32) {
            const worldX = cx + rx;
            if (worldX >= x0 && worldX + 12 <= x1) {
              ctx.fillRect(Math.floor(rx), gy + 14, 12, 2);
            }
          }
        }
      };

      for (const pit of sortedPits) {
        if (pit.x + pit.w < segStart) continue;
        if (pit.x > viewEnd) break;
        drawSeg(segStart, Math.min(pit.x, viewEnd));
        const leftEdge = Math.floor(pit.x - cx);
        const rightEdge = Math.floor(pit.x + pit.w - cx);
        ctx.fillStyle = PALETTE.crimson;
        ctx.fillRect(leftEdge - 3, gy, 3, 12);
        ctx.fillRect(rightEdge, gy, 3, 12);
        segStart = Math.max(segStart, pit.x + pit.w);
      }
      drawSeg(segStart, viewEnd);
    } else {
      const gy = Math.floor(groundY - cy);
      if (gy < LOGICAL_H) {
        ctx.fillStyle = '#25304d';
        ctx.fillRect(0, gy, LOGICAL_W, LOGICAL_H - gy);
        ctx.fillStyle = PALETTE.cyan;
        ctx.fillRect(0, gy, LOGICAL_W, 3);
      }
    }

    for (const p of platforms) {
      const sx = Math.floor(p.x - cx);
      const sy = Math.floor(p.y - cy);
      if (sx + p.w < -16 || sx > LOGICAL_W + 16 || sy + p.h < -16 || sy > LOGICAL_H + 16) continue;
      ctx.fillStyle = '#2c354f';
      ctx.fillRect(sx, sy, p.w, p.h);
      ctx.fillStyle = theme === 'reactor' ? PALETTE.emerald : PALETTE.cyan;
      ctx.fillRect(sx, sy, p.w, 2);
      ctx.fillStyle = '#15192b';
      for (let gx = sx + 4; gx < sx + p.w - 4; gx += 10) {
        ctx.fillRect(gx, sy + 3, 5, 2);
      }
    }
  }

  private _drawCheckpoints(sim: Simulation): void {
    const ctx = this.ctx;
    for (let i = 0; i < sim.stage.checkpoints.length; i++) {
      const cp = sim.stage.checkpoints[i];
      const sx = Math.floor(cp.respawnX - sim.camX);
      const sy = Math.floor(cp.respawnY + 28 - sim.camY);
      if (sx < -20 || sx > LOGICAL_W + 20 || sy < -30 || sy > LOGICAL_H + 30) continue;
      const active = i <= sim.activeCheckpointIndex;
      ctx.fillStyle = '#4c577a';
      ctx.fillRect(sx + 6, sy - 24, 3, 24);
      ctx.fillStyle = active ? PALETTE.emerald : PALETTE.amber;
      ctx.fillRect(sx + 9, sy - 23, 10, 6);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(sx + 6, sy - 26, 3, 2);
    }
  }

  private _drawHazards(sim: Simulation): void {
    const ctx = this.ctx;
    for (const h of sim.stage.hazards) {
      const sx = Math.floor(h.x - sim.camX);
      const sy = Math.floor(h.y - sim.camY);
      if (sx + h.w < -30 || sx > LOGICAL_W + 30 || sy + h.h < -30 || sy > LOGICAL_H + 30) continue;

      const st = sim.isHazardState(h);
      if (h.kind === 'gantry') {
        ctx.fillStyle = '#232942';
        ctx.fillRect(sx, sy, h.w, h.h);
        for (let bx = sx; bx < sx + h.w; bx += 8) {
          ctx.fillStyle = ((bx - sx) / 8) % 2 === 0 ? PALETTE.gold : '#090b16';
          ctx.fillRect(bx, sy + h.h - 4, 4, 4);
        }
        if (Math.floor(sim.time * 10) % 2 === 0) {
          ctx.fillStyle = PALETTE.crimson;
          ctx.fillRect(sx + h.w / 2 - 3, sy + 2, 6, 4);
        }
      } else if (h.kind === 'steam_vent') {
        ctx.fillStyle = '#4c577a';
        ctx.fillRect(sx - 2, sy, 6, h.h);
        if (st === 'warn') {
          if (Math.floor(sim.time * 18) % 2 === 0) {
            ctx.fillStyle = 'rgba(255, 159, 28, 0.55)';
            ctx.fillRect(sx + 4, sy + 2, h.w - 4, h.h - 4);
          }
        } else if (st === 'active') {
          ctx.fillStyle = PALETTE.amber;
          ctx.fillRect(sx + 4, sy, h.w - 4, h.h);
          ctx.fillStyle = PALETTE.white;
          ctx.fillRect(sx + 4, sy + 3, h.w - 4, Math.max(2, h.h - 6));
        }
      }
    }
  }

  private _drawPlayer(sim: Simulation, p: PlayerEntity): void {
    const ctx = this.ctx;
    const sx = Math.floor(p.x - sim.camX);
    const sy = Math.floor(p.y - sim.camY);

    ctx.save();
    if (p.invulnTimer > 0 && Math.floor(sim.time * 18) % 2 === 0) {
      ctx.globalAlpha = 0.42;
    }

    const armor = p.id === 1 ? PALETTE.p1Armor : PALETTE.p2Armor;
    const trim = p.id === 1 ? PALETTE.p1Trim : PALETTE.p2Trim;
    const band = p.id === 1 ? PALETTE.p1Band : PALETTE.p2Band;

    if (p.barrierTimer > 0) {
      ctx.strokeStyle = Math.floor(sim.time * 14) % 2 === 0 ? PALETTE.cyan : PALETTE.white;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx + p.w / 2, sy + p.h / 2, 16, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!p.onGround) {
      const cx = sx + p.w / 2;
      const cy = sy + p.h / 2 + 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.somersaultAngle);
      ctx.fillStyle = armor;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = trim;
      ctx.fillRect(-5, -5, 10, 4);
      ctx.fillStyle = band;
      ctx.fillRect(-7, -2, 14, 3);
      ctx.fillStyle = PALETTE.skin;
      ctx.fillRect(-3, -7, 6, 4);
      ctx.restore();
      this._drawWeaponBarrel(cx, cy, p);
      ctx.restore();
      return;
    }

    if (p.prone) {
      const py = sy + p.h - 11;
      ctx.fillStyle = '#1b2b4a';
      ctx.fillRect(p.facing > 0 ? sx : sx + 10, py + 5, 10, 5);
      ctx.fillStyle = armor;
      ctx.fillRect(sx + 5, py + 2, 11, 7);
      ctx.fillStyle = trim;
      ctx.fillRect(sx + 6, py + 2, 9, 2);
      const hx = p.facing > 0 ? sx + 12 : sx + 1;
      ctx.fillStyle = PALETTE.skin;
      ctx.fillRect(hx, py, 7, 6);
      ctx.fillStyle = band;
      ctx.fillRect(hx - 1, py, 9, 2);
      this._drawWeaponBarrel(sx + 10, py + 5, p);
      ctx.restore();
      return;
    }

    const stride = Math.abs(p.vx) > 5 ? [0, 3, 4, 1, -3, -4][Math.floor(p.runCycle) % 6] : 0;
    ctx.fillStyle = '#19243d';
    ctx.fillRect(sx + 4 + stride, sy + 18, 5, 10);
    ctx.fillRect(sx + 11 - stride, sy + 18, 5, 10);
    ctx.fillStyle = '#090b16';
    ctx.fillRect(sx + 4 + stride, sy + 25, 6, 3);
    ctx.fillRect(sx + 10 - stride, sy + 25, 6, 3);

    ctx.fillStyle = armor;
    ctx.fillRect(sx + 4, sy + 9, 12, 10);
    ctx.fillStyle = trim;
    ctx.fillRect(sx + 5, sy + 10, 10, 4);
    ctx.fillStyle = '#1b2136';
    ctx.fillRect(sx + 4, sy + 16, 12, 2);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(sx + 9, sy + 16, 2, 2);

    ctx.fillStyle = PALETTE.skin;
    ctx.fillRect(sx + 6, sy + 2, 8, 7);
    ctx.fillStyle = '#090b16';
    ctx.fillRect(p.facing > 0 ? sx + 11 : sx + 7, sy + 4, 2, 2);
    ctx.fillStyle = band;
    ctx.fillRect(sx + 5, sy + 1, 10, 3);
    const tailX = p.facing > 0 ? sx + 1 : sx + 15;
    const tailWave = Math.floor(sim.time * 12) % 2;
    ctx.fillRect(tailX, sy + 2 + tailWave, 4, 2);

    this._drawWeaponBarrel(sx + 10, sy + 12, p);

    if (p.rapidFireTimer > 0 && Math.floor(sim.time * 16) % 2 === 0) {
      ctx.fillStyle = '#f72585';
      ctx.fillRect(sx + 10 + p.aimX * 12, sy + 12 + p.aimY * 12, 3, 3);
    }

    ctx.restore();
  }

  private _drawWeaponBarrel(cx: number, cy: number, p: PlayerEntity): void {
    const ctx = this.ctx;
    ctx.strokeStyle = PALETTE.silver;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + p.aimX * 12, cy + p.aimY * 12);
    ctx.stroke();

    ctx.strokeStyle = WEAPONS[p.weapon].color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + p.aimX * 4, cy + p.aimY * 4);
    ctx.lineTo(cx + p.aimX * 11, cy + p.aimY * 11);
    ctx.stroke();

    if (p.muzzleTimer > 0) {
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(Math.floor(cx + p.aimX * 13 - 2), Math.floor(cy + p.aimY * 13 - 2), 5, 5);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(Math.floor(cx + p.aimX * 14 - 1), Math.floor(cy + p.aimY * 14 - 1), 3, 3);
    }
  }

  private _drawEnemy(sim: Simulation, e: EnemyEntity): void {
    const ctx = this.ctx;
    const sx = Math.floor(e.x - sim.camX);
    const sy = Math.floor(e.y - sim.camY);
    if (sx + e.w < -24 || sx > LOGICAL_W + 24 || sy + e.h < -24 || sy > LOGICAL_H + 24) return;

    const flash = e.hitFlash > 0;
    const warn = e.telegraphTimer > 0 && Math.floor(sim.time * 22) % 2 === 0;

    if (e.state === 'hidden') {
      ctx.fillStyle = '#5c262b';
      ctx.fillRect(sx + 2, sy + e.h - 4, e.w - 4, 4);
      return;
    }

    switch (e.type) {
      case 'runner':
      case 'sniper': {
        const body = e.type === 'sniper' ? '#3d4766' : '#4a5d23';
        const helm = e.type === 'sniper' ? '#1f263b' : '#2b3812';
        ctx.fillStyle = flash ? PALETTE.white : body;
        ctx.fillRect(sx + 3, sy + 7, 10, 11);
        ctx.fillStyle = flash ? PALETTE.white : PALETTE.skinShade;
        ctx.fillRect(sx + 4, sy + 2, 8, 5);
        ctx.fillStyle = flash ? PALETTE.white : helm;
        ctx.fillRect(sx + 3, sy, 10, 3);
        ctx.fillStyle = '#161a2b';
        const stride = e.type === 'runner' ? (Math.floor(sim.time * 12) % 2) * 2 : 0;
        ctx.fillRect(sx + 3 + stride, sy + 18, 4, 6);
        ctx.fillRect(sx + 9 - stride, sy + 18, 4, 6);
        ctx.fillStyle = PALETTE.steel;
        ctx.fillRect(e.facing > 0 ? sx + 10 : sx - 3, sy + 10, 9, 3);
        if (e.type === 'sniper' && e.telegraphTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,42,84,0.85)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(sx + 8, sy + 11);
          ctx.lineTo(sx + 8 + Math.cos(e.aimAngle) * 140, sy + 11 + Math.sin(e.aimAngle) * 140);
          ctx.stroke();
          ctx.restore();
        }
        break;
      }

      case 'wall_turret':
      case 'rotating_cannon': {
        ctx.fillStyle = flash ? PALETTE.white : '#353e59';
        ctx.fillRect(sx, sy, e.w, e.h);
        ctx.fillStyle = flash ? PALETTE.white : '#5c6b8f';
        ctx.fillRect(sx + 2, sy + 2, e.w - 4, e.h - 4);
        ctx.fillStyle = warn ? PALETTE.crimson : '#161a2b';
        ctx.fillRect(sx + 5, sy + 5, e.w - 10, e.h - 10);
        const cx = sx + e.w / 2;
        const cy = sy + e.h / 2;
        ctx.strokeStyle = warn ? PALETTE.gold : PALETTE.silver;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(e.aimAngle) * 11, cy + Math.sin(e.aimAngle) * 11);
        ctx.stroke();
        break;
      }

      case 'flyer': {
        ctx.fillStyle = flash ? PALETTE.white : '#4a5578';
        ctx.fillRect(sx + 2, sy + 4, 16, 8);
        ctx.fillStyle = flash ? PALETTE.white : '#7685a8';
        ctx.fillRect(sx, sy + 6, 20, 4);
        ctx.fillStyle = warn ? PALETTE.gold : PALETTE.cyan;
        ctx.fillRect(sx + 7, sy + 6, 6, 4);
        ctx.fillStyle = PALETTE.crimson;
        ctx.fillRect(sx + 8, sy + 12, 4, 3);
        break;
      }

      case 'grenadier': {
        ctx.fillStyle = flash ? PALETTE.white : '#7a3b2e';
        ctx.fillRect(sx + 3, sy + 7, 12, 11);
        ctx.fillStyle = flash ? PALETTE.white : '#c96f4b';
        ctx.fillRect(sx + 4, sy + 1, 10, 6);
        ctx.fillStyle = '#232942';
        ctx.fillRect(sx + 4, sy + 18, 4, 6);
        ctx.fillRect(sx + 10, sy + 18, 4, 6);
        if (e.telegraphTimer > 0) {
          ctx.fillStyle = warn ? PALETTE.white : PALETTE.amber;
          ctx.fillRect(sx + 7, sy - 5, 5, 5);
        }
        break;
      }

      case 'ambusher': {
        ctx.fillStyle = flash ? PALETTE.white : '#7b2cbf';
        ctx.fillRect(sx + 2, sy + 4, 14, 11);
        ctx.fillStyle = warn ? PALETTE.gold : PALETTE.crimson;
        ctx.fillRect(sx + (e.facing > 0 ? 11 : 3), sy + 6, 4, 3);
        ctx.fillStyle = '#3c096c';
        ctx.fillRect(sx + 1, sy + 14, 4, 6);
        ctx.fillRect(sx + 13, sy + 14, 4, 6);
        break;
      }

      case 'shield_unit': {
        ctx.fillStyle = flash ? PALETTE.white : '#5c262b';
        ctx.fillRect(sx + 2, sy + 5, 20, 19);
        ctx.fillStyle = flash ? PALETTE.white : '#9e3838';
        ctx.fillRect(sx + 5, sy, 14, 7);
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(sx + 8, sy + 2, 8, 3);
        ctx.fillStyle = '#1b2136';
        ctx.fillRect(sx + 4, sy + 24, 6, 6);
        ctx.fillRect(sx + 14, sy + 24, 6, 6);
        if (e.telegraphTimer <= 0) {
          const shX = e.facing > 0 ? sx + 21 : sx - 3;
          ctx.fillStyle = PALETTE.cyan;
          ctx.fillRect(shX, sy + 3, 4, 24);
          ctx.fillStyle = PALETTE.white;
          ctx.fillRect(shX + 1, sy + 5, 1, 20);
        }
        break;
      }

      case 'mini_boss': {
        ctx.fillStyle = flash ? PALETTE.white : '#2c354f';
        ctx.fillRect(sx + 2, sy + 4, e.w - 4, e.h - 10);
        ctx.fillStyle = flash ? PALETTE.white : '#526085';
        ctx.fillRect(sx + 6, sy + 8, e.w - 12, e.h - 18);
        ctx.fillStyle = warn ? PALETTE.gold : PALETTE.crimson;
        ctx.fillRect(sx + 10, sy + 12, 24, 7);
        ctx.fillStyle = '#161a2b';
        ctx.fillRect(sx, sy + e.h - 8, e.w, 8);
        ctx.fillStyle = '#090b16';
        ctx.fillRect(sx + 4, sy - 6, e.w - 8, 3);
        ctx.fillStyle = PALETTE.crimson;
        ctx.fillRect(sx + 4, sy - 6, Math.floor((e.w - 8) * Math.max(0, e.hp / e.maxHp)), 3);
        break;
      }
    }

    if (warn) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(sx + e.w / 2 - 1, sy - 7, 3, 5);
    }
  }

  private _drawProp(sim: Simulation, prop: PropEntity): void {
    const ctx = this.ctx;
    const sx = Math.floor(prop.x - sim.camX);
    const sy = Math.floor(prop.y - sim.camY);
    if (sx + prop.w < -20 || sx > LOGICAL_W + 20) return;
    const flash = prop.hitFlash > 0;

    if (prop.kind === 'barrel') {
      ctx.fillStyle = flash ? PALETTE.white : '#c92a2a';
      ctx.fillRect(sx, sy, prop.w, prop.h);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(sx, sy + 4, prop.w, 3);
      ctx.fillRect(sx, sy + 14, prop.w, 3);
      ctx.fillStyle = '#6e1414';
      ctx.fillRect(sx + 2, sy + 8, prop.w - 4, 5);
    } else if (prop.kind === 'barricade') {
      ctx.fillStyle = flash ? PALETTE.white : '#495057';
      ctx.fillRect(sx, sy, prop.w, prop.h);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(sx + 2, sy + 3, prop.w - 4, 4);
      ctx.fillStyle = '#1f2430';
      ctx.fillRect(sx + 4, sy + 11, prop.w - 8, 13);
    } else if (prop.kind === 'capsule') {
      const bob = Math.round(Math.sin(sim.time * 5 + prop.x) * 3);
      const cy = sy + bob;
      ctx.fillStyle = PALETTE.steel;
      ctx.fillRect(sx, cy, prop.w, prop.h);
      const info = PICKUP_LABELS[prop.pickup ?? 'S'];
      ctx.fillStyle = info.color;
      ctx.fillRect(sx + 2, cy + 2, prop.w - 4, prop.h - 4);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 8px monospace';
      ctx.fillText(info.short, sx + 5, cy + 11);
    }
  }

  private _drawFlyingPod(sim: Simulation, pod: FlyingPodEntity): void {
    const ctx = this.ctx;
    const sx = Math.floor(pod.x - sim.camX);
    const sy = Math.floor(pod.y - sim.camY);
    const flash = pod.hitFlash > 0;
    ctx.fillStyle = flash ? PALETTE.white : PALETTE.crimson;
    ctx.fillRect(sx + 2, sy + 2, pod.w - 4, pod.h - 4);
    ctx.fillStyle = PALETTE.silver;
    ctx.fillRect(sx, sy + 5, pod.w, 4);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(sx + 7, sy + 4, 8, 6);
  }

  private _drawPickup(sim: Simulation, pk: PickupEntity): void {
    const ctx = this.ctx;
    const sx = Math.floor(pk.x - sim.camX);
    const sy = Math.floor(pk.y - sim.camY);
    const info = PICKUP_LABELS[pk.kind];
    const pulse = Math.floor(sim.time * 10) % 2 === 0;
    ctx.fillStyle = pulse ? PALETTE.white : PALETTE.silver;
    ctx.fillRect(sx, sy, pk.w, pk.h);
    ctx.fillStyle = info.color;
    ctx.fillRect(sx + 2, sy + 2, pk.w - 4, pk.h - 4);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 8px monospace';
    ctx.fillText(info.short, sx + 4, sy + 10);
  }

  private _drawBoss(sim: Simulation, b: BossEntity): void {
    if (!b.active) return;
    const ctx = this.ctx;
    const sx = Math.floor(b.x - sim.camX);
    const sy = Math.floor(b.y - sim.camY);
    const flash = b.hitFlash > 0;
    const p3 = b.phase === 3;

    if (b.id === 'colossus') {
      ctx.fillStyle = flash ? PALETTE.white : p3 ? '#591638' : '#2d344d';
      ctx.fillRect(sx, sy, b.w, b.h);
      ctx.fillStyle = flash ? PALETTE.white : p3 ? '#8c1d40' : '#4a5678';
      ctx.fillRect(sx + 8, sy + 10, b.w - 16, b.h - 20);
      ctx.fillStyle =
        b.telegraphTimer > 0 && Math.floor(sim.time * 18) % 2 === 0
          ? PALETTE.crimson
          : PALETTE.steel;
      ctx.fillRect(sx - 12, sy + 16, 22, 16);
      ctx.fillStyle = '#181c2e';
      ctx.fillRect(sx + 18, sy - 10, 44, 18);
      ctx.fillStyle = p3 ? PALETTE.crimson : PALETTE.cyan;
      ctx.fillRect(sx + 24, sy - 4, 28, 6);
      const coreX = sx + 14;
      const coreY = sy + 50;
      ctx.fillStyle = '#140b1c';
      ctx.fillRect(coreX - 4, coreY - 4, 36, 36);
      ctx.fillStyle = b.phase >= 2 ? (p3 ? PALETTE.crimson : PALETTE.cyan) : PALETTE.amber;
      ctx.fillRect(coreX, coreY, 28, 28);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(coreX + 8, coreY + 8, 12, 12);

      if (b.laserCharge > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,42,84,0.85)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(coreX + 14, coreY + 14);
        ctx.lineTo(
          coreX + 14 + Math.cos(b.laserAngle) * 400,
          coreY + 14 + Math.sin(b.laserAngle) * 400
        );
        ctx.stroke();
        ctx.restore();
      } else if (b.laserFire > 0) {
        ctx.save();
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(coreX + 14, coreY + 14);
        ctx.lineTo(
          coreX + 14 + Math.cos(b.laserAngle) * 400,
          coreY + 14 + Math.sin(b.laserAngle) * 400
        );
        ctx.stroke();
        ctx.strokeStyle = PALETTE.white;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }
    } else if (b.id === 'sentinel') {
      for (const col of b.beamColumns) {
        const bx = Math.floor(col.x - sim.camX);
        if (col.warn > 0) {
          ctx.fillStyle = 'rgba(255,42,84,0.3)';
          ctx.fillRect(bx - 10, 0, 20, LOGICAL_H);
          ctx.fillStyle = PALETTE.gold;
          ctx.fillRect(bx - 1, 0, 2, LOGICAL_H);
        } else {
          ctx.fillStyle = PALETTE.cyan;
          ctx.fillRect(bx - 10, 0, 20, LOGICAL_H);
          ctx.fillStyle = PALETTE.white;
          ctx.fillRect(bx - 4, 0, 8, LOGICAL_H);
        }
      }

      ctx.fillStyle = flash ? PALETTE.white : p3 ? '#591638' : '#25304d';
      ctx.fillRect(sx, sy, b.w, b.h);
      ctx.fillStyle = flash ? PALETTE.white : '#4a5a82';
      ctx.fillRect(sx + 6, sy + 6, b.w - 12, b.h - 12);
      ctx.fillStyle = p3 ? PALETTE.crimson : PALETTE.emerald;
      ctx.fillRect(sx + 26, sy + 20, 32, 32);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(sx + 34, sy + 28, 16, 16);
      for (let k = 0; k < 2; k++) {
        const a = b.orbitAngle + k * Math.PI;
        const ox = Math.floor(sx + b.w / 2 + Math.cos(a) * 46) - 6;
        const oy = Math.floor(sy + b.h / 2 + Math.sin(a) * 24) - 6;
        ctx.fillStyle = PALETTE.cyan;
        ctx.fillRect(ox, oy, 12, 12);
      }
    } else {
      ctx.fillStyle = flash ? PALETTE.white : p3 ? '#6b1839' : '#2f3a59';
      ctx.fillRect(sx + 8, sy + 12, b.w - 12, b.h - 24);
      ctx.fillStyle = flash ? PALETTE.white : '#4c5c87';
      ctx.fillRect(sx + 22, sy, b.w - 30, 14);
      ctx.fillRect(sx + 22, sy + b.h - 14, b.w - 30, 14);
      ctx.fillStyle = b.telegraphTimer > 0 ? PALETTE.gold : PALETTE.crimson;
      ctx.fillRect(sx + 16, sy + 26, 36, 24);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(sx + 22, sy + 32, 16, 10);
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(sx + b.w - 4, sy + 24, 8 + (Math.floor(sim.time * 24) % 6), 24);
    }
  }

  private _drawDebris(sim: Simulation): void {
    const ctx = this.ctx;
    for (const d of sim.debris) {
      const sx = Math.floor(d.x - sim.camX);
      const sy = Math.floor(d.y - sim.camY);
      const gy = Math.floor(sim.stage.groundY - sim.camY);
      ctx.fillStyle = 'rgba(255,42,84,0.65)';
      ctx.fillRect(sx - 2, gy - 3, d.w + 4, 3);
      if (d.warn <= 0) {
        ctx.fillStyle = PALETTE.amber;
        ctx.fillRect(sx, sy, d.w, d.h);
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(sx + 3, sy + 3, 6, 6);
      }
    }
  }

  private _drawBullets(sim: Simulation, settings: GameSettings): void {
    const ctx = this.ctx;
    const eCols = settings.colorblindBullets
      ? ENEMY_BULLET_COLORS.colorblind
      : ENEMY_BULLET_COLORS.standard;

    sim.playerBullets.forEachActive((b) => {
      const sx = Math.floor(b.x - sim.camX);
      const sy = Math.floor(b.y - sim.camY);
      const spec = WEAPONS[b.weaponId];
      ctx.fillStyle = settings.colorblindBullets ? spec.cbColor : spec.color;
      ctx.fillRect(sx, sy, b.w, b.h);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(sx + 1, sy + 1, Math.max(1, b.w - 2), Math.max(1, b.h - 2));
    });

    sim.enemyBullets.forEachActive((b) => {
      const sx = Math.floor(b.x - sim.camX);
      const sy = Math.floor(b.y - sim.camY);
      ctx.fillStyle = b.gravity ? eCols.grenade : eCols.outer;
      ctx.fillRect(sx - 1, sy - 1, b.w + 2, b.h + 2);
      ctx.fillStyle = eCols.core;
      ctx.fillRect(sx + 1, sy + 1, Math.max(2, b.w - 2), Math.max(2, b.h - 2));
    });
  }

  private _drawParticles(sim: Simulation): void {
    const ctx = this.ctx;
    sim.particles.forEachActive((pt) => {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.floor(pt.x - sim.camX), Math.floor(pt.y - sim.camY), pt.size, pt.size);
    });
    ctx.font = 'bold 8px monospace';
    for (const pop of sim.popups) {
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(pop.text, Math.floor(pop.x - sim.camX) + 1, Math.floor(pop.y - sim.camY) + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, Math.floor(pop.x - sim.camX), Math.floor(pop.y - sim.camY));
    }
  }

  private _drawHUD(sim: Simulation): void {
    const ctx = this.ctx;
    const p1 = sim.players[0];
    const p2 = sim.players[1];

    ctx.fillStyle = 'rgba(9, 11, 22, 0.8)';
    ctx.fillRect(0, 0, LOGICAL_W, 18);
    ctx.fillStyle = '#25304d';
    ctx.fillRect(0, 18, LOGICAL_W, 1);

    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = PALETTE.p1Trim;
    ctx.fillText('P1', 5, 11);
    ctx.fillStyle = PALETTE.crimson;
    ctx.fillText(`x${p1.lives}`, 19, 11);
    ctx.fillStyle = WEAPONS[p1.weapon].color;
    ctx.fillText(`[${p1.weapon}]`, 38, 11);

    if (p1.barrierTimer > 0) {
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText('B', 57, 11);
    }
    if (p1.rapidFireTimer > 0) {
      ctx.fillStyle = '#f72585';
      ctx.fillText('F', 65, 11);
    }

    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`SCR ${String(sim.totalScore).padStart(7, '0')}`, 78, 11);

    if (p2.active) {
      ctx.fillStyle = PALETTE.p2Trim;
      ctx.fillText('P2', 158, 11);
      ctx.fillStyle = PALETTE.crimson;
      ctx.fillText(`x${p2.lives}`, 172, 11);
      ctx.fillStyle = WEAPONS[p2.weapon].color;
      ctx.fillText(`[${p2.weapon}]`, 191, 11);
      if (p2.barrierTimer > 0) {
        ctx.fillStyle = PALETTE.cyan;
        ctx.fillText('B', 210, 11);
      }
      if (p2.rapidFireTimer > 0) {
        ctx.fillStyle = '#f72585';
        ctx.fillText('F', 218, 11);
      }
    } else {
      ctx.fillStyle = '#6c7a9c';
      ctx.fillText('P2:DROP-IN', 158, 11);
    }

    ctx.fillStyle = PALETTE.silver;
    ctx.fillText(sim.stage.code, 228, 11);

    let prog = 0;
    if (sim.stage.type === 'vertical') {
      const totalDist = Math.max(1, sim.stage.height - LOGICAL_H - sim.stage.bossArenaStart);
      prog = Math.max(0, Math.min(1, (sim.stage.height - LOGICAL_H - sim.camY) / totalDist));
    } else {
      prog = Math.max(0, Math.min(1, sim.camX / Math.max(1, sim.stage.bossArenaStart)));
    }
    ctx.fillStyle = '#232942';
    ctx.fillRect(280, 6, 94, 6);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(280, 6, Math.floor(94 * prog), 6);

    if (sim.boss.active && !sim.boss.defeated) {
      const bw = 200;
      const bx = (LOGICAL_W - bw) / 2;
      ctx.fillStyle = 'rgba(9, 11, 22, 0.88)';
      ctx.fillRect(bx - 6, LOGICAL_H - 20, bw + 12, 16);
      ctx.fillStyle = PALETTE.crimson;
      ctx.fillText(`${sim.boss.name} // PHASE ${sim.boss.phase}`, bx, LOGICAL_H - 12);
      ctx.fillStyle = '#232942';
      ctx.fillRect(bx, LOGICAL_H - 9, bw, 5);
      const frac = Math.max(0, sim.boss.hp / sim.boss.maxHp);
      ctx.fillStyle = sim.boss.phase === 3 ? PALETTE.crimson : PALETTE.cyan;
      ctx.fillRect(bx, LOGICAL_H - 9, Math.floor(bw * frac), 5);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(bx + Math.floor(bw * 0.33), LOGICAL_H - 9, 1, 5);
      ctx.fillRect(bx + Math.floor(bw * 0.66), LOGICAL_H - 9, 1, 5);
    }
  }
}
