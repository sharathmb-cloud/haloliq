/* ---------------------------- 2. light & glass --------------------------- */
const GLSL_NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
`;

/* The studio. One HDR environment, three independent light groups packed into RGB:
   r = key softboxes, g = ambient sky, b = rim (what is left when the sun is covered).
   It lives in camera space: the product turns inside a fixed set, exactly like a shoot. */
const GLSL_STUDIO = /* glsl */`
float sbox(vec3 d,vec3 c,vec3 up,vec2 s,float soft){
  c=normalize(c);vec3 u=normalize(cross(up,c)),v=cross(c,u);float z=dot(d,c);if(z<=.001)return 0.;
  vec2 q=vec2(dot(d,u),dot(d,v))/z;vec2 a=smoothstep(s+soft,s-soft,abs(q));return a.x*a.y;}
vec3 studio(vec3 d){
  float key=0.;
  key+=7.5*sbox(d,vec3(-.35,1.,.30),vec3(0,0,1),vec2(.95,.42),.10);
  key+=9.0*sbox(d,vec3(1.,.28,.42),vec3(0,1,0),vec2(.10,1.05),.04);
  key+=5.0*sbox(d,vec3(-1.,.10,.55),vec3(0,1,0),vec2(.20,.95),.10);
  key+=2.4*sbox(d,vec3(.25,.35,1.),vec3(0,1,0),vec2(.34,.20),.16);
  key+=1.3*sbox(d,vec3(0.,-1.,.35),vec3(0,0,1),vec2(1.1,.22),.20);
  float amb=mix(.10,.95,smoothstep(-.75,.35,d.y))*mix(1.,.55,smoothstep(.3,1.,d.y));
  amb*=mix(1.,.42,smoothstep(-.1,.95,d.z)*smoothstep(.9,.1,abs(d.y+.05)));
  float rim=0.;
  rim+=10.*sbox(d,vec3(-.72,.30,-1.),vec3(0,1,0),vec2(.10,1.2),.06);
  rim+=10.*sbox(d,vec3(.72,.30,-1.),vec3(0,1,0),vec2(.10,1.2),.06);
  rim+=7.*sbox(d,vec3(0.,1.,-.75),vec3(0,0,1),vec2(1.3,.10),.06);
  return vec3(key,amb,rim);
}`;
const GLSL_RELIGHT = /* glsl */`
uniform vec3 uKey,uEnvHi,uEnvLo,uRim;uniform mat3 uStage;
vec3 relight(vec3 m,float y){return m.r*uKey+m.g*mix(uEnvLo,uEnvHi,smoothstep(-.55,.65,y))+m.b*uRim;}
`;

/* Uniforms shared by every material in the film */
const U = {
  uTime: { value: 0 }, uRes: { value: new T.Vector2(1, 1) },
  uKey: { value: new T.Vector3(1, 1, 1) }, uEnvHi: { value: new T.Vector3(1, 1, 1) }, uEnvLo: { value: new T.Vector3(1, 1, 1) }, uRim: { value: new T.Vector3() },
  uStage: { value: new T.Matrix3() },
  uHaze: { value: new T.Vector3(1, 1, 1) }, uHazeR: { value: new T.Vector3(50, 40, 0) },   // near, range, amount
  uSweep: { value: 1 }, uSweepDir: { value: V3(1, 0, 0) },
  uDialGlow: { value: 0 }
};

/* Extends MeshPhysicalMaterial with: relightable studio, aerial haze, liquid finish sweep, baked occlusion */
function tune(mat, o = {}) {
  mat.userData.o = o;
  if (o.finish) { mat.userData.A = { value: new T.Color() }; mat.userData.B = { value: new T.Color() }; }
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uKey: U.uKey, uEnvHi: U.uEnvHi, uEnvLo: U.uEnvLo, uRim: U.uRim, uStage: U.uStage, uHaze: U.uHaze, uHazeR: U.uHazeR, uSweep: U.uSweep, uSweepDir: U.uSweepDir, uTime: U.uTime, uDialGlow: U.uDialGlow });
    if (o.finish) { s.uniforms.uFA = mat.userData.A; s.uniforms.uFB = mat.userData.B; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vOP;attribute float ao;varying float vAO;varying vec3 vRad;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wpP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wpP=instanceMatrix*wpP;
        #endif
        vOP=transformed;vWP=(modelMatrix*wpP).xyz;vAO=ao;vRad=normalMatrix*vec3(0.,transformed.yz);`);
    let env = T.ShaderChunk.envmap_physical_pars_fragment
      .replace('vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );', 'vec3 sd=uStage*worldNormal;vec4 envMapColor=vec4(relight(textureLod(envMap,envMapRotation*sd,ENVMAP_MAX_LOD).rgb,sd.y),1.);')
      .replace('vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );', 'vec3 sd=uStage*reflectVec;vec4 envMapColor=vec4(relight(textureLod(envMap,envMapRotation*sd,roughnessToMip(roughness)).rgb,sd.y),1.);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP;varying vec3 vOP;varying float vAO;varying vec3 vRad;
        uniform vec3 uHaze,uHazeR,uSweepDir;uniform float uSweep,uTime,uDialGlow;
        ${o.finish ? 'uniform vec3 uFA,uFB;' : ''}
        ${GLSL_RELIGHT}${GLSL_NOISE}`)
      .replace('#include <envmap_physical_pars_fragment>', env)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${o.finish ? `
        float swN=vn(vWP.yz*.9+uTime*.5)*.9+vn(vWP.yz*2.7-uTime*.8)*.35;
        float swD=dot(vWP,uSweepDir)+swN*1.4-(uSweep*2.-1.)*13.;
        float swM=1.-smoothstep(-.06,.06,swD);
        float swE=exp(-swD*swD*9.)*step(.001,uSweep)*step(uSweep,.999);
        diffuseColor.rgb*=mix(uFA,uFB,swM);` : ''}
        ${o.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${o.rough || ''}
        ${o.finish ? 'roughnessFactor=mix(roughnessFactor,.04,clamp(swE,0.,1.));' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${o.emit || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${o.normal || ''}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse*=vAO;reflectedLight.indirectSpecular*=mix(vAO,1.,.25*(1.-roughnessFactor));reflectedLight.directDiffuse*=mix(1.,vAO,.6);reflectedLight.directSpecular*=mix(1.,vAO,.6);`)
      .replace('#include <opaque_fragment>', `
        ${o.finish ? 'outgoingLight+=uKey*swE*.35;' : ''}
        float hz=clamp((length(vViewPosition)-uHazeR.x)/uHazeR.y,0.,1.);
        outgoingLight=mix(outgoingLight,uHaze,(1.-exp(-hz*2.2))*uHazeR.z);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => JSON.stringify(o);
  return mat;
}
