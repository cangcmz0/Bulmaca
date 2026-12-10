import { describe, expect, it } from 'vitest';
import { BASS, PENTATONIC, TapTune, TUNES } from './tune';

describe('tap tunes', () => {
  it('stay in F major pentatonic, so taps never clash with the music', () => {
    for (const m of [...TUNES.flat(), ...BASS]) expect(PENTATONIC.has(m % 12)).toBe(true);
  });

  it('come in whole groups of four and end on the home note F', () => {
    for (const t of TUNES) {
      expect(t.length % 4).toBe(0);
      expect(t[t.length - 1] % 12).toBe(5);
    }
  });

  it('play one note per cat, with a bass note every four, then move on to the next tune', () => {
    const tt = new TapTune();
    tt.reset(1);
    const notes = TUNES[0].map(() => tt.next());
    expect(notes.map((n) => n.note)).toEqual(TUNES[0]);
    expect(notes.filter((n) => n.bass !== null).length).toBe(TUNES[0].length / 4);
    expect(notes[notes.length - 1].last).toBe(true);
    expect(tt.next().note).toBe(TUNES[1][0]);
  });

  it('give each level its own tune, the same every time', () => {
    const a = new TapTune();
    const b = new TapTune();
    a.reset(3);
    b.reset(3);
    expect(a.next()).toEqual(b.next());
    a.reset(3);
    expect(a.next().note).toBe(TUNES[2][0]);
    a.reset(-1); // daily puzzle
    expect(a.next().note).toBe(TUNES[0][0]);
  });
});
