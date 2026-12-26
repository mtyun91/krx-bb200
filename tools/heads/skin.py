# 살 그림: 가까운 쪽 반의 얼굴과 귀. 머리카락과 바깥 테두리는 살빛으로 메움
from bake import *
EYEB=[70,63,105,66,107,55,193,133,155,153,145,163,33,130,113,46]
def tone(i):t=TONES[i];return np.array([int(t[4:6],16),int(t[2:4],16),int(t[0:2],16)],np.float32)
def midx(f):# 줄마다 얼굴 가운데선의 x
    p=f.L[MID];o=np.argsort(p[:,1]);y=p[o,1];x=p[o,0];y,k=np.unique(y,return_index=True);return np.interp(np.arange(660),y,x[k])
def skin_cell(f,h,k):
    c,a=cell(f.i,k);m=f.m;A=a>110;K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));dA=cv2.distanceTransform(A.astype(np.uint8),cv2.DIST_L2,5);M=cv2.dilate(h.mask.astype(np.uint8),K(3))>0
    if h.ear is not None:M&=~(h.ear>0)
    ok=A&(dA>10)&~M;t0=tone(f.i);lum=(c@[.1,.6,.3])/(t0@[.1,.6,.3]);src=ok&m['S']&(lum>.9)&(lum<1.08);src=cv2.erode(src.astype(np.uint8),K(2))>0
    
    # 머리카락 곁의 그늘진 살은 고르게(눈 · 눈썹 · 귀는 그대로)
    dM=cv2.distanceTransform((~M).astype(np.uint8),cv2.DIST_L2,5);Fe=cv2.dilate(poly(f.L[EYEB]).astype(np.uint8),K(7))>0
    if h.ear is not None:Fe|=cv2.dilate(h.ear,K(4))>0
    ok&=~((dM<20)&~Fe&((lum<.95)|(lum>1.06)))
    x=pull(c,src.astype(np.float32));d=cv2.distanceTransform((~ok).astype(np.uint8),cv2.DIST_L2,5);w=sm(2,26,d)[...,None];fill=x*(1-w)+t0*w;k=cv2.GaussianBlur((cv2.erode(ok.astype(np.uint8),K(1))).astype(np.float32),(0,0),.9)[...,None];v=c*k+fill*(1-k)
    # 가운데선 너머는 가까운 쪽을 뒤집어 이어 붙임(그려진 콧대 선은 입체가 대신함)
    xm=midx(f);X,Y=np.meshgrid(np.arange(600,dtype=np.float32),np.arange(660,dtype=np.float32));g=xm[:,None].astype(np.float32);mx=np.where(X>g,2*g-X,X).astype(np.float32);v=cv2.remap(v.astype(np.float32),mx,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);return v
