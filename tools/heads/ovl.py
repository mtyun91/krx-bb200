# 껍질이 그림의 테두리에 맞는지: 원래 그림 위에 껍질의 겉 테두리(붉은 선)
from export import *
def shell_mask(f,h,b,pad=60,thr=.5):
    P=h.pos();q=f.px(P.reshape(-1,3)).reshape(NP+1,h.nr+1,2)+pad;vj=np.array([j/h.nd*b.jd if j<=h.nd else b.jd+(j-h.nd)/(h.nr-h.nd)*(HH-b.jd) for j in range(h.nr+1)]);S=np.zeros((660+2*pad,600+2*pad),np.uint8);Am=b.A3>thr
    for a in range(NP):
        for j in range(h.nr):
            xa,xb=int(a*HW/NP),int((a+1)*HW/NP);ya,yb=int(vj[j]),int(np.ceil(vj[j+1]))
            if Am[ya:max(yb,ya+1),xa:xb].mean()>.5:cv2.fillConvexPoly(S,np.round(np.array([q[a,j],q[a+1,j],q[a+1,j+1],q[a,j+1]])*8).astype(np.int32),1,shift=3)
    return cv2.morphologyEx(S,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
