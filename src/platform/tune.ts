/**
 * Every escaping cat plays the next note of a little tune, so clearing a level plays a song.
 * The tunes are original, written in F major pentatonic (F G A C D), the key of the background
 * music, so a tap never clashes with whatever the music is playing. A soft bass note marks the
 * start of every group of four (F – D – G – C).
 */
export const PENTATONIC = new Set([0, 2, 5, 7, 9]); // pitch classes C D F G A

export const TUNES: number[][] = [
  // "Patika": climbs up and settles back home
  [69, 72, 74, 72, 69, 67, 65, 67, 69, 72, 74, 77, 74, 72, 69, 72,
   69, 72, 74, 79, 77, 74, 72, 74, 72, 69, 67, 69, 65, 67, 69, 65],
  // bouncy, rising leaps
  [65, 69, 72, 69, 67, 72, 74, 72, 69, 74, 77, 74, 72, 69, 67, 72,
   65, 69, 72, 77, 79, 77, 74, 72, 74, 72, 69, 67, 69, 67, 65, 65],
  // high, like a music box
  [77, 74, 72, 74, 77, 79, 81, 79, 77, 74, 72, 69, 72, 74, 72, 67,
   77, 74, 72, 74, 77, 79, 81, 84, 81, 79, 77, 74, 72, 74, 77, 77],
  // gentle steps
  [72, 74, 72, 69, 67, 69, 72, 69, 74, 77, 74, 72, 69, 72, 67, 65,
   67, 69, 72, 74, 72, 69, 67, 69, 72, 74, 77, 74, 72, 67, 69, 65],
  // call and answer
  [65, 65, 69, 72, 74, 72, 69, 72, 67, 67, 72, 74, 77, 74, 72, 74,
   69, 69, 72, 77, 79, 77, 74, 77, 74, 72, 69, 67, 65, 69, 72, 77],
  // swaying
  [72, 77, 74, 72, 69, 72, 67, 69, 65, 69, 72, 74, 72, 69, 67, 72,
   74, 79, 77, 74, 72, 74, 69, 72, 67, 69, 72, 69, 67, 65, 67, 65],
];

/** Bass under the first note of each group of four: F – D – G – C (I – vi – ii – V). */
export const BASS = [53, 50, 55, 48];

export interface TuneNote {
  /** MIDI note of the melody. */
  note: number;
  /** MIDI note of the bass, on the first note of each group of four. */
  bass: number | null;
  /** True on the last note of a tune. */
  last: boolean;
}

export const midiHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

export class TapTune {
  private tune = 0;
  private pos = 0;

  /** A new level starts its own tune from the top (the daily puzzle and level 1 share one). */
  reset(level: number): void {
    const n = Math.max(0, Math.floor(level) - 1);
    this.tune = n % TUNES.length;
    this.pos = 0;
  }

  /** The note for the next escaping cat; after the last note the next tune begins. */
  next(): TuneNote {
    const t = TUNES[this.tune];
    const note = t[this.pos];
    const bass = this.pos % 4 === 0 ? BASS[(this.pos / 4) % BASS.length] : null;
    this.pos++;
    const last = this.pos >= t.length;
    if (last) {
      this.pos = 0;
      this.tune = (this.tune + 1) % TUNES.length;
    }
    return { note, bass, last };
  }
}
