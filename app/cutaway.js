/* 사옥 투시도 — 앞벽을 걷어 낸 건물 한 채. 방 그림이 육각형이라 벌집처럼 맞물려 층을 이룸.
   여기서는 방의 자리, 뒤에 서는 건물 몸체, 사람 머리 위 말풍선만 맡음. 사람은 rooms.js */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanCut=api;})(globalThis,function(){
'use strict';
const WIDE=[['boss','fund','risk'],['find','tech','research','trade'],['sec','review','meet','it','lounge']],TALL=[['boss','fund'],['risk','find','tech'],['research','trade'],['review','it','sec'],['meet','lounge']];
const W=1400,H=1179,SX=1352,SY=790,PAD=[120,250,150],INK='#6b2427';   // 옆, 위, 아래 여백
function frame(rows){const most=Math.max(...rows.map(r=>r.length)),w=PAD[0]*2+W+(most-1)*SX,h=PAD[1]+PAD[2]+H+(rows.length-1)*SY,at={};rows.forEach((r,j)=>r.forEach((id,i)=>{at[id]={x:PAD[0]+(i+(most-r.length)/2)*SX,y:PAD[1]+j*SY,z:j+1};}));return {w,h,at};}
const F={wide:frame(WIDE),tall:frame(TALL)},pc=v=>+(v*100).toFixed(3)+'%';
const place=id=>['wide','tall'].map((k,i)=>{const f=F[k],a=f.at[id],n=i?'t':'';return `--${n}x:${pc(a.x/f.w)};--${n}y:${pc(a.y/f.h)};--${n}w:${pc(W/f.w)};--${n}z:${a.z}`;}).join(';');
// 방 뒤를 잇는 벽과 바닥, 앞마당, 지붕 간판
function mass(){return ['wide','tall'].map(k=>{const f=F[k],rooms=Object.values(f.at),low=Math.max(...rooms.map(r=>r.z)),hex=(r,e)=>[[700,-e],[1390+e,346-e/2],[1390+e,820+e/2],[700,1168+e],[10-e,820+e/2],[10-e,346-e/2]].map(([x,y])=>`${r.x+x},${r.y+y}`).join(' '),yard=(r,e)=>[[700,470-e/2],[1390+e,822],[700,1172+e/2],[10-e,822]].map(([x,y])=>`${r.x+x},${r.y+y+34}`).join(' '),top=rooms.filter(r=>r.z===1),cx=(Math.min(...top.map(r=>r.x))+Math.max(...top.map(r=>r.x))+W)/2;
 const all=(list,p,fill,sw)=>`<g stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" fill="${INK}">${list.map(r=>`<polygon points="${p(r)}"/>`).join('')}</g><g fill="${fill}">${list.map(r=>`<polygon points="${p(r)}"/>`).join('')}</g>`,ground=rooms.filter(r=>r.z===low);
 return `<svg class="hq-mass ${k}" viewBox="0 0 ${f.w} ${f.h}" aria-hidden="true">${all(ground,r=>yard(r,150),'#d9c7a3',12)}<path d="M${cx-560} 330V90M${cx+560} 330V90" stroke="${INK}" stroke-width="22"/>${all(rooms,r=>hex(r,22),'#efe3cb',14)}<rect x="${cx-700}" y="24" width="1400" height="176" rx="26" fill="${INK}"/><text x="${cx}" y="152" text-anchor="middle" font-family="Chewy,Jua,sans-serif" font-size="142" letter-spacing="10" fill="#fff4df">PARTISANS STUDIO</text></svg>`;}).join('');}
// 말풍선. 걷는 동안에는 감추고, 서로 겹치면 위로 비켜 줌
function talk(el,esc){let list=[],html='';const kids=()=>[...el.children];return {set(a){list=a;const next=a.map(p=>`<span class="hq-bub${p.on?' on':''}${p.text?'':' name'}" data-say="${p.id}"><b>${esc(p.name)}</b>${p.text?`<i>${esc([...p.text].slice(0,46).join(''))}${[...p.text].length>46?'…':''}</i>`:''}</span>`).join('');if(next!==html){html=next;el.innerHTML=next;}},
 move(at){const put=[];kids().forEach((b,i)=>{const p=at(list[i].id);b.hidden=!p.still||p.gone;if(b.hidden)return;const w=b.offsetWidth,h=b.offsetHeight;let y=p.y-h-6;for(const q of [...put].sort((a,c)=>c.y-a.y))if(Math.abs(q.x-p.x)<(q.w+w)/2+2&&y<q.y+q.h&&y+h>q.y)y=q.y-h-3;put.push({x:p.x,y,w,h});const t=`translate(${Math.round(p.x-w/2)}px,${Math.round(y)}px)`;if(b.style.transform!==t)b.style.transform=t;});}};}
return {WIDE,TALL,F,place,mass,talk};
});
