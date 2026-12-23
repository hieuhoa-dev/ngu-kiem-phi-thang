/* Thế giới: long mạch (đường bay), núi non, mây, trận môn, linh khí */
'use strict';
{
const {rng,clamp,lerp,U}=NK, SEA=-48, BASE=SEA-5;
NK.cx=s=>60*Math.sin(s/310)+26*Math.sin(s/137+1.3);
NK.cy=s=>7*Math.sin(s/260+.6)+3*Math.sin(s/97);
NK.dir=s=>(NK.cx(s+1)-NK.cx(s-1))/2;
class Kind{ // một nhóm InstancedMesh có danh sách phần tử
  constructor(scene,geo,mat,cap,attrs=[]){this.cap=cap;this.items=[];this.dirty=true;this.attrs=attrs;this.mesh=new THREE.InstancedMesh(geo,mat,cap);this.mesh.frustumCulled=false;this.mesh.count=0;for(const a of attrs)geo.setAttribute(a,new THREE.InstancedBufferAttribute(new Float32Array(cap),1));scene.add(this.mesh);}
  add(it){if(this.items.length<this.cap){this.items.push(it);this.dirty=true;}return it;}
  cull(s){const n=this.items.length;this.items=this.items.filter(i=>i.s>s&&!i.dead);if(this.items.length!==n)this.dirty=true;}
  sync(force){if(!this.dirty&&!force)return;this.dirty=false;const A=this.mesh.instanceMatrix.array;this.items.forEach((it,i)=>{A.set(it.m.elements,i*16);for(const a of this.attrs)this.mesh.geometry.attributes[a].array[i]=it[a]||0;});this.mesh.count=this.items.length;this.mesh.instanceMatrix.needsUpdate=true;for(const a of this.attrs)this.mesh.geometry.attributes[a].needsUpdate=true;}
}
NK.Kind=Kind;
const q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),k=new THREE.Vector3();
const mtx=NK.mtx=(x,y,z,rx,ry,rz,sx,sy,sz,m)=>(m||new THREE.Matrix4()).compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),k.set(sx,sy,sz));

NK.World=class{
  constructor(scene){this.scene=scene;const K=(g,m,c,a)=>new Kind(scene,g,m,c,a),L=NK.lacMat;
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(1000,48,32),NK.skyMat);this.sky.frustumCulled=false;this.sky.renderOrder=-10;scene.add(this.sky);
    this.sea=new THREE.Mesh(new THREE.PlaneGeometry(4200,4200).rotateX(-Math.PI/2),NK.seaMat);this.sea.frustumCulled=false;scene.add(this.sea);
    this.pil=[1,2,3,4].map(i=>K(NK.makePillar(i),NK.rockMat,80));this.isl=[1,2].map(i=>K(NK.makeIsle(i),NK.rockMat,26));this.arc=K(NK.makeArch(),NK.rockMat,8);
    this.pin=[1,2,3].map(i=>K(NK.makePine(i),L,200));this.pag=[2,3].map(i=>K(NK.makePagoda(i),L,24));this.gate=K(NK.makeGate(),L,14);
    const cg=new THREE.PlaneGeometry(1,1);this.cl=K(cg,NK.cloudMat(NK.cloudTex()),190,['aTile']);
    this.glow=K(new THREE.PlaneGeometry(1,1),NK.glowMat,420,['aT','aA']);
    this.kinds=[...this.pil,...this.isl,this.arc,...this.pin,...this.pag,this.cl];this.reset(0);}
  reset(s){for(const k of [...this.kinds,this.gate])(k.items=[],k.dirty=true);this.solids=[];this.orbs=[];this.r=rng(s*7+91);this.sc=Math.floor((s-260)/40)*40;this.gs=1e9;this.last=-1;}
  pine(x,y,z,s,sc){const r=this.r;this.pin[r()*3|0].add({s,m:mtx(x,y,z,(r()-.5)*.3,r()*6.3,(r()-.5)*.3,sc,sc*(.9+r()*.3),sc)});}
  pillar(s,x,sx,sy,ob){const r=this.r,v=r()*4|0,K=this.pil[v],ry=r()*6.283,X=NK.cx(s)+x,Z=-s,g=K.mesh.geometry.userData;K.add({s,m:mtx(X,BASE,Z,0,ry,0,sx,sy,sx)});
    const at=t=>{const[R,a,b]=g.at(t),c=Math.cos(ry),d=Math.sin(ry);return[R*sx,X+(a*c+b*d)*sx,Z+(-a*d+b*c)*sx];};
    const top=at(1),far=Math.abs(x)>90,ts=clamp(sx,.55,1.5);
    if(sx>1.05&&r()<.30)this.pag[r()*2|0].add({s,m:mtx(top[1],BASE+100*sy-.8,top[2],0,r()*6,0,1.25*sx,1.25*sx,1.25*sx)});
    else for(let i=0;i<(far?1:3);i++){const a=r()*6.28,d=r()*3.4*sx;this.pine(top[1]+Math.cos(a)*d,BASE+100*sy-1.2,top[2]+Math.sin(a)*d,s,ts*(.8+r()*.6));}
    for(let i=0;i<(far?1:3);i++){const t=.56+r()*.34,[R,a,b]=at(t),w=r()*6.28;this.pine(a+Math.cos(w)*R*.86,BASE+100*sy*t,b+Math.sin(w)*R*.86,s,ts*(.55+r()*.4));}
    if(ob)this.solids.push({s,kind:0,at,h:100*sy,R:sx*13});}
  isle(s,x,y,sc,ob){const r=this.r,X=NK.cx(s)+x,Y=NK.cy(s)+y;this.isl[r()*2|0].add({s,m:mtx(X,Y,-s,0,r()*6,0,sc,sc,sc)});
    for(let i=0;i<3;i++){const a=r()*6.28,d=(1+r()*2.4)*sc;this.pine(X+Math.cos(a)*d,Y+1.1*sc,-s+Math.sin(a)*d,s,.6*sc*(.8+r()*.5));}
    if(sc>1.6&&r()<.6)this.pag[0].add({s,m:mtx(X,Y+1.3*sc,-s,0,r()*6,0,.75*sc,.75*sc,.75*sc)});
    if(ob)this.solids.push({s,kind:1,X,Y:Y-2.4*sc,rx:5.2*sc,ry:5*sc,R:7*sc});}
  arch(s,y){const X=NK.cx(s),Y=NK.cy(s)+y;this.arc.add({s,m:mtx(X,Y,-s,0,0,0,1,1,1)});this.solids.push({s,kind:2,X,Y,R:7});for(let i=0;i<5;i++)this.pine(X+(i-2)*3.2,Y+Math.sqrt(196-Math.pow((i-2)*3.2,2))+2.3,-s,s,.75+this.r()*.4);}
  cloud(s,x,y,w){const r=this.r;this.cl.add({s,aTile:r()*4|0,m:mtx(NK.cx(s)+x,y,-s,0,0,0,w*(r()<.5?-1:1),w,1)});}
  orb(s,x,y,t=0){this.orbs.push({s,x,y,aT:t,aA:1,r0:this.r()*6});}
  addGate(s,x,y){this.gate.add({s,x,y,m:new THREE.Matrix4()});}
  // khoảng cách từ nhân vật tới bề mặt vật cản (âm = va chạm)
  clear(o,X,Y,Z){if(o.kind===0){const t=(Y-BASE)/o.h;if(t>1.0)return (t-1)*o.h+.4;const[R,x,z]=o.at(t);return Math.hypot(X-x,Z-z)-R*.94;}
    if(o.kind===1){const a=(X-o.X)/o.rx,b=(Y-o.Y)/o.ry,c=(Z+o.s)/o.rx;return (Math.hypot(a,b,c)-1)*Math.min(o.rx,o.ry);}
    const x=X-o.X,y=Y-o.Y,d=y<0?Math.abs(Math.abs(x)-14):Math.abs(Math.hypot(x,y)-14);return Math.hypot(d,(Z+o.s)*.8)-3.4;}
  scenery(s){const r=this.r;for(const sd of[-1,1]){if(r()<.62){const w=.9+r()*1.0;this.pillar(s+r()*30,sd*(34+13*w+r()*26),w,.55+r()*.62);}
      for(let i=0;i<2;i++)if(r()<.72){const w=1.3+r()*2.2;this.pillar(s+r()*40,sd*(110+r()*230),w,.7+r()*.8);}
      if(r()<.16)this.isle(s+r()*30,sd*(36+r()*40),4+r()*22,1.5+r()*1.4);}
    for(let i=0;i<6;i++){const w=34+r()*70;this.cloud(s+r()*40,(r()-.5)*460,SEA+w*.10+r()*9,w);}
    for(let i=0;i<2;i++){const w=16+r()*30,sd=r()<.5?-1:1;this.cloud(s+r()*40,sd*(26+w*.5+r()*150),-22+r()*70,w);}}
  gen(ps,D,end){while(this.sc<ps+920){this.scenery(this.sc);this.sc+=40;}
    while(this.gs<Math.min(ps+520,end)){this.gs+=this.pattern(this.gs,D);}
    if((ps/20|0)!==this.last){this.last=ps/20|0;for(const k of [...this.kinds,this.gate])k.cull(ps-260);this.solids=this.solids.filter(o=>o.s>ps-14);this.orbs=this.orbs.filter(o=>o.s>ps-12);}
    for(const k of this.kinds)k.sync();}
  line(s,n,f,gap=5.5){for(let i=0;i<n;i++){const[x,y]=f(i/(n-1||1));this.orb(s+i*gap,x,y);}}
  pattern(s,D){const r=this.r,R=()=>r()*2-1;const L=['gates','slalom','spiral','isles','crows'];if(D>0)L.push('arch','mask','slalom');if(D>1)L.push('canyon','mask','isles','crows');if(D>2)L.push('canyon','duo');
    let k=L[r()*L.length|0];if(k===this.prev)k=L[r()*L.length|0];if(this.count===0)k='gates';if(this.count===1)k='slalom';if(this.count===2)k='crows';this.count++;this.prev=k;
    if(this.count%6===0)this.orb(s-14,R()*6,R()*4+2,3);
    if(k==='gates'){const a=r()*6,n=4;for(let i=0;i<n;i++)this.addGate(s+i*44,Math.sin(a+i*1.25)*7,2+Math.cos(a+i*1.7)*4.4);
      this.line(s+8,3*8-6,t=>{const u=t*(n-1);return[Math.sin(a+u*1.25)*7,2+Math.cos(a+u*1.7)*4.4];},(n-1)*44/(3*8-6));return n*44+26;}
    if(k==='slalom'){const n=4+Math.min(2,D),g=52-Math.min(12,D*3),a=r()<.5?1:-1;for(let i=0;i<n;i++){const sd=i%2?a:-a;this.pillar(s+i*g,sd*(4.5+r()*2),.34+r()*.12,r()<.3?.52:.78+r()*.1,true);if(r()<.35+D*.1)this.pillar(s+i*g+8,sd*(14+r()*3),.4+r()*.2,.7+r()*.2,true);}
      this.line(s,n*7,t=>{const u=t*n;return[Math.cos(u*Math.PI)*a*6.5,1+Math.sin(u*2)*3];},g/7);return n*g+30;}
    if(k==='spiral'){const a=r()*6;this.line(s,30,t=>[Math.cos(a+t*13)*6,2+Math.sin(a+t*13)*5],4.6);this.addGate(s+150,Math.cos(a+13.6)*4,2+Math.sin(a+13.6)*3);if(D>1)this.isle(s+66,0,2,.75,true);return 185;}
    if(k==='isles'){const n=5+Math.min(4,D);for(let i=0;i<n;i++){const x=R()*11,y=R()*6+3;this.isle(s+i*30,x,y,.75+r()*.5,true);const ox=x>0?x-9:x+9;this.line(s+i*30-6,3,()=>[clamp(ox,-12,12),y-1],5);}return n*30+40;}
    if(k==='arch'){const n=2+(D>2);for(let i=0;i<n;i++){const y=-3+R()*2.5;this.arch(s+i*76,y);this.addGate(s+i*76,R()*4,y+4+r()*2.5);}this.line(s+14,10,t=>[Math.sin(t*6)*4,1+t*2]);return n*76+36;}
    if(k==='canyon'){const n=7+Math.min(3,D);let x=R()*3;for(let i=0;i<n;i++){x=clamp(x+R()*5.5,-7,7);this.pillar(s+i*32,x-12.5-r()*1.5,.52+r()*.12,.82,true);this.pillar(s+i*32+4,x+12.5+r()*1.5,.52+r()*.12,.82,true);for(let j=0;j<3;j++)this.orb(s+i*32+j*7,x,2+Math.sin(i+j*.3)*3);}return n*32+30;}
    if(k==='crows'||k==='mask'||k==='duo'){this.ev.push({s:s-70,k,n:k==='crows'?5+Math.min(6,D*2):k==='duo'?2:1});this.line(s+20,14,t=>[Math.sin(t*9)*7,2+Math.cos(t*7)*4],7);if(D>1)this.pillar(s+90,R()*6,.36,.8,true);return k==='crows'?130:200;}
    return 60;}
  begin(s){this.gs=s;this.count=0;this.ev=[];}
};
}
