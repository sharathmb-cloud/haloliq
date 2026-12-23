/* ------------------------------ stage & render graph --------------------- */
const canvas = $('#gl');
const coarse = matchMedia('(pointer:coarse)').matches, REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const small = min(innerWidth, innerHeight) < 600;
const Q = small || coarse
  ? { dpr: 2, budget: 1.5e6, seg: 128, cush: 150, band: 90, tex: 512, shadow: 1024, taps: 18, trans: .6, ms: 4, dirs: 3, steps: 52 }
  : { dpr: 2, budget: 3.4e6, seg: 220, cush: 260, band: 170, tex: 1024, shadow: 2048, taps: 36, trans: .6, ms: 4, dirs: 3, steps: 72 };
const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.autoClear = true; renderer.info.autoReset = false;
renderer.transmissionResolutionScale = Q.trans; renderer.setPixelRatio(1);
const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 4, 220);

/* bake the studio into a prefiltered environment */
{
  const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(10, 64, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vD;' + GLSL_STUDIO + 'void main(){gl_FragColor=vec4(studio(normalize(vD)),1.);}' })));
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0, .1, 100).texture;
}
const bg = new T.Mesh(new T.PlaneGeometry(2, 2), skyMat); bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);
const keyL = new T.DirectionalLight('#fff', 1); keyL.castShadow = true; keyL.shadow.mapSize.set(Q.shadow, Q.shadow); keyL.shadow.bias = -.0006; keyL.shadow.normalBias = .035; keyL.shadow.radius = 3.2; scene.add(keyL, keyL.target);
const backL = new T.DirectionalLight('#fff', 0); scene.add(backL, backL.target);
aoMat.defines.DIRS = Q.dirs; dofMat.defines.TAPS = Q.taps; resolveMat.defines.STEPS = Q.steps;
const H = buildProduct(renderer, Q); scene.add(H.root); setFinish(0, 0);
/* the liquid film that replaces the crystal once sound begins */
{
  const nu = small ? 220 : 360, nv = small ? 110 : 180;
  const g = gridGeo(nu, nv, (i, j) => { const t = i / nu * TAU, r = j / nv; return [.885 + .60 * sqrt(max(0, 1 - r * r)), 3.675 * r * cos(t), 3.675 * r * sin(t)]; }, { closeU: true, uv: (i, j) => [j / nv * cos(i / nu * TAU), j / nv * sin(i / nu * TAU)] });
  H.film = new T.Mesh(g, cymMat); H.film.visible = false; H.sides[0].float.add(H.film);
}
const RT = {};
const mkRT = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, ...o });
let VW = 1, VH = 1, dpr = 1, PW = 1, PH = 1, portrait = 0;
function allocate() {
  for (const k in RT) { (Array.isArray(RT[k]) ? RT[k] : [RT[k]]).forEach(r => { r.depthTexture && r.depthTexture.dispose(); r.dispose(); }); delete RT[k]; }
  PW = max(2, Math.round(VW * dpr)); PH = max(2, Math.round(VH * dpr)); renderer.setSize(PW, PH, false);
  RT.scene = mkRT(PW, PH, { depthBuffer: true, samples: Q.ms }); RT.scene.depthTexture = new T.DepthTexture(PW, PH, T.UnsignedIntType);
  const mip = { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter };
  RT.color = mkRT(PW, PH, mip); RT.lens = mkRT(PW, PH, mip); renderer.initRenderTarget(RT.color); renderer.initRenderTarget(RT.lens);   // mip chains must exist before mipmapping is toggled
  const aw = PW >> 1, ah = PH >> 1; RT.sky = mkRT(aw, ah); RT.blur = mkRT(aw, ah); RT.ao = mkRT(aw, ah); RT.aoB = mkRT(aw, ah);
  RT.down = []; RT.up = []; let w = PW, h = PH; const n = small ? 5 : 6; for (let i = 0; i < n; i++) { w = max(2, w >> 1); h = max(2, h >> 1); RT.down.push(mkRT(w, h)); if (i < n - 1) RT.up.push(mkRT(w, h)); }
  const rw = PW >> 2, rh = PH >> 2; RT.r0 = mkRT(rw, rh); RT.r1 = mkRT(rw, rh);
}
const wv = V3(), wq = new T.Quaternion(), m4 = new T.Matrix4();
function render(X) {
  const R = renderer; R.info.reset();
  camU.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); camU.uIVP.value.copy(camU.uVP.value).invert(); camU.uCam.value.copy(camera.position); camU.uNear.value = camera.near; camU.uFar.value = camera.far; camU.uRes.value.set(PW, PH);
  fsq(R, softMat, RT.sky); skyU.tSky.value = RT.sky.texture; skyMat.uniforms.tSky.value = RT.sky.texture; R.setRenderTarget(RT.scene); R.clear(); R.render(scene, camera);
  const D = RT.scene.depthTexture;
  if (X.ao > .01) { aoMat.uniforms.tDepth.value = D; aoMat.uniforms.uRes.value.set(PW >> 1, PH >> 1); fsq(R, aoMat, RT.ao); aoBlur.uniforms.tA.value = RT.ao.texture; aoBlur.uniforms.uPx.value.set(2 / PW, 2 / PH); fsq(R, aoBlur, RT.aoB); }
  const dof = X.aperture > .004; 
  Object.assign(resolveMat.uniforms.tScene, { value: RT.scene.texture }); resolveMat.uniforms.tDepth.value = D; resolveMat.uniforms.tAO.value = RT.aoB.texture; resolveMat.uniforms.uAO.value = X.ao > .01 ? X.ao : 0; fsq(R, resolveMat, RT.color);
  let src = RT.color; if (dof) { dofMat.uniforms.tC.value = RT.color.texture; dofMat.uniforms.tDepth.value = D; dofMat.uniforms.uAp.value = X.aperture; dofMat.uniforms.uFoc.value = X.focus; fsq(R, dofMat, RT.blur); dofMix.uniforms.tC.value = RT.color.texture; dofMix.uniforms.tB.value = RT.blur.texture; dofMix.uniforms.tDepth.value = D; fsq(R, dofMix, RT.lens); src = RT.lens; }
  brightMat.uniforms.tC.value = src.texture; brightMat.uniforms.uPx.value.set(1 / PW, 1 / PH); fsq(R, brightMat, RT.down[0]);
  for (let i = 1; i < RT.down.length; i++) { const s = RT.down[i - 1]; downMat.uniforms.tC.value = s.texture; downMat.uniforms.uPx.value.set(1 / s.width, 1 / s.height); fsq(R, downMat, RT.down[i]); }
  let u = RT.down[RT.down.length - 1]; for (let i = RT.up.length - 1; i >= 0; i--) { upMat.uniforms.tC.value = u.texture; upMat.uniforms.tD.value = RT.down[i].texture; upMat.uniforms.uPx.value.set(.5 / u.width, .5 / u.height); upMat.uniforms.uW.value = .82; fsq(R, upMat, RT.up[i]); u = RT.up[i]; }
 
  const sx = S.uSun.value.x / S.uAsp.value + .5, sy = S.uSun.value.y + .5;
  if (X.rays > .01) { rayMat.uniforms.uC.value.set(sx, sy); rayMat.uniforms.tC.value = RT.down[1].texture; rayMat.uniforms.uL.value = .93; rayMat.uniforms.uD.value = .93; fsq(R, rayMat, RT.r0); rayMat.uniforms.tC.value = RT.r0.texture; rayMat.uniforms.uL.value = .98797; rayMat.uniforms.uD.value = 1; fsq(R, rayMat, RT.r1); }
 
  const f = finalMat.uniforms; f.tC.value = src.texture; f.tBloom.value = RT.up[0].texture; f.tRay.value = RT.r1.texture; f.uRes.value.set(PW, PH); f.uBloom.value = X.bloom; f.uRays.value = X.rays > .01 ? X.rays : 0; f.uExp.value = X.exposure; f.uVig.value = X.vignette; f.uDpr.value = dpr;
  f.uSunPx.value.set(sx * PW, sy * PH, X.sunUI);
  fsq(R, finalMat, null);
}
