import {
  ASSIST_RESPAWN_INVULN_SEC,
  BARRIER_DURATION_SEC,
  CHEAT_LIVES,
  COYOTE_FRAMES,
  DEFAULT_CONTINUES,
  DIFFICULTIES,
  FIXED_DT,
  GRAVITY,
  JUMP_BUFFER_FRAMES,
  LOGICAL_H,
  LOGICAL_W,
  MAX_FALL_SPEED,
  PLAYER_HURT_H,
  PLAYER_HURT_W,
  PLAYER_JUMP_CUT_MULTIPLIER,
  PLAYER_JUMP_VELOCITY,
  PLAYER_PRONE_HURT_H,
  PLAYER_PRONE_HURT_W,
  PLAYER_SPEED,
  PLAYER_SPRITE_H,
  PLAYER_SPRITE_W,
  RAPID_FIRE_DURATION_SEC,
  RAPID_FIRE_MULTIPLIER,
  RESPAWN_INVULN_SEC,
  computeStageMedal,
  difficultyRank,
} from '../data/balance';
import { ENEMY_SPECS } from '../data/enemies';
import { getStageById } from '../data/stages';
import { PICKUP_LABELS, WEAPONS } from '../data/weapons';
import { pointToRayDistance, rectsOverlap, sweptRectOverlap } from '../engine/collision';
import { ObjectPool, type Poolable } from '../engine/pool';
import { SeededRng } from '../engine/rng';
import type {
  DifficultyId,
  EnemyType,
  FrameInput,
  GameMode,
  HazardDef,
  PickupKind,
  PlayerInputState,
  Rect,
  SimEvent,
  StageConfig,
  StageResult,
  WeaponId,
} from '../types';

export interface PlayerEntity {
  id: 1 | 2;
  active: boolean;
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  aimX: number;
  aimY: number;
  onGround: boolean;
  prone: boolean;
  coyoteFrames: number;
  jumpBufferFrames: number;
  prevJumpDown: boolean;
  dropTimer: number;
  lives: number;
  weapon: WeaponId;
  fireCooldown: number;
  muzzleTimer: number;
  invulnTimer: number;
  barrierTimer: number;
  rapidFireTimer: number;
  respawnTimer: number;
  somersaultAngle: number;
  runCycle: number;
  hitFlash: number;
  deaths: number;
  score: number;
}

export interface BulletEntity extends Poolable {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dmg: number;
  weaponId: WeaponId;
  ownerId: 1 | 2 | 0;
  pierce: boolean;
  homing: boolean;
  gravity: boolean;
  life: number;
  color: string;
  hitIds: Set<number>;
}

export interface ParticleEntity extends Poolable {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface PopupEntity {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface EnemyEntity {
  uid: number;
  type: EnemyType;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  score: number;
  baseY: number;
  state: 'idle' | 'patrol' | 'telegraph' | 'attack' | 'hidden';
  timer: number;
  telegraphTimer: number;
  aimAngle: number;
  hitFlash: number;
  onGround: boolean;
  burstLeft: number;
}

export interface PropEntity {
  uid: number;
  kind: 'barrel' | 'barricade' | 'capsule';
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  pickup?: PickupKind;
  hitFlash: number;
}

export interface FlyingPodEntity {
  uid: number;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  w: number;
  h: number;
  hp: number;
  pickup: PickupKind;
  phase: number;
  hitFlash: number;
}

export interface PickupEntity {
  uid: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  kind: PickupKind;
  life: number;
}

export interface DebrisEntity {
  x: number;
  y: number;
  w: number;
  h: number;
  warn: number;
  vy: number;
}

export interface BossEntity {
  id: 'colossus' | 'sentinel' | 'valkyrie';
  name: string;
  active: boolean;
  defeated: boolean;
  defeatTimer: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  hitFlash: number;
  attackTimer: number;
  telegraphTimer: number;
  laserCharge: number;
  laserFire: number;
  laserAngle: number;
  spawnTimer: number;
  debrisTimer: number;
  orbitAngle: number;
  beamColumns: Array<{ x: number; warn: number; fire: number }>;
  patternIndex: number;
}

export interface SimOptions {
  seed?: number;
  difficulty?: DifficultyId;
  mode?: GameMode;
  stageId?: number;
  assistExtraInvuln?: boolean;
  assistKeepWeapon?: boolean;
  cheatLives?: boolean;
  debugGodMode?: boolean;
}

export class Simulation {
  public readonly rng: SeededRng;
  public stage: StageConfig;
  public difficulty: DifficultyId;
  public mode: GameMode;
  public assistExtraInvuln: boolean;
  public assistKeepWeapon: boolean;
  public cheatLives: boolean;
  public readonly debugGodMode: boolean;

  public tick = 0;
  public time = 0;
  public stageElapsed = 0;
  public totalScore = 0;
  public totalKills = 0;
  public stageKills = 0;
  public stageDeaths = 0;
  public continuesLeft = DEFAULT_CONTINUES;

  public camX = 0;
  public camY = 0;
  public inBossArena = false;
  public stageCleared = false;
  public needsContinue = false;
  public gameOver = false;

  public hitStopTimer = 0;
  public shakeTimer = 0;
  public shakeIntensity = 0;
  public flashTimer = 0;

  public players: [PlayerEntity, PlayerEntity];
  public enemies: EnemyEntity[] = [];
  public props: PropEntity[] = [];
  public flyingPods: FlyingPodEntity[] = [];
  public pickups: PickupEntity[] = [];
  public debris: DebrisEntity[] = [];
  public popups: PopupEntity[] = [];
  public boss: BossEntity;

  public readonly playerBullets: ObjectPool<BulletEntity>;
  public readonly enemyBullets: ObjectPool<BulletEntity>;
  public readonly particles: ObjectPool<ParticleEntity>;

  public activeCheckpointIndex = -1;
  private triggeredSpawns = new Set<number>();
  private triggeredPods = new Set<number>();
  private nextUid = 1;
  private events: SimEvent[] = [];

  constructor(opts: SimOptions = {}) {
    this.rng = new SeededRng(opts.seed ?? 0x56414e47);
    this.difficulty = opts.difficulty ?? 'normal';
    this.mode = opts.mode ?? '1p';
    this.assistExtraInvuln = Boolean(opts.assistExtraInvuln);
    this.assistKeepWeapon = Boolean(opts.assistKeepWeapon);
    this.cheatLives = Boolean(opts.cheatLives);
    this.debugGodMode = Boolean(opts.debugGodMode);

    this.playerBullets = new ObjectPool(() => this._makeBullet(), 180);
    this.enemyBullets = new ObjectPool(() => this._makeBullet(), 180);
    this.particles = new ObjectPool(() => this._makeParticle(), 360);

    this.stage = getStageById(opts.stageId ?? 1);
    const startLives = this.cheatLives ? CHEAT_LIVES : DIFFICULTIES[this.difficulty].lives;
    this.players = [
      this._makePlayer(1, true, startLives),
      this._makePlayer(2, this.mode === '2p', startLives),
    ];
    this.boss = this._makeBoss(this.stage);
    this.loadStage(this.stage.id, false);
  }

  private _makeBullet(): BulletEntity {
    return {
      active: false,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      w: 5,
      h: 5,
      vx: 0,
      vy: 0,
      dmg: 1,
      weaponId: 'R',
      ownerId: 0,
      pierce: false,
      homing: false,
      gravity: false,
      life: 0,
      color: '#ffd166',
      hitIds: new Set<number>(),
    };
  }

  private _makeParticle(): ParticleEntity {
    return {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 2,
      color: '#ffd166',
      gravity: 180,
    };
  }

  private _makePlayer(id: 1 | 2, active: boolean, lives: number): PlayerEntity {
    return {
      id,
      active,
      alive: active,
      x: 44 + (id === 2 ? 22 : 0),
      y: 156,
      vx: 0,
      vy: 0,
      w: PLAYER_SPRITE_W,
      h: PLAYER_SPRITE_H,
      facing: 1,
      aimX: 1,
      aimY: 0,
      onGround: true,
      prone: false,
      coyoteFrames: 0,
      jumpBufferFrames: 0,
      prevJumpDown: false,
      dropTimer: 0,
      lives,
      weapon: 'R',
      fireCooldown: 0,
      muzzleTimer: 0,
      invulnTimer: RESPAWN_INVULN_SEC,
      barrierTimer: 0,
      rapidFireTimer: 0,
      respawnTimer: 0,
      somersaultAngle: 0,
      runCycle: 0,
      hitFlash: 0,
      deaths: 0,
      score: 0,
    };
  }

  private _makeBoss(stage: StageConfig): BossEntity {
    const baseHp = stage.bossId === 'colossus' ? 175 : stage.bossId === 'sentinel' ? 195 : 220;
    const maxHp = Math.round(baseHp * DIFFICULTIES[this.difficulty].bossHpMul);
    if (stage.bossId === 'sentinel') {
      return {
        id: 'sentinel',
        name: stage.bossName,
        active: false,
        defeated: false,
        defeatTimer: 0,
        x: LOGICAL_W / 2 - 42,
        y: stage.bossArenaStart + 24,
        w: 84,
        h: 72,
        vx: 46,
        vy: 0,
        hp: maxHp,
        maxHp,
        phase: 1,
        hitFlash: 0,
        attackTimer: 1.5,
        telegraphTimer: 0,
        laserCharge: 0,
        laserFire: 0,
        laserAngle: Math.PI / 2,
        spawnTimer: 5.5,
        debrisTimer: 2.5,
        orbitAngle: 0,
        beamColumns: [],
        patternIndex: 0,
      };
    }
    if (stage.bossId === 'valkyrie') {
      return {
        id: 'valkyrie',
        name: stage.bossName,
        active: false,
        defeated: false,
        defeatTimer: 0,
        x: stage.bossArenaStart + 252,
        y: 34,
        w: 112,
        h: 76,
        vx: 0,
        vy: 36,
        hp: maxHp,
        maxHp,
        phase: 1,
        hitFlash: 0,
        attackTimer: 1.4,
        telegraphTimer: 0,
        laserCharge: 0,
        laserFire: 0,
        laserAngle: Math.PI,
        spawnTimer: 5.0,
        debrisTimer: 2.0,
        orbitAngle: 0,
        beamColumns: [],
        patternIndex: 0,
      };
    }
    // Stage 1: IRON COLOSSUS
    return {
      id: 'colossus',
      name: stage.bossName,
      active: false,
      defeated: false,
      defeatTimer: 0,
      x: stage.bossArenaStart + 266,
      y: stage.groundY - 140,
      w: 100,
      h: 140,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      phase: 1,
      hitFlash: 0,
      attackTimer: 1.5,
      telegraphTimer: 0,
      laserCharge: 0,
      laserFire: 0,
      laserAngle: Math.PI,
      spawnTimer: 5.0,
      debrisTimer: 2.0,
      orbitAngle: 0,
      beamColumns: [],
      patternIndex: 0,
    };
  }

  loadStage(stageId: number, preserveProgress: boolean): void {
    this.stage = getStageById(stageId);
    this.stageElapsed = 0;
    this.stageKills = 0;
    this.stageDeaths = 0;
    this.inBossArena = false;
    this.stageCleared = false;
    this.needsContinue = false;
    this.gameOver = false;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.flashTimer = 0;
    this.activeCheckpointIndex = -1;
    this.triggeredSpawns.clear();
    this.triggeredPods.clear();

    this.enemies = [];
    this.props = [];
    this.flyingPods = [];
    this.pickups = [];
    this.debris = [];
    this.popups = [];
    this.playerBullets.clear();
    this.enemyBullets.clear();
    this.particles.clear();
    this.events = [];

    const startLives = this.cheatLives ? CHEAT_LIVES : DIFFICULTIES[this.difficulty].lives;
    for (let i = 0; i < 2; i++) {
      const p = this.players[i];
      const active = i === 0 ? true : this.mode === '2p' || p.active;
      p.active = active;
      p.alive = active;
      p.x = this.stage.startX + (i === 1 ? 20 : 0);
      p.y = this.stage.startY;
      p.vx = 0;
      p.vy = 0;
      p.facing = 1;
      p.aimX = 1;
      p.aimY = 0;
      p.onGround = true;
      p.prone = false;
      p.coyoteFrames = 0;
      p.jumpBufferFrames = 0;
      p.dropTimer = 0;
      p.fireCooldown = 0;
      p.muzzleTimer = 0;
      p.invulnTimer = this._getRespawnInvuln();
      p.barrierTimer = 0;
      p.rapidFireTimer = 0;
      p.respawnTimer = 0;
      if (!preserveProgress) {
        p.lives = startLives;
        p.weapon = 'R';
        p.deaths = 0;
        p.score = 0;
      } else if (p.active && p.lives <= 0) {
        p.lives = 1;
      }
    }

    if (this.stage.type === 'vertical') {
      this.camX = 0;
      this.camY = Math.max(0, this.stage.height - LOGICAL_H);
    } else {
      this.camX = 0;
      this.camY = 0;
    }

    // Populate static props (barrels, barricades, capsules)
    for (const def of this.stage.props) {
      if (def.kind === 'pod_trigger') continue;
      const dims =
        def.kind === 'barrel'
          ? { w: 14, h: 22, hp: 2 }
          : def.kind === 'barricade'
            ? { w: 22, h: 28, hp: 10 }
            : { w: 16, h: 16, hp: 1 };
      this.props.push({
        uid: this.nextUid++,
        kind: def.kind,
        x: def.x,
        y: def.y,
        w: dims.w,
        h: dims.h,
        hp: dims.hp,
        pickup: def.pickup,
        hitFlash: 0,
      });
    }

    this.boss = this._makeBoss(this.stage);
  }

  continueRun(): boolean {
    if (this.continuesLeft <= 0) return false;
    this.continuesLeft--;
    this.needsContinue = false;
    this.gameOver = false;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.flashTimer = 0;
    const lives = this.cheatLives ? CHEAT_LIVES : DIFFICULTIES[this.difficulty].lives;
    const cp =
      this.activeCheckpointIndex >= 0 ? this.stage.checkpoints[this.activeCheckpointIndex] : null;
    if (cp) {
      if (this.stage.type === 'vertical') {
        this.camX = 0;
        this.camY = Math.max(
          this.stage.bossArenaStart,
          Math.min(this.stage.height - LOGICAL_H, cp.respawnY - LOGICAL_H * 0.56)
        );
        if (this.camY > this.stage.bossArenaStart + 52) {
          this.inBossArena = false;
          this.boss = this._makeBoss(this.stage);
        }
      } else {
        this.camY = 0;
        this.camX = Math.max(
          0,
          Math.min(this.stage.bossArenaStart, cp.respawnX - LOGICAL_W * 0.35)
        );
        if (this.camX < this.stage.bossArenaStart - 2) {
          this.inBossArena = false;
          this.boss = this._makeBoss(this.stage);
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      const p = this.players[i];
      if (!p.active) continue;
      p.lives = lives;
      p.alive = true;
      p.respawnTimer = 0;
      p.weapon = 'R';
      p.invulnTimer = this._getRespawnInvuln();
      p.barrierTimer = 0;
      p.rapidFireTimer = 0;
      p.vx = 0;
      p.vy = 0;
      if (cp) {
        p.x = cp.respawnX + (i === 1 ? 18 : 0);
        p.y = cp.respawnY;
      } else {
        const safe = this._findSafeRespawn(p);
        p.x = safe.x;
        p.y = safe.y;
      }
    }
    this.enemyBullets.clear();
    this.debris.length = 0;
    return true;
  }

  getStageResult(): StageResult {
    return {
      stageId: this.stage.id,
      score: this.totalScore,
      kills: this.stageKills,
      deaths: this.stageDeaths,
      elapsedSec: this.stageElapsed,
      medal: computeStageMedal(this.totalScore, this.stageDeaths, this.stageElapsed),
    };
  }

  drainEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  private _emit(ev: SimEvent): void {
    this.events.push(ev);
  }

  private _getRespawnInvuln(): number {
    return this.assistExtraInvuln ? ASSIST_RESPAWN_INVULN_SEC : RESPAWN_INVULN_SEC;
  }

  getPlayerHurtbox(p: PlayerEntity): Rect {
    if (p.prone) {
      return {
        x: p.x + (p.w - PLAYER_PRONE_HURT_W) / 2,
        y: p.y + p.h - PLAYER_PRONE_HURT_H,
        w: PLAYER_PRONE_HURT_W,
        h: PLAYER_PRONE_HURT_H,
      };
    }
    return {
      x: p.x + (p.w - PLAYER_HURT_W) / 2,
      y: p.y + p.h - PLAYER_HURT_H,
      w: PLAYER_HURT_W,
      h: PLAYER_HURT_H,
    };
  }

  step(input: FrameInput, dt: number = FIXED_DT): void {
    if (this.stageCleared || this.needsContinue || this.gameOver) return;

    this.tick++;
    this.time += dt;
    this.stageElapsed += dt;

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

    // Hit-stop freeze frames for heavy impact feel
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this._updateParticles(dt * 0.35);
      return;
    }

    // 2P Drop-In anytime
    if (input.p2Join && !this.players[1].active) {
      const p1 = this.players[0];
      const p2 = this.players[1];
      p2.active = true;
      p2.alive = true;
      p2.lives = this.cheatLives ? CHEAT_LIVES : DIFFICULTIES[this.difficulty].lives;
      p2.weapon = 'R';
      p2.x = p1.x + 12;
      p2.y = p1.y - 8;
      p2.vx = 0;
      p2.vy = 0;
      p2.invulnTimer = this._getRespawnInvuln();
      this.mode = '2p';
      this._popup(p2.x, p2.y - 6, 'P2 JOINED!', '#72efdd');
      this._emit({ type: 'pickup', x: p2.x, y: p2.y });
    }

    this._updatePlayers(input, dt);
    this._updateCamera(dt);
    this._updateCheckpoints();
    this._updateSpawnsAndPods(dt);
    this._updatePickups(dt);
    this._updateBullets(dt);
    this._updateEnemies(dt);
    this._updateProps(dt);
    this._updateHazards(dt);
    this._updateBoss(dt);
    this._updateDebris(dt);
    this._updateParticles(dt);
  }

  private _updatePlayers(input: FrameInput, dt: number): void {
    const inputs: [PlayerInputState, PlayerInputState] = [input.p1, input.p2];

    for (let i = 0; i < 2; i++) {
      const p = this.players[i];
      if (!p.active) continue;

      if (!p.alive) {
        if (p.lives > 0) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            const safe = this._findSafeRespawn(p);
            p.x = safe.x;
            p.y = safe.y;
            p.vx = 0;
            p.vy = 0;
            p.alive = true;
            p.onGround = false;
            p.prone = false;
            p.invulnTimer = this._getRespawnInvuln();
            p.barrierTimer = 0;
            this._burst(p.x + p.w / 2, p.y + p.h / 2, '#00e5ff', 10, 75);
          }
        }
        continue;
      }

      const inp = inputs[i];
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.barrierTimer > 0) p.barrierTimer = Math.max(0, p.barrierTimer - dt);
      if (p.rapidFireTimer > 0) p.rapidFireTimer = Math.max(0, p.rapidFireTimer - dt);
      if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
      if (p.muzzleTimer > 0) p.muzzleTimer = Math.max(0, p.muzzleTimer - dt);
      if (p.dropTimer > 0) p.dropTimer = Math.max(0, p.dropTimer - dt);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);

      const jumpPressed = inp.jump && !p.prevJumpDown;
      const jumpReleased = !inp.jump && p.prevJumpDown;
      p.prevJumpDown = inp.jump;

      if (jumpPressed) {
        p.jumpBufferFrames = JUMP_BUFFER_FRAMES;
      } else if (p.jumpBufferFrames > 0) {
        p.jumpBufferFrames--;
      }

      if (p.onGround) {
        p.coyoteFrames = COYOTE_FRAMES;
      } else if (p.coyoteFrames > 0) {
        p.coyoteFrames--;
      }

      let moveX = 0;
      if (inp.left) moveX -= 1;
      if (inp.right) moveX += 1;
      if (moveX !== 0) p.facing = moveX as 1 | -1;

      // Prone on ground when holding down, not moving, and not aim-locking
      p.prone = p.onGround && inp.down && moveX === 0 && !inp.aimLock;

      if (!inp.aimLock && !p.prone) {
        p.vx = moveX * PLAYER_SPEED;
      } else {
        p.vx = 0;
      }

      // 8-way aim vector
      let ax = moveX;
      let ay = 0;
      if (inp.up) ay = -1;
      else if (inp.down && (!p.onGround || inp.aimLock)) ay = 1;
      if (ax === 0 && ay === 0) ax = p.facing;
      const len = Math.hypot(ax, ay) || 1;
      p.aimX = ax / len;
      p.aimY = ay / len;

      // Jump or drop through one-way platform
      if (p.jumpBufferFrames > 0 && p.coyoteFrames > 0) {
        if (inp.down && this._isStandingOnOneWay(p)) {
          p.dropTimer = 0.2;
          p.onGround = false;
          p.coyoteFrames = 0;
          p.jumpBufferFrames = 0;
          p.y += 4;
        } else {
          p.vy = PLAYER_JUMP_VELOCITY;
          p.onGround = false;
          p.prone = false;
          p.coyoteFrames = 0;
          p.jumpBufferFrames = 0;
          this._emit({ type: 'jump', x: p.x, y: p.y });
        }
      }

      // Variable jump height cut
      if (jumpReleased && p.vy < -65) {
        p.vy *= PLAYER_JUMP_CUT_MULTIPLIER;
      }

      const prevBottom = p.y + p.h;
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Horizontal clamp to camera bounds
      const minX = this.camX + 4;
      const maxX = this.inBossArena
        ? this.camX + LOGICAL_W - p.w - 4
        : Math.min(this.stage.width - p.w - 4, this.camX + LOGICAL_W - p.w - 4);
      p.x = Math.max(minX, Math.min(maxX, p.x));

      // Vertical bounds in vertical stages
      if (this.stage.type === 'vertical') {
        if (p.y < 8) {
          p.y = 8;
          if (p.vy < 0) p.vy = 0;
        }
      }

      // Platform & ground collision
      p.onGround = false;
      if (p.vy >= 0 && p.dropTimer <= 0) {
        for (const plat of this.stage.platforms) {
          if (p.x + p.w - 3 > plat.x && p.x + 3 < plat.x + plat.w) {
            if (prevBottom <= plat.y + 5 && p.y + p.h >= plat.y) {
              p.y = plat.y - p.h;
              p.vy = 0;
              p.onGround = true;
              break;
            }
          }
        }
      }

      if (this.stage.type !== 'vertical') {
        const overPit = this._isOverPit(p.x + p.w / 2);
        if (!overPit && p.y + p.h >= this.stage.groundY && prevBottom <= this.stage.groundY + 12) {
          p.y = this.stage.groundY - p.h;
          p.vy = 0;
          p.onGround = true;
        }
        // Fell into pit
        if (p.y > this.stage.height + 16) {
          this._killPlayer(p, true);
          continue;
        }
      } else {
        // Vertical stage floor at bottom
        if (p.y + p.h >= this.stage.groundY) {
          p.y = this.stage.groundY - p.h;
          p.vy = 0;
          p.onGround = true;
        }
        // Fair co-op rescue if fallen below camera in vertical stage
        if (p.y > this.camY + LOGICAL_H + 10) {
          const other = this.players[i === 0 ? 1 : 0];
          if (other.active && other.alive && other.y < this.camY + LOGICAL_H - 24) {
            p.x = other.x;
            p.y = other.y - 6;
            p.vy = 0;
            p.invulnTimer = Math.max(p.invulnTimer, 1.2);
          } else {
            this._killPlayer(p, true);
            continue;
          }
        }
      }

      // Animations
      if (p.onGround) {
        p.somersaultAngle = 0;
        if (Math.abs(p.vx) > 5) {
          p.runCycle += dt * 11;
        }
      } else {
        p.somersaultAngle += p.facing * dt * 15;
      }

      // Shooting
      if (inp.shoot && p.fireCooldown <= 0) {
        this._fireWeapon(p);
      }
    }
  }

  private _isStandingOnOneWay(p: PlayerEntity): boolean {
    for (const plat of this.stage.platforms) {
      if (!plat.oneWay) continue;
      if (
        p.x + p.w - 3 > plat.x &&
        p.x + 3 < plat.x + plat.w &&
        Math.abs(p.y + p.h - plat.y) <= 2
      ) {
        return true;
      }
    }
    return false;
  }

  private _isOverPit(centerX: number): boolean {
    for (const pit of this.stage.pits) {
      if (centerX >= pit.x + 3 && centerX <= pit.x + pit.w - 3) return true;
    }
    return false;
  }

  private _findSafeRespawn(p: PlayerEntity): { x: number; y: number } {
    // Try other alive player first in 2P co-op
    const other = this.players[p.id === 1 ? 1 : 0];
    if (other.active && other.alive && !this._isOverPit(other.x + other.w / 2)) {
      return { x: other.x, y: Math.max(this.camY + 20, other.y - 24) };
    }

    if (this.stage.type === 'vertical') {
      // Find highest platform inside visible camera
      let best = { x: LOGICAL_W / 2 - p.w / 2, y: this.camY + LOGICAL_H - 60 };
      for (const plat of this.stage.platforms) {
        if (plat.y >= this.camY + 40 && plat.y <= this.camY + LOGICAL_H - 24) {
          best = { x: plat.x + plat.w / 2 - p.w / 2, y: plat.y - p.h - 4 };
          break;
        }
      }
      return best;
    }

    // Horizontal / Autoscroll: scan inside camera for non-pit solid ground
    const candidates = [
      this.camX + 48,
      this.camX + 96,
      this.camX + 144,
      this.camX + 200,
      this.camX + 260,
    ];
    for (const cx of candidates) {
      if (!this._isOverPit(cx + p.w / 2)) {
        return { x: cx, y: this.stage.groundY - p.h - 20 };
      }
    }
    // Fallback to any platform in view
    for (const plat of this.stage.platforms) {
      if (plat.x + plat.w > this.camX + 24 && plat.x < this.camX + LOGICAL_W - 24) {
        return { x: Math.max(this.camX + 16, plat.x + 8), y: plat.y - p.h - 8 };
      }
    }
    return { x: this.camX + 48, y: this.stage.groundY - p.h - 20 };
  }

  private _fireWeapon(p: PlayerEntity): void {
    const spec = WEAPONS[p.weapon];
    const interval =
      p.rapidFireTimer > 0 ? spec.fireInterval * RAPID_FIRE_MULTIPLIER : spec.fireInterval;
    p.fireCooldown = interval;
    p.muzzleTimer = 0.06;
    this._emit({ type: 'shoot', weapon: p.weapon, x: p.x, y: p.y });

    const ox = p.x + p.w / 2 + p.aimX * 10;
    const oy = p.y + (p.prone ? p.h - 7 : 12) + p.aimY * 10;
    const baseAngle = Math.atan2(p.aimY, p.aimX);

    if (spec.pellets > 1) {
      const half = spec.spreadAngle / 2;
      for (let i = 0; i < spec.pellets; i++) {
        const frac = i / (spec.pellets - 1);
        const angle = baseAngle - half + frac * spec.spreadAngle;
        this._spawnPlayerBullet(p, spec.id, ox, oy, Math.cos(angle), Math.sin(angle));
      }
    } else {
      const jitter = spec.spreadAngle > 0 ? (this.rng.next() - 0.5) * spec.spreadAngle : 0;
      const angle = baseAngle + jitter;
      this._spawnPlayerBullet(p, spec.id, ox, oy, Math.cos(angle), Math.sin(angle));
    }
  }

  private _spawnPlayerBullet(
    p: PlayerEntity,
    wid: WeaponId,
    x: number,
    y: number,
    dx: number,
    dy: number
  ): void {
    const b = this.playerBullets.acquire();
    if (!b) return;
    const spec = WEAPONS[wid];
    b.x = x - spec.bulletW / 2;
    b.y = y - spec.bulletH / 2;
    b.prevX = b.x;
    b.prevY = b.y;
    b.w = spec.bulletW;
    b.h = spec.bulletH;
    b.vx = dx * spec.bulletSpeed;
    b.vy = dy * spec.bulletSpeed;
    b.dmg = spec.damage;
    b.weaponId = wid;
    b.ownerId = p.id;
    b.pierce = spec.pierce;
    b.homing = spec.homing;
    b.gravity = false;
    b.life = spec.lifeSec;
    b.color = spec.color;
    b.hitIds.clear();
  }

  private _spawnEnemyBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size = 5,
    gravity = false,
    life = 3.2
  ): void {
    const b = this.enemyBullets.acquire();
    if (!b) return;
    b.x = x - size / 2;
    b.y = y - size / 2;
    b.prevX = b.x;
    b.prevY = b.y;
    b.w = size;
    b.h = size;
    b.vx = vx;
    b.vy = vy;
    b.dmg = 1;
    b.weaponId = 'R';
    b.ownerId = 0;
    b.pierce = false;
    b.homing = false;
    b.gravity = gravity;
    b.life = life;
    b.color = '#ff2a54';
    b.hitIds.clear();
  }

  private _updateCamera(dt: number): void {
    const alivePlayers = this.players.filter((p) => p.active && p.alive);
    if (alivePlayers.length === 0) return;

    if (this.stage.type === 'vertical') {
      if (this.inBossArena) {
        this.camY = this.stage.bossArenaStart;
        return;
      }
      // Track highest active player with upward look-ahead
      const highestY = Math.min(...alivePlayers.map((p) => p.y));
      const targetY = Math.max(this.stage.bossArenaStart, highestY - LOGICAL_H * 0.56);
      if (targetY < this.camY) {
        this.camY += (targetY - this.camY) * Math.min(1, dt * 8);
      }
      if (this.camY <= this.stage.bossArenaStart + 52) {
        this.camY = this.stage.bossArenaStart;
        this._enterBossArena();
      }
      return;
    }

    if (this.stage.type === 'autoscroll') {
      if (this.inBossArena) {
        this.camX = this.stage.bossArenaStart;
        return;
      }
      const speed = this.stage.autoScrollSpeed ?? 52;
      this.camX = Math.min(this.stage.bossArenaStart, this.camX + speed * dt);
      // Gently carry players forward if touching left camera edge
      for (const p of alivePlayers) {
        if (p.x < this.camX + 6) {
          p.x = this.camX + 6;
        }
      }
      if (this.camX >= this.stage.bossArenaStart - 1) {
        this.camX = this.stage.bossArenaStart;
        this._enterBossArena();
      }
      return;
    }

    // Horizontal run-and-gun with smooth look-ahead
    if (this.inBossArena) {
      this.camX = this.stage.bossArenaStart;
      return;
    }
    const leadX = Math.max(...alivePlayers.map((p) => p.x + p.facing * 24));
    const desired = Math.min(
      this.stage.bossArenaStart,
      Math.max(this.camX, leadX - LOGICAL_W * 0.42)
    );
    this.camX += (desired - this.camX) * Math.min(1, dt * 10);

    if (this.camX >= this.stage.bossArenaStart - 2) {
      this.camX = this.stage.bossArenaStart;
      this._enterBossArena();
    }
  }

  private _enterBossArena(): void {
    if (this.inBossArena) return;
    this.inBossArena = true;
    this.boss.active = true;
    this._emit({ type: 'boss_phase', text: this.boss.name });
  }

  private _updateCheckpoints(): void {
    const alive = this.players.filter((p) => p.active && p.alive);
    if (alive.length === 0) return;

    for (let i = 0; i < this.stage.checkpoints.length; i++) {
      if (i <= this.activeCheckpointIndex) continue;
      const cp = this.stage.checkpoints[i];
      const reached =
        this.stage.type === 'vertical'
          ? alive.some((p) => p.y <= cp.triggerPos)
          : alive.some((p) => p.x >= cp.triggerPos);
      if (reached) {
        this.activeCheckpointIndex = i;
        this.totalScore += 300;
        this._popup(cp.respawnX, cp.respawnY - 12, 'CHECKPOINT!', '#00e5ff');
        this._emit({ type: 'checkpoint', x: cp.respawnX, y: cp.respawnY });
      }
    }
  }

  private _updateSpawnsAndPods(dt: number): void {
    const dRank = difficultyRank(this.difficulty);

    // Spawn enemies when approaching camera
    for (let i = 0; i < this.stage.spawns.length; i++) {
      if (this.triggeredSpawns.has(i)) continue;
      const sp = this.stage.spawns[i];
      if (sp.minDifficulty && difficultyRank(sp.minDifficulty) > dRank) continue;

      const inTrigger =
        this.stage.type === 'vertical'
          ? sp.y >= this.camY - 28 && sp.y <= this.camY + LOGICAL_H + 16
          : sp.x <= this.camX + LOGICAL_W + 24;

      if (inTrigger) {
        this.triggeredSpawns.add(i);
        this._spawnEnemy(sp.type, sp.x, sp.y);
      }
    }

    // Trigger flying weapon pods
    for (let i = 0; i < this.stage.props.length; i++) {
      const def = this.stage.props[i];
      if (def.kind !== 'pod_trigger' || this.triggeredPods.has(i)) continue;
      const triggered =
        this.stage.type === 'vertical'
          ? this.camY <= def.y + 40
          : this.camX + LOGICAL_W * 0.65 >= def.x;
      if (triggered) {
        this.triggeredPods.add(i);
        this.flyingPods.push({
          uid: this.nextUid++,
          x: this.camX - 18,
          y: def.y,
          baseY: def.y,
          vx: 84,
          w: 22,
          h: 14,
          hp: 1,
          pickup: def.pickup ?? 'M',
          phase: 0,
          hitFlash: 0,
        });
      }
    }

    // Update flying pods
    for (let i = this.flyingPods.length - 1; i >= 0; i--) {
      const pod = this.flyingPods[i];
      if (pod.hitFlash > 0) pod.hitFlash -= dt;
      pod.phase += dt * 4.5;
      pod.x += pod.vx * dt;
      pod.y = pod.baseY + Math.sin(pod.phase) * 16;
      if (pod.x > this.camX + LOGICAL_W + 40) {
        this.flyingPods.splice(i, 1);
      }
    }
  }

  private _spawnEnemy(type: EnemyType, x: number, y: number): void {
    const spec = ENEMY_SPECS[type];
    const hpMul = DIFFICULTIES[this.difficulty].enemyHpMul;
    const hp = Math.max(1, spec.hp * hpMul);
    this.enemies.push({
      uid: this.nextUid++,
      type,
      x,
      y,
      w: spec.w,
      h: spec.h,
      vx: 0,
      vy: 0,
      facing: -1,
      hp,
      maxHp: hp,
      score: spec.score,
      baseY: y,
      state: type === 'ambusher' ? 'hidden' : 'patrol',
      timer: 0.45 + this.rng.next() * 0.6,
      telegraphTimer: 0,
      aimAngle: Math.PI,
      hitFlash: 0,
      onGround: false,
      burstLeft: 0,
    });
  }

  private _spawnPickup(x: number, y: number, kind: PickupKind): void {
    this.pickups.push({
      uid: this.nextUid++,
      x,
      y,
      vx: 14,
      vy: -105,
      w: 16,
      h: 14,
      kind,
      life: 14,
    });
  }

  private _updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.vy = Math.min(90, pk.vy + 220 * dt);
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= 0.96;

      // Rest on platforms or ground
      for (const plat of this.stage.platforms) {
        if (
          pk.vy >= 0 &&
          pk.x + pk.w > plat.x &&
          pk.x < plat.x + plat.w &&
          pk.y + pk.h >= plat.y &&
          pk.y + pk.h <= plat.y + 10
        ) {
          pk.y = plat.y - pk.h;
          pk.vy = 0;
          pk.vx = 0;
        }
      }
      if (
        this.stage.type !== 'vertical' &&
        !this._isOverPit(pk.x + pk.w / 2) &&
        pk.y + pk.h >= this.stage.groundY
      ) {
        pk.y = this.stage.groundY - pk.h;
        pk.vy = 0;
        pk.vx = 0;
      }

      if (pk.life <= 0 || pk.y > this.stage.height + 30) {
        this.pickups.splice(i, 1);
        continue;
      }

      // Check player collection
      for (const p of this.players) {
        if (!p.active || !p.alive) continue;
        if (rectsOverlap(pk, p)) {
          this._applyPickup(p, pk.kind, pk.x, pk.y);
          this.pickups.splice(i, 1);
          break;
        }
      }
    }
  }

  private _applyPickup(p: PlayerEntity, kind: PickupKind, x: number, y: number): void {
    const info = PICKUP_LABELS[kind];
    if (kind === 'B') {
      p.barrierTimer = BARRIER_DURATION_SEC;
    } else if (kind === 'RF') {
      p.rapidFireTimer = RAPID_FIRE_DURATION_SEC;
    } else if (kind === 'LIFE') {
      p.lives++;
    } else {
      p.weapon = kind;
    }
    this.totalScore += 400;
    p.score += 400;
    this._burst(x + 8, y + 7, info.color, 12, 85);
    this._popup(x, y - 6, info.label, info.color);
    this._emit({ type: 'pickup', x, y, text: info.label });
  }

  private _updateBullets(dt: number): void {
    // Player bullets
    this.playerBullets.forEachActive((b) => {
      b.life -= dt;
      b.prevX = b.x;
      b.prevY = b.y;

      // Homing tracking
      if (b.homing) {
        let tx: number | null = null;
        let ty: number | null = null;
        let bestDist = 260;
        for (const e of this.enemies) {
          if (e.state === 'hidden') continue;
          const d = Math.hypot(e.x + e.w / 2 - b.x, e.y + e.h / 2 - b.y);
          if (d < bestDist) {
            bestDist = d;
            tx = e.x + e.w / 2;
            ty = e.y + e.h / 2;
          }
        }
        if (tx === null && this.boss.active && !this.boss.defeated) {
          const wp = this._getBossWeakPoint();
          tx = wp.x + wp.w / 2;
          ty = wp.y + wp.h / 2;
        }
        if (tx !== null && ty !== null) {
          const a = Math.atan2(ty - b.y, tx - b.x);
          b.vx += Math.cos(a) * 660 * dt;
          b.vy += Math.sin(a) * 660 * dt;
          const spd = Math.hypot(b.vx, b.vy) || 1;
          const targetSpd = WEAPONS.H.bulletSpeed;
          b.vx = (b.vx / spd) * targetSpd;
          b.vy = (b.vy / spd) * targetSpd;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (
        b.life <= 0 ||
        b.x < this.camX - 36 ||
        b.x > this.camX + LOGICAL_W + 36 ||
        b.y < this.camY - 36 ||
        b.y > this.camY + LOGICAL_H + 36
      ) {
        this.playerBullets.release(b);
        return;
      }

      // Hit flying pods
      for (let j = this.flyingPods.length - 1; j >= 0; j--) {
        const pod = this.flyingPods[j];
        if (sweptRectOverlap(b.prevX, b.prevY, b.x, b.y, b.w, b.h, pod)) {
          pod.hp -= b.dmg;
          pod.hitFlash = 0.08;
          if (pod.hp <= 0) {
            this._explosion(pod.x + pod.w / 2, pod.y + pod.h / 2, false);
            this._spawnPickup(pod.x + 2, pod.y, pod.pickup);
            this.flyingPods.splice(j, 1);
            this._emit({ type: 'explode', x: pod.x, y: pod.y });
          }
          if (!b.pierce) {
            this.playerBullets.release(b);
            return;
          }
        }
      }

      // Hit static props
      for (let j = this.props.length - 1; j >= 0; j--) {
        const prop = this.props[j];
        if (b.hitIds.has(prop.uid)) continue;
        if (sweptRectOverlap(b.prevX, b.prevY, b.x, b.y, b.w, b.h, prop)) {
          b.hitIds.add(prop.uid);
          prop.hp -= b.dmg;
          prop.hitFlash = 0.08;
          this._emit({ type: 'hit', x: prop.x, y: prop.y });
          if (prop.hp <= 0) {
            this._destroyProp(j);
          }
          if (!b.pierce) {
            this.playerBullets.release(b);
            return;
          }
        }
      }

      // Hit enemies
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (e.state === 'hidden' || b.hitIds.has(e.uid)) continue;
        if (sweptRectOverlap(b.prevX, b.prevY, b.x, b.y, b.w, b.h, e)) {
          b.hitIds.add(e.uid);
          // Shield check: frontal shield blocks non-piercing bullets when not telegraphing
          const spec = ENEMY_SPECS[e.type];
          const hitFromFront = (e.facing < 0 && b.vx > 0) || (e.facing > 0 && b.vx < 0);
          if (spec.hasFrontShield && hitFromFront && !b.pierce && e.telegraphTimer <= 0) {
            this._burst(b.x, b.y, '#00e5ff', 5, 65);
            this._emit({ type: 'shield_block', x: b.x, y: b.y });
            this.playerBullets.release(b);
            return;
          }
          this._damageEnemy(e, b.dmg, Math.sign(b.vx), b.ownerId);
          if (!b.pierce) {
            this.playerBullets.release(b);
            return;
          }
        }
      }

      // Hit boss
      if (this.boss.active && !this.boss.defeated && !b.hitIds.has(999999)) {
        if (sweptRectOverlap(b.prevX, b.prevY, b.x, b.y, b.w, b.h, this.boss)) {
          b.hitIds.add(999999);
          const weak = this._getBossWeakPoint();
          const hitWeak = sweptRectOverlap(b.prevX, b.prevY, b.x, b.y, b.w, b.h, weak);
          const scale = WEAPONS[b.weaponId].bossDamageScale;
          this._damageBoss(b.dmg * scale, hitWeak);
          if (!b.pierce) {
            this.playerBullets.release(b);
            return;
          }
        }
      }
    });

    // Enemy bullets
    this.enemyBullets.forEachActive((b) => {
      b.life -= dt;
      b.prevX = b.x;
      b.prevY = b.y;
      if (b.gravity) b.vy += 310 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const hitGround =
        this.stage.type !== 'vertical' && b.gravity && b.y + b.h >= this.stage.groundY;
      if (
        hitGround ||
        b.life <= 0 ||
        b.x < this.camX - 36 ||
        b.x > this.camX + LOGICAL_W + 36 ||
        b.y < this.camY - 36 ||
        b.y > this.camY + LOGICAL_H + 36
      ) {
        if (hitGround) {
          this._explosion(b.x, this.stage.groundY, false);
          this._emit({ type: 'explode', x: b.x, y: this.stage.groundY });
        }
        this.enemyBullets.release(b);
        return;
      }

      for (const p of this.players) {
        if (!p.active || !p.alive) continue;
        const hurt = this.getPlayerHurtbox(p);
        if (sweptRectOverlap(b.prevX, b.prevY, b.x, b.y, b.w, b.h, hurt)) {
          this.enemyBullets.release(b);
          this._damagePlayer(p);
          return;
        }
      }
    });
  }

  private _destroyProp(idx: number): void {
    const prop = this.props[idx];
    this.props.splice(idx, 1);

    if (prop.kind === 'barrel') {
      this._explosion(prop.x + prop.w / 2, prop.y + prop.h / 2, true);
      this.shakeTimer = 0.22;
      this.shakeIntensity = 4;
      this.hitStopTimer = 0.04;
      this._emit({ type: 'big_explode', x: prop.x, y: prop.y });
      // Blast nearby enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (Math.hypot(e.x - prop.x, e.y - prop.y) <= 56) {
          this._damageEnemy(e, 12, Math.sign(e.x - prop.x), 1);
        }
      }
    } else if (prop.kind === 'barricade') {
      this._explosion(prop.x + prop.w / 2, prop.y + prop.h / 2, true);
      this.totalScore += 150;
      this._popup(prop.x, prop.y, '+150', '#ffd166');
      this._emit({ type: 'big_explode', x: prop.x, y: prop.y });
    } else if (prop.kind === 'capsule') {
      this._explosion(prop.x + prop.w / 2, prop.y + prop.h / 2, false);
      this._spawnPickup(prop.x, prop.y, prop.pickup ?? 'S');
      this._emit({ type: 'explode', x: prop.x, y: prop.y });
    }
  }

  private _damageEnemy(e: EnemyEntity, dmg: number, knockDir: number, ownerId: 1 | 2 | 0): void {
    e.hp -= dmg;
    e.hitFlash = 0.08;
    const spec = ENEMY_SPECS[e.type];
    const kb = (1 - spec.knockbackResistance) * 42;
    if (kb > 2 && !spec.isWallMounted) {
      e.x += knockDir * kb * FIXED_DT * 3;
    }
    this._emit({ type: 'hit', x: e.x, y: e.y });

    if (e.hp <= 0) {
      const idx = this.enemies.indexOf(e);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.totalKills++;
      this.stageKills++;
      this.totalScore += e.score;
      if (ownerId === 1 || ownerId === 2) {
        this.players[ownerId - 1].score += e.score;
      }
      const isBig = e.type === 'mini_boss' || e.type === 'shield_unit';
      if (isBig) {
        this.hitStopTimer = 0.05;
        this.shakeTimer = 0.25;
        this.shakeIntensity = 4;
      }
      this._explosion(e.x + e.w / 2, e.y + e.h / 2, isBig);
      this._popup(e.x, e.y, `+${e.score}`, '#ffd166');
      this._emit({ type: isBig ? 'big_explode' : 'explode', x: e.x, y: e.y });
    }
  }

  private _updateProps(dt: number): void {
    for (const prop of this.props) {
      if (prop.hitFlash > 0) prop.hitFlash = Math.max(0, prop.hitFlash - dt);
    }
  }

  private _isOnScreen(r: Rect): boolean {
    return (
      r.x + r.w >= this.camX + 4 &&
      r.x <= this.camX + LOGICAL_W - 4 &&
      r.y + r.h >= this.camY - 6 &&
      r.y <= this.camY + LOGICAL_H + 6
    );
  }

  private _nearestAlivePlayer(x: number, y: number): PlayerEntity | null {
    let best: PlayerEntity | null = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (!p.active || !p.alive) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  private _updateEnemies(dt: number): void {
    const diff = DIFFICULTIES[this.difficulty];

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      // Despawn enemies left far behind camera
      if (
        (this.stage.type !== 'vertical' && e.x + e.w < this.camX - 60) ||
        (this.stage.type === 'vertical' && e.y > this.camY + LOGICAL_H + 60)
      ) {
        this.enemies.splice(i, 1);
        continue;
      }

      const target = this._nearestAlivePlayer(e.x, e.y);
      if (!target) continue;

      const onScreen = this._isOnScreen(e);
      const spec = ENEMY_SPECS[e.type];
      const dx = target.x + target.w / 2 - (e.x + e.w / 2);
      const dy = target.y + target.h / 2 - (e.y + e.h / 2);
      if (Math.abs(dx) > 4) e.facing = dx >= 0 ? 1 : -1;

      // Telegraph countdown before firing (fair warning for every attack)
      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          this._executeEnemyAttack(e, target, diff.bulletSpeedMul);
          e.timer = spec.cooldownSec * diff.fireRateMul;
        }
      } else {
        e.timer -= dt;
      }

      // Movement & behavior per archetype
      switch (e.type) {
        case 'runner': {
          e.vx = e.facing * spec.speed;
          e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          this._landEnemy(e);
          // Leap small pits
          if (e.onGround && this._isOverPit(e.x + e.w / 2 + e.facing * 12)) {
            e.vy = -245;
            e.onGround = false;
          }
          if (onScreen && e.timer <= 0 && e.telegraphTimer <= 0 && Math.abs(dx) < 160) {
            e.telegraphTimer = spec.telegraphSec;
            e.aimAngle = Math.atan2(dy, dx);
            this._emit({ type: 'telegraph', x: e.x, y: e.y });
          }
          break;
        }

        case 'sniper': {
          if (onScreen && e.timer <= 0 && e.telegraphTimer <= 0) {
            e.telegraphTimer = spec.telegraphSec;
            e.aimAngle = Math.atan2(dy, dx);
            this._emit({ type: 'telegraph', x: e.x, y: e.y });
          }
          break;
        }

        case 'wall_turret':
        case 'rotating_cannon': {
          // Track 8-way angle smoothly
          const rawAngle = Math.atan2(dy, dx);
          e.aimAngle = Math.round(rawAngle / (Math.PI / 4)) * (Math.PI / 4);
          if (onScreen && e.timer <= 0 && e.telegraphTimer <= 0) {
            e.telegraphTimer = spec.telegraphSec;
            this._emit({ type: 'telegraph', x: e.x, y: e.y });
          }
          break;
        }

        case 'flyer': {
          e.x += e.facing * spec.speed * dt;
          e.y = e.baseY + Math.sin(this.time * 3.6 + e.uid) * 18;
          if (onScreen && e.timer <= 0 && e.telegraphTimer <= 0) {
            e.telegraphTimer = spec.telegraphSec;
            e.aimAngle = Math.atan2(dy, dx);
            this._emit({ type: 'telegraph', x: e.x, y: e.y });
          }
          break;
        }

        case 'grenadier': {
          e.vx = Math.abs(dx) > 120 ? e.facing * spec.speed : 0;
          e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
          const nextX = e.x + e.vx * dt;
          if (!this._isOverPit(nextX + e.w / 2)) {
            e.x = nextX;
          }
          e.y += e.vy * dt;
          this._landEnemy(e);
          if (onScreen && e.timer <= 0 && e.telegraphTimer <= 0) {
            e.telegraphTimer = spec.telegraphSec;
            e.aimAngle = e.facing > 0 ? -0.9 : -Math.PI + 0.9;
            this._emit({ type: 'telegraph', x: e.x, y: e.y });
          }
          break;
        }

        case 'ambusher': {
          if (e.state === 'hidden') {
            if (onScreen && Math.abs(dx) < 135) {
              e.state = 'telegraph';
              e.telegraphTimer = spec.telegraphSec;
              this._emit({ type: 'telegraph', x: e.x, y: e.y });
            }
          } else {
            e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            this._landEnemy(e);
            if (e.onGround) {
              e.vx *= 0.82;
              if (onScreen && e.timer <= 0 && e.telegraphTimer <= 0) {
                e.telegraphTimer = 0.35;
              }
            }
          }
          break;
        }

        case 'shield_unit': {
          e.vx = Math.abs(dx) > 95 ? e.facing * spec.speed : 0;
          e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
          const nextX = e.x + e.vx * dt;
          if (!this._isOverPit(nextX + e.w / 2)) {
            e.x = nextX;
          }
          e.y += e.vy * dt;
          this._landEnemy(e);
          if (onScreen && e.timer <= 0 && e.telegraphTimer <= 0) {
            e.telegraphTimer = spec.telegraphSec;
            e.aimAngle = Math.atan2(dy, dx);
            this._emit({ type: 'telegraph', x: e.x, y: e.y });
          }
          break;
        }

        case 'mini_boss': {
          const desiredDist = 130;
          e.vx =
            Math.abs(dx) > desiredDist ? e.facing * spec.speed : -e.facing * (spec.speed * 0.4);
          e.x = Math.max(
            this.camX + 20,
            Math.min(this.camX + LOGICAL_W - e.w - 10, e.x + e.vx * dt)
          );
          if (onScreen && e.timer <= 0 && e.telegraphTimer <= 0) {
            e.telegraphTimer = spec.telegraphSec;
            e.aimAngle = Math.atan2(dy, dx);
            this._emit({ type: 'telegraph', x: e.x, y: e.y });
          }
          break;
        }
      }

      // Contact damage with players (except hidden ambushers)
      if (e.state !== 'hidden') {
        for (const p of this.players) {
          if (!p.active || !p.alive) continue;
          if (rectsOverlap(e, this.getPlayerHurtbox(p))) {
            this._damagePlayer(p);
          }
        }
      }
    }
  }

  private _landEnemy(e: EnemyEntity): void {
    e.onGround = false;
    if (e.vy >= 0) {
      for (const plat of this.stage.platforms) {
        if (
          e.x + e.w - 2 > plat.x &&
          e.x + 2 < plat.x + plat.w &&
          e.y + e.h >= plat.y &&
          e.y + e.h <= plat.y + 10
        ) {
          e.y = plat.y - e.h;
          e.vy = 0;
          e.onGround = true;
          return;
        }
      }
    }
    if (
      this.stage.type !== 'vertical' &&
      !this._isOverPit(e.x + e.w / 2) &&
      e.y + e.h >= this.stage.groundY
    ) {
      e.y = this.stage.groundY - e.h;
      e.vy = 0;
      e.onGround = true;
    } else if (this.stage.type === 'vertical' && e.y + e.h >= this.stage.groundY) {
      e.y = this.stage.groundY - e.h;
      e.vy = 0;
      e.onGround = true;
    }
  }

  private _executeEnemyAttack(e: EnemyEntity, target: PlayerEntity, bMul: number): void {
    const spec = ENEMY_SPECS[e.type];
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h * 0.42;
    const spd = spec.bulletSpeed * bMul;

    switch (e.type) {
      case 'runner':
      case 'sniper':
        this._spawnEnemyBullet(cx, cy, Math.cos(e.aimAngle) * spd, Math.sin(e.aimAngle) * spd, 5);
        break;
      case 'wall_turret':
        [-0.22, 0, 0.22].forEach((off) => {
          this._spawnEnemyBullet(
            cx,
            cy,
            Math.cos(e.aimAngle + off) * spd,
            Math.sin(e.aimAngle + off) * spd,
            5
          );
        });
        break;
      case 'rotating_cannon':
        this._spawnEnemyBullet(cx, cy, Math.cos(e.aimAngle) * spd, Math.sin(e.aimAngle) * spd, 6);
        break;
      case 'flyer':
        [-0.14, 0.14].forEach((off) => {
          this._spawnEnemyBullet(
            cx,
            cy,
            Math.cos(e.aimAngle + off) * spd,
            Math.sin(e.aimAngle + off) * spd,
            5
          );
        });
        break;
      case 'grenadier': {
        const dir = target.x >= e.x ? 1 : -1;
        this._spawnEnemyBullet(cx, cy - 4, dir * 105 * bMul, -185, 7, true, 3.0);
        break;
      }
      case 'ambusher':
        e.state = 'attack';
        e.vy = -260;
        e.vx = e.facing * 125;
        e.onGround = false;
        break;
      case 'shield_unit':
        [-0.2, 0, 0.2].forEach((off) => {
          this._spawnEnemyBullet(
            cx,
            cy,
            Math.cos(e.aimAngle + off) * spd,
            Math.sin(e.aimAngle + off) * spd,
            6
          );
        });
        break;
      case 'mini_boss':
        for (let k = -2; k <= 2; k++) {
          const a = e.aimAngle + k * 0.18;
          this._spawnEnemyBullet(cx, cy, Math.cos(a) * spd, Math.sin(a) * spd, 6);
        }
        this._spawnEnemyBullet(cx, e.y + 8, e.facing * 120 * bMul, -175, 7, true, 3.0);
        break;
    }
  }

  public isHazardState(h: HazardDef): 'idle' | 'warn' | 'active' {
    if (h.kind === 'gantry') return 'active';
    const t = (this.time + h.phaseOffset) % h.period;
    if (t < h.activeDur) return 'active';
    if (t >= h.period - h.warnDur) return 'warn';
    return 'idle';
  }

  private _updateHazards(_dt: number): void {
    for (const h of this.stage.hazards) {
      const st = this.isHazardState(h);
      if (st !== 'active') continue;
      for (const p of this.players) {
        if (!p.active || !p.alive) continue;
        const hurt = this.getPlayerHurtbox(p);
        if (rectsOverlap(h, hurt)) {
          this._damagePlayer(p);
        }
      }
    }
  }

  public _getBossWeakPoint(): Rect {
    const b = this.boss;
    if (b.id === 'colossus') {
      return { x: b.x + 12, y: b.y + 48, w: 32, h: 32 };
    }
    if (b.id === 'sentinel') {
      return { x: b.x + 26, y: b.y + 20, w: 32, h: 32 };
    }
    // valkyrie
    return { x: b.x + 18, y: b.y + 26, w: 36, h: 28 };
  }

  private _damageBoss(dmg: number, hitWeak: boolean): void {
    const b = this.boss;
    const prevPhase = b.phase;
    const mult = hitWeak ? 1.45 : 0.85;
    b.hp -= dmg * mult;
    b.hitFlash = 0.06;
    this._emit({ type: 'hit', x: b.x + b.w / 2, y: b.y + b.h / 2 });

    const ratio = b.hp / b.maxHp;
    if (ratio <= 0.33) b.phase = 3;
    else if (ratio <= 0.66) b.phase = 2;

    if (b.phase !== prevPhase) {
      this.hitStopTimer = 0.06;
      this.shakeTimer = 0.35;
      this.shakeIntensity = 5;
      this._explosion(b.x + b.w / 2, b.y + b.h / 2, true);
      this._popup(b.x + 10, b.y + 20, `PHASE ${b.phase}!`, '#ff2a54');
      this._emit({ type: 'boss_phase', text: `PHASE ${b.phase}` });
    }

    if (b.hp <= 0 && !b.defeated) {
      b.hp = 0;
      b.defeated = true;
      b.defeatTimer = 2.2;
      this.enemyBullets.clear();
      this.debris.length = 0;
      this.enemies.length = 0;
      b.beamColumns.length = 0;
      this.hitStopTimer = 0.08;
      this.shakeTimer = 2.2;
      this.shakeIntensity = 5;
      this.totalScore += 5000;
      this._popup(b.x + 10, b.y + 30, '+5000 BOSS DESTROYED!', '#00e5ff');
      this._emit({ type: 'boss_defeat', x: b.x, y: b.y });
    }
  }

  private _updateBoss(dt: number): void {
    const b = this.boss;
    if (!b.active) return;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

    if (b.defeated) {
      b.defeatTimer -= dt;
      if (this.rng.next() < 0.38) {
        const ex = b.x + this.rng.next() * b.w;
        const ey = b.y + this.rng.next() * b.h;
        this._explosion(ex, ey, true);
        this._emit({ type: 'big_explode', x: ex, y: ey });
      }
      if (b.defeatTimer <= 0) {
        this.flashTimer = 0.4;
        this.stageCleared = true;
        this._emit({ type: 'stage_clear' });
      }
      return;
    }

    const diff = DIFFICULTIES[this.difficulty];
    const bMul = diff.bulletSpeedMul;
    const rateMul = diff.fireRateMul;
    b.attackTimer -= dt;
    b.orbitAngle += dt * (b.phase === 3 ? 2.6 : 1.7);

    if (b.id === 'colossus') {
      this._updateBossColossus(dt, bMul, rateMul);
    } else if (b.id === 'sentinel') {
      this._updateBossSentinel(dt, bMul, rateMul);
    } else {
      this._updateBossValkyrie(dt, bMul, rateMul);
    }
  }

  private _updateBossColossus(dt: number, bMul: number, rateMul: number): void {
    const b = this.boss;
    // Sweeping laser (Phase 2 & 3)
    if (b.laserCharge > 0) {
      b.laserCharge -= dt;
      if (b.laserCharge <= 0) {
        b.laserFire = 0.65;
        this._emit({ type: 'boss_laser' });
      }
    } else if (b.laserFire > 0) {
      b.laserFire -= dt;
      b.laserAngle -= 0.42 * dt;
      const ox = b.x + 26;
      const oy = b.y + 64;
      const dx = Math.cos(b.laserAngle);
      const dy = Math.sin(b.laserAngle);
      for (const p of this.players) {
        if (!p.active || !p.alive) continue;
        const hurt = this.getPlayerHurtbox(p);
        const dist = pointToRayDistance(
          hurt.x + hurt.w / 2,
          hurt.y + hurt.h / 2,
          ox,
          oy,
          dx,
          dy,
          400
        );
        if (dist < 10) this._damagePlayer(p);
      }
    }

    if (b.telegraphTimer > 0) {
      b.telegraphTimer -= dt;
      if (b.telegraphTimer <= 0) {
        for (let k = 0; k < 4; k++) {
          const a = Math.PI - 0.34 + k * 0.22;
          this._spawnEnemyBullet(
            b.x - 4,
            b.y + 24,
            Math.cos(a) * 155 * bMul,
            Math.sin(a) * 155 * bMul,
            6
          );
        }
        this._spawnEnemyBullet(b.x, b.y + 18, -130 * bMul, -195, 7, true, 3.0);
      }
    }

    if (b.attackTimer <= 0 && b.laserCharge <= 0 && b.laserFire <= 0) {
      if (b.phase === 1) {
        b.telegraphTimer = 0.55;
        b.attackTimer = 2.1 * rateMul;
      } else if (b.phase === 2) {
        b.laserCharge = 0.78;
        b.laserAngle = Math.PI - 0.14;
        b.attackTimer = 2.3 * rateMul;
      } else {
        b.patternIndex++;
        if (b.patternIndex % 2 === 0) {
          b.laserCharge = 0.65;
          b.laserAngle = Math.PI - 0.1;
        } else {
          b.telegraphTimer = 0.45;
        }
        b.attackTimer = 1.65 * rateMul;
      }
    }

    if (b.phase >= 2) {
      b.spawnTimer -= dt;
      if (b.spawnTimer <= 0 && this.enemies.length < 2) {
        b.spawnTimer = 5.5 * rateMul;
        this._spawnEnemy('ambusher', b.x - 24, this.stage.groundY - 20);
      }
    }

    if (b.phase === 3) {
      b.debrisTimer -= dt;
      if (b.debrisTimer <= 0) {
        b.debrisTimer = 1.5 * rateMul;
        const dx = this.stage.bossArenaStart + 24 + this.rng.next() * 220;
        this.debris.push({ x: dx, y: -16, w: 12, h: 12, warn: 0.7, vy: 200 });
      }
    }
  }

  private _updateBossSentinel(dt: number, bMul: number, rateMul: number): void {
    const b = this.boss;
    // Horizontal patrol across top of reactor chamber
    b.x += b.vx * (b.phase === 3 ? 1.35 : 1.0) * dt;
    if (b.x < 34) {
      b.x = 34;
      b.vx = Math.abs(b.vx);
    } else if (b.x + b.w > LOGICAL_W - 34) {
      b.x = LOGICAL_W - 34 - b.w;
      b.vx = -Math.abs(b.vx);
    }

    // Update vertical beam columns (telegraphed then active)
    for (let i = b.beamColumns.length - 1; i >= 0; i--) {
      const col = b.beamColumns[i];
      if (col.warn > 0) {
        col.warn -= dt;
        if (col.warn <= 0) this._emit({ type: 'boss_laser' });
      } else {
        col.fire -= dt;
        const beamRect: Rect = { x: col.x - 10, y: this.camY, w: 20, h: LOGICAL_H };
        for (const p of this.players) {
          if (p.active && p.alive && rectsOverlap(beamRect, this.getPlayerHurtbox(p))) {
            this._damagePlayer(p);
          }
        }
        if (col.fire <= 0) b.beamColumns.splice(i, 1);
      }
    }

    if (b.telegraphTimer > 0) {
      b.telegraphTimer -= dt;
      if (b.telegraphTimer <= 0) {
        const count = b.phase === 1 ? 5 : 7;
        for (let k = 0; k < count; k++) {
          const a = Math.PI * 0.2 + (k / (count - 1)) * Math.PI * 0.6;
          this._spawnEnemyBullet(
            b.x + b.w / 2,
            b.y + b.h - 10,
            Math.cos(a) * 140 * bMul,
            Math.sin(a) * 140 * bMul,
            6
          );
        }
      }
    }

    if (b.attackTimer <= 0) {
      b.patternIndex++;
      if (b.phase >= 2 && b.patternIndex % 2 === 0) {
        // Summon 2 telegraphed vertical plasma columns
        const target = this._nearestAlivePlayer(b.x, b.y);
        const px = target ? target.x + target.w / 2 : LOGICAL_W / 2;
        b.beamColumns.push({
          x: Math.max(40, Math.min(LOGICAL_W - 40, px)),
          warn: 0.85,
          fire: 0.5,
        });
        if (b.phase === 3) {
          const altX = px > LOGICAL_W / 2 ? 96 : LOGICAL_W - 96;
          b.beamColumns.push({ x: altX, warn: 0.95, fire: 0.5 });
        }
      } else {
        b.telegraphTimer = 0.5;
      }
      b.attackTimer = (b.phase === 3 ? 1.5 : 2.0) * rateMul;
    }
  }

  private _updateBossValkyrie(dt: number, bMul: number, rateMul: number): void {
    const b = this.boss;
    // Hovering gunship strafing vertically above the train roof
    b.y += b.vy * (b.phase === 3 ? 1.35 : 1.0) * dt;
    if (b.y < 22) {
      b.y = 22;
      b.vy = Math.abs(b.vy);
    } else if (b.y > 76) {
      b.y = 76;
      b.vy = -Math.abs(b.vy);
    }

    if (b.telegraphTimer > 0) {
      b.telegraphTimer -= dt;
      if (b.telegraphTimer <= 0) {
        const target = this._nearestAlivePlayer(b.x, b.y);
        const baseA = target ? Math.atan2(target.y - (b.y + 38), target.x - b.x) : Math.PI;
        const spread = b.phase === 1 ? [-0.2, 0, 0.2] : [-0.3, -0.1, 0.1, 0.3];
        for (const off of spread) {
          this._spawnEnemyBullet(
            b.x + 8,
            b.y + 38,
            Math.cos(baseA + off) * 165 * bMul,
            Math.sin(baseA + off) * 165 * bMul,
            6
          );
        }
        // Belly carpet bombs
        if (b.phase >= 2) {
          this._spawnEnemyBullet(b.x + 30, b.y + b.h - 6, -120 * bMul, 40, 7, true, 2.5);
          this._spawnEnemyBullet(b.x + 64, b.y + b.h - 6, -155 * bMul, 20, 7, true, 2.5);
        }
      }
    }

    if (b.attackTimer <= 0) {
      b.telegraphTimer = b.phase === 3 ? 0.42 : 0.55;
      b.attackTimer = (b.phase === 3 ? 1.35 : 1.85) * rateMul;
    }

    if (b.phase === 3) {
      b.debrisTimer -= dt;
      if (b.debrisTimer <= 0) {
        b.debrisTimer = 1.6 * rateMul;
        const dx = this.stage.bossArenaStart + 28 + this.rng.next() * 200;
        this.debris.push({ x: dx, y: -16, w: 12, h: 12, warn: 0.7, vy: 215 });
      }
    }
  }

  private _updateDebris(dt: number): void {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      if (d.warn > 0) {
        d.warn -= dt;
      } else {
        d.y += d.vy * dt;
        for (const p of this.players) {
          if (p.active && p.alive && rectsOverlap(d, this.getPlayerHurtbox(p))) {
            this.debris.splice(i, 1);
            this._damagePlayer(p);
            break;
          }
        }
        if (d.y + d.h >= this.stage.groundY) {
          this._explosion(d.x + d.w / 2, this.stage.groundY, false);
          this.debris.splice(i, 1);
        }
      }
    }
  }

  private _damagePlayer(p: PlayerEntity): void {
    if (this.debugGodMode || p.invulnTimer > 0 || p.barrierTimer > 0 || !p.alive) return;
    this._killPlayer(p, false);
  }

  private _killPlayer(p: PlayerEntity, fellInPit: boolean): void {
    if (this.debugGodMode && !fellInPit) return;
    if (this.debugGodMode && fellInPit) {
      const safe = this._findSafeRespawn(p);
      p.x = safe.x;
      p.y = safe.y;
      p.vy = 0;
      return;
    }
    if (!p.alive) return;

    p.alive = false;
    p.lives = Math.max(0, p.lives - 1);
    p.deaths++;
    this.stageDeaths++;
    p.respawnTimer = 0.85;
    p.hitFlash = 0.25;
    p.rapidFireTimer = 0;
    p.barrierTimer = 0;

    // Lose weapon on death unless Easy difficulty or Assist option
    const keepWeapon = DIFFICULTIES[this.difficulty].keepWeaponOnDeath || this.assistKeepWeapon;
    if (!keepWeapon) {
      p.weapon = 'R';
    }

    this.hitStopTimer = 0.06;
    this.shakeTimer = 0.28;
    this.shakeIntensity = 5;
    this._explosion(p.x + p.w / 2, p.y + p.h / 2, true);
    this._emit({ type: 'player_die', x: p.x, y: p.y });

    // Check if ALL active players are out of lives
    const anyActiveHasLife = this.players.some((pl) => pl.active && (pl.alive || pl.lives > 0));
    if (!anyActiveHasLife) {
      if (this.continuesLeft > 0) {
        this.needsContinue = true;
        this._emit({ type: 'continue_prompt' });
      } else {
        this.gameOver = true;
        this._emit({ type: 'game_over' });
      }
    }
  }

  private _burst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles.acquire();
      if (!pt) break;
      const a = this.rng.next() * Math.PI * 2;
      const s = (0.3 + this.rng.next() * 0.7) * speed;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(a) * s;
      pt.vy = Math.sin(a) * s - 22;
      pt.life = 0.22 + this.rng.next() * 0.3;
      pt.maxLife = pt.life;
      pt.size = 2 + this.rng.int(0, 2);
      pt.color = color;
      pt.gravity = 190;
    }
  }

  private _explosion(x: number, y: number, big: boolean): void {
    this._burst(x, y, '#ffd166', big ? 16 : 8, big ? 140 : 90);
    this._burst(x, y, '#ff2a54', big ? 14 : 6, big ? 115 : 70);
    this._burst(x, y, '#f7f9ff', big ? 6 : 3, big ? 75 : 45);
  }

  private _popup(x: number, y: number, text: string, color: string): void {
    if (this.popups.length >= 48) {
      this.popups.shift();
    }
    this.popups.push({ x, y, text, color, life: 0.85 });
  }

  private _updateParticles(dt: number): void {
    this.particles.forEachActive((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.release(pt);
      }
    });
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 22 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }
}
