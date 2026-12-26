# 얼굴 그림(face/NN.webp)에서 살 · 머리카락 · 안경 자리를 가름
import sys,re,json,os,numpy as np,cv2
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];R=str(ROOT/'app/hq')+'/';OUT=ROOT/'work/heads';OUT.mkdir(parents=True,exist_ok=True)
# 자료: marks 얼굴마다 표시점 468개의 자리(그림 점 = 값/32) · turn 그린 방향 · tri 그 점을 잇는 삼각형 · mirror 좌우 짝 · skull_m/f 머리통 둘레
D=np.load(Path(__file__).with_name('data.npz'));L3D=D['marks'].astype(np.float64)/32;LM=L3D[...,:2]
TONES=re.search(r"TONES='([^']+)'",open(R+'people.js').read()).group(1).split()
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
BROW_T=[70,63,105,66,107,336,296,334,293,300]
def cell0(i,k):
    a=cv2.imread(R+'face/%02d.webp'%i,cv2.IMREAD_UNCHANGED)[:,k*600:k*600+600];return a[...,:3].astype(np.float32),a[...,3]
WIPED={}
def cell(i,k):# 안경은 따로 세우므로 그림에서 지운 것
    if (i,k) in WIPED:return WIPED[i,k]
    from glass import GL,wipe
    c,a=cell0(i,k)
    if i in GL:c,a,_=wipe(i,k,c,a)
    WIPED[i,k]=(c,a);return c,a
def lab(c):return cv2.cvtColor((c/255).astype(np.float32),cv2.COLOR_BGR2LAB)
def poly(pts,s=(660,600)):m=np.zeros(s,np.uint8);cv2.fillPoly(m,[np.round(pts).astype(np.int32)],1);return m>0
def skinlike(c,i):
    t=TONES[i];t=np.float32([[[int(t[4:6],16),int(t[2:4],16),int(t[0:2],16)]]]);T=lab(t)[0,0];q=lab(c);C0=np.hypot(T[1],T[2]);C=np.hypot(q[...,1],q[...,2]);h=np.degrees(np.arctan2(q[...,2],q[...,1]))-np.degrees(np.arctan2(T[2],T[1]))
    return (abs(h)<19)&(C>.5*C0)&(C<1.75*C0)&(q[...,0]>.56*T[0])&(q[...,0]<T[0]+9)
INNER=[9,107,66,105,63,70,46,143,116,123,147,192,135,169,150,149,176,148,152,377,400,378,379,394,364,416,376,352,345,372,276,300,293,334,296,336]
def masks(i):
    c,a=cell(i,1);L=LM[i];A=a>110;S=skinlike(c,i)&(a>200);Q=poly(L[OVAL]);Qi=cv2.erode(Q.astype(np.uint8),np.ones((9,9),np.uint8))>0
    bt=L[BROW_T];o=np.argsort(bt[:,0]);X=np.arange(600);yb=np.interp(X,bt[o,0],bt[o,1])-7;Y=np.arange(660)[:,None];low=Y>yb[None]
    # 살: 얼굴 안쪽에서 이어진 살빛
    S1=cv2.morphologyEx(S.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8));n,lb=cv2.connectedComponents(S1,connectivity=4);seed=Qi&low&(S1>0);ids,ct=np.unique(lb[seed],return_counts=True);good=[k for k,m in zip(ids,ct) if k and m>150];sk=np.isin(lb,good)
    # 턱선 아래까지: 얼굴 아래 테두리는 살에 붙임
    # 눈썹 · 눈 · 코 · 입이 있는 안쪽은 모두 얼굴. 그 바깥의 어두운 점(구레나룻, 옆머리)은 머리카락
    I=cv2.dilate(poly(L[INNER]).astype(np.uint8),np.ones((5,5),np.uint8))>0;face=sk|(I&A)
    # 구멍 메우기: 살로 둘러싸인 작은 어두운 자리(점, 안경, 주름)
    inv=(~face).astype(np.uint8);n2,l2,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4);bg=l2[0,0]
    for k in range(1,n2):
        if k!=bg and st[k,4]<1500 and not (~A&(l2==k)).any():face|=l2==k
    # 귀: 얼굴 고리 왼쪽 밖의 살빛 덩어리
    xl=L[234,0];ey=L[33,1];ny=L[2,1];side=face&~cv2.dilate(Q.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)&(X[None]<xl+6)
    return dict(c=c,a=a,A=A,S=S,face=face,Q=Q,low=low,L=L,side=side,I=I,sk=sk)
if __name__=='__main__':
    ids=[int(x) for x in sys.argv[2].split(',')];T=[]
    for i in ids:
        m=masks(i);c=m['c']*(m['a'][...,None]/255.)+(1-m['a'][...,None]/255.)*np.array([225,232,235]);v=c.copy();hair=m['A']&~m['face'];v[hair]=v[hair]*.45+np.array([60,60,210])*.55;v[m['side']]=v[m['side']]*.45+np.array([210,150,40])*.55
        f=m['face']&~m['side'];v[f]=v[f]*.75+np.array([90,220,90])*.25;v=v.astype(np.uint8).copy();cv2.putText(v,str(i),(6,34),0,1.1,(0,0,200),2);T.append(cv2.resize(v,(300,330)))
    n=8;T+=[np.full_like(T[0],240)]*(-len(T)%n);cv2.imwrite(sys.argv[1],np.vstack([np.hstack(T[k:k+n]) for k in range(0,len(T),n)]),[cv2.IMWRITE_WEBP_QUALITY,88])
