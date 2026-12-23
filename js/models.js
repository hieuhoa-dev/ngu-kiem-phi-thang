/* Dựng hình: toàn bộ mô hình sinh bằng mã, không dùng tài nguyên ngoài */
'use strict';
{
const V = (x,y,z) => new THREE.Vector3(x,y,z), PI = Math.PI;
const rng = NK.rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = NK.clamp = (x,a,b) => x < a ? a : x > b ? b : x;
const lerp = NK.lerp = (a,b,t) => a + (b-a)*t;
const ss = NK.ss = (a,b,x) => { x = clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const h3 = (x,y,z) => { const s = Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return s-Math.floor(s); };
const n3 = (x,y,z) => { const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z); let u=x-i,v=y-j,w=z-k; u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  const L=lerp; return L(L(L(h3(i,j,k),h3(i+1,j,k),u),L(h3(i,j+1,k),h3(i+1,j+1,k),u),v),L(L(h3(i,j,k+1),h3(i+1,j,k+1),u),L(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v),w); };

/* Bộ gộp hình có thuộc tính chất liệu */
class Build {
  constructor() { this.p=[];this.n=[];this.k=[];this.w=[];this.f=[]; }
  add(g, k, {pos=[0,0,0], rot=[0,0,0], scale=[1,1,1], w=null, f=null}={}) {
    g = g.index ? g.toNonIndexed() : g;
    const m = new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...scale)), nm = new THREE.Matrix3().getNormalMatrix(m);
    const P=g.attributes.position, N=g.attributes.normal, a=V(), b=V();
    for (let i=0;i<P.count;i++) { a.fromBufferAttribute(P,i); const o=a.clone(); a.applyMatrix4(m); b.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();
      this.p.push(a.x,a.y,a.z); this.n.push(b.x,b.y,b.z); this.k.push(typeof k==='function'?k(o,a):k); this.w.push(w?w(o,a):0); this.f.push(f?f(o,a):0); }
    return this;
  }
  geo() { const g=new THREE.BufferGeometry(), A=(n,d,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(d,s));
    A('position',this.p,3);A('normal',this.n,3);A('aK',this.k,1);A('aW',this.w,1);A('aF',this.f,1); return g; }
}
const sph=(r,a=14,b=10)=>new THREE.SphereGeometry(r,a,b), cyl=(a,b,h,s=10,hs=1)=>new THREE.CylinderGeometry(a,b,h,s,hs), box=(x,y,z)=>new THREE.BoxGeometry(x,y,z), cone=(r,h,s=10)=>new THREE.ConeGeometry(r,h,s);

/* ---- Núi đá ---- cao 100 đơn vị, gốc ở y=0 */
NK.makePillar = seed => {
  const R=34, S=26, pos=[], idx=[], prof=[], r=rng(seed*97+5), mush=r()*.35, lean=(r()-.5)*9, lz=(r()-.5)*5, led=[0,1,2,3].map(()=>[.2+r()*.7,.10+r()*.14]);
  for (let j=0;j<=R;j++) { const t=j/R; let b=10.5*(1.12-.42*t)+mush*8*ss(.6,.92,t);
    for (const [c,a] of led) b += 10*a*ss(c-.10,c,t)*(1-ss(c,c+.03,t));
    const cap = t>.93 ? Math.sqrt(Math.max(0,1-Math.pow((t-.93)/.07,2))) : 1; const cx=lean*t*t, cz=lz*t*t; let sum=0;
    for (let i=0;i<=S;i++) { const a=i%S/S*PI*2, c=Math.cos(a), s=Math.sin(a);
      const q=(.74+.42*n3(c*1.6+seed*7,t*5,s*1.6+9)+.16*n3(c*4+3,t*13,s*4+seed))*b*cap; sum+=q; pos.push(cx+c*q, t*100+(t>.9?(n3(c*2,seed,s*2)-.5)*3:0), cz+s*q); }
    prof.push([sum/(S+1),cx,cz]);
    if (j<R) for (let i=0;i<S;i++) { const a=j*(S+1)+i,b2=a+S+1; idx.push(a,b2,a+1,a+1,b2,b2+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  // vá đường nối
  const N=g.attributes.normal; for (let j=0;j<=R;j++) { const a=j*(S+1),b=a+S,v=V().fromBufferAttribute(N,a).add(V().fromBufferAttribute(N,b)).normalize(); N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z); }
  g.userData={prof, at:t=>{ const x=clamp(t,0,1)*R,i=Math.min(R-1,x|0),f=x-i; return [0,1,2].map(k=>lerp(prof[i][k],prof[i+1][k],f)); }};
  return g;
};
/* Đảo bay */
NK.makeIsle = seed => {
  const R=18,S=22,pos=[],idx=[];
  for (let j=0;j<=R;j++) { const t=j/R; const y=t<.75? -9+t/.75*9 : (t-.75)/.25*1.6; let b=t<.75? .4+6*Math.pow(t/.75,1.25) : 6.4*Math.sqrt(Math.max(0,1-Math.pow((t-.75)/.25,2)));
    for(let i=0;i<=S;i++){const a=i%S/S*PI*2,c=Math.cos(a),s=Math.sin(a),q=b*(.72+.5*n3(c*1.7+seed*3,t*6,s*1.7+4));pos.push(c*q,y+(t<.7?(n3(c*3,seed,s*3)-.5)*2.4*(1-t):0),s*q);}
    if(j<R)for(let i=0;i<S;i++){const a=j*(S+1)+i,b2=a+S+1;idx.push(a,b2,a+1,a+1,b2,b2+1);} }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
};
/* Cổng đá: bán kính 14, dày 3.6 */
NK.makeArch = () => {
  const J=54,S=14,pos=[],idx=[],leg=66;const at=u=>{const L=leg*2+PI*14;let l=u*L;if(l<leg)return[-14,l-leg,1,0];l-=leg;if(l<PI*14){const a=PI-l/14;return[Math.cos(a)*14,Math.sin(a)*14,-Math.cos(a),-Math.sin(a)];}l-=PI*14;return[14,-l,-1,0];};
  for(let j=0;j<=J;j++){const[x,y,nx,ny]=at(j/J);for(let i=0;i<=S;i++){const a=i%S/S*PI*2,c=Math.cos(a),s=Math.sin(a);const q=3.7*(.72+.55*n3(x*.22+c*1.4,y*.2,s*1.4+7));pos.push(x+nx*c*q,y+ny*c*q,s*q*1.2);}
    if(j<J)for(let i=0;i<S;i++){const a=j*(S+1)+i,b=a+S+1;idx.push(a,a+1,b,a+1,b+1,b);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
};
/* Thông tán mây */
NK.makePine = seed => { const r=rng(seed*31+2),b=new Build();let x=0,y=0,z=0;const dir=r()*6.28;
  for(let i=0;i<5;i++){const nx=x+Math.cos(dir)*.42+(r()-.5)*.5,ny=y+1.15,nz=z+Math.sin(dir)*.42+(r()-.5)*.5;const d=V(nx-x,ny-y,nz-z),q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q);
    b.add(cyl(.24-.035*i,.29-.035*i,d.length()*1.08,6),0,{pos:[(x+nx)/2,(y+ny)/2,(z+nz)/2],rot:[e.x,e.y,e.z]});x=nx;y=ny;z=nz;
    if(i>1){const a=dir+PI*(i%2)+(r()-.5),L=1.1+r()*.9,R=1.9-.2*i+r()*.5;b.add(sph(1,12,7),1,{pos:[x+Math.cos(a)*L,y+.1,z+Math.sin(a)*L],scale:[R,.42,R*.85]});}}
  b.add(sph(1,12,7),1,{pos:[x,y+.35,z],scale:[1.5,.5,1.35]});return b.geo(); };
/* Chùa tháp mái cong */
NK.makePagoda = n => { const b=new Build();let y=0;
  const roof=(w,h)=>{const g=new THREE.PlaneGeometry(2,2,12,12),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getY(i),m=Math.max(Math.abs(x),Math.abs(z)),c=Math.min(Math.abs(x),Math.abs(z));P.setXYZ(i,x*w,h*Math.pow(1-m,1.7)+Math.pow(c*m,3)*h*.55,z*w);}g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(N.getY(i)<0)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));return g;};
  b.add(box(5.2,.7,5.2),5,{pos:[0,.35,0]});y=.7;
  for(let i=0;i<n;i++){const w=1.9-.3*i;b.add(box(w*1.5,1.7,w*1.5),3,{pos:[0,y+.85,0]});for(const[a,c]of[[1,1],[1,-1],[-1,1],[-1,-1]])b.add(cyl(.11,.11,1.7,6),2,{pos:[a*w*.86,y+.85,c*w*.86]});
    b.add(box(w*.5,1.1,w*1.54),5,{pos:[0,y+.6,0]});y+=1.6;b.add(roof(w*1.65,1.25),2,{pos:[0,y,0]});b.add(box(w*3.3,.07,.07),4,{pos:[0,y+.02,w*1.6]});b.add(box(w*3.3,.07,.07),4,{pos:[0,y+.02,-w*1.6]});y+=.75;}
  b.add(cone(.16,1.7,8),4,{pos:[0,y+1.1,0]});b.add(sph(.26,8,6),4,{pos:[0,y+.6,0]});return b.geo(); };
/* Trận môn: vòng bát quái */
NK.makeGate = () => { const b=new Build(),R=5.2;b.add(new THREE.TorusGeometry(R,.17,8,64),4);b.add(new THREE.TorusGeometry(R*.86,.05,6,64),7);
  const tri=[7,3,5,1,6,2,4,0];for(let i=0;i<8;i++){const a=i/8*PI*2;b.add(box(1.9,.95,.16),2,{pos:[Math.cos(a)*R,Math.sin(a)*R,0],rot:[0,0,a+PI/2]});
    for(let j=0;j<3;j++){const q=R-.27+j*.27,full=tri[i]>>j&1,parts=full?[[0,1.4]]:[[-.42,.56],[.42,.56]];for(const[o,w]of parts)b.add(box(w,.13,.24),4,{pos:[Math.cos(a)*q-Math.sin(a)*o,Math.sin(a)*q+Math.cos(a)*o,0],rot:[0,0,a+PI/2]});}}
  return b.geo(); };

/* ---- Phi kiếm ---- mũi hướng -Z */
const blade=(L,w,h)=>{const s=new THREE.BufferGeometry(),q=[],P=(a,b,c)=>q.push(...a,...b,...c),z0=0,z1=-L*.86,T=[0,0,-L];const A=[-w,0,z0],B=[w,0,z0],C=[0,h,z0],D=[0,-h,z0],a=[-w*.82,0,z1],b=[w*.82,0,z1],c=[0,h*.85,z1],d=[0,-h*.85,z1];
  P(A,a,C);P(C,a,c);P(C,c,B);P(B,c,b);P(A,D,a);P(a,D,d);P(D,B,d);P(d,B,b);P(a,T,c);P(c,T,b);P(a,d,T);P(d,b,T);P(A,C,D);P(C,B,D);s.setAttribute('position',new THREE.Float32BufferAttribute(q,3));s.computeVertexNormals();return s;};
NK.makeSword=(big)=>{const b=new Build();if(big){b.add(blade(3.5,.25,.055),3,{pos:[0,0,.95]});b.add(box(.045,.03,3.0),4,{pos:[0,.05,-.45]});b.add(box(.045,.03,3.0),4,{pos:[0,-.05,-.45]});
    b.add(sph(.2,10,8),4,{pos:[0,0,1.0],scale:[2.1,.55,.9]});for(const s of[-1,1])b.add(cone(.09,.42,6),4,{pos:[s*.46,0,.86],rot:[-PI/2,0,s*-.5]});
    b.add(cyl(.075,.085,.85,8),2,{pos:[0,0,1.5],rot:[PI/2,0,0]});for(let i=0;i<4;i++)b.add(new THREE.TorusGeometry(.085,.018,5,10),4,{pos:[0,0,1.2+i*.2]});b.add(sph(.13,10,8),4,{pos:[0,0,1.98]});
  }else{b.add(blade(1.5,.085,.03),7,{pos:[0,0,.35]});b.add(box(.36,.06,.08),4,{pos:[0,0,.38]});b.add(cyl(.032,.036,.36,6),2,{pos:[0,0,.58],rot:[PI/2,0,0]});}
  return b.geo();};

/* ---- Kiếm khách nón lá ---- */
NK.makeHero=()=>{
  const g=new THREE.Group(), body=new THREE.Group(), b=new Build();
  // áo giao lĩnh, vạt bay ra sau
  const rings=22,seg=26,robe=(y0,y1,rx,rz,back,k,wind,open)=>{const p=[],id=[];for(let j=0;j<=rings;j++){const t=j/rings,y=lerp(y0,y1,t);for(let i=0;i<=seg;i++){const a=i/seg*PI*2,c=Math.cos(a),s=Math.sin(a);const fold=1+(1-t)*.13*Math.sin(a*7+t*3);p.push(c*rx(t)*fold,y+(s>0?(1-t)*back*.28*s:0),s*rz(t)*fold+Math.pow(1-t,1.6)*back*(.35+.65*Math.max(0,s)));}if(j<rings)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,q=a+seg+1;id.push(a,q,a+1,a+1,q,q+1);}}
    const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(p,3));m.setIndex(id);m.computeVertexNormals();b.add(m,k,{w:o=>wind*Math.pow(clamp((y1-o.y)/(y1-y0),0,1),1.5)});};
  robe(.16,1.02,t=>lerp(.36,.165,Math.pow(t,.7)),t=>lerp(.34,.13,Math.pow(t,.7)),1.0,3,1.15);
  robe(.30,1.0,t=>lerp(.30,.172,t),t=>lerp(.28,.14,t),.62,2,.9);
  robe(.98,1.50,t=>t<.75?lerp(.165,.245,t/.75):lerp(.245,.08,(t-.75)/.25),t=>t<.75?lerp(.13,.155,t/.75):lerp(.155,.07,(t-.75)/.25),0,3,0);
  b.add(cyl(.185,.18,.15,16),2,{pos:[0,1.02,0],scale:[1,1,.8]});b.add(new THREE.TorusGeometry(.18,.014,5,20),4,{pos:[0,1.085,0],rot:[PI/2,0,0],scale:[1,.8,1]});
  b.add(box(.05,.5,.03),2,{pos:[.06,1.29,-.15],rot:[.12,0,.42]});b.add(box(.05,.5,.03),2,{pos:[-.06,1.29,-.145],rot:[.12,0,-.42]});
  for(const s of[-1,1]){b.add(cyl(.06,.075,.42,8),5,{pos:[s*.10,.24,s*.16-.02]});b.add(sph(.09,8,6),5,{pos:[s*.10,.075,s*.16-.08],scale:[.85,.6,1.7]});}
  // đầu, tóc
  b.add(cyl(.055,.06,.12,8),6,{pos:[0,1.53,0]});b.add(sph(.135,16,12),(o,a)=>a.z>-.02||a.y>1.735?5:6,{pos:[0,1.66,0],scale:[.92,1.1,1]});
  for(const s of[-1,1]){b.add(sph(.02,8,6),5,{pos:[s*.05,1.655,-.128],scale:[1.35,.55,.6],rot:[0,0,s*.22]});b.add(box(.058,.011,.02),5,{pos:[s*.052,1.688,-.126],rot:[0,0,s*.30]});}
  b.add(sph(.012,6,5),2,{pos:[0,1.70,-.13]});b.add(cone(.014,.05,5),6,{pos:[0,1.63,-.138],rot:[.35,0,0]});b.add(box(.034,.008,.012),2,{pos:[0,1.590,-.122]});
  b.add(sph(.12,10,8),5,{pos:[0,1.60,.085],scale:[1,1.5,.7]});
  g.add(body);const mesh=new THREE.Mesh(b.geo(),NK.lacMat);body.add(mesh);
  // tay: ống tay rộng
  const arm=(L)=>{const q=new Build(),pr=[],N=14;for(let i=0;i<=N;i++){const t=i/N;pr.push(new THREE.Vector2(lerp(.07,.21,Math.pow(t,1.7)),-t*L));}q.add(new THREE.LatheGeometry(pr,14),3,{w:o=>Math.pow(-o.y/L,2)*.9});q.add(new THREE.TorusGeometry(.205,.018,5,16),2,{pos:[0,-L*.985,0],rot:[PI/2,0,0],w:()=>.9});
    q.add(cyl(.032,.04,.3,7),6,{pos:[0,-L-.02,0]});q.add(sph(.05,8,6),6,{pos:[0,-L-.18,0],scale:[.8,1.1,.6]});for(const x of[-.014,.014])q.add(cyl(.011,.013,.17,5),6,{pos:[x,-L-.29,0]});return new THREE.Mesh(q.geo(),NK.lacMat);};
  const aL=arm(.52),aR=arm(.52);aL.position.set(-.2,1.40,0);aR.position.set(.2,1.40,0);body.add(aL,aR);
  // nón lá
  const hb=new Build();hb.add(new THREE.ConeGeometry(.50,.30,28,6,true),8,{pos:[0,.15,0]});hb.add(new THREE.TorusGeometry(.50,.013,5,32),2,{rot:[PI/2,0,0]});hb.add(sph(.022,6,5),4,{pos:[0,.305,0]});
  const hat=new THREE.Mesh(hb.geo(),NK.lacMat);hat.position.set(0,1.745,.02);hat.rotation.x=-.10;body.add(hat);
  const sword=new THREE.Mesh(NK.makeSword(true),NK.lacMat);g.add(sword);
  body.position.y=.05;body.rotation.y=-.85;
  g.traverse(o=>o.frustumCulled=false);
  return {g,body,aL,aR,hat,sword};
};

/* Dải lụa mô phỏng Verlet, tính trong hệ tương đối của nhân vật */
NK.Silk=class{constructor(n,len,w,mat){this.n=n;this.d=len/(n-1);this.w=w;this.P=[];this.O=[];for(let i=0;i<n;i++){this.P.push(V(0,0,i*this.d));this.O.push(V(0,0,i*this.d));}
    const g=new THREE.BufferGeometry(),uv=[],id=[];for(let i=0;i<n;i++){uv.push(0,i/(n-1),1,i/(n-1));if(i<n-1)id.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}this.a=new THREE.Float32BufferAttribute(new Float32Array(n*6),3);g.setAttribute('position',this.a);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(id);this.m=new THREE.Mesh(g,mat);this.m.frustumCulled=false;}
  step(root,dt,t,wind,dx,dy,seed,side){const{P,O,n,d}=this;dt=Math.min(dt,.033);P[0].copy(root);for(let i=1;i<n;i++){const p=P[i],o=O[i],vx=(p.x-o.x)*.94,vy=(p.y-o.y)*.94,vz=(p.z-o.z)*.94;o.copy(p);o.x-=dx*.9;o.y-=dy*.9;/* dời cả vị trí cũ, tránh tích lũy vận tốc ảo */const f=i/n;
      p.x+=vx-dx*.9+Math.sin(t*5.2+seed-i*.45)*9*f*dt*dt*wind;p.y+=vy-dy*.9+(Math.sin(t*4.1+seed*2-i*.55)*11*f-3.2)*dt*dt*wind;p.z+=vz+16*wind*dt*dt;}
    for(let k=0;k<4;k++)for(let i=1;i<n;i++){const a=P[i-1],b=P[i],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=Math.hypot(x,y,z)||1e-4,c=(l-d)/l*(i===1?1:.5);b.x-=x*c;b.y-=y*c;b.z-=z*c;if(i>1){a.x+=x*c;a.y+=y*c;a.z+=z*c;}}
    // chặn cứng độ dài từng đoạn để lụa không bị kéo giãn
    for(let i=1;i<n;i++){const a=P[i-1],b=P[i],l=b.distanceTo(a);if(l>d*1.02)b.sub(a).multiplyScalar(d*1.02/l).add(a);}
    const A=this.a.array;for(let i=0;i<n;i++){const p=P[i],tw=side+Math.sin(t*2.3+seed-i*.32)*.75,w=this.w*(.45+.55*Math.sin(Math.min(1,i/n*2.4)*PI/2))*(i>n-2?.6:1),cx=Math.cos(tw)*w,cy=Math.sin(tw)*w;A.set([p.x-cx,p.y-cy,p.z,p.x+cx,p.y+cy,p.z],i*6);}this.a.needsUpdate=true;}
};
/* Vệt sáng qua các điểm thế giới */
NK.Trail=class{constructor(n,w,mat){this.n=n;this.w=w;this.h=[];const g=new THREE.BufferGeometry(),uv=[],id=[];for(let i=0;i<n;i++){uv.push(0,i/(n-1),1,i/(n-1));if(i<n-1)id.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}this.a=new THREE.Float32BufferAttribute(new Float32Array(n*6),3);g.setAttribute('position',this.a);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(id);this.m=new THREE.Mesh(g,mat);this.m.frustumCulled=false;this.v=V();this.s=V();}
  push(x,y,z){this.h.unshift([x,y,z]);if(this.h.length>this.n)this.h.pop();}
  clear(){this.h.length=0;}
  draw(cam,flat){const{h,n,v,s}=this,A=this.a.array;this.m.visible=h.length>1;if(!this.m.visible)return;for(let i=0;i<n;i++){const p=h[Math.min(i,h.length-1)],q=h[Math.min(i+1,h.length-1)],o=h[Math.max(0,Math.min(i,h.length-1)-1)];v.set(o[0]-q[0],o[1]-q[1],o[2]-q[2]);if(flat)s.set(1,0,0);else{s.set(cam.x-p[0],cam.y-p[1],cam.z-p[2]).cross(v);if(s.lengthSq()<1e-8)s.set(1,0,0);s.normalize();}const w=this.w*(1-.6*i/n);A.set([p[0]-s.x*w,p[1]-s.y*w,p[2]-s.z*w,p[0]+s.x*w,p[1]+s.y*w,p[2]+s.z*w],i*6);}this.a.needsUpdate=true;}
};

/* Quạ mực: cánh lượn */
NK.makeCrow=()=>{const b=new Build();b.add(sph(.34,10,8),5,{scale:[.8,.8,2.2]});b.add(sph(.25,8,7),5,{pos:[0,.18,.72]});b.add(cone(.10,.5,6),4,{pos:[0,.14,1.12],rot:[PI/2,0,0]});for(const s of[-1,1])b.add(sph(.06,6,5),2,{pos:[s*.15,.27,.88]});
  for(const s of[-1,1]){const sh=new THREE.Shape();sh.moveTo(0,.45);sh.quadraticCurveTo(1.3,.95,2.7,.1);sh.lineTo(2.2,-.15);sh.lineTo(2.25,-.55);sh.lineTo(1.6,-.4);sh.lineTo(1.5,-.9);sh.lineTo(.95,-.6);sh.lineTo(.7,-1);sh.lineTo(0,-.6);const g=new THREE.ShapeGeometry(sh,5);b.add(g,o=>o.y<-.12&&o.x>.6?2:5,{rot:[PI/2,0,0],scale:[s,1,1],f:()=>1});}
  const t=new THREE.Shape();t.moveTo(-.1,0);t.lineTo(.1,0);t.lineTo(.55,-1.2);t.lineTo(0,-.9);t.lineTo(-.55,-1.2);b.add(new THREE.ShapeGeometry(t),5,{pos:[0,0,-.6],rot:[PI/2,0,0]});return b.geo();};

/* Đầu rồng thời Lý, nhìn về +Z */
NK.makeDragonHead=()=>{const b=new Build();const S=(k,p,s,r)=>b.add(sph(1,16,12),k,{pos:p,scale:s,rot:r||[0,0,0]});
  S(5,[0,.25,-.5],[1.25,1.05,1.5]);S(5,[0,.18,1.05],[.82,.50,1.55]);S(5,[0,.42,2.25],[.60,.36,.45]);S(2,[0,-.18,.95],[.68,.22,1.45]);S(5,[0,-.88,.75],[.62,.24,1.45],[.30,0,0]);S(2,[0,-.62,.95],[.36,.10,1.25],[.34,0,0]);
  for(const s of[-1,1]){S(4,[s*.70,.78,.35],[.42,.40,.42]);S(7,[s*.80,.80,.58],[.27,.27,.27]);S(5,[s*.86,.80,.80],[.10,.17,.08]);S(4,[s*.30,.56,2.55],[.20,.18,.2]);
    b.add(new THREE.TorusGeometry(.72,.13,6,14,PI*.9),4,{pos:[s*.66,.95,.25],rot:[.1,s*.75,s*.2]});
    const pts=[V(s*.5,1.05,-.5),V(s*.95,1.9,-1.3),V(s*1.0,2.5,-2.4),V(s*1.6,3.3,-3.0)];b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),14,.17,7),4);b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pts[1],V(s*1.7,2.3,-1.4),V(s*2.0,2.9,-1.9)]),8,.10,6),4);
    for(let i=0;i<4;i++)b.add(cone(.10,.42-.05*i,6),3,{pos:[s*(.52-.03*i),-.32,2.15-i*.45],rot:[PI,0,0]});b.add(cone(.10,.4,6),3,{pos:[s*.42,-.95,1.95],rot:[.3,0,0]});
    // bờm lửa
    for(let i=0;i<6;i++){const a=.5+i*.42,L=2.3+.5*Math.sin(i*2.1);b.add(cone(.42,L,5),i%2?2:4,{pos:[s*Math.sin(a)*1.25,.25+Math.cos(a)*1.15,-1.5-L*.28],rot:[-PI/2+.35*Math.cos(a),0,-s*Math.sin(a)*.55],scale:[1,1,.35],w:o=>Math.max(0,o.y/L+.5)*1.8});}}
  b.add(cone(.35,2.4,5),2,{pos:[0,1.75,-1.7],rot:[-1.0,0,0],scale:[.35,1,1],w:o=>Math.max(0,o.y/2.4+.5)*1.5});
  // mào chữ S đặc trưng rồng Lý
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,.7,2.5),V(0,1.5,2.9),V(0,2.0,2.3),V(0,2.7,2.5),V(0,3.2,1.8)]),20,.15,7),4);
  return b.geo();};
NK.makeFin=()=>{const b=new Build();b.add(cone(.5,1.7,5),o=>o.y>.1?4:2,{pos:[0,.7,-.35],rot:[-.65,0,0],scale:[.22,1,1]});return b.geo();};

/* ---- Tranh vẽ tay bằng canvas ---- */
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];};
const tx=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;t.generateMipmaps=true;return t;};
/* Bốn dáng mây cuộn; R = độ sáng, G = viền vàng */
NK.cloudTex=()=>{const S=1024,[c,x]=cv(S*2,S*2);
  for(let k=0;k<4;k++){const r=rng(k*77+13);x.save();x.translate(k%2*S,(1-(k>>1))*S);x.beginPath();x.rect(4,4,S-8,S-8);x.clip();
    const tail=(y,w,h,o)=>{x.beginPath();x.moveTo(S/2+o-w,y);x.bezierCurveTo(S/2+o-w*.5,y-h,S/2+o+w*.5,y-h,S/2+o+w,y);x.bezierCurveTo(S/2+o+w*.5,y+h*.35,S/2+o-w*.5,y+h*.35,S/2+o-w,y);x.fillStyle='rgb(150,0,0)';x.fill();x.strokeStyle='rgb(200,255,0)';x.lineWidth=5;x.stroke();};
    const lobe=(px,py,R,f)=>{const g=x.createLinearGradient(0,py-R,0,py+R);g.addColorStop(0,'rgb(255,0,0)');g.addColorStop(.55,'rgb(210,0,0)');g.addColorStop(1,'rgb(60,0,0)');x.beginPath();x.arc(px,py,R,0,7);x.fillStyle=g;x.fill();x.strokeStyle='rgb(200,255,0)';x.lineWidth=6;x.stroke();
      x.lineWidth=4;x.lineCap='round';x.beginPath();const T=11.5;for(let i=0;i<=70;i++){const a=i/70*T,q=R*(.84-.70*i/70),A=(f?PI-a:a)+(f?.3:-.3)-1.2*(f?-1:1);const X=px+Math.cos(A)*q,Y=py+Math.sin(A)*q;i?x.lineTo(X,Y):x.moveTo(X,Y);}x.stroke();};
    const by=S*.70;tail(by+10,S*.47,50,0);
    const L=[],n=5+k;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1;L.push([S/2+u*S*.32,by-60-(1-u*u)*S*(.20+.05*(k%2))-r()*40,S*(.085+.075*(1-u*u)+r()*.03),u<0]);}
    L.sort((a,b)=>a[1]-b[1]).forEach(l=>lobe(...l));for(let i=0;i<4+k%2;i++){const u=(i+.5)/(4+k%2)*2-1;lobe(S/2+u*S*.27,by-45+r()*15,S*(.075+.03*r()),u<0);}
    tail(by+30,S*.36,42,(k%2?1:-1)*S*.08);tail(by+62,S*.24,30,(k%2?-1:1)*S*.12);x.restore();}
  return tx(c);};

/* Ba mặt nạ tuồng: đỏ trung dũng, trắng gian hùng, xanh yêu quái */
NK.maskTex=k=>{const W=512,H=640,[c,x]=cv(W,H),base=['#c4261a','#f3e6cb','#12636a'][k],ink='#160c0d',acc=['#f3e6cb','#c4261a','#f0b545'][k],au='#f0b545';
  const mir=f=>{for(const s of[1,-1]){x.save();x.translate(W/2,0);x.scale(s,1);f();x.restore();}};
  const P=(d,f,l,s)=>{const p=new Path2D(d);if(f){x.fillStyle=f;x.fill(p);}if(l){x.lineWidth=l;x.strokeStyle=s||ink;x.lineJoin='round';x.lineCap='round';x.stroke(p);}};
  // bờm và sừng
  mir(()=>{for(let i=0;i<7;i++){const a=-1.45+i*.36,R=250+30*Math.sin(i*2.2);x.save();x.translate(20,270);x.rotate(a);P(`M60 -46 Q${R*.7} -60 ${R} -8 Q${R*.75} 6 ${R*.84} 34 Q${R*.5} 30 60 46Z`,i%2?ink:'#3a0f10',6,au);x.restore();}});
  mir(()=>P('M95 120 Q150 70 140 8 Q215 70 172 168Z',au,7));
  P('M256 96 C400 96 440 190 430 310 C424 430 350 560 256 590 C162 560 88 430 82 310 C72 190 112 96 256 96Z',base,12);
  x.save();x.clip(new Path2D('M256 96 C400 96 440 190 430 310 C424 430 350 560 256 590 C162 560 88 430 82 310 C72 190 112 96 256 96Z'));
  mir(()=>{P('M0 90 L52 90 Q30 170 46 236 Q20 220 0 226Z',acc);
    P('M34 262 Q70 150 190 142 Q150 176 178 196 Q120 190 60 280Z',ink,5,au);         // mày lửa
    P('M30 318 Q62 250 140 262 Q176 276 186 330 Q120 372 44 352Z',ink);               // hốc mắt
    P('M48 318 Q92 276 158 310 Q104 348 48 318Z','#fff6df',5);x.beginPath();x.arc(104,312,18,0,7);x.fillStyle=k==1?'#c4261a':ink;x.fill();x.beginPath();x.arc(98,305,6,0,7);x.fillStyle='#fff';x.fill();
    x.lineWidth=11;x.strokeStyle=acc;x.lineCap='round';x.beginPath();for(let i=0;i<=40;i++){const a=i/40*9,q=52*(1-i/46);const X=112+Math.cos(a+.6)*q,Y=430+Math.sin(a+.6)*q*.95;i?x.lineTo(X,Y):x.moveTo(X,Y);}x.stroke();  // xoáy má
    P('M172 250 Q150 380 176 500',null,9,acc);
    P('M0 330 Q14 380 40 392 Q52 420 26 428 L0 430Z',base,8);x.beginPath();x.ellipse(24,412,11,8,0,0,7);x.fillStyle=ink;x.fill();
    P('M0 466 Q60 436 124 470 Q92 540 0 534Z',ink,7,au);P('M0 474 L16 474 L22 500 L28 472 L50 470 L58 494 L66 470 L92 470 L106 516 L78 476 L0 480Z','#fff6df');P('M22 530 L34 498 L46 527Z','#fff6df');
  });
  x.beginPath();x.arc(W/2,168,24,0,7);x.fillStyle=au;x.fill();x.lineWidth=6;x.strokeStyle=ink;x.stroke();x.restore();
  P('M256 96 C400 96 440 190 430 310 C424 430 350 560 256 590 C162 560 88 430 82 310 C72 190 112 96 256 96Z',null,6,au);
  mir(()=>{for(let i=0;i<4;i++){const u=20+i*36;P(`M${u} ${570-i*20} Q${u+16} ${610-i*8} ${u-4+i*7} ${636-i*8} Q${u+34} ${610-i*12} ${u+30} ${552-i*22}Z`,ink,3,au);}});
  return tx(c);};
NK.makeMaskGeo=()=>{const g=new THREE.PlaneGeometry(5,6.25,14,16),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i);P.setZ(i,1.25-x*x*.17-y*y*.06+Math.exp(-(x*x*3+Math.pow(y+.6,2)*.8))*.55);}g.computeVertexNormals();return g;};
}
