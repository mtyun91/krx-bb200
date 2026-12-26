# 머리카락 그림을 껍질에 펼침
from hair import *
HW,HH=1024,448
def pull(c,w,lv=9):# 빈 자리를 둘레 색으로 메움(밀고 당기기). c (h,w,3) w (h,w)
    c=c.astype(np.float32);w=w.astype(np.float32);C,Ws=[c*w[...,None]],[w]
    for _ in range(lv):
        if min(C[-1].shape[:2])<2:break
        C.append(cv2.pyrDown(C[-1]));Ws.append(cv2.pyrDown(Ws[-1]))
    x=C[-1]/np.maximum(Ws[-1],1e-6)[...,None]
    for a,b in zip(C[-2::-1],Ws[-2::-1]):
        u=cv2.resize(x,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR);k=np.clip(b,0,1)[...,None];x=a/np.maximum(b,1e-6)[...,None]*k+u*(1-k);x=np.where(b[...,None]>1e-5,x,u)
    return x
def sample(img,q):return cv2.remap(img.astype(np.float32),q[...,0].astype(np.float32),q[...,1].astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
class Bake:
    def __init__(b,h):
        b.h=h;b.col,b.al=b.prep(h,h.mask,h.f.warm);b.col2,b.al2=b.prep(h,*h.full) if h.kind==1 else (b.col,b.al);b.grid()
    def prep(b,h,M,warm):
        f=h.f;c=f.m['c'];A=h.A;K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
        dA=cv2.distanceTransform(A.astype(np.uint8),cv2.DIST_L2,5);warm=warm.copy()
        if f.i in FADE:warm&=~poly(np.array(FADE[f.i],float))
        good=M&(dA>9)&~(cv2.dilate(warm.astype(np.uint8),K(3))>0);col=pull(c,good.astype(np.float32));col[good]=c[good]
        # 뚫린 자리: 머리카락 1, 살 0. 그림 밖은 그 줄의 바깥이면 머리카락으로 봄
        al=M.astype(np.float32);X=np.arange(600)
        for y in range(660):
            q=np.where(M[y])[0];e=np.where(A[y])[0]
            if len(q)<4:continue
            if q[0]-e[0]<12:al[y,(X<q[0]+6)&(X>q[0]-(200 if y<f.L[2,1] else 16))]=1
            if e[-1]-q[-1]<12 and q[-1]>f.L[4,0]:al[y,(X>q[-1]-6)&(X<q[-1]+(200 if y<f.L[2,1] else 16))]=1
        top=np.where(M.any(1))[0].min()
        for x in range(600):
            q=np.where(M[:,x])[0]
            if len(q) and q[0]<f.L[10,1]+40 and not A[:q[0],x].any():al[:q[0]+6,x]=1
        al[:top+8]=1;return col,cv2.GaussianBlur(al,(0,0),.8)
    def grid(b):
        # 그림 한 점 한 점의 입체 자리와 바깥 방향
        h=b.h;b.L1=.165;b.L2=h.yc-h.end;b.jd=b.L1/(b.L1+b.L2)*HH;v=np.arange(HH)+.5;j=np.where(v<b.jd,v/b.jd*h.nd,h.nd+(v-b.jd)/(HH-b.jd)*(h.nr-h.nd));i=(np.arange(HW)+.5)/HW*NP;ii,jj=np.meshgrid(i,j)
        P=h.pos();Q=np.stack([map_coordinates(P[...,k],[ii,jj],order=1,mode='nearest') for k in range(3)],-1);b.Q=Q;b.phi=ii/NP*2*np.pi-np.pi;b.row=jj
        d1=np.gradient(Q,axis=1);d2=np.gradient(Q,axis=0);n=np.cross(d2,d1);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-12;out=Q-(h.o+[0,h.yc,0]);s=np.sign((n*out).sum(-1).mean());b.N=n*s
    def seen(b):
        f=b.h.f;V=f.Rh[2];b.d1=(b.N*V).sum(-1);Qm=b.Q*[-1,1,1];Nm=b.N*[-1,1,1];b.d2=(Nm*V).sum(-1);q1=f.px(b.Q);q2=f.px(Qm)
        b.c1=np.dstack([sample(b.col,q1),sample(b.al,q1)]);b.c2=np.dstack([sample(b.col2,q2),sample(b.al2,q2)]);b.q1,b.q2=q1,q2
