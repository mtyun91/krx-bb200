/* 새 사옥 — 직원마다 다른 목소리.
   소리 내어 하는 말은 voice/ 에 사람마다 따로 만들어 둔 목소리로 나옴. Supertonic 3(Supertone Inc., OpenRAIL-M)로 합성한 것이고 실제 사람의 목소리가 아님. tools/build_voice.py 로만 다시 만듦.
   이름 · 기온 · 시각이 든 문장은 토막으로 만들어 둔 것을 이어 붙이고, 종목 이름이나 지수처럼 그때그때 다른 값은 뜻이 같은 다른 말로 읽음(scene.js SPOKE). 만들어 두지 않은 말은 소리를 내지 않음.
   층 전체를 볼 때는 희미하고 다가갈수록 서서히 커짐(foley.js hear). 프로그램이 읽거나 듣는 동안에는 내지 않음. 속마음은 읽지 않음. 이 기기가 소리를 풀지 못하면 브라우저 음성으로 읽음 */
'use strict';
/* [0 남자 1 여자, 목소리의 높이 Hz]. 송유나는 고른 모습에 따라 둘 가운데 하나 */
const CAST_={hunt:[0,103],chart:[0,98],scout:[0,146],trend:[0,162],trendw:[1,258],lead:[0,103],trade:[0,117],risk:[0,82],tester:[0,131],past:[1,151],value:[1,142],flow:[1,217],audit:[1,171],sec:[1,197],chief:[1,238]},SPLIT_=[...Object.entries(RANKS_).filter(([k])=>k!=='boss'&&k!=='chief').map(x=>x[1]),'옆자리 분'];
const VOX={at:new Map(),bank:new Map(),used:[],t:0,old:null,dead:false,miss:0},VOXG=.7;
const voicing=p=>{const v=VOX.at.get(p);return VOX.old===p||!!v&&NOW-(v.s??v.at)<(v.T??1.8)+.6},hearOf=p=>{if(!VIEWS[view].open&&view!==6||!p.g.visible)return null;const g=p.g.position;return hear(g.x,g.y+1.3,g.z)},loud=p=>hearOf(p)?.k||0;

/* ── 말을 토막으로 ── 이름이나 시각으로 시작하는 문장은 그것을 떼고, 숫자나 이름이 가운데 든 문장은 그 문장만 따로, 나머지는 통째로. 목소리를 만들 때도 이대로 나눔 */
let names_='',NAME_,HAS_;const HOUR_=/^((?:새벽|오전|낮|오후|저녁|밤) \d+)(시쯤|시에)\s*/;
function cuts(text){const N=[...new Set([...SPLIT_,...folk.filter(p=>p.id!=='boss'&&p.id!=='chief').map(callOf)])].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[^가-힣A-Za-z0-9 ]/g,'\\$&')).join('|');if(N!==names_){names_=N;NAME_=new RegExp(`^(${N})([가-힣]*[,.!?]*)\\s*`);HAS_=new RegExp(N+'|\\d')}
  const L=[];let fix='';const flush=()=>{if(fix.trim())L.push(fix.trim());fix=''};
  for(let s of text.match(/.*?[.!?…]+(?=\s|$)\s*|.+$/g)||[]){const m=NAME_.exec(s)||HOUR_.exec(s);if(m){flush();L.push(m[1]+m[2]);s=s.slice(m[0].length)}if(HAS_.test(s)){flush();L.push(s.trim())}else fix+=s}flush();return L}
const hash32=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h=Math.imul(h^c&255,16777619);h=Math.imul(h^c>>8,16777619)}return h>>>0};

/* ── 목소리 묶음 ── */
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
/* voice/이름.js 가 부름. k 는 [말의 해시 4바이트, 몇째 릴, 처음, 길이(0.01초) 2바이트씩], r 은 여러 마디를 이어 담은 릴 */
function SAYBANK(o){const b=VOX.bank.get(o.id)||{},s=unb64(o.k),d=new DataView(s.buffer);b.k=new Map();for(let i=0;i<s.length;i+=10)b.k.set(d.getUint32(i,true),[d.getUint16(i+4,true),d.getUint16(i+6,true)/100,d.getUint16(i+8,true)/100]);b.r=o.r;b.d=[];VOX.bank.set(o.id,b);b.ok?.()}
function bankOf(id){let b=VOX.bank.get(id);if(b)return b;b={};b.on=new Promise(r=>b.ok=r);VOX.bank.set(id,b);const e=document.createElement('script');e.src=`voice/${id}.js`;e.onerror=()=>{VOX.bank.delete(id);if(++VOX.miss>2)VOX.dead=true;b.ok()};document.head.append(e);return b}
/* 릴은 쓸 때 풀고, 요즘 쓴 여덟만 둠 */
function reel(b,i){const L=VOX.used,n=L.findIndex(x=>x[0]===b&&x[1]===i);if(n>=0)L.push(...L.splice(n,1));else{L.push([b,i]);if(L.length>8){const[c,j]=L.shift();c.d[j]=null}}return b.d[i]??=SND.open(unb64(b.r[i]).buffer)}
/* 그 사람이 쓸 목소리: 묶음 id, 바꿔 낼 때는 울림 f 배와 높이 h 배. 성별을 바꾼 직원은 제 목소리를 그 성별에 맞게, 새로 뽑은 직원은 같은 성별의 목소리를 저마다 다르게 옮겨 씀 */
function voxOf(p){const w=p.sp.f?1:0,id=p.id==='trend'&&w?'trendw':p.id,n=hash32(p.id+'voice'),c=CAST_[id];if(c?.[0]===w)return{id};if(c)return{id,f:(w?1.16:.85)+n%4*.012,h:(w?205+n%36:108+n%28)/c[1]};
  const L=w?['past','value','flow','audit','sec']:['hunt'],k=L[n%L.length];return{id:k,f:.94+(n>>>4)%6*.03,h:(w?168+n%72:95+n%56)/CAST_[k][1]}}
/* 말 한마디를 이룰 토막들. 이름이나 숫자는 만들어 둔 것이 없으면 빼고 읽고, 다른 말이 하나라도 없으면 null */
function partsOf(b,text){const L=[];for(const u of cuts(text)){const c=b.k.get(hash32(u));if(c)L.push([...c,/[.!?…]$/.test(u)?.14:/,$/.test(u)?.05:0]);else if(!HAS_.test(u))return null}return L.length?L:null}

/* 목소리 바꾸기: 울림을 f 배, 높이를 h 배로 옮기고 길이는 그대로. 목청이 울리는 한 주기씩 떼어 다시 이어 붙임 */
function reshape(x,R,f,h){const n=x.length,D=Math.max(1,Math.round(R/8000)),r=R/D,m=n/D|0,z=new Float32Array(m);for(let i=0;i<m;i++){let s=0;for(let k=0;k<D;k++)s+=x[i*D+k];z[i]=s/D}
  /* 0.01초마다의 주기. 소리가 울리지 않는 곳은 0 */const H=r*.01,N=m/H|0,P=new Float32Array(N+1),lo=r/420|0,hi=Math.ceil(r/62),w=r*.028|0;let top=0;for(const v of z)top=Math.max(top,Math.abs(v));
  for(let i=0;i<N;i++){const c=Math.max(0,Math.min(m-w-hi-1,(i*H|0)-(w>>1)));if(c<=0&&m<w+hi+2)break;let e=0;for(let k=0;k<w;k++)e+=z[c+k]**2;if(e/w<(top*.03)**2)continue;const C=[];let b=0,B=0;for(let l=lo;l<=hi;l++){let s=0,g=0;for(let k=0;k<w;k++){const q=z[c+k+l];s+=z[c+k]*q;g+=q*q}s/=Math.sqrt(e*g)+1e-9;C.push(s);if(s>b){b=s;B=l}}if(b<.5)continue;/* 두 배로 잘못 재지 않게 가장 짧은 것을 먼저 */for(let l=1;l<C.length-1;l++)if(C[l]>b*.87&&C[l]>=C[l-1]&&C[l]>=C[l+1]){B=l+lo;break}const j=B-lo,a=C[j-1]??C[j],d=C[j+1]??C[j],y=a-2*C[j]+d;P[i]=(B+(y<-1e-6?Math.max(-.5,Math.min(.5,(a-d)/2/y)):0))*D}
  for(let i=1;i<N-1;i++)if(!P[i-1]!==!P[i]&&!P[i]!==!P[i+1])P[i]=P[i-1]&&P[i+1]?(P[i-1]+P[i+1])/2:0;
  /* 주기마다 표시: 앞 토막과 가장 닮은 자리 */const A=[],u=R*.007;let t=0,p=null;while(t<n){const T=P[Math.min(N,t/D/H|0)],v=T>0;let c=t;if(v&&p?.[2]){const g=T*.18|0,W=T*.5|0;let b=-1e9;for(let d=-g;d<=g;d+=2){let s=0;const q=t+d|0,o=p[0]|0;for(let k=-W;k<W;k+=4)s+=(x[q+k]||0)*(x[o+k]||0);if(s>b){b=s;c=q}}}A.push(p=[c,v?T:u,v]);t=c+(v?T:u)}
  const y=new Float32Array(n),g=new Float32Array(n);let s=0,k=0;while(s<n){while(k<A.length-1&&Math.abs(A[k+1][0]-s)<Math.abs(A[k][0]-s))k++;const[c,T,v]=A[k],o=v?T/h:T,W=v?Math.min(T,Math.max(o*f,T*.62)):T*f,L=W/f;for(let j=Math.max(0,Math.ceil(s-L)),e=Math.min(n-1,s+L);j<=e;j++){const d=(j-s)*f,a=.5+.5*Math.cos(Math.PI*d/W),q=c+d,i=Math.floor(q);if(i<0||i>=n-1)continue;y[j]+=a*(x[i]+(x[i+1]-x[i])*(q-i));g[j]+=a}s+=o}
  for(let i=0;i<n;i++)y[i]/=Math.max(.6,g[i]);return y}

/* ── 말하기 ── */
const mur_=()=>HOST?.PartisanMurmur||globalThis.PartisanMurmur,busy_=()=>{const M=mur_(),s=(HOST||window).speechSynthesis;return!!M&&(M.blocked()||!!s?.speaking&&!M.on())};
const shush_=v=>{if(VOX.at.get(v.p)===v)VOX.at.delete(v.p)};
function aloud(p,text){if(!voiceOn||tw||VOX.off||p.id==='boss'||voicing(p)||loud(p)<.035)return;if(VOX.dead)return murmur_(p,text);if(VOX.at.size>4||busy_()||!SND.live())return;const v={p,text,at:NOW};VOX.at.set(p,v);speak_(v)}
async function speak_(v){const q=voxOf(v.p),b=bankOf(q.id);if(!b.k)await b.on;const L=b.k&&partsOf(b,v.text);if(!L)return shush_(v);let B;try{B=await Promise.all(L.map(c=>reel(b,c[0])))}catch{VOX.dead=true;return shush_(v)}
  const h=hearOf(v.p);if(VOX.at.get(v.p)!==v||NOW-v.at>1.8||!h||document.hidden)return shush_(v);if(q.f)L.forEach((c,i)=>{const R=B[i].sampleRate,o=c[1]*R|0;B[i]=SND.box(reshape(B[i].getChannelData(0).subarray(o,o+(c[2]*R|0)),R,q.f,q.h),R);c[1]=0});v.o=SND.talk(L.map((c,i)=>[B[i],c[1],c[2],c[3]]),VOXG*h.k,h.pan);if(!v.o)return shush_(v);v.s=NOW;v.T=v.o.T;
  /* 0.04초마다의 소리 크기: 입이 소리에 맞춰 열리고 닫힘 */v.e=[];let m=.01,t=0;L.forEach((c,i)=>{const d=B[i].getChannelData(0),R=B[i].sampleRate,w=R*.04|0;while(v.e.length*.04<t)v.e.push(0);for(let o=c[1]*R|0,z=o+c[2]*R|0;o<z;o+=w){let s=0;for(let k=0;k<w;k+=5)s+=(d[o+k]||0)**2;v.e.push(s=Math.sqrt(s*5/w));m=Math.max(m,s)}t+=c[2]+c[3]});v.e=v.e.map(x=>K_(x/m*1.7-.1,0,1));
  const w=v.p.word;if(w&&!w.mind)w.t=Math.max(w.t,v.T+.2)}
/* 지금 말의 어디쯤인지(0~1)와 소리 크기 */
const voxAt=p=>{const v=VOX.at.get(p);if(!v?.o)return null;const t=NOW-v.s;return{v,q:Math.min(1,t/v.T),e:v.e[t/.04|0]||0}};
/* 매 순간: 거리에 맞춰 크기와 좌우를 고치고, 여럿이 말하면 가까운 사람을 또렷하게. 곧 들릴 사람의 목소리는 미리 받아 둠 */
function voxRun(dt,off_){/* 건물이 보이지 않는 동안에는 조용함 */VOX.off=!!off_;if(off_){if(VOX.at.size||VOX.old)hushAll();return}if(VOX.at.size){const off=!voiceOn||document.hidden||mode!=='view'||busy_();let top=0;for(const v of VOX.at.values())if(v.o){v.h=hearOf(v.p);top=Math.max(top,v.h?.k||0)}
    for(const v of[...VOX.at.values()]){if(!v.o){if(off||NOW-v.at>2.2)shush_(v);continue}if(NOW-v.s>=v.T){shush_(v);continue}if(off||v.p.away){v.o.off();shush_(v);continue}if((v.u=(v.u||0)-dt)<0){v.u=.05;const k=v.h?.k||0;v.o.set(VOXG*k*(k<top*.98?.55:1),v.h?.pan||0)}}}
  if((VOX.t-=dt)>0)return;VOX.t=.7;if(!voiceOn||VOX.dead||!SND.on||[...VOX.bank.values()].some(b=>!b.k))return;let a=null,m=.12;for(const p of folk){if(p.away||p.id==='boss'||VOX.bank.has(voxOf(p).id))continue;const k=loud(p);if(k>m){m=k;a=p}}if(a)bankOf(voxOf(a).id)}
function hushAll(){for(const v of VOX.at.values())v.o?.off();VOX.at.clear();if(VOX.old){VOX.old=null;mur_()?.off()}}
/* 예전 길: 브라우저 음성. 한 번에 한 사람만 */
function murmur_(p,text){const M=mur_(),V_=HOST?.PartisanPersona||globalThis.PartisanPersona;if(!M||VOX.old)return;try{const tone=V_?.VOICE[p.id]?V_.tone(p.id):{man:!p.sp.f,rate:1,pitch:1,n:hashOf(p.id)%5};if(M.say(text,tone,()=>.03+.8*loud(p),()=>{if(VOX.old===p)VOX.old=null}))VOX.old=p}catch{VOX.old=null}}
