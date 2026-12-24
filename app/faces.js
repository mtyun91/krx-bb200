/* 프로필 사진의 움직임 — 눈 깜박임, 말할 때 입 모양. 입은 읽는 글자의 모음을 따라가고 소리가 끝나면 다문다.
   입 모양 번호는 app/art.js 의 LIP: 0 다묾, 1 조금, 2 크게(ㅏ), 3 옆으로(ㅣㅔ), 4 둥글게(ㅗ), 5 오므림(ㅜ) */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanFaces=api;})(globalThis,function(){
'use strict';
const VOWEL=[2,3,2,3,1,3,2,3,4,2,3,3,4,5,2,3,3,5,1,3,3],LIPS=[6,7,8,17];   // 가운뎃소리 21개, ㅁㅂㅃㅍ
const MS=165;   // 한 글자를 읽는 시간(보통 빠르기)
/* 글을 입 모양 차례로: [[모양, 길이(글자 1=1)]] */
function lips(text){const out=[];for(const ch of String(text)){const n=ch.charCodeAt(0)-0xac00;if(n>=0&&n<11172){const a=n/588|0,v=(n%588)/28|0,z=n%28,m=LIPS.includes(a);if(m)out.push([0,.35]);const end=[16,17].includes(z);out.push([VOWEL[v],(m?.65:1)*(end?.6:.75)],[end?0:1,(m?.65:1)*(end?.4:.25)]);}else if(/[0-9A-Za-z]/.test(ch))out.push([/[02468aeAE]/.test(ch)?3:4,.7],[1,.3]);else if(/[.!?。…\n]/.test(ch))out.push([0,2.2]);else if(/[,·:;]/.test(ch))out.push([0,1.2]);else if(ch===' ')out.push([0,.25]);}
 let t=0;return {list:out.map(([s,d])=>[s,t+=d]),total:t};}
const at=(l,x)=>x>=l.total?0:(l.list.find(q=>q[1]>x)||[0])[0];
/* o:{look(id), art()} · say(id,text,{rate,at():0~1}) 말하기 시작, hush() 끝 */
function create(o){const still=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;let now=null,timer=0,pace=MS;const next={},shown=id=>[...document.querySelectorAll(`img[data-man="${id}"]`)].filter(e=>e.clientWidth>=60&&e.getClientRects().length);
 const put=(id,v)=>{const A=o.art();if(!A)return;const src=A.portrait(o.look(id),'face',v);for(const e of shown(id))if(e.classList.contains('pic'))e.classList.toggle('shut',!!v.shut);else if(e.src!==src)e.src=src;};
 const rest=id=>{const A=o.art();if(A)for(const e of document.querySelectorAll(`img[data-man="${id}"]`)){e.classList.remove('talking','shut');if(e.classList.contains('pic'))continue;const src=A.portrait(o.look(id));if(e.src!==src)e.src=src;}};
 function tick(){if(!now)return;const {id,l,t0,rate,pos}=now,p=pos?.(),x=p>=0?p*l.total:(performance.now()-t0)*rate/pace,shut=(performance.now()/1e3)%3.7<.13,lip=at(l,x);put(id,shut?{lip,shut}:{lip});for(const e of shown(id))e.classList.add('talking');}
 function hush(){if(!now)return;const n=now;now=null;clearInterval(timer);const real=(performance.now()-n.t0)*n.rate/n.l.total;if(!n.pos&&n.l.total>8&&n.whole&&real>90&&real<320)pace=pace*.6+real*.4;rest(n.id);}   // 이 브라우저 목소리의 빠르기를 익혀 다음 말에 맞춤
 function say(id,text,{rate=1,at:pos}={}){hush();if(still||!id)return;const l=lips(text);if(!l.total)return;now={id,l,rate,pos,t0:performance.now()};timer=setInterval(tick,60);tick();}
 if(!still&&typeof document!=='undefined')setInterval(()=>{if(document.hidden||document.body.classList.contains('text-edit'))return;const t=Date.now(),ids=new Set([...document.querySelectorAll('img[data-man]')].filter(e=>e.clientWidth>=60&&e.getClientRects().length).map(e=>e.dataset.man));for(const id of ids){if(now?.id===id)continue;next[id]??=t+800+Math.random()*4000;if(t<next[id])continue;next[id]=t+2600+Math.random()*3800;put(id,{shut:true});setTimeout(()=>{if(now?.id!==id)rest(id);},130);}},200);
 return {say,hush:done=>{if(now&&done)now.whole=true;hush();},who:()=>now?.id||''};}
return {MS,lips,at,create};
});
