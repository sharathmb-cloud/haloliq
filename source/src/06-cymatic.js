/* Sound, visible. A film of liquid glass driven at a pitch settles into a standing wave.
   Each figure is a sum of plane waves with N-fold symmetry — what Faraday saw in 1831 —
   and because every one is an eigenfunction, its caustics follow exactly from its height.   */
const cymU = { uAmp: { value: 0 }, uK0: { value: new T.Vector4(6, 0, 1, 0) }, uK1: { value: new T.Vector4(10, 3, 0, 0) }, uTouch: { value: new T.Vector4(0, 0, 0, 0) }, uLit: { value: 0 }, uTime: U.uTime, uAge: { value: 9 }, uInk: { value: 1 }, uAxis: { value: V3(1, 0, 0) } };
const GLSL_CYM = /* glsl */`
uniform float uAmp,uTime,uAge;uniform vec4 uK0,uK1,uTouch;
/* returns height, gradient.xy, curvature */
vec4 mode(vec2 p,vec4 K){
  float k=K.x,s=0.,r=length(p);vec2 g=vec2(0.);int N=int(K.y+.5);
  if(N==0){float a=k*r+.0;float w=1.75/sqrt(1.+a*.42);s=cos(a)*w;g=p/max(r,1e-3)*(-k*sin(a)*w);return vec4(s,g,-k*k*s);}
  for(int j=0;j<7;j++){if(j>=N)break;float a=3.14159265*float(j)/float(N)+K.w;vec2 d=vec2(cos(a),sin(a));float q=k*dot(p,d);s+=cos(q);g-=d*k*sin(q);}
  float m=1.45/float(N)*(1.+.16*float(N));s*=m;g*=m;return vec4(s,g,-k*k*s);}
vec4 surf(vec2 p){
  float r=length(p);vec4 h=vec4(0.);if(uK0.z>.002)h+=mode(p,uK0)*uK0.z;if(uK1.z>.002)h+=mode(p,uK1)*uK1.z;
  float br=.80+.20*sin(uTime*2.1);h*=br;
  float w=1.-smoothstep(.72,1.,r);float dw=r>.72&&r<1.?-6.*((r-.72)/.28)*(1.-(r-.72)/.28)/.28:0.;
  vec4 o=vec4(h.x*w,h.yz*w+p/max(r,1e-3)*dw*h.x,h.w*w);o*=uAmp;
  if(uTouch.z>.001){vec2 q=p-uTouch.xy;float d=length(q),e=exp(-pow((d-uAge*.75)*4.5,2.)-uAge*1.4)*uTouch.z,c=26.*(d-uAge*.75);
    o.x+=cos(c)*e*.8*w;o.yz-=q/max(d,1e-3)*sin(c)*26.*e*.8*w;o.w-=676.*cos(c)*e*.8*w;}
  return o;}
`;
const cymMat = new T.ShaderMaterial({
  uniforms: { ...cymU, ...lightU, uHalo2: { value: 1 } },
  vertexShader: GLSL_CYM + /* glsl */`varying vec2 vP;varying vec3 vW;varying vec3 vAx,vYy,vZz;uniform float uInk;
  void main(){vP=uv;vec4 h=surf(vP);vec3 p=position;p.x+=h.x*.36*uInk;vAx=normalize(mat3(modelMatrix)*vec3(1.,0.,0.));vYy=normalize(mat3(modelMatrix)*vec3(0.,1.,0.));vZz=normalize(mat3(modelMatrix)*vec3(0.,0.,1.));
  vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: GLSL_NOISE + GLSL_CYM + GLSL_STUDIO + GLSL_RELIGHT + /* glsl */`varying vec2 vP;varying vec3 vW;varying vec3 vAx,vYy,vZz;uniform float uLit,uInk;
  vec3 ramp(float t){vec3 c=mix(vec3(1.,.20,.05),vec3(1.,.66,.28),smoothstep(0.,.33,t));c=mix(c,vec3(1.,.97,.92),smoothstep(.28,.60,t));return mix(c,vec3(.50,.76,1.),smoothstep(.60,1.,t));}
  /* what the liquid can see: the ring of sunlight around it, low on every horizon, and the corona above */
  vec3 night(vec3 d){float e=d.x;float a=atan(d.z,d.y);float band=exp(-pow((e-.13)*9.,2.));vec3 c=ramp(clamp((e+.05)*2.2,0.,1.))*band*2.2;
    c+=vec3(.62,.78,1.)*exp(-pow((e-.48)*4.2,2.))*.16*(.6+.7*vn(vec2(a*2.2,e*4.)));c+=vec3(.9,.94,1.)*smoothstep(.985,.998,dot(d,normalize(vec3(.80,.52,.28))))*3.2;c+=vec3(1.,.9,.8)*smoothstep(.990,.999,dot(d,normalize(vec3(.72,-.40,-.55))))*1.8;return c;}
  void main(){
    float r=length(vP);vec4 h=surf(vP);float A=.36/3.675*uInk*3.2;
    vec3 n=normalize(vec3(1.,-h.y*A*.30,-h.z*A*.30));vec3 vw=normalize(cameraPosition-vW);vec3 v=vec3(dot(vw,vAx),dot(vw,vYy),dot(vw,vZz));
    float F=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 refl=night(reflect(-v,n))+relight(studio(normalize(uStage*(mat3(vAx,vYy,vZz)*reflect(-v,n)))),.3)*.0;
    /* refract to the dial below and gather the light the surface has focused there */
    vec3 tr=vec3(0.);for(int k=0;k<3;k++){float ior=k==0?1.42:k==1?1.50:1.58;vec3 q=refract(-v,n,1./ior);vec2 s=vP+q.yz/max(-q.x,.2)*.085;float rs=length(s);
      vec4 g=surf(s);float foc=1.+g.w*.0021*(1.+float(k)*.08);float c=1./(abs(foc)*2.2+.10);c=max(pow(c,1.7)*.46-.112,0.)*1.9;
      vec3 col=ramp(clamp(1.02-rs*.86,0.,1.));float edge=smoothstep(1.0,.90,rs);tr[k]=(c*col[k]*(.40+.9*rs*rs)+ (k==0?.002:k==1?.003:.006))*edge;}
    tr*=smoothstep(0.,.30,uAmp)*1.0;
    float rim=smoothstep(.965,.995,r);vec3 c=mix(tr*uLit,refl*uLit,clamp(F+.05,0.,1.));c+=ramp(.25)*rim*.35*uLit;
    gl_FragColor=vec4(c,1.);}`
});
