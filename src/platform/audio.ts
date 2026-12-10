import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { MusicPlayer } from './music';
import { grumpyMrrow, happyMew, pluck, swish, tone } from './synth';

/**
 * Real cat voices: short CC0 recordings of real cats (see CREDITS.md). Each call is cut whole with
 * its natural tail, lightly de-noised, its harsh 3-5 kHz edge softened and its loudness matched,
 * so no voice jumps out. Vite inlines these small files: they work offline and in the single-file
 * build alike.
 */
const SAMPLE_URLS = import.meta.glob('../assets/sfx/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const sampleName = (path: string): string => path.replace(/^.*\//, '').replace(/\.mp3$/, '');

export const GRUMPY = ['mrr1', 'mrr2', 'mrr3'];
export const HAPPY = ['happy1', 'happy2'];
/** Each coat (see COATS in render/cat.ts) has its own two voices, so a cat sounds like itself. */
export const COAT_MEWS: string[][] = [
  ['mew01', 'mew08'], // ginger: warm, a bit deeper
  ['mew07', 'mew10'], // grey tabby
  ['mew05', 'mew02'], // siamese: high and chatty
  ['mew09', 'mew01'], // black: the lowest voices
  ['mew04', 'mew03'], // white
  ['mew06', 'mew02'], // calico: kitten-like
];

const pick = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

/** Major pentatonic steps (semitones): a run of escapes climbs a little tune that never clashes. */
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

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
  private combo = 0;
  private lastPop = 0;
  private lastMew = 0;
  /** The meow still sounding, faded out when the next one starts so quick escapes don't pile up. */
  private voice: GainNode | null = null;
  /** Alternates each coat between its two voices. */
  private turn = [0, 0, 0, 0, 0, 0];
  /**
   * Not every cat meows: a level of 40 cats meowing 40 times is tiring. Escapes play a soft note
   * and only every third or fourth cat (plus combo milestones) speaks up.
   */
  private sinceMew = 0;
  private mewGap = 3;

  /** Called when the app goes to the background, so nothing keeps playing. */
  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** Must be called from a user gesture on mobile browsers. */
  unlock(): void {
    if (this.ctx) {
      this.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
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
    if (this.musicEnabled) this.music.start();
    void this.loadSamples(this.ctx);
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
   * Plays a recording: a small random pitch/speed change (about ±3%) keeps repeats from sounding
   * canned. Returns the voice's gain node, or null if the sample isn't decoded yet.
   */
  private play(name: string, t: number, vol: number, rate = 1): GainNode | null {
    const a = this.ready();
    const buf = this.samples.get(name);
    if (!a || !buf) return null;
    const src = a.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate * (0.97 + Math.random() * 0.06);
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
    return true;
  }

  private coatVoice(coat: number): string {
    const c = ((coat % COAT_MEWS.length) + COAT_MEWS.length) % COAT_MEWS.length;
    this.turn[c] ^= 1;
    return COAT_MEWS[c][this.turn[c]];
  }

  setMusic(on: boolean): void {
    this.musicEnabled = on;
    if (!this.music) return;
    if (on) this.music.start();
    else this.music.stop();
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.enabled || !this.ctx || !this.sfxBus) return null;
    return { ctx: this.ctx, out: this.sfxBus };
  }

  /** A new level: its first escaping cat says hello. */
  newLevel(): void {
    this.sinceMew = this.mewGap;
    this.combo = 0;
  }

  /** A cat is tapped and starts to run: a very light swish. */
  escape(): void {
    const a = this.ready();
    if (!a) return;
    const now = performance.now();
    this.combo = now - this.lastPop < 900 ? Math.min(this.combo + 1, 10) : 0;
    this.lastPop = now;
    swish(a.ctx, a.out, a.ctx.currentTime, 0.045);
  }

  /**
   * The cat crosses the board edge: a soft kalimba note that climbs with a combo, and now and then
   * a meow in the cat's own voice.
   */
  leave(coat: number): void {
    const a = this.ready();
    if (!a) return;
    const t = a.ctx.currentTime;
    const step = PENTA[Math.min(this.combo, PENTA.length - 1)];
    pluck(a.ctx, a.out, t, 523.25 * Math.pow(2, step / 12), 0.13, 0.45);
    this.sinceMew++;
    const milestone = this.combo > 0 && this.combo % 4 === 0;
    const now = performance.now();
    if ((this.sinceMew < this.mewGap && !milestone) || now - this.lastMew < 400) return;
    this.lastMew = now;
    this.sinceMew = 0;
    this.mewGap = 3 + Math.floor(Math.random() * 2);
    const rate = 1 + this.combo * 0.012;
    if (!this.meow(this.coatVoice(coat), 0.32, rate)) happyMew(a.ctx, a.out, t, coat, rate);
  }

  /** A cat runs into another one: a grumpy mrrow and a soft thud. */
  bump(coat: number): void {
    const a = this.ready();
    if (!a) return;
    const t = a.ctx.currentTime;
    if (this.meow(pick(GRUMPY), 0.34, 0.98)) tone(a.ctx, a.out, t, 110, 0.08, 'sine', 0.12, 70);
    else grumpyMrrow(a.ctx, a.out, t, coat);
  }

  /** A sleepy cat wakes up: a soft "mrrp?" trill. */
  wake(): void {
    const a = this.ready();
    if (!a) return;
    if (!this.meow('trill1', 0.42, 1)) this.hint();
  }

  /** Home screen cats answering a tap. */
  mew(coat: number): void {
    const a = this.ready();
    if (!a) return;
    if (!this.meow(this.coatVoice(coat), 0.4, 1.02)) happyMew(a.ctx, a.out, a.ctx.currentTime, coat, 1.05);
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
      this.play('purr1', t + 0.9, 0.45);
    }
    // let the last cat's own meow finish before the happy one
    const at = Math.max(t + 0.45, t + 0.75 - (performance.now() - this.lastMew) / 1000);
    if (!this.play(pick(HAPPY), at, 0.38, 1.02)) happyMew(a.ctx, a.out, at, 4, 1.1);
  }

  /** Out of lives or time, or cornered: two falling notes and a disappointed meow. */
  lose(): void {
    const a = this.ready();
    if (!a) return;
    const t = a.ctx.currentTime;
    [392, 311].forEach((f, i) => tone(a.ctx, a.out, t + i * 0.16, f, 0.3, 'sine', 0.2, f * 0.94));
    this.play('sad1', t + 0.3, 0.32, 1);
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
