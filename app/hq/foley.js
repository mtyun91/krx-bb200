/* 새 사옥 — 소리. 손이 닿고 물건이 움직이는 그 순간을 보고 있다가 소리를 냄. 자판은 실제 자판을 녹음한 소리(keys.js)이고, 나머지는 울림과 바람 소리로 그 자리에서 만들어 냄.
   멀리 보면 거의 들리지 않고 가까이 갈수록 서서히 커짐. 보이지 않는 층과 사람은 소리를 내지 않음.
   자판은 손이 자판 위에 있고 손끝이 실제로 눌린 때에만 남. 말소리와 같은 스피커 단추로 켜고 끔 */
'use strict';
/* 소리 한 조각을 그리는 붓 */
class Grain{
  constructor(sr,len,seed){this.sr=sr;this.len=len;this.B=new Float32Array(Math.ceil(sr*len));this.s=seed*7919+13}
  r(a=0,b=1){this.s=this.s*16807%2147483647;return a+(b-a)*this.s/2147483647}
  /* 울림: f Hz, a 크기, d 잦아드는 때(초), t 시작, g 음높이가 끝에 되는 배수 */
  ring(f,a,d,t=0,g=1){const{sr,B}=this,w=6.28319*f/sr,k=Math.exp(-1/(d*sr)),n0=t*sr|0,n1=Math.min(B.length,n0+(d*sr*7|0)),up=1-Math.exp(-1/(sr*.0005));let e=a,p=0,u=0;for(let n=n0;n<n1;n++){u+=(1-u)*up;B[n]+=e*u*Math.sin(p);p+=g===1?w:w*(1+(g-1)*Math.min(1,(n-n0)/(d*sr*3)));e*=k}return this}
  /* 여러 울림을 한꺼번에: s 만큼 높이고 낮춤 */
  body(L,s=1,t=0,m=1){for(const[f,a,d]of L)this.ring(f*s*this.r(.98,1.02),a*m*this.r(.78,1.18),d,t);return this}
  /* 바람: lo~hi Hz 의 잡음. up 서는 때, d 잦아드는 때(0 이면 그대로), T 이어지는 때 */
  air(a,lo,hi,up=.001,d=0,t=0,T=99){const{sr,B}=this,kh=1-Math.exp(-6.28319*hi/sr),kl=1-Math.exp(-6.28319*lo/sr),n0=t*sr|0,n1=Math.min(B.length,n0+T*sr|0),m=a*Math.sqrt(sr/2/Math.max(100,hi-lo))*1.1,q=d?Math.exp(-1/(d*sr)):1,h=1-Math.exp(-1/(up*sr));let x=0,y=0,z=0,e=1,u=0;for(let n=n0;n<n1&&e>1e-4;n++){x+=(this.r(-1,1)-x)*kh;y+=(x-y)*kh;z+=(y-z)*kl;u+=(1-u)*h;B[n]+=(y-z)*m*e*u;e*=q}return this}
  /* 물방울: 1초에 n 번, 짧고 위로 휘는 울림 */
  bub(n,lo,hi,a,d=.012,from=0,to=this.len){for(let t=from+this.r(0,1/n);t<to;t-=Math.log(this.r(.02,1))/n){const f=lo*Math.pow(hi/lo,this.r());this.ring(f,a*Math.pow(this.r(.2,1),1.7),d*this.r(.5,1.6)*Math.sqrt(lo/f),t,this.r(1.05,1.4))}return this}
  /* 작은 부딪힘이 불규칙하게: 불꽃, 자갈, 종이 */
  crack(n,lo,hi,a,d=.003,from=0,to=this.len){for(let t=from+this.r(0,1/n);t<to;t-=Math.log(this.r(.02,1))/n){const f=lo*Math.pow(hi/lo,this.r()),m=a*Math.pow(this.r(.12,1),2.6);this.ring(f,m,d*this.r(.5,1.8),t);this.air(m*.8,f*.6,f*1.9,.0004,d*.8,t,d*6)}return this}
  shape(f){const{sr,B}=this;for(let n=0;n<B.length;n++)B[n]*=f(n/sr);return this}
}
/* 이름:[길이, 가짓수, 크기, 그리기] */
const KEY_=[[190,.10,.02],[760,.25,.012],[1150,.55,.01],[1520,1,.0105],[1980,.6,.007],[2560,.35,.005],[3300,.12,.003]],UP_=[[900,.3,.008],[1500,.8,.007],[2050,1,.006],[2900,.4,.004],[3900,.12,.0025]],MOUSE_=[[410,.32,.008],[1720,.85,.0042],[2850,.55,.0032],[4300,.2,.002]],CHINA_=[[1180,.42,.045],[2380,.8,.05],[3920,.42,.036],[5600,.16,.024]],DOOR_=[[74,.8,.06],[132,.9,.05],[246,.7,.034],[430,.4,.02],[760,.2,.011]],WOOD_=[[128,.7,.038],[236,.9,.032],[412,.75,.024],[690,.45,.016],[1180,.22,.009]];
const HITS={
  /* 자판: 녹음한 소리를 받기 전이나 받지 못했을 때 대신 냄. 누름 · 뗌 · 큰 글쇠 */
  key:[.09,8,.1,b=>b.body(KEY_,b.r(.93,1.08)).air(.12,900,3000,.0008,.005)],
  up:[.07,6,.05,b=>b.body(UP_,b.r(.92,1.08)).air(.1,1500,4200,.0006,.003)],
  bar:[.12,4,.12,b=>b.body(KEY_,b.r(.72,.8)).body(UP_,.8,.012,.25).air(.1,600,2400,.001,.007)],
  click:[.06,4,.045,b=>b.body(MOUSE_,b.r(.95,1.05)).air(.16,1900,6000,.0003,.0022)],
  clack:[.05,4,.026,b=>b.body(MOUSE_,b.r(1.14,1.24)).air(.14,2400,7000,.0003,.0018)],
  /* 발 */
  sole:[.2,8,.05,b=>b.body([[88,.9,.03],[168,.7,.024],[330,.42,.014],[620,.18,.008]],b.r(.9,1.12)).air(.34,260,1500,.003,.02).air(.13,500,2300,.006,.03,.07)],
  heel:[.18,8,.05,b=>b.body([[96,.5,.026],[355,.7,.013],[830,.62,.0088],[1560,.36,.0056],[2500,.12,.003]],b.r(.9,1.12)).air(.12,300,2400,.001,.012).body([[420,.25,.008],[1100,.14,.005]],b.r(.9,1.1),.075)],
  bare:[.18,7,.045,b=>b.body([[104,.7,.028],[196,.6,.02],[380,.25,.011]],b.r(.9,1.1)).air(.42,220,1100,.004,.02).air(.12,400,1700,.005,.03,.06)],
  wet:[.22,6,.05,b=>b.body([[92,.7,.028]],b.r(.9,1.1)).air(.3,300,1900,.003,.026).bub(60,700,2200,.18,.008,.03,.14)],
  grass:[.24,6,.045,b=>b.air(.3,900,4200,.014,.06).air(.12,150,700,.004,.03).crack(70,1400,4200,.16,.0025,.01,.17)],
  stone:[.2,7,.05,b=>b.body([[112,.6,.024],[236,.5,.016],[520,.25,.009]],b.r(.9,1.1)).air(.26,300,2100,.002,.02).crack(60,1500,3800,.12,.002,.02,.13)],
  /* 앉고 일어서기, 천 */
  puff:[.42,5,.055,b=>b.air(.5,130,820,.03,.11).air(.12,700,2600,.02,.09)],
  creak:[.36,5,.03,b=>{let t=.01,n=0;while(t<.3){b.ring(520*b.r(.94,1.08),.5*b.r(.4,1),.007,t).ring(1010*b.r(.95,1.06),.3*b.r(.4,1),.0045,t);t+=1/(62+46*t/.3)*b.r(.86,1.16);n++}b.shape(t=>smooth(0,.05,t)*(1-smooth(.18,.34,t)))}],
  cloth:[.4,5,.03,b=>b.air(.5,700,3600,.04,.1).air(.3,500,2400,.03,.07,.13)],
  /* 문 */
  latch:[.14,5,.05,b=>b.body([[880,.6,.008],[1900,.4,.005],[3050,.18,.003]],b.r(.92,1.08)).body([[470,.75,.013],[1380,.4,.006],[2500,.15,.004]],b.r(.94,1.06),.046)],
  thud:[.34,5,.08,b=>b.body(DOOR_,b.r(.92,1.08)).air(.16,180,1100,.002,.03).body([[640,.2,.008],[1500,.1,.004]],1,.018)],
  tock:[.16,5,.05,b=>b.body(WOOD_,b.r(.95,1.15)).air(.1,400,2200,.001,.008)],
  catch:[.12,4,.045,b=>b.body([[620,.6,.011],[1450,.42,.006],[2600,.18,.003]],b.r(.94,1.06)).air(.08,900,3600,.0006,.004)],
  shut:[.24,5,.065,b=>b.body([[164,.8,.038],[342,.85,.028],[768,.6,.015],[1520,.36,.0075],[2600,.12,.004]],b.r(.94,1.08)).air(.13,250,1800,.001,.016)],
  hang:[.5,4,.032,b=>b.body([[2080,.34,.09],[3320,.2,.07],[4680,.1,.045]],b.r(.95,1.06)).body([[2080,.18,.07]],1.02,.07).air(.35,500,2600,.04,.14,.02)],
  bag:[.34,4,.06,b=>b.body([[108,.7,.04],[210,.5,.028]],b.r(.92,1.1)).air(.55,240,1900,.008,.055)],
  /* 커피와 부엌 */
  clunk:[.32,4,.07,b=>b.body([[138,.8,.05],[306,.7,.04],[676,.5,.03],[1235,.32,.024],[2240,.18,.016]],b.r(.94,1.06)).air(.14,400,2600,.001,.012)],
  button:[.08,4,.04,b=>b.body([[690,.55,.008],[1780,.3,.005]],b.r(.94,1.08)).air(.06,900,3600,.0005,.003)],
  china:[.4,6,.045,b=>b.body(CHINA_,b.r(.9,1.12)).body([[240,.4,.02]],b.r(.9,1.1)).air(.06,1800,6000,.0004,.003)],
  mug:[.22,6,.055,b=>b.body([[214,.7,.024],[402,.75,.02],[960,.5,.014],[2050,.42,.017],[3180,.16,.012]],b.r(.92,1.08)).air(.07,300,1800,.0008,.008)],
  spoon:[.32,6,.02,b=>b.body([[3050,.55,.075],[4560,.4,.055],[6850,.14,.035]],b.r(.94,1.08)).body(CHINA_,b.r(.95,1.05),.002,.25)],
  sip:[.36,5,.026,b=>b.air(.5,900,3300,.06,.09).bub(46,600,1500,.12,.01,.06,.26).shape(t=>1-smooth(.22,.34,t))],
  gulp:[.24,4,.03,b=>b.ring(205,.8,.045,.0,.72).ring(150,.6,.05,.03,.8).air(.06,200,900,.01,.04)],
  seal:[.4,3,.05,b=>b.air(.45,220,1500,.02,.07).body([[92,.6,.05]],1,.05)],
  fridge:[.36,3,.07,b=>b.body([[84,.8,.05],[150,.8,.042],[290,.5,.024],[540,.22,.012]],b.r(.95,1.05)).air(.24,180,1000,.004,.05)],
  glass:[.6,5,.035,b=>b.body([[2620,.6,.13],[4080,.4,.1],[6020,.18,.07]],b.r(.93,1.08)).body([[520,.2,.012]],1)],
  set:[.18,6,.05,b=>b.body(WOOD_,b.r(1,1.3),0,.8).air(.12,300,1900,.001,.01)],
  drawer:[.62,4,.05,b=>b.air(.32,220,1500,.06,.0,0,.4).shape(t=>t<.44?smooth(0,.1,t)*(1-smooth(.34,.44,t)):1).body(WOOD_,1,.42).air(.1,300,1800,.001,.012,.42)],
  toggle:[.09,3,.035,b=>b.body([[980,.6,.006],[2250,.35,.004]],b.r(.95,1.05)).air(.08,1200,4200,.0004,.003)],
  /* 물 */
  flush:[6.2,2,.1,b=>b.air(.85,220,2300,.22,.0,0,2.9).air(.5,900,4600,.3,0,.1,2.4).bub(70,150,620,.5,.03,.3,3.3).shape(t=>smooth(0,.35,t)*(1-.55*smooth(1.6,2.7,t))*(1-.7*smooth(2.9,3.4,t))).bub(26,140,380,.4,.045,2.5,3.6).air(.16,2100,6400,.5,0,3,3.1).shape(t=>1-smooth(5.1,6.1,t))],
  drip:[.16,8,.022,b=>{const f=b.r(620,1050);b.ring(f,.8,.022,.004,1.5).ring(f*2.1,.18,.01,.004,1.3).air(.06,1600,5200,.0004,.004)}],
  plip:[.1,6,.018,b=>b.body([[1450,.45,.006],[2550,.22,.004]],b.r(.85,1.2)).air(.12,1200,4600,.0005,.005)],
  splash:[.8,6,.07,b=>b.air(.6,420,3400,.012,.13).air(.3,1600,6400,.03,.18,.03).bub(80,300,1500,.4,.016,.03,.55)],
  /* 종이와 책, 상자 */
  page:[.42,6,.034,b=>b.air(.5,1500,5600,.03,.08).air(.4,1100,4300,.02,.05,.16).crack(50,1800,5200,.2,.002,.02,.26)],
  book:[.24,5,.055,b=>b.body([[118,.9,.034],[226,.5,.024],[410,.22,.014]],b.r(.92,1.1)).air(.26,350,2200,.006,.03)],
  drop:[.42,5,.05,b=>b.body([[132,.8,.05],[262,.6,.035],[610,.25,.015]],b.r(.9,1.1)).air(.2,400,2600,.002,.03).crack(40,700,2600,.25,.004,.05,.2)],
  tape:[1.05,3,.05,b=>b.air(.5,1300,5400,.03,0,0,.95).crack(260,1600,4600,.35,.0014,0,.95).shape(t=>smooth(0,.08,t)*(1-smooth(.82,1,t)))],
  carton:[.5,4,.05,b=>b.body([[96,.8,.05],[188,.5,.035]],b.r(.9,1.1)).air(.42,250,1900,.008,.08).crack(60,500,2100,.25,.004,.03,.3)],
  /* 사람과 강아지 */
  clap:[.16,8,.09,b=>b.air(.8,700,3200,.0008,.018).body([[920,.35,.01],[1500,.2,.007]],b.r(.85,1.15))],
  buzz:[1.5,2,.03,b=>b.ring(158,.7,9).ring(316,.35,9).ring(474,.18,9).air(.1,300,1500).shape(t=>(.75+.25*Math.sign(Math.sin(t*170)))*(smooth(0,.03,t)*(1-smooth(.42,.46,t))+smooth(.7,.73,t)*(1-smooth(1.12,1.16,t))))],
  pop:[.9,3,.12,b=>b.air(1,300,5200,.0006,.045).body([[180,.9,.05],[330,.5,.03]],1).crack(90,2200,6200,.2,.0016,.08,.8)],
  claw:[.05,8,.014,b=>b.body([[1650,.5,.004],[3100,.3,.003],[270,.4,.008]],b.r(.85,1.2)).air(.12,1400,5000,.0004,.003)],
  ball:[.16,4,.05,b=>b.body([[188,1,.032],[415,.3,.015]],b.r(.95,1.08)).air(.08,250,1300,.001,.01)],
  /* 새: 밝은 낮 마당에서 가끔 */
  bird:[1,5,.03,b=>{let t=.02;const f=b.r(2600,3900),n=2+(b.r(0,4)|0);for(let i=0;i<n;i++){b.ring(f*b.r(.94,1.08),.6,.03,t,b.r()<.5?1.28:.8).ring(f*2,.06,.02,t,1.1);t+=b.r(.09,.2)}}]
};
/* 이어지는 소리: 이름:[길이, 크기, 그리기]. 끝과 처음은 겹쳐 이음 */
const FLOWS={
  roll:[2.2,.05,b=>b.air(.6,60,520).air(.12,500,1800).shape(t=>.72+.28*Math.sin(t*6.283*7.3)*Math.sin(t*6.283*1.36+.6))],
  drag:[2,.04,b=>b.air(.5,170,1150).air(.12,900,2700).shape(t=>.8+.2*Math.sin(t*6.283*11))],
  glide:[2,.035,b=>b.air(.5,120,900).air(.08,900,2400).shape(t=>.82+.18*Math.sin(t*6.283*9))],
  mill:[1.6,.075,b=>{for(const[f,a]of[[178,.5],[356,.4],[534,.28],[890,.2],[1246,.12]])b.ring(f,a,99);b.air(.5,500,4200).crack(160,500,2600,.5,.004).shape(t=>.85+.15*Math.sin(t*6.283*21.3))}],
  pump:[2,.035,b=>{for(const[f,a]of[[60,.9],[120,.7],[180,.35],[240,.22],[360,.1]])b.ring(f,a,99);b.air(.18,120,900)}],
  fill:[2.4,.04,b=>b.air(.26,700,3600).bub(95,420,1500,.5,.016)],
  tap:[3,.055,b=>b.air(.5,650,5000).air(.2,250,900).bub(120,380,2400,.42,.01)],
  shower:[3.2,.07,b=>b.air(.62,1300,7600).air(.2,350,1300).bub(80,700,3400,.3,.006).crack(110,900,3600,.22,.003)],
  sprinkle:[2.2,.022,b=>b.bub(80,900,3200,.5,.007).air(.12,1500,5200)],
  jets:[3.4,.045,b=>b.air(.6,90,880).bub(70,130,760,.55,.03).shape(t=>.86+.14*Math.sin(t*6.283*2.06)*Math.sin(t*6.283*.88))],
  lap:[4,.03,b=>b.air(.4,160,900).bub(12,260,900,.5,.03).shape(t=>.35+.65*Math.pow(.5+.5*Math.sin(t*6.283*.75+Math.sin(t*6.283*.25)*1.2),2))],
  fire:[7,.05,b=>b.air(.32,40,230).air(.05,350,1500).crack(7,700,3600,1,.004).crack(26,1100,4800,.3,.0018).crack(1.1,260,900,.9,.014).shape(t=>.8+.2*Math.sin(t*6.283/7*3+1))],
  marker:[2,.022,b=>b.air(.5,1500,4300).air(.16,300,1200).shape(t=>.6+.4*Math.abs(Math.sin(t*6.283*3.5)))],
  wipe:[2,.03,b=>b.air(.5,500,2300).shape(t=>.5+.5*Math.abs(Math.sin(t*6.283*1)))],
  printer:[2.4,.035,b=>{b.air(.3,300,2300).ring(342,.16,99).ring(684,.1,99).shape(t=>{const q=t*2.5%1;return .35+.65*smooth(0,.08,q)*(1-smooth(.62,.75,q))}).air(.1,120,500)}],
  blind:[1.4,.03,b=>b.crack(34,600,2400,.6,.005).air(.12,400,2200)],
  fan:[3,.013,b=>{b.ring(118,.2,99).ring(236,.12,99).air(.5,140,1500)}],
  rain:[4.4,.07,b=>b.air(.5,1200,7600).air(.16,250,1000).bub(90,900,3600,.28,.006)],
  roof:[4.4,.035,b=>b.air(.4,160,900).crack(60,300,1300,.3,.005)],
  wind:[8,.05,b=>b.air(.5,70,420).air(.14,1700,5200).shape(t=>.35+.65*Math.pow(.5+.5*Math.sin(t*6.283/8+Math.sin(t*6.283/4)*.8),1.6))]
};
const SND=(()=>{let ac=null,low,wet,out,n_=0,up=0,REC=null,asked=false;const cut={},live_=new Map(),dress_=(sr,k,j)=>{const H=HITS[k],b=new Grain(sr,H[0],j*31+k.length*7+k.charCodeAt(0));H[3](b);/* 작은 스피커에서도 들리도록 아주 낮은 울림은 덜어 냄 */{const q=1-Math.exp(-6.28319*230/sr);let l=0;for(let n=0;n<b.B.length;n++){l+=(b.B[n]-l)*q;b.B[n]-=l*.78}}let m=1e-6;for(const v of b.B)m=Math.max(m,Math.abs(v));const N=b.B.length,f=Math.min(N,sr*.004|0);for(let n=0;n<N;n++)b.B[n]/=m;for(let n=0;n<f;n++)b.B[N-1-n]*=n/f;return b.B},
  /* 이음매가 들리지 않게 뒤쪽을 앞에 겹침 */ring=(sr,k)=>{const H=FLOWS[k],b=new Grain(sr,H[0]+.25,k.length*17+k.charCodeAt(0));H[2](b);const N=sr*H[0]|0,f=b.B.length-N,O=b.B.slice(0,N);for(let n=0;n<f;n++){const u=n/f;O[n]=O[n]*Math.sqrt(u)+b.B[N+n]*Math.sqrt(1-u)}let s=0;for(const v of O)s+=v*v;s=.22/Math.sqrt(s/N+1e-9);for(let n=0;n<N;n++)O[n]*=s;return O},
  box=(B,sr)=>{const q=ac.createBuffer(1,B.length,sr);q.copyToChannel(B,0);return q},
  wire=c=>{ac=c;low=c.createBiquadFilter();low.type='lowpass';low.Q.value=.4;low.frequency.value=6000;out=c.createGain();out.gain.value=0;wet=c.createGain();wet.gain.value=.16;/* 방의 울림: 짧고 부드럽게 */const v=c.createConvolver(),q=c.createBuffer(2,c.sampleRate*.42|0,c.sampleRate);for(const i of[0,1])q.copyToChannel(new Grain(c.sampleRate,q.length/c.sampleRate-.001,i+3).air(1,160,3300,.004,.075).B.subarray(0,q.length),i);v.buffer=q;low.connect(out);low.connect(wet);wet.connect(v);v.connect(out);const m=c.createDynamicsCompressor();m.threshold.value=-16;m.ratio.value=4;out.connect(m);m.connect(c.destination)},
  /* 자판과 마우스 소리 묶음: 소리를 켜고 처음 칠 때 불러와 풂. [자판 넷][글자 다섯 줄 · 사이띄개 · 엔터 · 지우개 · 떼기 · 큰 글쇠 떼기], [4][마우스 누름 셋 · 뗌 셋] */
  rec=()=>{if(REC)return REC;const R=window.KEYREC;if(!R){if(!asked){asked=true;const e=document.createElement('script');e.src='keys.js';document.head.append(e)}return null}const s=atob(R.b);REC=R.t.map(L=>L.map(([o,n,g])=>{const B=new Float32Array(n);for(let i=0;i<n;i++){const v=(s.charCodeAt(o+i)-128)/127;B[i]=Math.sign(v)*(256**Math.abs(v)-1)/255*g}return box(B,R.sr)}));window.KEYREC=null;return REC},
  play=(B,g,pan,r,w)=>{const s=ac.createBufferSource(),a=ac.createGain(),p=ac.createStereoPanner();s.buffer=B;s.playbackRate.value=r;a.gain.value=g;p.pan.value=pan;s.connect(a);a.connect(p);p.connect(low);n_++;s.onended=()=>{n_--;p.disconnect()};s.start((ac.nowAt??ac.currentTime)+w)},
  ready=()=>{if(ac===false)return false;if(!ac){if(!voiceOn||navigator.userActivation&&!navigator.userActivation.hasBeenActive)return false;try{wire(new(window.AudioContext||window.webkitAudioContext)())}catch{ac=false;return false}}if(ac.state==='suspended'&&!ac.offline&&!document.hidden&&NOW-up>1){up=NOW;ac.resume()}return ac.state==='running'||ac.offline};
  return{get on(){return!!ac},wire,dress_,ring,live:()=>ready(),/* 담아 둔 소리 풀기 */open:b=>new Promise((ok,no)=>{try{const q=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,ac.sampleRate).decodeAudioData(b,ok,no);q?.catch?.(no)}catch(e){no(e)}}),
    box:(B,sr)=>box(B,sr),/* 말 한마디: L=[[소리, 처음, 길이, 뒤에 쉬는 시간]] */talk(L,g,pan){if(!ready())return null;const a=ac.createGain(),p=ac.createStereoPanner(),t0=(ac.nowAt??ac.currentTime)+.02;let t=t0,z=null;a.gain.value=g;p.pan.value=pan;a.connect(p);p.connect(low);for(const[B,o,n,w]of L){z=ac.createBufferSource();z.buffer=B;z.connect(a);z.start(t,o,n);t+=n+w}z.onended=()=>p.disconnect();const at=()=>ac.nowAt??ac.currentTime;return{T:t-t0,set(g,q){a.gain.setTargetAtTime(g,at(),.06);p.pan.setTargetAtTime(q,at(),.1)},off(){a.gain.setTargetAtTime(0,at(),.05);setTimeout(()=>p.disconnect(),500)}}},/* 시험에서 무슨 소리가 언제 났는지 봄 */ear:null,
    hit(k,g,pan=0,r=1,w=0){if(!ready()||n_>36&&!ac.offline)return;if((k==='click'||k==='clack')&&rec()){if(g*KEYG>.0008)play(REC[4][(k==='click'?0:3)+(Math.random()*3|0)],g*KEYG,pan,r*(.97+Math.random()*.06),w);return}g*=HITS[k][2];if(g<.001)return;const j=Math.random()*HITS[k][1]|0;play((cut[k]??=[])[j]??=box(dress_(HITS[k][0]>.7?24000:ac.sampleRate,k,j),HITS[k][0]>.7?24000:ac.sampleRate),g,pan,r*(.97+Math.random()*.06),w)},
    /* 글쇠 하나. b 몇째 자판, row 윗줄 0 · 가운뎃줄 1 · 아랫줄 2 */key(k,b,row,g,pan,r,w){if(!ready()||n_>44&&!ac.offline)return;const L=rec();if(!L)return this.hit({key:'key',up:'up',upb:'up'}[k]||'bar',g,pan,r,w);g*=KEYG*10**((Math.random()-.5)*.25);if(g>.0008)play(L[b&3][{bar:5,enter:6,back:7,up:8,upb:9}[k]??K_(row+1+(Math.random()<.3?Math.random()<.5?-1:1:0),0,4)],g,pan,r*(.965+Math.random()*.07),w)},
    flow(k,key,g,pan=0,r=1){if(!ready())return;g*=FLOWS[k][1];let o=live_.get(key);const t=ac.nowAt??ac.currentTime;if(!o){if(g<.0006)return;const s=ac.createBufferSource(),a=ac.createGain(),p=ac.createStereoPanner(),B=(cut['~'+k]??=box(ring(24000,k),24000));s.buffer=B;s.loop=true;s.playbackRate.value=r;a.gain.value=0;p.pan.value=pan;s.connect(a);a.connect(p);p.connect(low);s.start(t,Math.random()*FLOWS[k][0]);live_.set(key,o={s,a,p,u:-9})}o.t=NOW;if(NOW-o.u<.045)return;o.u=NOW;/* 장면이 멎어도 소리가 남아 있지 않게, 다음 부름이 없으면 스스로 잦아듦 */o.a.gain.cancelScheduledValues(t);o.a.gain.setTargetAtTime(g,t,.07);if(!ac.offline)o.a.gain.setTargetAtTime(0,t+.6,.12);o.p.pan.setTargetAtTime(pan,t,.1);o.s.playbackRate.setTargetAtTime(r,t,.06)},
    /* 장면마다: 부르지 않은 소리는 끄고, 멀수록 높은 소리를 깎음 */
    keep(on,far,room){if(!ac)return;const t=ac.nowAt??ac.currentTime;for(const[k,o]of live_)if(NOW-o.t>.2||!on){o.a.gain.cancelScheduledValues(t);o.a.gain.setTargetAtTime(0,t,.09);o.s.stop(t+.6);o.s.onended=()=>o.p.disconnect();live_.delete(k)}const m=on?1.6:0;if(this.m!==m){this.m=m;out.gain.setTargetAtTime(m,t,.12)}low.frequency.setTargetAtTime(1100+8400*far,t,.15);wet.gain.setTargetAtTime(room,t,.3)}
  }})();
const KEYG=.24;/* 자판과 마우스 소리의 크기 */
/* 그 자리에서 들리는 크기와 좌우 */
const EAR_=V(),earK=()=>1/(1+(cam.h/7.5)**2);
function hear(x,y,z){if(mode!=='view'||document.hidden)return null;EAR_.set(x,y,z).project(camera);const e=Math.max(Math.abs(EAR_.x),Math.abs(EAR_.y));return e>1.5?null:{k:earK()*(1-.72*smooth(.3,1.45,e)),pan:K_(EAR_.x*.7,-.8,.8)}}
function tok(k,x,y,z,g=1,r=1,w=0){SND.ear?.(k,g,x,y,z);const h=voiceOn&&hear(x,y,z);if(h)SND.hit(k,h.k*g,h.pan,r,w)}
function keyTok(p,k,row,x,y,z,g,w){SND.ear?.(k,g,x,y,z,w);const h=voiceOn&&hear(x,y,z),n=hashOf(p.id+'key');if(h)SND.key(k,n>>3&3,row,h.k*g,h.pan,.96+n%9*.01,w)}
function run_(k,key,x,y,z,g=1,r=1){SND.ear?.('~'+k,g,x,y,z);const h=voiceOn&&hear(x,y,z);if(h)SND.flow(k,key,h.k*g,h.pan,r)}
/* 앞 장면의 값 */
const WAS_=new WeakMap(),old_=(o,k,v)=>{let m=WAS_.get(o);if(!m)WAS_.set(o,m={});const p=m[k];m[k]=v;return p};
/* 바닥: 방마다 다름 */
function groundOf(lv,x,z){if(lv===4)return z>26&&(z<28.9||x>8.8&&x<13.6)?'stone':'grass';if(items.some(i=>i.lv===lv&&T[i.t].flat&&/rug|mat/.test(i.t)&&(o=>Math.abs(o.x)<T[i.t].w/2&&Math.abs(o.z)<T[i.t].d/2)(spin({x:x-i.x,z:z-i.z},0,0,-i.a))))return'rug';return'hard'}
/* 물건을 쓰는 때마다: [때, 소리, 크기, 손(0 오른손 1 왼손)] */
const CUES={porta:[[1.08,'clunk',.8,1]],grind:[[.5,'clunk',.5,1],[3.18,'clunk',.4,1]],pull:[[.72,'clunk',1,1],[2.92,'button',1,0]],dish:[[.72,'china',.7,1],[1.74,'china',.6,0],[2.5,'spoon',.8,0],[3.28,'spoon',.8,1]],rinse:[[1.42,'toggle',.8,1],[3.95,'toggle',.8,1],[4.26,'plip',.8,0],[4.58,'plip',.8,0]],back:[[1.98,'spoon',.9,0]],bread:[[1.05,'page',.5,1]],fridge:[[.72,'seal',1,0],[2.5,'glass',.6,1],[5.04,'fridge',1,0]],cook:[[1.2,'mug',.8,0],[2.6,'spoon',1,0],[3.4,'spoon',.8,0],[4.6,'mug',.7,1]],drawer:[[.7,'drawer',1,0]],lamp:[[1,'toggle',1,1]],disc:[[1.6,'toggle',.8,0],[2.4,'page',.6,1]],tidy:[[1,'set',.7,0],[2.2,'set',.6,1],[3.1,'set',.5,0]],towel:[[.9,'cloth',1,0],[2.4,'cloth',.9,1],[4,'cloth',.8,0]],leaf:[[1,'cloth',.4,0],[2.6,'cloth',.35,1]],rack:[[1,'toggle',.6,0],[2.7,'button',.7,0]],toss:[[1.42,'drop',1,1]]};
const HARD=/^(strap|boot|loaf)$/,handAt=(p,n)=>p.arm[n][3].getWorldPosition(V());
let hum_=0;
function foley(dt,off){const on=!off&&voiceOn&&mode==='view'&&!document.hidden,far=earK();SND.keep(on,far,VIEWS[view].open?.16:.04);if(off||!on&&!SND.ear){for(const p of folk)p.hits=null;return}
  for(const p of folk){const H=p.hits;p.hits=null;if(p.away||!p.g.visible||p.hid)continue;const g=p.g.position,u=p.mode==='use'?p.u:null;
    /* 자판과 마우스: 손이 정말 그 자리에 있을 때만 */if(H)for(const[n,k,a,d=0,row]of H){const w=handAt(p,n),c=p.kp?.[n];if(!c||w.distanceTo(c)>.05)continue;row==null?tok(k,w.x,w.y,w.z,a*(.7+Math.random()*.4),1,d):keyTok(p,k,row,w.x,w.y,w.z,a,d)}
    /* 발이 바닥에 닿는 때 */if(p.soles&&p.sitK<.05)for(const o of p.soles){const a=old_(o,'u',o.u);if(a<1&&o.u>=1){const lv=p.lvNow(),f=groundOf(lv,o.x+11,o.z+13),s=p.sp.shoe,k=f==='grass'?'grass':s==='bare'?p.soak>.15?'wet':'bare':f==='rug'?'sole':f==='stone'?'stone':HARD.test(s)?'heel':'sole';tok(k,o.x,o.y,o.z,(f==='rug'?.35:1)*(p.v>.16?.45+.55*Math.min(1,p.v/1.2):.22),1.06-.05*(p.k||1))}}
    /* 앉고 일어섬 */{const a=old_(p,'sit',p.sitK),t=byId(p.seat?.id)?.t,y=g.y+.5;if(a!=null&&t&&t!=='spa'){if(a<.86&&p.sitK>=.86){tok(/tonet|stool|bench|alu/.test(t)?'set':'puff',g.x,y,g.z,.8);if(ROLL[t])tok('creak',g.x,y,g.z,.7,t==='tonet'?1.3:1,.05)}else if(a>.7&&p.sitK<=.7&&!p.path&&p.mode!=='sit')tok(ROLL[t]?'creak':'puff',g.x,y,g.z,.5,1.15)}}
    /* 물건 쓰기 */if(u?.in&&CUES[u.k]){const a=old_(u,'t',u.t)??0;for(const[t,k,m,n]of CUES[u.k])if(a<t&&u.t>=t&&t<u.T){const w=handAt(p,n);tok(k,w.x,w.y,w.z,m)}}
    if(u?.in){const w=()=>handAt(p,1);if(u.k==='grind'&&u.t>2.3&&u.t<3.2){const c=w();run_('mill','m'+p.id,c.x,c.y,c.z,smooth(2.3,2.5,u.t)*(1-smooth(3.05,3.2,u.t)))}if(u.k==='pull'&&u.t>2.95&&u.t<5){const c=w();run_('pump','p'+p.id,c.x,c.y,c.z);if(u.t>3.1&&u.t<4.85)run_('fill','f'+p.id,c.x,c.y,c.z,1,.8+.55*smooth(3.1,4.8,u.t))}if(u.k==='print'){const c=handAt(p,0);if(u.t<1.9&&Math.floor(u.t*2.6)!==Math.floor((old_(u,'pb',u.t)??0)*2.6))tok('button',c.x,c.y,c.z,.7);if(u.t>1.9&&u.t<4)run_('printer','r'+p.id,c.x,c.y,c.z)}if(u.k==='write'&&p.pen_&&u.n!=null&&penAt(DRAW[u.n],Math.min(u.t,DRAW[u.n].T))[2]<.5){const c=handAt(p,0);run_('marker','w'+p.id,c.x,c.y,c.z)}if(u.k==='wipe'&&u.t>.3&&u.t<4.2){const c=handAt(p,0);run_('wipe','w'+p.id,c.x,c.y,c.z)}}
    /* 가방과 외투 */{const a=old_(p,'hk',p.hk||'');if(a!=null&&a!==(p.hk||'')&&p.lk){const w=handAt(p,0);if(a==='bag'||p.hk==='bag')tok('bag',w.x,w.y,w.z,a==='bag'?1:.6);else if(!u?.sw||p.lock?.coat)tok('hang',w.x,w.y,w.z)}if(old_(p,'coat',!!p.coat)===!p.coat)tok('cloth',g.x,g.y+1.2,g.z)}
    /* 손뼉, 휴대폰 진동 */{const c=p.clap;if(c&&c.o&&p.id<c.o.id&&(old_(c,'t',c.t)??0)<.68&&c.t>=.68){const w=handAt(p,0);tok('clap',w.x,w.y,w.z,.8)}const f=p.fn_;if(old_(p,'fn',f)!==f&&f&&!f.own)tok('buzz',g.x,g.y+.8,g.z)}
    /* 책: 빼고 넘기고 꽂음 */{const o=!!p.tome?.out,l=!!p.pm?.leaf?.visible;if(old_(p,'to',o)===!o){const w=handAt(p,1);tok('book',w.x,w.y,w.z,o?.7:1)}if(old_(p,'le',l)===false&&l){const w=handAt(p,1);tok('page',w.x,w.y,w.z)}}
    /* 잔: 놓고 드는 소리, 한 모금, 젓는 스푼 */{const v=p.vs,at=!!v?.at,a=old_(p,'va',v?at?2:1:0),m=p.cup;if(a!=null&&a!==(v?at?2:1:0)&&m){const w=m.getWorldPosition(V());if(at||a===2&&v||!v&&a===1)tok(v?.own?'mug':'china',w.x,w.y,w.z,at||!v?.8:.35)}const s=!!v?.sip;if(old_(p,'vp',s)===!s){const w=p.head.getWorldPosition(V());tok(s?'sip':'gulp',w.x,w.y,w.z,s?1:.7)}const c=p.cv;if(c?.k==='stir'&&c.t>1.25&&c.t<2.9&&Math.floor(c.t*2.6)!==Math.floor((old_(c,'t',c.t)??0)*2.6)&&m){const w=m.getWorldPosition(V());tok('spoon',w.x,w.y,w.z,.45,.95+Math.random()*.12)}if(u?.k==='rinse'&&u.wet){const w=handAt(p,0);run_('tap','k'+p.id,w.x,w.y,w.z)}const b=(p.bt?.f??9)<(old_(p,'bf',p.bt?.f??9)??9);if(old_(p,'bg',b)===!b&&b){const w=p.head.getWorldPosition(V());tok('gulp',w.x,w.y,w.z)}}
    /* 제 물건: 책상과 캐비닛에 놓고 집는 소리, 종이 */if(p.kit){const k=p.kit,a=k.at?2:k.in==='lock'?1:k.in?3:0,o=old_(p,'ka',a),h=()=>handAt(p,1),f=(n,m,r=1)=>{const w=h();tok(n,w.x,w.y,w.z,m,r)};if(o!=null&&o!==a&&(p.sitK>.5||u))a===3||o===3?f('cloth',.6):f(k.k==='tab'?'set':'book',a?.6:.3,k.k==='tab'?1.25:1.1);const q=p.ph_?1:0,c=old_(p,'kp',q);if(c!=null&&c!==q&&p.sitK>.5)f(q?'set':'cloth',q?.45:.3,1.5);const n=p.ppr?1:0,e=old_(p,'pp',n);if(e!=null&&e!==n)f('page',.8)}
    /* 상자 */if(['lift','lower','unbox','fold','dump'].includes(p.hm)&&p.hq>0){const a=old_(p,'hq',p.hq)??0;for(const[m,t,k]of[['lift',1,'carton'],['lower',1.15,'carton'],['unbox',.95,'tape'],['fold',1.15,'carton'],['dump',1.4,'drop']])if(p.hm===m&&a<t&&p.hq>=t)tok(k,g.x,g.y+.5,g.z)}
    /* 물 */{const r=p.rin,o=!!r?.on,q=r?.t||0,a=old_(p,'rq',q)??0;if(old_(p,'ro',o)===!o)tok('toggle',g.x,g.y+1,g.z,.8);if(o)run_('tap','b'+p.id,g.x,g.y+.9,g.z);if(r)for(const[u,k,m]of[[4.86,'plip',1],[5.31,'plip',1],[6.1,'cloth',.8],[6.75,'cloth',.7]])if(a<u&&q>=u)tok(k,g.x,g.y+.9,g.z,m)}
    if(p.chg?.wc){const n=p.chg.n;if(old_(p.chg,'n',n)===3&&n===4){const s=p.chg.wc;tok('flush',X(s.x+.58),floorY(s.lv)+.7,Z(s.z-s.s*1.1))}}}
  /* 구르는 의자 */for(const[id,q]of SL){const i=byId(id);if(!i||!seen_(i.lv))continue;const a=old_(i,'at',[q.x,q.z,q.a]);if(!a||dt<=0)continue;const v=Math.hypot(q.x-a[0],q.z-a[1])/dt;if(v>.07&&v<4)run_(i.t==='tonet'?'drag':'roll','c'+id,X(q.x),floorY(i.lv)+.1,Z(q.z),Math.min(1,v*1.7),.85+Math.min(.4,v*.35))}
  /* 문: 손잡이, 미끄러지는 문, 닫히는 문 */for(const g of gates){if(!seen_(g.lv)&&!(g.main&&view===6))continue;const a=old_(g,'k',g.k);if(a==null)continue;const x=g.x,y=g.y+1,z=g.z;if(a<.02&&g.k>=.02)tok(g.slide?'button':'latch',x,y,z,g.main?.6:.8);if(g.slide&&Math.abs(g.v)>.12)run_('glide','g'+gates.indexOf(g),x,y,z,Math.min(1,Math.abs(g.v)*.7));if(a>.03&&g.k<=.03)tok(g.slide?'tock':g.main?'seal':'thud',x,y,z,g.t>.1?1.2:.75,g.t>.1?.8:1)}
  for(const s of STALLS){const a=old_(s,'k',s.k);if(a==null||!seen_(s.lv))continue;const x=X(s.x+.6),z=Z(s.z),y=floorY(s.lv)+1;if(a<.03&&s.k>=.03)tok('latch',x,y,z,.6,1.15);if(a>.03&&s.k<=.03)tok('tock',x,y,z,.9)}
  /* 캐비닛 */for(const[id,L]of LOCKS){const i=byId(id);if(!i||!seen_(i.lv))continue;for(const[s,d]of L.open){const a=old_(d,'k',d.k)??0;if(a<.02&&d.k>=.02||a>.03&&d.k<=.03){const q=spin({x:lockX(s),z:LK.z},i.x,i.z,i.a);tok(a<d.k?'catch':'shut',X(q.x),floorY(i.lv)+lockY(s)+.4,Z(q.z))}}}
  /* 창 가리개 */for(const s of BLIND){const a=old_(s,'k',s.k||0);if(a!=null&&Math.abs(a-s.k)>1e-4&&seen_(1))run_('blind','v'+s.s,s.x,Y0+2.6,Z(s.at[1]))}
  /* 물, 불, 서버 */if(bath?.visible&&bath.pond.jet>.04)run_('jets','spa',bath.position.x,bath.position.y+.45,bath.position.z,bath.pond.jet);
  for(const i of items)if((i.t==='fire'||i.t==='rack')&&seen_(i.lv))run_(i.t==='fire'?'fire':'fan',i.id,X(i.x),floorY(i.lv)+.6,Z(i.z));
  /* 강아지 발톱: 단단한 바닥에서만 */if(dog.g?.visible&&seen_(dog.lv)&&dog.at){const a=old_(dog,'xz',[...dog.at]),v=a&&dt>0?Math.hypot(dog.at[0]-a[0],dog.at[1]-a[1])/dt:0;if(v>.25&&v<5){hum_+=v*dt*7.5;if(hum_>1){hum_%=1;const f=groundOf(dog.lv,...dog.at);if(f!=='rug')tok(f==='grass'?'grass':'claw',X(dog.at[0]),dog.y+.05,Z(dog.at[1]),f==='grass'?.25:.6+Math.random()*.4)}}}
  /* 날씨 */{const o=VIEWS[view].open?1-open:1,r=K_(SKY.rain||0,0,1),c=earK()*2.2+.12;if(voiceOn&&r>.05){SND.flow('rain','rain',r*(.18+.82*o)*Math.min(1,c));if(o<.6)SND.flow('roof','roof',r*(1-o)*Math.min(1,c))}const w=K_((SKY.wind||0)/9,.12,1);if(voiceOn&&(o>.4||view===6))SND.flow('wind','wind',w*Math.min(1,c));
    if((birdT-=dt)<0){birdT=5+Math.random()*16;if((o>.4||view===6)&&dayK>.6&&r<.05&&(SKY.temp??12)>-4)SND.hit('bird',Math.min(1,c)*(.3+Math.random()*.7),(Math.random()-.5)*1.4,.9+Math.random()*.25)}}}
let birdT=6;
