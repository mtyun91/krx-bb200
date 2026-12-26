# 살: 얼굴(468점) + 머리통 + 귀
from build import *
FT=re.search(r"FACES=`([^`]+)`",open(R+'people.js').read()).group(1).split('|');SEX=[1 if t.split()[7]=='f' else 0 for t in FT]
YT=np.arange(-.16,.1301,.005);PT=np.radians(np.arange(0,181,7.5));TAB={}
for s in 'mf':
    t=D['skull_'+s].copy()
    # 귀가 튀어나온 자리와 빈칸은 둘레로 메움
    t[(np.degrees(PT)[:,None]>70)&(np.degrees(PT)[:,None]<105)&(YT[None]<.03)&(YT[None]>-.07)]=np.nan
    for j in range(len(YT)):
        c=t[:,j];g=~np.isnan(c)
        if g.sum()>3:t[:,j]=np.interp(PT,PT[g],c[g])
    # 턱 밑처럼 안쪽 면에 걸린 칸은 이웃으로 고침
    for n in range(3):
        q=np.pad(np.nan_to_num(t),((2,2),(2,2)),mode='reflect');md=np.median(np.stack([np.roll(np.roll(q,a,0),b,1) for a in(-2,-1,0,1,2) for b in(-1,0,1)]),0)[2:-2,2:-2];bad=(YT[None]<.09)&(np.nan_to_num(t)<md*.82);t[bad]=md[bad]
    TAB[s]=t
# 귀 뒤에서 목덜미로 이어지는 줄: 뒤통수가 우리 몸의 목(neckq 로 잰 값)에 매끈하게 닿게 함
NK={0:([-.160,-.105,-.088,-.075,-.062,-.050,-.034,-.018],[.0625,.0625,.0625,.0635,.0685,.0760,.0900,.1010]),1:([-.160,-.105,-.088,-.075,-.062,-.050,-.036,-.020],[.0560,.0560,.0560,.0570,.0610,.0675,.0780,.0880])}
NB={0:([-.20,-.14,-.10,-.08,-.06],[.066,.0590,.0590,.0570,.0560]),1:([-.20,-.14,-.10,-.08,-.06],[.066,.0560,.0500,.0510,.0510])}
def skull_r(sex,ph,y):# 눈높이 기준 y, 축 둘레 반지름
    t=TAB['f' if sex else 'm'];top=.115 if sex else .127;j=(np.clip(y,YT[0],YT[-1])-YT[0])/.005;a=np.degrees(np.abs(ph))/7.5;v=map_coordinates(np.nan_to_num(t),[np.clip(a,0,24),j],order=1);jt=.095 if sex else .105
    r0=map_coordinates(np.nan_to_num(t),[np.clip(a,0,24),np.full_like(a,(jt-YT[0])/.005)],order=1);cap=r0*np.sqrt(np.clip((top-y)/(top-jt),0,1));v=np.where(y>jt,cap,v);k=sm(92,114,np.degrees(np.abs(ph)));return np.where(np.asarray(y)<-.018,v*(1-k)+np.minimum(v,np.interp(y,*NK[1 if sex else 0]))*k,v)
def ray(sex,D,C,kx,floor):# C 에서 D 방향으로 머리통 겉면까지. floor(z) 아래는 막음
    T=np.arange(.004,.24,.001);o=np.zeros(len(D))
    P=C[None,None]+D[:,None]*T[None,:,None];x=P[...,0]/kx;y=P[...,1];z=P[...,2];r=np.hypot(x,z);ins=(r<skull_r(sex,np.arctan2(x,z),y))&(y>floor(z,x))
    k=np.argmin(ins,1);return T[np.maximum(k,1)]
def head_geo(f,J=9):
    sex=f.f;P=f.P;ye,zx=f.eye,f.zx;kx=f.hw/(.080 if sex else .084)
    # 축 좌표: 눈높이와 귀 줄이 원점
    o=np.array([0,ye,zx]);C=np.array([0,.018,.004]);A=P-o
    chin=A[152];nape=-.048 if sex else -.050
    f0=lambda z:chin[1]+.004+(np.clip((chin[2]-z)/(chin[2]+.09),0,1))**.8*(nape-chin[1]);low=-.080 if sex else -.085;fl=lambda z,x:np.where(z<0,f0(0)+(low-f0(0))*sm(0,.03,-z),f0(z))
    ov=np.array(OVAL);V=[*A];N0=len(V);uvk=list(range(468));back=np.array([0,-.12,-1.]);back/=np.linalg.norm(back)
    rows=[];pl=[0]*468
    ts=np.linspace(0,1,J+1)[1:]**.92
    d0=A[ov]-C;r0=np.linalg.norm(d0,axis=1);d0/=r0[:,None];ang=np.arccos(np.clip(d0@back,-1,1))
    for j,t in enumerate(ts):
        if j==J-1:break
        a=ang*(1-t);sn=np.sin(ang);u=(np.sin(a)[:,None]*d0+np.sin(ang-a)[:,None]*back)/sn[:,None];rr=ray(sex,u,C,kx,fl);w=np.exp(-(ang-a)/.22)[:,None];s0=ray(sex,d0,C,kx,fl);rr=rr[:,None]*(1-w)+w*rr[:,None]*(r0/s0)[:,None];rows.append(len(V));V+=[*(C+u*rr)]
    V.append(C+back*ray(sex,back[None],C,kx,fl)[0]);pole=len(V)-1
    F=[*TRI];K=36;prev=list(ov)
    for r in rows:
        cur=list(range(r,r+K))
        for k in range(K):
            a,b=prev[k],prev[(k+1)%K];c,d=cur[k],cur[(k+1)%K];F+=[(a,c,b),(b,c,d)]
        prev=cur
    for k in range(K):F.append((prev[k],pole,prev[(k+1)%K]))
    V=np.array(V);F=np.array(F)
    # 겉이 밖을 보게
    e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);cen=V[F].mean(1)-C;fv=(e*cen).sum(1)
    n468=len(TRI)
    if (fv[:n468]<0).sum()>n468/2:F[:n468]=F[:n468][:,::-1]
    if (fv[n468:]<0).sum()>(len(F)-n468)/2:F[n468:]=F[n468:][:,::-1]
    return V+o,F,rows,pole
if __name__=='__main__':
    for i in (1,20):
        f=Face(i,SEX[i]);V,F,rows,pole=head_geo(f);e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);c=V[F].mean(1)-np.array([0,f.eye,f.zx]);print(i,V.shape,F.shape,V.min(0).round(3),V.max(0).round(3),'뒤집힘',((e*c).sum(1)<0).sum())
