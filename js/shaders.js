/* Chất liệu sơn mài: mọi shader dùng chung bảng màu then - son - vàng quỳ - vỏ trứng.
   Màu được xử lý thẳng trong không gian hiển thị; kênh alpha của khung hình là mặt nạ phát sáng. */
'use strict';
const NK = window.NK = {};
THREE.ColorManagement.enabled = false;

NK.hex = h => new THREE.Color(h);

/* Bảng màu của từng cảnh giới */
NK.PALETTES = [
  { // Luyện Khí: bình minh son
    skyHigh:'#7d1512', skyLow:'#ee8a3c', mist:'#f6d9a4', deep:'#d9663a', rockHi:'#1d6a63', rockLo:'#0c2f35',
    leaf:'#123f3a', red:'#c22a1c', sun:'#fff0cf', cloud:'#fbeccb', cloud2:'#eaa765', gold:.0 },
  { // Trúc Cơ: thanh lục sơn thủy
    skyHigh:'#c9974a', skyLow:'#f7e6b6', mist:'#f4e4bd', deep:'#8fb79a', rockHi:'#1f5fa8', rockLo:'#2a8a6c',
    leaf:'#14503f', red:'#c8341f', sun:'#d0341d', cloud:'#fff6df', cloud2:'#a9cbb2', gold:.0 },
  { // Kim Đan: then dạ, trăng vỏ trứng
    skyHigh:'#0b0a0c', skyLow:'#43201a', mist:'#7c2f20', deep:'#2a1210', rockHi:'#2a2124', rockLo:'#120c0f',
    leaf:'#8d2417', red:'#d23a22', sun:'#f8ecd2', cloud:'#5a2119', cloud2:'#220f0f', gold:.35 },
  { // Nguyên Anh: vỏ trứng, tuyết trắng
    skyHigh:'#c9c2b6', skyLow:'#fbf5e8', mist:'#fbf6ea', deep:'#c5bfb4', rockHi:'#4a4654', rockLo:'#23212b',
    leaf:'#c42d20', red:'#c42d20', sun:'#d8351f', cloud:'#ffffff', cloud2:'#cfc7bb', gold:.1 },
  { // Hóa Thần: thiên giới dát vàng
    skyHigh:'#b26a10', skyLow:'#ffe493', mist:'#ffe9ab', deep:'#e0912c', rockHi:'#a3211b', rockLo:'#4c0d12',
    leaf:'#12586b', red:'#12586b', sun:'#fffbe9', cloud:'#fff7d8', cloud2:'#f0b64c', gold:.55 }
];
NK.PALETTES.forEach(p => { for (const k in p) if (typeof p[k] === 'string') p[k] = NK.hex(p[k]); });

const col = c => ({ value: NK.hex(c) });
const U = NK.U = {
  uT:{value:0}, uCam:{value:new THREE.Vector3()}, uSun:{value:new THREE.Vector3(0,.2,-1)}, uSunR:{value:.2},
  uSkyHigh:col('#000'), uSkyLow:col('#000'), uMist:col('#000'), uDeep:col('#000'), uRockHi:col('#000'), uRockLo:col('#000'),
  uLeaf:col('#000'), uRed:col('#000'), uSunC:col('#000'), uCloud:col('#000'), uCloud2:col('#000'), uGold:{value:0},
  uSea:{value:-48}, uFog:{value:.0021}, uKiep:{value:0}, uFlash:{value:0}
};
NK.setPalette = (a, b, t) => {
  const A = NK.PALETTES[a], B = NK.PALETTES[b];
  for (const [u,k] of [['uSkyHigh','skyHigh'],['uSkyLow','skyLow'],['uMist','mist'],['uDeep','deep'],['uRockHi','rockHi'],['uRockLo','rockLo'],
    ['uLeaf','leaf'],['uRed','red'],['uSunC','sun'],['uCloud','cloud'],['uCloud2','cloud2']]) U[u].value.copy(A[k]).lerp(B[k], t);
  U.uGold.value = A.gold + (B.gold - A.gold) * t;
};

const COMMON = `
precision highp float;
uniform float uT,uSunR,uGold,uSea,uFog,uKiep,uFlash;
uniform vec3 uCam,uSun,uSkyHigh,uSkyLow,uMist,uDeep,uRockHi,uRockLo,uLeaf,uRed,uSunC,uCloud,uCloud2;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s/.9375;}
// vàng quỳ: lá vàng dát không đều, chỗ sáng chỗ xỉn
vec3 gold(vec2 p){float n=vn(p*2.3)*.6+vn(p*11.)*.4;return mix(vec3(.60,.35,.08),vec3(1.,.87,.52),smoothstep(.28,.72,n));}
float line(float v,float w){float f=abs(fract(v-.5)-.5);return 1.-smoothstep(w*.4,w*1.4,f/max(fwidth(v),1e-5));}
// vỏ trứng: cẩn mảnh vỡ
float shell(vec2 p){vec2 g=floor(p),f=fract(p);float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec2 r=o+h22(g+o)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
 return smoothstep(.02,.09,sqrt(b)-sqrt(a));}
vec3 storm(){return mix(vec3(.10,.035,.045),vec3(.30,.07,.06),.45);}
vec3 mistC(){return mix(uMist,storm()*1.5,uKiep*.82)+uFlash*vec3(.5,.42,.3);}
vec3 fogIt(vec3 c,vec3 w){float d=length(w-uCam);float f=1.-exp(-pow(d*uFog,1.35));
 float h=smoothstep(uSea+46.,uSea+2.,w.y);h*=.55+.45*vn3(vec3(w.xz*.03,w.y*.05+uT*.05));
 f=max(f,h*smoothstep(10.,120.,d));
 return mix(c*mix(1.,.72,uKiep),mistC(),clamp(f,0.,1.));}
`;
const mat = (o) => {
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, o.uniforms || {}),
    vertexShader: COMMON.replace(/float line\(.*\n/,'') + o.vs, fragmentShader: COMMON + o.fs,
    side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? !o.transparent, depthTest: o.depthTest ?? true
  });
  if (o.transparent) { // giữ kênh alpha làm mặt nạ phát sáng
    m.blending = THREE.CustomBlending;
    m.blendEquation = THREE.AddEquation;
    m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = o.add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = o.add ? THREE.OneFactor : THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  } else m.blending = THREE.NoBlending;
  return m;
};
NK.mat = mat;
const INST = `
mat4 M(){
#ifdef USE_INSTANCING
 return modelMatrix*instanceMatrix;
#else
 return modelMatrix;
#endif
}`;

/* Bầu trời: lớp mài, lá vàng, mặt trời vỏ trứng, dãy núi xa */
NK.skyMat = mat({ side:THREE.BackSide, depthWrite:false, depthTest:false,
 vs:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
 fs:`varying vec3 vD;
 float ridge(vec2 a,float s,float f){vec2 p=a*f+s;return vn(p)*.55+vn(p*2.3+7.)*.27+vn(p*5.1+3.)*.13+vn(p*11.)*.05;}
 void main(){
  vec3 d=normalize(vD);float el=d.y;float n=fbm(vec2(d.x*2.6+d.z,el*8.)+uT*.004);
  float e=clamp(el*1.25+.02+(n-.5)*.24,0.,.999);float b=e*8.;float q=floor(b),fr=fract(b);
  vec3 c=mix(uSkyLow,uSkyHigh,pow((q+smoothstep(0.,1.,fr)*.55)/7.6,.75));
  float br=smoothstep(.42,.6,vn(vec2(d.x*7.,el*20.)));
  c=mix(c,gold(d.xy*9.),line(b,1.1)*br*.75);
  // lá vàng rơi trên nền
  vec2 g=vec2(d.x/(abs(d.z)+.5),el)*15.;vec2 id=floor(g),f=fract(g)-.5;float r=h21(id);
  float th=.93-.16*uGold-.05*smoothstep(.1,.7,el);
  if(r>th&&el>.03){float a=r*90.;f=mat2(cos(a),sin(a),-sin(a),cos(a))*(f+ (h22(id)-.5)*.3);float s=.10+.16*h11(r*71.);
   float k=max(abs(f.x),abs(f.y)*1.2)+(vn(g*5.)-.5)*.12;c=mix(c,gold(g*1.7)*(.85+.25*sin(uT*.7+r*60.)),smoothstep(s+.02,s,k)*.9);}
  // vầng dương
  float a=acos(clamp(dot(d,uSun),-1.,1.));float rr=a/uSunR;
  vec3 rt=normalize(cross(uSun,vec3(0,1,0))),up=cross(rt,uSun);vec2 su=vec2(dot(d,rt),dot(d,up))/uSunR;
  c+=uSunC*.20*exp(-rr*1.1)*(1.-uKiep);
  if(rr<3.){float br2=smoothstep(.38,.55,vn(su*3.+uT*.03));
   for(int i=0;i<3;i++){float R=1.14+float(i)*.23+float(i*i)*.05;float w=abs(rr-R)/max(fwidth(rr),1e-5);c=mix(c,gold(su*4.),(1.-smoothstep(.7-.2*float(i),1.9,w))*br2);}}
  float ds=1.-smoothstep(1.,1.+fwidth(rr)*1.5,rr);
  float cr=shell(su*8.);vec3 sc=uSunC*(.93+.07*h21(floor(su*8.)))*mix(.82,1.,cr);sc=mix(sc,uSunC*.86,smoothstep(.35,.7,fbm(su*2.2+3.))*.5);
  c=mix(c,sc,ds*(1.-uKiep*.75));
  // mây kiếp xoáy
  if(uKiep>.001){vec2 p=d.xz/(max(el,0.)+.32);float L=length(p-vec2(0,-1.4));float an=2.2/(L+.4)+uT*.06;p-=vec2(0,-1.4);p=mat2(cos(an),sin(an),-sin(an),cos(an))*p;
   float k=fbm(p*1.7);vec3 s=mix(vec3(.07,.025,.035),vec3(.42,.09,.07),smoothstep(.3,.8,k));s=mix(s,gold(p*5.),line(k*9.,.9)*.55*smoothstep(.45,.7,vn(p*3.)));
   s+=uFlash*vec3(.9,.75,.5)*smoothstep(.35,.75,k);c=mix(c,s,uKiep*smoothstep(-.1,.18,el));}
  // núi xa
  vec2 cs=normalize(d.xz);
  for(int i=0;i<3;i++){float I=float(i);float r2=ridge(cs,I*13.+4.,5.+I*2.);float H=.03+(.20-.055*I)*pow(r2,1.7)*1.7;
   float m=1.-smoothstep(H,H+fwidth(el)*1.4,el);vec3 mc=mix(uRockHi,mistC(),.72-.17*I);mc=mix(mistC(),mc,smoothstep(-.01,H+.02,el));
   c=mix(c,mc,m);c=mix(c,gold(cs*20.+el*8.),(1.-smoothstep(.6,2.,abs(el-H)/fwidth(el)))*.7*smoothstep(.4,.6,vn(cs*22.+I)));}
  c=mix(c,mistC(),smoothstep(.05,-.03,el));
  gl_FragColor=vec4(c,ds*.32*(1.-uKiep));
 }`});

/* Biển mây: vân mài đồng tâm */
NK.seaMat = mat({
 vs:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fs:`varying vec3 vW;void main(){
  vec2 p=vW.xz*.0085;p+=vec2(uT*.012,0.);vec2 q=p+.55*vec2(fbm(p*1.3),fbm(p*1.3+8.));float f=fbm(q);
  float b=f*11.;float k=floor(b)/11.;float d=length(vW-uCam);
  vec3 c=mix(uDeep,uCloud,smoothstep(.22,.72,k+.05*fract(b)));c=mix(c,storm()*(.6+k*1.6),uKiep*.85);
  float l=line(b,1.)*smoothstep(700.,120.,d)*smoothstep(.36,.52,vn(p*9.));c=mix(c,gold(vW.xz*.12),l*.85);
  c+=uFlash*.3*k;
  float fo=1.-exp(-pow(d*uFog*1.15,1.6));gl_FragColor=vec4(mix(c,mistC(),fo),0.);}`});

/* Đá núi */
NK.rockMat = mat({
 vs:INST+`varying vec3 vW,vN;varying float vS;void main(){mat4 m=M();vec4 w=m*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(m)*normal);
  vS=fract(m[3][0]*.13+m[3][2]*.071);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fs:`varying vec3 vW,vN;varying float vS;void main(){
  vec3 n=normalize(vN);float d=length(vW-uCam);
  if(d<7.5&&h21(gl_FragCoord.xy)>smoothstep(3.,7.5,d))discard; // đá sát ống kính tan dần
  float a=vn3(vec3(vW.xz*.16,vW.y*.028)+vS*9.),b=vn3(vec3(vW.xz*.7,vW.y*.09));float s=a*.72+b*.28;
  float h=(vW.y-uSea)/78.;vec3 c=mix(uRockLo,uRockHi,smoothstep(.25,.85,h+(a-.5)*.7));
  float t=dot(n,normalize(vec3(.62,.42,.5)))*.5+.5+(s-.5)*.5;
  c*=mix(.42,1.,smoothstep(.36,.41,t));c=mix(c,c*1.18+vec3(.10,.085,.05),smoothstep(.70,.75,t));
  float near=smoothstep(420.,40.,d);
  c=mix(c,gold(vec2(vW.x+vW.z,vW.y)*.35),line(s*7.,.8)*near*smoothstep(.45,.62,vn3(vW*vec3(.12,.05,.12)+4.))*.9);
  float up=smoothstep(.55,.75,n.y+(b-.5)*.3);c=mix(c,mix(uLeaf*1.35,uRockHi,.25),up*.85);
  float rim=1.-abs(dot(n,normalize(uCam-vW)));c=mix(c,gold(vW.xy*.4),smoothstep(.86,.93,rim)*.55*near);
  gl_FragColor=vec4(fogIt(c,vW),0.);}`});

/* Vật thể sơn mài: aK chọn chất liệu, aW độ bay trong gió, aF vỗ cánh */
NK.lacMat = mat({ side:THREE.DoubleSide, uniforms:{uHit:{value:0},uAura:{value:0}},
 vs:INST+`attribute float aK,aW,aF;varying vec3 vW,vN,vP;varying float vK;void main(){mat4 m=M();vec3 p=position;
  float ph=m[3][0]*.7+m[3][1]*.9;
  p.y+=aF*abs(p.x)*sin(uT*11.+ph)*.75;
  p+=aW*vec3(sin(uT*8.+p.z*3.+p.y*4.)*.13,sin(uT*9.3+p.z*4.+p.x*3.)*.09,.14*sin(uT*7.+p.y*5.));
  vec4 w=m*vec4(p,1.);vW=w.xyz;vP=position;vN=normalize(mat3(m)*normal);vK=aK;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fs:`uniform float uHit,uAura;varying vec3 vW,vN,vP;varying float vK;void main(){
  vec3 n=normalize(vN);vec3 v=normalize(uCam-vW);if(!gl_FrontFacing)n=-n;float d=length(vW-uCam);int k=int(vK+.5);float g=0.;
  vec3 c=vec3(.20,.10,.07);vec3 L=normalize(vec3(.62,.6,.5));
  if(k==1)c=uLeaf;else if(k==2)c=uRed;else if(k==3)c=vec3(.97,.92,.80);else if(k==4)c=gold(vP.xy*5.+vP.z*3.);else if(k==5)c=vec3(.075,.05,.055);
  else if(k==6)c=vec3(.93,.74,.56);else if(k==7){c=vec3(1.,.93,.70);g=.55;}else if(k==8)c=vec3(.80,.60,.30);
  float t=dot(n,L)*.5+.5+(vn3(vW*1.7)-.5)*.16;
  float lo=(k==3||k==6)?.70:.50;vec3 sh=(k==3||k==6)?vec3(.80,.62,.52):vec3(lo);
  if(k!=7){c*=mix(sh,vec3(1.),smoothstep(.40,.45,t));c=mix(c,c*1.15+.06,smoothstep(.76,.81,t));}
  if(k==3){float w=line(vP.y*7.+sin(vP.x*9.+vP.z*6.)*.22,.8)*smoothstep(.55,.30,vP.y);c=mix(c,gold(vP.xy*6.),w*.9);c*=.965+.035*shell(vP.xy*9.+vP.z*5.);}
  if(k==8){c=mix(c,vec3(.45,.27,.10),line(length(vP.xz)*13.,.9)*.7);}
  if(k==1){c=mix(c,gold(vW.xz),line(length(vP.xz)*2.2+vP.y,.8)*.6*smoothstep(160.,20.,d));}
  if(k==4){c+=pow(max(dot(reflect(-v,n),L),0.),12.)*.45;}
  float rim=1.-abs(dot(n,v));if(k!=4&&k!=7)c=mix(c,vec3(1.,.82,.45),smoothstep(.72,.95,rim)*(.25+uAura*.5));
  c=mix(c,vec3(1.,.95,.8),uHit);
  gl_FragColor=vec4(k==7?c:fogIt(c,vW),max(g,uHit*.4));}`});

/* Áng mây cắt phẳng, viền vàng */
NK.cloudMat = tex => mat({ side:THREE.DoubleSide, uniforms:{uTex:{value:tex}},
 vs:INST+`attribute float aTile;varying vec2 vU;varying vec3 vW;void main(){mat4 m=M();vec3 c=m[3].xyz;float s=length(m[0].xyz),sy=length(m[1].xyz);
  vec3 f=uCam-c;float d=length(f);f.y*=.25;f=normalize(f);vec3 r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);
  float k=smoothstep(14.,46.,d);vec3 w=c+r*position.x*s*k*(m[0][0]<0.?-1.:1.)+u*position.y*sy*k;vW=w;
  vU=vec2(uv.x*.5+mod(aTile,2.)*.5,uv.y*.5+floor(aTile*.5)*.5);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fs:`uniform sampler2D uTex;varying vec2 vU;varying vec3 vW;void main(){vec4 t=texture2D(uTex,vU);if(t.a<.5)discard;
  vec3 c=mix(uCloud2,uCloud,t.r);c=mix(c,storm()*(.55+t.r*1.3),uKiep*.8);c=mix(c,gold(vW.xy*.5),t.g*.95);
  float d=length(vW-uCam);float f=1.-exp(-pow(d*uFog*.85,1.5));gl_FragColor=vec4(mix(c+uFlash*.25,mistC(),f),0.);}`});

/* Mặt nạ tuồng */
NK.maskMat = tex => mat({ side:THREE.DoubleSide, uniforms:{uTex:{value:tex},uHit:{value:0}},
 vs:`varying vec2 vU;varying vec3 vW,vN;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fs:`uniform sampler2D uTex;uniform float uHit;varying vec2 vU;varying vec3 vW,vN;void main(){vec4 t=texture2D(uTex,vU);if(t.a<.5)discard;
  float s=dot(normalize(vN),normalize(vec3(.5,.5,.6)))*.5+.5;vec3 c=t.rgb*mix(.72,1.05,smoothstep(.5,.62,s));
  c=mix(c,vec3(1.,.95,.8),uHit);gl_FragColor=vec4(mix(c,mistC(),.10),uHit*.5);}`});

/* Thân rồng: vảy vàng trên nền then */
NK.dragonMat = mat({ uniforms:{uWin:{value:0},uHit:{value:0}},
 vs:`varying vec2 vU;varying vec3 vW,vN;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fs:`uniform float uWin,uHit;varying vec2 vU;varying vec3 vW,vN;void main(){
  vec3 n=normalize(vN);vec2 p=vec2(vU.x*12.,vU.y*150.);float row=floor(p.y);p.x+=mod(row,2.)*.5;vec2 f=fract(p)-.5;
  float r=length(vec2(f.x,fract(p.y)*.9));float sc=smoothstep(.36,.42,r)*(1.-smoothstep(.50,.56,r));
  float belly=smoothstep(.30,.36,abs(vU.x-.5));
  vec3 base=mix(vec3(.06,.13,.13),vec3(.62,.10,.07),smoothstep(.2,.9,vU.y));base=mix(base,gold(p*.6),uWin);
  vec3 c=mix(base,gold(p*.4),sc*.9);
  vec3 bl=mix(vec3(.95,.86,.66),vec3(.55,.25,.12),line(vU.y*75.,1.1)*.8);c=mix(c,bl,belly);
  float t=dot(n,normalize(vec3(.5,.6,.55)))*.5+.5;c*=mix(.50,1.,smoothstep(.40,.46,t));
  float rim=1.-abs(dot(n,normalize(uCam-vW)));c=mix(c,vec3(1.,.8,.42),smoothstep(.7,.95,rim)*.7);
  c=mix(c,vec3(1.,.95,.8),uHit*.7);float d=length(vW-uCam);
  gl_FragColor=vec4(mix(c,mistC(),1.-exp(-pow(d*uFog*1.2,1.4))),uWin*.35+uHit*.3);}`});

/* Dải lụa, tóc */
NK.silkMat = (a,b,g) => mat({ side:THREE.DoubleSide, uniforms:{uA:{value:NK.hex(a)},uB:{value:NK.hex(b)},uG:{value:g||0}},
 vs:`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fs:`uniform vec3 uA,uB;uniform float uG;varying vec2 vU;varying vec3 vW;void main(){vec3 c=mix(uA,uB,smoothstep(.45,.5,fract(vU.y*2.2+vU.x*.25))*.5);
  c=mix(c,gold(vU*vec2(4.,20.)),smoothstep(.36,.44,abs(vU.x-.5))*uG);gl_FragColor=vec4(c,0.);}`});

/* Vệt kiếm khí */
NK.trailMat = (c,p) => mat({ side:THREE.DoubleSide, transparent:true, add:true, uniforms:{uC:{value:NK.hex(c)},uP:{value:p}},
 vs:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
 fs:`uniform vec3 uC;uniform float uP;varying vec2 vU;void main(){float e=1.-abs(vU.x-.5)*2.;float s=vn(vec2(vU.x*9.,vU.y*7.-uT*5.));
  float a=pow(1.-vU.y,1.4)*(smoothstep(0.,.5,e)*.35+smoothstep(.72,1.,e)*.8)*(.55+s*.8)*uP;gl_FragColor=vec4(uC,a*.8);}`});

/* Hạt sáng: linh khí, đạn, vòng khóa mục tiêu. aT chọn hình */
NK.glowMat = mat({ transparent:true, side:THREE.DoubleSide,
 vs:INST+`attribute float aT,aA;varying vec2 vU;varying float vT,vA;void main(){mat4 m=M();vec3 c=m[3].xyz;float s=length(m[0].xyz);vec4 v=viewMatrix*vec4(c,1.);
  v.xy+=position.xy*s;vU=position.xy*2.;vT=aT;vA=aA;gl_Position=projectionMatrix*v;}`,
 fs:`varying vec2 vU;varying float vT,vA;void main(){float r=length(vU);float an=atan(vU.y,vU.x);int k=int(vT+.5);vec3 c=vec3(0);float a=0.,g=0.;
  if(k==0){ // linh khí: hoa sen vàng ngọc
   float p=abs(cos(an*3.+uT*1.5));float R=.40+.34*p;a=smoothstep(R+.06,R,r);c=mix(vec3(.99,.93,.72),vec3(.93,.58,.16),smoothstep(.1,.7,r));c=mix(c,vec3(.55,.20,.05),smoothstep(R-.12,R-.03,r));
   c=mix(c,vec3(1.,.99,.92),smoothstep(.24,.16,r));a=max(a,smoothstep(1.,.3,r)*.35);g=.35;}
  else if(k==1){ // ma đạn: ngọc then viền son
   a=smoothstep(.98,.90,r);c=mix(vec3(1.,.93,.75),vec3(.86,.10,.05),smoothstep(.86,.78,r));c=mix(c,vec3(.05,.02,.03),smoothstep(.60,.52,r));c=mix(c,vec3(1.,.8,.5),smoothstep(.22,.12,length(vU-vec2(-.18,.2))));g=.2;}
  else if(k==2){ // vòng khóa
   float q=smoothstep(.10,.03,abs(r-.82))*step(.35,abs(sin(an*2.+uT*2.)));a=q;c=vec3(1.,.9,.6);g=.5;}
  else if(k==3){ // đan dược
   a=smoothstep(.62,.56,r);c=mix(vec3(.85,.14,.08),vec3(1.,.55,.30),smoothstep(.5,.0,length(vU-vec2(-.15,.18))));float e=smoothstep(.07,.02,abs(r-.82-.05*sin(an*6.+uT*3.)));a=max(a,e);c=mix(c,vec3(1.,.9,.55),e);g=.3;}
  else if(k==4){ // long châu
   float p=.75+.25*sin(uT*6.);a=smoothstep(.55,.5,r);c=mix(vec3(1.,.98,.88),vec3(1.,.62,.18),smoothstep(.1,.5,r));float fl=.62+.22*vn(vec2(an*2.5,uT*3.));float e=smoothstep(fl,fl-.3,r);a=max(a,e*.8);c=mix(vec3(.95,.25,.08),c,smoothstep(.56,.5,r));g=.6*p;}
  else{a=smoothstep(1.,0.,r);a*=a;c=vec3(1.,.9,.62);g=.6;}
  if(a*vA<.01)discard;gl_FragColor=vec4(c,a*vA);}`});

/* Vụn vàng quỳ */
NK.flakeMat = mat({ transparent:true, side:THREE.DoubleSide,
 vs:`attribute vec4 aS;varying float vA;varying vec2 vU;varying float vI;void main(){vec4 v=viewMatrix*vec4(position,1.);vA=aS.y;vI=aS.z;
  gl_Position=projectionMatrix*v;gl_PointSize=min(90.,aS.x*560./max(-v.z,.5));}`,
 fs:`varying float vA,vI;void main(){vec2 p=gl_PointCoord-.5;float a=vI*40.+uT*(2.+vI*5.);p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;p.y/=.25+.75*abs(sin(uT*(3.+vI*4.)+vI*20.));
  float k=max(abs(p.x),abs(p.y));if(k>.34)discard;gl_FragColor=vec4(gold(p*3.+vI*9.)*1.12,vA);}`});
NK.dustMat = mat({ transparent:true, uniforms:{uPos:{value:new THREE.Vector3()}},
 vs:`uniform vec3 uPos;varying float vA,vI;void main(){vec3 B=vec3(60.,40.,90.);vec3 p=position*B+vec3(sin(uT*.6+position.y*30.)*2.,-uT*1.2,0.);
  vec3 q=mod(p-uPos+B*.5,B)-B*.5;vec3 w=q+uPos+vec3(0,0,-26.);vec4 v=viewMatrix*vec4(w,1.);float d=length(q/B)*2.;vA=smoothstep(1.,.6,d)*.9;vI=fract(position.x*17.3);
  gl_Position=projectionMatrix*v;gl_PointSize=min(26.,(.10+.16*vI)*560./max(-v.z,1.));}`,
 fs:NK.flakeMat.fragmentShader.slice(COMMON.length)});
/* Nét gió lướt */
NK.windMat = mat({ transparent:true, add:true, side:THREE.DoubleSide, uniforms:{uPos:{value:new THREE.Vector3()},uV:{value:0}},
 vs:`attribute vec3 aO;uniform vec3 uPos;uniform float uV;varying float vA,vX;void main(){vec3 B=vec3(56.,34.,120.);vec3 q=mod(aO*B-uPos+B*.5,B)-B*.5;
  vec3 w=q+uPos+vec3(position.x*.035,position.y*.035,position.z*(3.+uV*9.));vX=position.z;vA=smoothstep(1.,.5,length(q/B)*2.)*uV*smoothstep(2.5,7.,length(q.xy));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fs:`varying float vA,vX;void main(){gl_FragColor=vec4(1.,.93,.75,vA*.55*(1.-abs(vX)*2.));}`});
/* Sét kiếp: cột báo trước và tia sét */
NK.boltMat = mat({ transparent:true, add:true, side:THREE.DoubleSide, uniforms:{uP:{value:0},uHot:{value:0},uSeed:{value:0}},
 vs:`varying vec2 vU;void main(){vU=uv;vec4 c=modelMatrix*vec4(0.,position.y,0.,1.);vec3 r=normalize(cross(vec3(0,1,0),uCam-c.xyz));gl_Position=projectionMatrix*viewMatrix*vec4(c.xyz+r*position.x,1.);}`,
 fs:`uniform float uP,uHot,uSeed;varying vec2 vU;void main(){float x=(vU.x-.5)*2.;float y=vU.y*22.;
  float edge=smoothstep(.05,.0,abs(abs(x)-(1.-uP*.0)*.62))*(.4+.6*step(.5,fract(y*1.5-uT*5.)));
  float fill=smoothstep(.62,.0,abs(x))*.16*uP;vec3 c=vec3(1.,.52,.22);float a=(edge*.75+fill)*uP;
  float o=(vn(vec2(y*.8,uSeed))-.5)*.9+(vn(vec2(y*3.1,uSeed+5.))-.5)*.42;float b=abs(x-o);float bolt=smoothstep(.13,.03,b)+smoothstep(.62,.0,b)*.45;
  float o2=o+(vn(vec2(y*1.7,uSeed+11.))-.5)*1.1;bolt+=smoothstep(.05,.01,abs(x-o2))*.7;
  a=mix(a,bolt,uHot);c=mix(c,vec3(1.,.93,.72),uHot);gl_FragColor=vec4(c,clamp(a,0.,1.));}`});

/* ---- Hậu kỳ ---- */
const quadVS = `varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const post = (fs, u) => new THREE.ShaderMaterial({ vertexShader:quadVS, fragmentShader:COMMON+'varying vec2 vU;'+fs, uniforms:Object.assign({}, U, u), depthTest:false, depthWrite:false, blending:THREE.NoBlending });
class Post {
  constructor(r) {
    this.r = r; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2,2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const o = { minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4,4,{...o, samples:4}); this.rt.depthTexture = new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
    this.a = new THREE.WebGLRenderTarget(4,4,{...o, depthBuffer:false}); this.b = this.a.clone();
    this.bright = post(`uniform sampler2D tA;uniform vec2 uPx;void main(){vec3 s=vec3(0);for(int x=0;x<2;x++)for(int y=0;y<2;y++){vec4 t=texture2D(tA,vU+(vec2(x,y)*2.-1.)*uPx);s+=t.rgb*min(t.a,1.);}gl_FragColor=vec4(s*.25,1.);}`,{tA:{value:null},uPx:{value:new THREE.Vector2()}});
    this.blur = post(`uniform sampler2D tA;uniform vec2 uDir;void main(){vec3 s=texture2D(tA,vU).rgb*.18;for(int i=1;i<6;i++){float w=.18*exp(-float(i*i)*.09);vec2 o=uDir*float(i)*1.4;s+=(texture2D(tA,vU+o).rgb+texture2D(tA,vU-o).rgb)*w;}gl_FragColor=vec4(s*.92,1.);}`,{tA:{value:null},uDir:{value:new THREE.Vector2()}});
    this.final = post(`uniform sampler2D tC,tD,tB;uniform vec2 uPx;uniform float uNear,uFar,uSpeed,uHurt,uDark,uAsp;
     float Z(vec2 u){float z=texture2D(tD,u).r;return uNear*uFar/(uFar-z*(uFar-uNear));}
     void main(){vec2 q=vU-.5;float r2=dot(q,q);vec2 u=vU;
      vec3 c=texture2D(tC,u).rgb;
      if(uSpeed>.01){vec3 s=c;for(int i=1;i<5;i++)s+=texture2D(tC,u-q*float(i)*.012*uSpeed*smoothstep(.05,.4,r2)).rgb;c=s/5.;}
      float z=Z(u);float wob=.8+.7*vn(vU*vec2(uAsp,1.)*46.);vec2 px=uPx*wob;
      float z1=Z(u+vec2(px.x,0.)),z2=Z(u-vec2(px.x,0.)),z3=Z(u+vec2(0.,px.y)),z4=Z(u-vec2(0.,px.y));
      float mn=min(z,min(min(z1,z2),min(z3,z4)));float lap=max(max(z1,z2),max(z3,z4))-mn;
      float e=smoothstep(.055,.13,lap/mn)*smoothstep(560.,140.,mn);
      float lap2=abs(z1+z2-2.*z)+abs(z3+z4-2.*z);
      vec2 gp=vU*vec2(uAsp,1.)*22.;vec3 ink=vec3(.16,.07,.05);vec3 lc=mix(ink,gold(gp),smoothstep(13.,26.,mn));
      c=mix(c,lc,e*(.35+.6*smoothstep(.30,.5,vn(gp*1.7))));
      vec3 b=texture2D(tB,vU).rgb;c+=b*1.05;
      // mặt vóc: hạt mài, vết xước mảnh, bóng dầu
      float gr=vn(gl_FragCoord.xy*.55)*.5+h21(gl_FragCoord.xy)*.5;c*=.965+.07*gr;
      float scr=smoothstep(.985,1.,vn(vec2(vU.x*uAsp*4.+vU.y*3.,vU.y*340.)));c+=scr*.035;
      c+=vec3(1.,.9,.7)*.035*smoothstep(.35,.0,abs(vU.x*.8+vU.y-1.05));
      c*=1.-r2*mix(.62,1.25,uDark);
      c=mix(c,vec3(.62,.05,.03),uHurt*smoothstep(.10,.5,r2)*.85);c=mix(c,vec3(1.,.95,.84),clamp(uFlash*.22,0.,1.));
      gl_FragColor=vec4(c,1.);}`,
      {tC:{value:null},tD:{value:null},tB:{value:null},uPx:{value:new THREE.Vector2()},uNear:{value:.3},uFar:{value:2200},uSpeed:{value:0},uHurt:{value:0},uDark:{value:0},uAsp:{value:1}});
  }
  size(w,h) { this.w=w; this.h=h; this.rt.setSize(w,h); const s=.25, bw=Math.max(2,w*s|0), bh=Math.max(2,h*s|0); this.a.setSize(bw,bh); this.b.setSize(bw,bh);
    this.bright.uniforms.uPx.value.set(1/w,1/h); this.bw=bw; this.bh=bh;
    const k=Math.max(1,h/1000); this.final.uniforms.uPx.value.set(k/w,k/h); this.final.uniforms.uAsp.value=w/h; }
  pass(m,t) { this.quad.material=m; this.r.setRenderTarget(t); this.r.render(this.scene,this.cam); }
  render(scene,cam) {
    const r=this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene,cam);
    this.bright.uniforms.tA.value=this.rt.texture; this.pass(this.bright,this.a);
    for (let i=0;i<2;i++) { const k=1+i*1.6;
      this.blur.uniforms.tA.value=this.a.texture; this.blur.uniforms.uDir.value.set(k/this.bw,0); this.pass(this.blur,this.b);
      this.blur.uniforms.tA.value=this.b.texture; this.blur.uniforms.uDir.value.set(0,k/this.bh); this.pass(this.blur,this.a); }
    const f=this.final.uniforms; f.tC.value=this.rt.texture; f.tD.value=this.rt.depthTexture; f.tB.value=this.a.texture; f.uNear.value=cam.near; f.uFar.value=cam.far;
    this.pass(this.final,null);
  }
}
NK.Post = Post;
