# 머리카락: 바깥 껍질 하나 + 둘레로 펼친 그림(색과 뚫린 자리)
from geo import *
TY=[t.split()[2] for t in FT]
# 짧게 민 옆머리는 살빛에 가까워 저절로 갈리지 않으므로 손으로 적어 둠
FADE={41:[[130,190],[262,183],[256,243],[230,270],[222,322],[208,332],[202,300],[178,274],[146,276]]}
K_=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
TIED=('low','bun','pony','braid')
NP=96;ND=16;KA=NP/64;KJ=ND/12;PHI=np.radians(np.arange(NP+1)*360/NP-180)
# 머리카락이 가로지르는 귀는 둘레를 손으로 적어 둠(걸친 머리카락까지 귀 그림에 그대로 둠)
EAR={0:[(176,267),(188,271),(193,281),(192,300),(191,330),(188,355),(182,356),(172,346),(162,331),(156,313),(155,296),(159,280),(167,270)],
 4:[(153,303),(156,320),(162,335),(171,349),(180,362),(190,371),(201,376),(214,374),(221,362),(222,345),(216,318),(206,296),(192,284),(178,287),(163,293)],
 6:[(176,270),(188,275),(194,286),(193,300),(192,325),(192,346),(190,366),(184,365),(173,353),(163,340),(157,323),(153,306),(155,290),(163,276)],
 18:[(180,302),(193,307),(201,318),(212,327),(214,339),(208,354),(204,371),(198,389),(190,390),(178,376),(167,361),(162,344),(160,327),(161,315),(168,305)],
 20:[(166,368),(179,355),(192,349),(206,347),(214,353),(220,372),(222,386),(217,398),(206,400),(195,395),(182,386),(172,377)]}
# 귀의 갈래: 0 두 귀 모두 보임(짧거나 묶은 머리) · 1 가까운 쪽만 귀 뒤로 넘김 · 2 머리카락 사이로 나온 귀(머리카락 위에 얹음)
OVERHAIR=(0,4,6)
def ear_kind(f):return 0 if f.i not in EAR or TY[f.i] in TIED else 2 if f.i in OVERHAIR else 1
def ear_mask(f):# 그려진 귀 한 덩어리. 머리카락에 가려 조금만 보이면 없음
    if f.i in EAR:return poly(np.array(EAR[f.i],float)).astype(np.uint8)
    m=f.m;E=m['side']&(np.arange(660)[:,None]>f.L[33,1]-46)&(np.arange(660)[:,None]<f.L[61,1]+14);E=cv2.morphologyEx(E.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8));n,lb,st,_=cv2.connectedComponentsWithStats(E)
    if n<2:return None
    k=1+int(st[1:,4].argmax());ar=st[k,4]
    if not 1500<ar<9000 or st[k,3]<56:return None
    return (lb==k).astype(np.uint8)
def t0_dark(p):return np.median(p[:,0])<45
def refine(f,M):# 머리카락과 살의 경계: 앞머리 그늘처럼 살빛에 가까운 점은 살로
    c=f.m['c'];q=lab(c);A=f.m['A'];t=TONES[f.i];T0=lab(np.float32([[[int(t[4:6],16),int(t[2:4],16),int(t[0:2],16)]]]))[0,0];core=cv2.erode(M.astype(np.uint8),np.ones((9,9),np.uint8))>0
    f.dh=f.ds=None
    if core.sum()<400:return M
    px=q[core].astype(np.float32);px=px[np.random.default_rng(1).integers(0,len(px),4000)];_,_,ce=cv2.kmeans(px,6,None,(3,30,.5),2,cv2.KMEANS_PP_CENTERS);ce=[e for e in ce if not(e[0]>40 and np.hypot(e[1],e[2])>.5*np.hypot(T0[1],T0[2]) and t0_dark(q[core]))] or list(ce);dh=np.min([np.sqrt(((q-e)**2).sum(-1)) for e in ce],0)
    ds=np.min([np.sqrt((((q-T0*[k,1,1]-[0,(1-k)*18,(1-k)*8]))**2*[1,1,1]).sum(-1)) for k in(1,.9,.8,.7)],0);sk=(ds<dh*.9)&(ds<30)
    near=cv2.dilate((A&~M).astype(np.uint8)|(f.m['face']).astype(np.uint8),np.ones((21,21),np.uint8))>0;bad=(sk&near&M).astype(np.uint8)
    # 경계에서 이어진 살빛만 뺌
    f.dh,f.ds=dh,ds
    n,lb=cv2.connectedComponents((bad|f.m['face'].astype(np.uint8)),connectivity=8);keep=np.unique(lb[f.m['face']]);bad=(bad>0)&np.isin(lb,keep[keep>0]);return M&~bad
def cast(O,D,V,F):# 점 O 에서 D 쪽으로 겉면까지의 가장 먼 거리(없으면 nan)
    a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]];e1,e2=b-a,c-a;o=np.full(len(D),np.nan)
    for k in range(0,len(D),256):
        d=D[k:k+256,None];s=O[k:k+256,None]-a[None];p=np.cross(d,e2[None]);dt=(e1[None]*p).sum(-1);iv=1/np.where(abs(dt)<1e-12,1e-12,dt);u=(s*p).sum(-1)*iv;q=np.cross(s,e1[None]);v=(d*q).sum(-1)*iv;t=(e2[None]*q).sum(-1)*iv;ok=(u>=-1e-4)&(v>=-1e-4)&(u+v<=1.0002)&(t>.004)&(abs(dt)>1e-12);t=np.where(ok,t,-1).max(1);o[k:k+256]=np.where(t>0,t,np.nan)
    return o
class Hair:
    def __init__(h,f):
        h.f=f;m=f.m;A=m['A'];hair=(A&~m['face']).astype(np.uint8);K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
        # 턱선 같은 가는 테두리는 머리카락이 아님
        o=cv2.morphologyEx(hair,cv2.MORPH_OPEN,K(6));n,lb,st,_=cv2.connectedComponentsWithStats(o);o=np.isin(lb,[k for k in range(1,n) if st[k,4]>500]).astype(np.uint8);h.mask=(cv2.dilate(o,K(8))&hair)>0;h.A=A
        h.mask=refine(f,h.mask);h.ear=ear_mask(f)
        if f.i in FADE:h.mask=h.mask|poly(np.array(FADE[f.i],float))&A&~(h.ear>0)
        X_,Y_=np.meshgrid(np.arange(600),np.arange(660));L=f.L
        h.kind=ear_kind(f);warm=lambda M,hide:hide if f.dh is None else M&(hide|((f.ds<f.dh*1.05)&(f.ds<42))|((f.dh>11)&(cv2.dilate((m['face']|hide|(h.ear is not None)*(np.zeros((660,600),np.uint8) if h.ear is None else h.ear)>0).astype(np.uint8),np.ones((71,71),np.uint8))>0)))
        # 귀 자리까지 모두 머리카락으로 덮은 것
        z=A&(X_<L[234,0]+12)&(Y_>L[33,1]-60)&(Y_<L[61,1]+(60 if h.mask[int(L[152,1])-30:].any() else 6));hide=z&(cv2.dilate((m['face']&(X_<L[234,0]+30)).astype(np.uint8),K(5))>0)
        if h.ear is not None:e=cv2.dilate(h.ear,K(5))>0;z=z|e&A;hide=hide|e&A
        full=h.mask|(m['side']&A)|z;fw=warm(full,hide);h.full=(full,fw)
        if h.ear is None or h.kind==2:h.mask=full;f.warm=fw
        else:# 귀와 머리카락 사이의 실금은 머리카락으로
            e=h.ear>0;gap=(cv2.dilate(h.mask.astype(np.uint8),K(6))>0)&(cv2.dilate(h.ear,K(6))>0)&A&~e;h.mask=(h.mask&~(cv2.dilate(h.ear,K(1))>0))|gap;f.warm=warm(h.mask,gap)
        f.kx=f.hw/(.080 if f.f else .084);h.o=np.array([0,f.eye,f.zx]);h.yc=.030;h.top=.115 if f.f else .127
        ys,xs=np.where(h.mask);low=ys.max();h.long=bool(low>f.L[152,1]-20) and TY[f.i] not in('wolf',*TIED)
        # 껍질의 줄: 정수리에서 옆까지 반구, 그 아래는 곧게 떨어짐
        h.nd=ND;end=-.115 if not h.long else -((low-f.L[33,1])*S_)-.02;h.end=end;dr=int(round((h.yc-end)/.0135));h.nr=h.nd+dr;h.Y=np.r_[np.full(h.nd+1,np.nan),np.linspace(h.yc,end,dr+1)[1:]];h.PS=np.r_[np.linspace(0,np.pi/2,h.nd+1),np.full(dr,np.pi/2)]
        h.base=h.skull();h.T=np.full_like(h.base,.018)
    def skull(h):
        # 줄마다 살까지의 거리(반구는 가운데에서, 아래는 축에서). 실제 얼굴과 머리통의 겉면에서 잼
        f=h.f;h.sk=head_geo(f);V,F=h.sk[0],h.sk[1];n=NP+1;Y=np.where(np.isnan(h.Y),h.yc,h.Y);O=np.zeros((n,h.nr+1,3));O[...,1]=Y[None];O+=h.o;sp,cp=np.sin(h.PS)[None],np.where(np.isnan(h.Y),np.cos(h.PS),0)[None];D_=np.stack([sp*np.sin(PHI)[:,None],np.broadcast_to(cp,(n,h.nr+1)),sp*np.cos(PHI)[:,None]],-1)
        R=cast(O.reshape(-1,3),D_.reshape(-1,3),V,F).reshape(n,h.nr+1);a=abs(np.degrees(PHI))
        for j in range(h.nd+1,h.nr+1):
            y=h.Y[j];T_=np.arange(.02,.2,.001);q=np.array([T_[max(0,(np.hypot(T_*np.sin(p)/f.kx,T_*np.cos(p))<skull_r(f.f,np.arctan2(T_*np.sin(p)/f.kx,T_*np.cos(p)),np.full_like(T_,y))).sum()-1)] for p in PHI]);q=np.where((a>104)&(y>-.125),np.maximum(q,np.interp(y,*NB[1 if f.f else 0])+.0015),np.nan);R[:,j]=np.fmax(R[:,j],q);R[:,j]=np.where(np.isnan(R[:,j]),R[:,j-1],R[:,j])
            if h.long:R[:,j]=np.maximum(R[:,j],R[:,j-1]-.004)
        R=(R+R[::-1])/2;W=gaussian_filter1d(gaussian_filter1d(np.concatenate([R[:-1]]*3,0),.8*KA,axis=0),.7*KJ,axis=1,mode='nearest')[NP:2*NP+1];return np.maximum(W,R-.002)
    def pos(h,T=None):
        T=h.T if T is None else T;R=h.base+T;P=np.zeros((NP+1,h.nr+1,3));s,c=np.sin(PHI)[:,None],np.cos(PHI)[:,None];sp,cp=np.sin(h.PS)[None],np.cos(h.PS)[None];P[...,0]=R*sp*s;P[...,2]=R*sp*c;P[...,1]=np.where(np.isnan(h.Y)[None],h.yc+R*cp,np.nan_to_num(h.Y)[None]);return P+h.o
    def fit(h,it=28):
        f=h.f;A=h.A;c0=f.raw((h.o+[0,h.yc,0])[None])[0];ys,xs=np.where(A);a=np.arctan2(xs-c0[0],-(ys-c0[1]));r=np.hypot(xs-c0[0],ys-c0[1])
        # 위쪽 반: 가운데에서 본 각도마다 그림의 끝. 삐친 끝은 눌러서 덩어리의 테두리만
        BN=73;al=np.radians(np.linspace(-108,108,BN));t=np.zeros(BN)
        for k,x in enumerate(al):
            g=abs(a-x)<np.radians(1.6);t[k]=r[g].max() if g.any() else np.nan
        t=np.interp(np.arange(BN),np.arange(BN)[~np.isnan(t)],t[~np.isnan(t)]);t=np.array([np.percentile(t[max(0,k-3):k+4],38) for k in range(BN)]);t=gaussian_filter1d(t,1.6);h.tg=(al,t,c0)
        # 아래쪽: 줄마다 머리카락의 왼끝 · 오른끝
        M=h.mask;XL=np.full(660,np.nan);XR=np.full(660,np.nan)
        for y in range(int(c0[1]),660):
            q=np.where(M[y])[0]
            if len(q)>14:
                e=np.where(A[y])[0]
                if q[0]-e[0]<10:XL[y]=np.percentile(q,1.5)
                if e[-1]-q[-1]<10 and q[-1]>f.L[152,0]:XR[y]=np.percentile(q,98.5)
        nn=lambda v:np.array([np.nanmean(v[max(0,y-9):y+10]) if (~np.isnan(v[max(0,y-9):y+10])).sum()>5 else np.nan for y in range(660)])
        import warnings;warnings.simplefilter('ignore');XL,XR=nn(XL),nn(XR);h.XL,h.XR=XL,XR;drop=np.arange(h.nr+1)>h.nd
        for n in range(it):
            Q=h.pos();q=f.raw(Q);d=q-c0;an=np.arctan2(d[...,0],-d[...,1]);ra=np.hypot(d[...,0],d[...,1]);dT=np.zeros_like(h.T);up=~drop|(np.nan_to_num(h.Y,nan=1)>-.01)
            k=np.clip(np.round((an-al[0])/(al[1]-al[0])).astype(int),0,BN-1);env=np.zeros(BN);np.maximum.at(env,k[:,up].ravel(),ra[:,up].ravel());env=np.maximum(env,np.maximum(np.r_[env[1:],0],np.r_[0,env[:-1]])*.985);w=np.exp(-((env[k]-ra)/20)**2)*(abs(an)<np.radians(100));dl=(t-env)[k]*S_;dT=np.where(up[None],w*dl,0)
            y=np.clip(q[...,1].round().astype(int),0,659);x=q[...,0];eL=np.full(660,1e9);eR=np.full(660,-1e9)
            for j in range(h.nr+1):
                if up[j]:continue
                l=x[:,j].min();r_=x[:,j].max();yl=y[x[:,j].argmin(),j];yr=y[x[:,j].argmax(),j]
                if not np.isnan(XL[yl]):dT[:,j]+=np.exp(-((x[:,j]-l)/20)**2)*(l-XL[yl])*S_
                if not np.isnan(XR[yr]):dT[:,j]+=np.exp(-((r_-x[:,j])/20)**2)*(XR[yr]-r_)*S_
            dm=dT[::-1];dT=np.where(abs(dm)>abs(dT),dm,dT);h.T=h.T+.55*dT
            T=np.concatenate([h.T[:-1]]*3,0);T=gaussian_filter1d(gaussian_filter1d(T,1.5*KA,axis=0),.8*KJ,axis=1,mode='nearest')[NP:2*NP+1];T=(T+T[::-1])/2;T[:,0]=T[:-1,0].mean();h.T=np.clip(T,.005,.16)
            if n>it*.3:h.T=h.natural(h.T,.35)
        h.T=h.natural(h.T,1)
        if f.i in FADE:
            q=f.px(h.pos());pl=cv2.GaussianBlur(cv2.dilate(poly(np.array(FADE[f.i],float)).astype(np.uint8),K_(5)).astype(np.float32),(0,0),3);w=cv2.remap(pl,q[...,0].astype(np.float32),q[...,1].astype(np.float32),cv2.INTER_LINEAR);w=np.where(PHI[:,None]<0,w,0);w=np.maximum(w,w[::-1]);h.fade=w
        # 정수리 둘레의 턱을 고르게
        for n in range(2):
            T=np.concatenate([h.T[:-1]]*3,0);T=gaussian_filter1d(gaussian_filter1d(T,3.2*KA,axis=0),1.1*KJ,axis=1,mode='nearest')[NP:2*NP+1];w=1-sm(h.nd*.66,h.nd,np.arange(h.nr+1))[None];h.T=h.T*(1-w)+T*w;h.T[:,0]=h.T[:-1,0].mean()
        if f.i in FADE:h.T=h.T*(1-h.fade)+np.minimum(h.T,.0035)*h.fade
        if h.kind==2:h.tuck()
        return h
    def tuck(h):# 머리카락 위로 나온 귀: 귀 둘레의 머리카락은 뒤로 넘겨 머리에 붙음
        f=h.f;be=np.radians(16);ew=np.array([-np.sin(be),0,-np.cos(be)]);ey=np.array([0,1.,0]);E0=f.P[234]+[.004,0,-.004];p0=f.px(E0[None])[0];M=np.array([[f.Rh[0]@ew,f.Rh[0]@ey],[f.Rh[1]@ew,f.Rh[1]@ey]])/S_
        c=np.array(EAR[f.i],float);c=np.linalg.solve(M,np.stack([c[:,0]-p0[0],-(c[:,1]-p0[1])])).T;c=E0+c[:,:1]*ew+c[:,1:]*ey-h.o;a=np.arctan2(c[:,0],c[:,2]);y=c[:,1];ac,yc=(a.min()+a.max())/2,(y.min()+y.max())/2;ra=max(.010,(a.max()-a.min())/2*.085);ry=(y.max()-y.min())/2
        Y=np.where(np.isnan(h.Y),h.yc+.09*np.cos(h.PS),h.Y)[None];R=h.base+.01
        for s in(1,-1):
            da=((s*PHI-ac+np.pi)%(2*np.pi)-np.pi)[:,None]*R;d=np.hypot(da/ra,(Y-yc)/ry);k=1.15+3.6*sm(.2,1.1,-da/ra);lim=.003+np.maximum(0,d-1.05)*min(ra,ry)*k;h.T=np.minimum(h.T,lim)
        T=np.concatenate([h.T[:-1]]*3,0);T=gaussian_filter1d(gaussian_filter1d(T,.8*KA,axis=0),.5*KJ,axis=1,mode='nearest')[NP:2*NP+1];h.T=np.minimum(h.T*.5+T*.5,h.T+.004)
    def natural(h,T,k):# 그림에 나오지 않은 뒤통수와 옆: 사람 머리의 두께를 넘지 않게
        a=abs(np.degrees(PHI))[:,None];y=np.nan_to_num(h.Y,nan=.05)[None];dome=sm(np.radians(18),np.radians(62),h.PS)[None]
        cap=np.interp(y,[-.25,-.10,0,.05],[.014,.022,.027,.030]) if h.long else np.interp(y,[-.10,-.08,-.05,-.02,.02,.05],[.0025,.0035,.008,.014,.020,.023]);side=.031;w=sm(126,156,a)*dome;T=T*(1-k*w)+np.minimum(T,cap)*k*w
        # 정수리에서 뒤통수까지는 둥글게
        R=h.base+T;Rt=R[:,:1].mean();Rb=R[:,h.nd:h.nd+1];n=2.3;s_,c_=np.sin(h.PS)[None],np.cos(h.PS)[None];ro=(np.abs(s_/Rb)**n+np.abs(c_/Rt)**n)**(-1/n);wd=sm(75,150,a)*(np.arange(h.nr+1)<=h.nd)[None];T=T*(1-k*wd)+np.maximum(T,ro-h.base)*k*wd
        if not h.long:q=sm(108,128,a)*sm(.0,-.03,y);T=T*(1-k*q)+np.minimum(T,cap*1.7)*k*q
        w=sm(64,80,a)*(1-sm(102,118,a))*dome;return T*(1-k*w)+np.minimum(T,side)*k*w
    def overlay(h):
        f=h.f;c=f.m['c']*(f.m['a'][...,None]/255.)+(1-f.m['a'][...,None]/255.)*230;v=c.astype(np.uint8).copy();q=f.raw(h.pos()).round().astype(int)
        for i in range(0,NP,6):cv2.polylines(v,[q[i].reshape(-1,1,2)],False,(0,120,230),1,cv2.LINE_AA)
        for j in range(1,h.nr+1):cv2.polylines(v,[q[:,j].reshape(-1,1,2)],False,(200,90,0),1,cv2.LINE_AA)
        return v
