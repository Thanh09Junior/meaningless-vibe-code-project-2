import type {
  FrameInput,
  GameSettings,
  GamepadBindings,
  KeyBindings,
  PlayerInputState,
} from '../types';

export function createEmptyPlayerInput(): PlayerInputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    shoot: false,
    aimLock: false,
    pause: false,
  };
}

export function createEmptyFrameInput(): FrameInput {
  return {
    p1: createEmptyPlayerInput(),
    p2: createEmptyPlayerInput(),
    p2Join: false,
  };
}

/**
 * Original cheat sequence (NOT the Konami Code):
 * Up, Down, Up, Down, Left, Right
 */
const CHEAT_SEQUENCE = ['up', 'down', 'up', 'down', 'left', 'right'] as const;

export class InputManager {
  private keys = new Set<string>();
  private latchedKeys = new Set<string>();
  private touch: Partial<PlayerInputState> = {};
  private cheatIndex = 0;
  public cheatUnlocked = false;
  public connectedGamepads = 0;

  private remapCallback: ((code: string | null) => void) | null = null;
  private onCheatCallback: (() => void) | null = null;
  private onFocusLossCallback: (() => void) | null = null;
  private onGamepadChangeCallback: ((count: number) => void) | null = null;

  private readonly preventCodes = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space',
  ]);

  constructor(private settings: GameSettings) {}

  setSettings(settings: GameSettings): void {
    this.settings = settings;
  }

  onCheat(cb: () => void): void {
    this.onCheatCallback = cb;
  }

  onFocusLoss(cb: () => void): void {
    this.onFocusLossCallback = cb;
  }

  onGamepadChange(cb: (count: number) => void): void {
    this.onGamepadChangeCallback = cb;
  }

  startKeyRemap(cb: (code: string | null) => void): void {
    this.remapCallback = cb;
  }

  cancelKeyRemap(): void {
    this.remapCallback = null;
  }

  attachWindow(): () => void {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (this.preventCodes.has(e.code)) {
        e.preventDefault();
      }
      if (this.remapCallback) {
        e.preventDefault();
        const cb = this.remapCallback;
        this.remapCallback = null;
        cb(e.code === 'Escape' ? null : e.code);
        return;
      }
      if (!e.repeat) {
        this._checkCheatCode(e.code);
      }
      this.keys.add(e.code);
      this.latchedKeys.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    const handleBlur = () => {
      this.keys.clear();
      this.latchedKeys.clear();
      this.touch = {};
      this.onFocusLossCallback?.();
    };

    const handleVisibility = () => {
      if (document.hidden) {
        this.keys.clear();
        this.latchedKeys.clear();
        this.touch = {};
        this.onFocusLossCallback?.();
      }
    };

    const handlePadChange = () => {
      this._refreshGamepadCount();
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('gamepadconnected', handlePadChange);
    window.addEventListener('gamepaddisconnected', handlePadChange);
    this._refreshGamepadCount();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('gamepadconnected', handlePadChange);
      window.removeEventListener('gamepaddisconnected', handlePadChange);
    };
  }

  setTouchAction(action: keyof PlayerInputState, pressed: boolean): void {
    this.touch[action] = pressed;
  }

  clearPressedKeys(): void {
    this.keys.clear();
    this.latchedKeys.clear();
    this.touch = {};
  }

  private _refreshGamepadCount(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      this.connectedGamepads = 0;
      return;
    }
    const pads = navigator.getGamepads();
    let count = 0;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i]!.connected) count++;
    }
    this.connectedGamepads = count;
    this.onGamepadChangeCallback?.(count);
  }

  private _checkCheatCode(code: string): void {
    const dir = this._codeToDirection(code);
    if (!dir) return;
    if (dir === CHEAT_SEQUENCE[this.cheatIndex]) {
      this.cheatIndex++;
      if (this.cheatIndex >= CHEAT_SEQUENCE.length) {
        this.cheatIndex = 0;
        this.cheatUnlocked = true;
        this.onCheatCallback?.();
      }
    } else {
      this.cheatIndex = dir === CHEAT_SEQUENCE[0] ? 1 : 0;
    }
  }

  feedCheatDirection(dir: 'up' | 'down' | 'left' | 'right'): boolean {
    if (dir === CHEAT_SEQUENCE[this.cheatIndex]) {
      this.cheatIndex++;
      if (this.cheatIndex >= CHEAT_SEQUENCE.length) {
        this.cheatIndex = 0;
        this.cheatUnlocked = true;
        this.onCheatCallback?.();
        return true;
      }
    } else {
      this.cheatIndex = dir === CHEAT_SEQUENCE[0] ? 1 : 0;
    }
    return false;
  }

  private _codeToDirection(code: string): 'up' | 'down' | 'left' | 'right' | null {
    const p1 = this.settings.p1Keys;
    if (code === 'ArrowUp' || code === p1.up) return 'up';
    if (code === 'ArrowDown' || code === p1.down) return 'down';
    if (code === 'ArrowLeft' || code === p1.left) return 'left';
    if (code === 'ArrowRight' || code === p1.right) return 'right';
    return null;
  }

  private _pollPad(index: number, map: GamepadBindings): PlayerInputState {
    const out = createEmptyPlayerInput();
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return out;
    const pads = navigator.getGamepads();
    const gp = pads && pads[index];
    if (!gp || !gp.connected) return out;

    const ax0 = gp.axes[0] ?? 0;
    const ax1 = gp.axes[1] ?? 0;
    const btn = (idx: number) => Boolean(gp.buttons[idx]?.pressed);

    out.left = ax0 < -0.35 || btn(14);
    out.right = ax0 > 0.35 || btn(15);
    out.up = ax1 < -0.35 || btn(12);
    out.down = ax1 > 0.35 || btn(13);
    out.jump = btn(map.jump);
    out.shoot = btn(map.shoot) || btn(7); // face button or R2
    out.aimLock = btn(map.aimLock) || btn(6);
    out.pause = btn(map.pause);
    return out;
  }

  private _pollKeys(map: KeyBindings, allowArrowsFallback: boolean): PlayerInputState {
    const k = (code: string) => this.keys.has(code) || this.latchedKeys.has(code);
    return {
      left: k(map.left) || (allowArrowsFallback && k('ArrowLeft')),
      right: k(map.right) || (allowArrowsFallback && k('ArrowRight')),
      up: k(map.up) || (allowArrowsFallback && k('ArrowUp')),
      down: k(map.down) || (allowArrowsFallback && k('ArrowDown')),
      jump: k(map.jump),
      shoot: k(map.shoot),
      aimLock: k(map.aimLock) || (map.aimLock === 'ShiftLeft' && k('ShiftRight')),
      pause: k(map.pause),
    };
  }

  sample(isTwoPlayer: boolean): FrameInput {
    const p1k = this._pollKeys(this.settings.p1Keys, !isTwoPlayer);
    const p1g = this._pollPad(0, this.settings.p1Pad);
    const p1: PlayerInputState = {
      left: p1k.left || p1g.left || Boolean(this.touch.left),
      right: p1k.right || p1g.right || Boolean(this.touch.right),
      up: p1k.up || p1g.up || Boolean(this.touch.up),
      down: p1k.down || p1g.down || Boolean(this.touch.down),
      jump: p1k.jump || p1g.jump || Boolean(this.touch.jump),
      shoot: p1k.shoot || p1g.shoot || Boolean(this.touch.shoot),
      aimLock: p1k.aimLock || p1g.aimLock || Boolean(this.touch.aimLock),
      pause: p1k.pause || p1g.pause,
    };

    const p2k = this._pollKeys(this.settings.p2Keys, false);
    const p2g = this._pollPad(1, this.settings.p2Pad);
    const p2: PlayerInputState = {
      left: p2k.left || p2g.left,
      right: p2k.right || p2g.right,
      up: p2k.up || p2g.up,
      down: p2k.down || p2g.down,
      jump: p2k.jump || p2g.jump,
      shoot: p2k.shoot || p2g.shoot,
      aimLock: p2k.aimLock || p2g.aimLock,
      pause: p2k.pause || p2g.pause,
    };

    // P2 drop-in: pressing P2 jump, shoot, or Enter on numpad / Enter
    const p2Join =
      p2.jump || p2.shoot || this.keys.has('NumpadEnter') || this.latchedKeys.has('NumpadEnter');

    this.latchedKeys.clear();
    return { p1, p2, p2Join };
  }
}

export interface RecordedReplay {
  seed: number;
  stageId: number;
  difficulty: string;
  mode: string;
  frames: FrameInput[];
}

export class InputRecorder {
  private frames: FrameInput[] = [];
  private recording = false;

  start(): void {
    this.frames = [];
    this.recording = true;
  }

  record(frame: FrameInput): void {
    if (!this.recording) return;
    this.frames.push({
      p1: { ...frame.p1 },
      p2: { ...frame.p2 },
      p2Join: frame.p2Join,
    });
  }

  stop(): FrameInput[] {
    this.recording = false;
    return this.frames;
  }

  getFrames(): readonly FrameInput[] {
    return this.frames;
  }
}
