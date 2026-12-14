import type { GameSettings, SimEvent, WeaponId } from '../types';

export type MusicTrack =
  'none' | 'title' | 'stage1' | 'stage2' | 'stage3' | 'boss' | 'victory' | 'gameover';

interface TrackData {
  bpm: number;
  loop: boolean;
  bass: number[];
  lead: number[];
  arp: number[];
}

const TRACKS: Record<Exclude<MusicTrack, 'none'>, TrackData> = {
  title: {
    bpm: 124,
    loop: true,
    bass: [110, 0, 110, 130.8, 146.8, 0, 130.8, 98, 110, 0, 110, 164.8, 146.8, 0, 130.8, 123.5],
    lead: [440, 0, 523.3, 0, 587.3, 659.3, 587.3, 523.3, 440, 0, 392, 440, 523.3, 0, 659.3, 0],
    arp: [
      220, 261.6, 329.6, 261.6, 293.7, 349.2, 440, 349.2, 220, 261.6, 329.6, 392, 293.7, 329.6, 392,
      329.6,
    ],
  },
  stage1: {
    bpm: 148,
    loop: true,
    bass: [110, 110, 130.8, 110, 146.8, 110, 164.8, 146.8, 98, 98, 110, 98, 130.8, 110, 98, 87.3],
    lead: [440, 0, 523.3, 587.3, 659.3, 0, 587.3, 523.3, 440, 0, 392, 440, 523.3, 0, 493.9, 392],
    arp: [220, 0, 329.6, 0, 293.7, 0, 392, 0, 196, 0, 293.7, 0, 261.6, 0, 246.9, 0],
  },
  stage2: {
    bpm: 138,
    loop: true,
    bass: [82.4, 82.4, 110, 82.4, 98, 82.4, 123.5, 110, 73.4, 73.4, 98, 73.4, 110, 98, 82.4, 73.4],
    lead: [329.6, 392, 0, 440, 493.9, 0, 440, 392, 293.7, 329.6, 0, 392, 440, 0, 329.6, 0],
    arp: [
      164.8, 220, 246.9, 220, 196, 246.9, 293.7, 246.9, 146.8, 196, 220, 196, 164.8, 196, 220,
      164.8,
    ],
  },
  stage3: {
    bpm: 162,
    loop: true,
    bass: [
      130.8, 130.8, 155.6, 130.8, 174.6, 130.8, 196, 174.6, 116.5, 116.5, 130.8, 116.5, 155.6,
      130.8, 116.5, 98,
    ],
    lead: [
      523.3, 0, 622.3, 698.5, 784, 0, 698.5, 622.3, 523.3, 587.3, 622.3, 0, 784, 0, 698.5, 587.3,
    ],
    arp: [
      261.6, 311.1, 392, 311.1, 349.2, 415.3, 523.3, 415.3, 233.1, 293.7, 349.2, 293.7, 261.6,
      311.1, 392, 311.1,
    ],
  },
  boss: {
    bpm: 158,
    loop: true,
    bass: [
      82.4, 82.4, 87.3, 82.4, 110, 82.4, 116.5, 98, 82.4, 82.4, 98, 110, 123.5, 116.5, 98, 87.3,
    ],
    lead: [
      329.6, 349.2, 329.6, 0, 440, 466.2, 440, 0, 392, 349.2, 329.6, 293.7, 329.6, 0, 493.9, 0,
    ],
    arp: [
      164.8, 196, 246.9, 196, 220, 261.6, 329.6, 261.6, 164.8, 220, 246.9, 220, 185, 220, 246.9,
      220,
    ],
  },
  victory: {
    bpm: 132,
    loop: false,
    bass: [130.8, 164.8, 196, 261.6, 196, 261.6, 329.6, 261.6],
    lead: [523.3, 659.3, 784, 1046.5, 784, 1046.5, 1318.5, 1046.5],
    arp: [261.6, 329.6, 392, 523.3, 392, 523.3, 659.3, 523.3],
  },
  gameover: {
    bpm: 100,
    loop: false,
    bass: [146.8, 130.8, 116.5, 110, 98, 87.3, 82.4, 73.4],
    lead: [440, 392, 349.2, 329.6, 293.7, 261.6, 246.9, 220],
    arp: [0, 0, 0, 0, 0, 0, 0, 0],
  },
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicVolume = 0.55;
  private sfxVolume = 0.75;
  private muted = false;

  private currentTrack: MusicTrack = 'none';
  private timerId: number | null = null;
  private step = 0;

  applySettings(s: GameSettings): void {
    this.musicVolume = s.musicVolume;
    this.sfxVolume = s.sfxVolume;
    this.muted = s.muted;
    this._syncGains();
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this._buildNoiseBuffer();
      this._syncGains();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private _buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.6);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lfsr = 0xace1;
    for (let i = 0; i < len; i++) {
      const bit = ((lfsr >> 0) ^ (lfsr >> 2) ^ (lfsr >> 3) ^ (lfsr >> 5)) & 1;
      lfsr = (lfsr >> 1) | (bit << 15);
      data[i] = lfsr & 1 ? 0.8 : -0.8;
    }
    this.noiseBuffer = buf;
  }

  private _syncGains(): void {
    if (this.musicGain) {
      this.musicGain.gain.value = this.muted ? 0 : this.musicVolume;
    }
    if (this.sfxGain) {
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolume;
    }
  }

  playTrack(track: MusicTrack): void {
    if (this.currentTrack === track && this.timerId !== null) return;
    this.stopMusic();
    this.currentTrack = track;
    if (track === 'none') return;

    const data = TRACKS[track];
    const stepMs = Math.round((60 / data.bpm / 4) * 1000);
    this.step = 0;

    this.timerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.musicVolume <= 0.001) {
        return;
      }
      const len = data.bass.length;
      if (!data.loop && this.step >= len) {
        this.stopMusic();
        return;
      }
      const idx = this.step % len;
      const b = data.bass[idx];
      const l = data.lead[idx];
      const a = data.arp[idx];

      if (b > 0) this._tone(b, 0.085, 'sawtooth', 0.08, null, true);
      if (l > 0) this._tone(l, 0.09, 'square', 0.055, null, true);
      if (a > 0 && this.step % 32 < 24) this._tone(a, 0.06, 'triangle', 0.05, null, true);

      if (data.loop) {
        if (idx % 4 === 0) this._tone(78, 0.06, 'triangle', 0.11, 32, true);
        if (idx % 4 === 2) this._noise(0.035, 0.055, 1900, true);
      }
      this.step++;
    }, stepMs);
  }

  stopMusic(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentTrack = 'none';
  }

  private _tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    gainVal: number,
    slideTo: number | null = null,
    isMusic = false
  ): void {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const bus = isMusic ? this.musicGain : this.sfxGain;
    if (!bus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(bus);
    osc.start(now);
    osc.stop(now + dur);
  }

  private _noise(dur: number, gainVal: number, freq: number, isMusic = false): void {
    if (!this.ctx || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
    const bus = isMusic ? this.musicGain : this.sfxGain;
    if (!bus) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(bus);
    src.start(now);
    src.stop(now + dur);
  }

  playUiConfirm(): void {
    this._tone(520, 0.06, 'square', 0.11, 780);
  }

  playCheatChime(): void {
    [523.3, 659.3, 784, 1046.5].forEach((n, i) => {
      window.setTimeout(() => this._tone(n, 0.11, 'square', 0.14), i * 75);
    });
  }

  sfxShoot(w: WeaponId): void {
    switch (w) {
      case 'L':
        this._tone(960, 0.12, 'sawtooth', 0.14, 210);
        break;
      case 'S':
        this._tone(400, 0.08, 'square', 0.13, 120);
        this._noise(0.05, 0.12, 950);
        break;
      case 'M':
        this._tone(580, 0.04, 'square', 0.09, 220);
        this._noise(0.025, 0.07, 1600);
        break;
      case 'H':
        this._tone(620, 0.09, 'triangle', 0.13, 940);
        break;
      default:
        this._tone(500, 0.055, 'square', 0.1, 180);
        this._noise(0.03, 0.07, 1300);
    }
  }

  handleEvents(events: SimEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'shoot':
          this.sfxShoot(ev.weapon ?? 'R');
          break;
        case 'jump':
          this._tone(220, 0.09, 'square', 0.09, 480);
          break;
        case 'hit':
          this._tone(175, 0.05, 'sawtooth', 0.09, 80);
          break;
        case 'shield_block':
          this._tone(1100, 0.06, 'triangle', 0.12, 650);
          break;
        case 'telegraph':
          this._tone(740, 0.05, 'sine', 0.06, 980);
          break;
        case 'explode':
          this._noise(0.18, 0.17, 520);
          this._tone(150, 0.14, 'sawtooth', 0.12, 36);
          break;
        case 'big_explode':
          this._noise(0.42, 0.28, 250);
          this._tone(110, 0.34, 'sawtooth', 0.19, 28);
          break;
        case 'pickup':
        case 'checkpoint':
          this._tone(440, 0.06, 'square', 0.12, 660);
          window.setTimeout(() => this._tone(660, 0.09, 'square', 0.12, 990), 60);
          break;
        case 'player_die':
          this._tone(290, 0.24, 'sawtooth', 0.18, 60);
          this._noise(0.2, 0.18, 420);
          break;
        case 'boss_laser':
          this._tone(210, 0.36, 'sawtooth', 0.17, 860);
          break;
        case 'boss_phase':
          this._tone(180, 0.22, 'sawtooth', 0.16, 420);
          break;
        case 'boss_defeat':
          this._noise(0.5, 0.3, 200);
          this._tone(140, 0.45, 'sawtooth', 0.22, 32);
          break;
        case 'stage_clear':
          this.playTrack('victory');
          break;
        case 'game_over':
          this.playTrack('gameover');
          break;
      }
    }
  }
}
