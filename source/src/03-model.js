/* ------------------------------- 3. product ------------------------------ *
 * Units are centimetres. A cup's local +X points away from the head.         */

/* -- surface builders -- */
function gridGeo(nu, nv, P, o = {}) {
  const N = (nu + 1) * (nv + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), ao = new Float32Array(N);
  const id = (i, j) => i * (nv + 1) + j;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const k = id(i, j), p = P(i, j); pos.set(p, k * 3);
    const t = o.uv ? o.uv(i, j) : [i / nu, j / nv]; uv.set(t, k * 2); ao[k] = o.ao ? o.ao(i, j) : 1;
  }
  const g = (i, j, c) => pos[id(i, j) * 3 + c], sg = o.flip ? -1 : 1;
  const wu = i => o.closeU ? [i === 0 ? nu - 1 : i - 1, i === nu ? 1 : i + 1] : [max(0, i - 1), min(nu, i + 1)];
  const wv = j => o.closeV ? [j === 0 ? nv - 1 : j - 1, j === nv ? 1 : j + 1] : [max(0, j - 1), min(nv, j + 1)];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const [a, b] = wu(i), [c, d] = wv(j);
    let ux = g(b, j, 0) - g(a, j, 0), uy = g(b, j, 1) - g(a, j, 1), uz = g(b, j, 2) - g(a, j, 2);
    if (ux * ux + uy * uy + uz * uz < 1e-9) { const q = j === 0 ? 1 : j - 1; ux = g(b, q, 0) - g(a, q, 0); uy = g(b, q, 1) - g(a, q, 1); uz = g(b, q, 2) - g(a, q, 2); }
    const vx = g(i, d, 0) - g(i, c, 0), vy = g(i, d, 1) - g(i, c, 1), vz = g(i, d, 2) - g(i, c, 2);
    let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const l = sg / (hypot(nx, ny, nz) || 1);
    nor.set([nx * l, ny * l, nz * l], id(i, j) * 3);
  }
  const ix = new Uint32Array(nu * nv * 6); let q = 0;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1);
    ix.set(o.flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d], q); q += 6;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('ao', new T.BufferAttribute(ao, 1)); geo.setIndex(new T.BufferAttribute(ix, 1));
  return geo;
}
function withAO(geo, v = 1) { if (!geo.getAttribute('ao')) geo.setAttribute('ao', new T.BufferAttribute(new Float32Array(geo.getAttribute('position').count).fill(v), 1)); return geo; }
function merge(list) {
  list = list.map(g => withAO(g)); let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const out = new T.BufferGeometry(), ix = new Uint32Array(m); let a = 0, b = 0;
  const A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), uv: new Float32Array(n * 2), ao: new Float32Array(n) };
  for (const g of list) {
    for (const k in A) A[k].set(g.attributes[k].array, a * (k === 'uv' ? 2 : k === 'ao' ? 1 : 3));
    const c = g.index ? g.index.count : g.attributes.position.count; for (let i = 0; i < c; i++) ix[b + i] = (g.index ? g.index.getX(i) : i) + a;
    a += g.attributes.position.count; b += c;
  }
  for (const k in A) out.setAttribute(k, new T.BufferAttribute(A[k], k === 'uv' ? 2 : k === 'ao' ? 1 : 3)); out.setIndex(new T.BufferAttribute(ix, 1)); return out;
}
/* polyline with true fillets: [axial, radius, fillet] */
function fillet(pts, n = 6) {
  const out = [];
  pts.forEach((p, i) => {
    const r = p[2] || 0; if (!r || i === 0 || i === pts.length - 1) { out.push([p[0], p[1]]); return; }
    const a = pts[i - 1], b = pts[i + 1]; let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
    const la = hypot(ax, ay), lb = hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
    const th = Math.acos(clamp(ax * bx + ay * by, -1, 1)), t = min(r / Math.tan(th / 2), la * .5, lb * .5), R = t * Math.tan(th / 2);
    let mx = ax + bx, my = ay + by; const ml = hypot(mx, my); mx /= ml; my /= ml; const h = R / sin(th / 2), cx = p[0] + mx * h, cy = p[1] + my * h;
    let s = atan2(p[1] + ay * t - cy, p[0] + ax * t - cx), e = atan2(p[1] + by * t - cy, p[0] + bx * t - cx); let d = e - s; if (d > PI) d -= TAU; if (d < -PI) d += TAU;
    for (let k = 0; k <= n; k++) out.push([cx + R * cos(s + d * k / n), cy + R * sin(s + d * k / n)]);
  });
  return out;
}
/* solid of revolution about X. Profile runs centre-out, then away from the viewer. */
function revolve(prof, seg = 160, o = {}) {
  const L = [0]; for (let i = 1; i < prof.length; i++) L.push(L[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const ru = o.ru || 1, rv = o.rv || 1 / L[L.length - 1];
  return gridGeo(seg, prof.length - 1, (i, j) => { const t = i / seg * TAU, [a, r] = prof[j]; return [a, r * cos(t), r * sin(t)]; },
    { closeU: true, closeV: o.closeV, uv: (i, j) => [i / seg * ru, L[j] * rv], ao: o.ao && ((i, j) => o.ao(prof[j][0], prof[j][1])), flip: o.flip });
}
const disc = (a, r0, r1, n = 1) => { const p = []; for (let i = 0; i <= n; i++) p.push([a, lerp(r0, r1, i / n)]); return p; };

/* -- procedural material textures, rendered once on the GPU -- */
function bakeTex(renderer, w, h, frag, aniso) {
  const rt = new T.WebGLRenderTarget(w, h, { type: T.UnsignedByteType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, anisotropy: aniso });
  fsq(renderer, new T.ShaderMaterial({ vertexShader: FSQ_V, fragmentShader: GLSL_NOISE + frag, depthTest: false, depthWrite: false }), rt); return rt.texture;
}
const FSQ_V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fsqCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsqMesh = new T.Mesh(new T.PlaneGeometry(2, 2)); fsqMesh.frustumCulled = false;
function fsq(renderer, mat, target) { fsqMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsqMesh, fsqCam); }

/* A real plain weave: over/under yarns, each a twisted bundle of filaments */
const GLSL_WEAVE = /* glsl */`
varying vec2 vUv;const float N=8.;
float pmod(float a){return mod(a,2.);}
float yarn(float ac,float al,float id,float over){            // across [-1,1], along, id, over/under
  float w=.94;float x=ac/w;float body=sqrt(max(0.,1.-x*x));
  float lift=over*.42;
  float twist=sin((al*3.+asin(clamp(x,-1.,1.))*.62)*6.2831*1.0+id*2.1);
  float fil=sin((al*3.+asin(clamp(x,-1.,1.))*.62)*6.2831*3.0+id*4.7);
  return body*(.62+.055*twist+.030*fil)+lift-(1.-step(abs(x),1.))*3.;}
vec4 weave(vec2 uv){
  vec2 g=uv*N;vec2 c=floor(g);
  g+=(vec2(vn(mod(g.yx*1.0,N)+vec2(3.,9.)),vn(mod(g.yx,N)+vec2(17.,4.)))-.5)*.0;
  vec2 f=fract(g)*2.-1.;float par=pmod(c.x+c.y)*2.-1.;
  float hw=yarn(f.x,g.y,mod(c.x,N),par*cos(f.y*1.5708));
  float hf=yarn(f.y,g.x,mod(c.y,N)+11.,-par*cos(f.x*1.5708));
  float top=step(hf,hw);float h=max(max(hw,hf),-.35);
  float id=top>.5?h11(mod(c.x,N)*3.1+1.):h11(mod(c.y,N)*5.7+7.);
  return vec4(h,id,top,0.);}
`;
function bakeTextures(renderer, q) {
  const sz = q.tex, an = 8;
  const wn = bakeTex(renderer, sz, sz, GLSL_WEAVE + `void main(){float e=1./${sz.toFixed(1)};
    float hx=weave(vUv+vec2(e,0)).x-weave(vUv-vec2(e,0)).x,hy=weave(vUv+vec2(0,e)).x-weave(vUv-vec2(0,e)).x;
    vec3 n=normalize(vec3(-hx,-hy,2.*e*N*2.2));gl_FragColor=vec4(n*.5+.5,1.);}`, an);
  const wc = bakeTex(renderer, sz, sz, GLSL_WEAVE + `void main(){vec4 w=weave(vUv);float ao=smoothstep(-.35,.95,w.x);
    float mel=vn(vUv*vec2(${(sz / 2).toFixed(1)}))*.18;gl_FragColor=vec4(mix(.10,1.,ao)*(.86+.22*w.y)-mel*.35,ao,w.z,1.);}`, an);
  /* bead-blasted aluminium: isotropic micro-pitting */
  const mn = bakeTex(renderer, sz, sz, `varying vec2 vUv;float hh(vec2 p){float s=${(sz / 2).toFixed(1)};vec2 g=p*s;vec2 i=floor(g),f=fract(g);f=f*f*(3.-2.*f);
    #define H(o) h21(mod(i+o,s))
    return mix(mix(H(vec2(0,0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y);}
    void main(){float e=1./${sz.toFixed(1)};float hx=hh(vUv+vec2(e,0))-hh(vUv-vec2(e,0)),hy=hh(vUv+vec2(0,e))-hh(vUv-vec2(0,e));
    gl_FragColor=vec4(normalize(vec3(-hx,-hy,3.4))*.5+.5,1.);}`, an);
  return { weaveN: wn, weaveC: wc, metalN: mn };
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; return t;
}

const TUNED = [];
/* -- finishes -- */
const FINISH = [
  { id: 'dawn', name: 'Dawn', note: 'Raw aluminium, oat yarn', metal: '#dcd8d2', dial: '#d9d2c8', yarn: '#cdbfae', poly: '#8c8379', chip: '#d8d3ca' },
  { id: 'noon', name: 'Noon', note: 'Ice-blue anodising, chalk yarn', metal: '#9db7c8', dial: '#aecbdc', yarn: '#dfe3e2', poly: '#7a8a94', chip: '#a9c3d2' },
  { id: 'totality', name: 'Totality', note: 'Black anodising, ember yarn', metal: '#2b2a2c', dial: '#1f1e20', yarn: '#a83412', poly: '#17161a', chip: '#1f1e20' }
];

function buildProduct(renderer, q) {
  const TX = bakeTextures(renderer, q), seg = q.seg;
  const M = {};
  const phys = (p, o) => { const m = tune(new T.MeshPhysicalMaterial(p), o); TUNED.push(m); return m; };
  const nrm = (t, s) => ({ normalMap: t, normalScale: new T.Vector2(s, s) });
  M.satin = phys({ color: '#fff', metalness: 1, roughness: .34, ...nrm(TX.metalN, .55) }, { finish: 'metal' });
  M.polish = phys({ color: '#fff', metalness: 1, roughness: .07 }, { finish: 'metal' });
  /* side wall: same satin, but with the USB-C port and microphone slots truly cut out of it */
  M.wall = phys({ color: '#fff', metalness: 1, roughness: .34, ...nrm(TX.metalN, .55) }, { finish: 'metal', cut: 1, color: `
    { float th=atan(vOP.z,vOP.y);float a=vOP.x;float R=4.;
      vec2 q=vec2((abs(th)-PI)*R,a+.27);q.x=abs(q.x);q.x-=min(q.x,.29);if(length(q)<.165)discard;
      for(int i=0;i<4;i++){float t0=.62+float(i)*1.5708;float dt=mod(th-t0+PI,6.2831853)-PI;vec2 m=vec2(abs(dt*R),a-.745);m.x-=min(m.x,.15);if(length(m)<.042)discard;} }` });
  M.dial = phys({ color: '#fff', metalness: 1, roughness: .30, anisotropy: .82, anisotropyRotation: 0 }, { finish: 'dial', rough: `
      float dr=length(vOP.yz);float lathe=sin(dr*180.)*.5+.5;float lw=clamp(1.-fwidth(dr*180.)*.35,0.,1.);
      roughnessFactor*=mix(1.,.72+.5*lathe,lw);roughnessFactor*=.92+.16*vn(vec2(dr*55.,1.));`,
    emit: `totalEmissiveRadiance+=vec3(1.,.93,.82)*uDialGlow*(smoothstep(.030,.012,abs(length(vOP.yz)-3.16))*6.+exp(-abs(length(vOP.yz)-3.16)*7.)*.25);`,
    normal: `{float r=length(vOP.yz);float g=cos(r*180.)*clamp(1.-fwidth(r*180.)*.35,0.,1.)*.05;
      float gr=smoothstep(.06,.03,abs(r-3.16))*sign(r-3.16)*-.55;normal=normalize(normal+normalize(vRad+1e-5)*(g+gr));}` });
  const fabric = (rough, o = {}) => phys({ color: '#fff', metalness: 0, roughness: rough, map: TX.weaveC, ...nrm(TX.weaveN, 1.), sheen: 1, sheenRoughness: .42, sheenColor: new T.Color(.36, .34, .32) }, { finish: 'yarn', color: 'diffuseColor.rgb=mix(uFA,uFB,swM)*sampledDiffuseColor.r*mix(.72,1.,sampledDiffuseColor.g);', rough: 'roughnessFactor=mix(1.,.78,sampledDiffuseColor.g);', ...o });
  M.yarn = fabric(.86);
  M.poly = phys({ color: '#fff', metalness: .0, roughness: .46, ...nrm(TX.metalN, .8) }, { finish: 'poly' });
  M.dark = phys({ color: '#0b0a0a', metalness: .2, roughness: .55 }, {});
  M.black = phys({ color: '#141415', metalness: 0, roughness: .62, ...nrm(TX.metalN, .9) }, {});
  M.cloth = phys({ color: '#fff', metalness: 0, roughness: .95, map: TX.weaveC }, { color: 'diffuseColor.rgb=vec3(.030,.027,.026)*(.35+.9*texture2D(map,vOP.yz*.55).r);' });
  M.foam = phys({ color: '#5b5a58', metalness: 0, roughness: 1 }, { color: 'diffuseColor.rgb*=.55+.6*vn(vWP.yz*26.+vWP.x*19.);' });
  M.copper = phys({ color: '#d4794a', metalness: 1, roughness: .24, anisotropy: .6 }, {});
  M.gold = phys({ color: '#e8bd6b', metalness: 1, roughness: .28 }, {});
  M.steel = phys({ color: '#b9bcc0', metalness: 1, roughness: .27, ...nrm(TX.metalN, .4) }, {});
  M.zinc = phys({ color: '#6d7075', metalness: 1, roughness: .40, ...nrm(TX.metalN, .6) }, {});
  M.crystal = phys({ color: '#fff', metalness: 0, roughness: .0, transmission: 1, thickness: .62, ior: 1.52, dispersion: 6, attenuationColor: new T.Color('#e4f0f2'), attenuationDistance: 5, specularIntensity: 1 }, {});
  M.crystal.transparent = false;

  const add = (g, geo, mat, o = {}) => { const m = new T.Mesh(withAO(geo), mat); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; if (o.at) m.position.set(...o.at); if (o.rot) m.rotation.set(...o.rot); g.add(m); return m; };
  const box = (x, y, z, r = .02, s = 2) => new T.RoundedBoxGeometry(x, y, z, s, r);

  /* ============ the cup, built as a stack of real parts on one axis ============ */
  function buildCup(side) {
    const cup = new T.Group(), P = {}; const part = n => { const g = new T.Group(); g.name = n; cup.add(g); P[n] = g; return g; };

    /* crystal: half an ellipsoid, the resting shape of a drop */
    const cr = part('crystal'), top = []; for (let i = 0; i <= 40; i++) { const f = i / 40 * PI / 2; top.push([.885 + .60 * cos(f), 3.675 * sin(f)]); }
    P.crystalMesh = add(cr, revolve([...top, ...fillet([[.885, 3.675], [.865, 3.66, .01], [.86, 3.5]], 3), [.86, 0]], seg), M.crystal, { cast: false, recv: false });

    /* touch film: polyimide, printed electrodes */
    const film = part('film');
    const filmTex = canvasTex(1024, 1024, (c, w) => {
      c.clearRect(0, 0, w, w); c.translate(w / 2, w / 2); const k = w / 2 / 3.6;
      c.fillStyle = 'rgba(196,120,38,.50)'; c.beginPath(); c.arc(0, 0, 3.55 * k, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(214,132,74,1)'; c.lineCap = 'butt';
      for (let r = 0; r < 4; r++) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + r * .13, rr = (1.0 + r * .56) * k; c.lineWidth = .40 * k; c.beginPath(); c.arc(0, 0, rr, a + .022 / (1 + r * .3), a + TAU / 24 - .022 / (1 + r * .3)); c.stroke(); }
      c.lineWidth = 2.2; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + .1; c.beginPath(); c.moveTo(cos(a) * .7 * k, sin(a) * .7 * k); c.lineTo(cos(a + .12) * 3.42 * k, sin(a + .12) * 3.42 * k); c.stroke(); }
      c.lineWidth = .05 * k; for (const r of [.55, .68, 3.10, 3.24, 3.38]) { c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.stroke(); }
    });
    const filmMat = phys({ color: '#fff', map: filmTex, transparent: true, metalness: .55, roughness: .3, side: T.DoubleSide, alphaTest: .02 }, {});
    add(film, new T.CircleGeometry(3.6, 96), filmMat, { rot: [0, PI / 2, 0], at: [.84, 0, 0], cast: false });
    add(film, new T.PlaneGeometry(.7, 1.5), filmMat.clone(), { rot: [0, PI / 2, 0], at: [.835, -3.9, 0], cast: false }).material = phys({ color: '#b8702a', metalness: .4, roughness: .35, transparent: true, opacity: .8, side: T.DoubleSide }, {});

    /* dial: turned aluminium with the light groove */
    const dial = part('dial');
    P.dialMesh = add(dial, revolve([...disc(.80, 0, 3.64, 30), ...fillet([[.80, 3.66], [.79, 3.68, .01], [.62, 3.68, .02], [.62, 3.2]], 3), [.62, 0]], seg), M.dial);

    /* housing: machined shell. Satin faces, diamond-cut edges */
    const H = part('housing');
    add(H, merge([revolve([[1.0, 3.715], [1.0, 3.845]], seg), revolve(fillet([[-.60, 3.985], [-.60, 4.0, .01], [-.86, 4.0, .16], [-1.06, 3.80, .08], [-1.06, 3.30]], 8), seg)]), M.satin);
    const wall = []; for (let i = 0; i <= 24; i++) { const a = lerp(.855, -.485, i / 24); wall.push([a, 4.0]); }
    add(H, revolve(wall, seg, { ru: 26, rv: 1 }), M.wall);
    add(H, merge([revolve([[1.0, 3.845], [.855, 4.0]], seg), revolve([[-.485, 4.0], [-.505, 3.975]], seg), revolve([[-.580, 3.975], [-.60, 4.0]], seg), revolve([[1.0, 3.695], [1.0, 3.715]], seg), revolve([[.78, 3.695], [1.0, 3.695]], seg, { ao: () => .7 })]), M.polish);
    add(H, revolve([[-.505, 3.975], [-.51, 3.90], [-.575, 3.90], [-.580, 3.975]], seg, { ao: () => .25 }), M.dark);
    /* interior, seen when open */
    add(H, revolve([[-1.0, 3.55], [.55, 3.55], [.60, 3.66]], seg, { ao: a => clamp(.35 + abs(a) * .5) }), M.zinc, { cast: false });
    add(H, revolve([[-1.06, 3.30], [-1.0, 3.55]], seg), M.dark, { cast: false });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; add(H, new T.CylinderGeometry(.16, .16, .9, 20), M.zinc, { rot: [0, 0, PI / 2], at: [-.3, cos(a) * 3.36, sin(a) * 3.36] }); add(H, new T.CylinderGeometry(.07, .07, .92, 12), M.dark, { rot: [0, 0, PI / 2], at: [-.3, cos(a) * 3.36, sin(a) * 3.36] }); }

    /* USB-C: chamfer, tunnel, tongue */
    const pill = (R, a0, t0, L, W, prof, mat, n = 40, flip = false) => add(H, gridGeo(n, prof.length - 1, (i, j) => { const t = i / n * TAU, [k, h] = prof[j]; const cx = (cos(t) >= 0 ? 1 : -1) * (abs(cos(t)) < 1e-4 ? 0 : 1); const px = cx * L + cos(t) * (W + k), py = sin(t) * (W + k); const a = t0 + px / R; return [a0 + py, (R + h) * cos(a), (R + h) * sin(a)]; }, { closeU: true, flip }), mat);
    pill(4, -.27, PI, .29, .165, [[-.03, -.30], [-.03, -.028], [0, .001]], M.polish);
    pill(4, -.27, PI, .29, .165, [[-.165, -.29], [-.02, -.29]], M.dark);
    pill(4, -.27, PI, .25, .035, [[-.035, -.05], [-.004, -.05], [0, -.06], [0, -.28]], M.black);
    for (let i = 0; i < 4; i++) { const t = .62 + i * PI / 2; pill(4, .745, t, .15, .042, [[-.012, -.14], [-.012, -.012], [0, .001]], M.polish, 24); pill(4, .745, t, .15, .042, [[-.042, -.10], [-.01, -.10]], M.dark, 24); }
    /* pairing key */
    pill(4, -.27, PI + .62, .22, .085, [[.018, -.03], [.014, -.004], [0, -.004], [0, .022], [-.018, .036], [-.05, .038], [-.085, .038]], M.polish, 36, true);

    /* the ring: this product's signature. A machined gimbal the cup floats inside, 2 mm clear all round */
    const ring = part('ring'), r0 = 4.20, r1 = 4.66, a0 = -.02, a1 = .62, c = .055;
    add(ring, merge([revolve([[a1, r0 + c], [a1, r1 - c]], seg), revolve([[a1 - c, r1], [a0 + c, r1]], seg, { ru: 28, rv: 1 }), revolve([[a0, r1 - c], [a0, r0 + c]], seg)]), M.satin);
    add(ring, merge([revolve([[a1, r1 - c], [a1 - c, r1]], seg), revolve([[a0 + c, r1], [a0, r1 - c]], seg), revolve([[a0, r0 + c], [a0 + c, r0]], seg), revolve([[a1 - c, r0], [a1, r0 + c]], seg), revolve([[a0 + c, r0], [a1 - c, r0]], seg)]), M.polish);
    for (const s of [-1, 1]) {
      add(ring, new T.CylinderGeometry(.13, .13, .26, 28), M.polish, { rot: [PI / 2, 0, 0], at: [.30, 0, s * 4.10] });
      add(ring, new T.CylinderGeometry(.165, .165, .02, 36), M.dark, { rot: [PI / 2, 0, 0], at: [.30, 0, s * 4.655] });
      add(ring, new T.CylinderGeometry(.145, .15, .03, 36), M.polish, { rot: [PI / 2, 0, 0], at: [.30, 0, s * 4.658] });
      add(ring, new T.CylinderGeometry(.062, .062, .034, 6), M.dark, { rot: [PI / 2, 0, 0], at: [.30, 0, s * 4.6585] });
    }
    /* neck: the ring rises into the stem as one piece of metal */
    const NJ = 26, se = (t, x, z, n) => [Math.sign(cos(t)) * pow(abs(cos(t)), 2 / n) * x, Math.sign(sin(t)) * pow(abs(sin(t)), 2 / n) * z];
    add(ring, gridGeo(48, NJ, (i, j) => {
      const f = j / NJ, y = lerp(4.40, 5.42, f), k = pow(1 - f, 2.6), z = lerp(.43, 1.35, k), x = lerp(.165, .305, k), [px, pz] = se(i / 48 * TAU, x, z, 7);
      const drop = (sqrt(max(0, 4.63 * 4.63 - pz * pz)) - 4.63) * (1 - f); return [.30 + px, y + drop, pz];
    }, { closeU: true }), M.satin);

    /* cell */
    const cell = part('cell');
    const label = canvasTex(1024, 128, (x, w, h) => { x.fillStyle = '#c9cbcd'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1b1d'; x.font = '500 34px "Mona Sans",sans-serif'; for (let i = 0; i < 2; i++) { x.fillText('HALO  Li-ion 3.85 V  720 mAh', 40 + i * 512, 76); } x.fillStyle = '#e0552a'; x.fillRect(0, 0, w, 14); });
    const lab = phys({ color: '#fff', map: label, metalness: .7, roughness: .34 }, {});
    add(cell, revolve([[.24, 2.42], [-.24, 2.42]], 96, { ru: 1 }), lab);
    add(cell, merge([revolve(fillet([[.27, 0], [.27, 2.38, .06], [.23, 2.42]], 5), 96), revolve(fillet([[-.23, 2.42], [-.27, 2.38, .06], [-.27, 0]], 5), 96)]), M.steel);
    add(cell, revolve([[.29, 0], [.29, .9], [.27, .92]], 64), M.zinc); add(cell, box(.03, .34, 1.1, .01), M.gold, { at: [.30, 1.7, .2] });
    add(cell, revolve([[.272, 1.95], [.275, 1.97], [.275, 2.08], [.272, 2.1]], 64), M.dark);

    /* logic board */
    const brd = part('board');
    const pcb = canvasTex(1024, 1024, (x, w) => {
      x.fillStyle = '#0d1112'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); const k = w / 2 / 3.3;
      x.strokeStyle = '#1e2b2c'; x.lineWidth = 3; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, r = 1.0 + rnd() * .6, R = 2.2 + rnd() * .9, b = a + (rnd() - .5) * .3; x.beginPath(); x.moveTo(cos(a) * r * k, sin(a) * r * k); x.lineTo(cos(a) * (r + .4) * k, sin(a) * (r + .4) * k); x.lineTo(cos(b) * R * k, sin(b) * R * k); x.stroke(); }
      x.fillStyle = '#c79a4e'; for (let i = 0; i < 160; i++) { const a = rnd() * TAU, r = 1 + rnd() * 2.1; x.beginPath(); x.arc(cos(a) * r * k, sin(a) * r * k, 3 + rnd() * 3, 0, TAU); x.fill(); }
      x.strokeStyle = '#c79a4e'; x.lineWidth = .1 * k; x.beginPath(); x.arc(0, 0, 3.2 * k, 0, TAU); x.stroke();
      x.fillStyle = '#9aa3a3'; x.font = '500 22px "Mona Sans",sans-serif'; x.fillText('HALO LB-2  REV 4', -1.0 * k, 2.72 * k); x.fillText('ANT', 2.45 * k, .1 * k);
    });
    const pcbM = phys({ color: '#fff', map: pcb, metalness: .25, roughness: .42 }, {});
    add(brd, new T.CircleGeometry(3.3, 128), pcbM, { rot: [0, PI / 2, 0], at: [.055, 0, 0] });
    add(brd, new T.CircleGeometry(3.3, 128), pcbM, { rot: [0, -PI / 2, 0], at: [-.055, 0, 0] });
    add(brd, revolve([[.055, 3.3], [-.055, 3.3]], 128), M.gold);
    const chip = (y, z, h, w, d = .11, txt) => { const m = add(brd, box(d, h, w, .018), M.black, { at: [.055 + d / 2, y, z] }); if (txt) { const t = canvasTex(256, 256, (x, W) => { x.fillStyle = '#8d9394'; x.font = '600 34px "Mona Sans",sans-serif'; x.textAlign = 'center'; txt.forEach((s, i) => x.fillText(s, W / 2, W / 2 - 8 + i * 40)); }); const dm = phys({ color: '#fff', map: t, transparent: true, depthWrite: false, roughness: .5 }, {}); add(brd, new T.PlaneGeometry(w * .9, h * .9), dm, { rot: [0, PI / 2, 0], at: [.057 + d, y, z], cast: false }); } return m; };
    chip(.2, -.15, 1.25, 1.25, .13, ['HALO', 'S22']); chip(1.55, .5, .55, .8, .09); chip(-1.45, -.7, .7, .7, .1, ['DAC']); chip(-1.3, 1.1, .5, .9, .09); chip(.5, 1.75, .8, .45, .1); chip(.3, -1.85, .9, .5, .1);
    add(brd, box(.16, .3, .95, .03), M.steel, { at: [.13, -2.3, .3] }); add(brd, box(.14, .55, .7, .03), M.steel, { at: [.12, 2.05, -1.1] });
    const smd = new T.InstancedMesh(withAO(box(.06, .055, .1, .008, 1)), M.zinc, 150), mm = new T.Matrix4(), qq = new T.Quaternion(), ax = V3(1, 0, 0); let ni = 0;
    for (let i = 0; i < 900 && ni < 150; i++) { const a = rnd() * TAU, r = .95 + rnd() * 2.1, y = cos(a) * r, z = sin(a) * r; if ([[.2, -.15, .85], [1.55, .5, .55], [-1.45, -.7, .55], [-1.3, 1.1, .6], [.5, 1.75, .5], [.3, -1.85, .55], [-2.3, .3, .6], [2.05, -1.1, .5]].some(b => hypot(y - b[0], z - b[1]) < b[2])) continue; qq.setFromAxisAngle(ax, rnd() > .5 ? 0 : PI / 2); mm.compose(V3(.085, y, z), qq, V3(1, .8 + rnd() * .7, .8 + rnd() * .7)); smd.setMatrixAt(ni++, mm); }
    smd.castShadow = true; smd.receiveShadow = true; brd.add(smd);

    /* motor: steel cup, damped vents, neodymium */
    const mot = part('motor');
    add(mot, revolve(fillet([[.32, 0], [.32, .5, .04], [.22, .56, .04], [.22, 1.2, .05], [.34, 1.28, .06], [.34, 1.62, .1], [-.18, 1.62, .05], [-.18, 1.3]], 6), 128), M.steel);
    add(mot, revolve([[-.10, .0], [-.10, 1.02], [-.32, 1.02], [-.32, 0]], 96), M.zinc); add(mot, revolve([[-.12, 1.2], [-.4, 1.2], [-.4, 1.1], [-.12, 1.1]], 96), M.copper);
    add(mot, revolve(fillet([[.05, 1.62], [.05, 2.10, .05], [-.12, 2.30, .05], [-.30, 2.30, .03], [-.30, 2.1]], 5), 128), M.black);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; add(mot, new T.CylinderGeometry(.115, .115, .02, 20), M.cloth, { rot: [0, 0, PI / 2], at: [.055, cos(a) * 1.86, sin(a) * 1.86] }); add(mot, new T.CylinderGeometry(.075, .075, .02, 16), M.dark, { rot: [0, 0, PI / 2], at: [.222, cos(a + .13) * .88, sin(a + .13) * .88] }); }

    /* diaphragm: dome, surround, coil */
    const dia = part('diaphragm'), dp = []; for (let i = 0; i <= 14; i++) { const f = i / 14; dp.push([.10 + .20 * sqrt(max(0, 1 - f * f * .96)), 1.12 * f]); }
    dp.push([.125, 1.16]); for (let i = 0; i <= 16; i++) { const f = i / 16; dp.push([.12 + .13 * sin(f * PI), 1.2 + .74 * f]); }
    const corr = gridGeo(240, dp.length - 1, (i, j) => { const t = i / 240 * TAU, [a, r] = dp[j]; const w = smooth(1.2, 1.4, r) * (1 - smooth(1.75, 1.94, r)); return [a + w * .014 * sin(t * 40 + r * 9), r * cos(t), r * sin(t)]; }, { closeU: true });
    add(dia, corr, phys({ color: '#e2a77e', metalness: 1, roughness: .20, side: T.DoubleSide }, {}));
    add(dia, revolve([[.13, 1.94], [.13, 2.12], [.02, 2.12], [.02, 1.94]], 128), M.copper);
    add(dia, revolve([[.10, 1.18], [-.30, 1.18], [-.30, 1.10], [.10, 1.10]], 96), M.copper);

    /* baffle */
    const baf = part('baffle');
    add(baf, revolve(fillet([[.10, 1.9], [.10, 3.2, .06], [-.04, 3.38, .06], [-.14, 3.38, .03], [-.14, 1.9]], 5), 128), M.poly);
    const holes = []; for (let r = 0; r < 9; r++) { const n = r ? r * 6 : 1; for (let i = 0; i < n; i++) { const a = i / n * TAU + r * .2; holes.push([cos(a) * r * .215, sin(a) * r * .215]); } }
    const grillTex = canvasTex(1024, 1024, (x, w) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = '#000'; x.translate(w / 2, w / 2); const k = w / 2 / 1.95; for (const [a, b] of holes) { x.beginPath(); x.arc(a * k, b * k, .075 * k, 0, TAU); x.fill(); } }, false);
    add(baf, new T.CircleGeometry(1.95, 96), phys({ color: '#fff', metalness: 1, roughness: .3, alphaMap: grillTex, alphaTest: .5, side: T.DoubleSide }, { finish: 'metal' }), { rot: [0, PI / 2, 0], at: [.02, 0, 0] });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; add(baf, new T.CylinderGeometry(.13, .13, .10, 24), M.steel, { rot: [0, 0, PI / 2], at: [.09, cos(a) * 2.95, sin(a) * 2.95] }); }
    add(baf, box(.12, .3, .3, .02), M.gold, { at: [.12, 0, 2.35] });

    /* cushion: woven sleeve over foam, held by magnets */
    const cus = part('cushion'), NV = 72, NU = q.cush;
    const cp = f => { const n = 2.7, C = cos(f), S = sin(f); const a = -2.10 + Math.sign(C) * pow(abs(C), 2 / n) * .94, r = 3.13 + Math.sign(S) * pow(abs(S), 2 / n) * .80; return [a, r + (a < -2.2 ? -.05 * smooth(-2.2, -3.0, a) : 0)]; };
    const cL = [0]; for (let j = 1; j <= NV; j++) { const a = cp(j / NV * TAU), b = cp((j - 1) / NV * TAU); cL.push(cL[j - 1] + hypot(a[0] - b[0], a[1] - b[1])); }
    const tile = .86, uu = Math.round(TAU * 3.3 / tile), vv = Math.round(cL[NV] / tile);
    add(cus, gridGeo(NU, NV, (i, j) => {
      const t = i / NU * TAU, [a, r] = cp(j / NV * TAU), w = (sin(t * 5 + 1) * .5 + sin(t * 11 + 2.2) * .3 + sin(t * 23 + a * 2) * .18) * .022 * smooth(-1.3, -2.6, a);
      const s = smooth(-1.6, -3.04, a); return [a + w - s * .10 * cos(t * 2 + .4), (r + w) * cos(t), (r + w) * sin(t)];
    }, { closeU: true, closeV: true, uv: (i, j) => [i / NU * uu, cL[j] / cL[NV] * vv], ao: (i, j) => { const [a, r] = cp(j / NV * TAU); return clamp(1 - smooth(2.75, 2.3, r) * .55 - smooth(-1.45, -1.15, a) * .5, .2, 1); } }), M.yarn);
    /* piping at the seam, and the magnetic carrier */
    const pip = []; for (let i = 0; i <= 10; i++) { const f = i / 10 * TAU; pip.push([-1.245 + cos(-f + PI / 2) * .055, 3.86 + sin(-f + PI / 2) * .055]); }
    add(cus, revolve(pip.reverse(), seg, { closeV: true, ru: 60, rv: 1 }), M.yarn);
    add(cus, revolve(fillet([[-1.075, 2.4], [-1.075, 3.72, .03], [-1.23, 3.78, .03], [-1.24, 3.4]], 4), seg, { ao: () => .5 }), M.dark);
    /* speaker cloth with the side letter */
    add(cus, revolve([[-1.55, 2.48], [-1.50, 2.3], [-1.46, 0]].map(p => p), 96, { flip: false, ao: () => .55 }), M.cloth, { cast: false });
    add(cus, revolve([[-1.44, 0], [-1.48, 2.3], [-1.53, 2.5]], 96), M.dark, { cast: false });
    const let_ = canvasTex(256, 256, (x, w) => { x.fillStyle = '#d8d0c4'; x.font = '300 190px "Anybody",sans-serif'; x.textAlign = 'center'; x.fillText(side > 0 ? 'R' : 'L', w / 2, 195); });
    const lm = add(cus, new T.PlaneGeometry(1.7, 1.7), phys({ color: '#fff', map: let_, transparent: true, depthWrite: false, roughness: .9 }, {}), { rot: [0, -PI / 2, 0], at: [-1.57, 0, 0], cast: false }); lm.scale.x = side;

    return { g: cup, P };
  }

  /* ============ headband ============ */
  const band = new T.Group(), A = 7.10, B = 8.40, Y0 = 6.15, NE = 2.28;
  const path = f => { const C = cos(f), S = sin(f); return [Math.sign(C) * pow(abs(C), 2 / NE) * A, Y0 + pow(abs(S), 2 / NE) * B]; };
  /* resample by arc length so the metal and the yarn never stretch */
  const PN = 900, ps = [], pl = [0]; for (let i = 0; i <= PN; i++) { ps.push(path(i / PN * PI)); if (i) pl.push(pl[i - 1] + hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1])); }
  const LEN = pl[PN], at = s => { s = clamp(s, 0, LEN); let lo = 0, hi = PN; while (hi - lo > 1) { const m = (lo + hi) >> 1; pl[m] <= s ? lo = m : hi = m; } const f = (s - pl[lo]) / (pl[hi] - pl[lo] || 1); return [lerp(ps[lo][0], ps[hi][0], f), lerp(ps[lo][1], ps[hi][1], f)]; };
  const frame = s => { const p = at(s), a = at(s - .12), b = at(s + .12); let tx = b[0] - a[0], ty = b[1] - a[1]; const l = hypot(tx, ty); tx /= l; ty /= l; return [p[0], p[1], ty, -tx]; };  // point + outward normal
  const NB = q.band, u_ = i => i / NB * 2 - 1;                         // -1..1 along the band
  const W = u => lerp(1.34, .56, smooth(.10, .98, abs(u))), TH = u => lerp(.20, .40, smooth(.62, .97, abs(u)));
  const strip = (pts, n, o = {}) => gridGeo(NB, n, (i, j) => { const u = u_(i), [x, y, nx, ny] = frame((u + 1) / 2 * LEN), [z, h] = pts(u, j / n); return [x + nx * h, y + ny * h, z]; }, { flip: true, uv: (i, j) => [(i / NB) * 40, j / n * 3], ...o });
  const c0 = .05, crown = (u, z) => .10 * (1 - pow(z / W(u), 2)) * (1 - smooth(.6, .95, abs(u)));
  add(band, merge([
    strip((u, f) => { const w = W(u) - c0, z = lerp(-w, w, f); return [z, TH(u) + crown(u, z)]; }, 14),
    strip((u, f) => [W(u), lerp(TH(u) - c0, c0, f)], 1), strip((u, f) => [-W(u), lerp(c0, TH(u) - c0, f)], 1),
    strip((u, f) => [lerp(W(u) - c0, -W(u) + c0, f), 0], 2)]), M.satin);
  add(band, merge([
    strip((u, f) => [lerp(W(u) - c0, W(u), f), lerp(TH(u) + crown(u, W(u) - c0), TH(u) - c0, f)], 1), strip((u, f) => [lerp(-W(u), -W(u) + c0, f), lerp(TH(u) - c0, TH(u) + crown(u, W(u) - c0), f)], 1),
    strip((u, f) => [lerp(W(u), W(u) - c0, f), lerp(c0, 0, f)], 1), strip((u, f) => [lerp(-W(u) + c0, -W(u), f), lerp(0, c0, f)], 1)]), M.polish);
  /* woven pad, tailored: it swells from nothing, holds, and tucks away */
  const PU = .80, dp = u => .92 * pow(max(0, 1 - pow(abs(u) / PU, 3.2)), .62), PB = q.band;
  add(band, gridGeo(PB, 40, (i, j) => {
    const u = (i / PB * 2 - 1) * PU, [x, y, nx, ny] = frame((u + 1) / 2 * LEN), d = dp(u), f = j / 40 * TAU, n = 3.1, C = cos(f), S = sin(f), w = (W(u) - .085);
    const z = -Math.sign(C) * pow(abs(C), 2 / n) * w, h = -.03 - d * .5 + Math.sign(S) * pow(abs(S), 2 / n) * d * .5; return [x + nx * h, y + ny * h, z];
  }, { closeV: true, flip: true, uv: (i, j) => [i / PB * PU * LEN / .86, j / 40 * 6], ao: (i, j) => { const S = sin(j / 40 * TAU); return clamp(1 - smooth(.2, .95, S) * .7, .25, 1); } }), M.yarn);
  /* sleeve mouths, stems, engraving */
  for (const s of [-1, 1]) {
    add(band, box(.44, .07, 1.17, .025, 3), M.polish, { at: [s * (A + .20), Y0 + .01, 0] });
    add(band, box(.30, .02, .98, .008), M.dark, { at: [s * (A + .20), Y0 - .04, 0] });
  }
  const stems = [1, -1].map(s => {
    const g = new T.Group(); add(g, box(.225, 2.2, .78, .05, 3), M.polish, { at: [0, 6.3, 0] });
    for (let i = 0; i < 7; i++) add(g, box(.232, .018, .30, .004, 1), M.dark, { at: [0, 5.62 + i * .13, 0] });
    add(g, box(.30, .05, .86, .02), M.dark, { at: [0, 5.44, 0] });
    return g;
  });

  /* ============ assembly ============ */
  const root = new T.Group(), CX = 7.0, sides = [1, -1].map((s, i) => {
    const cup = buildCup(s), pivot = new T.Group(), mir = new T.Group(); pivot.position.set(s * CX, 0, 0); mir.scale.x = s;
    const gim = new T.Group(); const { g, P } = cup; mir.add(gim); pivot.add(mir); root.add(pivot);
    /* the ring hangs from the stem; everything else floats inside it */
    gim.add(P.ring); const float = new T.Group(); for (const k of ['crystal', 'film', 'dial', 'housing', 'cell', 'board', 'motor', 'diaphragm', 'baffle', 'cushion']) float.add(P[k]); gim.add(float);
    const stem = stems[i]; stem.position.set(s * (CX + .30), 0, 0); root.add(stem);
    return { s, pivot, mir, gim, float, P, stem };
  });
  root.add(band);
  band.children.forEach(m => { m.position.x -= 0; });

  /* closed-state positions of the inner stack */
  const HOME = { crystal: 0, film: 0, dial: 0, housing: 0, ring: 0, cell: .22, board: -.22, motor: -.70, diaphragm: -.98, baffle: -1.22, cushion: 0 };
  /* open-state offsets, outermost first */
  const OPEN = { crystal: 13.6, film: 10.9, dial: 8.2, housing: 3.7, ring: 3.7, cell: .1, board: -2.6, motor: -5.6, diaphragm: -7.8, baffle: -10.4, cushion: -12.4 };
  const ORDER = ['crystal', 'film', 'dial', 'housing', 'cell', 'board', 'motor', 'diaphragm', 'baffle', 'cushion'];
  return { root, band, sides, M, HOME, OPEN, ORDER, CX };
}
/* swap finishes: A is what you see, B is what flows in */
function setFinish(a, b) {
  for (const m of TUNED) { const k = m.userData.o.finish; if (!k) continue; m.userData.A.value.set(FINISH[a][k]); m.userData.B.value.set(FINISH[b][k]); }
}
