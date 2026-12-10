import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { MusicPlayer } from './music';
import { grumpyMrrow, happyMew, tone } from './synth';

/**
 * Real cat voices: short CC0 recordings of real cats (see CREDITS.md). Each call is cut whole with
 * its natural tail, lightly de-noised, its harsh 3-5 kHz edge softened and its loudness matched,
 * so no voice jumps out. Vite inlines these small files: they work offline and in the single-file
 * build alike.
 */
// only the six voices the game uses (see VOICE below) are bundled and decoded
const SAMPLE_URLS = import.meta.glob('../assets/sfx/{mew03,mrr1,happy1,trill1,sad1,purr1}.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const sampleName = (path: string): string => path.replace(/^.*\//, '').replace(/\.mp3$/, '');

/**
 * One voice per event, always the same recording: players found a different cat on every tap
 * confusing, so the game has one signature meow (the shortest, softest call) and one sound each
 * for a bump, a win, a wake-up and a loss.
 */
export const VOICE = {
  meow: 'mew03',
  bump: 'mrr1',
  happy: 'happy1',
  wake: 'trill1',
  sad: 'sad1',
  purr: 'purr1',
} as const;

/** The synthesised stand-in voice (used only until the recordings are decoded). */
const SYNTH_COAT = 4;

/**
 * Game audio: real cat voices plus soft synthesised UI sounds on one bus, the background music on
 * another, each with its own on/off switch. Until the recordings are decoded the synthesised
 * meows stand in.
 */
class Sfx {
  private samples = new Map<string, AudioBuffer>();
  private loading = false;
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private music: MusicPlayer | null = null;
  enabled = true;
  musicEnabled = true;
  private lastMew = 0;
  /** True once a user gesture has started the audio (and the music). */
  private started = false;
  /** The meow still sounding, faded out when the next one starts so quick escapes don't pile up. */
  private voice: GainNode | null = null;

  /** Called when the app goes to the background, so nothing keeps playing. */
  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    const ctx = this.ctx;
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => {});
  }

  /**
   * Builds the audio graph and decodes the recordings, but plays nothing yet. Called at start-up
   * so the cat voices are ready before the first tap (otherwise the first taps had no real voice).
   */
  preload(): void {
    if (this.ctx) return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    // stay silent until the first tap, as before
    if (this.ctx.state === 'running') void this.ctx.suspend().catch(() => {});
    const master = this.ctx.createGain();
    master.gain.value = 0.8;
    // a gentle compressor keeps overlapping meows from clipping
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.6;
    this.sfxBus.connect(master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.4; // music sits well under the cats
    this.musicBus.connect(master);
    this.music = new MusicPlayer(this.ctx, this.musicBus);
    void this.loadSamples(this.ctx);
  }

  /** Must be called from a user gesture on mobile browsers. */
  unlock(): void {
    this.preload();
    if (!this.ctx) return;
    this.resume();
    if (!this.started) {
      this.started = true;
      if (this.musicEnabled) this.music?.start();
    }
  }

  private async loadSamples(ctx: AudioContext): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    await Promise.all(
      Object.entries(SAMPLE_URLS).map(async ([path, url]) => {
        try {
          const data = await (await fetch(url)).arrayBuffer();
          const buf = await new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(data, res, rej));
          this.samples.set(sampleName(path), buf);
        } catch {
          /* keep the synthesised voice for this one */
        }
      }),
    );
  }

  /**
   * Plays a recording exactly as recorded (no random pitch: the same cat must sound the same).
   * Returns the voice's gain node, or null if the sample isn't decoded yet.
   */
  private play(name: string, t: number, vol: number, rate = 1): GainNode | null {
    const a = this.ready();
    const buf = this.samples.get(name);
    if (!a || !buf) return null;
    const src = a.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = a.ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(a.out);
    src.start(t);
    src.onended = () => g.disconnect();
    return g;
  }

  /** A meow that takes over from the previous one (which fades out in 90 ms). */
  private meow(name: string, vol: number, rate: number): boolean {
    const a = this.ready();
    if (!a) return false;
    const t = a.ctx.currentTime;
    const g = this.play(name, t, vol, rate);
    if (!g) return false;
    const prev = this.voice;
    if (prev) {
      prev.gain.cancelScheduledValues(t);
      prev.gain.setValueAtTime(prev.gain.value, t);
      prev.gain.linearRampToValueAtTime(0, t + 0.09);
    }
    this.voice = g;
    this.lastMew = performance.now();
    return true;
  }

  setMusic(on: boolean): void {
    this.musicEnabled = on;
    if (!this.music) return;
    if (on && this.started) this.music.start();
    else if (!on) this.music.stop();
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.enabled || !this.ctx || !this.sfxBus) return null;
    return { ctx: this.ctx, out: this.sfxBus };
  }

  /** A new level starts (kept for callers; the voice no longer changes between levels). */
  newLevel(): void {
    /* nothing to reset */
  }

  /** A cat is tapped and runs off: the signature meow, every time, right on the tap. */
  escape(): void {
    const a = this.ready();
    if (!a) return;
    if (!this.meow(VOICE.meow, 0.42, 1)) happyMew(a.ctx, a.out, a.ctx.currentTime, SYNTH_COAT, 1);
  }

  /** The cat crosses the board edge: silent, the tap already meowed. */
  leave(_coat: number): void {
    /* one tap, one sound */
  }

  /** A cat runs into another one: a grumpy mrrow and a soft thud. */
  bump(_coat: number): void {
    const a = this.ready();
    if (!a) return;
    const t = a.ctx.currentTime;
    if (this.meow(VOICE.bump, 0.42, 1)) tone(a.ctx, a.out, t, 110, 0.08, 'sine', 0.12, 70);
    else grumpyMrrow(a.ctx, a.out, t, SYNTH_COAT);
  }

  /** A sleepy cat wakes up: a soft "mrrp?" trill. */
  wake(): void {
    const a = this.ready();
    if (!a) return;
    if (!this.meow(VOICE.wake, 0.42, 1)) this.hint();
  }

  /** Home screen and collection cats answering a tap: the same signature meow. */
  mew(_coat: number): void {
    const a = this.ready();
    if (!a) return;
    if (!this.meow(VOICE.meow, 0.42, 1)) happyMew(a.ctx, a.out, a.ctx.currentTime, SYNTH_COAT, 1);
  }

  /** Buttons: a soft wooden tick, not a beep. */
  click(): void {
    const a = this.ready();
    if (a) tone(a.ctx, a.out, a.ctx.currentTime, 740, 0.06, 'sine', 0.18, 520);
  }

  /** Level done: a short chime and a happy cat; a perfect run adds a sparkle and a contented purr. */
  win(perfect = false): void {
    const a = this.ready();
    if (!a) return;
    const t = a.ctx.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => tone(a.ctx, a.out, t + i * 0.09, f, 0.22, 'triangle', 0.24));
    tone(a.ctx, a.out, t + 0.36, 1568, 0.4, 'sine', 0.14);
    if (perfect) {
      [2093, 2637, 3136].forEach((f, i) => tone(a.ctx, a.out, t + 0.5 + i * 0.07, f, 0.25, 'sine', 0.06));
      this.play(VOICE.purr, t + 0.9, 0.45);
    }
    // let the last cat's meow finish before the happy one
    const at = Math.max(t + 0.45, t + 0.75 - (performance.now() - this.lastMew) / 1000);
    if (!this.play(VOICE.happy, at, 0.4)) happyMew(a.ctx, a.out, at, SYNTH_COAT, 1.1);
  }

  /** Out of lives or time, or cornered: two falling notes and a disappointed meow. */
  lose(): void {
    const a = this.ready();
    if (!a) return;
    const t = a.ctx.currentTime;
    [392, 311].forEach((f, i) => tone(a.ctx, a.out, t + i * 0.16, f, 0.3, 'sine', 0.2, f * 0.94));
    this.play(VOICE.sad, t + 0.3, 0.36);
  }

  hint(): void {
    const a = this.ready();
    if (!a) return;
    const t = a.ctx.currentTime;
    tone(a.ctx, a.out, t, 1200, 0.15, 'sine', 0.2, 1600);
    tone(a.ctx, a.out, t + 0.08, 1800, 0.2, 'sine', 0.12, 2400);
  }
}

export const sfx = new Sfx();

export const haptics = { enabled: true };

/** Short haptic tap: native haptics on the phone, the Vibration API in browsers. */
export function vibrate(ms: number): void {
  if (!haptics.enabled) return;
  if (Capacitor.isNativePlatform()) {
    void Haptics.impact({ style: ms >= 40 ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
    return;
  }
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}
