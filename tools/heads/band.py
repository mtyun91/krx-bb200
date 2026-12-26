# 가장자리 띠: 껍질 바깥으로 삐친 머리카락 끝과 그려진 테두리를, 그림에서 떼어 껍질 둘레에 붙임
from ovl import *
from glass import GL
NR=44;BT0,BT1=-10,56;BW=1024
def runs(ok,gap):# 고리에서 가장 긴 이어진 토막(작은 틈은 건너뜀)
    n=len(ok);o=np.r_[ok,ok,ok].astype(np.uint8);o=cv2.morphologyEx(o[None],cv2.MORPH_CLOSE,np.ones((1,2*gap+1),np.uint8))[0];best=(0,0);s=None
    for k in range(3*n):
        if o[k] and s is None:s=k
        if (not o[k] or k==3*n-1) and s is not None:
            if k-s>best[1]-best[0]:best=(s,k)
            s=None
    a,b=best;return np.arange(a,min(b,a+n))%n
def hairpix(f,h,bun=None):# 그림에서 머리카락에 이어진 점(테두리와 삐친 끝까지)
    A=f.m['A'];K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));no=f.m['face'].copy()
    if h.ear is not None:no|=cv2.dilate(h.ear,K(5))>0
    D_=A&(~no|h.mask);x=h.mask.astype(np.uint8)
    for _ in range(16):x=cv2.dilate(x,K(3))&D_.astype(np.uint8)
    f.lens=np.zeros((660,600),bool)
    if f.i in GL:# 먼 쪽 안경알과 다리 끝이 덮은 자리: 위아래 머리카락의 바깥 선을 이어 머리카락으로 되돌림
        x0,x1,y0,y1=GL[f.i]['B'];Y,X=np.mgrid[:660,:600];cy=(y0+y1)/2;M=(np.abs((X-(x0+x1)/2)/((x1-x0)/2+8))**2.2+np.abs((Y-cy)/((y1-y0)/2+8))**2.2<1)|((X>x1-8)&(X<x1+34)&(Y>cy-44)&(Y<cy+16));M&=X>f.L[263,0]-14;f.lens=M
        o=lambda rs:[int(np.where(x[r]&~M[r]&(np.arange(600)>f.L[263,0]-20))[0].max(initial=-1)) for r in rs];t,b_=[np.median([v for v in q if v>0]) if sum(v>0 for v in q)>2 else -1 for q in(o(range(int(y0)-16,int(y0)-9)),o(range(int(y1)+9,int(y1)+16)))]
        if t>0 and b_>0:x[M]=((X<=t+(b_-t)*np.clip((Y-y0)/(y1-y0),0,1))&~f.m['face'])[M]
        else:x[M]=0
    if bun:cv2.circle(x,(bun[0],bun[1]),int(bun[2]*1.32),0,-1)
    return x>0
def band(f,h,b,bun=None):
    pad=60;S=shell_mask(f,h,b,pad);cs,_=cv2.findContours(S,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(cs,key=cv2.contourArea)[:,0].astype(float)-pad;c=c[::2];n=len(c);g=lambda v,s:gaussian_filter1d(v,s,axis=0,mode='wrap');c=g(c,5);t=np.gradient(g(np.vstack([c[-9:],c,c[:9]]),4),axis=0)[9:-9];t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9;nn=np.stack([t[:,1],-t[:,0]],1);cen=c.mean(0)
    if ((c-cen)*nn).sum()<0:nn=-nn
    D_=hairpix(f,h,bun);Df=np.pad(D_,pad).astype(np.float32);A=np.pad(f.m['A'],pad);at=lambda M,p:M[np.clip(np.round(p[...,1]).astype(int)+pad,0,M.shape[0]-1),np.clip(np.round(p[...,0]).astype(int)+pad,0,M.shape[1]-1)]
    near=np.stack([at(Df,c+nn*k) for k in(-9,-6,-3,0,3)],0).max(0)>.5;out=at(A,c+nn*34)<1;face=at(np.pad(f.m['face'],pad),c-nn*3)
    ok=near&~face&((nn[:,1]<.72)|(c[:,1]<f.L[33,1]));ok&=~((c[:,1]>f.L[33,1]+10)&(at(np.pad(f.m['face'],pad),c+nn*8)));ok&=~((c[:,1]>f.L[61,1])&(nn[:,1]>.5))
    r=runs(ok,14);p=c[r];q=nn[r];L=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    # 왼쪽 아래에서 정수리를 지나 오른쪽으로
    if p[0,0]>p[-1,0]:p,q=p[::-1],q[::-1];L=L[-1]-L[::-1]
    s=np.linspace(0,L[-1],NR);ip=lambda v,x:np.stack([np.interp(x,L,v[:,k]) for k in range(v.shape[1])],1);C=ip(p,s);N=ip(q,s);N/=np.linalg.norm(N,axis=1,keepdims=True)
    # 펼친 그림: 마디 사이는 곧게(입체의 면과 같게)
    u=(np.arange(BW)+.5)/BW*(NR-1);k=np.minimum(u.astype(int),NR-2);w=(u-k)[:,None];Cu=C[k]*(1-w)+C[k+1]*w;Nu=N[k]*(1-w)+N[k+1]*w;tt=np.arange(BT0,BT1)+.5;Q=Cu[None]+Nu[None]*tt[:,None,None]
    a=np.where(f.lens,1,f.m['a']/255.)*cv2.GaussianBlur(D_.astype(np.float32),(0,0),.6);src=(f.m['a']>200)&D_&~cv2.dilate(f.lens.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)&(True if h.ear is None else cv2.dilate(h.ear,np.ones((13,13),np.uint8))==0);col=pull(f.m['c'],src.astype(np.float32),6);col[src]=f.m['c'][src];sm_=lambda M,bv:cv2.remap(M.astype(np.float32),Q[...,0].astype(np.float32),Q[...,1].astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=bv);st=np.dstack([sm_(col,(0,0,0)),sm_(a.astype(np.float32),0)]);st[...,:3]=np.where(st[...,:3].sum(-1,keepdims=True)<9,col[D_].mean(0),st[...,:3])
    # 두 끝은 비스듬히 줄임. 안쪽은 늘 머리카락
    e=np.minimum(np.arange(BW),BW-1-np.arange(BW))*L[-1]/BW;st[...,3]*=sm(-2,3,e[None]*.9-tt[:,None]+4)
    # 띠의 입체 자리: 그 방향에서 껍질의 테두리가 놓인 깊이
    P=h.pos().reshape(-1,3);NP_=np.stack([cv2.resize(b.N[...,j].astype(np.float32),(NP+1,h.nr+1),interpolation=cv2.INTER_AREA).T for j in range(3)],-1).reshape(-1,3);V=f.Rh[2];edge=np.abs(NP_@V)<.45;pq=f.px(P[edge]);pz=P[edge]@V;d=((C[:,None]-pq[None])**2).sum(-1);m=d.min(1,keepdims=True);ww=np.exp(-(d-m)/(2*9.**2));z=(ww*pz).sum(1)/ww.sum(1);z=gaussian_filter1d(z,1.6,mode='nearest')
    def lift(px):# 그림의 점과 깊이 → 입체
        o=np.zeros_like(px)
        for _ in range(3):v=np.stack([(px[:,0]-o[:,0]-f.L[168,0])*S_,-(px[:,1]-o[:,1]-f.L[168,1])*S_,z],1);X=v@f.Rh;o=f.res(X)
        return X
    I_,O_=lift(C+N*BT0),lift(C+N*BT1);G=np.arctan2(C[:,0]-h.tg[2][0],-(C[:,1]-h.tg[2][1]))
    # 옆모습의 띠: 한가운데 면에서 뒷목 → 정수리 → 이마. 같은 그림을 각도로 맞추어 씀
    X=h.pos();cov=lambda a,j:b.A3[int(np.clip(b.jd*j/h.nd if j<=h.nd else b.jd+(j-h.nd)/(h.nr-h.nd)*(HH-b.jd),0,HH-1)),int(np.clip(a/NP*HW,0,HW-1))]>.5
    jb=max([j for j in range(h.nr+1) if cov(1,j)] or [h.nd]);jf=max([j for j in range(h.nr+1) if all(cov(NP//2,k) for k in range(j+1))] or [1]);m_=np.vstack([X[0,jb:0:-1],X[NP//2,:jf+1]])[:,1:];m_=np.stack([np.interp(np.linspace(0,1,140),np.linspace(0,1,len(m_)),m_[:,k]) for k in(0,1)],1);m_=gaussian_filter1d(m_,3,axis=0,mode='nearest');Lm=np.r_[0,np.cumsum(np.hypot(*np.diff(m_,axis=0).T))];mm=np.stack([np.interp(np.linspace(0,Lm[-1],NR),Lm,m_[:,k]) for k in(0,1)],1);tg=np.gradient(mm,axis=0);tg/=np.linalg.norm(tg,axis=1,keepdims=True);no=np.stack([-tg[:,1]*-1,tg[:,0]*-1],1)*1.
    ce=np.array([h.o[1]+h.yc,h.o[2]]);no*=np.sign(((mm-ce)*no).sum(1).mean());th=np.arctan2(mm[:,1]-ce[1],mm[:,0]-ce[0]);gu=np.unwrap(G);us=np.interp(np.unwrap(th),gu,np.arange(NR)/(NR-1)) if np.all(np.diff(gu)>0) else np.interp(np.unwrap(th),np.maximum.accumulate(gu),np.arange(NR)/(NR-1))
    J0=np.c_[np.zeros(NR),mm+no*BT0*S_];J1=np.c_[np.zeros(NR),mm+no*BT1*S_]
    return dict(st=st,I=I_,O=O_,u=np.linspace(0,1,NR),J0=J0,J1=J1,uj=us,V=V,C=C,N=N)
