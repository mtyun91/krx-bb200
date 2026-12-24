(function(root){'use strict';
// 음성 대화: 듣기 → 묻기 → 소리로 답하기 → 다시 듣기.
// 듣기는 브라우저 음성 인식을 먼저 쓰고(무료 한도를 쓰지 않음), 안 되면 녹음해서 중계기(/ai/stt)로 받아 적음.
// 읽기는 브라우저 음성(문장이 나오는 대로 바로) 또는 Gemini 음성(/ai/tts, 실패하면 브라우저 음성).
const IDLE_MS=120000,SILENCE_MS=1300,phone=/Android|iPhone|iPad/i.test(navigator.userAgent);
const plain=t=>String(t).replace(/https?:\/\/\S+/g,'').replace(/[•#*_<>{}\[\]"`★✓]/g,' ').replace(/(\d),(?=\d{3})/g,'$1').replace(/\s+/g,' ').trim();
// 읽는 목소리. 직원의 성별에 맞는 것 가운데 자연스러운 것을 먼저, 직원 번호(n)마다 다른 것을 고름. 성별이 맞는 목소리가 없으면 fit:false
const MAN=/injoon|hyunsu|bongjin|gookmin|minsu|eddy|reed|rocko|grandpa|(^|[^e])male|남/i;
function pickVoice(voices,tone){const ko=voices.filter(v=>/^ko/i.test(v.lang)),good=a=>{const x=a.filter(v=>/natural|online|neural|google/i.test(v.name));return x.length?x:a;};if(!tone)return {voice:good(ko)[0],fit:true};
 const same=good(ko.filter(v=>MAN.test(v.name)===!!tone.man));return same.length?{voice:same[(tone.n||0)%same.length],fit:true}:{voice:good(ko)[0],fit:false};}
const english=t=>!/[가-힣]/.test(t)&&(t.match(/[A-Za-z]{2,}/g)||[]).length>1;
const parts=t=>/[가-힣]/.test(t)&&/[A-Za-z]{2,}[^가-힣]*\s[A-Za-z]{2,}/.test(t)?t.split(/(?<=[가-힣][.!?,:]?)\s+(?=[^가-힣]*[A-Za-z]{2,}[^가-힣]*\s[A-Za-z]{2,})|(?<=[A-Za-z][.!?,"')]*)\s+(?=\S*[가-힣])/).map(x=>x.trim()).filter(Boolean):[t];
function enVoice(voices,tone){const en=voices.filter(v=>/^en[-_]US/i.test(v.lang)),all=en.length?en:voices.filter(v=>/^en/i.test(v.lang)),man=/\b(guy|david|mark|christopher|eric|roger|steffan|brian|andrew|alex|fred|aaron|male)\b/i,same=tone?all.filter(v=>man.test(v.name)===!!tone.man):all,good=same.filter(v=>/natural|online|neural|google|premium|enhanced/i.test(v.name));return good[0]||same[0]||all[0];}
root.PartisanVoicePick=pickVoice;root.PartisanVoiceParts=parts;if('speechSynthesis' in root)speechSynthesis.getVoices();   // 처음 부를 때는 비어 있어 미리 불러 둠
class VoiceTalk{
 // h: {mouth(읽는 글|null, {rate, at():0~1}), state(s), partial(text), heard(text), stop(), stt(b64,mime):Promise<text>, tts:null|(text)=>Promise<{audio,mime,rate}>, canStt():bool, notify(text)}
 constructor(h){this.h=h;this.on=false;this.gen=0;this.noSR=false;this.queue=[];this.keep=null;}
 set(s){this.mode=s;this.h.state(s);}
 start(first=''){if(this.on)return;
  if(!root.isSecureContext){this.h.notify('마이크는 https 주소나 PC의 127.0.0.1 주소에서만 쓸 수 있습니다');return;}
  this.on=true;this.idle=Date.now();if('speechSynthesis' in root){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);}   // 휴대폰은 누른 순간에 한 번 소리를 내야 이후 읽기가 됨
  if(first){this.set('think');this.begin();this.feed(first,true);}else this.listen();}
 stop(msg){if(!this.on)return;this.on=false;this.gen++;this.quiet();this.mute();this.set('off');if(msg)this.h.notify(msg);}
 mute(){const r=this.rec;this.rec=null;clearTimeout(this.silence);try{r?.abort?r.abort():r?.cancel?.();}catch(_){}}
 // ── 듣기
 listen(){if(!this.on)return;this.mute();if(Date.now()-this.idle>IDLE_MS){this.stop('2분 동안 말이 없어 음성 대화를 껐습니다');return;}
  this.set('listen');this.h.partial('');const SR=root.SpeechRecognition||root.webkitSpeechRecognition;
  if(SR&&!this.noSR)this.recognize(SR);else if(this.h.canStt())this.record();else this.stop('이 브라우저는 음성 인식을 지원하지 않습니다. 크롬이나 엣지에서 열거나 Gemini 를 연결하세요');}
 recognize(SR){const gen=++this.gen,r=new SR();let text='';this.rec=r;r.lang=this.h.lang||'ko-KR';r.interimResults=true;r.continuous=!phone;
  const finish=()=>{if(gen!==this.gen)return;const t=text.trim();if(!t){setTimeout(()=>{if(gen===this.gen)this.listen();},250);return;}this.gen++;this.mute();this.take(t);};
  r.onresult=e=>{if(gen!==this.gen)return;text=phone?[...e.results].at(-1)[0].transcript:[...e.results].map(x=>x[0].transcript).join(' ');this.idle=Date.now();this.h.partial(text);clearTimeout(this.silence);this.silence=setTimeout(finish,SILENCE_MS);};
  r.onerror=e=>{if(gen!==this.gen)return;if(e.error==='not-allowed'&&!this.h.canStt()||e.error==='audio-capture'){this.stop('마이크를 쓸 수 없습니다. 브라우저의 마이크 권한을 허용하세요');return;}
   if(['not-allowed','service-not-allowed','network','language-not-supported'].includes(e.error)){this.noSR=true;this.listen();}};
  r.onend=()=>{clearTimeout(this.silence);finish();};
  try{r.start();}catch(_){this.noSR=true;this.listen();}}
 async record(){const gen=++this.gen;let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});}catch(_){this.stop('마이크를 쓸 수 없습니다. 브라우저의 마이크 권한을 허용하세요');return;}
  const close=()=>stream.getTracks().forEach(t=>t.stop());if(gen!==this.gen){close();return;}
  const mime=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4'].find(m=>MediaRecorder.isTypeSupported(m))||'',rec=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),audioBitsPerSecond:24000}),chunks=[],ac=new AudioContext(),an=ac.createAnalyser(),buf=new Uint8Array(1024),began=Date.now();
  an.fftSize=1024;ac.createMediaStreamSource(stream).connect(an);let heard=false,loud=0,cancelled=false;
  const vad=setInterval(()=>{an.getByteTimeDomainData(buf);let s=0;for(const x of buf)s+=((x-128)/128)**2;if(Math.sqrt(s/buf.length)>.035){heard=true;loud=this.idle=Date.now();}
   if(rec.state==='recording'&&(heard&&Date.now()-loud>SILENCE_MS||!heard&&Date.now()-began>20000||Date.now()-began>60000))rec.stop();},100);
  this.rec={cancel(){cancelled=true;if(rec.state==='recording')rec.stop();}};
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  rec.onstop=async()=>{clearInterval(vad);ac.close().catch(()=>{});close();if(cancelled||gen!==this.gen)return;const blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});if(!heard||blob.size<1500){this.listen();return;}
   this.set('think');try{const b64=await new Promise(res=>{const f=new FileReader();f.onload=()=>res(String(f.result).split(',')[1]);f.readAsDataURL(blob);}),t=(await this.h.stt(b64,blob.type)).trim();if(gen!==this.gen)return;if(t)this.take(t);else this.listen();}
   catch(e){if(gen===this.gen)this.stop('받아쓰기 실패 · '+e.message);}};
  rec.start(250);}
 take(text){this.idle=Date.now();if(/^(그만|종료|대화 ?(끝|종료|그만)|끝내)[.!]?$/.test(text)){this.stop();return;}this.set('think');this.h.partial(text);this.begin();this.h.heard(text);}
 // ── 말하기 — 답이 만들어지는 동안 feed, 끝나면 feed(전체,true)
 begin(){this.quiet();this.said=0;this.ended=false;this.queue=[];}
 feed(text,end){if(!this.on||this.mode==='listen')return;
  if(this.h.tts){if(!end)return;let rest=plain(text);while(rest){let cut=rest.length>450?Math.max(rest.lastIndexOf('. ',450),rest.lastIndexOf('요 ',450)):-1;cut=rest.length>450?(cut>80?cut+1:450):rest.length;this.queue.push(rest.slice(0,cut));rest=rest.slice(cut).trim();}}
  else{let part=text.slice(this.said);const m=end?part.length:(()=>{let at=0;for(const x of part.matchAll(/[.!?。…](?=\s)|\n/g))at=x.index+x[0].length;return at;})();if(m){this.said+=m;for(const s of part.slice(0,m).split(/(?<=[.!?。…])\s+|\n+/)){const t=plain(s);if(t)this.queue.push(t);}}}
  this.ended=!!end;this.pump();}
 async pump(){if(this.talking)return;const token=this.talk=(this.talk||0)+1;this.talking=true;
  while(this.on&&token===this.talk&&this.queue.length){this.set('speak');const t=this.queue.shift();if(this.h.tts){const a=await this.fetch(t);if(token!==this.talk)return;if(a)await this.play(a,token,t);else{this.h.tts=null;await this.speak(t);}}else await this.speak(t);}
  if(token!==this.talk)return;this.talking=false;if(this.on&&this.ended&&!this.queue.length){this.idle=Date.now();this.listen();}}
 async fetch(t){try{return await this.h.tts(t);}catch(e){this.h.notify('Gemini 음성을 쓸 수 없어 기본 음성으로 읽습니다');return null;}}
 // 한글이 없는 영어 문장은 영어 목소리로, 섞인 말은 영어 부분만 나눠 읽음
 async speak(t){const token=this.talk;for(const p of parts(t)){if(token!==this.talk)return;await this.one(p);}}
 one(t){return new Promise(res=>{if(!('speechSynthesis' in root)){res();return;}const u=new SpeechSynthesisUtterance(t),en=english(t);u.lang=en?'en-US':'ko-KR';if(this.h.vol>0)u.volume=this.h.vol;const tone=this.h.tone,{voice:v,fit}=en?{voice:enVoice(speechSynthesis.getVoices(),tone),fit:true}:pickVoice(speechSynthesis.getVoices(),tone);u.rate=en?this.h.enRate||.92:tone?.rate||1.08;u.pitch=(tone?.pitch||1)*(!fit&&tone?.man?.55:1);if(v)u.voice=v;   // 남자 목소리가 없는 PC에서는 아주 낮춰 읽음

  const done=e=>{clearTimeout(w);this.finish=null;this.h.mouth?.(null,{done:e?.type==='end'});res();},w=setTimeout(done,4000+t.length*280);this.keep=u;this.finish=done;u.onstart=()=>{if(this.finish===done)this.h.mouth?.(t,{rate:u.rate});};u.onend=u.onerror=done;speechSynthesis.speak(u);});}   // 브라우저가 끝났다고 알려 주지 않는 경우 대비
 play(r,token,t=''){return new Promise(res=>{const raw=atob(r.audio),n=raw.length,wav=/wav|mpeg|mp3|ogg|webm/.test(r.mime||''),b=new Uint8Array(n+(wav?0:44));for(let i=0;i<n;i++)b[i+(wav?0:44)]=raw.charCodeAt(i);
  if(!wav){const v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0))),rate=r.rate||24000;w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n,true);}
  const url=URL.createObjectURL(new Blob([b],{type:wav?r.mime.split(';')[0]:'audio/wav'})),a=new Audio(url),done=()=>{URL.revokeObjectURL(url);this.finish=null;this.h.mouth?.(null,{});res();};this.audio=a;this.finish=()=>{a.pause();done();};a.onended=a.onerror=done;a.onplaying=()=>this.h.mouth?.(t,{at:()=>a.duration>0&&isFinite(a.duration)?a.currentTime/a.duration:-1});a.play().catch(done);});}
 quiet(){this.talk=(this.talk||0)+1;this.talking=false;this.queue=[];const f=this.finish;this.finish=null;if('speechSynthesis' in root)speechSynthesis.cancel();f?.();}
 // 말을 끊고 바로 다시 듣기
 interrupt(){if(!this.on)return;this.quiet();this.h.stop();this.idle=Date.now();this.listen();}
}
VoiceTalk.plain=plain;root.VoiceTalk=VoiceTalk;
})(window);
