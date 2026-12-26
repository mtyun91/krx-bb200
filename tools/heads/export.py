# 한 얼굴의 입체를 모아 내보냄: 살(얼굴 + 머리통 + 귀) + 머리카락 껍질, 그림 한 장
from comp import *
import base64,os
TILT={0:16,6:16}
def ear_geo(f,hr=None):
    E=ear_mask(f)
    if E is None:return None
    # 귀 테두리의 어두운 선까지 넣어 조금 키움
    q=cv2.dilate(E,np.ones((5,5),np.uint8));cs,_=cv2.findContours(q,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(cs,key=cv2.contourArea)[:,0].astype(float);N=22;c=np.stack([gaussian_filter1d(c[:,j],7,mode='wrap') for j in(0,1)],1);s=np.r_[0,np.cumsum(np.hypot(*np.diff(np.vstack([c,c[:1]]),axis=0).T))];t=np.linspace(0,s[-1],N+1)[:-1];cc=np.vstack([c,c[:1]]);o=np.stack([np.interp(t,s,cc[:,j]) for j in(0,1)],1)
    be=np.radians(TILT.get(f.i,30));ew=np.array([-np.sin(be),0,-np.cos(be)]);ey=np.array([0,1.,0]);ne=np.array([-np.cos(be),0,np.sin(be)]);E0=f.P[234]+[.004,0,-.004];p0=f.px(E0[None])[0];M=np.array([[f.Rh[0]@ew,f.Rh[0]@ey],[f.Rh[1]@ew,f.Rh[1]@ey]])/S_
    def at(px,h):d=px-p0;wy=np.linalg.solve(M,np.stack([d[...,0],-d[...,1]],-1)[...,None])[...,0] if px.ndim==1 else np.linalg.solve(M,np.stack([d[:,0],-d[:,1]])).T;return E0+wy[...,0:1]*ew+wy[...,1:2]*ey+ne*h
    ce=o.mean(0);R_=lambda k:ce+(o-ce)*k;V=[];U=[];pl=[];F=[]
    for k_,h,p in((1,.001,0),(.9,.0035,0),(.62,-.001,0)):V.append(at(R_(k_),h));U.append(R_(k_));pl+=[p]*N
    V.append(at(ce[None],-.002));U.append(ce[None]);pl+=[0]
    for k_,h in((.97,-.006),(.62,-.013),(.45,-.030)):V.append(at(R_(k_),h));U.append(R_(k_)*0+ce);pl+=[1]*N
    r=[0,N,2*N];cen=3*N;b=[3*N+1+i*N for i in range(3)]
    def ring(a,c):
        for i in range(N):j=(i+1)%N;F.extend([(a+i,c+i,a+j),(a+j,c+i,c+j)])
    ring(r[0],r[1]);ring(r[1],r[2]);F+=[(r[2]+i,cen,r[2]+(i+1)%N) for i in range(N)];ring(b[0],r[0]);ring(b[1],b[0]);ring(b[2],b[1])
    V,U,F=np.vstack(V),np.vstack(U),np.array(F);e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);fr=F[2*N*1:2*N*2];s=(e[2*N:4*N]@ne).sum()
    if s<0:F=F[:,::-1]
    if hr is not None and ear_kind(f)==2:# 머리카락 위에 얹힘: 그림에서의 자리는 그대로 두고 보는 쪽으로 당김
        h=hr;R_h=h.base+h.T;W_=V[:3*N+1];k=f.Rh[2]
        L_=[]
        for t in np.arange(0,.09,.001):
            q=W_+k*t-h.o;a=(np.arctan2(q[:,0],q[:,2])+np.pi)/(2*np.pi)*NP;j=np.interp(-q[:,1],-np.nan_to_num(h.Y[h.nd:],nan=h.yc),np.arange(h.nd,h.nr+1));r=map_coordinates(R_h,[a,j],order=1,mode='nearest')
            L_.append((np.hypot(q[:,0],q[:,2])>r+.0008).mean()>.985)
        # 그림의 방향에서 볼 때 앞을 가리는 머리카락이 없는 가장 안쪽
        t=.001*next((j+1 for j in range(len(L_)-1,-1,-1) if not L_[j]),0);V=V+k*t;print(f.i,'귀를 당긴 길이',round(t,3))
    return V,U,np.array(pl,float),F
def taper(h,b,r=.040):
    a=(b.A3>.5).astype(np.uint8);t=np.hstack([a[:,-200:],a,a[:,:200]]);D_=cv2.distanceTransform(t,cv2.DIST_L2,5)[:,200:-200]*.00075;q=np.clip((D_-.013)/r,0,1);g=np.sqrt(np.clip(1-(1-q)**2,0,1))
    ii=np.clip(np.arange(NP+1)*HW/NP,0,HW-1);jj=np.array([j/h.nd*b.jd if j<=h.nd else b.jd+(j-h.nd)/(h.nr-h.nd)*(HH-b.jd) for j in range(h.nr+1)]);I,J=np.meshgrid(ii,np.clip(jj,0,HH-1),indexing='ij');G=map_coordinates(g,[J,I],order=1,mode='nearest');G=G if h.kind==1 else (G+G[::-1])/2;G[0]=G[-1]=(G[1]+G[-2])/2;return G
def locks(h,G):
    r=np.random.default_rng(h.f.i*13+5);n=int(r.integers(13,17));a=np.arange(NP+1)/NP;j=np.arange(h.nr+1)/h.nr;ph=np.interp(a,np.linspace(0,1,9),np.r_[(q:=r.normal(0,.22,8)),q[:1]]);w=np.cos(2*np.pi*(a[:,None]*n+ph[:,None]+.55*j[None]*np.sin(2*np.pi*(a[:,None]*2+r.random()))));w=(w+w[::-1])/2;e=sm(3.5*KJ,8*KJ,np.arange(h.nr+1))[None];return (.0030 if h.long else .0026)*w*e*G
def build(i,verb=False):
    f=Face(i,SEX[i]);h=Hair(f).fit();T0=h.T.copy();b=Comp(h).compose()
    for n in range(2):
        G=taper(h,b);j0=np.nan_to_num(h.Y,nan=1);k=sm(-.10,-.05,j0)[None] if h.long else 1.;h.T=.005+(T0-.005)*(G*k+(1-k));h.G=G;b=Comp(h).compose()
    V,F,rows,pole=head_geo(f);n0=len(V);U=np.zeros((n0,2));near=f.P[:,0]<=1e-6;U[:468]=np.where(near[:,None],f.L,f.L[MI]);side=np.sign(-V[:,0]);side[abs(V[:,0])<1e-6]=0;pl=np.zeros(n0);ov=np.array(OVAL)
    for r in rows:U[r:r+36]=U[ov];pl[r:r+36]=1
    U[pole]=U[ov[0]];pl[pole]=1;e=ear_geo(f)
    if e:
        v,u,p,g=e
        for s in(1,-1):
            q=v*[s,1,1];F=np.vstack([F,(g if s>0 else g[:,::-1])+len(V)]);V=np.vstack([V,q]);U=np.vstack([U,u]);pl=np.r_[pl,p];side=np.r_[side,np.full(len(v),s)]
    # 살 그림: 가까운 쪽 반만 잘라 두 장(뜬 눈, 감은 눈)
    x0=int(max(0,min(U[:,0].min(),f.L[:,0].min())-14));x1=int(min(600,midx(f).max()+44));y0=int(max(0,min(U[:,1].min(),f.L[10,1])-24));y1=int(min(660,f.L[152,1]+26));cw,ch=x1-x0,y1-y0;C=[skin_cell(f,h,k)[y0:y1,x0:x1] for k in(1,2)]
    at=np.zeros((HH+ch,1024,4),np.float32);at[:HH,:,:3]=b.col3;at[:HH,:,3]=b.A3*255
    for k in(0,1):at[HH:,k*cw:(k+1)*cw,:3]=C[k];at[HH:,k*cw:(k+1)*cw,3]=255
    # 머리카락 껍질: 뚫린 칸은 뺌
    P=h.pos();ng=len(V);W=(NP+1)*(h.nr+1);ij=lambda a,j:ng+a*(h.nr+1)+j;vj=np.array([j/h.nd*b.jd if j<=h.nd else b.jd+(j-h.nd)/(h.nr-h.nd)*(HH-b.jd) for j in range(h.nr+1)]);hu=np.stack(np.meshgrid(np.arange(NP+1)/NP,vj/HH,indexing='ij'),-1).reshape(-1,2);HF=[];Am=cv2.dilate((b.A3>.4).astype(np.uint8),np.ones((3,3),np.uint8))
    for a in range(NP):
        for j in range(h.nr):
            xa,xb=int(a*HW/NP),int((a+1)*HW/NP);ya,yb=int(vj[j]),int(np.ceil(vj[j+1]))
            if not Am[ya:max(yb,ya+1),xa:xb].any():continue
            p,q,r,s=ij(a,j),ij(a+1,j),ij(a,j+1),ij(a+1,j+1)
            if j:HF.append((p,q,r))
            HF.append((q,s,r))
    HF=np.array(HF);Vh=P.reshape(-1,3);V=np.vstack([V,Vh]);cen=V[HF].mean(1)-(h.o+[0,h.yc,0]);e_=np.cross(V[HF[:,1]]-V[HF[:,0]],V[HF[:,2]]-V[HF[:,0]])
    if ((e_*cen).sum(1)<0).mean()>.5:HF=HF[:,::-1]
    # 결: 살은 면을 고르게, 껍질은 맞닿는 줄이 이어지게
    def nor(V,F,weld=None):
        n=np.zeros_like(V);e=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
        for k in range(3):np.add.at(n,F[:,k],e)
        return n
    n=nor(V,F)+nor(V,HF);g=n[ng:].reshape(NP+1,h.nr+1,3);g[0]=g[-1]=g[0]+g[-1];g[:,0]=g[:,1].mean(0);n[ng:]=g.reshape(-1,3);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    kind=np.r_[np.zeros(ng),np.ones(W)];ik=np.zeros(len(kind));ik[:468]=1;ik[OVAL]=0;uv=np.vstack([U,hu]);side=np.r_[side,np.zeros(W)];pl=np.r_[pl,np.zeros(W)]
    used=np.zeros(len(V),bool);used[F.ravel()]=1;used[HF.ravel()]=1;re_=np.cumsum(used)-1;F=re_[F];HF=re_[HF];V,n,uv,side,pl,kind,ik=[a[used] for a in(V,n,uv,side,pl,kind,ik)]
    if verb:print(i,FT[i],'점',len(V),'면',len(F)+len(HF),'귀' if e else '귀없음','그림',at.shape,'얼굴칸',cw,ch)
    return dict(i=i,f=f,V=V,N=n,uv=uv,side=side,pl=pl,kind=kind,ik=ik,F=F,HF=HF,at=at,cr=(x0,y0,cw,ch),t0=tone(i))
