# 앞은 그림, 뒤는 같은 결로 이어 그림
from skin import *
deg=np.degrees
def noise(sh,fx,fy,seed,wrap=True):
    r=np.random.default_rng(seed).normal(size=sh).astype(np.float32);return gaussian_filter(r,(fy,fx),mode=['nearest','wrap'] if wrap else 'nearest')
def rank(a):o=np.empty(a.size,np.float32);o[np.argsort(a,axis=None)]=np.linspace(0,1,a.size);return o.reshape(a.shape)
class Comp(Bake):
    def compose(b):
        h=b.h;f=h.f;b.N=np.stack([gaussian_filter(b.N[...,k],(14,14),mode=['nearest','wrap']) for k in range(3)],-1);b.N/=np.linalg.norm(b.N,axis=-1,keepdims=True);b.seen()
        ph=deg(b.phi);v=np.arange(HH)[:,None];y=b.Q[...,1]-f.eye;yl=y.mean(1)[:,None];sw=b.seam(y)
        wm=sm(-7,7,ph-sw);d=b.d1*(1-wm)+b.d2*wm;c=b.c1*(1-wm[...,None])+b.c2*wm[...,None]
        col,al=c[...,:3],c[...,3];ok=sm(np.cos(np.radians(72)),np.cos(np.radians(58)),d);ok=np.minimum(ok,1-sm(94,108,abs(ph)));b.ok=ok
        solid=(al>.97)&(ok>.97);solid=cv2.erode(solid.astype(np.uint8),np.ones((7,7),np.uint8))>0
        # 뒤쪽: 머리카락 결을 따라 흐르는 몇 가지 톤. 톤의 몫은 앞 그림에서 가져옴
        L_=col@np.array([.1,.6,.3],np.float32);S=np.sort(col[solid].reshape(-1,3).view().astype(np.float32),0) if False else None;px=col[solid];lu=L_[solid];o=np.argsort(lu);px=px[o]
        sx=HW/360;n=noise((HH,HW),2.6*sx,46,f.i*7+1)+.55*noise((HH,HW),1.1*sx,30,f.i*7+2)*noise((HH,HW),1.1*sx,30,f.i*7+2).std()**0;n/=n.std();cr=noise((HH,HW),9*sx,40,f.i*7+4);cr/=cr.std();pw=sm(.55,.12,np.arange(HH)/b.jd)[:,None];n=n*(1-pw)+cr*pw;big=noise((HH,HW),16*sx,60,f.i*7+3);big/=big.std();sh=(y*0+1)
        # 아래로 갈수록 조금 어둡게
        yy=np.clip((yl+.10)/.16,0,1);rk=rank(n*.62+big*.55+1.1*yy*0);lo,hi=.06,.86;q=np.clip(rk,0,1);tn=np.array([.10,.34,.55,.72]);lv=np.digitize(q,[.16,.5,.86]);band=lambda e,w:sm(e-w,e+w,q);p=tn[0]+(tn[1]-tn[0])*band(.16,.03)+(tn[2]-tn[1])*band(.5,.03)+(tn[3]-tn[2])*band(.86,.02);p=p-.16*(1-yy);cw_=sm(.06,.42,np.arange(HH)/b.jd)[:,None];p=p*cw_+(1-cw_)*(.40+.05*n);idx=(np.clip(p,.02,.98)*(len(px)-1)).astype(int);w=max(1,len(px)//60);cs=np.cumsum(np.vstack([[0,0,0],px.astype(np.float64)]),0);a0=np.clip(idx-w,0,len(px)-1);a1=np.clip(idx+w,1,len(px));back=((cs[a1]-cs[a0])/(a1-a0)[...,None]).astype(np.float32);back=cv2.GaussianBlur(back,(0,0),.7)
        # 앞 그림과 뒤 그림이 만나는 금은 결을 따라 삐뚤빼뚤하게
        k=np.clip(ok*1.7-.35+.22*n,0,1);k=sm(.2,.8,k)*np.where((al>.5)|(ok>.5),1,0);good=cv2.GaussianBlur(((al>.9)&(ok>.02)).astype(np.float32),(0,0),2.);k=k*sm(.3,.8,good+1.*(ok>.6)*(al<.99));b.col3=back*(1-k[...,None])+col*k[...,None]
        # 정수리는 둘레를 따라 고르게(별 모양이 서지 않게)
        rr=np.arange(HH)/b.jd;n0=int(.30*b.jd);C=b.col3[:n0].astype(np.float32)
        for j in range(n0):
            s=HW*(.02+.30*max(0,1-rr[j]/.22)**1.3);C[j]=gaussian_filter1d(C[j],s,axis=0,mode='wrap')
        wq=sm(.30,.16,rr[:n0])[:,None,None];b.col3[:n0]=b.col3[:n0]*(1-wq)+C*wq
        # 뚫린 자리
        if h.long:
            a=abs(ph);zz=noise((1,HW),2.2*sx,.01,f.i+5)[0];zz/=abs(zz).max();sa=np.abs(((np.arange(HW)/HW*19+zz*.9)%1)*2-1)**1.7;e=(h.end+.030)+.012*zz[None]-.012*(1-sa)[None];end=sm(e-.0014,e+.0014,y);am=cv2.morphologyEx((al>.5).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,15),np.uint8)).astype(np.float32);al=np.maximum(al,cv2.GaussianBlur(am,(0,0),.8));bk=sm(82,96,a);A=al*(1-bk)+bk*end
        else:
            a=abs(ph);zig=noise((1,HW),1.6*sx,.01,f.i+5)[0];zig=zig/abs(zig).max();n_=b.nape();e=np.interp(a[0] if a.ndim>1 else a,[100,105,111,124,150,180],[.004,-.018,-.042,.76*n_,.93*n_,n_])[None]+.0035*zig[None]-.004*(np.abs(((np.arange(HW)/HW*40+zig*.5)%1)*2-1)**1.5)[None];end=sm(e-.0012,e+.0012,y);bk=sm(96,101,a);fe=(-.062 if TY[f.i] in TIED else -.050)+.010*zig[None];al=al*sm(fe-.0012,fe+.0012,y);A=np.where(a>101,end,al*(1-bk)+bk*end)
        # 눈 아래의 얼굴 앞은 비움
        A=A*(1-sm(-.008,-.022,yl)*(1-sm(34,44,abs(ph))));A=A*(1-sm(-.075,-.10,yl)*(1-sm(46,56,abs(ph))));b.A3=b.tidy(np.clip(A,0,1));return b
    def tidy(b,A):# 부스러기와 바늘구멍을 없애고 가장자리를 고르게
        for v in(1,0):
            m=((A>.5)==(v>0)).astype(np.uint8);w=np.hstack([m,m]);n,lb,st,_=cv2.connectedComponentsWithStats(w);sm_=np.isin(lb,[k for k in range(1,n) if st[k,4]<((420 if st[k,1]<b.jd else 2600) if v else 1700 if b.h.kind==0 and 50<abs((st[k,0]+st[k,2]/2)%HW/HW*360-180)<108 else 300)]);q=sm_[:,:HW]&sm_[:,HW:];A=np.where(q,1-v,A)
        B=np.hstack([A[:,-40:],A,A[:,:40]]).astype(np.float32);B=cv2.GaussianBlur(B,(0,0),2.1)[:,40:-40];return sm(.30,.70,B).astype(np.float32)
    def seam(b,yy):# 앞에서 그림 그대로와 뒤집은 쪽이 만나는 자리: 이마가 드러난 줄은 한가운데, 머리카락이 덮은 줄은 차이가 가장 적은 곳
        i0=HW//2;a0=b.c1[:,i0-6:i0+6,3].mean(1);bare=cv2.GaussianBlur((a0<.5).astype(np.float32)[None],(0,0),5)[0];first=np.where(a0<.5)[0];first=first.min() if len(first) else HH;g=int(HW/360);R=np.arange(i0+10*HW//360,i0+30*HW//360);co=np.abs(b.c1[:,R,:3]-b.c2[:,R,:3]).sum(-1)+400*abs(b.c1[:,R,3]-b.c2[:,R,3]);co=cv2.GaussianBlur(co.astype(np.float32),(0,0),3)
        n=min(first,HH);D_=co.copy();W_=len(R);bt=np.zeros((HH,W_),int)
        for j in range(1,n):
            m=np.stack([np.r_[[1e9],D_[j-1,:-1]],D_[j-1],np.r_[D_[j-1,1:],[1e9]]]);k=m.argmin(0);bt[j]=k-1;D_[j]=co[j]+m.min(0)
        s=np.zeros(HH);x=int(D_[n-1].argmin()) if n>0 else 0
        for j in range(n-1,-1,-1):s[j]=R[x]-i0;x=np.clip(x+bt[j,x],0,W_-1)
        s=s/HW*360;s=np.where(np.arange(HH)<first,s,0);return cv2.GaussianBlur(s.astype(np.float32)[None],(0,0),7)[0][:,None]
    def nape(b):# 뒷목 머리카락이 끝나는 높이(눈높이 기준): 귀 뒤로 보이는 가장 아래 끝
        k={'crop':-.078,'part':-.083,'short':-.083,'curl':-.080,'buzz':-.074,'wolf':-.112,'low':-.064,'bun':-.064,'pony':-.064,'braid':-.064,'bob0':-.090,'afro':-.074}.get(FT[b.h.f.i].split()[2])
        if k:return k*(.95 if b.h.f.f else 1)
        h=b.h;f=h.f;M=h.mask;x0=int(f.L[234,0]);r=np.where(M[:,max(0,x0-95):x0-6].any(1))[0];lo=r.max() if len(r) else f.L[33,1]+90
        # 뒤에 있는 점은 숙인 만큼 위로 보임
        yy=-(lo-f.L[33,1])*S_;return float(np.clip(yy/np.cos(f.pit)-.150*np.tan(f.pit),-.112,-.055))
