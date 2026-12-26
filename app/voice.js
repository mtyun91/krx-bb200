(function(root){'use strict';
// 음성 대화: 듣기 → 묻기 → 소리로 답하기 → 다시 듣기.
// 듣기는 브라우저 음성 인식을 먼저 쓰고(무료 한도를 쓰지 않음), 안 되면 녹음해서 중계기(/ai/stt)로 받아 적음.
// 읽기는 브라우저 음성(문장이 나오는 대로 바로) 또는 Gemini 음성(/ai/tts, 실패하면 브라우저 음성).
const IDLE_MS=120000,SILENCE_MS=1300,phone=/Android|iPhone|iPad/i.test(navigator.userAgent);
const plain=t=>String(t).replace(/https?:\/\/\S+/g,'').replace(/[•#*_<>{}\[\]"`★✓]/g,' ').replace(/(\d),(?=\d{3})/g,'$1').replace(/\s+/g,' ').trim();
// 읽는 목소리. 직원의 성별에 맞는 것 가운데 자연스러운 것을 먼저, 직원 번호(n)마다 다른 것을 고름. 성별이 맞는 목소리가 없으면 fit:false, 사람 목소리에 가까우면 natural
const MAN=/injoon|hyunsu|bongjin|gookmin|minsu|eddy|reed|rocko|grandpa|(^|[^e])male|남/i,NAT=/natural|online|neural|premium|enhanced|siri|고품질|고급|향상/i,OLD=/\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|fred|espeak)\b/i;
const best=a=>{for(const r of [NAT,/google/i]){const x=a.filter(v=>r.test(v.name));if(x.length)return x;}return a;},human=a=>{const x=a.filter(v=>!OLD.test(v.name));return x.length?x:a;};
function pickVoice(voices,tone){const ko=human(voices.filter(v=>/^ko/i.test(v.lang))),out=(v,fit)=>({voice:v,fit,natural:!!v&&NAT.test(v.name)});if(!tone)return out(best(ko)[0],true);
 const same=best(ko.filter(v=>MAN.test(v.name)===!!tone.man));return same.length?out(same[(tone.n||0)%same.length],true):out(best(ko)[0],false);}
const english=t=>!/[가-힣]/.test(t)&&(t.match(/[A-Za-z]{2,}/g)||[]).length>1;
const parts=t=>/[가-힣]/.test(t)&&/[A-Za-z]{2,}[^가-힣]*\s[A-Za-z]{2,}/.test(t)?t.split(/(?<=[가-힣][.!?,:]?)\s+(?=[^가-힣]*[A-Za-z]{2,}[^가-힣]*\s[A-Za-z]{2,})|(?<=[A-Za-z][.!?,"')]*)\s+(?=\S*[가-힣])/).map(x=>x.trim()).filter(Boolean):[t];
function enVoice(voices,tone){const all=human(voices.filter(v=>/^en/i.test(v.lang))),us=all.filter(v=>/^en[-_]US/i.test(v.lang)),man=/\b(guy|david|mark|christopher|eric|roger|steffan|brian|andrew|alex|aaron|daniel|ryan|male)\b/i,sex=a=>tone?a.filter(v=>man.test(v.name)===!!tone.man):a;return best(sex(us))[0]||best(sex(all))[0]||best(us)[0]||all[0];}
// 기호를 그대로 읽으면 끊기거나 빠지므로 한국어 문장에서는 말로 바꿈
const aloud=t=>t.replace(/(\d)\s*[~～]\s*(\d)/g,'$1에서 $2').replace(/%p/g,'퍼센트포인트').replace(/%/g,'퍼센트').replace(/(^|[\s(])\+(?=\d)/g,'$1플러스 ').replace(/(^|[\s(])[-−](?=\d)/g,'$1마이너스 ').replace(/&/g,'앤').replace(/\s*[·→|]\s*/g,', ').replace(/\s*[()]\s*/g,' ').replace(/\s+/g,' ').trim();
let cutAt=0;const hushAll=()=>{if('speechSynthesis' in root&&(speechSynthesis.speaking||speechSynthesis.pending)){speechSynthesis.cancel();cutAt=Date.now();}},rest=ms=>new Promise(r=>setTimeout(r,ms));
// 목소리 목록이 아직 비었으면 처음 한 번 1초까지 기다리고(없는 채로 읽으면 가장 낮은 품질로 나옴), 방금 끊었으면 잠깐 쉼(바로 읽으면 첫소리가 잘림)
// 사옥 직원들의 작은 말소리(브라우저 음성이라 비용이 없음). 프로그램이 내는 소리가 없을 때만 내고, 프로그램이 말하려 하면 바로 멈춤. 한국어 목소리가 없으면 내지 않음
let mur=null;const murmurOff=()=>{if(!mur)return;mur=null;speechSynthesis.cancel();cutAt=Date.now();};
root.PartisanMurmur={on:()=>!!mur,off:murmurOff,blocked:()=>false,/* vol 이 함수면 쉼표와 마침표마다 다시 물어, 그 사이 다가가면 커지고 멀어지면 작아짐 */say(t,tone,vol,end){if(mur||!('speechSynthesis' in root)||speechSynthesis.speaking||speechSynthesis.pending||navigator.userActivation&&!navigator.userActivation.hasBeenActive||this.blocked())return false;const {voice:v,fit,natural}=pickVoice(speechSynthesis.getVoices(),tone);if(!v)return false;
 const all=aloud(plain(t)),L=(all.match(/[^,.!?…]+[,.!?…]*\s*/g)||[all]).reduce((a,s)=>{if(a.length&&(a[a.length-1].trim().length<6||s.trim().length<4))a[a.length-1]+=s;else a.push(s);return a;},[]),me=mur={};let w=0;const done=()=>{clearTimeout(w);if(mur===me)mur=null;const f=end;end=null;f?.();},
  next=()=>{clearTimeout(w);if(mur!==me||!L.length)return done();const s=L.shift(),u=me.u=new SpeechSynthesisUtterance(s);u.lang='ko-KR';u.volume=Math.max(0,Math.min(1,typeof vol==='function'?vol():vol));u.rate=tone.rate;u.pitch=natural?1:fit?tone.pitch:.92;u.voice=v;u.onend=next;u.onerror=done;w=setTimeout(done,3000+s.length*260);speechSynthesis.speak(u);};next();return true;}};
let waited=0;async function settle(){murmurOff();while(waited<10&&!speechSynthesis.getVoices().length){waited++;await rest(100);}if(Date.now()-cutAt<90)await rest(90);}
root.PartisanVoicePick=pickVoice;root.PartisanVoiceParts=parts;root.PartisanVoiceAloud=aloud;if('speechSynthesis' in root)speechSynthesis.getVoices();   // 처음 부를 때는 비어 있어 미리 불러 둠
class VoiceTalk{
 // h: {mouth(읽는 글|null, {rate, at():0~1}), state(s), partial(text), heard(text), stop(), stt(b64,mime):Promise<text>, tts:null|(text)=>Promise<{audio,mime,rate}>, canStt():bool, notify(text)}
 constructor(h){this.h=h;this.on=false;this.gen=0;this.noSR=false;this.queue=[];this.keep=null;}
 set(s){this.mode=s;this.h.state(s);}
 start(first=''){if(this.on)return;
  if(!root.isSecureContext){this.h.notify('마이크는 https 주소나 PC의 127.0.0.1 주소에서만 쓸 수 있습니다');return;}
  this.on=true;this.idle=Date.now();if('speechSynthesis' in root){hushAll();const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);}   // 휴대폰은 누른 순간에 한 번 소리를 내야 이후 읽기가 됨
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
  while(this.on&&token===this.talk&&this.queue.length){this.set('speak');let t=this.queue.shift();if(!this.h.tts)while(this.queue.length&&t.length+this.queue[0].length<140)t+=' '+this.queue.shift();   // 문장마다 끊으면 뚝뚝 끊겨 들려 이어 읽음
   if(this.h.tts){const a=await this.fetch(t);if(token!==this.talk)return;if(a)await this.play(a,token,t);else{this.h.tts=null;await this.speak(t);}}else await this.speak(t);}
  if(token!==this.talk)return;this.talking=false;if(this.on&&this.ended&&!this.queue.length){this.idle=Date.now();this.listen();}}
 async fetch(t){try{return await this.h.tts(t);}catch(e){this.h.notify('Gemini 음성을 쓸 수 없어 기본 음성으로 읽습니다');return null;}}
 // 한글이 없는 영어 문장은 영어 목소리로, 섞인 말은 영어 부분만 나눠 읽음
 async speak(t){const token=this.talk;if('speechSynthesis' in root)await settle();for(const p of parts(t)){if(token!==this.talk)return;await this.one(p);}}
 one(t){return new Promise(res=>{if(!('speechSynthesis' in root)){res();return;}const en=english(t),u=new SpeechSynthesisUtterance(en?t:aloud(t));u.lang=en?'en-US':'ko-KR';if(this.h.vol>0)u.volume=this.h.vol;const tone=this.h.tone,L=speechSynthesis.getVoices(),{voice:v,fit,natural}=en?{voice:enVoice(L,tone),fit:true,natural:true}:pickVoice(L,tone);u.rate=en?this.h.enRate||.92:tone?.rate||1.03;u.pitch=natural?1:fit?tone?.pitch||1:.92;if(v)u.voice=v;   // 높이를 크게 바꾸면 소리가 깨져 거의 건드리지 않음

  const done=e=>{clearTimeout(w);this.finish=null;this.h.mouth?.(null,{done:e?.type==='end'});res();},w=setTimeout(done,4000+t.length*280);this.keep=u;this.finish=done;u.onstart=()=>{if(this.finish===done)this.h.mouth?.(t,{rate:u.rate});};u.onend=u.onerror=done;speechSynthesis.speak(u);});}   // 브라우저가 끝났다고 알려 주지 않는 경우 대비
 play(r,token,t=''){return new Promise(res=>{const raw=atob(r.audio),n=raw.length,wav=/wav|mpeg|mp3|ogg|webm/.test(r.mime||''),b=new Uint8Array(n+(wav?0:44));for(let i=0;i<n;i++)b[i+(wav?0:44)]=raw.charCodeAt(i);
  if(!wav){const v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0))),rate=r.rate||24000;w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n,true);}
  const url=URL.createObjectURL(new Blob([b],{type:wav?r.mime.split(';')[0]:'audio/wav'})),a=new Audio(url);if(this.h.vol>0)a.volume=Math.min(1,this.h.vol);const done=()=>{URL.revokeObjectURL(url);this.finish=null;this.h.mouth?.(null,{});res();};this.audio=a;this.finish=()=>{a.pause();done();};a.onended=a.onerror=done;a.onplaying=()=>this.h.mouth?.(t,{at:()=>a.duration>0&&isFinite(a.duration)?a.currentTime/a.duration:-1});a.play().catch(done);});}
 quiet(){this.talk=(this.talk||0)+1;this.talking=false;this.queue=[];const f=this.finish;this.finish=null;hushAll();f?.();}
 // 말을 끊고 바로 다시 듣기
 interrupt(){if(!this.on)return;this.quiet();this.h.stop();this.idle=Date.now();this.listen();}
}
VoiceTalk.plain=plain;root.VoiceTalk=VoiceTalk;
})(window);
