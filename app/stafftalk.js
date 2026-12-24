/* 직원에게 말로 시키기 — 누구에게 한 말인지, 무엇을 시켰는지, 어느 종목인지 읽음. 주문은 하지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanStaffTalk=api;})(globalThis,function(){
'use strict';
const CALL='(?:씨|님|아|야|이|주임|대리|과장|차장|부장|팀장|본부장)',RANK=/^(주임|대리|과장|차장|부장|본부장)(님|씨)?$/,TITLE={투자전략부장:'value',리서치부장:'value',애널리스트:'value',종목발굴부차장:'hunt',퀀트분석부차장:'hunt',퀀트분석부주임:'past',과거시장담당:'past',글로벌시장부대리:'scout',글로벌시장부주임:'trend',글로벌시장부:'scout',해외부:'scout',영어선생:'scout',퀀트분석부과장:'chart',부장:'risk',리스크부장:'risk',차장:'audit',종목발굴부:'hunt',퀀트분석부:'chart',투자전략부:'flow',리서치부:'flow',기술분석부:'chart',퀀트부:'chart',기술분석부차장:'hunt',전략부:'flow',주임:'trend',유튜브담당:'trend',운용부:'lead',리스크관리부:'risk',매매부:'trade',성과평가부:'audit',IT부:'tester',아이티부:'tester',비서실:'sec',본부장:'lead',운용본부장:'lead',팀장:'risk',리스크팀장:'risk',리스크관리부장:'risk',과장:'chart',비서:'sec'};
const jamo=s=>[...s.normalize('NFD')];
function far(a,b){a=jamo(a);b=jamo(b);let row=b.map((_,i)=>i+1);row.unshift(0);for(let i=1;i<=a.length;i++){let prev=row[0];row[0]=i;for(let j=1;j<=b.length;j++){const t=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=t;}}return row[b.length];}
// 부른 직원. 받아쓰기가 비슷한 소리로 적은 이름(태오 → 태호)은 부르는 말이 붙었을 때만 알아들음. team:[{id,name}]
function who(text,people){
 // 성을 붙인 이름은 이름만 불러도 알아들음
 const team=people.flatMap(m=>[m,...(m.name.length===3?[{...m,name:m.name.slice(1)}]:[])]),kin=s=>{const a=people.filter(m=>m.name.length===3&&m.name[0]===s);return a.length===1?a[0]:null;};
 const words=String(text).trim().split(/\s+/);
 for(let i=0;i<Math.min(3,words.length);i++){const w=words[i].replace(/[,.!?~]+$/,''),next=(words[i+1]||'').replace(/[,.!?~]+$/,''),spaced=new RegExp(`^${CALL}님?$`).test(next)&&next!=='이';
  const rest=n=>[...words.slice(0,i),...words.slice(i+1+(n?1:0))].join(' ').replace(/^[,\s]+/,'');
  const own=team.find(m=>w===m.name||w.startsWith(m.name)&&new RegExp(`^${CALL}{1,2}님?$`).test(w.slice(m.name.length)));if(own)return {id:own.id,rest:rest(spaced)};
  const near=team.map(m=>{const head=w.slice(0,m.name.length),tail=w.slice(m.name.length);return {id:m.id,ok:m.name.length>1&&head.length===m.name.length&&(tail?new RegExp(`^${CALL}{1,2}님?$`).test(tail):spaced),d:far(head,m.name)};}).filter(x=>x.ok&&x.d===1);if(new Set(near.map(x=>x.id)).size===1)return {id:near[0].id,rest:rest(spaced)};
  // 김 대리님, 김대리님
  const split=RANK.test(next)&&w.length===1,kinOf=split?kin(w):w.length>2&&RANK.test(w.slice(1))&&!TITLE[w.replace(/(님|씨)$/,'')]?kin(w[0]):null;if(kinOf)return {id:kinOf.id,rest:rest(split)};
  const t=TITLE[w.replace(/(님|야|씨)$/,'')];if(t)return {id:t,rest:rest(false)};}
 return {id:'',rest:String(text).trim()};}
// 말로 부른 이름은 글자가 달라도 소리가 같으면 같은 종목. 삼성E&A = 삼성 이앤에이 = 삼성 이엔에이 = 삼성 ENA
const NAME={a:'에이',b:'비',c:'씨',d:'디',e:'이',f:'에프',g:'지',h:'에이치',i:'아이',j:'제이',k:'케이',l:'엘',m:'엠',n:'엔',o:'오',p:'피',q:'큐',r:'알',s:'에스',t:'티',u:'유',v:'브이',w:'더블유',x:'엑스',y:'와이',z:'제트'};
const SAME=[[/naver/g,'네이버'],[/posco/g,'포스코'],[/s-?oil/g,'에쓰오일'],[/삼성(엔지니어링|이에나|이애나|에나)/g,'삼성e&a'],[/(?:\band\b|&)/g,'n']],SAY=[[/앤드|엔드|앤/g,'엔'],[/에취|에이취/g,'에이치'],[/에쓰/g,'에스'],[/쥐/g,'지'],[/애이/g,'에이']];
const flat=s=>String(s).toLowerCase().replace(/[\s·.,!?&-]/g,'');
function sound(s){s=String(s).toLowerCase().replace(/삼성\s+(?=엔지니어링|이에나|이애나|에나)/g,'삼성');for(const [a,b] of SAME)s=s.replace(a,b);s=s.replace(/[\s·.,!?-]/g,'').replace(/[a-z]/g,c=>NAME[c]);for(const [a,b] of SAY)s=s.replace(a,b);return s;}
const JOSA=/^(은|는|이|가|을|를|의|도|에|로|으로|이랑|랑|하고|와|과|만|에서|부터|요|야|이야|차트|회의|주가|종목|뉴스)*$/;
// 말 속의 종목. 짧은 이름은 낱말이 맞을 때만, 긴 이름이 먼저
function stock(text,items){const code=String(text).match(/(?:^|\s)(\d{6})(?=\D|$)/)?.[1];if(code&&items.some(x=>x.code===code))return code;
 const all=sound(text),words=String(text).split(/\s+/).map(sound);let best=null,len=1;
 for(const x of items){const size=flat(x.name).length;if(size<=len)continue;const n=sound(x.name);if(words.some(w=>w.startsWith(n)&&JOSA.test(w.slice(n.length)))||(size>=4||x.name.includes('&'))&&all.includes(n)){best=x.code;len=size;}}
 return best;}
// 바로 할 수 있는 일. 나머지는 ask(직원이 답함)
function intent(text,has=false){const t=String(text).replace(/\s+/g,' ').trim(),off=/(멈|중단|그만|꺼|끄|끝내)/.test(t),asks=/(결과|기록|어땠|어떻게|어때|왜|언제|했어|했나|할까|될까|\?)/.test(t);
 if(/((매수|매도|주문|정정|취소)\s*(해|넣어|걸어)|(^|\s)(사|팔아))\s*(줘|주세요|라|줘요)?[.!]?$/.test(t))return 'order';
 if(/^(앞으로|다음부터|이제부터|항상|매번|꼭)/.test(t)&&!asks)return 'note';
 if(/자동\s*검토/.test(t)&&!asks&&(off||/(켜|시작|해)/.test(t)))return off?'autoOff':'autoOn';
 if(!has&&/(괜찮은|쓸\s*만한|좋은)\s*(거|것|게|종목)|검토\s*(결과|한\s*(거|것|종목))/.test(t))return 'good';
 if(/(장중|직원)\s*보고/.test(t)&&!asks&&(off||/(켜|시작|해)/.test(t)))return off?'patrolOff':'patrolOn';
 if(/상시\s*근무/.test(t)&&!asks)return off?'dutyOff':/(켜|시작|해)/.test(t)?'dutyOn':'ask';
 if(!has&&!asks&&!off&&(/(브리핑|전체\s*회의|미국\s*(증시|시장|장).{0,8}(정리|분석|회의|보고))/.test(t)||/장\s*(시작\s*)?(전|마감|끝)[^.]{0,8}(회의|정리)/.test(t)))return 'brief';
 if(/회의/.test(t)&&!asks){if(off)return 'stop';if(/(해|열|시작|하자|소집|돌려|진행)/.test(t)&&!/(알려|보고|요약|정리)/.test(t))return 'meet';}
 if(/차트/.test(t)&&/(보여|열어|띄워|틀어)/.test(t))return 'chart';
 if(!has&&/(검색|스캔|발굴)/.test(t)&&!asks){if(off)return 'scanOff';if(/(시작|켜|해|돌려)/.test(t))return 'scanOn';}
 if(!has&&/(찾은|포착|새로 찾|종목.{0,4}찾|찾아)/.test(t))return 'found';
 if(!has&&/(보고해|보고 좀|보고 해|현황|지금 뭐|뭐 ?하고|뭐 ?해)/.test(t))return 'report';
 return 'ask';}
return {who,stock,intent,sound};
});
