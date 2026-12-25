/* 새 사옥 — 이어 붙이는 가구와 화면.
   탁자는 1.6m, 선반은 0.9m · 0.76m 칸이라 옆으로 · 등을 맞대어 이어짐(끌면 가까운 칸에 붙음). 탁상 칸막이와 컴퓨터는 탁자 위에 따로 얹음.
   화면(tv)은 회의가 열리면 켜짐(spots.js). 프로젝터는 앞쪽 벽을 찾아 비춤 */
'use strict';
GROUPS.push('이어 붙이는 가구','화면','벽 · 바닥');const G_MINE=8,G_MOD=9,G_TV=10,G_SKIN=11,SHELF=[0,G_MOD,1,2,G_TV,3,5,G_SKIN,6,7,4,G_MINE];
{const TOPC='#fbfaf7',AL='#c3c9c8',legs=(o,w,d,h)=>{for(const s of[-1,1])for(const e of[-1,1])o.rod(s*(w/2-.07),0,e*(d/2-.07),s*(w/2-.07),h,e*(d/2-.07),.019,AL)};
const table=(w,d,h=.74,f)=>b=>{const o=at(b,0,0,0);o.box(w,.035,d,0,h-.035,0,TOPC);o.box(w-.16,.05,d-.16,0,h-.085,0,'#dfe3e1',0);legs(o,w,d,h-.04);f?.(o,b)};
def('m1','한 사람 탁자',G_MOD,1.6,.8,.75,table(1.6,.8),{desk:1,D:.8,bare:1,mod:1,hi:.74});
def('m2','마주 앉는 탁자',G_MOD,1.6,1.6,.75,table(1.6,1.6),{desk:1,two:1,D:1.6,bare:1,mod:1,hi:.74});
def('ms','짧은 칸',G_MOD,.8,.8,.75,table(.8,.8),{mod:1,hi:.74});
def('mr','둥근 끝 칸',G_MOD,.8,1.6,.75,b=>{const o=at(b,0,0,0);b.add(new THREE.CylinderGeometry(.8,.8,.035,30,1,false,0,Math.PI),new THREE.Matrix4().setPosition(-.4,.7225,0),TOPC,40);for(const e of[-1,1])o.rod(-.33,0,e*.6,-.33,.7,e*.6,.019,AL);o.rod(.22,0,0,.22,.7,0,.019,AL)},{mod:1,hi:.74});
/* 서서 쓰는 높이 1.06m. 노트북이 놓여 있어 서서 일함 */
const lap=(o,x,z,h,f)=>{o.box(.33,.014,.23,x,h,z,'#d9dedd');o.box(.29,.003,.1,x,h+.014,z-f*.03,'#f7f7f4',0,0,0);o.box(.33,.22,.012,x,h+.01,z-f*.125,'#d9dedd');o.box(.3,.18,.003,x,h+.03,z-f*.118,'@#f4f3ea',0,0,0)};
def('mh','서서 쓰는 탁자',G_MOD,1.6,.8,1.08,table(1.6,.8,1.06,o=>{lap(o,-.35,.2,1.06,1);for(const s of[-1,1])o.rod(s*.73,.22,-.33,s*.73,.22,.33,.013,AL)}),{mod:1,hi:1.06,laps:[[-.35,.2,1]],stand:[{x:-.35,z:.62,a:Math.PI}]});
def('mh2','서서 마주 쓰는 탁자',G_MOD,1.6,1,1.08,table(1.6,1,1.06,o=>{lap(o,-.4,.3,1.06,1);lap(o,.4,-.3,1.06,-1);for(const s of[-1,1])o.rod(s*.73,.22,-.43,s*.73,.22,.43,.013,AL)}),{mod:1,hi:1.06,laps:[[-.4,.3,1],[.4,-.3,-1]],stand:[{x:-.4,z:.72,a:Math.PI},{x:.4,z:-.72,a:0}]});
def('mp','탁상 칸막이',G_MOD,1.6,.05,.4,b=>{const o=at(b,0,0,0);o.box(1.56,.36,.022,0,.02,0,'#dfe6e0');for(const s of[-1,1])o.box(.06,.02,.05,s*.6,0,0,AL)},{top:1,line:1});
def('mp2','짧은 탁상 칸막이',G_MOD,.8,.05,.4,b=>{const o=at(b,0,0,0);o.box(.76,.36,.022,0,.02,0,'#dfe6e0');for(const s of[-1,1])o.box(.06,.02,.05,s*.28,0,0,AL)},{top:1,line:1});
def('mw','세우는 칸막이',G_MOD,1.6,.3,1.4,b=>{const o=at(b,0,0,0);o.box(1.58,1.24,.035,0,.14,0,'#e6ebe5');for(const s of[-1,1]){o.rod(s*.78,0,0,s*.78,1.39,0,.016,AL);o.box(.04,.02,.3,s*.78,0,0,AL)}},{mod:1});
def('pc','컴퓨터 한 벌',G_MOD,.8,.6,.56,b=>{F.imac(b,0,0,-.16,0);F.keys(b,0,0,.21,0)},{top:1,pc:1});
/* 비초에 606 한 칸씩. 기둥을 나눠 쓰며 옆으로 이어짐 */
const post=(o,h=2.7)=>{for(const s of[-1,1])o.box(.03,h,.045,s*.45,0,-.16,'#b4bbba')},shelf=(o,y,books,d=.3)=>{o.box(.87,.02,d,0,y,-.16+d/2+.02,'#eef0ee');for(const s of[-1,1])o.box(.01,.09,d,s*.43,y,-.16+d/2+.02,'#cfd5d3',0,0,0);for(let k=0;k<(books||0);k++)o.box(.034+(k*7%4)*.008,.2+(k*5%4)*.028,.19,-.37+k*.056,y+.02,-.03,['#d8d2c4','#c4ccc8','#a9b3ae','#e6e4dc','#c9b89f'][(k*3+books)%5],0,0,0)},box_=(o,y,h,n=1)=>{for(let i=0;i<n;i++){o.box(.87,h/n-.008,.36,0,y+i*h/n,.02,WHITE);o.box(.12,.012,.012,0,y+(i+1)*h/n-.05,.207,'#9aa3a1',0,0,0)}};
const tr=(id,n,f,o={})=>def(id,n,G_MOD,.9,.42,2.7,b=>{const q=at(b,0,0,0);post(q);f(q,b)},{mod:1,read:1,...o});
tr('v1','비초에 책 칸',o=>[.3,.68,1.06,1.44,1.82,2.2].forEach((y,k)=>shelf(o,y,[12,9,0,11,7,4][k])));
tr('v2','비초에 서랍 칸',o=>{box_(o,.2,.54,3);shelf(o,1.06,0);shelf(o,1.44,10);shelf(o,1.82,6);shelf(o,2.2,0)});
tr('v3','비초에 문 달린 칸',o=>{box_(o,.2,.36);shelf(o,.82,8);box_(o,1.2,.36);shelf(o,1.82,11);shelf(o,2.2,5)});
def('v4','양쪽에서 쓰는 선반',G_MOD,.9,.42,1.52,b=>{const o=at(b,0,0,0);for(const s of[-1,1])for(const e of[-1,1])o.rod(s*.44,0,e*.18,s*.44,1.5,e*.18,.012,AL);[.12,.5,.88,1.26].forEach((y,j)=>{o.box(.88,.02,.4,0,y,0,'#eef0ee');for(const e of[-1,1])for(let k=0;k<(j===3?0:9);k++)o.box(.04,.2+(k*5+j)%4*.028,.17,e*(-.36+k*.062),y+.02,e*.1,['#d8d2c4','#c4ccc8','#a9b3ae','#e6e4dc','#c9b89f'][(k+j)%5],0,0,0)})},{mod:1,read:1,hi:1.28});
for(const n of[1,2,3])def('u'+n,`USM 할러 한 칸 ${n}단`,G_MOD,.76,.4,.08+n*.35,b=>F.haller(b,0,0,0,0,1,n),{mod:1,hi:.07+n*.35});
/* 화면. tv=[너비, 높이, 가운데 높이, 앞으로] */
T.screen.g=G_TV;T.screen.tv=[2.5,1.406,1.36,.046];
def('tvw','벽걸이 화면',G_TV,1.9,.14,2.2,b=>{const o=at(b,0,0,0);o.box(1.9,2.2,.05,0,0,-.045,'#f1ede4');o.box(1.72,.98,.05,0,.98,.005,'#2f3432')},{tv:[1.66,.934,1.47,.034],wall:1});
def('tvm','이동식 화면',G_TV,1.4,.6,1.75,b=>{const o=at(b,0,0,0),c='#e3e6e4';o.box(1.4,.82,.05,0,.93,.02,'#2f3432');o.box(.09,1.3,.05,0,.1,-.04,c);for(const s of[-1,1]){o.box(.05,.04,.58,s*.38,.05,0,c);for(const e of[-1,1])o.ball(.035,.035,.035,s*.38,.035,e*.26,'#8d9693')}o.box(.76,.04,.05,0,.06,0,c);o.box(.5,.02,.24,0,.7,.06,c)},{tv:[1.34,.754,1.34,.05]});
def('proj','벽에 쏘는 프로젝터',G_TV,.3,.26,.15,b=>{const o=at(b,0,0,0);o.pad(.28,.11,.24,0,.015,0,WHITE,0,0,.03);o.tube(.03,.04,0,.05,.11,'#4a5150');o.box(.1,.01,.05,-.04,.125,-.04,'#c3c9c8',0,0,0)},{top:1,tv:'벽'});
def('fridge','냉장고',5,.7,.68,1.86,b=>{const o=at(b,0,0,0),C='#f4f3ee';for(const s of[-1,1])o.box(.05,1.8,.6,s*.325,.03,-.03,C);o.box(.7,.06,.6,0,1.8,-.03,C);o.box(.7,.08,.6,0,0,-.03,'#dfe1dc');o.box(.6,1.74,.05,0,.07,-.3,'#e8f0ee');for(let j=0;j<4;j++){o.box(.6,.015,.46,0,.3+j*.38,-.06,'#d6e2e0');for(let i=0;i<5;i++)(i+j)%4&&o.tube(.036,.15+(i%3)*.04,-.22+i*.11,.315+j*.38,.05-(i%2)*.1,['#d9a95c','#a9c3a0','#e6dcc6','#c97b5f','#9fb9c4'][(i+j*2)%5])}},{});
}
/* 벽 앞면들(평면도 좌표): [x, z, 바깥 방향 각도, 길이, 높이]. 진짜 벽만, 유리는 뺌 */
const wallF={0:[],1:[],2:[]};
function facesOf(lv){return wallF[lv]||[]}
/* 화면 앞 벽까지의 거리와 그 벽 */
function castWall(lv,x,z,a,max=6.5){const dx=Math.sin(a),dz=Math.cos(a);let b=null;for(const f of facesOf(lv)){const n=[Math.sin(f[2]),Math.cos(f[2])],k=dx*n[0]+dz*n[1];if(k>-.7)continue;const t=((f[0]-x)*n[0]+(f[1]-z)*n[1])/k;if(t<.8||t>max)continue;const s=(x+dx*t-f[0])*n[1]-(z+dz*t-f[1])*n[0];if(Math.abs(s)>f[3]/2)continue;if(!b||t<b.t)b={t,f,s,x:x+dx*t,z:z+dz*t}}return b}
/* 끌 때 가까운 칸에 맞추기: 옆으로, 앞뒤로, 등을 맞대어 */
function snapTo(i,skip){const d=T[i.t];if(d.wall){let b=null,bd=.45;for(const f of facesOf(i.lv)){const n=[Math.sin(f[2]),Math.cos(f[2])],e=(i.x-f[0])*n[0]+(i.z-f[1])*n[1],s=(i.x-f[0])*n[1]-(i.z-f[1])*n[0];if(Math.abs(e)<bd&&Math.abs(s)<f[3]/2-.2){bd=Math.abs(e);b={x:f[0]+n[0]*(d.d/2+.012)+n[1]*s,z:f[1]+n[1]*(d.d/2+.012)-n[0]*s,a:f[2]}}}return b}
  if(!d.mod&&!d.line)return null;let b=null,bd=.2;for(const o of items){if(o===i||o.lv!==i.lv||skip.has(o.id)||!T[o.t].mod)continue;const D=T[o.t],q=((i.a-o.a)/(Math.PI/2)),r=Math.round(q);if(Math.abs(q-r)>.02)continue;const w=r%2?d.d:d.w,h=r%2?d.w:d.d,c=Math.cos(o.a),s=Math.sin(o.a),ux=i.x-o.x,uz=i.z-o.z,x=ux*c-uz*s,z=ux*s+uz*c,try_=(px,pz)=>{const e=Math.hypot(px-x,pz-z);if(e<bd){bd=e;b={x:o.x+px*c+pz*s,z:o.z-px*s+pz*c,a:i.a}}};
    if(d.line){for(const px of[0,-D.w/2+w/2,D.w/2-w/2])for(const pz of[0,-D.d/2+h/2,D.d/2-h/2])try_(px,pz);continue}
    const X_=(D.w+w)/2,Z_=(D.d+h)/2;for(const e of[-1,1]){for(const pz of[0,(D.d-h)/2,-(D.d-h)/2])try_(e*X_,pz);for(const px of[0,(D.w-w)/2,-(D.w-w)/2])try_(px,e*Z_)}}return b}
/* 2.94: 화면 셋, 서서 쓰는 탁자, 냉장고를 처음 자리에. 이미 다른 물건이 있으면 두지 않음 */
const NEW4=[['fridge',8.95,.66,0],['tvw',13.665,2.75,-90],['tvm',8.0,10.5,0],['proj',2.72,3.42,180],['mh2',11,21.2,0]];
