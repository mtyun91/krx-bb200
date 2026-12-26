# 얼굴마다의 입체를 작게 묶음: app/hq/heads.js(모양)와 face/hNN.webp(머리카락 펼친 그림 + 살 두 칸)
from band import *
from PIL import Image
from glass import GL,HOOP,pack_glass
UN=1e5;OV=np.array(OVAL);MIR=[(36-k)%36 for k in range(36)];HALF=[0,18]+list(range(19,36))
AL0,AL1=96,255
def near_ids():f=Face(1,0);return [j for j in range(468) if MI[j]==j or f.P[j,0]<0]
NEAR=near_ids()
def i16(a,s=UN):return np.clip(np.round(np.asarray(a,float).ravel()*s),-32767,32767).astype(np.int16)
# 묶은 머리: 그림에서 본 가운데(칸의 점)와 반지름(점), 종류 1 낮은 쪽머리 2 올림머리
BUN={2:(144,356,64,1),10:(216,76,70,2),18:(146,382,64,1),26:(150,390,66,1),36:(136,370,70,1),38:(156,352,64,1),40:(126,382,72,1),52:(138,150,96,2)}
def behind(f,h,b_):# 묶은 덩이의 자리. 그림에는 옆으로 비껴 그려져 있으므로 높이만 쓰고, 뒤통수 한가운데 겉면에 붙임
    x,y,r,k=b_;r=r*S_;v=-(y-f.L[168,1])*S_;p=f.P[168]
    if k==2:# 올림머리: 정수리 뒤
        t=np.radians({10:24,52:42}[f.i]);j=int(round(np.degrees(t)/90*h.nd));R=h.base[0,j]+h.T[0,j]+r*.62;return h.o[1]+h.yc+R*np.cos(t),h.o[2]-R*np.sin(t)
    z=h.o[2]-.13
    for n in range(4):
        yy=p[1]+(v-f.Rh[1,2]*(z-p[2]))/f.Rh[1,1];j=int(np.clip(np.interp(-(yy+.012-h.o[1]),-np.nan_to_num(h.Y[h.nd:],nan=h.yc),np.arange(h.nd,h.nr+1)),0,h.nr));z=h.o[2]-(h.base[0,j]+.006)-r*.60
    return yy,z
def make(i):
    b_=BUN.get(i);f=Face(i,SEX[i]);h=Hair(f).fit();T0=h.T.copy();b=Comp(h).compose()
    for n in range(2):
        G=taper(h,b);j0=np.nan_to_num(h.Y,nan=1);k=sm(-.10,-.05,j0)[None] if h.long else 1.;h.T=.002+(T0-.002)*(G*k+(1-k))+locks(h,G);b=Comp(h).compose()
    V,F,rows,pole=h.sk;e=ear_geo(f,h)
    U=[f.L]+([e[1]] if e else []);x0=int(max(0,min(q[:,0].min() for q in U)-14));y0=int(max(0,min(min(q[:,1].min() for q in U),f.L[10,1])-24));x1=int(min(600,midx(f).max()+44));y1=int(min(660,f.L[152,1]+26));cw,ch=x1-x0,y1-y0;C=[skin_cell(f,h,k)[y0:y1,x0:x1] for k in(1,2)]
    B_=band(f,h,b,b_);RH=BT1-BT0;H_=HH+ch+RH;at=np.zeros((H_,1024,4),np.float32);at[:HH,:,:3]=b.col3;at[:HH,:,3]=AL0+(AL1-AL0)*np.clip(b.A3,0,1);at[HH:HH+ch,:,:3]=tone(i);at[HH:HH+ch,:,3]=255
    for k in(0,1):at[HH:HH+ch,k*cw:(k+1)*cw,:3]=C[k]
    at[HH+ch:,:,:3]=B_['st'][...,:3];at[HH+ch:,:,3]=AL0+(AL1-AL0)*np.clip(B_['st'][...,3],0,1)
    if i in FADE:
        fa=cv2.GaussianBlur((poly(np.array(FADE[i],float))&~(cv2.erode((f.m['c']@[.1,.6,.3]<62).astype(np.uint8),np.ones((5,5)))>0)).astype(np.float32),(0,0),1.);wm=np.maximum(sample(fa,b.q1)*(b.d1>.2),sample(fa,b.q2)*(b.d2>.2));at[:HH,:,3]=np.where((at[:HH,:,3]>240)&(wm>.5),206,at[:HH,:,3])
    # 덮인 칸
    vj=np.array([j/h.nd*b.jd if j<=h.nd else b.jd+(j-h.nd)/(h.nr-h.nd)*(HH-b.jd) for j in range(h.nr+1)]);Am=cv2.dilate((b.A3>.4).astype(np.uint8),np.ones((3,3),np.uint8));bits=np.zeros(NP*h.nr,np.uint8)
    for a in range(NP):
        for j in range(h.nr):
            xa,xb=int(a*HW/NP),int((a+1)*HW/NP);ya,yb=int(vj[j]),int(np.ceil(vj[j+1]));bits[a*h.nr+j]=Am[ya:max(yb,ya+1),xa:xb].any()
    # 머리카락 밑의 머리통은 머리카락 빛
    sc=[]
    for r in [*rows,None]:
        q=V[pole][None] if r is None else V[r:r+36][HALF]
        for p in q:
            d=p-h.o;az=np.arctan2(d[0],d[2]);y=d[1];ii=int(np.clip((az+np.pi)/(2*np.pi)*HW,0,HW-1));ii=HW-1-ii if False else ii
            if y>h.yc:v=np.arctan2(np.hypot(d[0],d[2]),y-h.yc)/(np.pi/2)*b.jd
            else:v=b.jd+(h.yc-y)/(h.yc-h.end)*(HH-b.jd)
            sc.append(1 if v<HH and b.A3[int(np.clip(v,0,HH-1)),ii]>.5 else 0)
    px=b.col3[(b.A3>.9)&(b.ok>.9)] if ((b.A3>.9)&(b.ok>.9)).sum()>400 else b.col3[b.A3>.9];dk=np.percentile(px@[.1,.6,.3],20);dark=np.median(px[px@[.1,.6,.3]<=dk],0)
    R_=h.base+h.T;half=np.concatenate([V[r:r+36][HALF] for r in rows]+[V[pole][None]])  
    head=[(1 if e else 0)|(2 if h.long else 0)|(4 if h.kind else 0)|(8 if h.kind==1 else 0),h.nr,h.nd,x0,y0,cw,ch,H_,int(round(b.jd*16)),int(round(h.yc*UN)),int(round(h.end*UN)),int(round(f.eye*UN)),int(round(f.zx*UN)),*[int(round(v)) for v in dark[::-1]]]
    yz=behind(f,h,b_) if b_ else (0,0);head+=[int(round(yz[0]*UN)),int(round(yz[1]*UN)),int(round(b_[2]*S_*UN)) if b_ else 0,b_[3] if b_ else 0,int(round(f.hw*UN)),NR,RH,1 if i in FADE else 0]
    if b_:print(i,'묶음 눈에서',round(yz[0]-f.eye,3),'귀 줄에서',round(yz[1]-f.zx,3),'반지름',round(b_[2]*S_,3))
    rec=[np.array(head,np.int16),i16(f.P[NEAR]),i16(f.L[NEAR],32),i16(half),np.array(sc,np.int16)]
    if e:rec+=[i16(e[0]),i16(e[1],32)]
    rec+=[i16(R_ if h.kind==1 else R_[:NP//2+1]),np.packbits(np.r_[bits,np.zeros(-len(bits)%16,np.uint8)],bitorder='little').view(np.int16)]
    rec+=[i16(B_['I']),i16(B_['O']),i16(B_['J0'][:,1:]),i16(B_['J1'][:,1:]),i16(B_['uj'],30000),i16(B_['V'],30000)]
    np.savez(OUT/('%02d.npz'%i),rec=np.concatenate(rec),hoop=np.array(hoop_at(i,e) if i in HOOP and e else [],np.int64));a=np.clip(np.round(at),0,255).astype(np.uint8);Image.fromarray(a[...,[2,1,0,3]],'RGBA').save(R+'face/h%02d.webp'%i,quality=88,method=6,exact=True,alpha_quality=100)
    print(i,FT[i],'귀' if e else '-','긴' if h.long else '짧','자료',len(np.concatenate(rec))*2,'그림',a.shape[0],os.path.getsize(R+'face/h%02d.webp'%i)//1024,'KB')
def hoop_at(i,e):# 귓불에 매달린 자리: 이 얼굴에 붙인 귀 e 의 면과 같은 깊이
    x,y,r,t,c=HOOP[i];v,u=e[:2];n=22;d=np.hypot(u[:2*n,0]-x,u[:2*n,1]-y);k=np.argsort(d)[:4];w=1/(d[k]+1);p=(v[k]*w[:,None]).sum(0)/w.sum();return [*[int(round(q*1e5)) for q in p],int(round(r*S_*1e5)),int(round(t*S_*1e5)),int(c[1:],16)]
def bundle():
    import glob;at={};D_=[];o=0;hoop={}
    for p in sorted(glob.glob(str(OUT/'??.npz'))):z=np.load(p);q=z['rec'];i=int(os.path.basename(p)[:2]);at[i]=o;hoop.update({i:z['hoop'].tolist()} if len(z['hoop']) else {});D_.append(q);o+=len(q)
    f=Face(1,0);h=Hair(f);e=ear_geo(f);b64=lambda a:base64.b64encode(np.asarray(a,np.int16).tobytes()).decode();F=h.sk[1]
    js='/* 새 사옥 — 얼굴마다의 입체 자료. tools/build_heads.py 가 만든 파일이라 손으로 고치지 않음 */\n\'use strict\';\nconst HEADB='+json.dumps(dict(np=NP,hh=HH,near=b64(NEAR),mi=b64(MI),face=b64(F.ravel()),ear=b64(e[3].ravel()),pl=b64(e[2]),ov=OVAL,ty={i:TY[i] for i in at},gl={i:pack_glass(i) for i in at if i in GL},hoop=hoop,at=at,d=b64(np.concatenate(D_))),separators=(',',':'))+';\n'
    open(R+'heads.js','w').write(js);print('heads.js',len(js)//1024,'KB',len(at),'얼굴')
