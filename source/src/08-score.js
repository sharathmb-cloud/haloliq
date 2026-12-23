/* ------------------------------- 6. the score ---------------------------- *
 * One beat = one viewport of scroll. Everything is a pure function of the beat,
 * so the film plays identically forwards, backwards, and from any point.      */
const END = 20.6;
const L3 = h => { const c = hex(h); return [c.r, c.g, c.b]; };
const pal = (t, a, b, c) => [t, [...L3(a), ...L3(b), ...L3(c)]];

/* The sky is the cross-section of a halo: ember, amber, white, ice, dark. Then a new day. */
const SKY = track([
  pal(0, '#6e1407', '#b92f0f', '#e2652c'), pal(1.0, '#7a1908', '#c4380f', '#e8743a'), pal(2.0, '#b04212', '#e07a2c', '#f2a95f'), pal(3.0, '#d98a37', '#efb468', '#f9d9a6'),
  pal(4.3, '#d9bb8a', '#ecd9b8', '#f6ecd9'), pal(5.3, '#8f999b', '#b3bab8', '#cfd1ca'), pal(6.8, '#94a3a9', '#b9c3c5', '#d6dad7'), pal(7.6, '#cdd6da', '#e3e8e9', '#f1f2f0'), pal(9.6, '#a9c0cd', '#cbdae1', '#e4ebec'),
  pal(11.0, '#7fa3b8', '#afc8d5', '#d5e0e3'), pal(12.4, '#7497ad', '#a7c2d0', '#d0dcdf'), pal(16.4, '#6f9fc0', '#a4c8dc', '#dbe7ea'), pal(18.4, '#8bb3cb', '#b9d3de', '#e4ebe8'), pal(19.05, '#d9a878', '#ecca9f', '#f6e2c4'), pal(19.3, '#c9713a', '#e59a5c', '#f3bf88'), pal(19.75, '#36121a', '#7a2412', '#c4451a'), pal(20.1, '#0d0a12', '#30100d', '#9c2d0d'), pal(END, '#0d0a12', '#30100d', '#a3300e')]);
const NIGHT = [...L3('#04050b'), ...L3('#080b17'), ...L3('#120d17')];

/* camera: az, el, dist, tx, ty, tz, roll, screen-x, screen-y */
const CAM = track([
  [0, [33, 5, 66, 0, 5.4, 0, 0, .0, -.02]], [.6, [30, 4, 63, 0, 5.4, 0, 0, .0, -.02]],
  [1.5, [-14, 7, 65, 0, 5.2, 0, -6, .46, 0]], [2.0, [-22, 8, 65, 0, 5.1, 0, -6, .44, 0]], [2.4, [-54, 12, 60, 0, 4.8, 0, -4, -.42, 0]],
  [3.15, [-118, 22, 21, 7.3, 4.4, -.6, 14, .20, .02]], [3.85, [-134, 17, 19, 7.3, 4.0, -.8, 18, .22, .02]],
  [4.45, [-66, -8, 24, 4.8, -.4, .6, 6, -.46, .08]], [5.0, [-58, -13, 22, 4.7, -.6, .4, 10, -.48, .08]],
  [5.75, [44, 0, 34, 8.0, 0, 0, 90, .30, -.13]], [6.8, [53, 0, 32, 8.0, 0, 0, 90, .30, -.10]],
  [7.5, [28, 7, 78, 7.0, 2.2, 0, 0, .0, .0]], [8.0, [27, 9, 55, 10.2, 0, 0, 0, -.02, -.04]], [9.7, [22, 11, 55, 4.2, 0, 0, 0, .02, -.04]],
  [10.5, [34, 8, 72, 0, 4.8, 0, 0, 0, .07]], [11.1, [62, 3, 68, 5.2, 2.0, 0, 0, .0, .08]], [11.7, [90, 0, 52, 7.3, 0, 0, 0, 0, 0]],
  [13.7, [90, 0, 47, 7.3, 0, 0, 0, 0, 0]], [14.4, [90, 0, 30, 7.6, 0, 0, 0, 0, .03]], [15.4, [58, 0, 31, 7.9, 0, 0, -30, .02, .04]], [16.0, [66, 0, 32, 7.9, 0, 0, -14, 0, .04]],
  [16.7, [90, 0, 47, 7.3, 0, 0, 0, 0, 0]], [17.5, [36, 6, 64, 0, 5.2, 0, 0, .34, 0]], [18.35, [30, 6, 64, 0, 5.2, 0, 0, .34, 0]], [18.95, [-34, 10, 64, 0, 5.0, 0, 0, -.40, 0]], [19.2, [-30, 9, 64, 0, 5.0, 0, 0, -.38, 0]],
  [19.9, [90, 0, 78, 7.3, 0, 0, 0, 0, 0]], [END, [90, 0, 78, 7.3, 0, 0, 0, 0, 0]]]);
/* the same film, reframed for a tall screen */
const CAMP = track([
  [0, [33, 5, 122, 0, 5.2, 0, 0, .13, -.035]], [.6, [30, 4, 118, 0, 5.2, 0, 0, .12, -.035]],
  [1.5, [-14, 7, 96, 0, 5.2, 0, -4, 0, .13]], [2.3, [-52, 12, 90, 0, 4.6, 0, -4, 0, .13]],
  [3.15, [-118, 22, 41, 7.3, 4.0, -.6, 14, .1, .27]], [3.85, [-134, 17, 39, 7.3, 3.4, -.8, 18, .1, .285]],
  [4.45, [-66, -8, 34, 4.8, -.4, .6, 6, 0, .16]], [5.0, [-56, -13, 32, 4.7, -.6, .4, 10, 0, .16]],
  [5.75, [40, 0, 60, 8.0, 0, 0, 90, 0, -.13]], [6.8, [49, 0, 57, 8.0, 0, 0, 90, 0, -.13]],
  [7.5, [30, 0, 112, 7.0, 0, 0, 90, .1, -.02]], [8.0, [27, 0, 92, 9.0, 0, 0, 90, .36, -.04]], [9.7, [24, 0, 92, 4.4, 0, 0, 90, .36, -.04]],
  [10.5, [34, 8, 100, 0, 4.8, 0, 0, 0, 0]], [11.1, [62, 3, 90, 5.2, 2.0, 0, 0, 0, 0]], [11.7, [90, 0, 84, 7.3, 0, 0, 0, 0, .04]],
  [13.7, [90, 0, 78, 7.3, 0, 0, 0, 0, .04]], [14.4, [90, 0, 56, 7.6, 0, 0, 0, 0, .06]], [15.4, [58, 0, 50, 7.9, 0, 0, 40, 0, .06]], [16.0, [66, 0, 52, 7.9, 0, 0, 18, 0, .06]],
  [16.7, [90, 0, 78, 7.3, 0, 0, 0, 0, .04]], [17.5, [36, 6, 104, 0, 5.2, 0, 0, 0, .17]], [18.35, [30, 6, 104, 0, 5.2, 0, 0, 0, .17]], [18.95, [-34, 10, 112, 0, 4.8, 0, 0, 0, .21]], [19.2, [-30, 9, 112, 0, 4.8, 0, 0, 0, .21]],
  [19.9, [90, 0, 104, 7.3, 0, 0, 0, 0, 0]], [END, [90, 0, 104, 7.3, 0, 0, 0, 0, 0]]]);

/* sun when it is free in the sky: x (fraction of half-width), y, radius, intensity */
const SUN = track([[1.0, [.36, .16, .16, 3.2]], [1.7, [.45, .13, .15, 3.0]], [2.05, [.41, .16, .14, 3.0]], [2.5, [-.44, .24, .13, 2.8]], [3.2, [-.9, .52, .13, 2.6]], [4.4, [.8, .60, .12, 2.4]], [5.4, [-.60, .62, .11, 2.4]], [7.4, [-.3, .74, .10, 2.4]], [9.7, [.1, .72, .10, 2.5]], [10.75, [0, .08, .12, 2.6]], [11.3, [0, 0, .14, 2.8]], [12.1, [0, 0, .14, 4]], [12.46, [0, 0, .14, 16]], [12.7, [0, 0, .14, 9]], [14.4, [0, 0, .14, 7]], [15.0, [0, 0, .14, 3]], [15.8, [0, 0, .14, 3]], [16.25, [0, 0, .14, 9]], [16.42, [0, 0, .14, 16]], [16.8, [0, 0, .14, 4]], [17.5, [-.55, .30, .11, 3]], [18.5, [-.62, .36, .10, 2.8]], [19.1, [-.9, .52, .10, 2.6]], [19.5, [.2, .2, .1, 2.2]], [19.9, [0, 0, .1, 2.6]]]);
/* the crossing: cup centre relative to the sun, in sun radii */
const CROSS = track([[11.2, [-3.6, -1.1]], [11.75, [-1.65, -.42]], [12.2, [-.62, -.13]], [12.5, [0, 0]], [16.35, [0, 0]], [16.62, [.62, .14]], [17.0, [2.2, .6]], [17.4, [4.0, 1.2]]]);

const N = {
  key: track([[0, [1.0, .88, .80, .95]], [2, [1.02, .84, .66, .95]], [4, [1, .93, .82, .92]], [5.4, [1, 1, 1, .55]], [5.95, [1, 1, 1, .34]], [6.8, [1, 1, 1, .34]], [7.8, [1, 1, 1, .85]], [9.6, [.98, 1, 1.02, .95]], [16.6, [.96, 1, 1.04, 1.0]], [18.4, [.97, 1, 1.03, 1.0]], [19.1, [1.02, .92, .80, .95]], [19.7, [1, .58, .36, .45]], [20.1, [1, .5, .3, .20]]]),
  env: track([[0, [.62, .30]], [2, [.66, .34]], [4.5, [.74, .46]], [5.6, [.56, .34]], [6.8, [.56, .34]], [8, [.80, .60]], [10, [.80, .60]], [19.1, [.8, .5]], [19.7, [.4, .3]], [20.1, [.22, .26]]]),
  rim: track([[0, .55], [2, .5], [5.4, .32], [10, .3], [11, .5], [12.3, 1.3], [12.6, .34], [13.6, .30], [14.4, .5], [16, .6], [17, .5], [19.1, .4], [19.7, .9], [20.1, .8]]),
  haze: track([[0, .16], [2, .20], [3, .16], [5, .14], [7.4, .30], [8, .26], [10, .22], [11.6, .25], [12.4, 0], [16.4, 0], [17.4, .34], [18.6, .3], [19.6, .5], [20, .28]]),
  melt: track([[.52, 0], [1.42, 1]]), word: track([[1.40, 1], [1.46, 0], [19.35, 0], [19.36, 1]]),
  halo: track([[1.25, [.26, 0]], [1.75, [.40, .62]], [2.1, [.44, .58]], [2.6, [.60, 0]]]),
  glow: track([[0, .42], [1.6, .8], [3, .75], [5.4, .34], [9.6, .3], [10.8, .4], [11.8, .42], [12.4, .16], [17.2, .5], [18, .34], [19.2, .4], [20, .20]]),
  turb: track([[9.9, 0], [10.7, 1], [11.6, .85], [12.38, 0]]),
  aperture: track([[2.5, 0], [3.1, .85], [3.9, .95], [4.2, .55], [4.6, .95], [5.0, .95], [5.5, .30], [6.7, .28], [7.3, 0]]),
  focus: track([[3.1, 0], [3.9, .2], [4.6, .4], [5.7, .6], [6.7, .3]]),
  explode: track([[7.0, 0], [8.05, 1], [9.72, 1], [10.55, 0]]),
  walk: track([[8.0, -.1], [9.78, 9.4]]),
  tilt: track([[0, 5], [6.9, 5], [7.4, 0], [10.4, 0], [10.9, 5], [11.5, 0], [17.0, 0], [17.6, 5], [19.2, 5], [19.8, 0]]),
  swing: track([[0, 6], [3, 4], [5.2, 0], [10.5, 0], [11, 3], [11.6, 0], [17, 0], [17.6, 6], [19.2, 4], [19.8, 0]]),
  dial: track([[0, .35], [5.2, .1], [6.5, .2], [6.95, 1], [10, .6], [11, .3], [12.2, 0], [17, 0], [17.6, .4], [19.6, .1], [20, 0]]),
  corona: track([[12.44, 0], [12.62, 1.25], [13.0, 1.0], [14.0, .75], [14.5, .26], [16.0, .26], [16.38, 1.1], [16.5, 0], [19.7, 0], [20.15, .34]]),
  stars: track([[12.3, 0], [12.8, 1], [16.2, 1], [16.6, 0], [19.5, 0], [20.1, .55]]),
  horizon: track([[11.8, 0], [12.7, 1], [14.6, .25], [16.2, .9], [16.7, 0]]),
  amp: track([[13.95, 0], [14.45, 1], [15.95, 1], [16.32, 0]]),
  lit: track([[14.0, 0], [14.5, 1], [16.0, 1], [16.35, 0]]),
  hz: track([[14.0, 1.74], [14.35, 1.74], [15.95, 3.246]]),            // log10: 55 Hz → 1760 Hz
  settle: track([[5.84, 0], [6.52, 1]]), fall: track([[5.15, 0], [5.92, 1]]),
  bloom: track([[0, .09], [2, .13], [5.4, .10], [10, .16], [11.2, .14], [12.2, .16], [12.45, .50], [12.7, .34], [13.8, .30], [14.6, .26], [16.3, .30], [16.55, .55], [17.4, .18], [19.2, .16], [20, .15]]),
  rays: track([[0, .07], [2, .26], [4, .3], [5.6, .10], [10, .14], [11.5, .16], [12.3, .30], [12.46, .55], [12.62, .05], [14.4, .05], [14.8, .018], [15.9, .018], [16.3, .05], [16.46, .55], [16.8, .3], [17.6, .1], [19.4, .10], [19.8, 0], [20, 0]]),
  exposure: track([[0, 1.02], [3, 1], [5.6, .97], [12.5, 1.0], [END, 1.02]]),
  ao: track([[0, 1], [12.2, 1], [12.6, 0], [16.4, 0], [16.9, 1]]),
  ink: track([[0, 0], [12.24, 0], [12.33, 1], [16.49, 1], [16.56, 0], [19.50, 0], [19.57, 1]])
};
/* pitches the liquid settles on, and the symmetry of each figure */
const FIG = [[55, 0, 13], [110, 2, 17], [220, 3, 22], [440, 4, 27], [880, 5, 33], [1760, 6, 40]];

const overlapFrac = (d, r, R) => {               // fraction of the sun (radius r) hidden by the cup (radius R)
  if (d >= r + R) return 0; if (d <= R - r) return 1;
  const a = r * r * Math.acos(clamp((d * d + r * r - R * R) / (2 * d * r), -1, 1)), b = R * R * Math.acos(clamp((d * d + R * R - r * r) / (2 * d * R), -1, 1));
  return (a + b - .5 * sqrt(max(0, (-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R)))) / (PI * r * r);
};
const SUNR = 4.33, RINGR = 4.66;
const X = { beat: 0, ao: 1, aperture: 0, focus: 40, bloom: .4, rays: .4, exposure: 1, vignette: .3, sunUI: 1, ink: 0, day: 1, hz: 55, amp: 0, noise: 0, cam: new Array(9), parts: [] };
const par = { x: new Spring(0, 1.1, .9), y: new Spring(0, 1.1, .9) }, sway = [new Spring(0, 1.7, .28), new Spring(0, 1.55, .26)], spin = { yaw: 0, v: 0, on: 0 };
const cq = new T.Quaternion(), ce = new T.Euler(), v1 = V3(), v2 = V3(), cm3 = new T.Matrix3();

/* the wordmark: one row on a wide screen, two on a tall one */
function layoutWord() {
  const a = S.uAsp.value, L = S.uL.value, lo = X.low = portrait * smooth(770, 650, VH), fl = X.lean = (1 - portrait) * smooth(540, 420, VH);
  if (a > .95) { const cap = min(.90 * a / 4.13, .52) * (1 - .20 * fl), g = .15, w = [.92, .98, .72, 1], tot = w[0] + w[1] + w[2] + w[3] + 3 * g; let x = -tot / 2; const cs = w.map(q => { const c = x + q / 2; x += q + g; return c * cap; }); X.word = { cap, y: .015 + .075 * fl, pos: [[cs[0], 0], [cs[1], 0], [cs[2] , 0]], sun: [cs[3], 0], r: cap * .5 }; }
  else { const cap = min(.86 * a / 2.16, .30) * (1 - .16 * lo), g = .17, h = cap * (1 + g) / 2; X.word = { cap, y: .06 + .075 * lo, pos: [[-h, h], [h, h], [-h + .0 * cap, -h]], sun: [h, -h], r: cap * .5 }; }
  X.word.pos.forEach((p, i) => L[i].set(p[0], p[1] + X.word.y));
}

function pose(t, time, dt, vel) {
  X.beat = t; const a = S.uAsp.value, pk = portrait;
  /* -- camera -- */
  const A = CAM(t), B = CAMP(t), c = X.cam; for (let i = 0; i < 9; i++) c[i] = lerp(A[i], B[i], pk);
  const wide = clamp(1.6 / a, 1, 1.75); if (pk < 1) c[2] *= lerp(wide, 1, pk);
  const quiet = REDUCED.matches ? 0 : 1, macro = clamp(c[2] / 60, .25, 1);
  const eclipse = smooth(11.2, 11.7, t) * (1 - smooth(17.0, 17.5, t)), fin = smooth(19.5, 19.95, t), locked = max(eclipse, fin);
  { const su = smooth(14.0, 14.4, t) * (1 - smooth(16.0, 16.32, t)), k = max(1 - locked, su), lo = X.low, fl = X.lean; c[2] *= 1 + k * (.18 * lo + .10 * fl); c[8] += k * (.055 * lo + fl * (.05 - .14 * N.explode(t))); }
  const free = 1 - max(locked * (1 - smooth(14.0, 14.5, t) * (1 - smooth(15.9, 16.3, t))), 0);
  const yaw = spin.yaw * smooth(17.1, 17.5, t) * (1 - smooth(18.5, 18.9, t));
  const az = (c[0] + par.x.x * 5 * macro * free * quiet) * RAD - yaw, el = (c[1] + (par.y.x * 3.2 * macro + sin(time * .5) * .5) * free * quiet) * RAD, d = c[2];
  v1.set(c[3], c[4] + sin(time * .62) * .10 * free * quiet * macro, c[5]);
  camera.position.set(v1.x + cos(el) * sin(az) * d, v1.y + sin(el) * d, v1.z + cos(el) * cos(az) * d); camera.up.set(0, 1, 0); camera.lookAt(v1); camera.rotateZ(-c[6] * RAD);
  camera.aspect = a; camera.near = max(3, d - 40); camera.far = d + 70; camera.updateProjectionMatrix();

  /* -- the sun, and what covers it -- */
  const s = SUN(t), Wd = X.word, w = 1 - smooth(.7, 1.6, t), sun = S.uSun.value, tl = 2 * Math.tan(11 * RAD);
  let sx = lerp(s[0] * a * .5, Wd.sun[0], w), sy = lerp(s[1], Wd.sun[1] + Wd.y, w), sr = lerp(s[2], Wd.r, w), si = s[3], ox = c[7] * a * .5, oy = c[8];
  const proj = r => r / ((d - .0) * tl);
  let cover = 0;
  if (eclipse > 0) {
    const R = proj(SUNR), x = CROSS(t), gx = lerp(0, 0, pk), gy = lerp(.07, .10, pk); const k = smooth(11.2, 11.7, t) * (1 - smooth(17.05, 17.5, t));
    sx = lerp(sx, gx, k); sy = lerp(sy, gy, k); sr = lerp(sr, R, k); const px = sx + x[0] * R, py = sy + x[1] * R; const kk = smooth(11.15, 11.45, t) * (1 - smooth(17.1, 17.5, t)); ox = lerp(ox, px, kk); oy = lerp(oy, py, kk);
    cover = overlapFrac(hypot(x[0], x[1]) * SUNR, SUNR, RINGR) * (t > 11.2 && t < 17.4 ? 1 : 0);
    if (t > 14 && t < 16.4) { const m = smooth(14.0, 14.4, t) * (1 - smooth(16.0, 16.32, t)); ox = lerp(ox, c[7] * a * .5, m); oy = lerp(oy, c[8], m); sx = lerp(sx, ox, m); sy = lerp(sy, oy, m); sr *= lerp(1, .74, smooth(14.5, 14.95, t) * (1 - smooth(15.85, 16.2, t))); }
  }
  if (fin > 0) { ox = lerp(ox, Wd.sun[0], fin); oy = lerp(oy, Wd.sun[1] + Wd.y, fin); const need = SUNR / (Wd.r * .985 * tl); const dd = lerp(d, need, fin); camera.position.sub(v1).setLength(dd).add(v1); camera.near = max(3, dd - 40); camera.far = dd + 70; camera.updateProjectionMatrix(); sx = lerp(sx, Wd.sun[0], fin); sy = lerp(sy, Wd.sun[1] + Wd.y, fin); sr = lerp(sr, Wd.r * .985, fin); }
  X.off = [ox, oy]; camera.projectionMatrix.elements[8] = -ox / a * 2; camera.projectionMatrix.elements[9] = -oy * 2; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld(true);
  const day = pow(1 - cover, .62), L = X.day = clamp(day); X.cover = cover;
  sun.set(sx, sy, sr, si);
  /* -- light -- */
  const pals = SKY(t), nk = t > 11 && t < 17.6 ? 1 - L : 0, mix3 = (o, i, u) => u.value.set(lerp(pals[i], NIGHT[i], nk), lerp(pals[i + 1], NIGHT[i + 1], nk), lerp(pals[i + 2], NIGHT[i + 2], nk));
  mix3(0, 0, S.uA); mix3(0, 3, S.uB); mix3(0, 6, S.uC);
  const k = N.key(t), e = N.env(t); const kk = k[3] * lerp(.0, 1, L);
  U.uKey.value.set(k[0] * kk, k[1] * kk, k[2] * kk); const b = S.uB.value, cc = S.uC.value, aa = S.uA.value;
  const lum = (v, f) => { const m = max(v.x, v.y, v.z); return f / max(m, .55); };
  U.uEnvHi.value.set(lerp(b.x, aa.x, .35), lerp(b.y, aa.y, .35), lerp(b.z, aa.z, .35)).multiplyScalar(e[0] * lum(b, 1)); U.uEnvLo.value.copy(cc).multiplyScalar(e[1] * lum(cc, 1));
  const rim = N.rim(t), warm = max(eclipse * (1 - L), fin); U.uRim.value.set(1, lerp(.92, .97, warm), lerp(.84, 1.02, eclipse * (1 - L))).multiplyScalar(rim);
  U.uHaze.value.copy(b).lerp(cc, .35); const h0 = N.haze(t); U.uHazeR.value.set(d * .92, 46, h0);
  S.uSunCol.value.set(1, lerp(.90, .97, smooth(1, 6, t)), lerp(.74, .92, smooth(1, 6, t))); if (fin > 0) S.uSunCol.value.set(1, lerp(.95, .86, fin), lerp(.9, .70, fin));
  S.uGlow.value = N.glow(t) * lerp(.04, 1, L);
  const hl = N.halo(t); S.uHalo.value.set(hl[0] * lerp(1, .62, pk), hl[1]);
  S.uCorona.value = N.corona(t); S.uStars.value = N.stars(t); S.uHorizon.value = N.horizon(t); S.uTurb.value = N.turb(t) * quiet; S.uWord.value.set(Wd.cap, fin > 0 ? 0 : N.melt(t), N.word(t) * (t > 10 ? smooth(19.78, 20.08, t) : 1), 0);
  X.fin = fin;
  /* studio is fixed to the camera: the product turns, the lights stay */
  cm3.setFromMatrix4(camera.matrixWorldInverse); U.uStage.value.copy(cm3);
  v2.set(-.42, .86, .52).normalize().applyQuaternion(camera.quaternion); keyL.position.copy(v1).addScaledVector(v2, 40); keyL.target.position.copy(v1); keyL.intensity = 2.1 * k[3] * L; keyL.color.setRGB(k[0], k[1], k[2]);
  const sc = keyL.shadow.camera, ex = clamp(d * .34, 8, 24); if (sc.right !== ex) { sc.left = sc.bottom = -ex; sc.right = sc.top = ex; sc.near = 8; sc.far = 80; sc.updateProjectionMatrix(); }
  v2.set((sx - ox) * 1.4, .35 + (sy - oy) * 1.2, -1).normalize().applyQuaternion(camera.quaternion); backL.position.copy(v1).addScaledVector(v2, 40); backL.target.position.copy(v1); backL.intensity = 1.1 * L * (fin ? .3 : 1); backL.color.copy(new T.Color().setRGB(S.uSunCol.value.x, S.uSunCol.value.y, S.uSunCol.value.z));

  /* -- the object -- */
  const ex_ = N.explode(t), tilt = N.tilt(t), swing = N.swing(t); X.ex = ex_;
  H.sides.forEach((o, i) => {
    sway[i].to = clamp(vel * -5.5, -7, 7) * quiet * free; const sw = sway[i].step(dt);
    const rest = o.s > 0 ? 1 : 1, away = o.s < 0 ? smooth(0, .55, ex_) : 0;
    o.pivot.position.set(o.s * H.CX - away * 26, 0, 0); o.pivot.rotation.set(0, o.s * swing * RAD, 0); o.gim.rotation.set(0, 0, 0); o.float.rotation.set(sw * .12 * RAD, 0, -(tilt + sw) * RAD);
    o.P.ring.rotation.set(0, 0, 0); o.stem.position.x = o.s * (H.CX + .30) - away * 26; o.stem.position.y = smooth(0, .6, ex_) * (o.s > 0 ? 26 : 0);
    H.ORDER.concat('ring').forEach(n => {
      const j = n === 'ring' ? 3 : H.ORDER.indexOf(n), dl = abs(j - 4) / 5, e = o.s > 0 ? clamp(ex_ * 1.42 - (1 - dl) * .42) : 0; const q = e * e * e * (e * (6 * e - 15) + 10);
      o.P[n].position.x = H.HOME[n] + (H.OPEN[n] - H.HOME[n]) * q; if (o.s > 0) o.P[n].userData.e = q;
      o.P[n].rotation.x = o.s > 0 ? q * [.5, .35, .2, 0, -.15, .3, .1, 0, .2, .15][j] * (n === 'ring' ? 0 : 1) : 0;
    });
  });
  const open = ex_ > .0005; const R0 = H.sides[0]; ['film', 'cell', 'board', 'motor', 'diaphragm', 'baffle'].forEach(n => { H.sides.forEach((o, i) => o.P[n].visible = open && i === 0); });
  H.band.position.y = smooth(0, .6, ex_) * 26; H.band.visible = ex_ < .999; H.sides[1].pivot.visible = ex_ < .999; R0.stem.visible = ex_ < .999;
  R0.pivot.updateMatrixWorld(true); H.root.updateMatrixWorld(true);
  U.uDialGlow.value = N.dial(t) * (.86 + .14 * sin(time * 1.7)) * lerp(.1, 1, L);

  /* -- the drop becomes the crystal -- */
  const fall = N.fall(t), set = N.settle(t), liquid = t > 5.1 && t < 6.95 ? 1 : 0, solid = smooth(6.55, 6.9, t);
  liqU.uLiq.value = liquid ? smooth(5.1, 5.25, t) * (1 - solid) : 0;
  const cr = R0.P.crystalMesh; cr.visible = !(liquid && solid < .02) && !(t > 5.02 && t < 6.55); H.sides[1].P.crystalMesh.visible = true;
  if (liqU.uLiq.value > .001) {
    R0.float.updateMatrixWorld(true); liqU.uCupM.value.copy(R0.float.matrixWorld); liqU.uCupI.value.copy(R0.float.matrixWorld).invert();
    const V = 1.585 ** 3 * 4 / 3, br = quiet * (1 - set), B = liqU.uBl.value, f = fall; // volume / PI
    const x = lerp(9.6, 2.0, 1 - pow(1 - f, 1.0) ) - set * 1.9; const join = smooth(.35, .8, f);
    const r0 = 1.585 * lerp(.80, 1, join) * pow(max(0, 1 - set * 1.35), 1 / 3), wob = (1 - set) * .10;
    B[0].set(x + sin(time * 1.3) * .06 * br, sin(time * .9) * .05 * br, cos(time * 1.1) * .05 * br, r0);
    B[1].set(x + lerp(2.75, .75, join) + sin(time * 1.9) * .08 * br, lerp(.55, .35, join), lerp(-.35, -.2, join), .66 * (1 - set * 1.6 > 0 ? pow(max(0, 1 - set * 1.6), .4) : 0));
    B[2].set(x + lerp(4.75, 1.35, join) + cos(time * 1.4) * .10 * br, lerp(-.25, -.2, join), lerp(.45, .25, join), .42 * pow(max(0, 1 - set * 1.8), .4));
    B[3].set(x + lerp(6.3, 2.2, join), lerp(.20, .1, join), lerp(-.1, .05, join), .24 * pow(max(0, 1 - set * 2), .4)); B[4].set(0, 0, 0, 0);
    const RR = lerp(.35, 3.675, pow(set, .55)), left = clamp(set * 1.35), Hh = clamp(V * left / (2 / 3 * RR * RR), .16, 1.9); liqU.uLens.value.set(set > .985 ? .60 : lerp(Hh, .60, smooth(.55, 1, set)), RR, set > .004 ? 1 : 0, 1 - smooth(.7, .95, set)); liqU.uK.value = .95;
    const ring = quiet * smooth(.05, .3, set) * (1 - smooth(6.35, 6.75, t)); liqU.uRip.value.set(.075 * ring, 5.2, time * 7.5);
    v2.set(lerp(x * .5 + 1, 1.6, set), 0, 0).applyMatrix4(R0.float.matrixWorld); liqU.uBound.value.set(v2.x, v2.y, v2.z, lerp(6.4, 4.6, set));
  }
  /* -- sound made visible -- */
  const amp = N.amp(t); X.amp = amp; H.film.visible = t > 13.6 && t < 16.4; if (H.film.visible) cr.visible = false; if (t > 12.7 && t < 16.3) { cr.visible = false; H.sides[1].P.crystalMesh.visible = false; }   // nothing to refract in the dark
  const lg = N.hz(t), f = clamp((lg - Math.log10(55)) / Math.log10(2), 0, 5); X.hz = pow(10, lg); const i0 = min(4, floor(f)), fr = f - i0, mx = smooth(.30, .70, fr);
  const g0 = FIG[i0], g1 = FIG[i0 + 1]; cymU.uK0.value.set(lerp(g0[2], g1[2], fr * .5), g0[1], 1 - mx, .2 + i0 * .3); cymU.uK1.value.set(lerp(g0[2], g1[2], .5 + fr * .5), g1[1], mx, .2 + (i0 + 1) * .3);
  cymU.uAmp.value = amp * (1 + X.level * .25); cymU.uLit.value = N.lit(t);
  S.uPulse.value = X.level * .5 + (quiet ? .12 * sin(time * .8) + .06 * sin(time * 2.3) : 0);

  X.aperture = N.aperture(t); const fo = N.focus(t); X.focus = d - fo * 1.0; X.bloom = N.bloom(t); X.rays = N.rays(t); X.exposure = N.exposure(t); X.ao = N.ao(t); X.ink = N.ink(t); X.noise = N.turb(t);
  X.sunUI = lerp(.12, 1, L) * (fin ? 1 : 1); X.vignette = lerp(.28, .7, nk);
}
