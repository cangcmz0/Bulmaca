import { de } from './locales/de';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { id } from './locales/id';
import { pt } from './locales/pt';
import { ru } from './locales/ru';

const BASE = {
  tr: {
    title: 'Patikaç',
    subtitle: 'Kedileri doğru sırayla kaçır!',
    play: 'Oyna',
    level: 'Seviye',
    daily: 'Günün Bulmacası',
    dailyDone: 'Bugünkü tamam ✓',
    streak: 'gün seri',
    catsLeft: 'kedi kaldı',
    catLeft: 'kedi kaldı',
    hint: 'İpucu',
    winTitle: 'Harika!',
    winDaily: 'Günün bulmacası çözüldü!',
    next: 'Sonraki',
    home: 'Ana sayfa',
    loseTitle: 'Canın bitti',
    loseText: 'Kediler birbirine çarptı. Bir can daha ister misin?',
    watchLife: '📺 Reklam izle, +1 can',
    retry: 'Baştan başla',
    hintTitle: 'İpucu bitti',
    hintText: 'Kısa bir reklam izle ya da mağazadan ipucu al.',
    hintTextFree: 'Reklamsız sürümün hediyesi: bugün {n} kez ücretsiz ipucu alabilirsin.',
    hintTextFreeDone: 'Bugünkü ücretsiz ipuçların bitti. Yıldızla ya da mağazadan ipucu alabilirsin.',
    watchHint: '📺 Reklam izle, +2 ipucu',
    cancel: 'Vazgeç',
    adTest: 'Test reklamı',
    tutorial1: 'Bir kediye dokun: baktığı yöne kaçar.',
    tutorial2: 'Önü kapalıysa çarpar ve can gider. Önce öndekini kaçır!',
    sound: 'Ses',
    easy: 'Kolay',
    hard: 'Zor',
    boss: 'Boss',
    hardBanner: 'Zor Seviye!',
    bossBanner: 'Boss Seviye!',
    bossSub: '2 dalga! Ödül: 2 ipucu + 15 ⭐',
    wave2Banner: '2. Dalga!',
    wave2Sub: 'Boss geri döndü, daha büyük!',
    timedSub: 'Süre sınırlı',
    timeUpTitle: 'Süre bitti',
    timeUpText: 'Kediler hâlâ içeride! Biraz daha süre ister misin?',
    watchTime: '📺 Reklam izle, +30 sn',
    skip: '📺 Reklam izle, seviyeyi geç',
    bossWin: 'Boss yenildi!',
    bossReward: '+2 ipucu ve +15 ⭐ kazandın',
    tripleReward: '📺 Reklam izle, ödülü 3 katla',
    master: 'Usta',
    finalTitle: 'Efsane!',
    finalText: '100.000 bölümün hepsini bitirdin! Usta Modu açıldı, seviyeler sonsuza dek devam ediyor.',
    toMaster: 'Usta Modu',
    newSleepyTitle: 'Yeni: Uykucu Kedi',
    newSleepyText: 'Uyuyan kedinin yönü görünmez. Dokun, uyansın (can gitmez), sonra nereye baktığını gör!',
    newScaredTitle: 'Yeni: Korkak Kedi',
    newScaredText: 'Terleyen kedi korkaktır: baktığı yönün TERSİNE, geri geri kaçar!',
    newSpinTitle: 'Yeni: Fırıldak Kedi',
    newSpinText: 'Herhangi bir kedi kaçınca fırıldak 90° döner. Fırıldak kaçarken de rüzgârı yanındaki kedileri 90° çevirir! Ne zaman kaçıracağını iyi seç.',
    gotIt: 'Anladım!',
    wakeAll: 'Uyandır',
    wakeAllTitle: 'Hepsini uyandır',
    wakeAllText: 'Kısa bir reklam izle, bütün uykucu kediler uyansın.',
    wakeAllTextFree: 'Bütün uykucu kediler uyansın mı?',
    watchWake: '📺 Reklam izle, hepsini uyandır',
    perfect: 'Kusursuz!',
    combo3: 'Süper',
    combo6: 'Muhteşem',
    combo10: 'Efsane',
    mistakesWord: 'hata',
    mistakeWord: 'hata',
    tapCat: 'Kedilere dokun!',
    settings: 'Ayarlar',
    on: 'Açık',
    off: 'Kapalı',
    vibration: 'Titreşim',
    music: 'Müzik',
    privacyOptions: '🛡️ Reklam gizlilik seçenekleri',
    privacyPolicy: '📄 Gizlilik politikası',
    termsOfUse: '📜 Kullanım koşulları',
    close: 'Kapat',
    version: 'Sürüm',
    rateApp: '⭐ Oyunu puanla',
    shareApp: '📤 Arkadaşına gönder',
    shareDialog: 'Patikaç\'ı paylaş',
    shareText: 'Patikaç oynuyorum 🐾 Kedileri doğru sırayla kaçırmaca, çok tatlı bir bulmaca. Ben {n}. bölümdeyim, sen de dene:',
    shareCopied: 'Davet mesajı kopyalandı, istediğin yere yapıştır 📋',
    exitTitle: 'Çıkmak mı istiyorsun?',
    exitText: 'İlerlemen kayıtlı, kediler seni bekliyor olacak 🐾',
    exitStay: 'Oynamaya devam',
    exitLeave: 'Çık',
    shop: 'Mağaza',
    shopNote: 'Satın alımlar Google Play üzerinden güvenle yapılır.',
    restore: 'Satın alımları geri yükle',
    restored: 'Satın alımlar kontrol edildi ✓',
    shopUnavailable: 'Mağaza şu an açılamadı. İnternet bağlantını kontrol edip tekrar dene.',
    prodStarter: '🎁 Reklamsız + 60 💡',
    prodNoAds: '🚫 Reklamsız + 10 💡',
    prodHints: '💡 {n} ipucu',
    badgePopular: 'En popüler',
    badgeBest: 'En avantajlı',
    badgeDeal: '%33 indirim',
    thanks: 'Teşekkürler! 💛',
    noAdsDone: 'Bütün reklamlar kalktı! Reklamlı ödüller artık reklamsız ve ücretsiz.',
    hintsAdded: '+{n} ipucu eklendi 💡',
    buyFailed: 'Satın alma tamamlanamadı, ücret alınmadı.',
    spendHint: '💡 {n} ipucu: {what}',
    spendHint1: '💡 1 ipucu: {what}',
    whatLife: '+1 can',
    whatTime: '+30 sn',
    whatUndo: 'geri al',
    whatSkip: 'seviyeyi geç',
    whatWake: 'hepsini uyandır',
    getHints: '🛒 İpucu al',
    starterTitle: 'Başlangıç Paketi',
    starterText: 'Bütün reklamlar sonsuza dek kalksın, ödüller reklamsız gelsin, üstüne 60 ipucu. Tek seferlik %33 indirim.',
    noThanks: 'Hayır, teşekkürler',
    removeAdsSetting: '🚫 Reklamları kaldır',
    remindScared: '😰 Terleyen kediler TERS yöne, geri geri kaçar!',
    remindSpin: '🌀 Fırıldak her kaçışta döner; kendisi kaçınca yanındakileri de çevirir.',
    remindSleepy: '😴 Uykucu kediye dokun, uyansın ve yönünü göstersin.',
    trappedTitle: 'Kıstırıldın!',
    trappedText: 'Başka hamle kalmadı: son hamlenle fırıldaklar kilitlendi, buradan çıkış yok. Yanlış hamleyi geri al ve başka yerden dene.',
    trappedAdNote: 'Reklam izlersen yanlış hamlen geri alınır ve hatalı kedi işaretlenir.',
    trappedNoteFree: 'Geri alırsan yanlış hamlen silinir ve hatalı kedi işaretlenir.',
    watchUndo: '📺 Reklam izle, yanlış hamleyi geri al',
    wrongMove: '❌ İşaretli kediyi şimdi kaçırma, başka bir hamle dene!',
    adStarting: '📺 Reklam başlıyor…',
    bossIn: "Boss'a {n} seviye",
    bossIn1: "Boss'a 1 seviye",
    bossNext: 'Sıradaki: BOSS!',
    gift: 'Hediye',
    giftReady: 'Günlük hediye hazır',
    giftTomorrow: 'Yarın yine gel',
    giftTitle: 'Günlük hediye!',
    giftText: 'Bugünkü hediyen: 1 ipucu.',
    giftTriple: '📺 Reklam izle, 3 katı al',
    giftTake: 'Sadece 1 al',
    bonusHint: '📺 Reklam izle, +1 ipucu',
    collection: 'Koleksiyon',
    starsWord: 'yıldız',
    tradeTitle: 'Yıldızla ipucu al',
    tradeOne: '💡 +1 · ⭐ {n}',
    tradeFive: '💡 +5 · ⭐ {n}',
    starHint: '⭐ {n} yıldız ver, +1 ipucu',
    catsTitle: 'Kedilerin',
    adoptTitle: 'Bu gizemli kedi seninle gelsin mi?',
    adoptText: 'Bölümlerde ve ana ekranda karşına çıkacak.',
    adopt: '⭐ {n} ile sahiplen',
    adopted: '{name} artık senin! 🎉',
    needStars: '{n} yıldız daha topla',
    setHome: '🏠 Ana ekranda göster',
    onHome: '🏠 Ana ekranda',
    yours: 'Senin',
    rank: 'Rütbe',
    rankNext: 'Sonraki: {name} · ⭐ {n}',
    rankMax: 'En yüksek rütbedesin!',
    newRank: '🎖 Yeni rütbe: {name}',
    statLevels: 'Bölüm',
    statStars: 'Yıldız',
    statCats: 'Kedi',
    statStreak: 'Seri',
    dailyStars: '+{n} ⭐ yıldız kazandın',
    starsHowTo: 'Bölümleri iyi bitirerek yıldız topla. Yıldızları ipucuna ya da yeni kedilere harca.',
    cats: '🐱 Kediler',
    catsNew: 'Yeni kedi alabilirsin!',
    ranking: 'Sıralama',
    rankingBtn: '🏆 Sıralama',
    ladderTitle: 'Rütbe merdiveni',
    youAreHere: 'Sen buradasın',
    rankHowTo: 'Her bölüm 3 yıldıza kadar kazandırır, Günün Bulmacası +10 yıldız. Rütben kazandığın bütün yıldızlara göre belirlenir: yıldız harcamak rütbeni düşürmez.',
    earnStars: 'Yıldız kazan',
    adStars: '📺 Reklam izle, +{n} ⭐',
    adStarsLeft: 'Bugün {n} hak kaldı',
    adStarsDone: 'Bugünlük bu kadar, yarın yine gel',
    starsAdded: '+{n} ⭐ yıldız eklendi',
    bonusStars: '📺 Reklam izle, +{n} ⭐',
    buyPending: 'Ödeme bekleniyor. Tamamlanınca otomatik eklenecek.',
    noAdNow: 'Şu an reklam yok, biraz sonra tekrar dene.',
    back: 'Geri',
  },
  en: {
    title: 'Patikaç',
    subtitle: 'Let the cats out in the right order!',
    play: 'Play',
    level: 'Level',
    daily: 'Daily Puzzle',
    dailyDone: 'Done for today ✓',
    streak: 'day streak',
    catsLeft: 'cats left',
    catLeft: 'cat left',
    hint: 'Hint',
    winTitle: 'Purrfect!',
    winDaily: 'Daily puzzle solved!',
    next: 'Next',
    home: 'Home',
    loseTitle: 'Out of lives',
    loseText: 'The cats bumped into each other. Want one more life?',
    watchLife: '📺 Watch ad, +1 life',
    retry: 'Restart',
    hintTitle: 'No hints left',
    hintText: 'Watch a short ad, or get hints in the shop.',
    hintTextFree: 'A No Ads perk: take free hints, {n} more times today.',
    hintTextFreeDone: "Today's free hints are used up. Get hints with stars or in the shop.",
    watchHint: '📺 Watch ad, +2 hints',
    cancel: 'Cancel',
    adTest: 'Test ad',
    tutorial1: 'Tap a cat: it runs the way it faces.',
    tutorial2: 'If the way is blocked it bumps and you lose a life. Free the front cat first!',
    sound: 'Sound',
    easy: 'Easy',
    hard: 'Hard',
    boss: 'Boss',
    hardBanner: 'Hard Level!',
    bossBanner: 'Boss Level!',
    bossSub: '2 waves! Prize: 2 hints + 15 ⭐',
    wave2Banner: 'Wave 2!',
    wave2Sub: 'The boss is back, bigger!',
    timedSub: 'Against the clock',
    timeUpTitle: "Time's up",
    timeUpText: 'The cats are still inside! Want a little more time?',
    watchTime: '📺 Watch ad, +30 sec',
    skip: '📺 Watch ad, skip level',
    bossWin: 'Boss beaten!',
    bossReward: '+2 hints and +15 ⭐ earned',
    tripleReward: '📺 Watch ad, triple it',
    master: 'Master',
    finalTitle: 'Legendary!',
    finalText: 'You beat all 100,000 levels! Master Mode unlocked: levels go on forever.',
    toMaster: 'Master Mode',
    newSleepyTitle: 'New: Sleepy Cat',
    newSleepyText: "A sleeping cat hides which way it faces. Tap to wake it (no life lost), then see where it's looking!",
    newScaredTitle: 'New: Scaredy Cat',
    newScaredText: 'The sweating cat is a scaredy cat: it runs BACKWARDS, away from where it looks!',
    newSpinTitle: 'New: Spinner Cat',
    newSpinText: 'The spinner turns 90° every time any cat escapes. And when it escapes, its whirl turns the cats right next to it 90° too! Pick the right moment.',
    gotIt: 'Got it!',
    wakeAll: 'Wake',
    wakeAllTitle: 'Wake them all',
    wakeAllText: 'Watch a short ad to wake every sleepy cat.',
    wakeAllTextFree: 'Wake every sleepy cat?',
    watchWake: '📺 Watch ad, wake all',
    perfect: 'Flawless!',
    combo3: 'Great',
    combo6: 'Amazing',
    combo10: 'Legendary',
    mistakesWord: 'mistakes',
    mistakeWord: 'mistake',
    tapCat: 'Tap the cats!',
    settings: 'Settings',
    on: 'On',
    off: 'Off',
    vibration: 'Vibration',
    music: 'Music',
    privacyOptions: '🛡️ Ad privacy options',
    privacyPolicy: '📄 Privacy policy',
    termsOfUse: '📜 Terms of use',
    close: 'Close',
    version: 'Version',
    rateApp: '⭐ Rate the game',
    shareApp: '📤 Share with a friend',
    shareDialog: 'Share Patikaç',
    shareText: 'I\'m playing Patikaç 🐾 Get the cats out in the right order, a cute little puzzle. I\'m on level {n}, give it a try:',
    shareCopied: 'Invite message copied, paste it anywhere 📋',
    exitTitle: 'Leave the game?',
    exitText: 'Your progress is saved, the cats will be waiting 🐾',
    exitStay: 'Keep playing',
    exitLeave: 'Exit',
    shop: 'Shop',
    shopNote: 'Purchases are handled securely by Google Play.',
    restore: 'Restore purchases',
    restored: 'Purchases checked ✓',
    shopUnavailable: 'The shop is unavailable right now. Check your connection and try again.',
    prodStarter: '🎁 No ads + 60 💡',
    prodNoAds: '🚫 No ads + 10 💡',
    prodHints: '💡 {n} hints',
    badgePopular: 'Most popular',
    badgeBest: 'Best value',
    badgeDeal: '33% off',
    thanks: 'Thank you! 💛',
    noAdsDone: 'All ads are gone! Ad rewards are now free, with no ads.',
    hintsAdded: '+{n} hints added 💡',
    buyFailed: 'The purchase did not go through. You were not charged.',
    spendHint: '💡 {n} hints: {what}',
    spendHint1: '💡 1 hint: {what}',
    whatLife: '+1 life',
    whatTime: '+30 sec',
    whatUndo: 'undo',
    whatSkip: 'skip level',
    whatWake: 'wake all',
    getHints: '🛒 Get hints',
    starterTitle: 'Starter Pack',
    starterText: 'Remove every ad forever, get rewards without ads, plus 60 hints. One-time 33% off.',
    noThanks: 'No thanks',
    removeAdsSetting: '🚫 Remove ads',
    remindScared: '😰 Sweating cats run BACKWARDS, away from where they look!',
    remindSpin: '🌀 Spinners turn on every escape; when one leaves, it turns its neighbours too.',
    remindSleepy: '😴 Tap a sleepy cat to wake it and see its direction.',
    trappedTitle: 'Cornered!',
    trappedText: 'No moves left: your last move locked the spinners, there is no way out from here. Undo the wrong move and try somewhere else.',
    trappedAdNote: 'Watch an ad to undo your wrong move; the culprit cat gets marked.',
    trappedNoteFree: 'Undo removes your wrong move; the culprit cat gets marked.',
    watchUndo: '📺 Watch ad, undo wrong move',
    wrongMove: "❌ Don't free the marked cat yet, try another move!",
    adStarting: '📺 Ad starting…',
    bossIn: 'Boss in {n} levels',
    bossIn1: 'Boss in 1 level',
    bossNext: 'Next up: BOSS!',
    gift: 'Gift',
    giftReady: 'Daily gift ready',
    giftTomorrow: 'Come back tomorrow',
    giftTitle: 'Daily gift!',
    giftText: "Today's gift: 1 hint.",
    giftTriple: '📺 Watch ad, triple it',
    giftTake: 'Just take 1',
    bonusHint: '📺 Watch ad, +1 hint',
    collection: 'Collection',
    starsWord: 'stars',
    tradeTitle: 'Trade stars for hints',
    tradeOne: '💡 +1 · ⭐ {n}',
    tradeFive: '💡 +5 · ⭐ {n}',
    starHint: '⭐ Spend {n} stars, +1 hint',
    catsTitle: 'Your cats',
    adoptTitle: 'Adopt this mystery cat?',
    adoptText: 'They will turn up in levels and on the home screen.',
    adopt: 'Adopt for ⭐ {n}',
    adopted: '{name} is yours! 🎉',
    needStars: '{n} more stars to go',
    setHome: '🏠 Show on home screen',
    onHome: '🏠 On home screen',
    yours: 'Yours',
    rank: 'Rank',
    rankNext: 'Next: {name} · ⭐ {n}',
    rankMax: "You've reached the top rank!",
    newRank: '🎖 New rank: {name}',
    statLevels: 'Levels',
    statStars: 'Stars',
    statCats: 'Cats',
    statStreak: 'Streak',
    dailyStars: '+{n} ⭐ stars earned',
    starsHowTo: 'Earn stars by finishing levels well. Spend them on hints or new cats.',
    cats: '🐱 Cats',
    catsNew: 'A new cat awaits!',
    ranking: 'Ranking',
    rankingBtn: '🏆 Ranking',
    ladderTitle: 'Rank ladder',
    youAreHere: 'You are here',
    rankHowTo: 'Every level earns up to 3 stars and the Daily Puzzle +10. Your rank counts every star you have earned, so spending stars never lowers it.',
    earnStars: 'Earn stars',
    adStars: '📺 Watch ad, +{n} ⭐',
    adStarsLeft: '{n} left today',
    adStarsDone: "That's all for today, come back tomorrow",
    starsAdded: '+{n} ⭐ stars added',
    bonusStars: '📺 Watch ad, +{n} ⭐',
    buyPending: 'Payment pending. It will be added automatically once it completes.',
    noAdNow: 'No ad available right now. Try again in a moment.',
    back: 'Back',
  },
} as const;

export type Key = keyof (typeof BASE)['tr'];

/** Every language the game speaks. Turkish is the default, English the fallback for anything else. */
export const LANGS = ['tr', 'en', 'es', 'pt', 'de', 'fr', 'ru', 'id'] as const;
export type Lang = (typeof LANGS)[number];

/** Words that change with a count, for languages where "1 x / n xs" is not enough. */
export type CountWord = 'cat' | 'mistake' | 'day';

/** One translation: every UI string, the "watch an ad" start of the ad offers, rank titles and cat names. */
export interface Locale {
  strings: Record<Key, string>;
  adPrefix: string;
  /** Rank titles, in RANKS order. */
  ranks: string[];
  /** Collection cat names by cat id. */
  cats: Record<string, string>;
  /** Plural forms by Intl.PluralRules category ("one", "few", "many", "other"). */
  forms?: Partial<Record<CountWord, Partial<Record<Intl.LDMLPluralRule, string>>>>;
}

const LOCALES: Record<Exclude<Lang, 'tr' | 'en'>, Locale> = { es, pt, de, fr, ru, id };

const STRINGS: Record<Lang, Record<Key, string>> = {
  tr: BASE.tr,
  en: BASE.en,
  es: es.strings,
  pt: pt.strings,
  de: de.strings,
  fr: fr.strings,
  ru: ru.strings,
  id: id.strings,
};

/** The BCP 47 locale used for numbers and letter case. */
export const LOCALE_TAG: Record<Lang, string> = {
  tr: 'tr-TR', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', ru: 'ru-RU', id: 'id-ID',
};

/** Picks the language from ?lang= (for testing), else the device language, else English. */
export function pickLang(forced: string | null, device: readonly string[]): Lang {
  const known = (code: string | null | undefined): Lang | null => {
    const base = (code ?? '').toLowerCase().split(/[-_]/)[0];
    if (base === 'in') return 'id'; // old Android code for Indonesian
    return (LANGS as readonly string[]).includes(base) ? (base as Lang) : null;
  };
  return known(forced) ?? device.map(known).find((l): l is Lang => l !== null) ?? 'en';
}

const lang: Lang = (() => {
  try {
    const device = navigator.languages?.length ? navigator.languages : [navigator.language];
    return pickLang(new URLSearchParams(location.search).get('lang'), device);
  } catch {
    return 'en';
  }
})();

export function t(key: Key): string {
  return STRINGS[lang][key];
}

export const LANG: Lang = lang;

/** Every string of one language (for tests and tools). */
export function stringsOf(l: Lang): Readonly<Record<Key, string>> {
  return STRINGS[l];
}

/** A number written the local way (100.000 / 100,000 / 100 000). */
export function fmtNum(n: number, l: Lang = lang): string {
  return n.toLocaleString(LOCALE_TAG[l]);
}

const COUNT_KEYS: Record<CountWord, [Key, Key]> = {
  cat: ['catLeft', 'catsLeft'],
  mistake: ['mistakeWord', 'mistakesWord'],
  day: ['streak', 'streak'],
};

/** The word that goes after a count: "1 cat left", "3 cats left", "3 котика осталось". */
export function countWord(n: number, word: CountWord, l: Lang = lang): string {
  const forms = l === 'tr' || l === 'en' ? undefined : LOCALES[l].forms?.[word];
  if (forms) {
    const rule = new Intl.PluralRules(LOCALE_TAG[l]).select(n);
    const form = forms[rule] ?? forms.other;
    if (form) return form;
  }
  const [one, many] = COUNT_KEYS[word];
  return STRINGS[l][n === 1 ? one : many];
}

/** A name given in Turkish and English, in the player's language (other languages come from the locale). */
export function localName(kind: 'cats' | 'ranks', key: string | number, base: { tr: string; en: string }, l: Lang = lang): string {
  if (l === 'tr' || l === 'en') return base[l];
  const loc = LOCALES[l];
  const name = kind === 'cats' ? loc.cats[key as string] : loc.ranks[key as number];
  return name ?? base.en;
}

/** The "watch an ad" start of every rewarded offer's label, per language. */
export const AD_PREFIX: Record<Lang, string> = {
  tr: '📺 Reklam izle, ',
  en: '📺 Watch ad, ',
  es: es.adPrefix,
  pt: pt.adPrefix,
  de: de.adPrefix,
  fr: fr.adPrefix,
  ru: ru.adPrefix,
  id: id.adPrefix,
};

/** Labels of the offers that play a rewarded ad. */
export const AD_OFFERS = [
  'watchLife', 'watchHint', 'watchTime', 'skip', 'tripleReward', 'watchWake', 'watchUndo', 'giftTriple',
  'bonusHint', 'adStars', 'bonusStars',
] as const satisfies readonly Key[];

/**
 * An ad offer's label. With Remove Ads there is no ad: the reward comes straight away, so the
 * "📺 Watch ad," part becomes a gift: "📺 Watch ad, +1 life" → "🎁 +1 life".
 */
export function offerLabel(key: (typeof AD_OFFERS)[number], noAds: boolean, l: Lang = lang): string {
  const text: string = STRINGS[l][key];
  if (!noAds || !text.startsWith(AD_PREFIX[l])) return text;
  const rest = text.slice(AD_PREFIX[l].length);
  return '🎁 ' + rest.charAt(0).toLocaleUpperCase(LOCALE_TAG[l]) + rest.slice(1);
}
