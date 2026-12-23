/* --------------------------------- 4. sky -------------------------------- *
 * One analytic painting: haze, sun, wordmark, 22° halo, corona, stars.
 * Coordinates: origin at screen centre, one unit = viewport height.          */
const S = {
  uAsp: { value: 1 }, uPx: { value: .001 },
  uA: { value: new T.Vector3() }, uB: { value: new T.Vector3() }, uC: { value: new T.Vector3() },
  uSun: { value: new T.Vector4(0, 0, .1, 3) },            // x, y, radius, intensity
  uSunCol: { value: new T.Vector3(1, .93, .8) }, uGlow: { value: 1 },
  uWord: { value: new T.Vector4(0, 0, 0, 0) },            // cap height, melt, visible, layout
  uL: { value: [new T.Vector2(), new T.Vector2(), new T.Vector2()] },
  uHalo: { value: new T.Vector2(.4, 0) },                 // radius, strength
  uCorona: { value: 0 }, uStars: { value: 0 }, uHorizon: { value: 0 }, uTurb: { value: 0 }, uPulse: { value: 0 },
  uTime: U.uTime
};
const GLSL_SKY = GLSL_NOISE + /* glsl */`
uniform float uAsp,uPx,uGlow,uCorona,uStars,uHorizon,uTurb,uPulse,uTime;
uniform vec3 uA,uB,uC,uSunCol;uniform vec4 uSun,uWord;uniform vec2 uL[3],uHalo;
float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){k=max(k,1e-5);float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k*(1./6.);}
/* the letters are drawn from one circle: the arch of the A is the headband, the O is the sun */
float gH(vec2 p,float r){const float s=.125;float d=min(bx(vec2(abs(p.x)-.335,p.y),vec2(s,.5),r),bx(p-vec2(0.,-.02),vec2(.34,.10),0.));return d;}
float gA(vec2 p,float r){const float s=.125;vec2 q=p-vec2(0.,.01);float arc=max(abs(length(q)-.365)-s,-q.y);
  float leg=bx(vec2(abs(p.x)-.365,p.y+.24),vec2(s,.26),r);return min(min(arc,leg),bx(p-vec2(0.,-.15),vec2(.36,.092),0.));}
float gL(vec2 p,float r){const float s=.125;return min(bx(p-vec2(-.235,0.),vec2(s,.5),r),bx(p-vec2(0.02,-.39),vec2(.35,.11),r));}
vec2 word(vec2 p){                                         // x: distance to letters, y: distance to letters+sun, fused
  float sun=length(p-uSun.xy)-uSun.z;if(uWord.z<.001)return vec2(1.,sun);
  float m=uWord.y,k=uSun.z*1.5*smoothstep(0.,.35,m),d=1e3,f=sun;
  for(int i=0;i<3;i++){
    float a=clamp(m*1.75-(2.-float(i))*.32,0.,1.);a=a*a*(3.-2.*a);
    vec2 c=mix(uL[i],uSun.xy,a);float s=uWord.x*mix(1.,.42,a),r=mix(.0,.12,smoothstep(0.,.5,a));vec2 q=(p-c)/s;
    q.x*=mix(1.,.72,a);q.y*=mix(1.,1.25,a);
    float e=i==0?gH(q,r):i==1?gA(q,r):gL(q,r);e=e*s*.9+smoothstep(.75,1.,a)*uSun.z*.6;d=min(d,e);f=smin(f,e,k);}
  return vec2(d,f);}
vec3 haloRamp(float t){                                    // cross-section of a real 22 degree halo: red inside, blue outside
  vec3 c=vec3(1.0,.30,.10)*exp(-pow((t-.10)/.085,2.));c+=vec3(1.0,.74,.36)*exp(-pow((t-.24)/.10,2.));
  c+=vec3(.86,.95,1.)*exp(-pow((t-.42)/.15,2.))*.8;c+=vec3(.42,.66,1.)*exp(-pow((t-.66)/.24,2.))*.45;return c*smoothstep(0.,.05,t);}
vec2 shimmer(vec2 p){if(uTurb<.001)return p;return p+(vec2(vn(p*7.+uTime*vec2(1.7,-2.3)),vn(p*7.+vec2(9.,4.)+uTime*vec2(-2.1,1.4)))-.5)*.05*uTurb;}
/* soft half: haze, scattering, halo, corona. Painted once per frame at half resolution. */
vec3 skySoft(vec2 p){
  vec2 p0=p;p=shimmer(p);float y=p0.y+.5;
  float drift=fbm(vec2(p0.x*1.1-uTime*.012,p0.y*2.6+uTime*.006));
  float yy=y+(drift-.5)*.22;
  vec3 c=mix(uC,uB,smoothstep(-.05,.52,yy));c=mix(c,uA,smoothstep(.42,1.12,yy));
  c*=1.+(drift-.5)*.16;
  float d=length(p-uSun.xy),e=max(d-uSun.z,0.);
  /* scattering around the disc */
  vec3 hzc=uC/max(max(uC.r,uC.g),max(uC.b,.05));c+=uGlow*(hzc*exp(-e*2.6)*.24+mix(hzc,uSunCol,.45)*exp(-e*8.)*.26+uSunCol*exp(-e*34.)*.30);
  /* 22 degree halo */
  if(uHalo.y>.001){float t=(d-uHalo.x)/(uHalo.x*.34);vec2 q=normalize(p-uSun.xy+1e-5);float n=.75+.5*vn(q*3.+uTime*.05);
    c+=haloRamp(t)*uHalo.y*n;c*=1.-uHalo.y*.16*smoothstep(.0,-.25,t)*smoothstep(-2.2,-.4,t);}
  /* night */
  if(uHorizon>.001){float h=exp(-max(y+.02,0.)*5.2);c+=vec3(1.,.30,.07)*h*.55*uHorizon+vec3(.9,.5,.2)*exp(-max(y+.02,0.)*16.)*.35*uHorizon;}
  if(uCorona>.001){
    vec2 v=p-uSun.xy;float r=length(v)/uSun.z;vec2 u=v/max(length(v),1e-4);float x=max(r-1.,0.);
    /* helmet streamers: a few broad lobes, each with its own reach, combed by fine threads that drift with the field */
    float lb=fbm(u*1.55+vec2(3.1,7.4)+uTime*.008)*.75+pow(abs(dot(u,vec2(.921,.390))),3.)*.34;float reach=mix(.20,1.45,smoothstep(.30,.82,lb))*(1.+uPulse*.8);
    float w=x*.34*(vn(u*3.3+5.)-.5);vec2 uw=vec2(u.x-u.y*w,u.y+u.x*w);
    float th=vn(uw*21.+uTime*.02)*.45+vn(uw*52.-uTime*.03)*.35+vn(uw*118.)*.20;th=smoothstep(.18,.85,th);
    float k=exp(-x*8.5)*1.05+exp(-x/(reach*.52+.05))*mix(1.,.36+1.05*th,smoothstep(.0,.35,x))*.52+exp(-x*1.9)*.050;
    vec3 cc=mix(vec3(1.,.975,.94),vec3(.66,.80,1.),smoothstep(0.,1.3,x));
    c+=cc*k*uCorona*smoothstep(.90,1.0,r);
    /* prominences */
    float pr=pow(vn(u*4.3+11.),6.)*3.+pow(vn(u*9.+23.),9.)*4.;c+=vec3(1.,.20,.16)*pr*exp(-x*26.)*uCorona*step(1.,r)*1.6;}
  return c;}
/* sharp half: pressure fronts, stars, letters, the disc of the sun */
vec3 skySharp(vec3 c,vec2 p){
  vec2 p0=p;p=shimmer(p);float y=p0.y+.5,d=length(p-uSun.xy);
  if(uTurb>.001){                                          // pressure fronts: noise you can see
    vec2 q=p-uSun.xy;float r=length(q),n=vn(p*2.4+uTime*.55)*.6+vn(p*5.9-uTime*1.1)*.28+vn(p*13.-uTime*1.9)*.10;
    float g=r*17.+n*5.6*uTurb-uTime*1.6;float l=abs(fract(g)-.5)/fwidth(g);float ln=1.-smoothstep(.5,1.7,l);float m2=vn(p*1.7+4.+uTime*.3);
    c*=1.-uTurb*.55*ln*smoothstep(.25,.7,m2)*smoothstep(uSun.z*1.05,uSun.z*1.7,r);}
  if(uStars>.001){vec2 g=p0*vec2(46.);for(int i=0;i<2;i++){vec2 id=floor(g),f=fract(g)-.5;vec2 o=(h22(id+float(i)*71.)-.5)*.7;float b=pow(h21(id+31.+float(i)*17.),22.);
      float tw=.7+.3*sin(uTime*(1.+3.*h21(id))+h21(id+5.)*40.);c+=vec3(.82,.90,1.)*b*tw*smoothstep(.11,.0,length(f-o))*2.6*uStars*smoothstep(.1,.5,y);g*=1.7;}}
  /* the light itself */
  vec2 w=word(p);float px=uPx*1.1;
  float disc=smoothstep(px,-px,w.y);
  float limb=mix(1.,.72+.28*sqrt(max(0.,1.-pow(min(d/uSun.z,1.),2.))),step(d,uSun.z));
  float let_=uWord.z>.001?exp(-max(w.x,0.)*24.)*.05*uWord.z:0.;
  c+=uSunCol*let_*uGlow;
  float vis=max(uWord.z,step(d,uSun.z+px*2.));
  c=mix(c,uSunCol*uSun.w*limb,disc*vis);
  return c;}
`;
const skyU = { tSky: { value: null } };
const softMat = new T.ShaderMaterial({ uniforms: S, depthWrite: false, depthTest: false, blending: T.NoBlending, vertexShader: 'varying vec2 vP;uniform float uAsp;void main(){vP=position.xy*.5*vec2(uAsp,1.);gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vP;' + GLSL_SKY + 'void main(){gl_FragColor=vec4(skySoft(vP),1.);}' });
const skyMat = new T.ShaderMaterial({
  uniforms: { ...S, ...skyU }, depthWrite: false, depthTest: false,
  vertexShader: 'varying vec2 vP,vT;uniform float uAsp;void main(){vT=position.xy*.5+.5;vP=position.xy*.5*vec2(uAsp,1.);gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader: 'varying vec2 vP,vT;uniform sampler2D tSky;' + GLSL_SKY + 'void main(){gl_FragColor=vec4(skySharp(texture2D(tSky,vT).rgb,vP),1.);}'
});
