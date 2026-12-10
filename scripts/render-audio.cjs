// Renders game audio offline (the game's own music code and cat recordings) to WAV files.
// Needs `npx vite --port 5173`. Usage: node scripts/render-audio.cjs <kind> <seconds> <out.wav> [seed]
//   kind: music | meows | soundtrack (music with escape mews sprinkled in)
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
    const { tone, swish } = await import('/src/platform/synth.ts');
    const { COAT_MEWS, GRUMPY, HAPPY } = await import('/src/platform/audio.ts');
    const rate = 44100, len = Math.ceil(+secs * rate);
    const ctx = new OfflineAudioContext(2, len, rate);
    // the same real cat recordings the game plays (src/assets/sfx, see CREDITS.md)
    const S = {};
    const names = [...new Set([...COAT_MEWS.flat(), ...GRUMPY, ...HAPPY, 'sad1', 'trill1', 'purr1'])];
    await Promise.all(names.map(async (n) => { S[n] = await ctx.decodeAudioData(await (await fetch(`/src/assets/sfx/${n}.mp3`)).arrayBuffer()); }));
    let seq = 0;
    const play = (n, t, vol, r = 1) => {
      const s = ctx.createBufferSource(); s.buffer = S[n]; s.playbackRate.value = r * (0.98 + ((seq++ * 37) % 5) * 0.01);
      const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(t);
    };
    const turn = [0, 0, 0, 0, 0, 0];
    const mew = (t, coat, r = 1) => { turn[coat % 6] ^= 1; play(COAT_MEWS[coat % 6][turn[coat % 6]], t, 0.4, r); };
    const grumpy = (t, i) => { play(GRUMPY[i % GRUMPY.length], t, 0.38, 0.98); tone(ctx, sfxBus, t, 110, 0.08, 'sine', 0.12, 70); };
    const master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    const musicBus = ctx.createGain(); musicBus.gain.value = kind === 'meows' ? 0 : 0.4; musicBus.connect(master);
    const sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6; sfxBus.connect(master);
    if (kind !== 'meows') {
      const musicVol = ctx.createGain(); musicVol.gain.value = 0.9; musicVol.connect(musicBus);
      const comp2 = new MusicComposer(ctx, musicVol);
      for (let bar = 0, t = 0.05; t < +secs; bar++, t += MusicComposer.barLength()) comp2.scheduleBar(bar, t);
      // fade out over the last 1.5 s
      musicBus.gain.setValueAtTime(0.4, +secs - 1.6); musicBus.gain.linearRampToValueAtTime(0, +secs - 0.1);
    }
    if (kind === 'meows') {
      for (let c = 0; c < 12; c++) mew(0.2 + c * 0.9, c % 6);
      for (let c = 0; c < 3; c++) grumpy(11.2 + c * 1.1, c);
      play('trill1', 14.6, 0.42); play('sad1', 15.8, 0.32); play(HAPPY[0], 17.0, 0.38); play('purr1', 18.0, 0.45);
    }
    // soundtrack events: "t:kind:coat:step" separated by commas
    for (const ev of events.split(',').filter(Boolean)) {
      const [t, k, coat, step] = ev.split(':');
      if (k === 'e') { swish(ctx, sfxBus, +t); mew(+t + 0.25, +coat, 1 + (+step || 0) * 0.012); }
      if (k === 'b') grumpy(+t, +coat);
      if (k === 'k') play('trill1', +t, 0.42);
      if (k === 'w') { [523, 659, 784, 1047].forEach((f, i) => tone(ctx, sfxBus, +t + i * 0.09, f, 0.22, 'triangle', 0.24)); tone(ctx, sfxBus, +t + 0.36, 1568, 0.4, 'sine', 0.14); play(HAPPY[1], +t + 0.6, 0.38, 1.02); }
      if (k === 'l') { [392, 311].forEach((f, i) => tone(ctx, sfxBus, +t + i * 0.16, f, 0.3, 'sine', 0.2, f * 0.94)); play('sad1', +t + 0.3, 0.32); }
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
