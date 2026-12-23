/* Âm thanh tổng hợp: đàn tranh gảy (Karplus-Strong), sáo, trống, gió. Thang ngũ cung */
'use strict';
{
const A=NK.audio={on:true,ready:false,mood:0,tens:0};let ac,out,wet,windG,windF,next=0,beat=0,deg=4,padG;
const SC=[0,2,5,7,9],f=(d,b=146.83)=>b*Math.pow(2,(SC[((d%5)+5)%5]+12*Math.floor(d/5))/12);const cache={};
const pluckBuf=fr=>{const k=Math.round(fr);if(cache[k])return cache[k];const sr=ac.sampleRate,n=sr*2.4|0,b=ac.createBuffer(1,n,sr),d=b.getChannelData(0),N=Math.round(sr/fr),r=new Float32Array(N);let lp=0;for(let i=0;i<N;i++){lp=lp*.35+(Math.random()*2-1)*.65;r[i]=lp;}
  let p=0;for(let i=0;i<n;i++){const q=(p+1)%N;d[i]=r[p]*Math.min(1,(n-i)/4000);r[p]=(r[p]*.5+r[q]*.5)*.9965;p=q;}return cache[k]=b;};
A.start=()=>{if(ac){ac.resume?.();return;}try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  out=ac.createGain();out.gain.value=A.on?.8:0;const cp=ac.createDynamicsCompressor();out.connect(cp);cp.connect(ac.destination);
  const cv=ac.createConvolver(),L=ac.sampleRate*2.8|0,ib=ac.createBuffer(2,L,ac.sampleRate);for(let c=0;c<2;c++){const d=ib.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,2.6);}cv.buffer=ib;wet=ac.createGain();wet.gain.value=.32;wet.connect(cv);cv.connect(out);
  const nb=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.97+(Math.random()*2-1)*.03;d[i]=b*7;}A.noise=nb;
  const w=ac.createBufferSource();w.buffer=nb;w.loop=true;windF=ac.createBiquadFilter();windF.type='bandpass';windF.frequency.value=420;windF.Q.value=.7;windG=ac.createGain();windG.gain.value=.05;w.connect(windF);windF.connect(windG);windG.connect(out);w.start();
  padG=ac.createGain();padG.gain.value=.045;const pf=ac.createBiquadFilter();pf.type='lowpass';pf.frequency.value=500;pf.connect(padG);padG.connect(out);padG.connect(wet);for(const[q,t]of[[73.4,0],[110,4],[146.8,-5]]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=q;o.detune.value=t;const g=ac.createGain();g.gain.value=.3;o.connect(g);g.connect(pf);o.start();}
  next=ac.currentTime+.2;A.ready=true;};
const env=(g,t,a,p,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);};
const pluck=(fr,v,t,bend)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=pluckBuf(fr);g.gain.value=v;if(bend){s.playbackRate.setValueAtTime(.944,t);s.playbackRate.linearRampToValueAtTime(1,t+.12);}s.connect(g);g.connect(out);g.connect(wet);s.start(t);};
const flute=(fr,v,t,L)=>{const o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(fr*.97,t);o.frequency.linearRampToValueAtTime(fr,t+.09);l.frequency.value=5.4;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(fr*.013,t+L*.6);l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.1);g.gain.setValueAtTime(v,t+L*.7);g.gain.linearRampToValueAtTime(0,t+L);o.connect(g);g.connect(out);g.connect(wet);o.start(t);l.start(t);o.stop(t+L);l.stop(t+L);};
const drum=(v,t,fr=78)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(fr*2,t);o.frequency.exponentialRampToValueAtTime(fr*.6,t+.22);env(g,t,.004,v,.5);o.connect(g);g.connect(out);g.connect(wet);o.start(t);o.stop(t+.6);};
const noise=(v,t,f0,f1,L,q=1,type='bandpass')=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=A.noise;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+L);env(g,t,.015,v,L);s.connect(b);b.connect(g);g.connect(out);g.connect(wet);s.start(t,Math.random()*2);s.stop(t+L+.1);};
const bell=(fr,v,t)=>{for(const[m,a,d]of[[1,1,1.8],[2.01,.5,1.1],[2.76,.35,.8],[5.4,.15,.3]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=fr*m;env(g,t,.003,v*a,d);o.connect(g);g.connect(out);g.connect(wet);o.start(t);o.stop(t+d+.1);}};
const phr=[[0,1],[1,.5],[2,1],[3,.35],[4,1],[5,.45],[6,.8],[7,.4]];
A.tick=(speed)=>{if(!A.ready||ac.state!=='running')return;const t=ac.currentTime;windG.gain.setTargetAtTime(.05+speed*.10,t,.3);windF.frequency.setTargetAtTime(320+speed*620,t,.3);padG.gain.setTargetAtTime(.04+A.tens*.05,t,.5);
  const st=A.tens>.5?.17:.27;if(next<t-.5)next=t;while(next<t+.18){const s=beat%8,pr=phr[s][1]*(A.tens>.5?.95:.72);
    if(Math.random()<pr){deg+=[-2,-1,-1,1,1,2,3,-3][Math.random()*8|0];deg=NK.clamp(deg,0,13);if(s===0&&Math.random()<.5)deg=[0,5,3][Math.random()*3|0];pluck(f(deg),.20*(.7+Math.random()*.4),next,Math.random()<.18);}
    if(s===0)pluck(f([0,0,3,2,0,3,1,2][(beat/8|0)%8]-5),.30,next);if(s===4)pluck(f([3,3,5,4][(beat/8|0)%4]-5),.15,next);
    if(A.tens>.5){if([0,3,6].includes(s))drum(s?.28:.55,next,s?96:70);}else if(beat%32===24)drum(.25,next,64);
    if(beat%64>=32&&beat%8===0&&Math.random()<.75)flute(f([7,9,10,8,5,7][Math.random()*6|0]),.05,next,st*7);
    beat++;next+=st;}};
let last=0;const sfx={
  orb:(n)=>{pluck(f(7+Math.min(n%9,8)),.13,ac.currentTime);},gate:n=>{const t=ac.currentTime;bell(f(10+n%6),.13,t);noise(.18,t,500,2400,.5);},miss:()=>noise(.05,ac.currentTime,600,200,.3),
  fire:()=>{const t=ac.currentTime;if(t-last<.05)return;last=t;noise(.10,t,5200,1800,.16,3);},hit:()=>{const t=ac.currentTime;bell(900+Math.random()*300,.035,t);noise(.10,t,2600,700,.12,1.5);},
  kill:()=>{const t=ac.currentTime;drum(.35,t,110);noise(.2,t,1800,300,.4);bell(f(12),.06,t);},hurt:()=>{const t=ac.currentTime;drum(.9,t,55);noise(.4,t,900,90,.6,.7);},dash:()=>noise(.35,ac.currentTime,400,3200,.38,1.2),near:()=>noise(.16,ac.currentTime,1400,3800,.25,2),
  ult:()=>{const t=ac.currentTime;for(let i=0;i<12;i++)pluck(f(i+2),.17,t+i*.035);bell(f(5),.18,t+.4);noise(.4,t+.3,700,5200,1.2,.8);drum(.8,t+.45,50);},warn:()=>noise(.10,ac.currentTime,2400,3600,.5,8),
  bolt:()=>{const t=ac.currentTime;noise(.8,t,3800,70,1.1,.5,'lowpass');drum(.8,t,46);},heal:()=>{const t=ac.currentTime;[0,2,4,5].forEach((d,i)=>bell(f(d+8),.07,t+i*.07));},roar:()=>{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(62,t);o.frequency.linearRampToValueAtTime(128,t+.4);o.frequency.linearRampToValueAtTime(44,t+1.6);b.type='lowpass';b.frequency.value=620;env(g,t,.12,.5,1.5);o.connect(b);b.connect(g);g.connect(out);g.connect(wet);o.start(t);o.stop(t+1.8);noise(.35,t,240,120,1.5,.8);},
  rise:()=>{const t=ac.currentTime;for(let i=0;i<15;i++)pluck(f(i),.16,t+i*.07);bell(f(10),.2,t+1);bell(f(13),.14,t+1.25);drum(.7,t+1,60);},ui:()=>pluck(f(8),.16,ac.currentTime),bullet:()=>noise(.06,ac.currentTime,700,300,.2,2)};
A.fx=(n,a)=>{if(A.ready&&A.on&&ac.state==='running')sfx[n]?.(a||0);};
A.toggle=()=>{A.on=!A.on;if(out)out.gain.setTargetAtTime(A.on?.8:0,ac.currentTime,.05);return A.on;};
A.pause=p=>{if(ac)p?ac.suspend():ac.resume();};
}
