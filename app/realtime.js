(function(root){'use strict';
// 중계기 실시간 스트림(/rt/stream) 수신 · 구독(/rt/subscribe). 끊기면 3초 뒤 다시 붙고, 40초 동안 아무 신호가 없으면 끊긴 것으로 보고 다시 붙음.
class LiveFeed{
 // h: {connection():{ok,url,token}, wanted():{codes,book}, subscribe(body):Promise, tick(m), book(m), notice(m), status()}
 constructor(h){this.h=h;this.gen=0;this.stream=false;this.connected=false;this.msg='';this.key='';this.sent=0;this.last=0;this.client='w'+Math.random().toString(36).slice(2,12);
  setInterval(()=>{if(this.ctrl&&this.last&&Date.now()-this.last>40000)this.ctrl.abort();if(this.stream&&Date.now()-this.sent>60000)this.subscribe(true);},5000);}
 start(){this.stop();const gen=++this.gen;this.loop(gen);}
 stop(){this.gen++;this.stream=this.connected=false;this.ctrl?.abort();this.ctrl=null;this.h.status();}
 async loop(gen){
  while(gen===this.gen&&this.h.connection().ok){
   try{const c=this.h.connection();this.ctrl=new AbortController();this.last=Date.now();
    const r=await fetch(c.url+'/rt/stream',{headers:{'X-Bridge-Token':c.token},signal:this.ctrl.signal});if(!r.ok||!r.body)throw Error(r.status);
    if(gen!==this.gen)return;this.stream=true;this.key='';this.subscribe();
    const reader=r.body.getReader(),dec=new TextDecoder();let buf='';
    for(;;){const {value,done}=await reader.read();if(done||gen!==this.gen)break;this.last=Date.now();buf+=dec.decode(value,{stream:true});let i;
     while((i=buf.indexOf('\n\n'))>=0){const part=buf.slice(0,i);buf=buf.slice(i+2);for(const l of part.split('\n'))if(l.startsWith('data: ')){let m;try{m=JSON.parse(l.slice(6));}catch(_){continue;}this.message(m);}}}
   }catch(_){}
   if(gen!==this.gen)return;this.stream=this.connected=false;this.h.status();await new Promise(r=>setTimeout(r,3000));
  }
 }
 message(m){if(m.type==='status'){this.connected=!!m.connected;this.msg=m.msg||'';this.h.status();}
  else if(m.type==='book')this.h.book(m);
  else if(m.type==='fill'||m.type==='order')this.h.notice?.(m);   // 내 계좌 체결·주문 통보
  else if(m.type==='tick'&&m.price>0&&(!m.mkt||m.mkt==='1'))this.h.tick(m);}   // 정규장 체결만
 subscribe(force){if(!this.stream)return;clearTimeout(this.timer);this.timer=setTimeout(async()=>{const w=this.h.wanted(),key=JSON.stringify(w);if(!force&&key===this.key)return;this.key=key;this.sent=Date.now();try{await this.h.subscribe({...w,client:this.client});}catch(_){this.key='';}},300);}
}
root.LiveFeed=LiveFeed;
})(typeof window!=='undefined'?window:globalThis);
