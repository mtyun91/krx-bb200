/* 새 사옥 — 보내 준 사진을 우리 그림체 물건으로: 배경 지우기 → 면을 고르게 → 명암 단순하게 → 먹선. 사진은 이 기기 안에서만 다룸 */
'use strict';
function cutOut(px,w,h){
  const n=w*h,m=new Uint8Array(n).fill(1);let clear=0;for(let i=0;i<n;i++)if(px[i*4+3]<110)clear++;
  if(clear>n*.02){for(let i=0;i<n;i++)m[i]=px[i*4+3]>=110?1:0}
  else{ /* 가장자리에서 번져 들어가며 배경을 지움 */
    const Q=[],bg=new Float32Array(n*3),L=(i,j)=>{const a=i*4,b=j*4;return Math.abs(px[a]-px[b])*.3+Math.abs(px[a+1]-px[b+1])*.59+Math.abs(px[a+2]-px[b+2])*.3},seed=i=>{if(!m[i])return;m[i]=0;for(let k=0;k<3;k++)bg[i*3+k]=px[i*4+k];Q.push(i)};
    for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x)}for(let y=0;y<h;y++){seed(y*w);seed(y*w+w-1)}
    for(let q=0;q<Q.length;q++){const i=Q[q],x=i%w,y=i/w|0;for(const[u,v]of[[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(u<0||v<0||u>=w||v>=h)continue;const j=v*w+u;if(!m[j])continue;const far=Math.abs(px[j*4]-bg[i*3])*.3+Math.abs(px[j*4+1]-bg[i*3+1])*.59+Math.abs(px[j*4+2]-bg[i*3+2])*.3;if(L(i,j)<9&&far<34){m[j]=0;for(let k=0;k<3;k++)bg[j*3+k]=bg[i*3+k]*.985+px[j*4+k]*.015;Q.push(j)}}}
    for(let r=0;r<2;r++){const c=m.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(c[i]&&(!c[i-1]||!c[i+1]||!c[i-w]||!c[i+w]))m[i]=0}}
  }
  /* 가장 큰 덩어리와 그에 버금가는 것만 */
  const id=new Int32Array(n),S=[0];for(let s=0;s<n;s++)if(m[s]&&!id[s]){const k=S.length,q=[s];id[s]=k;for(let a=0;a<q.length;a++){const i=q[a],x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&m[j]&&!id[j]){id[j]=k;q.push(j)}}S.push(q.length)}
  const top=Math.max(...S);let c=0;for(let i=0;i<n;i++){m[i]=id[i]&&S[id[i]]>=top*.12?1:0;c+=m[i]}
  if(c<n*.02)m.fill(1);return m;
}
/* 붓칠처럼 고르게: 네 귀퉁이 가운데 가장 고른 쪽의 평균 */
function flatten(px,m,w,h,r){const o=new Float32Array(w*h*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!m[i])continue;let bv=1e9,B=null;for(const[a,b]of[[-r,-r],[0,-r],[-r,0],[0,0]]){let R=0,G=0,U=0,s=0,s2=0,c=0;for(let v=Math.max(0,y+b);v<=Math.min(h-1,y+b+r);v++)for(let u=Math.max(0,x+a);u<=Math.min(w-1,x+a+r);u++){const j=v*w+u;if(!m[j])continue;const p=j*4,l=px[p]*.3+px[p+1]*.59+px[p+2]*.11;R+=px[p];G+=px[p+1];U+=px[p+2];s+=l;s2+=l*l;c++}if(!c)continue;const V_=s2/c-(s/c)**2;if(V_<bv){bv=V_;B=[R/c,G/c,U/c]}}o.set(B||[0,0,0],i*3)}return o}
function inkArt(img){
  const k=Math.min(1,400/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(8,Math.round(img.naturalWidth*k)),h=Math.max(8,Math.round(img.naturalHeight*k)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(img,0,0,w,h);const D=g.getImageData(0,0,w,h),px=D.data,m=cutOut(px,w,h);
  let o=flatten(px,m,w,h,4);{const q=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){q[i*4]=o[i*3];q[i*4+1]=o[i*3+1];q[i*4+2]=o[i*3+2]}o=flatten(q,m,w,h,3)}
  const lum=new Float32Array(w*h);let lo=255,hi=0;for(let i=0;i<w*h;i++)if(m[i]){lum[i]=o[i*3]*.3+o[i*3+1]*.59+o[i*3+2]*.11;lo=Math.min(lo,lum[i]);hi=Math.max(hi,lum[i])}
  const span=Math.max(40,hi-lo),P=2,W=w+P*2,H=h+P*2,A=new Uint8ClampedArray(W*H*4),at=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&m[y*w+x];
  for(let y=-P;y<h+P;y++)for(let x=-P;x<w+P;x++){const p=((y+P)*W+x+P)*4,i=y*w+x;
    if(!at(x,y)){let d=9;for(let b=-2;b<3;b++)for(let a=-2;a<3;a++)if(at(x+a,y+b))d=Math.min(d,Math.hypot(a,b));if(d<=2){A[p]=77;A[p+1]=73;A[p+2]=68;A[p+3]=d<=1.5?255:150}continue}
    const l=lum[i],t=(l-lo)/span,n=5,s=Math.floor(t*n+.5)/n,u=t+(s-t)*.72,L2=(66+u*182)*.62+l*.38,f=L2/Math.max(l,14),mean=L2;let e=0;if(at(x-1,y)&&at(x+1,y)&&at(x,y-1)&&at(x,y+1)){const gx=lum[i+1]-lum[i-1],gy=lum[i+w]-lum[i-w];e=Math.max(0,Math.min(1,(Math.hypot(gx,gy)-20)/26))*.78}
    for(let q=0;q<3;q++){let v=o[i*3+q]*f;v=mean+(v-mean)*.86;v=v*.95+12;A[p+q]=v+([77,73,68][q]-v)*e}A[p+3]=255}
  let x0=W,x1=0,y0=H,y1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(A[(y*W+x)*4+3]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  c.width=W;c.height=H;g.putImageData(new ImageData(A,W,H),0,0);const z=document.createElement('canvas'),zw=x1-x0+1,zh=y1-y0+1;z.width=zw;z.height=zh;z.getContext('2d').drawImage(c,-x0,-y0);return{img:z.toDataURL('image/webp',.86),r:zw/zh};
}
let made=null;
function photoPick(){$('pick').value='';$('pick').click()}
async function photoIn(file){if(!file||!file.type.startsWith('image/'))return note('그림 파일을 골라 주세요');note('그림체로 바꾸는 중');await new Promise(r=>setTimeout(r,40));const u=URL.createObjectURL(file),i=new Image();i.src=u;try{await i.decode();made=inkArt(i)}catch{note('읽을 수 없는 그림입니다');return}finally{URL.revokeObjectURL(u)}
  $('phImg').src=made.img;$('phName').value='';$('phH').value=made.r>1.6?70:110;$('phLamp').checked=false;phSize();$('photo').hidden=false;$('phName').focus()}
function phSize(){const h=+$('phH').value;$('phOut').textContent=`높이 ${h}cm · 너비 ${Math.round(h*made.r)}cm`}
function photoAdd(){const h=+$('phH').value/100,w=Math.max(.2,h*made.r),m={id:Date.now().toString(36),n:$('phName').value.trim().slice(0,16)||'내 물건 '+(mine.length+1),img:made.img,r:made.r,w:+w.toFixed(2),d:+Math.min(1.1,Math.max(.25,w*.75)).toFixed(2),h:+h.toFixed(2),lamp:$('phLamp').checked};
  mine.push(m);if(store.set('mine',mine)===false){mine.pop();return note('이 기기의 저장 자리가 모자랍니다. 안 쓰는 물건을 지워 주세요')}
  defMine(m);outward('mine');$('photo').hidden=true;grp=GROUPS.length-1;shop();load(m.img,()=>add('my'+m.id))}
function photoDrop(id){const k='my'+id;mine=mine.filter(m=>m.id!==id);store.set('mine',mine);items=items.filter(i=>i.t!==k);delete T[k];delete itemPic[k];choose(null);save();done();outward('mine');shop()}
$('pick').onchange=e=>photoIn(e.target.files[0]);$('phH').oninput=phSize;$('phOk').onclick=photoAdd;$('phNo').onclick=()=>{$('photo').hidden=true};$('photo').onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')$('photo').hidden=true};
addEventListener('dragover',e=>{if(mode==='items')e.preventDefault()});addEventListener('drop',e=>{if(mode!=='items')return;e.preventDefault();photoIn(e.dataTransfer.files[0])});
addEventListener('paste',e=>{const f=mode==='items'&&[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));if(f)photoIn(f)});
