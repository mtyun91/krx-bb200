/* 캐릭터 — 머리·옷·소품을 조합한 12×14 도트. 편집 상태(로고 5번)나 직원 카드에서 바꿈. 글자가 아니라 정한 목록의 번호만 저장 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanLooks=api;})(globalThis,function(){
'use strict';
const N='............',side=(a,b,s)=>Array.from({length:b-a+1},(_,i)=>[a+i,s]),cap=[[0,'....hhhh....'],[1,'...hhhhhh...'],[2,'..hhhhhhhh..']];
const HAIR={ // h 머리카락. 옷보다 나중에 그려 긴 머리가 어깨를 덮음
 짧은머리:[...cap,[3,'..h......h..']],가르마:[[0,'....hhhhh...'],[1,'..hhhhhhhh..'],[2,'..hh..hhhh..'],[3,'..h.....hh..']],앞머리:[...cap,[3,'..hhhhhhhh..']],투블럭:[[0,'...hhhhhh...'],[1,'..hhhhhhhh..'],[2,'..hhhhhhhh..']],
 스포츠:[[1,'....hhhh....'],[2,'...hhhhhh...']],뾰족머리:[[0,'..h..h..h...'],[1,'..hhhhhhhh..'],[2,'..hhhhhhhh..'],[3,'..h......h..']],곱슬:[[0,'..hh.hh.hh..'],[1,'.hhhhhhhhhh.'],[2,'.hhhhhhhhhh.'],[3,'.hh......hh.'],[4,'.h........h.']],
 단발:[...cap,...side(3,5,'.hh......hh.')],긴머리:[...cap,...side(3,8,'.hh......hh.')],웨이브:[...cap,[3,'.hhh....hhh.'],[4,'.hh......hh.'],[5,'hhh......hhh'],[6,'.hh......hh.'],[7,'hhh......hhh'],[8,'.h........h.']],
 포니테일:[...cap.slice(0,2),[2,'..hhhhhhhhh.'],[3,'..h......hhh'],[4,'..........hh'],[5,'..........hh'],[6,'...........h']],양갈래:[...cap,[3,'hhh......hhh'],...side(4,5,'hh........hh'),[6,'h..........h']],올림머리:[[0,'.....hh.....'],[1,'...hhhhhh...'],[2,'..hhhhhhhh..'],[3,'..h......h..']],민머리:[]};
const OUTFIT={ // t 옷 k 어두운 옷 w 흰색 x 포인트 s 손 d 바지
 셔츠:[],정장:[[7,'..ttwxxwtt..'],[8,'.tttwxxwttt.'],[9,'.stttxxttts.']],넥타이:[[7,'..wwwxxwww..'],[8,'.wwwwxxwwww.'],[9,'.swwwxxwwws.'],[10,'.swwwwwwwws.'],[11,'...tttttt...']],후드티:[[7,'..ttkttktt..'],[8,'.tttkttkttt.'],[10,'.sttkkkktts.']],
 줄무늬:[[8,'.xxxxxxxxxx.'],[10,'.sxxxxxxxxs.']],조끼:[[7,'..wwttttww..'],[8,'.wwwttttwww.'],[9,'.swwttttwws.'],[10,'.swwttttwws.']],가디건:[[7,'..ttwwwwtt..'],[8,'.tttwwwwttt.'],[9,'.sttwwwwtts.'],[10,'.sttwwwwtts.']],리본블라우스:[[7,'..ttxxxxtt..'],[8,'.ttttxxtttt.']],
 목폴라:[[6,'....tttt....']],원피스:[[10,'.s.tttttt.s.'],[11,'..tttttttt..'],[12,'...ss..ss...']],점퍼:[[7,'..ttttkttt..'],[8,'.tttttktttt.'],[9,'.stttktttts.'],[10,'.stttktttts.']],반팔:[[8,'.stttttttts.'],[9,'.s.tttttt.s.'],[10,'.s.tttttt.s.']],멜빵:[[7,'..wtwwwwtw..'],[8,'.wwttttttww.'],[9,'.swttttttws.'],[10,'.swttttttws.'],[11,'...tttttt...']],코트:[[7,'..ttkkkktt..'],[8,'.ttttkktttt.'],[11,'..tttttttt..'],[12,'..ttdt.ddt..'.replace('.ddt','tddt').slice(0,12)]]};
const ITEM={ // x 소품색 e 검정 w 흰색
 없음:['#000',[]],안경:['#7fa8d8',[[4,'..xexxxxex..']]],뿔테안경:['#2b2b2b',[[4,'..xwexxwex..']]],선글라스:['#161616',[[4,'..xxxxxxxx..']]],헤드셋:['#e8e8e8',[[3,'.x........x.'],[4,'.x........x.'],[5,'.x......xx..']]],헤드폰:['#e0484f',[[0,'...xxxxxx...'],[3,'.x........x.'],[4,'.x........x.']]],
 모자:['#46a37f',[[1,'...xxxxxx...'],[2,'..xxxxxxxxx.']]],베레모:['#b8323c',[[0,'..xxxxxxx...'],[1,'.xxxxxxxxx..']]],비니:['#4a6fa5',[[0,'...xxxxxx...'],[1,'..xxxxxxxx..'],[2,'..wwwwwwww..']]],머리핀:['#e6b0c4',[[2,'..xx........']]],꽃핀:['#f2c14e',[[1,'.........x..'],[2,'........xxx.'],[3,'.........x..']]],
 귀걸이:['#e8c35a',[[5,'..x......x..']]],마스크:['#dfe9ee',[[5,'..xxxxxxxx..'],[6,'...xxxxxx...']]],사원증:['#2f7de0',[[7,'....x..x....'],[8,'.....xx.....'],[9,'.....ww.....']]],목도리:['#c8323c',[[6,'...xxxxxx...'],[7,'...xxxxxx...'],[8,'...xx.......']]],수염:['#5a4334',[[6,'...xxxxxx...']]]};
const HAIRC=['#23262b','#3a2a22','#6b3b2e','#8a5a34','#b9783c','#d9b26a','#5b5f66','#a9adb3','#8c3b3b','#4f5fa8','#b56a94','#3f7f6a'],SKIN=['#f4d2b0','#e8b98f','#d09a6c','#a8714a','#7c5136'],TOP=['#1f2329','#3f6fb0','#2f7d62','#a33d3d','#a5662c','#6d5a8c','#4d7a7a','#8a6d2f','#c9ccd1','#d98aa6','#5a6b3c','#e0b040'];
const K=(name,hair,hc,skin,outfit,top,item)=>({name,look:{hair,hc,skin,outfit,top,item}});
const KITS=[K('신입사원','짧은머리',0,1,'셔츠',1,'사원증'),K('본부장','가르마',6,1,'정장',0,'없음'),K('개발자','곱슬',1,1,'후드티',0,'뿔테안경'),K('트레이더','투블럭',0,1,'넥타이',0,'헤드셋'),K('애널리스트','단발',1,0,'가디건',4,'안경'),K('회계사','가르마',1,1,'조끼',8,'안경'),K('디자이너','단발',8,0,'줄무늬',8,'베레모'),K('아나운서','긴머리',1,0,'정장',3,'귀걸이'),
 K('비서','올림머리',2,0,'리본블라우스',5,'머리핀'),K('인턴','포니테일',3,1,'반팔',2,'사원증'),K('팀장','투블럭',6,2,'목폴라',0,'없음'),K('회장','민머리',7,1,'정장',7,'수염'),K('힙스터','스포츠',5,2,'점퍼',10,'선글라스'),K('음악가','웨이브',10,0,'후드티',5,'헤드폰'),K('겨울 출근','짧은머리',3,0,'코트',4,'목도리'),K('등산가','짧은머리',1,3,'점퍼',3,'모자'),
 K('연구원','포니테일',0,1,'가디건',8,'뿔테안경'),K('파견 직원','앞머리',2,3,'셔츠',6,'사원증'),K('봄 소풍','양갈래',4,0,'원피스',9,'꽃핀'),K('바리스타','앞머리',0,1,'멜빵',2,'비니'),K('외신 기자','곱슬',5,0,'코트',7,'안경'),K('요원','스포츠',0,4,'정장',0,'선글라스'),K('보안 담당','스포츠',0,2,'셔츠',0,'모자'),K('감기 조심','단발',0,1,'목폴라',9,'마스크'),
 K('멋쟁이','뾰족머리',9,1,'줄무늬',11,'선글라스'),K('임원','긴머리',7,1,'정장',6,'안경'),K('운동 마니아','투블럭',3,3,'반팔',3,'헤드폰'),K('책벌레','웨이브',2,0,'조끼',10,'뿔테안경')];
const BASE={scout:['짧은머리',3,1,'점퍼',2,'모자'],chart:['짧은머리',0,1,'셔츠',1,'안경'],flow:['단발',4,1,'가디건',4,'헤드셋'],risk:['가르마',6,1,'넥타이',3,'없음'],lead:['투블럭',1,1,'정장',0,'없음'],sec:['올림머리',2,0,'리본블라우스',5,'머리핀'],trade:['투블럭',0,1,'넥타이',7,'헤드셋'],audit:['포니테일',2,1,'조끼',6,'안경'],trend:['웨이브',7,0,'후드티',8,'헤드폰'],boss:['가르마',0,1,'정장',0,'없음']};
const make=a=>({hair:a[0],hc:a[1],skin:a[2],outfit:a[3],top:a[4],item:a[5]}),own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),num=(v,a)=>Number.isInteger(v)&&v>=0&&v<a.length;
const clean=l=>l&&own(HAIR,l.hair)&&own(OUTFIT,l.outfit)&&own(ITEM,l.item)&&num(l.hc,HAIRC)&&num(l.skin,SKIN)&&num(l.top,TOP)?{hair:l.hair,hc:l.hc,skin:l.skin,outfit:l.outfit,top:l.top,item:l.item}:null;
function base(id){if(own(BASE,id))return make(BASE[id]);let k=7;for(const c of String(id))k=(k*31+c.charCodeAt(0))>>>0;return {...KITS[k%KITS.length].look};}
const dark=c=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*.68).toString(16).padStart(2,'0')).join('');
function pixels(l){const g=['....ssss....','....ssss....','...ssssss...','..ssssssss..','..ssesses s..'.replace(' ',''),'..ssssssss..','...ssssss...','..tttttttt..','.tttttttttt.','.stttttttts.','.stttttttts.','...dddddd...','...dd..dd...','...dd..dd...'].map(r=>[...r].slice(0,12));g[0]=[...N];g[4]=[...'..ssessess..'];
 const put=(rows,to)=>{for(const [y,row] of rows)[...row].forEach((c,x)=>{if(c!=='.')g[y][x]=to?to+c:c;});},top=TOP[l.top],[ic,item]=ITEM[l.item];put(OUTFIT[l.outfit]);put(HAIR[l.hair]);put(item,'i');
 const color={h:HAIRC[l.hc],s:SKIN[l.skin],e:'#1b1b1b',t:top,k:dark(top),d:'#2c2f36',w:'#f7f7f7',x:l.top===3?'#e8c35a':'#c8323c',ix:ic,ie:'#1b1b1b',iw:'#f7f7f7'},out=[];g.forEach((r,y)=>r.forEach((c,x)=>{if(color[c])out.push([x,y,color[c]]);}));return out;}
const svg=l=>`<svg class="sprite" viewBox="0 0 12 14" shape-rendering="crispEdges" aria-hidden="true">${pixels(l).map(([x,y,c])=>`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`).join('')}</svg>`;
const KEY='partisan.looks';
// 고르는 창과 저장. h: {name(id), changed(), notify}
function create(h){let saved={};const cache={},load=()=>{let d={};try{d=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(_){}saved=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,clean(v)]).filter(([,v])=>v));for(const k in cache)delete cache[k];};load();
 const get=id=>saved[id]||base(id),draw=id=>cache[id]??=pixels(get(id)),save=(id,l)=>{if(l)saved[id]=l;else delete saved[id];delete cache[id];try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(_){h.notify('저장 공간이 부족합니다');}h.changed();};
 const $=i=>document.getElementById(i),PART=[['머리 모양','hair',Object.keys(HAIR)],['머리 색','hc',HAIRC],['피부','skin',SKIN],['옷','outfit',Object.keys(OUTFIT)],['옷 색','top',TOP],['소품','item',Object.keys(ITEM)]];let id='',l=null;
 function paint(){$('lookPreview').innerHTML=svg(l);$('lookKits').innerHTML=KITS.map((k,i)=>`<button type="button" class="look-kit ${JSON.stringify(k.look)===JSON.stringify(l)?'active':''}" data-kit="${i}">${svg(k.look)}<small>${k.name}</small></button>`).join('');
  $('lookParts').innerHTML=PART.map(([t,k,a])=>`<div><h3>${t}</h3><p>${a.map((v,i)=>v[0]==='#'?`<button type="button" class="look-color ${l[k]===i?'active':''}" data-part="${k}" data-v="${i}" style="background:${v}" aria-label="${t} ${i+1}"></button>`:`<button type="button" class="button ${l[k]===v?'primary':''}" data-part="${k}" data-v="${v}">${v}</button>`).join('')}</p></div>`).join('');}
 $('lookKits').addEventListener('click',e=>{const b=e.target.closest('[data-kit]');if(b){l={...KITS[+b.dataset.kit].look};paint();}});
 $('lookParts').addEventListener('click',e=>{const b=e.target.closest('[data-part]');if(b){const k=b.dataset.part;l=clean({...l,[k]:['hc','skin','top'].includes(k)?+b.dataset.v:b.dataset.v})||l;paint();}});
 $('lookRandom').addEventListener('click',()=>{const r=a=>Math.floor(Math.random()*a.length),p=o=>Object.keys(o)[r(Object.keys(o))];l={hair:p(HAIR),hc:r(HAIRC),skin:r(SKIN),outfit:p(OUTFIT),top:r(TOP),item:p(ITEM)};paint();});
 $('lookReset').addEventListener('click',()=>{save(id,null);$('lookDialog').close();});$('lookSave').addEventListener('click',()=>{save(id,l);$('lookDialog').close();});
 return {pixels:draw,sprite:id=>svg(get(id)),reload(){load();h.changed();},open(who){id=who;l={...get(id)};$('lookTitle').textContent=`${h.name(id)} · 캐릭터`;paint();if(!$('lookDialog').open)$('lookDialog').showModal();}};}
return {KEY,HAIR,OUTFIT,ITEM,KITS,BASE,clean,base,pixels,svg,create};
});
