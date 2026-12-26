/* 새 사옥 — 가구 색.
   가구마다 상판 · 다리 · 가죽 같은 부분을 나눠 두고 부분별로 색을 고름. 고른 색은 물건의 c 에 '#색,#색' 으로 남음(빈칸은 본디 색).
   같은 재질의 어두운 쪽 · 밝은 쪽은 본디 밝기 차이를 지킨 채 함께 바뀌고, 책 · 컴퓨터 · 켜진 등 · 유리는 그대로 둠 */
'use strict';
/* 종류: '부분 이름 본디색 [같은 부분의 다른 밝기…]|…' */
const PARTS_=(()=>{const W='나무 dcc3a0 b99a72 cdb18a',o={
  'desk2 desk4 desk6 desk8':'상판 fefefe|다리 c9cfd0|칸막이 e3e8e7',solo:'상판 fefefe|다리 c9cfd0|가림판 e9edec',exec:'책상 f2f2ef',aeron:'그물 d9d9d0|테 f3f1e9 efede4 b7b9b1|다리 c6ccce','alu tonet':'가죽 aab3b0|틀 c3caca',stool:'방석 c9a274|다리 8f989a',meet:'상판 f2f2ef|다리 6f7674',table:'상판 e9e6df|다리 6f7674',island:'상판 ffffff|몸통 f2f2ef',
  barcelona:'가죽 e4d9c6|틀 c3caca','lc2 lc3 lc4':'가죽 aab3b0|틀 c3caca 8f989a','puff puffc':'천 ece8de','togo togo2':'천 d8c7ae c9b69a',low:'상판 f2f2ef|받침 b9beba','cork cork2':'코르크 c9a274',bench:'나무 d9b98d c6a377',dogbed:'방석 efe9dc|테두리 d9d2c2',rug:'깔개 ebe5d8',
  'usm2 usm3 usm33 u2 u3':'판 ffffff|섞인 판 dcd3c2|틀 c3caca aab2b2',u1:'판 ffffff|틀 c3caca aab2b2','vitsoe vitsoe2 v2 v3':'선반 eef0ee|서랍 ffffff|기둥 b4bbba cfd5d3',v1:'선반 eef0ee|기둥 b4bbba cfd5d3',v4:'선반 eef0ee|기둥 c3c9c8',/* ~ 는 문을 뺀 안쪽(조금 어두운 같은 색) */montana:'첫째 칸 f4f3ee ~|둘째 칸 cfdad2 ~|셋째 칸 e9ddc9 ~|넷째 칸 b8c6c4 ~',
  aj:'등 aab3b0',ic:'등 c9a96a',paren:'기둥 8f989a|갓 ffffff',mush:'받침 e9d7b8 e9e2d2',post:'기둥 50584f',bowl:'화로 8b8d84 5d5f58','grove grove2 herb':'화분 ffffff',
  coffee:'몸통 fefefe f6f5f1|상판 eae4d8',rack:'틀 dfe3e2 c2cbc9',wc:'도기 fcfbf8 eef0ed',urinal:'도기 fcfbf8 e6ece9 d5dfdc',basin:'도기 fcfbf8 e9efec d3dedb|나무 cfae86 8a6c4d','bed single':'나무 dcc3a0 b99a72|시트 fbfaf6 ffffff|이불 d5ddd0','night desk1 board':W,rail:'나무 dcc3a0|틀 5d5f58',shower:'바닥 f4f3ee|나무 cfae86',cook:'몸통 f1ece0 c9c0ae|상판 dcc3a0',
  spa:'몸통 e4ded1|테 c6a377',booth:'벽 e9dcc3 d6cdbb|커튼 f3eee4 e9e2d5',towel:'나무 d9b98d|수건 fbfaf6 dfe7e0 f1e7d6',fire:'벽돌 e4dfd4|선반 c8bba4',lp:'장 d9b98d 7d6750|스피커 6d5c48',saloon:'몸통 c6a377 a78358|상판 e9dcc3',bottles:'나무 c6a377 b08d63 d9b98d',
  sunbed:'천 faf8f1 e6dcc6|나무 d9b98d',mat:'바탕 f0ebdc|줄 b9c7a4',parasol:'천 f6f1e4|기둥 c6a377',deckt:'나무 d9b98d c6a377','m1 m2 ms mr mh mh2':'상판 fbfaf7|다리 c3c9c8 dfe3e1','mp mp2':'칸막이 dfe6e0',mw:'칸막이 e6ebe5|틀 c3c9c8',
  tvw:'판 f1ede4',tvm:'받침 e3e6e4',proj:'몸통 ffffff',fridge:'몸통 f4f3ee dfe1dc',wboard:'틀 cfd6d4 aab3b0',printer:'몸통 f1f1ec dfe3e1',bins:'몸통 f1f1ec',locker:'문 f8f7f2|몸통 f3f1ea e2dccf c9c3b6|손잡이 c6a377'},T_={};
  for(const[k,v]of Object.entries(o))for(const t of k.split(' '))T_[t]=v.split('|').map(s=>{const w=s.split(' '),H=x=>/^[0-9a-f]{6}$/.test(x),c=w.filter(H).map(x=>'#'+x);if(w.includes('~'))c.push(mixC(c[0],'#6b716d',.3));return{n:w.filter(x=>!H(x)&&x!=='~').join(' '),c}});
  /* 그림으로 된 물건: 그림에서 가장 넓은 바탕색. 그 색감인 곳만 바뀌고 먹선 · 잎 · 검은 부품은 그대로. @ 뒤는 같은 색감으로 볼 넓이(백분율) */
  const card=(n,L)=>{for(const[t,c]of Object.entries(L)){const[a,r]=c.split('@');T_[t]=[{n,c:['#'+a],card:(r||5.5)/100}]}};
  card('화분',{olive:'d3d0c3',bonsai:'d1ccc0',agave2:'cfccbf',big2:'cbc8bc',olive2:'d6cdc0',olive3:'cfc6b5',agave:'d3ccbe',big:'cec4b7',th36:'c8c2b5',th37:'c9c3b6'});
  card('등',{th0:'f3f3f0',th1:'d6dadb',th3:'f1efe8',th4:'c4c9cd',th5:'ebe8dd',th6:'f4f5f1',th7:'eae7dc',th23:'eeeae1'});
  card('바탕',{th8:'dcdddc',th9:'eeefeb',th12:'c0c5ca',th13:'f0f2ef',th14:'dad2c6',th15:'bbbabc',th16:'ccc6bd',th18:'e0dad0',th19:'efebe0@8',th20:'cbcfd3',th21:'ebe6db',th22:'e0e0d6',th24:'d4cfc3@8',th26:'e2d6c4',th28:'ece7dc@8',th31:'d3c3af',th32:'e3ded2',th33:'e9e1cf',th34:'eae4da',th35:'decdb7',th38:'dabd92@11',th39:'dfd8cc',pt3:'f1b6a9@8',pt4:'f6cec2@6.5',pt5:'e9caa7',pt6:'faf1e4@11',pt10:'f0e8d6',pt11:'f1e8d6',pt12:'e5a99b@10',pt13:'f7e5ba',pt14:'f0dfc2@15',pt15:'e7a597@11'});
  return T_})();
const partsIn=t=>PARTS_[t]||[],cutsOf=i=>i.c?i.c.split(','):[],sortOf=i=>i.c?i.t+'|'+i.c:i.t;
/* 손으로 따로 그리는 조각(냉장고 문, 커튼, 캐비닛 문)이 쓸 색 */
const lumOf=c=>c.r*.3+c.g*.59+c.b*.11,toneTo=(v,base,c)=>{const a=new THREE.Color(v),k=lumOf(new THREE.Color(c))/lumOf(new THREE.Color(base));a.r=Math.min(1,a.r*k);a.g=Math.min(1,a.g*k);a.b=Math.min(1,a.b*k);return a};
const hueAt=(i,hex)=>{if(!i?.c)return hex;const L=partsIn(i.t),n=L.findIndex(p=>p.c.includes(hex)),v=cutsOf(i)[n];return v?'#'+toneTo(v,L[n].c[0],hex).getHexString():hex};
/* 한 종류를 고른 색으로 칠한 꼭짓점 색. 같은 색은 한 번만 만듦 */
const HUES=new Map();
function hued(i){const s=shape(i.t);if(!i.c||!s.c.length)return s.c;const key=(F.live?'*':'')+sortOf(i);let C=HUES.get(key);if(C)return C;if(HUES.size>60)HUES.clear();
  const M=new Map(),v=cutsOf(i),K=(r,g,b)=>r+'_'+g+'_'+b;partsIn(i.t).forEach((p,n)=>{if(v[n]&&!p.card)for(const c of p.c){const a=new THREE.Color(c);M.set(K(Math.fround(a.r),Math.fround(a.g),Math.fround(a.b)),toneTo(v[n],p.c[0],c))}});
  C=s.c.slice();let k0='',q0;for(let k=0;k<C.length;k+=3){const k1=K(C[k],C[k+1],C[k+2]);if(k1!==k0){k0=k1;q0=M.get(k1)}if(q0){C[k]=q0.r;C[k+1]=q0.g;C[k+2]=q0.b}}HUES.set(key,C);return C}
/* 그림 물건: [배수 셋, 바탕의 색감 둘, 넓이] */
function cardHue(i){if(!i.c)return;const p=partsIn(i.t)[0],v=cutsOf(i)[0];if(!p?.card||!v)return;const a=new THREE.Color(v),b=new THREE.Color(p.c[0]),s=b.r+b.g+b.b;return[a.r/b.r,a.g/b.g,a.b/b.b,b.r/s,b.g/s,p.card]}

/* ── 고르기 ── 가구를 누르면 단추 옆에 부분마다 지금 색이 뜨고, 누르면 색판이 열림 */
const PALETTE=['#fbfaf6','#ece8de','#d8c7ae','#dcc3a0','#c6a377','#8a6647','#5b463a','#d5d9d7','#9aa3a1','#5f676b','#33383c','#cfdccb','#a3b592','#6f7f52','#3f5c4b','#c3d4de','#8fa9c4','#4f6f8a','#2f3f57','#f0d6b4','#e3b553','#e9b9a5','#c97b5f','#8f3f3a'];
let palN=-1,palAll=false,hueWas=null,hueT=0;
/* 색을 직접 찍는 동그라미. live 는 끄는 동안, end 는 고른 뒤 */
function anyHue(now,live,end){const l=document.createElement('label'),i=document.createElement('input');l.className='any';l.title='다른 색';i.type='color';i.value=/^#[0-9a-f]{6}$/i.test(now)?now:'#ffffff';i.setAttribute('aria-label','다른 색 고르기');i.oninput=()=>live(i.value);i.onchange=()=>end(i.value);l.append(i);return l}
const sameAs=i=>items.filter(o=>o.t===i.t);
function dye(n,v,live){if(!pick)return;const L=palAll?sameAs(pick):[pick],lv=new Set();hueWas??=JSON.stringify(items);for(const i of L){const a=cutsOf(i),b=i.c||'';for(let k=0;k<n;k++)a[k]??='';a[n]=v||'';const s=a.join(',').replace(/,+$/,'');if(s===b)continue;if(s)i.c=s;else delete i.c;lv.add(i.lv)}
  for(const l of lv)furnish(l);if(!live){clearTimeout(hueT);if(hueWas!==JSON.stringify(items)){past.push(hueWas);if(past.length>60)past.shift();save()}hueWas=null;press2();hues()}}
/* 고른 것의 색을 같은 가구에 모두 옮김 */
function dyeAll(){palAll=!palAll;if(palAll&&pick){const b=JSON.stringify(items),lv=new Set();for(const i of sameAs(pick))if((i.c||'')!==(pick.c||'')){if(pick.c)i.c=pick.c;else delete i.c;lv.add(i.lv)}if(lv.size){past.push(b);for(const l of lv)furnish(l);save();press2()}}hues()}
function hues(){const H=$('hues'),P=$('pal'),L=pick?partsIn(pick.t):[];if(palN>=L.length)palN=L.length?0:-1;H.innerHTML='';L.forEach((p,n)=>{const b=document.createElement('button');b.className='hu';b.style.setProperty('--c',cutsOf(pick)[n]||p.c[0]);b.setAttribute('aria-label',p.n+' 색');b.title=p.n+' 색';b.setAttribute('aria-expanded',n===palN);b.onclick=()=>{palN=n===palN?-1:n;hues()};H.append(b)});
  P.hidden=palN<0;if(palN<0)return;const p=L[palN],now=cutsOf(pick)[palN]||'',S_=P.firstElementChild,n=palN,add_=(c,v,label)=>{const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label',label);b.title=label;b.setAttribute('aria-pressed',v===now);b.onclick=()=>dye(n,v);S_.append(b);return b};S_.innerHTML='';
  add_(p.c[0],'',p.n+' 본디 색').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7 5 10l3 3M5 10h8a4 4 0 0 1 0 8h-3"/></svg>';for(const c of PALETTE)add_(c,c,c);
  const own=now&&!PALETTE.includes(now),a=anyHue(now||p.c[0],v=>{clearTimeout(hueT);hueT=setTimeout(()=>dye(n,v,true),90)},v=>dye(n,v));if(own){a.style.background=now;a.classList.add('on')}S_.append(a);
  const B=P.lastElementChild,m=sameAs(pick).length;B.hidden=m<2;B.textContent=`같은 가구 ${m}개 모두`;B.setAttribute('aria-pressed',palAll)}
/* 색판은 단추 위에, 자리가 모자라면 가구 아래에 */
function placePal(x,y,low){const P=$('pal');if(P.hidden)return;const w=P.offsetWidth,h=P.offsetHeight,u=y-h-8;P.style.transform=`translate(${THREE.MathUtils.clamp(x,8,Math.max(8,innerWidth-w-8))|0}px,${(u>=8?u:Math.min(low,innerHeight-pad.b-h-8))|0}px)`}
$('palAll').onclick=dyeAll;
