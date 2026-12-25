"""사람 몸의 바탕 그물 app/hq/flesh.js 를 만듦. 화면을 켤 때는 쓰지 않고, 체형을 다시 뜰 때만 돌림.
바탕 자료는 MakeHuman · MPFB2 기본 몸(CC0 1.0). PyPI 의 anny 0.1.0 꾸러미(anny-0.1.0.whl,
sha256 c27a729f79917a6264121aa1f7054577f05ce219c356aa1c51df5b708adcc7b2)에 든 anny/data/mpfb2 폴더만 씀.
받은 자료는 저장소에 넣지 않음(work/ 는 git 이 보지 않음).

  python3 -I tools/build_body.py              work/mh/anny/data/mpfb2 를 읽어 app/hq/flesh.js 를 씀
  MH=자료폴더 OUT=결과파일 python3 -I tools/build_body.py
"""
import base64,gzip,heapq,json,os,time
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parent.parent
D=os.environ.get('MH',str(ROOT/'work/mh/anny/data/mpfb2')).rstrip('/')+'/'
OUT=Path(os.environ.get('OUT',ROOT/'app/hq/flesh.js'))

# ── 가 MakeHuman 자료 읽기
def obj():
    v=[];g={};cur=None
    for l in open(D+'3dobjs/base.obj'):
        if l.startswith('v '):v.append(tuple(map(float,l.split()[1:4])))
        elif l.startswith('g '):cur=l.split()[1];g.setdefault(cur,[])
        elif l.startswith('f '):g[cur].append([int(t.split('/')[0])-1 for t in l.split()[1:]])
    return np.array(v),g
V0,G=obj();N=len(V0)
_c={}
def target(p):
    if p in _c:return _c[p]
    o=np.zeros((N,3))
    for l in gzip.open(D+'targets/'+p+'.target.gz','rt'):
        q=l.split()
        if len(q)==4 and q[0].isdigit():o[int(q[0])]=[float(x) for x in q[1:]]
    _c[p]=o;return o
def macro(sex,muscle=.5,weight=.5,prop=1.,height=.5,cup=.5,firm=.5,race=(('asian',1.),)):
    """MakeHuman 의 조합 규칙과 같음. 0…1, 가운데 .5"""
    def two(x,lo,mid,hi):
        return [(lo,1-2*x),(mid,2*x)] if x<.5 else [(mid,2-2*x),(hi,2*x-1)]
    M=[m for m in two(muscle,'minmuscle','averagemuscle','maxmuscle') if m[1]>1e-6];W=[m for m in two(weight,'minweight','averageweight','maxweight') if m[1]>1e-6]
    v=V0.copy()
    for r,k in race:v+=k*target(f'macrodetails/{r}-{sex}-young')
    for m,a in M:
        for w,b in W:
            v+=a*b*target(f'macrodetails/universal-{sex}-young-{m}-{w}')
            if prop>.5:v+=a*b*(2*prop-1)*target(f'macrodetails/proportions/{sex}-young-{m}-{w}-idealproportions')
            elif prop<.5:v+=a*b*(1-2*prop)*target(f'macrodetails/proportions/{sex}-young-{m}-{w}-uncommonproportions')
            if height>.5:v+=a*b*(2*height-1)*target(f'macrodetails/height/{sex}-young-{m}-{w}-maxheight')
            elif height<.5:v+=a*b*(1-2*height)*target(f'macrodetails/height/{sex}-young-{m}-{w}-minheight')
            if sex=='female':
                C=[c for c in two(cup,'mincup','averagecup','maxcup') if c[1]>1e-6];F=[c for c in two(firm,'minfirmness','averagefirmness','maxfirmness') if c[1]>1e-6]
                for c,x in C:
                    for f,y in F:
                        n=f'breast/{sex}-young-{m}-{w}-{c}-{f}'
                        if os.path.exists(D+'targets/'+n+'.target.gz'):v+=a*b*x*y*target(n)
    return v
def add(v,**k):
    for n,x in k.items():v=v+x*target(n.replace('__','/').replace('_','-'))
    return v
RIG=json.load(open(D+'rigs/standard/rig.default.json'));RIG=RIG.get('bones',RIG)
WT=json.load(open(D+'rigs/standard/weights.default.json'))['weights']
def jpos(v,j):
    if j.get('cube_name'):
        ids=sorted({i for f in G[j['cube_name']] for i in f});return v[ids].mean(0)
    if j.get('vertex_indices'):return v[j['vertex_indices']].mean(0)
    if j.get('vertex_index') is not None:return v[j['vertex_index']]
    raise KeyError(j)
def heads(v):return {b:(jpos(v,o['head']),jpos(v,o['tail'])) for b,o in RIG.items()}

# 체형: 이름 → MakeHuman 값(근육, 무게, 가슴 …)과 부분 손질
SHAPES={
 'f':{'slim':dict(m=.45,w=.22,cup=.35),'norm':dict(m=.5,w=.42,cup=.5),'fit':dict(m=.78,w=.45,cup=.45),'curve':dict(m=.55,w=.55,cup=.72,firm=.7),'soft':dict(m=.4,w=.78,cup=.65)},
 'm':{'slim':dict(m=.4,w=.22),'norm':dict(m=.55,w=.45),'fit':dict(m=.85,w=.5),'big':dict(m=.75,w=.75),'soft':dict(m=.35,w=.82)}}
def shape(sex,k):
    o=SHAPES[sex][k];s='female' if sex=='f' else 'male';return macro(s,o['m'],o['w'],prop=1.,height=.5,cup=o.get('cup',.5),firm=o.get('firm',.6))

# ── 나 우리 뼈대에 맞춘 남녀 열 가지 몸 하나의 그물
T0=time.time();TARGET=int(os.environ.get('N','3000'))
M=np.arange(N)
for l in open(D+'mesh_metadata/hm08.mirror'):
    q=l.split()
    if len(q)>=2:M[int(q[0])]=int(q[1]);M[int(q[1])]=int(q[0])
W={b:np.zeros(N) for b in WT}
for b,l in WT.items():
    for i,w in l:W[b][int(i)]=w
def kids(b):return [b]+[k for c in RIG if RIG[c].get('parent')==b for k in kids(c)]
ALL={s+k:shape(s,k) for s in 'fm' for k in SHAPES[s]};NAMES=list(ALL)
# ── 1 우리 뼈로 무게 모으기
BN=['hip','chest','nk','hd']+[b+str(i) for i in(0,1) for b in('sh','el','tw','ha','ip','iq','op','oq','tp','tq','th','kn','ft','to')]
BI={b:i for i,b in enumerate(BN)};BW=np.zeros((N,len(BN)))
def put(src,dst,k=1.):
    if src in W:BW[:,BI[dst]]+=k*W[src]
for b in('root','pelvis.L','pelvis.R','spine05'):put(b,'hip')
for b in('spine04','spine03','spine02','spine01','clavicle.L','clavicle.R','breast.L','breast.R'):put(b,'chest')
for b in('neck01','neck02','neck03'):put(b,'nk')
for b in kids('head'):put(b,'hd')
for sd,i in(('.L','1'),('.R','0')):   # 우리 1 은 왼쪽(+x)
    put('shoulder01'+sd,'chest',.55);put('shoulder01'+sd,'sh'+i,.45)
    for b,d in(('upperarm01','sh'),('upperarm02','sh'),('lowerarm01','el'),('lowerarm02','tw'),('wrist','ha'),('metacarpal1','ha'),('metacarpal2','ha'),('metacarpal3','ha'),('metacarpal4','ha'),('finger1-1','tp'),('finger1-2','tq'),('finger1-3','tq'),('finger2-1','ip'),('finger2-2','iq'),('finger2-3','iq'),('upperleg01','th'),('upperleg02','th'),('lowerleg01','kn'),('lowerleg02','kn'),('foot','ft')):put(b+sd,d+i)
    for f in '345':put(f'finger{f}-1'+sd,'op'+i);put(f'finger{f}-2'+sd,'oq'+i);put(f'finger{f}-3'+sd,'oq'+i)
    for f in '12345':
        for g in '123':put(f'toe{f}-{g}'+sd,'to'+i)
tot=BW.sum(1);print('무게 빠진 점',int((tot[:13380]<.98).sum()));BW[tot>0]/=tot[tot>0][:,None]
# ── 2 네모를 세모로: 좌우가 똑같게
key={frozenset(f):f for f in G['body']};tri=[];done=set()
for f in G['body']:
    k=frozenset(f)
    if k in done:continue
    m=frozenset(int(M[i]) for i in f);done.add(k);done.add(m)
    a,b,c,d=f if len(f)==4 else (*f,None)
    T=[(a,b,c)] if d is None else ([(a,b,c),(a,c,d)] if np.linalg.norm(V0[a]-V0[c])<=np.linalg.norm(V0[b]-V0[d]) else [(a,b,d),(b,c,d)])
    tri+=T
    if m!=k:tri+=[tuple(int(M[i]) for i in reversed(t)) for t in T]
# ── 3 목을 비스듬한 면으로 자름(앞은 턱 밑, 뒤는 뒷머리 아래). 자른 자리는 중립 모양에서 정한 비율을 모든 몸에 똑같이 씀
P0=np.array([0,6.0,.74]);nr=np.array([0,.5,-.0]);p1=np.array([0,6.52,-.09]);t_=p1-P0;nr=np.array([0,-t_[2],t_[1]]);nr=nr/np.linalg.norm(nr);nr*=np.sign(nr[1]);sd=(V0-P0)@nr;sd[13380:]=9
new=[];ei={}
def cutv(a,b):
    k=(min(a,b),max(a,b))
    if k not in ei:a,b=k;t=sd[a]/(sd[a]-sd[b]);ei[k]=N+len(new);new.append((a,b,t))
    return ei[k]
# 몸통과 이어진 쪽만(손발 등 면 위로 가는 것은 없음)
T2=[];edge=[]
for t in tri:
    s=[sd[i]>0 for i in t]
    if all(s):continue
    if not any(s):T2.append(t);continue
    k=s.index(True) if sum(s)==1 else s.index(False);a,b,c=t[k],t[(k+1)%3],t[(k+2)%3]
    ab,ac=cutv(a,b),cutv(a,c)
    if sum(s)==1:T2+=[(ab,b,c),(ab,c,ac)];edge.append((ab,ac))
    else:T2.append((a,ab,ac));edge.append((ac,ab))
Nn=N+len(new);mm=list(M)+[0]*len(new)
for (a,b),i in ei.items():mm[i]=ei[(min(M[a],M[b]),max(M[a],M[b]))]
adj={}
for t in T2:
    for i in t:adj.setdefault(i,set()).update(t)
best=set();left=set(adj)
while left:
    s={left.pop()};st=list(s)
    while st:
        for y in adj[st.pop()]:
            if y in left:left.discard(y);s.add(y);st.append(y)
    if len(s)>len(best):best=s
T2=[t for t in T2 if t[0] in best]
E={(t[i],t[(i+1)%3]) for t in T2 for i in range(3)};nx={v:u for u,v in E if (v,u) not in E};u0=next(iter(nx));ring=[u0]
while nx[ring[-1]]!=u0:ring.append(nx[ring[-1]])
R=len(ring);print('목 고리',R,'열린 변',len(nx))
RINGS=3;ids_=[[Nn+j*R+i for i in range(R)] for j in range(RINGS)];cap=Nn+RINGS*R;pos={v:i for i,v in enumerate(ring)};L=[ring]+ids_;add_=[]
# 고리 방향: 열린 변을 뒤집은 순서이므로 (고리 i, i+1) 를 그대로 씀
for j in range(RINGS):
    for i in range(R):a,b,c,d=L[j][i],L[j][(i+1)%R],L[j+1][i],L[j+1][(i+1)%R];add_+=[(a,b,c),(b,d,c)]
for i in range(R):add_.append((L[-1][i],L[-1][(i+1)%R],cap))
T2+=add_
for j in range(RINGS):mm+=[ids_[j][pos[mm[v]]] for v in ring]
mm.append(cap);mm=np.array(mm,int);A_=np.array([(a,b) for a,b,_ in new],int);t_=np.array([t for *_,t in new])[:,None]
def full(v,J):
    v=np.vstack([v,v[A_[:,0]]*(1-t_)+v[A_[:,1]]*t_]);p,q=J['neck02'][0],J['head'][0];u=(q-p)/np.linalg.norm(q-p);c=v[ring].mean(0);top=J['head'][0]+u*.25;out=[v]
    for j in range(RINGS):
        k=(j+1)/RINGS;r=v[ring]-c;flat=r-np.outer(r@u,u);out.append(c+(top-c)*k+r*(1-k)*1.+flat*k*.94)
    return np.vstack(out+[top[None]])
BW=np.vstack([BW,BW[A_[:,0]]*(1-t_)+BW[A_[:,1]]*t_]);
rw=np.zeros((RINGS*R+1,len(BN)));
for j in range(RINGS):rw[j*R:(j+1)*R,BI['nk']]=[.8,.45,.1][j];rw[j*R:(j+1)*R,BI['hd']]=[.2,.55,.9][j]
rw[-1,BI['hd']]=1;BW[ring]*=0;BW[ring,BI['nk']]=1;BW=np.vstack([BW,rw])
# ── 4 자잘한 살 고르기(가슴 끝, 배꼽, 사타구니): 옷 안의 깨끗한 인형 몸
nb={}
for t in T2:
    for i in range(3):nb.setdefault(t[i],set()).update((t[(i+1)%3],t[(i+2)%3]))
nl={i:np.array(sorted(s)) for i,s in nb.items()};old=np.array([i for i in nb if i<N])
def relax(v,ids,it,k=.6):
    ids=[int(i) for i in ids]
    for _ in range(it):
        a=np.array([v[nl[i]].mean(0) for i in ids]);v[ids]+=k*(a-v[ids])
def tidy(name,v,J):
    v=v.copy();f=name[0]=='f'
    for s in 'LR':
        br=old[W['breast.'+s][old]>.3];tip=br[np.argmax(v[br,2])];d=np.linalg.norm(v[br]-v[tip],axis=1);relax(v,br[d<(.36 if f else .55)],16 if f else 26)
    cy=J['upperleg01.L'][0][1];o=v[old];relax(v,old[(abs(o[:,0])<.66)&(o[:,1]>cy-1.3)&(o[:,1]<cy+.6)&(o[:,2]>-.4)],30,.55)
    m=J['spine04'][0][1];relax(v,old[(abs(o[:,0])<.3)&(o[:,2]>.4)&(o[:,1]>m-.8)&(o[:,1]<m+.9)],14);relax(v,old[(o[:,1]>cy-1.6)&(o[:,1]<J['neck01'][0][1]+.1)&(abs(o[:,0])<2.2)],3,.4);return v
JJ={k:heads(v) for k,v in ALL.items()};P={k:tidy(k,full(v,JJ[k]),JJ[k]) for k,v in ALL.items()};print('준비',round(time.time()-T0,1),'초, 점',len(nb),'세모',len(T2))
# ── 5 점 줄이기: 남녀 네 몸의 모양을 함께 지키며 좌우 짝을 같이 지움
ref=['fnorm','fsoft','mnorm','mbig'];X=np.stack([P[k] for k in ref]);alive={i:set() for i in nb};TR=[list(t) for t in T2]
for k,t in enumerate(TR):
    for i in t:alive[i].add(k)
def pl(t):
    a,b,c=(X[:,i] for i in t);n=np.cross(b-a,c-a);l=np.linalg.norm(n,axis=1);n=n/np.maximum(l,1e-12)[:,None];return n,l/2,-(n*a).sum(1)
Q=np.zeros((len(X[0]),len(ref),4,4))
for t in TR:
    n,ar,d=pl(t);q=np.concatenate([n,d[:,None]],1);K=q[:,:,None]*q[:,None,:]*ar[:,None,None]
    for i in t:Q[i]+=K
grp=lambda *b:sum(BW[:,BI[x+i]] for x in b for i in '01');hand=grp('ha','ip','iq','op','oq','tp','tq');fing=grp('ip','iq','op','oq','tp','tq');foot=grp('ft','to');jt=np.zeros(len(BW))
srt=np.sort(BW,1);mixd=1-srt[:,-1]                      # 두 뼈가 섞이는 자리 = 관절
WR=1+hand*22+fing*30+foot*.6+mixd*7+BW[:,BI['nk']]*1.5;pass
mx=np.where(hand>.4,.42,np.where(foot>.5,.62,np.where(grp('sh','el','tw')>.5,.95,1.05)))   # 가장 긴 변(dm)
H1=np.concatenate([X,np.ones((len(ref),len(X[0]),1))],2)
def cost(u,v):
    p=H1[:,v];e=np.einsum('si,sij,sj->',p,Q[u]+Q[v],p);d=np.linalg.norm(X[:,u]-X[:,v],axis=1).mean();w=np.abs(BW[u]-BW[v]).sum()
    if d>mx[u]*1.0:return None
    return WR[u]*(max(e,0)+2e-4*d*d+.004*d*d*w)
WR[[i for r in ids_ for i in r]]=.6;fixed={cap}
def nbr(i):return {j for k in alive[i] for j in TR[k]}-{i}
def ok(u,v):
    if len(nbr(u)&nbr(v))!=2:return False
    for k in alive[u]:
        t=TR[k]
        if v in t:continue
        a=pl(t);s=[v if i==u else i for i in t];b=pl(s)
        if ((a[0]*b[0]).sum(1)<.35).any() or (b[1]<1e-5).any():return False
        # 너무 가는 세모는 만들지 않음
        l=[np.linalg.norm(X[:,s[i]]-X[:,s[(i+1)%3]],axis=1).mean() for i in range(3)]
        if b[1].mean()<.09*max(l)**2:return False
    return True
heap=[];ver={i:0 for i in alive}
def push(u):
    if u in fixed:return
    cu=mm[u]==u;b=None
    for v in nbr(u):
        if cu and mm[v]!=v:continue
        if v==mm[u]:continue
        c=cost(u,v)
        if c is not None and(b is None or c<b[0]):b=(c,v)
    if b:heapq.heappush(heap,(b[0],u,b[1],ver[u]))
for u in alive:push(u)
bad={}
def collapse(u,v):
    around=nbr(u)
    for k in list(alive[u]):
        t=TR[k]
        if v in t:
            for i in t:alive[i].discard(k)
            TR[k]=None
        else:TR[k]=[v if i==u else i for i in t];alive[v].add(k)
    Q[v]+=Q[u];del alive[u];return around
n=len(alive);last=time.time()
while n>TARGET and heap:
    c,u,v,w=heapq.heappop(heap)
    if u not in alive or v not in alive or ver[u]!=w or v not in nbr(u):
        continue
    mu,mv=int(mm[u]),int(mm[v])
    if not ok(u,v):
        # 다음으로 좋은 이웃을 찾음
        L_=[];cu=mu==u
        for x in nbr(u):
            if x==v or(cu and mm[x]!=x) or x==mu:continue
            cc=cost(u,x)
            if cc is not None and cc>=c:L_.append((cc,x))
        L_.sort()
        for cc,x in L_[:4]:
            if ok(u,x):heapq.heappush(heap,(cc*1.0001,u,x,w));break
        continue
    ar=collapse(u,v);n-=1
    if mu!=u:
        if mu in alive and mv in alive and mv in nbr(mu):ar|=collapse(mu,mv);n-=1
    for x in ar|{v,mv}:
        if x in alive:ver[x]+=1;push(x)
print('줄인 뒤 점',n,round(time.time()-T0,1),'초')
keep=sorted(alive);ix={v:i for i,v in enumerate(keep)};F=[[ix[i] for i in t] for t in TR if t];mir=[ix.get(int(mm[v]),-1) for v in keep];print('세모',len(F),'짝 없음',sum(m<0 for m in mir))
w=BW[keep];o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1)[:,None]
print('부위별 점',{b:int((w.argmax(1)==i).sum()) for b,i in BI.items() if not b.endswith('0')})

# ── 다 미터로 바꾸고, 관절과 몸의 표지를 재어, 화면이 읽는 자료로 적음
d=dict(bw=ww,bi=o);P={k:P[k][keep] for k in NAMES};W=w;F=np.array(F);J=JJ
# 손: 벌어져 있던 손가락을 모으고, 새끼 쪽으로 갈수록 조금 더 굽히고, 엄지를 손바닥 곁으로
def rot(ax,t):
    ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def easy(v,Jk):
    for sd,i in(('.L','1'),('.R','0')):
        H=lambda f,g,e=0:np.array(Jk[f'finger{f}-{g}{sd}'][e],float);w=lambda *b:W[:,[BI[x+i] for x in b]].sum(1)
        mid=H(3,3,1)-H(3,1);mid/=np.linalg.norm(mid);ac=H(5,1)-H(2,1);nrm=np.cross(ac,mid);nrm/=np.linalg.norm(nrm);thumb=H(1,3,1)-H(3,1);nrm*=np.sign(thumb@nrm) or 1      # 손바닥 쪽
        oth=w('op','oq');seg=[(f,[(H(f,g),H(f,g,1)) for g in(1,2,3)]) for f in(3,4,5)]
        def dist(p,a,b):t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1);return np.linalg.norm(p-a-t[:,None]*(b-a),axis=1)
        near=np.argmin(np.stack([np.min([dist(v,a,b) for a,b in q],0) for _,q in seg]),0)+3
        T=[(2,w('ip','iq')),(4,np.where(near==4,oth,0)),(5,np.where(near==5,oth,0))];ang=lambda d:np.arctan2(d@np.cross(nrm,mid),d@mid);side=np.cross(nrm,mid);new={}
        for f,k in T:
            c=H(f,1);d=H(f,3,1)-c;a=ang(d);want={2:np.sign(a)*-.02,4:np.sign(a)*-.03,5:np.sign(a)*-.05}[f];R=rot(nrm,want-a);fl=np.cross(mid,nrm);R=rot(fl,{2:0,4:.07,5:.15}[f])@R;v=v+k[:,None]*((v-c)@R.T+c-v);new[f]=(R,c)
        c=H(1,1);d=H(1,3,1)-c;t=mid*.93+nrm*.36;t-=np.cross(nrm,mid)*np.sign(ang(H(5,1)-H(3,1)))*.22;t/=np.linalg.norm(t);d/=np.linalg.norm(d);ax=np.cross(d,t);an=np.arccos(np.clip(d@t,-1,1));k=w('tp','tq');R=rot(ax,an*.62);v=v+k[:,None]*((v-c)@R.T+c-v);new[1]=(R,c);print('  엄지',round(np.degrees(an)),'도 가운데',{f:round(np.degrees(ang(H(f,3,1)-H(f,1)))) for f in(2,3,4,5)})
        for f,(R,c) in new.items():
            for g in(1,2,3):Jk[f'finger{f}-{g}{sd}']=tuple(R@(np.array(q,float)-c)+c for q in Jk[f'finger{f}-{g}{sd}'])
    return v
for k in P:P[k]=easy(np.array(P[k],float),J[k])
SC={'f':(.1098,.2),'m':(.1081,.05)};arm=sum(W[:,BI[b+i]] for b in('sh','el','tw','ha','ip','iq','op','oq','tp','tq') for i in '01')
def norms(v):
    n=np.zeros_like(v);c=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]])
    for i in range(3):np.add.at(n,F[:,i],c)
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
def cen(v,y):# 가운데(x=0) 옆모습의 앞·뒤
    z=[]
    for t in F:
        a=v[t]
        if a[:,0].min()>.006 or a[:,0].max()<-.006 or a[:,1].min()>y or a[:,1].max()<y or arm[t].max()>.5:continue
        for i in range(3):
            p,q=a[i],a[(i+1)%3]
            if (p[1]>y)!=(q[1]>y):
                k=(y-p[1])/(q[1]-p[1]);r=p+(q-p)*k
                if abs(r[0])<.02:z.append(r[2])
    return (max(z),min(z)) if z else (np.nan,np.nan)
def wid(v,y):
    x=0
    for t in F:
        a=v[t]
        if a[:,1].min()>y or a[:,1].max()<y or arm[t].max()>.4:continue
        for i in range(3):
            p,q=a[i],a[(i+1)%3]
            if (p[1]>y)!=(q[1]>y):k=(y-p[1])/(q[1]-p[1]);x=max(x,abs(p[0]+(q[0]-p[0])*k))
    return x
JN=[('th','upperleg01.L',0),('kn','lowerleg01.L',0),('an','foot.L',0),('to','toe3-1.L',0),('sp','spine04',0),('nk','neck01',0),('hd','head',0),('sh','upperarm01.L',0),('el','lowerarm01.L',0),('wr','wrist.L',0),('i1','finger2-1.L',0),('i2','finger2-2.L',0),('m1','finger3-1.L',0),('m2','finger3-2.L',0),('p1','finger5-1.L',0),('p2','finger5-2.L',0),('t1','finger1-1.L',0),('t2','finger1-2.L',0),('t3','finger1-3.L',1),('i3','finger2-3.L',1)]
out={};pos=[]
for k,v in P.items():
    s,z0=SC[k[0]];y0=v[:,1].min();f=lambda p:(np.asarray(p)-[0,y0,z0])*s;q=f(v);jj={n:[round(float(x),4) for x in f(J[k][b][e])] for n,b,e in JN}
    n=norms(q);cr=[i for i in range(len(q)) if .12<arm[i]<.88 and n[i,1]<-.35 and q[i,0]>0 and q[i,1]>jj['sh'][1]-.2];ap=min(q[i,1] for i in cr)
    ys=np.arange(jj['sh'][1]-.03,jj['nk'][1]+.05,.004);fr=[cen(q,y)[0] for y in ys];pit=float(ys[int(np.nanargmin(fr))]);
    ny=jj['nk'][1]+(-.004 if k[0]=='f' else -.006);bk=cen(q,ny)[1]
    ys=np.arange(jj['sp'][1]-.01,ap-.02,.004);ww=[wid(q,y) for y in ys];wa=float(ys[int(np.argmin(ww))])
    # 가슴이 가장 나온 높이
    T=[i for i in range(len(q)) if arm[i]<.3 and jj['sp'][1]+.12<q[i,1]<ap+.04];bu=max(T,key=lambda i:q[i,2])
    cr_=min(q[i,1] for i in range(len(q)) if abs(q[i,0])<.012 and q[i,1]>.5)
    lm=dict(pit=[round(pit,4),round(float(np.nanmin(fr)),4)],nape=[round(ny,4),round(float(bk),4)],ap=round(float(ap),4),wa=round(wa,4),bu=[round(float(q[bu,1]),4),round(float(q[bu,2]),4)],cr=round(float(cr_),4),h=round(float((J[k]['head'][1][1]-y0)*s),4));out[k]=dict(j=jj,l=lm);pos.append(np.round(q*1e4).astype('<i2'))
    print(k,lm,'어깨',jj['sh'],'팔',round(float(np.linalg.norm(np.array(jj['el'])-jj['sh'])),3),round(float(np.linalg.norm(np.array(jj['wr'])-jj['el'])),3),'다리',round(float(np.linalg.norm(np.array(jj['kn'])-jj['th'])),3),round(float(np.linalg.norm(np.array(jj['an'])-jj['kn'])),3),'발목',jj['an'][1])
b=lambda a:base64.b64encode(a.tobytes()).decode();bw=np.round(d['bw']*255).astype(int);bw[:,0]+=255-bw.sum(1)
s="/* 사람 몸의 바탕 그물 — tools/build_body.py 가 만듦(고치지 않음).\n   MakeHuman · MPFB2 기본 몸(CC0 1.0)에서 남녀 열 가지 체형을 떠 점 %d개로 줄이고 우리 뼈대에 맞춤 */\n'use strict';\nconst FLESH="%len(W)+json.dumps(dict(n=len(W),k=list(P),bones=BN,s=out,p=b(np.concatenate(pos)),i=b(d['bi'].astype('u1')),w=b(bw.astype('u1')),f=b(F.astype('<u2'))),separators=(',',':'),ensure_ascii=False)+';\n'
OUT.write_text(s,encoding='utf-8');print(len(s)//1024,'KB')
