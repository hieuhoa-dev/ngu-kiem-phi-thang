/* Vòng lặp chính: người chơi, kiếm trận, yêu quái, thiên kiếp, máy quay */
'use strict';
{
const {clamp,lerp,ss,U,cx,cy,dir,mtx}=NK,$=i=>document.getElementById(i),PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z),R=()=>Math.random()*2-1;
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const REALMS=[['Luyện Khí','煉氣'],['Trúc Cơ','築基'],['Kim Đan','金丹'],['Nguyên Anh','元嬰'],['Hóa Thần','化神']];
const TURN=['','nhị chuyển','tam chuyển','tứ chuyển','ngũ chuyển'];
const realmName=r=>REALMS[r%5][0]+(r>=5?' '+(TURN[r/5|0]||`${(r/5|0)+1} chuyển`):'');
const SPELLS=[
 ['blades','劍','Phân kiếm quyết','Thêm 2 phi kiếm vào kiếm luân'],['dmg','金','Canh Kim kiếm khí','Mỗi nhát kiếm mạnh thêm 50%'],['agil','風','Ngự phong thuật','Lái kiếm nhanh nhạy hơn 20%'],
 ['shield','盾','Kim liên hộ thể','Thêm 1 cánh sen, hồi đầy hộ thể'],['magnet','靈','Tụ linh trận','Hút linh khí từ xa gần gấp đôi'],['dash','飛','Thần hành bộ','Lướt hồi nhanh hơn 35%'],
 ['will','意','Kiếm tâm thông minh','Kiếm ý tích nhanh hơn 40%'],['heal','春','Hồi xuân công','Cứ 45 linh khí hồi 1 cánh sen']];
const newStat=()=>({blades:5,dmg:1,agil:1,max:4,magnet:3.2,dash:1.7,will:1,heal:0});

/* ---- Lưu trữ ---- */
let save={best:0,far:0,check:null,snd:true};try{save=Object.assign(save,JSON.parse(localStorage.getItem('ngukiem.v1')||'{}'));}catch(e){}
const store=()=>{try{localStorage.setItem('ngukiem.v1',JSON.stringify(save));}catch(e){}};

/* ---- Dựng cảnh ---- */
const canvas=$('view');let gl;
try{gl=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});}catch(e){document.body.classList.add('nogl');throw e;}
gl.outputColorSpace=THREE.LinearSRGBColorSpace;gl.autoClear=false;gl.setClearColor(0,0);gl.setPixelRatio(1);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.3,2200),post=new NK.Post(gl),W=new NK.World(scene);
let vw=1,vh=1,scale=Math.min(devicePixelRatio||1,1.75),maxScale=scale,BX=14;const BLO=-7,BHI=11;
const resize=()=>{vw=innerWidth||1;vh=innerHeight||1;gl.setSize(vw*scale|0,vh*scale|0,false);post.size(Math.max(4,vw*scale|0),Math.max(4,vh*scale|0));cam.aspect=vw/vh;BX=cam.aspect<.8?9.5:14;};addEventListener('resize',resize);

const H=NK.makeHero(),rig=new THREE.Group();rig.add(H.g);H.g.scale.setScalar(1.18);scene.add(rig);
const red=NK.silkMat('#c5281b','#8d1712',.9),hairM=NK.silkMat('#170d0f','#2b1614',0),pale=NK.silkMat('#f7ecd0','#e2b56b',.8);
const silks=[[new NK.Silk(16,3.1,.085,red),H.body,V(.12,1.02,.16),1,.2],[new NK.Silk(16,2.6,.075,red),H.body,V(-.10,1.02,.16),3,1.1],[new NK.Silk(12,1.15,.10,hairM),H.body,V(0,1.60,.15),5,0],[new NK.Silk(11,1.25,.035,pale),H.body,V(.34,1.74,.12),7,.6],[new NK.Silk(11,1.05,.035,pale),H.body,V(-.34,1.74,.12),9,.9],[new NK.Silk(9,.8,.05,red),H.g,V(0,0,2.0),11,1.4]];
silks.forEach(s=>rig.add(s[0].m));
const mainTrail=new NK.Trail(30,.34,NK.trailMat('#ffd489',1));scene.add(mainTrail.m);

// kiếm luân
const swordK=new NK.Kind(scene,NK.makeSword(false),NK.lacMat,96),trailM=NK.trailMat('#ffd98f',.9);let swords=[];const trails=[];for(let i=0;i<40;i++){const t=new NK.Trail(11,.13,trailM);t.m.visible=false;scene.add(t.m);trails.push(t);}
const crowK=new NK.Kind(scene,NK.makeCrow(),NK.lacMat,40);
const maskGeo=NK.makeMaskGeo(),maskTex=[0,1,2].map(NK.maskTex),masks=[0,1,2,0,1,2].map(k=>{const m=new THREE.Mesh(maskGeo,NK.maskMat(maskTex[k]));m.visible=false;m.frustumCulled=false;scene.add(m);return m;});
const bolts=[...Array(8)].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(6,120,1,1),NK.boltMat.clone());Object.assign(m.material.uniforms,U);m.visible=false;m.frustumCulled=false;scene.add(m);return m;});
// vụn vàng
const FN=520,fl={p:new Float32Array(FN*3),s:new Float32Array(FN*4),v:[],i:0};{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(fl.p,3));g.setAttribute('aS',new THREE.BufferAttribute(fl.s,4));for(let i=0;i<FN;i++){fl.v.push({x:0,y:0,z:0,l:0,m:1});fl.s[i*4+2]=Math.random();}const m=new THREE.Points(g,NK.flakeMat);m.frustumCulled=false;scene.add(m);fl.g=g;}
{const n=170,a=new Float32Array(n*3).map(Math.random),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const m=new THREE.Points(g,NK.dustMat);m.frustumCulled=false;scene.add(m);
 const w=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1).rotateX(PI/2);w.index=b.index;w.setAttribute('position',b.attributes.position);w.setAttribute('aO',new THREE.InstancedBufferAttribute(new Float32Array(70*3).map(Math.random),3));w.instanceCount=70;const wm=new THREE.Mesh(w,NK.windMat);wm.frustumCulled=false;scene.add(wm);}

/* ---- Rồng kiếp ---- */
const DR=(()=>{const N=92,S=12,pos=new Float32Array(N*(S+1)*3),nor=new Float32Array(N*(S+1)*3),uv=[],id=[];for(let i=0;i<N;i++)for(let j=0;j<=S;j++){uv.push(j/S,i/(N-1));if(i<N-1&&j<S){const a=i*(S+1)+j,b=a+S+1;id.push(a,a+1,b,a+1,b+1,b);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(id);
  const grp=new THREE.Group(),body=new THREE.Mesh(g,NK.dragonMat);body.material.side=THREE.DoubleSide;body.frustumCulled=false;const head=new THREE.Mesh(NK.makeDragonHead(),NK.lacMat);head.frustumCulled=false;grp.add(body,head);const fin=new NK.Kind(grp,NK.makeFin(),NK.lacMat,46);for(let i=0;i<44;i++)fin.items.push({s:1e9,m:new THREE.Matrix4()});
  const wh=[-1,1].map(s=>{const t=new NK.Trail(16,.11,NK.silkMat('#f0b545','#c5281b',0));grp.add(t.m);return t;});scene.add(grp);grp.visible=false;return{N,S,pos,nor,g,grp,body,head,fin,wh,P:[...Array(N)].map(()=>V(0,0,0)),on:false};})();

/* ---- Trạng thái ---- */
const G=NK.G={st:'title',t:0,ps:400,ox:0,oy:2,vx:0,vy:0,tx:0,ty:2,sp:36,boost:0,realm:0,score:0,hp:4,will:0,combo:0,stat:newStat(),inv:0,dashT:0,dashCD:0,slow:1,shake:0,hurt:0,kiep:0,
  foes:[],bul:[],zap:[],orbN:0,fireT:0,castT:0,ultT:0,end:1e9,s0:0,palA:0,palB:0,palT:0,mode:0,modeT:0,nearN:0,kills:0};
const C={yaw:.95,pitch:-.06,dist:5.6,fov:40,look:0,roll:0,sx:0,sy:0,F:V(0,0,0),snap:true};
const world=(x,y,s,o)=>o.set(cx(s)+x,cy(s)+y,-s),T1=V(0,0,0),T2=V(0,0,0),T3=V(0,0,0),M1=new THREE.Matrix4(),Q1=new THREE.Quaternion(),HP=V(0,0,0);
const playing=()=>G.st==='fly'||G.st==='kiep';

const burst=(x,y,z,n,sp,size=.16,fwd=.75)=>{for(let k=0;k<n;k++){const i=fl.i=(fl.i+1)%FN,v=fl.v[i],a=Math.random()*6.28,b=Math.acos(R()),q=sp*(.3+Math.random()*.7);fl.p.set([x,y,z],i*3);v.x=Math.sin(b)*Math.cos(a)*q;v.y=Math.sin(b)*Math.sin(a)*q;v.z=Math.cos(b)*q-G.sp*fwd;v.l=v.m=.6+Math.random()*1.1;fl.s[i*4]=size*(.5+Math.random());}};
const burstL=(x,y,r,n,sp,size)=>{world(x,y,G.ps+r,T3);burst(T3.x,T3.y,T3.z,n,sp,size,1);};

/* ---- Giao diện ---- */
const fmt=n=>Math.floor(n).toLocaleString('vi-VN');
let toastT;const toast=(a,b)=>{const e=$('toast');e.replaceChildren(Object.assign(document.createElement('b'),{textContent:a}),...(b?[Object.assign(document.createElement('span'),{textContent:b})]:[]));e.classList.remove('go');void e.offsetWidth;e.classList.add('go');};
const hint=(t,ms=5200)=>{const e=$('hint');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),ms);};
const splash=(han,name,sub)=>{const e=$('splash');e.querySelector('i').textContent=han;e.querySelector('b').textContent=name;e.querySelector('span').textContent=sub;e.classList.remove('go');void e.offsetWidth;e.classList.add('go');};
const petals=()=>{$('hp').innerHTML=[...Array(G.stat.max)].map((_,i)=>`<svg viewBox="0 0 24 32" class="${i<G.hp?'':'off'}"><path d="M12 1C20 9 23 18 12 31C1 18 4 9 12 1Z"/><path d="M12 8v18" class="v"/></svg>`).join('');$('hp').setAttribute('aria-label',`Hộ thể ${G.hp} trên ${G.stat.max}`);};
const show=id=>{for(const p of document.querySelectorAll('.panel'))p.hidden=p.id!==id;document.body.dataset.st=id||(playing()?'play':'cine');if(id){const b=$(id).querySelector('button');b?.focus({preventScroll:true});}};
let hudT=0;const hud=dt=>{hudT-=dt;if(hudT>0)return;hudT=.08;$('score').textContent=fmt(G.score);$('combo').textContent=G.combo>1?`Liên trận ×${G.combo}`:'';
  const w=clamp(G.will,0,100);$('ult').style.setProperty('--p',w+'%');$('ult').classList.toggle('full',w>=100);$('dash').style.setProperty('--p',clamp(100-G.dashCD/G.stat.dash*100,0,100)+'%');
  let p;if(G.st==='kiep'){p=DR.on?DR.gems.reduce((a,g)=>a+Math.max(0,g.hp),0)/DR.full:clamp(G.kt/G.kd,0,1);}else p=clamp((G.ps-G.s0)/(G.end-G.s0),0,1);
  $('prog').style.setProperty('--p',p*100+'%');$('prog').classList.toggle('kiep',G.st==='kiep');};
const label=()=>{$('realm').textContent=G.st==='kiep'?(DR.on?'Kiếp long':'Lôi kiếp'):realmName(G.realm);};

/* ---- Dòng chơi ---- */
const clearFoes=()=>{G.foes=[];G.bul=[];G.zap=[];masks.forEach(m=>m.visible=false);DR.on=false;DR.win=0;DR.grp.visible=false;};
const setSwords=()=>{swords=[...Array(G.stat.blades)].map((_,i)=>({st:0,x:0,y:0,r:0,i,q:new THREE.Quaternion(),d:V(0,1,0)}));trails.forEach(t=>t.clear());};
const beginRealm=()=>{G.s0=G.ps;G.end=G.ps+1750+Math.min(G.realm,5)*170;W.solids=[];W.orbs=[];W.gate.items=[];W.gate.dirty=true;W.begin(G.ps+170);G.palA=G.palB=G.realm%5;G.palT=0;G.combo=0;clearFoes();label();petals();
  save.check={realm:G.realm,stat:{...G.stat},score:Math.floor(G.score)};save.far=Math.max(save.far,G.realm);store();};
const start=(ck)=>{NK.audio.start();NK.audio.fx('rise');G.realm=ck?ck.realm:0;G.stat=ck?Object.assign(newStat(),ck.stat):newStat();G.score=ck?ck.score:0;G.hp=G.stat.max;G.will=0;G.orbN=0;G.kills=0;G.ps=400;G.ox=0;G.oy=G.ty=2;G.tx=0;G.kiep=0;W.reset(400);setSwords();
  beginRealm();G.st='intro';G.stT=0;C.yaw=2.75;C.pitch=-.12;C.dist=4.2;C.fov=44;C.look=0;C.snap=true;show(null);splash(REALMS[G.realm%5][1],realmName(G.realm),['Son · bình minh sơ nhập đạo','Thanh lục · ngàn dặm giang sơn','Then dạ · trăng vỏ trứng','Tuyết trắng · tâm như băng','Kim sắc · cửa trời dát vàng'][G.realm%5]);};
const toKiep=()=>{G.st='kiep';DR.win=0;G.inv=Math.max(G.inv,2.6);G.kt=0;G.at=3.2;G.stT=0;G.kind=G.realm%5;W.gs=1e9;NK.audio.fx('bolt');U.uFlash.value=1.2;const dragon=G.kind%2===1||G.kind===4;G.kd=dragon?1e9:24+Math.min(10,G.realm*2.5);
  if(dragon){const n=[0,5,0,6,7][G.kind],hp=20+8*Math.min(G.realm,9);DR.on=true;DR.t=0;DR.win=0;DR.gone=0;DR.full=n*hp;DR.gems=[...Array(n)].map((_,i)=>({hp,i:9+i*(n>6?9:11),x:0,y:0,r:99,gem:true,hit:0}));DR.grp.visible=true;NK.dragonMat.uniforms.uWin.value=0;NK.audio.fx('roar');}
  label();splash('天劫',dragon?'Kiếp long giáng thế':'Lôi kiếp',dragon?'Phá hết long châu để độ kiếp':'Tránh cột sét, cầm cự tới khi trời quang');};
const breakthrough=()=>{G.st='break';G.stT=0;G.bul=[];G.zap=[];G.score+=1500*(G.realm+1);NK.audio.fx('rise');U.uFlash.value=1.4;G.palA=G.realm%5;G.palB=(G.realm+1)%5;G.foes.forEach(f=>f.hp=0);show(null);
  splash(REALMS[(G.realm+1)%5][1],G.realm%5===4?'Phi thăng':'Đột phá '+realmName(G.realm+1),G.realm%5===4?'Kiếp tận, cửa trời mở':'Độ kiếp thành công');};
const choose=()=>{G.st='choose';const s=SPELLS.filter(x=>!(x[0]==='heal'&&G.stat.heal)&&!(x[0]==='blades'&&G.stat.blades>13)).sort(()=>Math.random()-.5).slice(0,3);
  $('spells').innerHTML=s.map((x,i)=>`<button data-k="${x[0]}"><i lang="zh-Hant">${x[1]}</i><b>${x[2]}</b><span>${x[3]}</span><kbd>${i+1}</kbd></button>`).join('');$('splash').classList.remove('go');$('nextName').textContent='Bước vào '+realmName(G.realm+1);show('choose');};
const learn=k=>{const s=G.stat;if(k==='blades')s.blades+=2;if(k==='dmg')s.dmg+=.5;if(k==='agil')s.agil+=.2;if(k==='shield'){s.max++;G.hp=s.max;}if(k==='magnet')s.magnet*=1.8;if(k==='dash')s.dash*=.65;if(k==='will')s.will+=.4;if(k==='heal')s.heal=1;
  G.realm++;G.hp=Math.min(s.max,G.hp+1);setSwords();beginRealm();G.st='fly';G.inv=2;NK.audio.fx('heal');show(null);};
const record=()=>{const nb=G.score>save.best;if(nb)save.best=Math.floor(G.score);store();return nb;};
const die=()=>{G.st='dead';G.stT=0;G.slow=.25;NK.audio.fx('hurt');NK.audio.fx('bolt');};
const deadPanel=()=>{const nb=record();$('deadStat').innerHTML=`<b>${fmt(G.score)}</b> tu vi${nb?' (kỷ lục mới)':`, kỷ lục ${fmt(save.best)}`}`;$('deadSub').textContent=`Ngã xuống ở ${realmName(G.realm)}, đã trảm ${G.kills} yêu.`;$('retry').textContent='Tái tu từ '+realmName(G.realm);show('dead');};
const pause=()=>{if(!playing())return;G.prev=G.st;G.st='pause';NK.audio.pause(true);show('pause');};
const resume=()=>{G.st=G.prev;NK.audio.pause(false);show(null);};
const photo=on=>{if(on){G.st='photo';G.ph={yaw:C.yaw,pitch:C.pitch,dist:C.dist,fov:C.fov,look:0};document.body.dataset.st='photo';for(const p of document.querySelectorAll('.panel'))p.hidden=true;}else{G.st='pause';show('pause');}};
const home=()=>{G.st='title';clearFoes();NK.audio.pause(false);W.reset(G.ps);G.kiep=0;G.ox=0;G.oy=2;G.palA=G.palB=save.far%5;G.palT=0;setSwords();C.snap=true;titleUI();show('title');};
const titleUI=()=>{const c=save.check;$('cont').hidden=!(c&&c.realm>0);if(c)$('cont').textContent='Tiếp tục ở '+realmName(c.realm);$('best').textContent=save.best?`Kỷ lục ${fmt(save.best)} tu vi`:'';$('snd').textContent=NK.audio.on?'Tắt tiếng':'Bật tiếng';$('snd2').textContent=$('snd').textContent;};

const hurt=(why)=>{if(G.inv>0||!playing()||G.stT<0)return;G.hp--;G.inv=1.8;G.hurt=1;G.shake=1;G.slow=.35;G.combo=0;NK.audio.fx('hurt');petals();burstL(G.ox,G.oy+1,0,34,13,.2);if(G.hp<=0)die();else if(why)toast(why);};
const addWill=n=>{const b=G.will;G.will=Math.min(100,G.will+n*G.stat.will);if(b<100&&G.will>=100){NK.audio.fx('heal');if(G.realm===0)hint(touch?'Kiếm ý viên mãn. Chạm ấn 萬 để thi triển Vạn kiếm quy tông':'Kiếm ý viên mãn. Nhấn E để thi triển Vạn kiếm quy tông');}};
const dash=()=>{if(!playing()||G.dashCD>0)return;G.dashT=.36;G.dashCD=G.stat.dash;G.inv=Math.max(G.inv,.5);const l=Math.hypot(G.tx-G.ox,G.ty-G.oy);G.dx=l>.6?(G.tx-G.ox)/l:(G.vx<0?-1:1);G.dy=l>.6?(G.ty-G.oy)/l:0;G.spin=G.dx<0?1:-1;NK.audio.fx('dash');};
const targets=()=>{const a=G.foes.filter(f=>f.hp>0&&f.r>3&&f.r<82);if(DR.on&&!DR.win)a.push(...DR.gems.filter(g=>g.hp>0));return a;};
const ult=()=>{if(!playing()||G.will<100)return;G.will=0;G.ultT=1.7;G.inv=Math.max(G.inv,1.9);G.bul.forEach(b=>burstL(b.x,b.y,b.r,3,5,.12));G.bul=[];G.zap=[];NK.audio.fx('ult');toast('Vạn kiếm quy tông');
  for(let i=0;i<54;i++){const a=i*2.4,q=2+Math.sqrt(i)*1.25;swords.push({st:1,ult:true,wait:.25+i*.016,x:G.ox+Math.cos(a)*q,y:G.oy+6+Math.sin(a)*q*.6,r:-4-Math.random()*3,i:-1,q:new THREE.Quaternion(),d:V(0,0,-1),dmg:G.stat.dmg,life:2.4});}};

/* ---- Điều khiển ---- */
let touch=matchMedia('(pointer: coarse)').matches,fire=false,mx=0,my=0,useMouse=false,drag=null;const keys={};
document.body.classList.toggle('touch',touch);
addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space')&&!playing())return;keys[e.code]=true;if(playing()&&(e.code.startsWith('Arrow')||e.code==='Space'))e.preventDefault();if(e.repeat)return;
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'||e.code==='KeyQ')dash();if(e.code==='KeyE')ult();if(e.code==='KeyM'){save.snd=NK.audio.toggle();store();titleUI();}
  if(e.code==='Escape'||e.code==='KeyP'){if(playing())pause();else if(G.st==='pause')resume();else if(G.st==='photo')photo(false);}
  if(G.st==='choose'){const b=$('spells').children[+e.key-1];b?.click();}});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;fire=false;pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
canvas.addEventListener('pointerdown',e=>{NK.audio.ready&&0;touch=e.pointerType==='touch';document.body.classList.toggle('touch',touch);canvas.setPointerCapture?.(e.pointerId);if(touch||G.st==='photo')drag={id:e.pointerId,x:e.clientX,y:e.clientY,tx:G.tx,ty:G.ty};else if(e.button===2)dash();else fire=true;});
canvas.addEventListener('pointermove',e=>{if(G.st==='photo'){if(drag){G.ph.yaw-=(e.clientX-drag.x)*.006;G.ph.pitch=clamp(G.ph.pitch+(e.clientY-drag.y)*.005,-.9,1.4);drag.x=e.clientX;drag.y=e.clientY;}return;}
  if(e.pointerType==='touch'){if(drag&&drag.id===e.pointerId){const k=30/Math.min(vw,vh*.8);G.tx=clamp(drag.tx+(e.clientX-drag.x)*k,-BX,BX);G.ty=clamp(drag.ty-(e.clientY-drag.y)*k,BLO,BHI);}}else{mx=e.clientX/vw*2-1;my=1-e.clientY/vh*2;useMouse=true;}});
const up=e=>{if(drag&&drag.id===e.pointerId)drag=null;fire=false;};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{if(G.st==='photo')G.ph.dist=clamp(G.ph.dist*(1+Math.sign(e.deltaY)*.09),2.6,40);},{passive:true});
const on=(id,f)=>$(id).addEventListener('click',e=>{NK.audio.start();NK.audio.fx('ui');f(e);});
on('play',()=>start(null));on('cont',()=>start(save.check));on('retry',()=>start(save.check));on('again',()=>start(null));on('go2',home);on('goHome',()=>{NK.audio.pause(false);home();});on('resume',resume);on('photoBtn',()=>photo(true));on('photoOut',()=>photo(false));on('pz',pause);
on('snd',()=>{save.snd=NK.audio.toggle();store();titleUI();});on('snd2',()=>{save.snd=NK.audio.toggle();store();titleUI();});on('loop',()=>choose());on('endHome',home);
$('ult').addEventListener('pointerdown',e=>{e.preventDefault();ult();});$('dash').addEventListener('pointerdown',e=>{e.preventDefault();dash();});
$('spells').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&G.st==='choose')learn(b.dataset.k);});
NK.audio.on=save.snd;

/* ---- Yêu quái ---- */
const shoot=(x,y,r,vx,vy,vr)=>{if(G.bul.length<150)G.bul.push({x,y,r,vx,vy,vr,aT:1,aA:1});};
const aim=(f,sp,dx=0,dy=0)=>{const t=f.r/sp;shoot(f.x,f.y,f.r,(G.ox+G.vx*t*.25-f.x)/t+dx,(G.oy+1-f.y)/t+dy,-sp);};
const spawn=ev=>{if(ev.k==='crows'){const x0=R()*6,y0=2+R()*4;for(let i=0;i<ev.n;i++){const w=Math.ceil(i/2)*(i%2?1:-1);G.foes.push({k:'crow',x:x0+w*2.7,y:y0+Math.abs(w)*.9,r:125+Math.abs(w)*5,hp:1,t:i*.4,ax:x0+w*2.7,ay:y0+Math.abs(w)*.9,hit:0});}if(G.realm===0)hint(touch?'Phi kiếm tự xuất. Bay thẳng hướng yêu vật để khóa mục tiêu':'Giữ chuột trái hoặc Space để phóng phi kiếm');}
  else for(let i=0;i<ev.n;i++){const m=masks.find(m=>!m.userData.f);if(!m)break;const f={k:'mask',m,x:R()*9,y:4+R()*4,r:130,hp:4+G.realm*1.3,t:R()*9+20,at:2+i*.7,life:11,hit:0,a:R()*9};m.userData.f=f;m.visible=true;G.foes.push(f);}};
const zap=(x,tele=1.15)=>{if(G.zap.length<8)G.zap.push({x,t:0,tele,hot:0,seed:Math.random()*99});};
const foeStep=dt=>{
  for(const ev of W.ev||[])if(!ev.done&&G.ps>ev.s-60&&G.st==='fly'){ev.done=true;spawn(ev);}
  for(const f of G.foes){f.t+=dt;f.hit=Math.max(0,f.hit-dt*6);
    if(f.k==='crow'){f.r-=(27+Math.min(G.realm,6)*2.5)*dt;const w=ss(80,20,f.r);f.ax=damp(f.ax,lerp(f.ax,G.ox,.7),w*.9,dt);f.ay=damp(f.ay,lerp(f.ay,G.oy+1,.7),w*.9,dt);f.x=f.ax+Math.sin(f.t*2.2)*1.6;f.y=f.ay+Math.cos(f.t*1.7)*1.1;if(f.hp>0&&Math.abs(f.r)<1.3&&Math.hypot(f.x-G.ox,f.y-G.oy-.9)<1.5){f.hp=0;f.dead=1;hurt('Yêu quạ phá hộ thể');}if(f.r<-14)f.dead=1;}
    else{f.life-=dt;const R0=f.life>0?40+Math.sin(f.t*.7)*7:160;f.r=damp(f.r,R0,f.life>0?1.5:.8,dt);f.x=Math.sin(f.t*.8+f.a)*9;f.y=3.5+Math.sin(f.t*1.13+f.a*2)*5;f.at-=dt;
      if(f.at<0&&f.life>.5&&f.hp>0&&f.r<62){f.at=Math.max(.9,2.1-G.realm*.16);const n=G.realm>3?5:G.realm>0?3:1,sp=30+G.realm*1.6;for(let i=0;i<n;i++)aim(f,sp,(i-(n-1)/2)*3.4,0);NK.audio.fx('bullet');f.punch=1;}
      f.punch=Math.max(0,(f.punch||0)-dt*3);if(f.life<-3)f.dead=1;}
    if(f.hp<=0&&!f.dead){f.dead=1;G.kills++;G.score+=(f.k==='crow'?60:300)*(1+G.realm*.3)*Math.max(1,G.combo);addWill(f.k==='crow'?4:14);burstL(f.x,f.y,f.r,f.k==='crow'?16:60,f.k==='crow'?9:20,f.k==='crow'?.22:.5);NK.audio.fx('kill');}
    if(f.dead&&f.k==='mask'){f.m.visible=false;f.m.userData.f=null;}}
  G.foes=G.foes.filter(f=>!f.dead);
  // đạn
  for(const b of G.bul){b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=b.vr*dt;if(Math.abs(b.r)<Math.max(.8,-b.vr*dt)&&!b.hitd){const d=Math.hypot(b.x-G.ox,b.y-G.oy-.95);if(d<.95){b.dead=1;hurt('Trúng ma châu');}else if(d<2.1&&!b.g){b.g=1;addWill(2);}}if(b.r<-10||b.r>150)b.dead=1;}
  G.bul=G.bul.filter(b=>!b.dead);
  // sét
  for(const z of G.zap){z.t+=dt;if(!z.hot&&z.t>z.tele){z.hot=1;z.ht=.38;G.shake=Math.max(G.shake,.5);U.uFlash.value=Math.max(U.uFlash.value,.55);NK.audio.fx('bolt');if(Math.abs(z.x-G.ox)<1.95)hurt('Thiên lôi giáng trúng');else if(Math.abs(z.x-G.ox)<3.4){addWill(5);}burstL(z.x,G.oy-3,0,14,12,.2);}if(z.hot){z.ht-=dt;if(z.ht<0)z.dead=1;}}
  G.zap=G.zap.filter(z=>!z.dead);
  bolts.forEach((m,i)=>{const z=G.zap[i];m.visible=!!z;if(!z)return;world(z.x,20,G.ps,m.position);const u=m.material.uniforms;u.uP.value=z.hot?1:ss(0,.25,z.t);u.uHot.value=z.hot?z.ht/.38:0;u.uSeed.value=z.seed+(z.hot?Math.floor(z.ht*22)*3.7:0);});
};
const storm=()=>{const k=Math.random(),D=G.realm;NK.audio.fx('warn');if(k<.4){zap(G.ox);if(D>1)zap(clamp(G.ox+R()*8,-BX,BX));}else if(k<.72){const g=Math.floor(Math.random()*4),st=BX*2/3;for(let i=0;i<4;i++)if(i!==g)zap(-BX+i*st,1.35);}else{const d=Math.random()<.5?1:-1;for(let i=0;i<5;i++)zap(d*(-BX+i*BX/2),.9+i*.28);}};
const kiepStep=dt=>{G.kt+=dt;G.stT+=dt;G.at-=dt;const D=G.realm;
  if(!DR.on){if(G.kt>G.kd){breakthrough();return;}if(G.at<0){G.at=Math.max(1.5,2.6-D*.13);storm();G.wv=(G.wv||0)+1;if(G.wv%4===2)spawn({k:'crows',n:4+Math.min(4,D)});if(D>1&&G.wv%5===4)spawn({k:'mask',n:1});}}
  else{DR.t+=dt;const left=DR.gems.filter(g=>g.hp>0),f=left.length/DR.gems.length;if(!DR.win&&!left.length){DR.win=.001;G.bul=[];G.zap=[];G.slow=.3;NK.audio.fx('roar');NK.audio.fx('rise');U.uFlash.value=1;for(let i=0;i<DR.N;i+=5)burstL(DR.P[i].lx,DR.P[i].ly,DR.P[i].lr,8,14,.5);toast('Hóa giải kiếp long');}
    if(DR.win){DR.win+=dt;if(DR.win>2.6){breakthrough();}}
    else if(G.at<0){G.at=lerp(1.25,2.2,f)-Math.min(.3,D*.04);const h={x:DR.P[0].lx,y:DR.P[0].ly,r:DR.P[0].lr-3},k=Math.random();NK.audio.fx('bullet');
      if(k<.38){const n=3+Math.min(6,D);for(let i=0;i<n;i++)aim(h,32,(i-(n-1)/2)*3.1,Math.abs(i-(n-1)/2)*.4);}
      else if(k<.72){const n=12+Math.min(8,D*2),sp=27,t=h.r/sp,a0=Math.random()*6;for(let i=0;i<n;i++){const a=a0+i/n*5.2;shoot(h.x,h.y,h.r,(G.ox-h.x+Math.cos(a)*4.6)/t,(G.oy+1-h.y+Math.sin(a)*4.6)/t,-sp);}}
      else{storm();G.at+=.7;}}}};

const dragonStep=(dt,t)=>{if(!DR.on&&DR.gone<=0){DR.grp.visible=false;return;}if(!DR.on)return;const e=ss(0,3,DR.t),w=DR.win?ss(.6,2.6,DR.win):0,{N,S,P}=DR,hr=lerp(170,26+Math.sin(DR.t*.6)*4,e)+w*70,ph=DR.t*.85;
  for(let i=0;i<N;i++){const a=ph-i*.125,A=lerp(4.2,13,ss(0,34,i)),p=P[i];p.lx=Math.cos(a)*A+Math.sin(DR.t*.5)*5;p.ly=9.5+Math.sin(a)*A*.72+Math.sin(DR.t*1.4-i*.2)*.7+w*(26+i*.3);p.lr=hr+i*1.12;world(p.lx,p.ly,G.ps+p.lr,p);}
  const f=V(0,0,0),u=V(0,0,0),r=V(0,0,0);for(let i=0;i<N;i++){const p=P[i],a=P[Math.max(0,i-1)],b=P[Math.min(N-1,i+1)];f.subVectors(a,b).normalize();r.set(0,1,0).cross(f).normalize();u.crossVectors(f,r);const q=i/(N-1),rad=lerp(1.4,2.1,ss(0,.2,q))*Math.pow(1-ss(.25,1.02,q),.8)+.05;p.rad=rad;p.u=p.u||V(0,0,0);p.u.copy(u);
    for(let j=0;j<=S;j++){const g=j/S*2*PI,c=Math.cos(g),s=Math.sin(g),k=(i*(S+1)+j)*3,nx=u.x*c+r.x*s,ny=u.y*c+r.y*s,nz=u.z*c+r.z*s;DR.pos[k]=p.x+nx*rad;DR.pos[k+1]=p.y+ny*rad;DR.pos[k+2]=p.z+nz*rad;DR.nor[k]=nx;DR.nor[k+1]=ny;DR.nor[k+2]=nz;}
    if(i%2===0&&i>1&&i/2<45){const it=DR.fin.items[i/2-1];if(it){M1.makeBasis(r,u,f);Q1.setFromRotationMatrix(M1);it.m.compose(T1.copy(p).addScaledVector(u,rad*.85),Q1,T2.setScalar(rad*.95));}}}
  DR.fin.sync(true);DR.g.attributes.position.needsUpdate=DR.g.attributes.normal.needsUpdate=true;
  HP.set(rig.position.x,rig.position.y+1,rig.position.z);DR.head.position.copy(P[0]);T1.subVectors(P[0],P[3]).normalize();T2.subVectors(HP,P[0]).normalize();T1.lerp(T2,.72).normalize();if(w>0)T1.lerp(T2.set(0,.6,-1),w).normalize();DR.head.lookAt(T2.copy(P[0]).add(T1));DR.head.rotateZ(Math.sin(DR.t*.9)*.18);DR.head.scale.setScalar(1.75);DR.head.updateMatrixWorld();
  DR.wh.forEach((q,k)=>{const s=k?1:-1;q.h=[];for(let i=0;i<16;i++){const z=i/15;T1.set(s*(.4+z*3.4+Math.sin(DR.t*3-z*4)*.5*z),.4+Math.sin(DR.t*2.3-z*5+k)*1.1*z,2.5-z*3.2).applyMatrix4(DR.head.matrixWorld);q.h.push([T1.x,T1.y,T1.z]);}q.draw(cam.position);});
  for(const g of DR.gems){const p=P[g.i];g.hit=Math.max(0,g.hit-dt*6);g.x=p.lx+p.u.x*(p.rad+1);g.y=p.ly+p.u.y*(p.rad+1);g.r=p.lr-p.u.z*(p.rad+1);if(DR.win===0&&g.hp<=0&&!g.dead){g.dead=1;G.score+=500*(1+G.realm*.3);addWill(12);burstL(g.x,g.y,g.r,46,17,.45);NK.audio.fx('kill');G.shake=.5;}}
  NK.dragonMat.uniforms.uWin.value=DR.win?ss(0,1,DR.win):0;NK.dragonMat.uniforms.uHit.value=Math.max(...DR.gems.map(g=>g.hit))*.25;};

/* ---- Kiếm trận ---- */
const swordStep=(dt,t)=>{const tg=targets(),n=G.stat.blades,wantFire=playing()&&(touch||fire||keys.Space);G.fireT-=dt;
  let locks=tg.map(f=>({f,d:Math.hypot(f.x-G.ox,f.y-G.oy-1)+f.r*.05})).filter(l=>l.d<(l.f.gem?17:11)+l.f.r*.10).sort((a,b)=>a.d-b.d);G.lock=locks[0]?.f;
  if(wantFire&&G.fireT<=0&&(!touch||locks.length)){const s=swords.find(s=>s.st===0&&!s.ult);if(s){const L=locks[(G.shot=(G.shot||0)+1)%Math.min(3,Math.max(1,locks.length))];s.st=1;s.tg=L?.f;s.life=1.3;s.dmg=G.stat.dmg;s.sp=60;s.tx=G.ox+R();s.ty=G.oy+1+R();G.fireT=.11;G.castT=.3;NK.audio.fx('fire');}}
  const nh=swords.length;let ti=0;
  for(const s of swords){
    if(s.st===0||s.st===2){const h=s.i-(n-1)/2,a=h*(n>9?.27:.34)*(1+Math.sin(t*1.1)*.05),rad=1.42+Math.sin(t*2+s.i)*.04;T1.set(Math.sin(a)*rad,1.32+Math.cos(a)*rad,.62).applyMatrix4(H.g.matrixWorld);const lx=T1.x-cx(G.ps),ly=T1.y-cy(G.ps),lr=-T1.z-G.ps;
      if(s.st===0){s.x=lx;s.y=ly;s.r=lr;T2.set(Math.sin(a),Math.cos(a),.15).transformDirection(H.g.matrixWorld);s.d.lerp(T2,.4);}
      else{const dx=lx-s.x,dy=ly-s.y,dr=lr-s.r,d=Math.hypot(dx,dy,dr),v=Math.min(1,(85*dt)/(d||1));s.x+=dx*v;s.y+=dy*v;s.r+=dr*v;s.d.set(dx,dy,-dr).normalize();if(d<1.2)s.st=0;}}
    else if(s.wait>0){s.wait-=dt;s.x+=(G.vx*.5)*dt;s.d.set(0,-.1,-1);}
    else{if(s.ult&&!s.init){s.init=1;s.sp=50;const a=tg.length?tg[Math.random()*tg.length|0]:null;s.tg=a;s.tx=G.ox+R()*14;s.ty=G.oy+R()*9;}
      s.sp=Math.min(150,s.sp+260*dt);s.life-=dt;let gx=s.tx,gy=s.ty,gr=140;if(s.tg&&s.tg.hp>0){gx=s.tg.x;gy=s.tg.y;gr=s.tg.r;}else if(s.tg)s.tg=null;const dx=gx-s.x,dy=gy-s.y,dr=gr-s.r,d=Math.hypot(dx,dy,dr)||1,m=s.sp*dt;T2.set(dx/d,dy/d,-dr/d);s.d.lerp(T2,Math.min(1,dt*13+m/d*.5)).normalize();
      if(s.tg&&d<m+1.5){s.tg.hp-=s.dmg;s.tg.hit=1;burstL(gx,gy,gr-1,5,8,.18);NK.audio.fx('hit');G.score+=10;addWill(.6);s.st=2;if(s.ult)s.dead=1;}else{s.x+=s.d.x*m;s.y+=s.d.y*m;s.r-=s.d.z*m;}
      if(s.life<0){s.st=2;if(s.ult)s.dead=1;}}
    world(s.x,s.y,G.ps+s.r,T1);Q1.setFromUnitVectors(T2.set(0,0,-1),s.d);s.m=s.m||new THREE.Matrix4();const z=s.st===0?.72:s.ult?1.7:1.25;s.m.compose(T1,Q1,T2.setScalar(z));
    if((s.st===1&&!(s.wait>0)||s.st===2)&&ti<trails.length){s.tr=s.tr||trails.find(q=>!q.own);if(s.tr){s.tr.own=s;ti++;s.tr.push(T1.x,T1.y,T1.z);}}else if(s.tr){s.tr.own=null;s.tr.clear();s.tr=null;}}
  swords=swords.filter(s=>{if(s.dead&&s.tr){s.tr.own=null;s.tr.clear();}return!s.dead;});
  for(const q of trails){if(q.own&&!swords.includes(q.own)){q.own=null;q.clear();}q.draw(cam.position);}
  swordK.items=swords;swordK.sync(true);};

/* ---- Người chơi ---- */
const PX=V(0,0,0);let pox=0,poy=0;
const heroStep=(dt,t)=>{const A=G.stat.agil,p=playing();
  if(p){const kx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),ky=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
    if(kx||ky){useMouse=false;G.tx=clamp(G.ox+kx*5.2,-BX,BX);G.ty=clamp(G.oy+ky*4.6,BLO,BHI);G.kb=1;}else if(G.kb){G.kb=0;G.tx=G.ox+G.vx*.12;G.ty=G.oy+G.vy*.12;}
    if(useMouse&&!touch){G.tx=clamp(mx*BX*1.12,-BX,BX);G.ty=clamp(2+my*10.5,BLO,BHI);}}
  else if(G.st==='title'||G.st==='intro'||G.st==='break'){G.tx=Math.sin(t*.5)*.9;G.ty=2+Math.sin(t*.8)*.5;}
  const mv=23*A;let wx=clamp((G.tx-G.ox)*6.5,-mv,mv),wy=clamp((G.ty-G.oy)*6.5,-mv*.85,mv*.85);if(G.dashT>0){G.dashT-=dt;wx=G.dx*34;wy=G.dy*30;}
  G.vx=damp(G.vx,wx,G.dashT>0?30:9,dt);G.vy=damp(G.vy,wy,G.dashT>0?30:9,dt);if(G.st==='dead'){G.vx*=.97;G.vy=damp(G.vy,-13,1.2,dt);}
  G.ox=clamp(G.ox+G.vx*dt,-BX,BX);G.oy=G.st==='dead'?G.oy+G.vy*dt:clamp(G.oy+G.vy*dt,BLO,BHI);G.dashCD-=dt;G.inv-=dt;
  const base=G.st==='title'?17:G.st==='choose'?20:34+Math.min(G.realm,7)*2.6;G.boost=damp(G.boost,0,.55,dt);const go=G.st==='dead'?9:G.st==='break'?22:base+G.boost+(G.dashT>0?10:0);G.sp=damp(G.sp,go,2.2,dt);G.ps+=G.sp*dt;
  world(G.ox,G.oy,G.ps,rig.position);const yaw=-Math.atan(dir(G.ps));H.g.rotation.order='YXZ';H.g.rotation.y=yaw-G.vx*.016;H.g.rotation.x=G.vy*.022+(G.st==='dead'?-ss(0,2,G.stT)*1.2:0);
  G.spinA=G.dashT>0?(1-G.dashT/.36)*2*PI*G.spin:0;H.g.rotation.z=-G.vx*.032+G.spinA+(G.st==='dead'?G.stT*1.6:0);H.g.position.y=Math.sin(t*2.1)*.06;
  // tư thế
  G.castT=Math.max(0,G.castT-dt);G.ultT=Math.max(0,G.ultT-dt);const c=ss(0,.25,G.castT),up=G.ultT>0||G.st==='break'?1:0;G.up=damp(G.up||0,up,7,dt);
  H.body.rotation.y=lerp(-.62,-.15,Math.max(c*.5,G.up));H.body.rotation.x=lerp(-.10-clamp(G.boost,0,20)*.008,.06,G.up);H.body.position.y=.05-Math.abs(G.vy)*.002;
  H.aR.rotation.set(lerp(lerp(.75,1.5,c),.35,G.up),0,lerp(lerp(.42,.25,c),1.95,G.up));H.aL.rotation.set(lerp(-.55,.35,G.up),0,lerp(-.38,-1.95,G.up));
  H.g.updateMatrixWorld(true);rig.updateMatrixWorld();const blink=G.inv>0&&p&&G.dashT<=0&&G.ultT<=0&&G.inv<1.8&&Math.floor(t*14)%2===0;H.g.visible=!blink;
  const ddx=G.ox-pox,ddy=G.oy-poy;pox=G.ox;poy=G.oy;const wind=(G.st==='title'?.75:1)*(.8+G.sp/90);for(const[s,par,a,seed,side]of silks){T1.copy(a).applyMatrix4(par.matrixWorld).sub(rig.position);s.step(T1,dt||.0001,t,wind,clamp(ddx,-1,1),clamp(ddy,-1,1),seed,side);}
  T1.set(0,0,1.6).applyMatrix4(H.g.matrixWorld);G.trT=(G.trT||0)+dt;if(dt>0){if(G.trT>.012){G.trT=0;mainTrail.push(T1.x,T1.y,T1.z);}}mainTrail.draw(cam.position,true);
  if(!p)return;
  // va chạm
  const X=rig.position.x,Y=rig.position.y+.95,Z=rig.position.z;
  if(G.dashT<=0)for(const o of W.solids){if(Math.abs(o.s-G.ps)>o.R+3)continue;const d=W.clear(o,X,Y,Z);o.min=Math.min(o.min??99,d);if(d<.42&&!o.hit){o.hit=1;hurt('Va vào núi đá');}}
  for(const o of W.solids)if(!o.done&&G.ps>o.s+o.R*.7){o.done=1;if(!o.hit&&o.min<2.1){G.nearN++;addWill(9);G.score+=80*Math.max(1,G.combo);G.boost+=4;toast('Lướt sát vách','+'+80*Math.max(1,G.combo));NK.audio.fx('near');}}
  // linh khí
  for(const o of W.orbs){const ds=o.s-G.ps;if(ds>16||o.got)continue;const dx=G.ox-o.x,dy=G.oy+.9-o.y,d=Math.hypot(dx,dy);if(!o.pull&&d<G.stat.magnet&&ds<9)o.pull=1;if(o.pull){const k=1-Math.exp(-dt*11);o.x+=dx*k;o.y+=dy*k;o.s+=(G.ps-o.s)*k+(G.sp*dt)*.8;}
    if(d<1.5&&Math.abs(o.s-G.ps)<1.8){o.got=1;if(o.aT===3){G.hp=Math.min(G.stat.max,G.hp+1);petals();NK.audio.fx('heal');toast('Hồi nguyên đan','+1 cánh sen');burstL(o.x,o.y,0,24,8,.16);}else{G.orbN++;G.score+=10*Math.max(1,G.combo);addWill(1.1);NK.audio.fx('orb',G.orbN);burstL(o.x,o.y,0,4,5,.12);if(G.stat.heal&&G.orbN%45===0&&G.hp<G.stat.max){G.hp++;petals();NK.audio.fx('heal');}}}}
  W.orbs=W.orbs.filter(o=>!o.got);
  for(const g of W.gate.items)if(!g.done&&G.ps>=g.s){g.done=1;const d=Math.hypot(G.ox-g.x,G.oy+.9-g.y);if(d<5){G.combo++;const pf=d<1.7;G.boost=Math.min(26,G.boost+(pf?15:10));const pt=100*G.combo*(pf?2:1);G.score+=pt;addWill(pf?14:9);toast(pf?'Chính tâm trận nhãn':'Xuyên trận','+'+fmt(pt));NK.audio.fx('gate',G.combo);burstL(g.x,g.y,0,pf?44:26,15,.2);g.glow=1;}else{if(G.combo>1)NK.audio.fx('miss');G.combo=0;}}
  G.score+=G.sp*dt*.5;};

/* ---- Máy quay ---- */
const MOOD=[[0,.17,9.6,62,16],[.46,.03,9.0,66,17],[0,.44,13.5,57,14],[-.44,.10,9.8,64,17],[0,-.07,8.0,72,18]];
const camStep=(dt,t)=>{const por=cam.aspect<.8;let y=0,p=.17,d=9.6,f=62,l=16,k=2.0,sx=0,sy=0,chase=1;
  if(G.st==='title'){y=.92+Math.sin(t*.13)*.22;p=-.13+Math.sin(t*.17)*.05;d=por?10.5:5.8;f=42;l=0;chase=0;sx=por?0:.20;sy=por?-.05:.0;}
  else if(G.st==='intro'){const q=ss(.6,3.4,G.stT);y=lerp(2.75,0,q);p=lerp(-.12,.17,q);d=lerp(4.4,9.6,q);sx=por?0:.16*(1-q);f=lerp(44,62,q);l=lerp(0,16,ss(1.6,3.4,G.stT));chase=ss(1.6,3.4,G.stT);k=30;}
  else if(G.st==='break'||G.st==='end'){const q=G.stT;y=q*(G.st==='end'?.22:1.35)+.0;p=G.st==='end'?-.12:lerp(.17,-.16,ss(0,2,q));d=lerp(9.6,por?7.5:5.6,ss(0,1.6,q));f=48;l=0;chase=0;k=5;sx=por?0:.2;}
  else if(G.st==='choose'){y=2.45+Math.sin(t*.2)*.2;p=.05;d=6.5;f=46;l=0;chase=0;sy=por?.24:.17;}
  else if(G.st==='dead'){y=.6;p=lerp(.3,1.1,ss(0,2,G.stT));d=8+G.stT*2.5;f=55;l=0;chase=0;}
  else if(G.st==='kiep'){const q=G.stT;if(q<2.6){const z=ss(0,.6,q)*(1-ss(1.8,2.6,q));y=-1.0*z;p=lerp(.17,-.26,z);d=lerp(9.6,6,z);f=lerp(62,74,z);l=lerp(16,2,z);k=6;sx=por?0:.14*z;}else{p=DR.on?.02:.12;d=10.6;f=68;l=20;y=Math.sin(t*.23)*.16;}}
  else if(G.st==='fly'){G.modeT-=dt;if(G.modeT<0){G.modeT=8+Math.random()*4;G.mode=G.mode?0:1+Math.floor(Math.random()*4);}[y,p,d,f,l]=MOOD[calm||G.ps-G.s0<420?0:G.mode];k=1.1;}
  if(G.ultT>0){d+=4.5;p+=.16;f+=8;k=5;}if(G.st==='photo'){({yaw:y,pitch:p,dist:d,fov:f}=G.ph);l=0;chase=0;k=99;dt=dt||.016;}
  if(chase===1&&por){d*=1.22;f=Math.min(84,f*1.18);}if(G.st!=='photo'&&chase===1){f+=G.boost*.45+(G.dashT>0?6:0);}
  if(C.snap){Object.assign(C,{yaw:y,pitch:p,dist:d,fov:f,look:l,sx,sy,ch:chase});}
  if(Math.abs(C.yaw-y)>PI*1.2&&G.st!=='photo')C.yaw+=Math.sign(y-C.yaw)*2*PI*Math.round(Math.abs(C.yaw-y)/(2*PI));
  for(const[a,b]of[['yaw',y],['pitch',p],['dist',d],['fov',f],['look',l],['sx',sx],['sy',sy],['ch',chase]])C[a]=damp(C[a]??b,b,k,dt);
  world(lerp(G.ox,G.ox*.80,C.ch),lerp(G.oy+1.15,G.oy*.84+1.5,C.ch),G.ps,T1);if(C.snap){C.F.copy(T1);C.snap=false;}C.F.x=T1.x;C.F.y=damp(C.F.y,T1.y,14,dt);C.F.z=T1.z;const Yp=-Math.atan(dir(G.ps+C.look*.5))*.9*C.ch,yy=C.yaw+Yp,cp=Math.cos(C.pitch);
  cam.position.set(C.F.x+Math.sin(yy)*cp*C.dist,C.F.y+Math.sin(C.pitch)*C.dist,C.F.z+Math.cos(yy)*cp*C.dist);
  if(C.look>.01){world(G.ox*.86,G.oy*.86+1.6,G.ps+C.look,T2);T2.y=lerp(C.F.y,T2.y,ss(0,14,C.look));}else T2.copy(C.F);
  G.shake=Math.max(0,G.shake-dt*2);const sh=calm?0:G.shake*G.shake*.35;cam.position.x+=Math.sin(t*71)*sh;cam.position.y+=Math.sin(t*83+1)*sh;cam.up.set(0,1,0);cam.lookAt(T2);C.roll=damp(C.roll,calm?0:-G.vx*.0052*C.ch,5,dt);cam.rotateZ(C.roll);
  cam.fov=C.fov;if(Math.abs(C.sx)+Math.abs(C.sy)>.001)cam.setViewOffset(1000*cam.aspect,1000,-1000*cam.aspect*C.sx,-1000*C.sy,1000*cam.aspect,1000);else cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();
  U.uCam.value.copy(cam.position);
  // vầng dương: chính diện khi bay, làm hào quang phía sau kiếm khách khi ra mắt
  if(chase<1&&G.st!=='photo'&&G.st!=='choose'||G.st==='title'){T1.subVectors(C.F,cam.position).normalize();T1.y+=.10;T2.set(-T1.z,0,T1.x).normalize();T1.addScaledVector(T2,G.st==='title'?.10:.0).normalize();}else T1.set(-.10,.235,-1).normalize();
  if(G.st!=='photo')U.uSun.value.lerp(T1,G.st==='title'||G.st==='break'||G.st==='end'?1-Math.exp(-dt*9):1-Math.exp(-dt*2.4)).normalize();U.uSunR.value=damp(U.uSunR.value,G.st==='title'||G.st==='end'?.30:G.st==='break'?.36:.19,2,dt);};

/* ---- Khung hình ---- */
const step=NK.step=raw=>{const frozen=G.st==='pause'||G.st==='photo';G.slow=damp(G.slow,1,2.2,raw);const dt=frozen?0:Math.min(raw,.05)*G.slow;G.t+=dt;const t=G.t;U.uT.value=t;
  if(G.st==='photo')H.g.visible=true;if(!frozen){
    if(G.st==='intro'){G.stT+=dt;if(G.stT>3.5){G.st='fly';G.inv=2;show(null);if(G.realm===0)hint(touch?'Kéo ngón tay để lái kiếm, xuyên các vòng trận môn':'Rê chuột hoặc dùng WASD để lái kiếm, xuyên các vòng trận môn',6500);}}
    else if(G.st==='fly'){if(G.realm===0&&!G.tut&&G.ps>G.s0+430){G.tut=1;hint(touch?'Chạm ấn 風 để lướt xuyên vật cản':'Nhấn Shift hoặc chuột phải để lướt xuyên vật cản');}if(G.ps>G.end)toKiep();}
    else if(G.st==='kiep')kiepStep(dt);
    else if(G.st==='break'){G.stT+=dt;G.palT=ss(.4,3,G.stT);if(Math.random()<dt*22)burstL(G.ox+R()*2,G.oy-1,R()*2,3,6,.2);if(G.stT>4.3){DR.on=false;DR.grp.visible=false;if(G.realm%5===4){G.st='end';G.stT=2;const nb=record();$('endStat').textContent=`${fmt(G.score)} tu vi, trảm ${G.kills} yêu, lướt sát vách ${G.nearN} lần${nb?'. Kỷ lục mới':''}.`;G.palA=G.palB=4;G.palT=0;show('end');}else choose();}}
    else if(G.st==='end'||G.st==='dead'){const b=G.stT;G.stT+=dt;if(G.st==='dead'&&b<2.2&&G.stT>=2.2)deadPanel();}
    W.gen(G.ps,G.realm,G.st==='fly'||G.st==='intro'?G.end-330:0);heroStep(dt,t);foeStep(dt);dragonStep(dt,t);}
  G.kiep=damp(G.kiep,G.st==='kiep'&&!(DR.win>.4)?1:(frozen?G.kiep:0),1.5,raw);U.uKiep.value=G.kiep;U.uFlash.value=damp(U.uFlash.value,0,5,raw);NK.setPalette(G.palA,G.palB,G.palT);
  camStep(dt,t);if(!frozen)swordStep(dt,t);
  // trận môn
  const Gt=W.gate;if(!frozen)Gt.cull(G.ps-30);for(const g of Gt.items){g.sc=damp(g.sc??1,g.done&&g.glow?1.7:1,5,dt);world(g.x,g.y,g.s,T1);mtx(T1.x,T1.y,T1.z,0,-Math.atan(dir(g.s))*.7,t*.35+g.s,g.sc,g.sc,g.sc,g.m);}Gt.sync(true);
  // quạ, mặt nạ
  crowK.items=G.foes.filter(f=>f.k==='crow');for(const f of crowK.items){const z=1.15*ss(-7,-2,f.r)+.001;/* nhỏ dần khi bay sát ống kính */world(f.x,f.y,G.ps+f.r,T1);f.m=mtx(T1.x,T1.y,T1.z,.15,Math.sin(f.t*2)*.3,Math.cos(f.t*2.2)*.35,z,z,z,f.m);}crowK.sync(true);
  for(const f of G.foes)if(f.m&&f.k==='mask'){world(f.x,f.y,G.ps+f.r,f.m.position);f.m.lookAt(cam.position);f.m.rotateZ(Math.sin(f.t*1.4)*.22);f.m.rotateY(Math.sin(f.t*.9)*.35);f.m.scale.setScalar(1.25+.25*(f.punch||0));f.m.material.uniforms.uHit.value=f.hit*.8;}
  // hạt sáng
  const K=W.glow,it=K.items=[];const put=(x,y,r,s,aT,aA,o)=>{if(it.length>=K.cap)return;world(x,y,G.ps+r,T1);o=o||{};o.m=o.m||new THREE.Matrix4();o.m.makeScale(s,s,s).setPosition(T1);o.aT=aT;o.aA=aA;it.push(o);};
  for(const o of W.orbs){const r=o.s-G.ps;if(r<230)put(o.x,o.y+Math.sin(t*3+o.r0)*.14,r,o.aT===3?2.5:1.45,o.aT,1,o);}for(const b of G.bul)put(b.x,b.y,b.r,1.75,1,1,b);
  if(DR.on&&!DR.win)for(const g of DR.gems)if(g.hp>0)put(g.x,g.y,g.r,3.6+g.hit*1.2,4,1);if(G.lock&&G.lock.hp>0&&playing())put(G.lock.x,G.lock.y,G.lock.r,G.lock.k==='mask'?11:5.4,2,.9);
  if(G.up>.05)put(G.ox,G.oy+1.6,0,9*G.up,5,.35*G.up);K.sync(true);
  // vụn vàng
  for(let i=0;i<FN;i++){const v=fl.v[i];if(v.l>0){v.l-=dt;v.x*=1-dt*1.4;v.y=v.y*(1-dt*1.4)-dt*3;fl.p[i*3]+=v.x*dt;fl.p[i*3+1]+=v.y*dt;fl.p[i*3+2]+=v.z*dt;fl.s[i*4+1]=ss(0,.35,v.l);}else fl.s[i*4+1]=fl.s[i*4]=0;}fl.g.attributes.position.needsUpdate=fl.g.attributes.aS.needsUpdate=true;
  NK.dustMat.uniforms.uPos.value.copy(rig.position);NK.windMat.uniforms.uPos.value.copy(rig.position);NK.windMat.uniforms.uV.value=playing()||G.st==='intro'?clamp((G.sp-30)/34,.15,1):.0;NK.lacMat.uniforms.uAura.value=clamp(G.will/100,0,1)*.6;
  W.sky.position.copy(cam.position);W.sea.position.set(cam.position.x,U.uSea.value,cam.position.z);
  G.hurt=damp(G.hurt,G.hp===1&&playing()?.28+.1*Math.sin(t*4):0,2.6,raw);const pf=post.final.uniforms;pf.uHurt.value=G.hurt;pf.uSpeed.value=calm?0:clamp(G.boost/22+(G.dashT>0?.6:0),0,1.2)*(frozen?0:1);pf.uDark.value=G.kiep*.7;
  if(playing())hud(raw);NK.audio.tens=G.st==='kiep'?1:0;NK.audio.tick(G.st==='title'?.1:clamp(G.sp/70,0,1));post.render(scene,cam);};

let lt=0,acc=0,cnt=0;const loop=n=>{requestAnimationFrame(loop);if(NK.manual)return;const d=lt?Math.min(.1,(n-lt)/1000):.016;lt=n;step(d);
  // tự chỉnh độ phân giải theo máy
  if(!document.hidden){acc+=d;if(++cnt>=50){const ms=acc/cnt*1000;let s=scale;if(ms>21)s=Math.max(.5,scale*.86);else if(ms<14.5&&scale<maxScale)s=Math.min(maxScale,scale*1.08);if(Math.abs(s-scale)>.02){scale=s;resize();}acc=cnt=0;}}};
NK.boot=()=>{G.palA=G.palB=save.far%5;resize();setSwords();W.ev=[];titleUI();show('title');step(.016);document.body.classList.add('ready');requestAnimationFrame(loop);};
Object.assign(NK,{W,start,toKiep,breakthrough,ult,choose,die,DR,spawn,photo,C,resizeTo:s=>{scale=maxScale=s;resize();},keys});
NK.boot();
}
