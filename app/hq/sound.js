/* 소리: 새끼 푸들의 작은 낑낑 소리. 녹음한 파일 없이 그 자리에서 만들어 냄 */
'use strict';
const PUPPY=(()=>{let ac=null,busy=0;
  /* 한 번 우는 소리: f 음높이들(Hz), len 길이(초), g 크기 */
  const cry=(t,f,len,g)=>{const o=ac.createOscillator(),h=ac.createOscillator(),v=ac.createOscillator(),vg=ac.createGain(),a=ac.createGain(),b=ac.createGain(),n=ac.createBufferSource(),ng=ac.createGain(),nf=ac.createBiquadFilter(),lp=ac.createBiquadFilter();
    o.type='sine';h.type='triangle';v.frequency.value=9+Math.random()*4;vg.gain.value=f[0]*.022;v.connect(vg);vg.connect(o.frequency);vg.connect(h.frequency);
    f.forEach((x,i)=>{const at=t+len*i/(f.length-1);for(const[q,m]of[[o,1],[h,2]])i?q.frequency.exponentialRampToValueAtTime(x*m,at):q.frequency.setValueAtTime(x*m,at)});
    a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+len*.22);a.gain.setValueAtTime(g,t+len*.55);a.gain.exponentialRampToValueAtTime(.0001,t+len);b.gain.value=.16;lp.type='lowpass';lp.frequency.value=3200;
    const L=ac.sampleRate*len|0,B=ac.createBuffer(1,L,ac.sampleRate),d=B.getChannelData(0);for(let i=0;i<L;i++)d[i]=Math.random()*2-1;n.buffer=B;nf.type='bandpass';nf.frequency.value=2600;nf.Q.value=1.2;ng.gain.value=.05;n.connect(nf);nf.connect(ng);ng.connect(a);
    o.connect(a);h.connect(b);b.connect(a);a.connect(lp);lp.connect(ac.destination);for(const q of[o,h,v,n]){q.start(t);q.stop(t+len+.02)}};
  /* 코로 킁킁 */
  const sniff=(t,g)=>{const len=.09,L=ac.sampleRate*len|0,B=ac.createBuffer(1,L,ac.sampleRate),d=B.getChannelData(0);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/L);const n=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();n.buffer=B;f.type='bandpass';f.frequency.value=1700;f.Q.value=.9;a.gain.value=g;n.connect(f);f.connect(a);a.connect(ac.destination);n.start(t)};
  const SONG=[t=>{cry(t,[760,1180,900],.24,.05);cry(t+.36,[820,1260,860],.3,.055)},t=>{cry(t,[900,1340,1120,780],.46,.05)},t=>{sniff(t,.12);sniff(t+.14,.1);cry(t+.36,[780,1120,840],.26,.05)},t=>{for(let i=0;i<3;i++)cry(t+i*.21,[880+i*40,1220+i*40,920],.15,.042)}];
  let last=-1;
  return{whine(){try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();if(ac.currentTime<busy)return false;let k=Math.random()*SONG.length|0;if(k===last)k=(k+1)%SONG.length;last=k;SONG[k](ac.currentTime+.02);busy=ac.currentTime+.7;return true}catch{return false}}}})();
/* 사옥 소리와 말소리 켜고 끄기. 목소리는 vox.js. 이 기기에만 남음 */
let voiceOn=store.get('voice')!==false;
{const b=$('vo'),show=()=>b.setAttribute('aria-pressed',voiceOn);show();b.onclick=()=>{voiceOn=!voiceOn;store.set('voice',voiceOn);show();if(!voiceOn)hushAll()}}
