/* ------------------------------------------------------------------ *
 *  HALO — launch film
 *  1. maths   2. light & glass (GLSL)   3. product   4. sky
 *  5. liquid & post   6. score (timeline)   7. interface   8. sound   9. loop
 * ------------------------------------------------------------------ */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* a working save-the-date: a real calendar file, no backend */
function saveDate() {
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HALO//Launch//EN', 'BEGIN:VEVENT', 'UID:halo-20270802@halo', 'DTSTAMP:20261223T000000Z', 'DTSTART;VALUE=DATE:20270802', 'DTEND;VALUE=DATE:20270803', 'SUMMARY:HALO arrives', 'DESCRIPTION:Over-ear wireless headphones. Machined aluminium\\, woven yarn and a single drop of glass. The same day\\, the Moon covers the Sun.', 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:HALO arrives tomorrow', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'HALO 2 August 2027.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $('#status').textContent = 'Calendar file saved: HALO arrives, 2 August 2027.'; $$('[data-ics]').forEach(b => { b.dataset.t || (b.dataset.t = b.textContent); b.style.minWidth = b.offsetWidth + 'px'; b.textContent = 'Date saved'; clearTimeout(b._t); b._t = setTimeout(() => b.textContent = b.dataset.t, 2600); });
}
$$('[data-ics]').forEach(b => b.addEventListener('click', saveDate));


/* the ten parts, outermost first */
const PART = [['crystal', 'Crystal', 'Drop-formed glass, polished as a lens'], ['film', 'Touch film', '96 copper electrodes read a fingertip'], ['dial', 'Dial', 'Turned aluminium with a groove of light'], ['housing', 'Shell and ring', 'Two machined parts, two millimetres apart'], ['cell', 'Cell', '720 mAh a side, 41 hours in all'], ['board', 'Logic board', 'Hears eight microphones 48,000 times a second'], ['motor', 'Motor', 'Neodymium in a vented steel cup'], ['diaphragm', 'Diaphragm', '40 mm across, thinner than a hair'], ['baffle', 'Baffle', '217 openings, tuned by ear'], ['cushion', 'Cushion', 'Woven sleeve, foam core, eight magnets']];

/* no WebGL 2: the same story as a plain, readable page */
{ const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) { document.documentElement.classList.add('flat'); $('#partlist').innerHTML = PART.map(p => `<li>${p[1]}. ${p[2]}</li>`).join(''); return; } const lose = gl.getExtension('WEBGL_lose_context'); lose && lose.loseContext(); }

const T = THREE;
const { PI, sin, cos, abs, min, max, pow, sqrt, exp, hypot, atan2, floor } = Math;
const TAU = PI * 2, RAD = PI / 180;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const rnd = (() => { let s = 22; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const hex = h => new T.Color(h);               // sRGB in, linear out

/* Monotone cubic (PCHIP) keyframes: equal neighbours hold perfectly still,
   everything else moves with continuous velocity and never overshoots.    */
function track(keys) {
  const n = keys.length, X = keys.map(k => k[0]);
  const Y = keys.map(k => Array.isArray(k[1]) ? k[1] : [k[1]]), m = Y[0].length, scalar = !Array.isArray(keys[0][1]);
  const S = Y.map(() => new Array(m).fill(0));
  for (let c = 0; c < m; c++) {
    const d = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1][c] - Y[i][c]) / (X[i + 1] - X[i]));
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) continue;
      const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
      S[i][c] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  const out = new Array(m).fill(0); let hint = 0;
  return t => {
    if (n === 1 || t <= X[0]) { for (let c = 0; c < m; c++) out[c] = Y[0][c]; }
    else if (t >= X[n - 1]) { for (let c = 0; c < m; c++) out[c] = Y[n - 1][c]; }
    else {
      let i = hint; if (!(t >= X[i] && t < X[i + 1])) { i = 0; while (t >= X[i + 1]) i++; hint = i; }
      const h = X[i + 1] - X[i], s = (t - X[i]) / h, s2 = s * s, s3 = s2 * s;
      const a = 2 * s3 - 3 * s2 + 1, b = s3 - 2 * s2 + s, e = -2 * s3 + 3 * s2, f = s3 - s2;
      for (let c = 0; c < m; c++) out[c] = a * Y[i][c] + b * h * S[i][c] + e * Y[i + 1][c] + f * h * S[i + 1][c];
    }
    return scalar ? out[0] : out;
  };
}

/* Second-order spring, integrated exactly enough to be frame-rate independent */
class Spring {
  constructor(x = 0, f = 3, z = 1) { this.x = x; this.v = 0; this.to = x; this.f = f; this.z = z; }
  step(dt) {
    const w = TAU * this.f, n = max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (w * w * (this.to - this.x) - 2 * this.z * w * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
  snap(x) { this.x = this.to = x; this.v = 0; }
}
