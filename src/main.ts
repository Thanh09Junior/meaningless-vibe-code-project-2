import './styles.css';
import { AudioEngine, type MusicTrack } from './audio/audioEngine';
import { FIXED_DT, LOGICAL_H, LOGICAL_W } from './data/balance';
import { STAGES } from './data/stages';
import { InputManager } from './engine/input';
import { DEFAULT_P1_KEYS, DEFAULT_P2_KEYS, SaveManager } from './engine/storage';
import { Renderer } from './render/renderer';
import { Simulation } from './sim/simulation';
import type {
  DifficultyId,
  GameMode,
  GameScreen,
  GamepadBindings,
  KeyBindings,
  PlayerInputState,
} from './types';

class IronVanguardApp {
  private readonly canvas: HTMLCanvasElement;
  private readonly frameEl: HTMLElement;
  private readonly viewportEl: HTMLElement;
  private readonly renderer: Renderer;
  private readonly save: SaveManager;
  private readonly audio: AudioEngine;
  private readonly input: InputManager;

  private sim: Simulation;
  private screen: GameScreen = 'TITLE';
  private returnScreen: GameScreen = 'TITLE';
  private selectedMode: GameMode = '1p';
  private selectedDiff: DifficultyId = 'normal';
  private selectedStage = 1;
  private remapPlayer: 1 | 2 = 1;

  private introTimer = 0;
  private prevPauseDown = false;
  private lastTs = performance.now();
  private accum = 0;
  private rafId = 0;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.frameEl = document.getElementById('canvas-frame') as HTMLElement;
    this.viewportEl = document.getElementById('viewport-stage') as HTMLElement;

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    this.renderer = new Renderer(ctx);

    this.save = new SaveManager();
    const settings = this.save.getSettings();
    this.audio = new AudioEngine();
    this.audio.applySettings(settings);

    this.input = new InputManager(settings);
    this.sim = new Simulation({
      seed: 0x56414e47,
      difficulty: this.selectedDiff,
      mode: this.selectedMode,
      stageId: 1,
      assistExtraInvuln: settings.assistExtraInvuln,
      assistKeepWeapon: settings.assistKeepWeapon,
    });

    this._setupErrorBoundary();
    this._setupIntegerScaling();
    this._bindEvents();
    this._syncSettingsUI();
    this._renderTitleHighScores();
    this._renderStageSelect();
    this._showScreen('TITLE');

    this.input.attachWindow();
    this.input.onCheat(() => {
      if (this.screen === 'TITLE') {
        this.audio.unlock();
        this.audio.playCheatChime();
        document.getElementById('cheat-banner')?.classList.remove('hidden');
      }
    });
    this.input.onFocusLoss(() => {
      if (this.screen === 'PLAYING') {
        this._showScreen('PAUSED');
      }
    });
    this.input.onGamepadChange((count) => {
      const el = document.getElementById('gamepad-status');
      if (el) el.textContent = `PAD: ${count}`;
    });

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  private _setupErrorBoundary(): void {
    const showError = (msg: string) => {
      cancelAnimationFrame(this.rafId);
      this.audio.stopMusic();
      const errEl = document.getElementById('error-message');
      if (errEl) errEl.textContent = msg || 'Unexpected runtime error.';
      document.querySelectorAll<HTMLElement>('#ui-layer .panel').forEach((p) => {
        p.classList.toggle('hidden', p.id !== 'screen-ERROR');
      });
    };
    window.addEventListener('error', (e) => showError(e.message));
    window.addEventListener('unhandledrejection', (e) =>
      showError(e.reason instanceof Error ? e.reason.message : String(e.reason))
    );
    document.getElementById('btn-error-reload')?.addEventListener('click', () => {
      window.location.reload();
    });
  }

  private _setupIntegerScaling(): void {
    const updateScale = () => {
      const vw = this.viewportEl.clientWidth;
      const vh = this.viewportEl.clientHeight;
      const scale = Math.max(1, Math.floor(Math.min(vw / LOGICAL_W, vh / LOGICAL_H)));
      const w = LOGICAL_W * scale;
      const h = LOGICAL_H * scale;
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.frameEl.style.width = `${w}px`;
      this.frameEl.style.height = `${h}px`;
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    document.addEventListener('fullscreenchange', updateScale);
  }

  private _showScreen(next: GameScreen): void {
    this.screen = next;
    document.querySelectorAll<HTMLElement>('#ui-layer .panel').forEach((p) => {
      p.classList.toggle('hidden', p.id !== `screen-${next}`);
    });

    if (next === 'PLAYING') {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      window.focus();
      this._playStageMusic();
    } else if (next === 'TITLE') {
      this._renderTitleHighScores();
      this.audio.playTrack('title');
    } else if (next === 'MODE_SELECT') {
      this._renderStageSelect();
    } else if (next === 'PAUSED') {
      this.audio.stopMusic();
    } else if (next === 'GAME_OVER') {
      this.audio.playTrack('gameover');
    } else if (next === 'ENDING') {
      this.audio.playTrack('victory');
    }
  }

  private _playStageMusic(): void {
    if (this.sim.inBossArena) {
      this.audio.playTrack('boss');
      return;
    }
    const map: Record<number, MusicTrack> = { 1: 'stage1', 2: 'stage2', 3: 'stage3' };
    this.audio.playTrack(map[this.sim.stage.id] ?? 'stage1');
  }

  private _startCampaign(stageId: number): void {
    const s = this.save.getSettings();
    this.sim = new Simulation({
      seed: (Date.now() & 0xffffffff) >>> 0,
      difficulty: this.selectedDiff,
      mode: this.selectedMode,
      stageId,
      assistExtraInvuln: s.assistExtraInvuln,
      assistKeepWeapon: s.assistKeepWeapon,
      cheatLives: this.input.cheatUnlocked,
    });
    this._beginStageIntro();
  }

  private _beginStageIntro(): void {
    const st = this.sim.stage;
    const code = document.getElementById('intro-code');
    const name = document.getElementById('intro-name');
    const sub = document.getElementById('intro-sub');
    if (code) code.textContent = st.code;
    if (name) name.textContent = st.name;
    if (sub) sub.textContent = st.subtitle;
    this.introTimer = 1.6;
    this._showScreen('STAGE_INTRO');
  }

  private _renderTitleHighScores(): void {
    const container = document.getElementById('title-highscores');
    if (!container) return;
    const scores = this.save.getData().highScores.slice(0, 5);
    container.innerHTML = '';
    for (const hs of scores) {
      const row = document.createElement('div');
      row.className = 'hs-item';
      row.innerHTML = `<span>${hs.name} (${hs.difficulty.toUpperCase()})</span><span>${String(hs.score).padStart(7, '0')} [${hs.medal}]</span>`;
      container.appendChild(row);
    }
  }

  private _renderStageSelect(): void {
    const row = document.getElementById('stage-select-row');
    if (!row) return;
    const cleared = this.save.getData().clearedStages;
    row.innerHTML = '';
    for (const st of STAGES) {
      const unlocked = st.id === 1 || cleared.includes(st.id - 1) || cleared.includes(st.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn${this.selectedStage === st.id ? ' active' : ''}`;
      btn.disabled = !unlocked;
      btn.textContent = unlocked ? `${st.code}: ${st.name}` : `${st.code} (LOCKED)`;
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playUiConfirm();
        this.selectedStage = st.id;
        this._renderStageSelect();
      });
      row.appendChild(btn);
    }
  }

  private _syncSettingsUI(): void {
    const s = this.save.getSettings();
    (document.getElementById('set-music') as HTMLInputElement).value = String(
      Math.round(s.musicVolume * 100)
    );
    (document.getElementById('set-sfx') as HTMLInputElement).value = String(
      Math.round(s.sfxVolume * 100)
    );
    (document.getElementById('set-shake') as HTMLInputElement).checked = s.screenShake;
    (document.getElementById('set-flash') as HTMLInputElement).checked = s.reduceFlash;
    (document.getElementById('set-cb') as HTMLInputElement).checked = s.colorblindBullets;
    (document.getElementById('set-scan') as HTMLInputElement).checked = s.scanlines;
    (document.getElementById('set-assist-invuln') as HTMLInputElement).checked =
      s.assistExtraInvuln;
    (document.getElementById('set-assist-weapon') as HTMLInputElement).checked = s.assistKeepWeapon;

    document.getElementById('scanline-layer')?.classList.toggle('off', !s.scanlines);
    const muteBtn = document.getElementById('btn-top-mute');
    if (muteBtn) muteBtn.textContent = s.muted ? 'AUDIO: OFF' : 'AUDIO: ON';

    this._renderRemapGrid();
    this._renderPadRemapGrid();
  }

  private _renderPadRemapGrid(): void {
    const grid = document.getElementById('pad-remap-grid');
    if (!grid) return;
    const settings = this.save.getSettings();
    const pad = this.remapPlayer === 1 ? settings.p1Pad : settings.p2Pad;
    const actions: Array<{ key: keyof GamepadBindings; label: string }> = [
      { key: 'jump', label: 'Pad Jump' },
      { key: 'shoot', label: 'Pad Shoot' },
      { key: 'aimLock', label: 'Pad Lock' },
      { key: 'pause', label: 'Pad Pause' },
    ];
    grid.innerHTML = '';
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn remap-btn';
      btn.innerHTML = `<span>${act.label}</span><span style="color:#00e5ff">BTN ${pad[act.key]}</span>`;
      btn.addEventListener('click', () => {
        const cur = this.save.getSettings();
        const curPad = this.remapPlayer === 1 ? cur.p1Pad : cur.p2Pad;
        const nextBtn = (curPad[act.key] + 1) % 12;
        if (this.remapPlayer === 1) {
          this.save.updateSettings({ p1Pad: { ...cur.p1Pad, [act.key]: nextBtn } });
        } else {
          this.save.updateSettings({ p2Pad: { ...cur.p2Pad, [act.key]: nextBtn } });
        }
        this.input.setSettings(this.save.getSettings());
        this._renderPadRemapGrid();
      });
      grid.appendChild(btn);
    }
  }

  private _renderRemapGrid(): void {
    const grid = document.getElementById('remap-grid');
    if (!grid) return;
    const settings = this.save.getSettings();
    const keys = this.remapPlayer === 1 ? settings.p1Keys : settings.p2Keys;
    const actions: Array<{ key: keyof KeyBindings; label: string }> = [
      { key: 'left', label: 'Left' },
      { key: 'right', label: 'Right' },
      { key: 'up', label: 'Aim Up' },
      { key: 'down', label: 'Prone/Down' },
      { key: 'jump', label: 'Jump' },
      { key: 'shoot', label: 'Shoot' },
      { key: 'aimLock', label: 'Aim-Lock' },
      { key: 'pause', label: 'Pause' },
    ];
    grid.innerHTML = '';
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn remap-btn';
      btn.innerHTML = `<span>${act.label}</span><span style="color:#ffd166">${keys[act.key]}</span>`;
      btn.addEventListener('click', () => {
        const prompt = document.getElementById('remap-prompt');
        prompt?.classList.remove('hidden');
        this.input.startKeyRemap((code) => {
          prompt?.classList.add('hidden');
          if (!code) return;
          const cur = this.save.getSettings();
          if (this.remapPlayer === 1) {
            this.save.updateSettings({ p1Keys: { ...cur.p1Keys, [act.key]: code } });
          } else {
            this.save.updateSettings({ p2Keys: { ...cur.p2Keys, [act.key]: code } });
          }
          this.input.setSettings(this.save.getSettings());
          this._renderRemapGrid();
        });
      });
      grid.appendChild(btn);
    }
  }

  private _bindEvents(): void {
    const click = (id: string, fn: () => void) => {
      document.getElementById(id)?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playUiConfirm();
        fn();
      });
    };

    click('btn-title-play', () => this._showScreen('MODE_SELECT'));
    click('btn-title-howto', () => this._showScreen('HOW_TO_PLAY'));
    click('btn-title-settings', () => {
      this.returnScreen = 'TITLE';
      this._syncSettingsUI();
      this._showScreen('SETTINGS');
    });
    click('btn-title-credits', () => this._showScreen('CREDITS'));
    click('btn-mode-back', () => this._showScreen('TITLE'));
    click('btn-howto-back', () => this._showScreen('TITLE'));
    click('btn-credits-back', () => this._showScreen('TITLE'));
    click('btn-launch-mission', () => this._startCampaign(this.selectedStage));

    click('btn-pause-resume', () => this._showScreen('PLAYING'));
    click('btn-pause-settings', () => {
      this.returnScreen = 'PAUSED';
      this._syncSettingsUI();
      this._showScreen('SETTINGS');
    });
    click('btn-pause-restart', () => this._startCampaign(this.sim.stage.id));
    click('btn-pause-title', () => this._showScreen('TITLE'));

    click('btn-settings-back', () => {
      this.input.cancelKeyRemap();
      document.getElementById('remap-prompt')?.classList.add('hidden');
      this._showScreen(this.returnScreen);
    });
    click('btn-reset-keys', () => {
      this.save.updateSettings({
        p1Keys: { ...DEFAULT_P1_KEYS },
        p2Keys: { ...DEFAULT_P2_KEYS },
        p1Pad: { jump: 0, shoot: 2, aimLock: 4, pause: 9 },
        p2Pad: { jump: 0, shoot: 2, aimLock: 4, pause: 9 },
      });
      this.input.setSettings(this.save.getSettings());
      this._renderRemapGrid();
      this._renderPadRemapGrid();
    });

    document.querySelectorAll<HTMLButtonElement>('.remap-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.remapPlayer = btn.dataset.player === '2' ? 2 : 1;
        document
          .querySelectorAll('.remap-tab')
          .forEach((b) => b.classList.toggle('active', b === btn));
        this._renderRemapGrid();
        this._renderPadRemapGrid();
      });
    });

    click('btn-next-stage', () => {
      const nextId = this.sim.stage.id + 1;
      const hasNext = STAGES.some((s) => s.id === nextId);
      if (hasNext) {
        this.sim.loadStage(nextId, true);
        this._beginStageIntro();
      } else {
        this._openEnding();
      }
    });
    click('btn-clear-title', () => this._showScreen('TITLE'));

    click('btn-continue-yes', () => {
      if (this.sim.continueRun()) {
        this._showScreen('PLAYING');
      } else {
        this._openGameOver();
      }
    });
    click('btn-continue-no', () => this._openGameOver());

    click('btn-go-retry', () => this._startCampaign(this.sim.stage.id));
    click('btn-go-title', () => this._showScreen('TITLE'));
    click('btn-ending-credits', () => this._showScreen('CREDITS'));
    click('btn-ending-title', () => this._showScreen('TITLE'));

    // Mode & Difficulty selection
    document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playUiConfirm();
        this.selectedMode = (btn.dataset.mode as GameMode) ?? '1p';
        document
          .querySelectorAll('.mode-btn')
          .forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    document.querySelectorAll<HTMLButtonElement>('.diff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playUiConfirm();
        this.selectedDiff = (btn.dataset.diff as DifficultyId) ?? 'normal';
        document
          .querySelectorAll('.diff-btn')
          .forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    // Settings inputs
    const updateSet = () => {
      const patch = {
        musicVolume: Number((document.getElementById('set-music') as HTMLInputElement).value) / 100,
        sfxVolume: Number((document.getElementById('set-sfx') as HTMLInputElement).value) / 100,
        screenShake: (document.getElementById('set-shake') as HTMLInputElement).checked,
        reduceFlash: (document.getElementById('set-flash') as HTMLInputElement).checked,
        colorblindBullets: (document.getElementById('set-cb') as HTMLInputElement).checked,
        scanlines: (document.getElementById('set-scan') as HTMLInputElement).checked,
        assistExtraInvuln: (document.getElementById('set-assist-invuln') as HTMLInputElement)
          .checked,
        assistKeepWeapon: (document.getElementById('set-assist-weapon') as HTMLInputElement)
          .checked,
      };
      this.save.updateSettings(patch);
      const s = this.save.getSettings();
      this.audio.applySettings(s);
      this.input.setSettings(s);
      this.sim.assistExtraInvuln = s.assistExtraInvuln;
      this.sim.assistKeepWeapon = s.assistKeepWeapon;
      document.getElementById('scanline-layer')?.classList.toggle('off', !s.scanlines);
    };
    [
      'set-music',
      'set-sfx',
      'set-shake',
      'set-flash',
      'set-cb',
      'set-scan',
      'set-assist-invuln',
      'set-assist-weapon',
    ].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', updateSet);
      document.getElementById(id)?.addEventListener('change', updateSet);
    });

    // Top bar quick actions
    click('btn-top-mute', () => {
      const cur = this.save.getSettings();
      this.save.updateSettings({ muted: !cur.muted });
      this.audio.applySettings(this.save.getSettings());
      this._syncSettingsUI();
    });
    click('btn-top-touch', () => {
      document.getElementById('touch-overlay')?.classList.toggle('visible');
    });
    click('btn-top-fs', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    click('btn-top-pause', () => {
      if (this.screen === 'PLAYING') this._showScreen('PAUSED');
      else if (this.screen === 'PAUSED') this._showScreen('PLAYING');
    });

    // Touch controls
    const touchRoot = document.getElementById('touch-overlay');
    if (touchRoot) {
      if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
        touchRoot.classList.add('visible');
      }
      touchRoot.querySelectorAll<HTMLElement>('.tbtn[data-act]').forEach((btn) => {
        const act = btn.dataset.act as keyof PlayerInputState;
        const set = (v: boolean) => {
          this.input.setTouchAction(act, v);
          btn.classList.toggle('pressed', v);
          if (v) this.audio.unlock();
        };
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          set(true);
        });
        btn.addEventListener('pointerup', (e) => {
          e.preventDefault();
          set(false);
        });
        btn.addEventListener('pointerleave', () => set(false));
        btn.addEventListener('pointercancel', () => set(false));
      });
    }
  }

  private _openStageClear(): void {
    const res = this.sim.getStageResult();
    this.save.recordStageClear(res.stageId);
    const titleEl = document.getElementById('clear-title');
    const medalEl = document.getElementById('clear-medal');
    const nextBtn = document.getElementById('btn-next-stage');
    if (titleEl) titleEl.textContent = `${this.sim.stage.code} CLEAR!`;
    if (medalEl) medalEl.textContent = res.medal;
    const mins = String(Math.floor(res.elapsedSec / 60)).padStart(2, '0');
    const secs = String(Math.floor(res.elapsedSec % 60)).padStart(2, '0');
    (document.getElementById('clr-score') as HTMLElement).textContent = String(res.score);
    (document.getElementById('clr-kills') as HTMLElement).textContent = String(res.kills);
    (document.getElementById('clr-deaths') as HTMLElement).textContent = String(res.deaths);
    (document.getElementById('clr-time') as HTMLElement).textContent = `${mins}:${secs}`;
    const hasNext = STAGES.some((s) => s.id === res.stageId + 1);
    if (nextBtn) nextBtn.textContent = hasNext ? 'NEXT STAGE' : 'MISSION DEBRIEF';
    this._showScreen('STAGE_CLEAR');
  }

  private _openEnding(): void {
    const res = this.sim.getStageResult();
    this.save.addHighScore({
      name: this.selectedMode === '2p' ? 'CO-OP SQUAD' : 'VANGUARD',
      score: this.sim.totalScore,
      difficulty: this.selectedDiff,
      stageReached: this.sim.stage.id,
      medal: res.medal,
      date: new Date().toISOString().slice(0, 10),
    });
    (document.getElementById('end-score') as HTMLElement).textContent = String(this.sim.totalScore);
    (document.getElementById('end-kills') as HTMLElement).textContent = String(this.sim.totalKills);
    (document.getElementById('end-medal') as HTMLElement).textContent = res.medal;
    this._showScreen('ENDING');
  }

  private _openGameOver(): void {
    const res = this.sim.getStageResult();
    this.save.addHighScore({
      name: this.selectedMode === '2p' ? 'CO-OP SQUAD' : 'VANGUARD',
      score: this.sim.totalScore,
      difficulty: this.selectedDiff,
      stageReached: this.sim.stage.id,
      medal: res.medal,
      date: new Date().toISOString().slice(0, 10),
    });
    (document.getElementById('go-score') as HTMLElement).textContent = String(this.sim.totalScore);
    (document.getElementById('go-stage') as HTMLElement).textContent = String(this.sim.stage.id);
    (document.getElementById('go-kills') as HTMLElement).textContent = String(this.sim.totalKills);
    this._showScreen('GAME_OVER');
  }

  private _stepFixed(): void {
    const frame = this.input.sample(this.sim.mode === '2p');
    const pauseDown = frame.p1.pause || frame.p2.pause;
    const pausePressed = pauseDown && !this.prevPauseDown;
    this.prevPauseDown = pauseDown;

    if (pausePressed) {
      if (this.screen === 'PLAYING') {
        this._showScreen('PAUSED');
        return;
      } else if (this.screen === 'PAUSED') {
        this._showScreen('PLAYING');
        return;
      }
    }

    if (this.screen === 'STAGE_INTRO') {
      this.introTimer -= FIXED_DT;
      if (this.introTimer <= 0) {
        this._showScreen('PLAYING');
      }
      return;
    }

    if (this.screen !== 'PLAYING') return;

    const wasBoss = this.sim.inBossArena;
    this.sim.step(frame, FIXED_DT);
    const events = this.sim.drainEvents();
    this.audio.handleEvents(events);

    if (!wasBoss && this.sim.inBossArena) {
      this.audio.playTrack('boss');
    }

    if (this.sim.stageCleared) {
      this._openStageClear();
    } else if (this.sim.needsContinue) {
      const el = document.getElementById('continue-left');
      if (el) el.textContent = `CONTINUES REMAINING: ${this.sim.continuesLeft}`;
      this._showScreen('CONTINUE');
    } else if (this.sim.gameOver) {
      this._openGameOver();
    }
  }

  private _loop(ts: number): void {
    const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.accum += dt;

    while (this.accum >= FIXED_DT) {
      this._stepFixed();
      this.accum -= FIXED_DT;
    }

    this.renderer.render(this.sim, this.save.getSettings());
    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }
}

new IronVanguardApp();
