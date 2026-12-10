import { describe, expect, it } from 'vitest';
import { sanitize, todayKey, yesterdayKey } from './storage';

describe('save data', () => {
  it('keeps good fields and replaces broken ones with defaults', () => {
    const d = sanitize({ level: 42, stars: null, hints: '5', seenKinds: null, reminders: null, owned: ['van', 3], dailyDone: '2026-12-01' });
    expect(d.level).toBe(42);
    expect(d.stars).toEqual({});
    expect(d.hints).toBe(3);
    expect(d.seenKinds).toEqual([]);
    expect(d.reminders).toEqual({});
    expect(d.owned).toEqual(['van']);
    expect(d.dailyDone).toBe('2026-12-01');
  });

  it('never starts below level 1 or with impossible numbers', () => {
    expect(sanitize({ level: '5' }).level).toBe(1);
    expect(sanitize({ level: 0 }).level).toBe(1);
    expect(sanitize({ level: -3 }).level).toBe(1);
    expect(sanitize({ level: Infinity }).level).toBe(1);
    expect(sanitize({ stars: { 1: 3, 2: 99, 3: 'x' } }).stars).toEqual({ 1: 3, 2: 3 });
    expect(sanitize({ hints: -4 }).hints).toBe(0);
  });

  it('survives anything that is not a save object', () => {
    for (const raw of [null, [], 'text', 12, true]) expect(sanitize(raw).level).toBe(1);
  });

  it('day keys follow the local calendar', () => {
    expect(todayKey(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01');
    expect(yesterdayKey(new Date(2026, 0, 1, 0, 30))).toBe('2025-12-31');
    expect(yesterdayKey(new Date(2026, 2, 1, 23, 50))).toBe('2026-02-28');
  });
});
