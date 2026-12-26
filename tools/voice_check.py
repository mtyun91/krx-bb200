"""만든 목소리를 받아써 봄 — python3 tools/build_voice.py check [이름…]
  여러 마디를 30초씩 이어 받아쓰고, 글과 맞춰 어긋난 마디를 찾음 → 그 마디만 따로 받아씀 → 그래도 어긋나면 다시 합성해 가장 가까운 것을 남김.
  받아쓰는 모델은 work/voice/asr(faster-whisper small, 저장소에 넣지 않음). 결과는 work/voice/check.json: {이름:{말:[어긋난 비율, 들린 글]}}"""
import os,re,json,sys,multiprocessing as mp
import build_voice as B
_m=None
def hear(x,beam=3):
    """24kHz 소리 → 글"""
    global _m
    import numpy as np
    if _m is None:
        from faster_whisper import WhisperModel
        _m=WhisperModel(os.path.join(B.WORK,'asr'),device='cpu',compute_type='int8',cpu_threads=1)
    n=len(x)*2//3;X=np.fft.rfft(x);y=(np.fft.irfft(X[:n//2+1],n)*n/len(x)).astype(np.float32)
    s,_=_m.transcribe(y,language='ko',beam_size=beam,condition_on_previous_text=False,without_timestamps=True,temperature=0);return ''.join(t.text for t in s).strip()
def plain(t):
    """맞춰 보기: 숫자는 읽는 대로, 띄어쓰기와 부호는 뺌, 소리가 같은 글자는 하나로"""
    t=re.sub(r'(\d+)시',lambda m:B.HOUR[int(m[1])%13]+'시',re.sub(r'(\d),(\d)',r'\1\2',t));t=re.sub(r'(\d+)\.(\d+)',lambda m:B.sino(m[1])+'점'+B.sino(m[2]),t);t=re.sub(r'\d+',lambda m:B.sino(m[0][:4]),t).replace('IT','아이티')
    t=re.sub(r'[^가-힣]','',t);o=[]
    for c in t:
        n=ord(c)-0xac00;a,v,f=n//588,n%588//28,n%28
        v={5:1,7:3,10:11,15:11}.get(v,v);f={1:1,2:1,24:1,3:1,9:1,19:7,20:7,22:7,23:7,25:7,7:7,27:7,17:17,26:17,18:17,4:4,5:4,6:4,8:8,11:8,12:8,13:8,15:8,16:16,10:16,21:21}.get(f,0);o.append((a,v,f))
    return o
def pairs(a,b):
    """a(글)의 글자마다 맞은 만큼(0~1)과 뒤에 더 들어간 글자 수"""
    n,m=len(a),len(b);c=lambda x,y:0 if x==y else .34*((x[0]!=y[0])+(x[1]!=y[1])+(x[2]!=y[2]));D=[[0]*(m+1) for _ in range(n+1)]
    for i in range(1,n+1):D[i][0]=i
    for j in range(1,m+1):D[0][j]=j
    for i in range(1,n+1):
        A,P,Q=a[i-1],D[i-1],D[i]
        for j in range(1,m+1):Q[j]=min(P[j-1]+c(A,b[j-1]),P[j]+1,Q[j-1]+1)
    e=[0.]*n;x=[0]*(n+1);i,j=n,m
    while i or j:
        if i and j and abs(D[i][j]-D[i-1][j-1]-c(a[i-1],b[j-1]))<1e-6:e[i-1]=c(a[i-1],b[j-1]);i-=1;j-=1
        elif i and abs(D[i][j]-D[i-1][j]-1)<1e-6:e[i-1]=1;i-=1
        else:x[i]+=1;j-=1
    return e,x
def off(t,h):
    a=plain(B.read(t));e,x=pairs(a,plain(h));return sum(e)+sum(x)
def ok(t,v):return v<=max(1.05,.17*len(plain(B.read(t))))
def _run(a):
    import numpy as np,soundfile as sf
    who,L=a;load=lambda t:sf.read(os.path.join(B.home(who),B.key(t)+'.flac'),dtype='float32')[0];gap=np.zeros(int(B.SR*.45),np.float32);bad=[];W=[];cur=[];n=0
    for t in L:
        x=load(t)
        if cur and n+len(x)+len(gap)>27*B.SR:W.append(cur);cur=[];n=0
        cur.append((t,x));n+=len(x)+len(gap)
    if cur:W.append(cur)
    for w in W:
        h=hear(np.concatenate([z for t,x in w for z in(x,gap)]));A=[plain(B.read(t)) for t,_ in w];e,x=pairs([c for a in A for c in a],plain(h));k=0
        for (t,_),a in zip(w,A):
            v=sum(e[k:k+len(a)])+sum(x[k+1:k+len(a)]);k+=len(a)
            if not ok(t,v):bad.append(t)
    R={};names=[who];eng=None
    for t in bad:
        x=load(t);h=hear(np.concatenate([gap[:6000],x,gap[:8000]]),5);best=(off(t,h),h,None)
        for k in range(5):
            if ok(t,best[0]):break
            eng=eng or B.engine(names);y=B.speak(eng,names,who,B.read(t),8+2*k);h=hear(np.concatenate([gap[:6000],y,gap[:8000]]),5);v=off(t,h)
            if v<best[0]-.2:best=(v,h,y)
        if best[2] is not None:sf.write(os.path.join(B.home(who),B.key(t)+'.flac'),best[2],B.SR,subtype='PCM_16')
        R[t]=[round(best[0],2),best[1],best[2] is not None]
    return who,len(L),bad,R
def run(who,jobs=4):
    o=B.lines();J=[(w,sorted(m)[k::3]) for w,m in o.items() if not who or w in who for k in range(3)];f=os.path.join(B.WORK,'check.json');O=json.load(open(f,encoding='utf-8')) if os.path.exists(f) else {}
    with mp.get_context('spawn').Pool(jobs) as p:
        for w,n,bad,R in p.imap_unordered(_run,J):
            O.setdefault(w,{}).update(R);left=[t for t,r in R.items() if not ok(t,r[0])];print(f'{w} {n}마디: 의심 {len(bad)}, 다시 만듦 {sum(r[2] for r in R.values())}, 남음 {len(left)}',[(t,R[t][1]) for t in left[:6]],flush=True);json.dump(O,open(f,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
