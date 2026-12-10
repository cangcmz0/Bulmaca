import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { MusicPlayer } from './music';
import { bell, grumpyMrrow, happyMew, tone } from './synth';
import { midiHz, TapTune } from './tune';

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
 * One cat voice per event, always the same recording (a different cat on every tap was
 * confusing). Escaping cats don't meow at all: each one plays the next note of a tune (tune.ts).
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
  /** The tap tunes go through a soft echo so the notes ring like a music box. */
  private tuneBus: GainNode | null = null;
  private tune = new TapTune();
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
    this.tuneBus = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4200;
    const echo = this.ctx.createDelay(1);
    echo.delayTime.value = 0.24;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.22;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.22;
    this.tuneBus.connect(lp).connect(this.sfxBus);
    lp.connect(echo);
    echo.connect(fb).connect(echo);
    echo.connect(wet).connect(this.sfxBus);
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

  /** A new level starts its own tune from the first note. */
  newLevel(level = 1): void {
    this.tune.reset(level);
  }

  /**
   * A cat is tapped and runs off: the next note of the level's tune, right on the tap, with a soft
   * bass note every four. Clearing a level plays a little song.
   */
  escape(): void {
    const a = this.ready();
    if (!a || !this.tuneBus) return;
    const t = a.ctx.currentTime;
    const n = this.tune.next();
    bell(a.ctx, this.tuneBus, t, midiHz(n.note), 0.3);
    if (n.bass !== null) {
      tone(a.ctx, this.tuneBus, t, midiHz(n.bass), 1.1, 'sine', 0.16);
      tone(a.ctx, this.tuneBus, t, midiHz(n.bass + 12), 0.7, 'triangle', 0.05);
    }
    // the end of a tune: a light echo of its last note an octave up
    if (n.last) bell(a.ctx, this.tuneBus, t + 0.14, midiHz(n.note + 12), 0.12, 0.9);
  }

  /** The cat crosses the board edge: silent, the tap already played its note. */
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

  /**
   * Level done: the tune resolves with an F major arpeggio (the home chord) and a happy cat; a
   * perfect run adds a sparkle and a contented purr.
   */
  win(perfect = false): void {
    const a = this.ready();
    if (!a) return;
    const t = a.ctx.currentTime;
    const bus = this.tuneBus ?? a.out;
    [77, 81, 84, 89].forEach((m, i) => bell(a.ctx, bus, t + i * 0.1, midiHz(m), i === 3 ? 0.26 : 0.2, 1.1));
    tone(a.ctx, bus, t, midiHz(53), 1.4, 'sine', 0.16);
    if (perfect) {
      [93, 96, 101].forEach((m, i) => bell(a.ctx, bus, t + 0.5 + i * 0.07, midiHz(m), 0.06, 0.5));
      this.play(VOICE.purr, t + 0.9, 0.45);
    }
    // the happy meow comes in after the arpeggio (and after a bump's grumble, if one is still sounding)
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
