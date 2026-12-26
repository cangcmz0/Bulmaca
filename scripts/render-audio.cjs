// Renders game audio offline (the game's own music code and cat recordings) to WAV files.
// Needs `npx vite --port 5173`. Usage: node scripts/render-audio.cjs <kind> <seconds> <out.wav> [seed]
//   kind: music | meows | soundtrack (music with the game's tap tune and events, see [events])
const { chromium } = require('playwright');
const fs = require('fs');

function wav(chL, chR, rate) {
  const n = chL.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-1, Math.min(1, chL[i])) * 32767 | 0, 44 + i * 4);
    buf.writeInt16LE(Math.max(-1, Math.min(1, chR[i])) * 32767 | 0, 46 + i * 4);
  }
  return buf;
}

(async () => {
  const [kind = 'music', secs = '30', out = 'out.wav', events = ''] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('http://localhost:5173/');
  const res = await p.evaluate(async ({ kind, secs, events }) => {
    const { MusicComposer } = await import('/src/platform/music.ts');
    const { tone, bell } = await import('/src/platform/synth.ts');
    const { VOICE } = await import('/src/platform/audio.ts');
    const { TapTune, midiHz } = await import('/src/platform/tune.ts');
    const rate = 44100, len = Math.ceil(+secs * rate);
    const ctx = new OfflineAudioContext(2, len, rate);
    const spoken = events.split(',').map((e) => e.split(':')).filter((e) => e[1] === 'v').map(([t, , d]) => [+t, +t + +d]);
    // the same real cat recordings the game plays (src/assets/sfx, see CREDITS.md)
    const S = {};
    const names = [...new Set(Object.values(VOICE))];
    await Promise.all(names.map(async (n) => { S[n] = await ctx.decodeAudioData(await (await fetch(`/src/assets/sfx/${n}.mp3`)).arrayBuffer()); }));
    const play = (n, t, vol, r = 1) => {
      const s = ctx.createBufferSource(); s.buffer = S[n]; s.playbackRate.value = r;
      const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(t);
    };
    const grumpy = (t) => { play(VOICE.bump, t, 0.42); tone(ctx, sfxBus, t, 110, 0.08, 'sine', 0.12, 70); };
    // the tap tune, as Sfx.escape() plays it
    const tune = new TapTune();
    tune.reset(1);
    const tap = (t) => {
      const n = tune.next();
      bell(ctx, tuneBus, t, midiHz(n.note), 0.3);
      if (n.bass !== null) { tone(ctx, tuneBus, t, midiHz(n.bass), 1.1, 'sine', 0.16); tone(ctx, tuneBus, t, midiHz(n.bass + 12), 0.7, 'triangle', 0.05); }
      if (n.last) bell(ctx, tuneBus, t + 0.14, midiHz(n.note + 12), 0.12, 0.9);
    };
    const win = (t) => {
      [77, 81, 84, 89].forEach((m, i) => bell(ctx, tuneBus, t + i * 0.1, midiHz(m), i === 3 ? 0.26 : 0.2, 1.1));
      tone(ctx, tuneBus, t, midiHz(53), 1.4, 'sine', 0.16);
      play(VOICE.happy, t + 0.75, 0.4);
    };
    const master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    // game sound steps back while somebody speaks ("t:v:seconds")
    const duck = ctx.createGain(); master.connect(comp).connect(duck).connect(ctx.destination);
    for (const [a, z] of spoken) { duck.gain.setTargetAtTime(0.42, Math.max(0, a - 0.05), 0.05); duck.gain.setTargetAtTime(1, z - 0.05, 0.12); }
    const musicBus = ctx.createGain(); musicBus.gain.value = kind === 'meows' ? 0 : 0.4; musicBus.connect(master);
    const sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6; sfxBus.connect(master);
    const tuneBus = ctx.createGain();
    { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200;
      const echo = ctx.createDelay(1); echo.delayTime.value = 0.24;
      const fb = ctx.createGain(); fb.gain.value = 0.22; const wet = ctx.createGain(); wet.gain.value = 0.22;
      tuneBus.connect(lp).connect(sfxBus); lp.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(sfxBus); }
    if (kind !== 'meows') {
      const musicVol = ctx.createGain(); musicVol.gain.value = 0.9; musicVol.connect(musicBus);
      const comp2 = new MusicComposer(ctx, musicVol);
      for (let bar = 0, t = 0.05; t < +secs; bar++, t += MusicComposer.barLength()) comp2.scheduleBar(bar, t);
      // fade out over the last 1.5 s
      musicBus.gain.setValueAtTime(0.4, +secs - 1.6); musicBus.gain.linearRampToValueAtTime(0, +secs - 0.1);
    }
    if (kind === 'meows') {
      for (let c = 0; c < 16; c++) tap(0.2 + c * 0.45);
      grumpy(7.8);
      play(VOICE.wake, 9.0, 0.42); play(VOICE.sad, 10.2, 0.36); win(11.4); play(VOICE.purr, 12.6, 0.45);
    }
    // soundtrack events: "t:kind" separated by commas
    // e = escape (next tune note), b = bump, k = wake, w = win, l = lose, h = hint
    // for the social videos: i = countdown tick, p = caption pop, z = deep hit, s = whoosh, m = happy meow,
    // q = the music drops out for a moment ("t:q:seconds")
    for (const ev of events.split(',').filter(Boolean)) {
      const [t, k, arg] = ev.split(':');
      if (k === 'e') tap(+t);
      if (k === 'b') grumpy(+t);
      if (k === 'i') { tone(ctx, sfxBus, +t, 880, 0.09, 'triangle', 0.3); tone(ctx, sfxBus, +t, 1760, 0.05, 'sine', 0.12); }
      if (k === 'p') tone(ctx, sfxBus, +t, 420, 0.1, 'sine', 0.3, 900);
      if (k === 'z') { tone(ctx, sfxBus, +t, 150, 0.6, 'sine', 0.9, 38); tone(ctx, sfxBus, +t, 90, 0.25, 'triangle', 0.4, 45); }
      if (k === 's') tone(ctx, sfxBus, +t, 260, 0.22, 'triangle', 0.14, 1100);
      if (k === 'm') play(VOICE.happy, +t, 0.45);
      if (k === 'q') {
        musicBus.gain.setValueAtTime(0.4, +t); musicBus.gain.linearRampToValueAtTime(0, +t + 0.04);
        musicBus.gain.setValueAtTime(0, +t + +arg); musicBus.gain.linearRampToValueAtTime(0.4, +t + +arg + 0.3);
      }
      if (k === 'k') play(VOICE.wake, +t, 0.42);
      if (k === 'w') win(+t);
      if (k === 'l') { [392, 311].forEach((f, i) => tone(ctx, sfxBus, +t + i * 0.16, f, 0.3, 'sine', 0.2, f * 0.94)); play(VOICE.sad, +t + 0.3, 0.36); }
      if (k === 'h') { tone(ctx, sfxBus, +t, 1200, 0.15, 'sine', 0.2, 1600); tone(ctx, sfxBus, +t + 0.08, 1800, 0.2, 'sine', 0.12, 2400); }
    }
    const buf = await ctx.startRendering();
    const L = buf.getChannelData(0), R = buf.getChannelData(1);
    let peak = 0, sum = 0, nan = 0;
    for (let i = 0; i < L.length; i++) { const v = Math.abs(L[i]); if (Number.isNaN(L[i])) nan++; peak = Math.max(peak, v); sum += L[i] * L[i]; }
    return { L: Array.from(L), R: Array.from(R), rate, peak, rms: Math.sqrt(sum / L.length), nan };
  }, { kind, secs, events });
  fs.writeFileSync(out, wav(res.L, res.R, res.rate));
  console.log(`${out}: peak ${res.peak.toFixed(3)} rms ${res.rms.toFixed(4)} nan ${res.nan}`);
  await b.close();
})();
