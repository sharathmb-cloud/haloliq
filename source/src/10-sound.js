/* -------------------------------- 8. sound ------------------------------- *
 * Synthesised, never sampled. The room is noisy until the cup covers the sun;
 * then it is silent; then a single note, whose pitch is the figure you see.  */
const snd = (() => {
  let ac, out, noise, noiseLP, pad, padG, tone, toneG, an, buf, verb, on = false, partsOn = 0, lastSeat = -1;
  const btn = $('#snd'), st = $('.st', btn);
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 4; out = ac.createGain(); out.gain.value = 0; out.connect(c); an = ac.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = .8; c.connect(an); const up = ac.createGain(); up.gain.value = 1.3; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .16; c.connect(up); up.connect(lim); lim.connect(ac.destination); buf = new Float32Array(an.fftSize);
    const sr = ac.sampleRate, ir = ac.createBuffer(2, sr * 3.4, sr); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < d.length; i++) { const e = pow(1 - i / d.length, 3.2); lp += ((Math.random() * 2 - 1) - lp) * lerp(.7, .12, i / d.length); d[i] = lp * e; } } verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .8; verb.connect(vg); vg.connect(out);
    /* the street: brown rumble, a band of traffic, a little hiss */
    const nb = ac.createBuffer(2, sr * 6, sr); for (let k = 0; k < 2; k++) { const d = nb.getChannelData(k); let b = 0, p = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + .02 * w) / 1.02; p += (w - p) * .25; const sw = .6 + .4 * sin(i / sr * TAU / 6) * sin(i / sr * TAU / 3 + k); d[i] = b * 3.1 * sw + p * .10; } for (let i = 0; i < 2000; i++) { const f = i / 2000; d[i] = d[i] * f + d[d.length - 2000 + i] * (1 - f); } }
    const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true; noiseLP = ac.createBiquadFilter(); noiseLP.type = 'lowpass'; noiseLP.frequency.value = 900; noise = ac.createGain(); noise.gain.value = 0; ns.connect(noiseLP); noiseLP.connect(noise); noise.connect(out); ns.start();
    /* the light: a slow open chord whose brightness follows the sky */
    pad = ac.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = 500; pad.Q.value = .4; padG = ac.createGain(); padG.gain.value = 0; pad.connect(padG); padG.connect(out); padG.connect(verb);
    [[110, .13], [164.81, .12], [220, .14], [329.63, .14], [440, .13], [554.37, .10], [659.25, .08], [987.77, .035]].forEach(([f, g], i) => { for (const dt of [-1, 1]) { const o = ac.createOscillator(), a = ac.createGain(), pn = ac.createStereoPanner(), l = ac.createOscillator(), lg = ac.createGain(); o.type = i < 5 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = dt * (3 + i * 1.4); a.gain.value = g * .5; l.frequency.value = .05 + i * .023; lg.gain.value = g * .22; l.connect(lg); lg.connect(a.gain); pn.pan.value = dt * .55; o.connect(a); a.connect(pn); pn.connect(pad); o.start(); l.start(); } });
    /* the note */
    toneG = ac.createGain(); toneG.gain.value = 0; toneG.connect(out); toneG.connect(verb); tone = [1, 2, 3, 4, 6, 8].map((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 55 * m; g.gain.value = [.50, .26, .20, .17, .13, .09][i]; o.connect(g); g.connect(toneG); o.start(); return [o, m, g]; });
  }
  const set = (p, v, k = .08) => p.setTargetAtTime(v, ac.currentTime, k);
  function tap(f, g = .10, wait = 0) { if (!on) return; const t = ac.currentTime + wait; [[1, 1], [2.76, .34], [5.4, .12]].forEach(([m, a]) => { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = min(9000, f * m); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * a, t + .004); e.gain.exponentialRampToValueAtTime(1e-4, t + 1.5 / m); o.connect(e); e.connect(out); e.connect(verb); o.start(t); o.stop(t + 1.6); }); }
  function click() { if (!on) return; const t = ac.currentTime, o = ac.createOscillator(), e = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(2100, t); o.frequency.exponentialRampToValueAtTime(320, t + .03); e.gain.setValueAtTime(.16, t); e.gain.exponentialRampToValueAtTime(1e-4, t + .06); o.connect(e); e.connect(out); e.connect(verb); o.start(t); o.stop(t + .08); }
  function toggle() {
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { }   // iPhone: play like music, whatever the ringer switch says
    if (!ac) build(); on = !on; st.textContent = on ? 'Mute sound' : 'Play sound';
    if (on) { ac.resume(); set(out.gain, .9, .12); [440, 659.25, 880, 1318.5].forEach((f, i) => tap(f, .20 - i * .03, .06 + i * .11)); } else { set(out.gain, 0, .12); setTimeout(() => !on && ac.suspend(), 700); }
  }
  btn.addEventListener('click', toggle); document.addEventListener('visibilitychange', () => { if (ac && on) document.hidden ? ac.suspend() : ac.resume(); });
  addEventListener('pointerdown', () => { if (ac && on && ac.state !== 'running') ac.resume(); }, { passive: true });   // a call or a locked screen can interrupt it
  let prev = 0;
  function update(t, dt, time) {
    if (!on) { X.level += ((.16 + .12 * sin(time * 1.1) + .08 * sin(time * 2.7 + 1)) * (REDUCED.matches ? 0 : 1) - X.level) * min(1, dt * 4); prev = t; return; }
    const cov = smooth(11.9, 12.48, t) * (1 - smooth(16.4, 16.9, t)), city = lerp(.10, 1, smooth(9.6, 10.9, t) * (1 - smooth(16.9, 17.6, t)));
    set(noise.gain, city * .62 * (1 - cov)); set(noiseLP.frequency, lerp(lerp(500, 2600, smooth(9.8, 11, t)), 70, cov));
    const day = 1 - smooth(9.4, 10.8, t) * (1 - smooth(16.5, 17.3, t)); set(padG.gain, .80 * day * (1 - cov)); set(pad.frequency, lerp(1100, 3000, smooth(0, 5.5, t)) * lerp(1, .55, smooth(18.8, 19.8, t)));
    const a = smooth(14.0, 14.5, t) * (1 - smooth(15.9, 16.3, t)); set(toneG.gain, a * lerp(lerp(.42, .13, smooth(75, 260, X.hz)), .20, smooth(500, 1700, X.hz))); tone.forEach(([o, m, g], i) => { set(o.frequency, min(12000, X.hz * m), .03); set(g.gain, [.50, .26, .20, .17, .13, .09][i] * (i ? lerp(1, .12, smooth(110, 900, X.hz)) : lerp(.45, 1, smooth(60, 330, X.hz))), .05); });
    if ((prev < 5.9) !== (t < 5.9) && abs(t - prev) < .5) tap(620, .09);
    for (let i = 0; i < 10; i++) { const s = 9.86 + i * .068; if ((prev < s) !== (t < s) && abs(t - prev) < .5) click(); }
    if (prev < 12.5 && t >= 12.5 && t - prev < .5) tap(110, .16);
    an.getFloatTimeDomainData(buf); let e = 0; for (let i = 0; i < buf.length; i++) e += buf[i] * buf[i]; const lv = clamp(sqrt(e / buf.length) * 1.7); X.level += (lv - X.level) * min(1, dt * (lv > X.level ? 18 : 5)); prev = t;
  }
  return { get on() { return on; }, tap, click, update }; })();
X.level = 0;
