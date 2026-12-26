# 안경: 그림의 두 알을 재어 얼굴 앞에 입체로 세우고, 그림에서는 지움
from build import *
from scipy.optimize import least_squares
NG=28
# 가까운 알과 먼 알(칸의 점): 왼끝, 오른끝, 위끝, 아래끝 · 모난 정도 n · 테 두께 t(점) · 다리가 테에 붙는 자리 h, 얼굴 옆에서 가려지는 자리 e, 다리 두께 k · 콧대 높이 b, 두께 bt
# 빛깔: 테두리 선, 속. 다리가 옆머리 위로 지나가면 over
E2=lambda c,r:(c[0]-r[0],c[0]+r[0],c[1]-r[1],c[1]+r[1])
GL={0:dict(A=E2((338.5,312),(46.5,45)),B=(418.4,499,265,353.4),n=2,t=4.5,h=(291,297),e=(250,289),b=296,bt=3.5,k=4,c=('#6b5a50','#b3a294'),over=2),
 3:dict(A=E2((341,311),(44.5,42)),B=(415.7,492.5,270.4,349.6),n=2.25,t=8,h=(292,293),e=(232,279),b=289,bt=7,k=9,c=('#4a3530','#4a3530'),over=1),
 6:dict(A=E2((336,311),(46.5,44.5)),B=(416.8,496.2,267,352.6),n=2,t=4.2,h=(290,295),e=(246,288),b=293,bt=3.5,k=4.5,c=('#6a4835','#c09a72'),over=2),
 18:dict(A=E2((331,339.5),(45,40.5)),B=(407.4,479.6,296.4,375.4),n=2.1,t=6,h=(284,323),e=(244,319),b=318,bt=4,k=5,c=('#46302a','#7d5743')),
 21:dict(A=E2((334,338),(43,41)),B=(407.8,482.8,294,372.4),n=2.2,t=10,h=(284,316),e=(222,306),b=315,bt=9,k=10,c=('#ab9c8f','#d6c9bd'),over=1),
 23:dict(A=E2((326.5,333.5),(43.5,40.5)),B=(403.4,478,291,369.6),n=2.05,t=3,h=(283,322),e=(224,307),b=316,bt=3.5,k=5,c=('#3d2d29','#8a7468'),over=1),
 28:dict(A=E2((325.5,296),(46,46)),B=(408.8,488,250.4,337.4),n=2,t=6,h=(279,284),e=(224,275),b=280,bt=4.5,k=6,c=('#3d2b26','#7b5d4c'))}
def geom(i,sex):# 그림 없이 모양만
    f=Face.__new__(Face);f.shape(i,sex);return f
def ring(p,s,n,m=NG,d=0,ti=3):# p=(반거리, 높이, 깊이, 반너비, 반높이, 감긴 각). s −1 가까운 쪽
    X,Y,Z,a,b,w=p;t=np.arange(m)/m*2*np.pi;c,q=np.cos(t),np.sin(t);e=2/n;u=np.array([np.cos(w),0,-np.sin(w)]);v=np.array([0,np.cos(np.radians(ti)),np.sin(np.radians(ti))]);P=np.array([X,Y,Z])+((a+d)*np.sign(c)*abs(c)**e)[:,None]*u+((b+d)*np.sign(q)*abs(q)**e)[:,None]*v;return P*[s,1,1]
def ext(q):return np.array([q[:,0].min(),q[:,0].max(),q[:,1].min(),q[:,1].max()])
def surf(f,X):# 얼굴 겉면의 앞 깊이
    from hair import cast
    O=np.c_[X[:,0],X[:,1],np.full(len(X),-.12)];t=cast(O,np.tile([0,0,1.],(len(X),1)),f.P,TRI);return O[:,2]+t
def along(f,px,x):# 그림의 점을 지나는 눈길이 옆면(x 고정)과 만나는 자리
    px=np.asarray(px,float);o=np.zeros(2)
    for _ in range(4):
        q=px-o-f.L[168];vx,vy=q[0]*S_,-q[1]*S_;A=np.array([[f.Rh[0,1],f.Rh[0,2]],[f.Rh[1,1],f.Rh[1,2]]]);y,z=np.linalg.solve(A,[vx-f.Rh[0,0]*x,vy-f.Rh[1,0]*x]);X=np.array([x,y,z]);o=f.res(X[None])[0]
    return X
def fit(f):
    g=GL[f.i];ta,tb=np.array(g['A'],float),np.array(g['B'],float);ra=lambda p:np.r_[ext(f.px(ring(p,-1,g['n'],64)))-ta,ext(f.px(ring(p,1,g['n'],64)))-tb,(p[5]-np.radians(7))*40]
    s=least_squares(ra,[.045,-.02,.012,.034,.031,np.radians(7)],x_scale=[.01,.01,.01,.01,.01,.1]);p=s.x.copy();er=abs(s.fun[:8]).max()
    # 살에서 2mm 넘게 띄움
    R=ring(p,-1,g['n']);z=surf(f,R);cl=np.nanmin(np.where(np.isnan(z),9,R[:,2]-z));mv=max(0,.0022-cl);p[2]+=mv;R=ring(p,-1,g['n']);hw=f.hw
    h=along(f,g['h'],R[:,0].min());j=int(np.argmin(abs(R[:,1]-h[1])+9*(R[:,0]>-p[0])));H_=np.array([R[:,0].min()-.001,h[1],R[j,2]-.001]);e=along(f,g['e'],-hw-.002)
    ez=f.zx+.004;k=(ez-H_[2])/(e[2]-H_[2]);E=np.array([-max(hw+.002,-H_[0]-.004) if g.get('over') else -(hw-.003),np.clip(H_[1]+(e[1]-H_[1])*k,f.eye-.010,f.eye+.024),ez])
    i_=ring(p,-1,g['n'],360);Y=(p[1]+0);yb=along(f,(g['A'][1],g['b']),R[:,0].max())[1];q=i_[(i_[:,0]>-p[0])];I=q[np.argmin(abs(q[:,1]-yb))];zn=np.nan_to_num(surf(f,np.array([[0,I[1]+.003,0]])),nan=-.01)[0];Bz=max(I[2]+.0012,zn+.003)
    return dict(p=p,g=g,R=R,H=H_,E=E,I=I,B=np.array([0,I[1]+.0035,Bz]),er=er,mv=mv)
def lines(f,q):# 그림에 비친 안경의 줄들: (점들, 두께)
    m=np.array([-1,1,1]);g=q['g'];el=lambda A:np.stack([(A[0]+A[1])/2+(A[1]-A[0])/2*np.sign(c_:=np.cos(t))*abs(c_)**(2/g['n']),(A[2]+A[3])/2+(A[3]-A[2])/2*np.sign(s_:=np.sin(t))*abs(s_)**(2/g['n'])],1) if (t:=np.linspace(0,2*np.pi,73)) is not None else 0;o=[(el(g['A']),g['t']),(el(g['B']),g['t'])]
    b=np.stack([q['I'],(q['I']+q['B'])/2+[0,.001,0],q['B'],(q['I']*m+q['B'])/2+[0,.001,0],q['I']*m]);o.append((f.px(b),g['bt']+1));T=np.stack([q['H']+(q['E']-q['H'])*k for k in np.linspace(0,1,9)]);h,e=np.array(g['h'],float),np.array(g['e'],float);return o+[(np.stack([h+(e-h)*k for k in np.linspace(0,1.25,9)]),g['k']),(f.px(T*m),g['k'])]
def pull_(c,w,lv=8):
    from bake import pull
    return pull(c,w,lv)
def wipe(i,k,c,a,f=None):# 그림의 가까운 쪽 반에서 안경을 지움. 살은 살빛으로, 머리카락에 걸친 다리는 머리카락 빛으로(먼 쪽 반은 쓰지 않음)
    f=f or geom(i,0);q=fit(f);g=q['g'];M=np.zeros(c.shape[:2],np.uint8);L=lines(f,q);dr=lambda p,t,m=M:cv2.polylines(m,[np.round(p*8).astype(np.int32)],False,255,int(round(t)),cv2.LINE_8,3)
    for j,(p,t) in enumerate(L[:4]):dr(p,t+(5 if j<2 else 5))
    y,x=np.mgrid[:c.shape[0],:c.shape[1]];A=g['A'];K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));t0=np.array([int(TONES[i][4:6],16),int(TONES[i][2:4],16),int(TONES[i][0:2],16)],np.float32);W=np.array([.1,.6,.3]);lum=(c@W)/(t0@W)
    # 줄에 이어진, 살빛과 다른 점까지(눈과 눈썹은 그대로)
    df=np.abs(c-t0).sum(-1);wide=np.zeros_like(M);[dr(p,t+16,wide) for p,t in L[:4]];eye=np.zeros_like(M);cv2.fillPoly(eye,[np.round(f.L[[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7]]).astype(np.int32)],1);br=np.zeros_like(M);cv2.fillPoly(br,[np.round(f.L[[70,63,105,66,107,55,65,52,53,46]]).astype(np.int32)],1)
    ed=cv2.dilate(eye,K(6));bd=cv2.dilate(br,K(4));cand=((df>40)&(wide>0)&(ed<1)&(bd<1)&(a>200)).astype(np.uint8);z=(M>0).astype(np.uint8)
    for _ in range(5):z=cv2.dilate(z,K(2))&(cand|z)
    M=np.maximum(M,cv2.dilate(z,K(1))*255);bw=2.2 if g['t']<6 else 1.;M[(br>0)&(lum<.55)&(cv2.distanceTransform(br,cv2.DIST_L2,5)>bw)]=0
    # 코받침과 다리 밑 그늘
    xi=A[1];cy=(A[2]+A[3])/2;M[(x>xi-(24 if g['t']>7 else 17))&(x<xi+5)&(y>cy-10)&(y<cy+28)&(((x-(A[0]+A[1])/2)/((A[1]-A[0])/2+3))**2+((y-cy)/((A[3]-A[2])/2+3))**2<1)]=255
    p=L[3][0];sh=np.zeros_like(M);cv2.fillPoly(sh,[np.round(np.vstack([p,(p+[0,20 if g['k']>8 else 12])[::-1]])).astype(np.int32)],1);M[(sh>0)&(lum>.55)]=255;mid=np.interp(y[:,0],np.sort(f.L[MID][:,1]),f.L[MID][np.argsort(f.L[MID][:,1]),0]);M[x>mid[:,None]+8]=0
    m=M>0;sk=skinlike(c,i)&(a>200)&(lum>.86)&(lum<1.09)&~(cv2.dilate(M,K(2))>0)&(cv2.dilate(eye|br,K(3))<1);hr=(a>200)&(lum<.5)&~(cv2.dilate(M,K(1))>0)&(x<A[0]-6)&(bd<1);d=lambda g_:cv2.distanceTransform((~g_).astype(np.uint8),cv2.DIST_L2,5);wh=(d(hr)<d(sk));ex=int(g['e'][0]);r0=np.where(M[:,max(0,ex-10):ex+11].any(1))[0];r0=r0[(r0>g['e'][1]-30)&(r0<g['e'][1]+40)]
    if len(r0):# 다리가 지나던 줄의 머리카락 끝은 바로 위와 아래를 이어서
        lo,hi=r0.min()-3,r0.max()+4;E_=[]
        for r in range(max(0,lo-4),hi+5):
            if lo<r<hi:continue
            v_=np.r_[0,cv2.dilate(hr[r:r+1,:int(A[0])-6].astype(np.uint8),np.ones((1,3)))[0],0];d_=np.diff(v_.astype(int));s_,n_=np.where(d_>0)[0],np.where(d_<0)[0];n_=n_[(n_-s_)>5]
            if len(n_):E_.append((r,n_[np.argmin(abs(n_-ex))]))
        E_=np.array([e_ for e_ in E_ if e_[1]>ex-60]);R_=np.arange(660);
        if len(E_)>3:u_=E_[E_[:,0]<=lo];l_=E_[E_[:,0]>=hi];xe=np.interp(R_,[lo,hi],[np.median(u_[:,1]) if len(u_) else ex,np.median(l_[:,1]) if len(l_) else ex]);wh=np.where((R_[:,None]>lo-1)&(R_[:,None]<hi+1),x<xe[:,None],wh)
    wh=cv2.GaussianBlur(wh.astype(np.float32),(0,0),1.)[...,None]
    fl=pull_(c,sk.astype(np.float32))*(1-wh)+pull_(c,hr.astype(np.float32))*wh if hr.sum()>50 else pull_(c,sk.astype(np.float32));w=cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)[...,None];w=np.maximum(w,m[...,None]*.92);return (c*(1-w)+fl*w).astype(np.float32),a,M
# 고리 귀걸이: 귓불의 자리(칸의 점), 반지름(점), 굵기(점)와 빛깔
HOOP={4:(198,364,20,3.2,'#d9b48c'),20:(199,390,13,3,'#c9b2a4'),12:(188,379,16,3,'#e3c7a6')}
def pack_glass(i):# 화면에서 쓸 숫자들(길이 1e-5 m, 각 1e-4)
    f=geom(i,0);q=fit(f);g=q['g'];p=q['p'];U=lambda v:[int(round(x*1e5)) for x in np.ravel(v)]
    return [*U(p[:5]),int(round(p[5]*1e4)),int(g['n']*100),*U([g['t']*S_]),*U(q['H']),*U(q['E']),*U([g['k']*S_]),*U(q['I']),*U(q['B']),*U([g['bt']*S_]),g.get('over',0),*[int(c[1:],16) for c in g['c']]]
