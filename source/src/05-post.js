/* --------------------------- 5. liquid glass & post ---------------------- */
const GLSL_CAM = /* glsl */`
uniform mat4 uVP,uIVP;uniform vec3 uCam;uniform vec2 uRes;uniform float uNear,uFar;
float viewZ(float d){float n=d*2.-1.;return 2.*uNear*uFar/(uFar+uNear-n*(uFar-uNear));}
vec3 worldAt(vec2 uv,float d){vec4 q=uIVP*vec4(uv*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
vec2 proj(vec3 p){vec4 q=uVP*vec4(p,1.);return q.xy/q.w*.5+.5;}
`;
const camU = { uVP: { value: new T.Matrix4() }, uIVP: { value: new T.Matrix4() }, uCam: { value: V3() }, uRes: { value: new T.Vector2() }, uNear: { value: 1 }, uFar: { value: 200 } };
const lightU = { uKey: U.uKey, uEnvHi: U.uEnvHi, uEnvLo: U.uEnvLo, uRim: U.uRim, uStage: U.uStage };
const pass = (frag, uniforms, defines) => new T.ShaderMaterial({ vertexShader: FSQ_V, fragmentShader: 'varying vec2 vUv;' + frag, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, blending: T.NoBlending });

/* ground-truth-style ambient occlusion from depth: crevices, seams, cushion against metal */
const aoMat = pass(GLSL_CAM + /* glsl */`
uniform sampler2D tDepth;uniform float uRad;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  float d=texture2D(tDepth,vUv).r;if(d>=.99999){gl_FragColor=vec4(1.,1.,0.,1.);return;}
  vec2 px=1./uRes;vec3 P=worldAt(vUv,d);
  vec3 a=worldAt(vUv+vec2(px.x,0.),texture2D(tDepth,vUv+vec2(px.x,0.)).r)-P,b=P-worldAt(vUv-vec2(px.x,0.),texture2D(tDepth,vUv-vec2(px.x,0.)).r);
  vec3 c=worldAt(vUv+vec2(0.,px.y),texture2D(tDepth,vUv+vec2(0.,px.y)).r)-P,e=P-worldAt(vUv-vec2(0.,px.y),texture2D(tDepth,vUv-vec2(0.,px.y)).r);
  vec3 dx=dot(a,a)<dot(b,b)?a:b,dy=dot(c,c)<dot(e,e)?c:e;vec3 N=normalize(cross(dx,dy));vec3 V=normalize(uCam-P);
  float z=viewZ(d);vec2 R=vec2(uVP[0][0],1.);float scr=uRad/z*2.75;float n0=ign(gl_FragCoord.xy),occ=0.;
  for(int i=0;i<DIRS;i++){float an=(float(i)+n0)*3.14159265/float(DIRS);vec2 dir=vec2(cos(an)*uRes.y/uRes.x,sin(an));
    for(int s=-1;s<=1;s+=2){float h=0.;for(int j=1;j<=4;j++){float f=(float(j)-.5+fract(n0*7.3)*.5)/4.;vec2 uv=vUv+dir*float(s)*scr*f*f;
      float q=texture2D(tDepth,uv).r;vec3 w=worldAt(uv,q)-P;float l=length(w);float fall=clamp(1.-l*l/(uRad*uRad),0.,1.);h=max(h,(dot(w/l,N)-.08)*fall);}
      occ+=h;}}
  occ/=float(DIRS*2);gl_FragColor=vec4(pow(clamp(1.-occ*1.15,0.,1.),1.35),z/uFar,0.,1.);}`,
  { ...camU, uRes: { value: new T.Vector2() }, tDepth: { value: null }, uRad: { value: 1.3 } }, { DIRS: 4 });
const aoBlur = pass(/* glsl */`uniform sampler2D tA;uniform vec2 uPx;void main(){vec2 c=texture2D(tA,vUv).rg;float s=0.,w=0.;
  for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 q=texture2D(tA,vUv+vec2(float(x),float(y))*uPx).rg;float k=exp(-abs(q.g-c.g)*1800.)*exp(-float(x*x+y*y)*.16);s+=q.r*k;w+=k;}
  gl_FragColor=vec4(s/w,c.g,0.,1.);}`, { tA: { value: null }, uPx: { value: new T.Vector2() } });

/* The real thing: a signed-distance liquid, ray-marched.
   Each ray meets the surface, bends by Snell's law, crosses the volume to the far side, bends again,
   and lands on whatever is actually behind it. Red, green and blue take their own paths.               */
const liqU = { uBl: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4(0, 0, 0, 0)) }, uLens: { value: new T.Vector4(.6, 3.675, 0, 0) }, uK: { value: .8 }, uLiq: { value: 0 }, uCupI: { value: new T.Matrix4() }, uCupM: { value: new T.Matrix4() }, uBound: { value: new T.Vector4() }, uRip: { value: new T.Vector3() } };
const resolveMat = pass(GLSL_CAM + GLSL_SKY + GLSL_STUDIO + GLSL_RELIGHT + /* glsl */`
uniform sampler2D tScene,tDepth,tAO;uniform float uAO;
uniform vec4 uBl[5],uLens,uBound;uniform float uK,uLiq;uniform mat4 uCupI,uCupM;uniform vec3 uRip;
const float BASE=.885;
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return b<1e-4?-min(r.x,r.y):a*(a-1.)/b;}
float map(vec3 q){
  float d=1e3;for(int i=0;i<5;i++)if(uBl[i].w>.02)d=smin(d,length(q-uBl[i].xyz)-uBl[i].w,uK);
  if(uLens.z>.001){vec3 e=vec3(q.x-BASE,q.yz);float r=length(e.yz);
    float w=uRip.x*cos(r*uRip.y-uRip.z)*smoothstep(uLens.y,uLens.y*.7,r);
    float l=ell(e-vec3(w,0.,0.),vec3(uLens.x,uLens.y,uLens.y));d=smin(d,l,uK*uLens.w);d=max(d,-(e.x));}
  return d;}
vec3 nrm(vec3 q){vec2 e=vec2(.004,-.004);return normalize(e.xyy*map(q+e.xyy)+e.yyx*map(q+e.yyx)+e.yxy*map(q+e.yxy)+e.xxx*map(q+e.xxx));}
vec3 envAt(vec3 dw){vec3 s=uStage*dw;return relight(studio(s),s.y);}
vec3 grab(vec3 pw,vec3 dw,float gap){                      // follow the exit ray to the dial, or to the sky behind
  vec3 ql=(uCupI*vec4(pw,1.)).xyz,dl=mat3(uCupI)*dw;float t=gap;
  if(dl.x<-.02){float h=(ql.x-.80)/-dl.x;vec2 r=ql.yz+dl.yz*h;if(length(r)<4.6)t=h;}
  vec2 uv=proj(pw+dw*t);vec2 o=smoothstep(vec2(.0),vec2(.06),uv)*smoothstep(vec2(1.),vec2(.94),uv);
  vec3 c=textureLod(tScene,clamp(uv,.002,.998),0.).rgb;return mix(envAt(dw),c,o.x*o.y);}
void main(){
  vec4 sc=texture2D(tScene,vUv);float d=texture2D(tDepth,vUv).r;vec3 c=sc.rgb;
  if(d<.99999){float ao=texture2D(tAO,vUv).r;c*=mix(vec3(1.),pow(vec3(ao),vec3(.92,1.,1.04)),uAO);}
  if(uLiq>.001){
    vec3 far=worldAt(vUv,.999),rd=normalize(far-uCam);vec3 P=worldAt(vUv,d);
    /* light the drop gathers onto the metal beneath it */
    if(d<.99999){vec3 q=(uCupI*vec4(P,1.)).xyz;if(q.x>.6&&q.x<.95&&length(q.yz)<3.72){float g=0.;for(int i=0;i<3;i++){float R=uBl[i].w;if(R<.05)continue;float h=max(uBl[i].x-.8-R,0.);
        float x=length(q.yz-uBl[i].yz)/R;g+=(1.5*exp(-x*x*9.)-.62*exp(-pow((x-.92)*2.6,2.)))*exp(-h*.55);}c*=max(.12,1.+g*uLiq);}}
    vec3 oc=uCam-uBound.xyz;float b=dot(oc,rd),h=b*b-dot(oc,oc)+uBound.w*uBound.w;
    if(h>0.){
      h=sqrt(h);float t=max(-b-h,0.),t1=-b+h,lim=d<.99999?length(P-uCam):1e4;t1=min(t1,lim+.02);
      vec3 ro=(uCupI*vec4(uCam,1.)).xyz,dl=normalize(mat3(uCupI)*rd);float e=1.;bool hit=false;
      for(int i=0;i<STEPS;i++){e=map(ro+dl*t);if(e<.0025){hit=true;break;}t+=e*.86;if(t>t1)break;}
      if(hit){
        vec3 q=ro+dl*t,n=nrm(q);mat3 L2W=mat3(uCupM);vec3 nw=normalize(L2W*n);
        float cosi=max(dot(-dl,n),0.),F=.042+.958*pow(1.-cosi,5.);vec3 refl=envAt(reflect(rd,nw));
        vec3 iors=vec3(1.468,1.500,1.540),tr=vec3(0.);
        vec3 g=refract(dl,n,1./iors.y);float s=.04;for(int i=0;i<ISTEPS;i++){float m=map(q+g*s);if(m>-.002)break;s+=max(-m*.92,.006);}
        vec3 qe=q+g*s,ne=nrm(qe);bool base=uLens.z>.001&&qe.x<BASE+.02;
        for(int k=0;k<3;k++){vec3 gi=refract(dl,n,1./iors[k]);vec3 ex=q+gi*s;vec3 go;
          if(base)go=gi;else{go=refract(gi,-ne,iors[k]);if(dot(go,go)<.01){go=reflect(gi,-ne);}}
          vec3 v=grab((uCupM*vec4(ex,1.)).xyz,normalize(L2W*go),5.5);tr[k]=v[k];}
        tr*=exp(-s*vec3(.050,.022,.016));
        vec3 gl=mix(tr,refl,F);
        gl+=uKey*pow(max(dot(reflect(rd,nw),normalize(transpose(uStage)*vec3(-.42,.82,.46))),0.),900.)*9.;
        c=mix(c,gl,uLiq);}
    }}
  gl_FragColor=vec4(c,1.);}`, { ...camU, ...S, ...lightU, ...liqU, tScene: { value: null }, tDepth: { value: null }, tAO: { value: null }, uAO: { value: 1 } }, { STEPS: 72, ISTEPS: 28 });

/* lens: gather blur with real circle-of-confusion */
const dofMat = pass(GLSL_CAM + /* glsl */`uniform sampler2D tC,tDepth;uniform float uAp,uFoc;
float coc(float z){return clamp(uAp*(z-uFoc)/z,-1.,1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float mx=uRes.y*.022;float z0=viewZ(texture2D(tDepth,vUv).r),c0=coc(z0);vec3 a=texture2D(tC,vUv).rgb;float w=1.,cv=abs(c0);float an=ign(gl_FragCoord.xy)*6.2831;
  for(int i=0;i<TAPS;i++){float r=sqrt((float(i)+.5)/float(TAPS));an+=2.39996323;vec2 uv=vUv+vec2(cos(an),sin(an))*r*mx/uRes;
    float z=viewZ(texture2D(tDepth,uv).r),c=coc(z);float s=c>c0?min(abs(c),abs(c0)):abs(c);float k=smoothstep(r-.12,r+.04,s);
    vec3 q=min(texture2D(tC,uv).rgb,vec3(9.));a+=q*k;w+=k;cv=max(cv,s*step(.5,k));}
  gl_FragColor=vec4(a/w,cv);}`, { ...camU, tC: { value: null }, tDepth: { value: null }, uAp: { value: 0 }, uFoc: { value: 40 } }, { TAPS: 36 });
/* the blur is gathered at half resolution; anything truly in focus keeps its full-resolution pixels */
const dofMix = pass(GLSL_CAM + /* glsl */`uniform sampler2D tC,tB,tDepth;uniform float uAp,uFoc;void main(){vec3 c=texture2D(tC,vUv).rgb;vec4 b=texture2D(tB,vUv);float z=viewZ(texture2D(tDepth,vUv).r);
  float own=abs(clamp(uAp*(z-uFoc)/z,-1.,1.)),k=max(own,b.a*.9)*uRes.y*.022;gl_FragColor=vec4(mix(c,b.rgb,smoothstep(.6,2.2,k)),1.);}`, { ...camU, tC: { value: null }, tB: { value: null }, tDepth: { value: null }, uAp: dofMat.uniforms.uAp, uFoc: dofMat.uniforms.uFoc });

const brightMat = pass(/* glsl */`uniform sampler2D tC;uniform vec2 uPx;uniform float uTh;vec3 g(vec2 o){vec3 c=min(texture2D(tC,vUv+o*uPx).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(uTh,uTh*2.2,l)/(1.+l*.03);}
void main(){gl_FragColor=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25,1.);}`, { tC: { value: null }, uPx: { value: new T.Vector2() }, uTh: { value: 1.1 } });
const downMat = pass(/* glsl */`uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 c=texture2D(tC,vUv).rgb*4.;c+=texture2D(tC,vUv+uPx).rgb+texture2D(tC,vUv-uPx).rgb+texture2D(tC,vUv+uPx*vec2(1,-1)).rgb+texture2D(tC,vUv+uPx*vec2(-1,1)).rgb;gl_FragColor=vec4(c/8.,1.);}`, { tC: { value: null }, uPx: { value: new T.Vector2() } });
const upMat = pass(/* glsl */`uniform sampler2D tC,tD;uniform vec2 uPx;uniform float uW;void main(){vec3 c=vec3(0.);
  c+=texture2D(tC,vUv+vec2(-2,0)*uPx).rgb+texture2D(tC,vUv+vec2(2,0)*uPx).rgb+texture2D(tC,vUv+vec2(0,2)*uPx).rgb+texture2D(tC,vUv+vec2(0,-2)*uPx).rgb;
  c+=2.*(texture2D(tC,vUv+vec2(-1,1)*uPx).rgb+texture2D(tC,vUv+vec2(1,1)*uPx).rgb+texture2D(tC,vUv+vec2(1,-1)*uPx).rgb+texture2D(tC,vUv+vec2(-1,-1)*uPx).rgb);
  gl_FragColor=vec4(texture2D(tD,vUv).rgb+c/12.*uW,1.);}`, { tC: { value: null }, tD: { value: null }, uPx: { value: new T.Vector2() }, uW: { value: 1 } });
/* light shafts: the haze scatters whatever sunlight the product lets past */
const rayMat = pass(/* glsl */`uniform sampler2D tC;uniform vec2 uC;uniform float uL,uD;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 v=vUv-uC;float k=1.;vec3 a=vec3(0.);float w=uD<1.?1.:.0833,s=0.;for(int i=0;i<12;i++){a+=texture2D(tC,uC+v*k).rgb*w;s+=w;k*=uL;w=uD<1.?(1.-float(i+1)/12.)*(1.-float(i+1)/12.):1.-abs(float(i+1)-5.5)/6.;}gl_FragColor=vec4(a/s,1.);}`, { tC: { value: null }, uC: { value: new T.Vector2() }, uL: { value: .7 }, uD: { value: 1 } });

/* Final frame. The interface is glass too: every control is a lens with a real thickness profile,
   sharing one distance field with the pointer's drop, so surface tension can pull them together.     */
const NS = 7;
const uiU = { uS: { value: Array.from({ length: NS }, () => new T.Vector4(0, 0, 0, 0)) }, uSt: { value: Array.from({ length: NS }, () => new T.Vector4(0, 0, 0, 0)) }, uD: { value: [0, 1, 2, 3].map(() => new T.Vector3()) }, uBeads: { value: new T.Vector4() }, uInkC: { value: new T.Vector3() }, uDv: { value: new T.Vector2() }, uTint: { value: new T.Vector4(1, 1, 1, .2) }, uDpr: { value: 1 }, uSunPx: { value: new T.Vector3() } };
const finalMat = pass(GLSL_NOISE + GLSL_STUDIO + GLSL_RELIGHT + /* glsl */`
uniform sampler2D tC,tBloom,tRay;uniform vec2 uRes;uniform float uBloom,uRays,uExp,uTime,uGrain,uDpr,uVig,uFade;
uniform vec4 uS[${NS}],uSt[${NS}],uTint,uBeads;uniform vec3 uInkC;uniform vec3 uD[4],uSunPx;
float rr(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec4 mixS(vec4 a,vec4 b,float k){float h=clamp(.5+.5*(b.x-a.x)/k,0.,1.);vec4 m=mix(b,a,h);m.x-=k*h*(1.-h);return m;}
/* x distance, y curvature radius, z frost, w opacity */
vec4 field(vec2 p){vec4 r=vec4(1e4,20.,0.,1.);float k=15.*uDpr;
  for(int i=0;i<${NS};i++){vec4 s=uS[i];if(s.z<.5)continue;vec4 t=uSt[i];r=mixS(r,vec4(rr(p-s.xy,s.zw,t.x),t.y,t.z,t.w),k);}
  for(int i=0;i<4;i++){vec3 d=uD[i];if(d.z<.5)continue;r=mixS(r,vec4(length(p-d.xy)-d.z,d.z,0.,1.),k*1.5);}
  return r;}
vec3 base(vec2 uv,float lod){vec3 c=textureLod(tC,uv,lod).rgb;c+=texture2D(tBloom,uv).rgb*uBloom+texture2D(tRay,uv).rgb*uRays;
  vec2 q=uv*uRes-uBeads.xy;if(abs(q.y)<uBeads.z){q.x-=uBeads.z*clamp(floor(q.x/uBeads.z+.5),0.,8.);c=mix(c,uInkC,.62*smoothstep(.6,-.6,length(q)-uBeads.w));}  /* chapter marks sit under the glass, so the drop magnifies them */
  return c;}
vec3 frost(vec2 uv,float l){vec2 o=exp2(l)*.75/uRes;return (base(uv+o*vec2(.9,.4),l)+base(uv+o*vec2(-.4,.9),l)+base(uv+o*vec2(-.9,-.4),l)+base(uv+o*vec2(.4,-.9),l))*.25;}
vec3 neutral(vec3 c){const float s=.76,d=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;
  float q=1.-s;float n=1.-q*q/(p+q-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
void main(){
  vec2 px=gl_FragCoord.xy,uv=px/uRes;vec3 c=base(uv,0.);
  vec4 f=field(px);float d=f.x;
  if(d<26.*uDpr){
    float dp=uDpr;
    /* shadow and gathered light, cast away from the sun */
    vec2 sd=normalize(px-uSunPx.xy+1e-3);vec4 fs=field(px-sd*7.*dp);float sh=smoothstep(16.*dp,-8.*dp,fs.x)*smoothstep(-1.*dp,1.*dp,d);c*=1.-.16*sh*f.w;
    float ca=smoothstep(7.*dp,0.,abs(fs.x+1.*dp))*smoothstep(-1.*dp,1.5*dp,d)*uSunPx.z;c+=c*ca*.35*f.w;
    if(d<1.*dp){
      float e=1.6*dp;vec2 g=vec2(field(px+vec2(e,0.)).x-field(px-vec2(e,0.)).x,field(px+vec2(0.,e)).x-field(px-vec2(0.,e)).x)/(2.*e);g/=max(length(g),1.);   /* unnormalised: ridges relax to flat, so merged bodies have no crease */
      float R=max(f.y,2.),x=clamp(-d/R,0.004,1.),u=1.-x;float z=R*sqrt(max(1.-u*u,0.)),sl=u/sqrt(max(1.-u*u,2e-3));
      vec3 n=normalize(vec3(g*sl,1.));vec3 V=vec3(0.,0.,-1.);
      /* six wavelengths, each bent by its own index, crossing thickness z and an air gap to the scene */
      vec3 tr=vec3(0.),ws=vec3(0.);float lod=f.z;float gap=R*.62+3.*dp;
      for(int i=0;i<6;i++){float l=float(i)/5.;float ior=mix(1.440,1.560,l);vec3 q=refract(V,n,1./ior);vec2 o=q.xy/max(-q.z,.12)*(z+gap);
        vec3 w=vec3(smoothstep(.62,.0,l),smoothstep(.62,.0,abs(l-.5)*1.25),smoothstep(.38,1.,l));vec2 s=clamp((px+o)/uRes,.001,.999);
        tr+=(lod>.2?frost(s,lod):base(s,0.))*w;ws+=w;}
      tr/=ws;
      float F=.04+.96*pow(1.-n.z,5.);vec3 r=reflect(V,n);vec3 env=relight(studio(normalize(r*vec3(1.,1.,1.)+vec3(0.,.0,.0))),r.y);
      vec3 gl=mix(tr*mix(1.,.965,z/(R+1.)),env,clamp(F*1.0,0.,.92));
      gl=mix(gl,uTint.rgb,uTint.a*smoothstep(.2,2.,lod)*smoothstep(0.,1.,x));
      /* the sun's own glint, from where the sun really is */
      vec3 L=normalize(vec3(uSunPx.xy-px,uRes.y*.13));vec3 hv=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(n,hv),0.),260.);sp*=exp(-pow(dot(px-uSunPx.xy,vec2(-g.y,g.x))/(uRes.y*.020),2.));   /* a point, never a line, on a straight edge */
      vec3 L2=normalize(vec3(-(uSunPx.xy-px),uRes.y*.10));float back=pow(max(dot(n,normalize(L2+vec3(0.,0.,.55))),0.),16.)*smoothstep(1.,.2,x)*exp(-pow(length(uSunPx.xy-px)/uRes.y*.85,2.));
      gl+=vec3(1.,.97,.9)*(sp*1.3+back*.15)*uSunPx.z+uRim*back*.05;
      c=mix(c,gl,smoothstep(.8,-.8,d/1.)*f.w);}
  }
  vec2 q=uv-.5;c*=1.-uVig*dot(q,q)*1.1;
  c=neutral(c*uExp);
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
  float gn=h21(px+fract(uTime*7.13)*431.)+h21(px*1.3+fract(uTime*3.7)*197.)-1.;float lum=dot(c,vec3(.3,.6,.1));c+=gn*uGrain*(.35+.65*sqrt(clamp(1.-lum,0.,1.)));
  gl_FragColor=vec4(c*uFade,1.);}`, { ...lightU, ...uiU, tC: { value: null }, tBloom: { value: null }, tRay: { value: null }, uRes: { value: new T.Vector2() }, uBloom: { value: .6 }, uRays: { value: .4 }, uExp: { value: 1 }, uTime: U.uTime, uGrain: { value: .02 }, uVig: { value: .35 }, uFade: { value: 1 } });
