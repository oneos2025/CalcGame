export type SoundEffect =
  | 'click'
  | 'shoot'
  | 'dash'
  | 'hit'
  | 'kill'
  | 'hurt'
  | 'pickup'
  | 'collect'
  | 'jump'
  | 'land'
  | 'slide'
  | 'merge'
  | 'drop'
  | 'win'
  | 'gameover'
  | 'telegraph'
  | 'lap';

const MUTE_STORAGE_KEY = 'pavilion_arcade_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
      } catch {
        this.muted = false;
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(value: boolean): void {
    this.muted = value;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, String(value));
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  play(effect: SoundEffect): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    const playTone = (
      freqStart: number,
      freqEnd: number,
      duration: number,
      type: OscillatorType,
      gainPeak: number,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freqStart * jitter), now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd * jitter), now + delay + duration);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    switch (effect) {
      case 'click':
        playTone(540, 380, 0.045, 'triangle', 0.06);
        break;
      case 'shoot':
        playTone(720, 260, 0.08, 'square', 0.04);
        break;
      case 'dash':
        playTone(320, 780, 0.12, 'sawtooth', 0.045);
        break;
      case 'hit':
        playTone(220, 95, 0.07, 'triangle', 0.07);
        break;
      case 'kill':
        playTone(360, 90, 0.14, 'sawtooth', 0.08);
        playTone(540, 180, 0.1, 'triangle', 0.05, 0.02);
        break;
      case 'hurt':
        playTone(170, 62, 0.22, 'sawtooth', 0.11);
        break;
      case 'pickup':
      case 'collect':
        playTone(520, 880, 0.1, 'sine', 0.07);
        playTone(780, 1180, 0.11, 'sine', 0.06, 0.06);
        break;
      case 'jump':
        playTone(260, 520, 0.11, 'triangle', 0.07);
        break;
      case 'land':
        playTone(130, 68, 0.065, 'sine', 0.06);
        break;
      case 'slide':
        playTone(280, 340, 0.05, 'sine', 0.04);
        break;
      case 'merge':
        playTone(440, 660, 0.1, 'triangle', 0.07);
        break;
      case 'drop':
        playTone(320, 145, 0.09, 'triangle', 0.075);
        break;
      case 'telegraph':
        playTone(300, 640, 0.24, 'sine', 0.04);
        break;
      case 'lap':
        playTone(587, 587, 0.09, 'triangle', 0.08, 0);
        playTone(880, 880, 0.16, 'triangle', 0.09, 0.08);
        break;
      case 'win':
        playTone(440, 440, 0.11, 'triangle', 0.08, 0);
        playTone(554, 554, 0.11, 'triangle', 0.08, 0.1);
        playTone(659, 659, 0.14, 'triangle', 0.09, 0.2);
        playTone(880, 880, 0.26, 'triangle', 0.09, 0.32);
        break;
      case 'gameover':
        playTone(340, 240, 0.16, 'sawtooth', 0.07, 0);
        playTone(240, 130, 0.28, 'sawtooth', 0.07, 0.14);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
