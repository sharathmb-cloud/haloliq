/* ------------------------------ 7. interface ----------------------------- */
const film = $('#film'), root = document.documentElement;
const CH = [['first-light', 'First light', 0], ['metal', 'Metal', 3.45], ['weave', 'Weave', 4.7], ['glass', 'Glass', 6.4], ['inside', 'Inside', 8.6], ['eclipse', 'Eclipse', 12.62], ['sound', 'Sound', 15.0], ['finishes', 'Finishes', 17.9], ['date', 'Date', END]];
let beatPx = innerHeight;
const beads = $('.beads'); CH.forEach(([id, name]) => { const a = document.createElement('a'); a.href = '#' + id; a.setAttribute('aria-label', name); a.innerHTML = `<span>${name}</span>`; beads.append(a); });
const goto = (b, quick) => scrollTo({ top: b * beatPx, behavior: quick || REDUCED.matches ? 'auto' : 'smooth' });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const c = CH.find(c => '#' + c[0] === a.getAttribute('href')); if (c) { e.preventDefault(); goto(c[2]); history.replaceState(null, '', a.getAttribute('href')); } });

/* headlines are pressure waves: every letter has its own width on the variable axis */
const waves = $$('.wave').map(h => {
  const text = h.innerHTML.split(/<br>/).map(s => s.trim()); h.setAttribute('aria-label', text.join(' ').replace(/&amp;/g, '&')); h.textContent = '';
  const cs = []; text.forEach(line => { const l = document.createElement('span'); l.className = 'ln'; l.setAttribute('aria-hidden', 'true'); line.split(' ').forEach((w, i) => { if (i) { l.append(' '); } const s = document.createElement('span'); s.className = 'w'; for (const ch of w) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; s.append(c); cs.push({ el: c, line, w: -1, o: -1 }); } l.append(s); }); h.append(l); });
  return { h, cs, max: 150, jitter: h.classList.contains('jitter') };
});
function fitWaves() { waves.forEach(w => { w.max = (portrait > .5 || VW < 1240) && w.h.classList.contains('s') ? 104 : 150; w.h.style.fontSize = ''; const sec = w.h.closest('.cue'), pad = parseFloat(getComputedStyle(sec).paddingLeft); const box = w.h.parentElement === sec ? (sec.classList.contains('right') && !portrait ? w.h.clientWidth : innerWidth - pad * 2) : w.h.parentElement.clientWidth; const lim = sec.classList.contains('left') && !portrait && !sec.classList.contains('top') ? min(box, innerWidth * .46) : box;
    w.cs.forEach(c => { c.el.style.fontStretch = w.max + '%'; c.el.style.opacity = 0; c.w = c.o = -1; }); let mw = 0; w.h.querySelectorAll('.ln').forEach(l => { const r = document.createRange(); r.selectNodeContents(l); mw = max(mw, r.getBoundingClientRect().width); }); const fs = parseFloat(getComputedStyle(w.h).fontSize); if (mw > lim) w.h.style.fontSize = max(17, fs * lim / mw) + 'px'; }); }
const cues = $$('.cue').map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out, wave: waves.find(w => el.contains(w.h)), body: $$('.body,.fin,dl,.hz,.buy', el), on: null }));
const hzEl = $('#hz');
/* the keyboard scrolls the film: focusing a control plays the scene it belongs to */
document.addEventListener('focusin', e => { const c = cues.find(c => c.el.contains(e.target)); if (c && !c.on) goto(min(END, lerp(c.a + .3, min(c.b, END), .5)), true); });
function drawText(t, time, vel) {
  for (const c of cues) {
    const R = .26, i = clamp((t - c.a) / R), o = clamp((t - c.b) / R), on = i > 0 && o < 1;
    if (on !== c.on) { c.on = on; c.el.classList.toggle('on', on); } if (!on) continue;
    c.el.style.opacity = 1; const bi = smooth(.35, 1, i) * (1 - smooth(0, .6, o));
    c.body.forEach((b, k) => { b.style.opacity = bi.toFixed(3); b.style.transform = REDUCED.matches ? '' : `translate3d(0,${((1 - smooth(.2, 1, i)) * 16 - smooth(0, .8, o) * 12).toFixed(2)}px,0)`; });
    if (c.wave) { const w = c.wave, n = w.cs.length;
      for (let k = 0; k < n; k++) { const L = w.cs[k], u = k / n; const e = clamp(i * 1.7 - u * .7), x = clamp(o * 1.7 - (1 - u) * .0 - u * .7); const p = 1 - pow(1 - e, 3), q = x * x * (3 - 2 * x);
        let wd = 50 + (w.max - 50) * p * (1 - q); let al = smooth(0, .5, e) * (1 - smooth(.35, 1, x));
        if (!REDUCED.matches) { const br = p * (1 - q); wd -= br * (6 + min(44, abs(vel) * 26)) * (.5 + .5 * sin(k * .62 - time * 1.7)); if (w.jitter) { const j = X.noise * (1 - X.cover); wd -= br * 92 * j * (.5 + .5 * sin(k * 12.9 + floor(time * 9 + k * .37) * 7.7)); } }
        wd = Math.round(clamp(wd, 50, w.max)); if (wd !== L.w) { L.w = wd; L.el.style.fontStretch = wd + '%'; } const ao = Math.round(al * 50) / 50; if (ao !== L.o) { L.o = ao; L.el.style.opacity = ao; } } }
  }
  const hz = X.hz < 1000 ? Math.round(X.hz) : Math.round(X.hz / 10) * 10, hs = String(hz); if (hzEl.textContent !== hs) hzEl.textContent = hs;
}

/* the ten parts */
const pts = PART.map(([id, n, d]) => { const el = document.createElement('div'); el.className = 'pt'; el.innerHTML = `<i></i><b>${n}</b><span>${d}</span>`; $('#parts').append(el); const li = document.createElement('li'); li.textContent = n + '. ' + d; $('#partlist').append(li); return { id, el, i: el.firstChild, w: 0 }; });
const pv = V3(), pw_ = V3();
function drawParts(t) {
  const vis = smooth(7.88, 8.02, t) * (1 - smooth(9.7, 9.9, t)), k = N.walk(t);
  pts.forEach((p, i) => { const f = smooth(.50, .33, abs(k - i)) * vis; if (f < .01) { if (p.o !== 0) { p.o = 0; p.el.style.opacity = 0; } return; }
    const g = H.sides[0].P[p.id]; pv.set(p.id === 'housing' ? .3 : p.id === 'cushion' ? -2 : 0, -(p.id === 'housing' ? 4.7 : p.id === 'motor' ? 2.3 : p.id === 'diaphragm' ? 2.12 : p.id === 'cell' ? 2.42 : p.id === 'cushion' ? 3.9 : 3.6), 0);
    if (portrait > .5) pv.set(pv.x, 0, -pv.y); g.localToWorld(pv); pv.project(camera); let x = (pv.x * .5 + .5) * VW, y = (-pv.y * .5 + .5) * VH;
    const w = p.w || (p.w = p.el.offsetWidth); let ln; if (portrait > .5) { ln = 0; x = 22; y -= 26; } else { const base = lerp(VH * .80, VH - 86, X.lean); ln = max(16, base - y); y = base; x = clamp(x, 24, VW - 260); }
    p.o = f; p.el.style.opacity = f.toFixed(3); p.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; p.i.style.height = ln.toFixed(1) + 'px'; p.i.style.transform = `scaleY(${smooth(0, .8, f).toFixed(3)})`; });
}

/* every [data-glass] control becomes a lens in the final shader */
const glass = $$('[data-glass]').map(el => ({ el, press: new Spring(0, 5, .5), hover: new Spring(0, 3.2, .62), cue: cues.find(c => c.el.contains(el)), r: null }));
glass.forEach(g => { const h = v => () => g.hover.to = v, p = v => () => g.press.to = v; g.el.addEventListener('pointerenter', e => e.pointerType !== 'touch' && h(1)()); g.el.addEventListener('pointerleave', () => { h(0)(); p(0)(); }); g.el.addEventListener('focus', h(1)); g.el.addEventListener('blur', h(0)); g.el.addEventListener('pointerdown', p(1)); addEventListener('pointerup', p(0)); });
const ptr = { x: innerWidth * .62, y: innerHeight * .40, on: 0, live: false, t: 0 }, drop = [0, 1].map(i => ({ x: new Spring(ptr.x, i ? 1.7 : 3.0, i ? .62 : .74), y: new Spring(ptr.y, i ? 1.7 : 3.0, i ? .62 : .74) })), rad = new Spring(0, 1.8, .7), thumb = new Spring(0, 2.4, .6), pickX = new Spring(0, 2.8, .58);
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; ptr.x = e.clientX; ptr.y = e.clientY; ptr.live = true; par.x.to = e.clientX / innerWidth * 2 - 1; par.y.to = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });
document.addEventListener('pointerleave', () => ptr.live = false);
let picked = 0; const finEl = $('.fin'), finB = $$('.fin button'), fc = cues.find(c => c.el.id === 'finishes');
function drawGlass(t, time, dt) {
  const D = dpr, S_ = uiU.uS.value, St = uiU.uSt.value; let n = 0;
  for (const g of glass) { const op = g.cue ? (g.cue.on ? parseFloat((g.cue.el.contains(g.el) ? (g.el.closest('.buy') || g.el).style.opacity : 1) || 0) : 0) : 1; const pr = g.press.step(dt), hv = g.hover.step(dt); if (n >= NS) break; const s = S_[n], st = St[n]; n++;
    if (op < .02) { s.set(0, 0, 0, 0); continue; } const r = g.el.getBoundingClientRect(); if (r.width < 4) { s.set(0, 0, 0, 0); continue; } const gx = hv * 3 - pr * 5, gy = hv * 2 - pr * 3.5; s.set((r.left + r.width / 2) * D, PH - (r.top + r.height / 2) * D, (r.width / 2 + gx) * D * lerp(.86, 1, op), (r.height / 2 + gy) * D * lerp(.7, 1, op)); st.set(s.w, (20 + hv * 3 - pr * 7) * D, +(g.el.dataset.frost || 1.6), op); }
  for (; n < NS; n++) S_[n].set(0, 0, 0, 0);
  /* the pointer carries a drop; a second one trails it, and tension joins them */
  const idle = !ptr.live; const hero = 1 - smooth(.3, .9, t); let tx = ptr.x, ty = ptr.y; if (idle && !small) { tx = VW * (.705 + .022 * sin(time * .41)); ty = VH * (.45 + .10 * sin(time * .33 + 1)); }
  const base = small ? 0 : idle ? lerp(0, 54, hero) : lerp(17, 54, hero * (1 - smooth(0, 1, overBtn()))); rad.to = base * REDFX(); const rr = max(0, rad.step(dt));
  drop.forEach((d, i) => { d.x.to = i ? drop[0].x.x : tx; d.y.to = i ? drop[0].y.x : ty; d.x.step(dt); d.y.step(dt); });
  const DD = uiU.uD.value, sp = hypot(drop[0].x.v, drop[0].y.v), sq = clamp(1 - sp / 6000, .72, 1); DD[0].set(drop[0].x.x * D, PH - drop[0].y.x * D, rr * sq * D); const ap = hypot(drop[0].x.x - drop[1].x.x, drop[0].y.x - drop[1].y.x); DD[1].set(drop[1].x.x * D, PH - drop[1].y.x * D, rr * .56 * smooth(2, 26, ap) * D);
  /* chapter beads: the reading position is a drop that necks from one bead to the next */
  const bs = beads.children, r0 = bs[0].getBoundingClientRect(), r1 = bs[1].getBoundingClientRect(), gap = r1.left - r0.left; let c = 0; for (let i = 0; i < CH.length - 1; i++) { if (t >= CH[i][2]) c = i + clamp((t - CH[i][2]) / (CH[i + 1][2] - CH[i][2])); }
  const seat = floor(c) + smooth(.30, .70, c - floor(c)); thumb.to = seat; thumb.step(dt); const bx = r0.left + r0.width / 2, by = r0.top + r0.height / 2; uiU.uBeads.value.set(bx * D, PH - by * D, gap * D, 2.6 * D); DD[2].set((bx + thumb.x * gap) * D, PH - by * D, (12 - min(3.5, abs(thumb.v) * .5)) * D);
  /* the finish selector carries its own drop */
  if (fc.on) { const b = finB[picked].getBoundingClientRect(); pickX.to = b.left + b.width / 2; if (!fc.was) pickX.snap(pickX.to); pickX.step(dt); const o = parseFloat(finEl.style.opacity || 0); DD[3].set(pickX.x * D, PH - (b.top + b.height / 2) * D, 31 * o * D); } else DD[3].set(0, 0, 0); fc.was = fc.on;
  { const k = X.ink; uiU.uInkC.value.set(lerp(.011, .92, k), lerp(.003, .87, k), lerp(.002, .80, k)); }
  uiU.uTint.value.set(lerp(1, .10, X.ink), lerp(.97, .11, X.ink), lerp(.93, .15, X.ink), lerp(.16, .22, X.ink));
}
const overBtn = () => glass.some(g => g.hover.to > 0) ? 1 : 0, REDFX = () => REDUCED.matches ? 0 : 1;

/* ink follows the light in the room */
let inkL = -1, ringL = null; function drawInk() { const e = X.beat > 12.46; if (e !== ringL) root.classList.toggle('eclipsed', ringL = e); const k = Math.round(X.ink * 40) / 40; if (k === inkL) return; inkL = k; root.style.setProperty('--ink', [26, 8, 4].map((a, i) => Math.round(lerp(a, [246, 240, 232][i], k))).join(',')); }

/* finishes: the new colour flows through as a liquid front */
let shown = 0; const sweep = { t: 1, a: 0, b: 0 };
function pick(i) { if (i === picked) return; picked = i; $$('.fin button').forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); $('#fnote').textContent = FINISH[i].note; if (sweep.t < .5) shown = sweep.a; else shown = sweep.b; sweep.a = shown; sweep.b = i; sweep.t = 0; setFinish(sweep.a, sweep.b); snd.tap(520 + i * 130); }
$$('.fin button').forEach((b, i) => { b.tabIndex = i ? -1 : 0; b.addEventListener('click', () => pick(i)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (picked + d + 3) % 3; pick(n); $$('.fin button')[n].focus(); }); });

/* turn the product by hand; it keeps its momentum */
let grab_ = null; canvas.addEventListener('pointerdown', e => { if (X.beat > 17.2 && X.beat < 18.8) { grab_ = { x: e.clientX, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); spin.v = 0; } touchGlass(e.clientX, e.clientY, 1); });
canvas.addEventListener('pointermove', e => { if (grab_ && e.pointerId === grab_.id) { const d = (e.clientX - grab_.x) / innerWidth; grab_.x = e.clientX; spin.yaw += d * 4.4; spin.v = d * 4.4 * 60; } else if (e.pointerType !== 'touch' || e.buttons) touchGlass(e.clientX, e.clientY, .55); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => grab_ = null);

/* touch the film and it rings */
let lastTouch = 0; const tO = V3(), tN = V3(), tP = V3();
function touchGlass(cx, cy, a) { if (!H.film.visible || X.amp < .3) return; const now = performance.now(); if (now - lastTouch < (a < 1 ? 420 : 90)) return; const f = H.sides[0].float; tP.set(cx / VW * 2 - 1, -(cy / VH * 2 - 1), .5).unproject(camera).sub(camera.position).normalize(); tO.set(1.3, 0, 0).applyMatrix4(f.matrixWorld); tN.set(1, 0, 0).transformDirection(f.matrixWorld); const dn = tP.dot(tN); if (abs(dn) < .02) return; const s = tO.clone().sub(camera.position).dot(tN) / dn; const p = camera.position.clone().addScaledVector(tP, s); f.worldToLocal(p); const y = p.y / 3.675, z = p.z / 3.675; if (hypot(y, z) > 1) return; lastTouch = now; cymU.uTouch.value.set(y, z, a * .8, 0); cymU.uAge.value = 0; snd.tap(X.hz * (1 + hypot(y, z))); }
