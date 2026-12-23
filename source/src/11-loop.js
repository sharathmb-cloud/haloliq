/* --------------------------------- 9. loop ------------------------------- */
const beat = new Spring(0, 2.6, 1); let last = 0, prevBeat = 0, vel = 0, fade = 1, held = null, ema = 16, settleT = 0, minD = small ? 1 : .75, frames = 0, wake = 0;
function resize(force) {
  const w = innerWidth, h = Math.round(canvas.getBoundingClientRect().height) || innerHeight; if (!force && w === VW && abs(h - VH) < 1) return;
  const keep = scrollY / beatPx; VW = w; VH = h; const wantP = smooth(1.0, .9, w / h); const was = beatPx; if (abs(innerHeight - beatPx) > 120 || w !== resize.w) { beatPx = innerHeight; film.style.height = (END + 1) * beatPx + 'px'; if (resize.w) scrollTo(0, keep * beatPx); } resize.w = w;
  portrait = wantP; S.uAsp.value = w / h; dpr = min(devicePixelRatio || 1, resize.cap || Q.dpr, resize.lock ? 9 : sqrt(Q.budget / (w * h))); allocate(); S.uPx.value = 1 / PH; S.uWord.value.z = 1; layoutWord(); fitWaves(); pts.forEach(p => p.w = 0);
}
function adapt(ms) { if (resize.lock) return void (ema += (ms - ema) * .06); ema += (ms - ema) * .06; if (++settleT < 50) return; if (ema > 21 && dpr > minD) { resize.cap = max(minD, dpr * .84); settleT = 0; resize(true); } }
/* reduced motion: a sequence of stills that dissolve, never a flight */
const STILL = [0, 1.75, 2.45, 3.45, 4.7, 6.6, ...PART.map((_, i) => 8 + (i + .1) * .1874), 10.95, 12.7, 13.1, 13.65, 14.8, 15.6, 17.95, 19.02, END];
function frame(now) {
  requestAnimationFrame(frame); const raw = min(100, now - last); last = now; if (document.hidden && frames) return; const dt = min(.05, raw / 1000), time = REDUCED.matches ? 4 : now / 1000; U.uTime.value = time % 1000; adapt(raw);
  let t = clamp(scrollY / beatPx, 0, END);
  if (REDUCED.matches) { let b = STILL[0]; for (const s of STILL) if (abs(s - t) < abs(b - t)) b = s; if (held === null) held = b; if (b !== held) { fade -= dt * 5; if (fade <= 0) { fade = 0; held = b; } } else fade = min(1, fade + dt * 5); t = held; beat.snap(t); vel = 0; }
  else { beat.to = t; if (abs(beat.x - t) > 3.5) beat.snap(t + Math.sign(beat.x - t) * 3.5); beat.step(dt); t = beat.x; vel = beat.v; fade = min(1, fade + dt * .9); }
  par.x.step(dt); par.y.step(dt); if (!grab_) { spin.yaw += spin.v * dt; spin.v *= exp(-dt * 2.4); if (t < 17.1 || t > 18.9) spin.yaw *= exp(-dt * 6); }
  if (sweep.t < 1) { sweep.t = min(1, sweep.t + dt / (REDUCED.matches ? .01 : 1.5)); U.uSweep.value = sweep.t < 1 ? smooth(0, 1, sweep.t) : 1; }
  cymU.uAge.value += dt; cymU.uTouch.value.z = cymU.uAge.value > 3 ? 0 : cymU.uTouch.value.z;
  snd.update(t, dt, time, vel); pose(t, time, dt, vel); drawText(t, time, vel); drawParts(t); drawInk(); drawGlass(t, time, dt);
  finalMat.uniforms.uFade.value = smooth(0, 1, fade); $('.mark').style.opacity = smooth(.9, 1.3, t) * (1 - smooth(19.4, 19.7, t)); render(X); frames++;
}
history.scrollRestoration = 'auto';
document.fonts.ready.then(() => Promise.all([document.fonts.load('300 40px Anybody'), document.fonts.load('450 16px "Mona Sans"')])).finally(() => {
  resize(true); addEventListener('resize', () => resize()); if (location.hash) { const c = CH.find(c => '#' + c[0] === location.hash); if (c) goto(c[2], true); }
  /* draw every kind of scene once, unseen, so no shader is ever compiled mid-scroll */
  const WARM = [3.5, 5.6, 6.3, 8.6, 11.6, 12.7, 15, 17.9, 20.3]; let i = 0;
  const warm = () => { if (i < WARM.length) { pose(WARM[i++], 0, .016, 0); render(X); return requestAnimationFrame(warm); }
    beat.snap(clamp(scrollY / beatPx, 0, END)); last = performance.now(); frame(last); canvas.style.opacity = 1; }; warm();
});
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
/*DEV*/window.HALO = { _H: H, _bench: (d, on) => { resize.cap = d; resize.lock = on; resize(true); ema = 16; settleT = 0; }, goto: b => { goto(b, true); beat.snap(b); fade = 1; }, get beat() { return X.beat; }, get stats() { return { ms: ema, dpr, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, frames }; } };/*END*/
