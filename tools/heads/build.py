# 얼굴 그림 한 장 → 입체 머리(모양 + 펼친 그림). 단위는 미터, 원점은 두 눈 사이 콧대(표시점 168), x 는 사람의 왼쪽, z 는 앞
import sys,json,numpy as np,cv2
from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates,distance_transform_edt
from masks import *
S_=.408/600;MI=D['mirror'].astype(np.int64);TRI=D['tri'].astype(np.int64)
MID=[10,151,9,8,168,6,197,195,5,4,1,19,94,2,164,0,11,12,13,14,15,16,17,18,200,199,175,152]
def rot(y,p,r):
    cy,sy,cx,sx,cz,sz=np.cos(y),np.sin(y),np.cos(p),np.sin(p),np.cos(r),np.sin(r)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
class Face:
    def __init__(f,i,sex):f.shape(i,sex);f.m=masks(i)
    def shape(f,i,sex):
        f.i,f.f=i,sex;f.L=LM[i];L3,m=L3D[i],D['turn'][i];p=L3*[1,-1,-1];R0=m/np.cbrt(np.linalg.det(m));P=(p-p[168])@R0*S_;f.P=(P+P[MI]*[-1,1,1])/2;f.P[MI==np.arange(468),0]=0
        # 깊이는 좌우 대칭으로 다시 잼: 그림은 32도쯤 돌아선 머리로 그려져 있음
        yaw=np.arctan2(-R0[2,0],R0[2,2])
        if yaw>.1:
            q=(p-p[168])[:,:2]*S_;ro=np.arctan2(-R0[0,1],R0[1,1]);X=q[:,0]*np.cos(ro)+q[:,1]*np.sin(ro);zs=(X+X[MI])/2/np.sin(np.radians(32));dz=zs-f.P[:,2];w=np.ones(468);w[OVAL]=.25;d=((f.P[:,None,:2]-f.P[None,:,:2])**2).sum(-1);k=np.exp(-d/(2*.011**2))*w[None];dz=(k@dz)/k.sum(1);dz=(dz+dz[MI])/2;f.P[:,2]+=dz;f.P[:,2]-=f.P[168,2]
        # 옆에서 본 턱: 표시점의 턱 둘레는 귓불에서 턱 끝까지 비스듬한 한 줄이라, 턱뼈의 모서리가 생기게 뒤로 물림(그림의 정면 너비는 거의 그대로)
        J_=[132,58,172,136,150,149,176,148];A_=np.array([.0022,.0080,.0128,.0138,.0126,.0100,.0062,.0026])*(.74 if sex else 1.);G=f.P[J_].copy();q=np.concatenate([G[a]*(1-t)+G[a+1]*t for a in range(7) for t in np.linspace(0,1,9)[:8]]).reshape(-1,3);am=np.array([A_[a]*(1-t)+A_[a+1]*t for a in range(7) for t in np.linspace(0,1,9)[:8]])
        Q_=np.stack([-abs(f.P[:,0]),f.P[:,1],f.P[:,2]],-1);d=((Q_[:,None]-q[None])**2).sum(-1);k=np.exp(-d/(2*.0045**2))+1e-12;a_=(k@am)/k.sum(1)*np.exp(-np.maximum(0,np.sqrt(d.min(1))-.002)**2/(2*.0095**2));f.P[:,2]-=a_;f.P[:,0]-=np.sign(f.P[:,0])*a_*.22
        f.pit=np.arcsin(R0[2,1]);f.roll=np.arctan2(-R0[0,1],R0[1,1]);f.yaw=np.radians(32) if yaw>.1 else 0;f.Rh=rot(f.yaw,f.pit,f.roll)
        f.eye=f.P[[33,133,362,263],1].mean();f.hw=abs(f.P[234,0]);f.zx=-.104 if sex else -.112
        # 표시점에서의 어긋남
        k=[j for j in range(468) if f.P[j,0]<=.001]+[338,297,332,284,251,389,356,454];f.rk=f.P[k];f.rd=f.L[k]-f.raw(f.rk)
    def raw(f,Q):q=Q@f.Rh.T/S_;return np.stack([q[...,0]+f.L[168,0],-q[...,1]+f.L[168,1]],-1)
    def res(f,Q):
        o=np.zeros((len(Q),2))
        for a in range(0,len(Q),4000):
            q=Q[a:a+4000];d=((q[:,None]-f.rk[None])**2).sum(-1);w=np.exp(-d/(2*.022**2));W=w.sum(1);o[a:a+4000]=(w@f.rd)/(W[:,None]+1.5)
        return o
    def px(f,Q):
        o=f.raw(Q)
        if Q.ndim==3 and Q.shape[0]>200:# 넓은 판은 성기게 재고 늘림(어긋남은 완만함)
            h,w=Q.shape[:2];q=Q[4::8,4::8];r=f.res(q.reshape(-1,3)).reshape(*q.shape[:2],2).astype(np.float32);return o+cv2.resize(r,(w,h),interpolation=cv2.INTER_CUBIC)
        return o+f.res(Q.reshape(-1,3)).reshape(o.shape)
