import { describe, expect, it } from 'vitest';
import { AD_OFFERS, AD_PREFIX, countWord, fmtNum, Key, LANGS, localName, offerLabel, pickLang, stringsOf } from './i18n';
import { COLLECTION } from './platform/collection';
import { RANKS } from './platform/rank';
import { de } from './locales/de';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { id } from './locales/id';
import { pt } from './locales/pt';
import { ru } from './locales/ru';

const LOCALES = { es, pt, de, fr, ru, id };
const placeholders = (s: string): string[] => (s.match(/\{\w+\}/g) ?? []).sort();

describe('translations', () => {
  it('picks the device language, ?lang= first, English for anything unknown', () => {
    expect(pickLang(null, ['tr-TR'])).toBe('tr');
    expect(pickLang(null, ['pt-BR', 'en'])).toBe('pt');
    expect(pickLang(null, ['ja-JP', 'de-AT'])).toBe('de');
    expect(pickLang(null, ['in-ID'])).toBe('id');
    expect(pickLang(null, ['ja-JP'])).toBe('en');
    expect(pickLang('ru', ['tr-TR'])).toBe('ru');
    expect(pickLang('xx', ['es-MX'])).toBe('es');
  });

  it('gives every language the same {placeholders} as English, and no empty text', () => {
    const en = stringsOf('en');
    for (const l of LANGS) {
      for (const [key, text] of Object.entries(stringsOf(l))) {
        expect(text.trim(), `${l}.${key}`).not.toBe('');
        expect(placeholders(text), `${l}.${key}`).toEqual(placeholders(en[key as Key]));
      }
    }
  });

  it('starts every ad offer with its language\'s "watch an ad" words', () => {
    for (const l of LANGS) for (const k of AD_OFFERS) expect(offerLabel(k, false, l).startsWith(AD_PREFIX[l]), `${l}.${k}`).toBe(true);
  });

  it('names every collection cat and every rank in every language', () => {
    for (const [lang, loc] of Object.entries(LOCALES)) {
      expect(loc.ranks, lang).toHaveLength(RANKS.length);
      for (const c of COLLECTION) expect(loc.cats[c.id], `${lang}: ${c.id}`).toBeTruthy();
      expect(Object.keys(loc.cats).sort(), lang).toEqual(COLLECTION.map((c) => c.id).sort());
    }
    expect(localName('cats', 'tarcin', COLLECTION[0].name, 'de')).toBe('Zimt');
    expect(localName('ranks', 0, RANKS[0].name, 'tr')).toBe('Yavru Pati');
  });

  it('uses the right Russian plural after a number', () => {
    expect(countWord(1, 'cat', 'ru')).toBe('котик');
    expect(countWord(3, 'cat', 'ru')).toBe('котика');
    expect(countWord(5, 'cat', 'ru')).toBe('котиков');
    expect(countWord(21, 'mistake', 'ru')).toBe('ошибка');
    expect(countWord(1, 'day', 'es')).toBe('día seguido');
    expect(countWord(7, 'day', 'es')).toBe('días seguidos');
    expect(countWord(1, 'cat', 'en')).toBe('cat left');
    expect(countWord(2, 'cat', 'en')).toBe('cats left');
  });

  it('writes numbers the local way', () => {
    expect(fmtNum(100000, 'tr')).toBe('100.000');
    expect(fmtNum(100000, 'en')).toBe('100,000');
    expect(fmtNum(100000, 'de')).toBe('100.000');
  });
});

