"""직원마다 다른 목소리 만들기 → app/hq/voice/이름.js

  node tools/voice_lines.cjs                 직원이 할 수 있는 말을 work/voice/lines.json 으로 뽑음
  python3 tools/build_voice.py get           목소리 모델을 work/voice/model 에 받음(npm 꾸러미 셋, 145MB)
  python3 tools/build_voice.py make [이름…]   아직 없는 말만 합성(work/voice/clip). 코어 넷으로 처음부터 만들면 40분쯤
  python3 tools/build_voice.py check [이름…]  받아써 보고 다르게 들리는 말은 다시 합성(faster-whisper 와 work/voice/asr 의 모델이 있을 때)
  python3 tools/build_voice.py pack          묶음 파일을 씀

필요한 것: pip install sherpa-onnx numpy soundfile, ffmpeg(libopus)
모델은 Supertonic 3(Supertone Inc., OpenRAIL-M)이고 저장소에는 넣지 않음. 만든 목소리는 열 가지 바탕 목소리를 섞고 높이를 옮긴 것으로 실제 사람의 목소리가 아님.
이 목소리로 실제 사람을 흉내 내거나, 합성한 것임을 숨기고 내보내지 않음"""
import sys,os,re,json,struct,base64,hashlib,subprocess,tarfile,io,urllib.request,multiprocessing as mp
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));WORK=os.path.join(ROOT,'work','voice');MODEL=os.path.join(WORK,'model');CLIP=os.path.join(WORK,'clip');OUT=os.path.join(ROOT,'app','hq','voice')
SR=24000
# 이름: [바탕 목소리를 섞는 비율(0~4 여자, 5~9 남자), 몸집(1 보다 작으면 굵고 낮게), 빠르기]
CAST={
 'hunt':  ({6:1.2,7:-.2},.93,.97),   # 문재혁: 낮고 느긋한 사냥꾼
 'chart': ({9:1.2,6:-.2},1.07,.99),  # 박서진: 군말 없고 담담함
 'scout': ({8:1},1.10,1.14),         # 김도윤: 젊고 빠름
 'trend': ({5:1.2,8:-.2},1.07,1.12), # 송유나(남자 모습): 밝고 가벼움
 'trendw':({1:1.35,2:-.35},1.0,1.12),# 송유나(여자 모습)
 'lead':  ({7:.75,1:.25},.92,.97),   # 한지안: 차분하고 천천히
 'trade': ({6:1.2,9:-.2},1.07,1.07), # 최준호: 무전하듯 또박또박
 'risk':  ({9:1},.92,.95),           # 강태오: 가장 낮고 무거움
 'tester':({7:1.2,5:-.2},1.07,1.04), # 오시우: 호기심 많은 목소리
 'past':  ({4:1.2,2:-.2},.93,.93),   # 윤가람: 낮고 느긋함
 'value': ({2:.75,6:.25},.92,.98),   # 백수현: 살림꾼의 굵은 목소리
 'flow':  ({3:1},1.10,1.07),         # 이하린: 또렷한 취재 기자
 'audit': ({3:1.2,1:-.2},.93,.99),   # 조나은: 건조하고 정확함
 'sec':   ({2:1.2,1:-.2},1.07,1.0),  # 정소율: 부드럽고 공손함
 'chief': ({0:1.35,2:-.35},1.0,1.03),# 고다은
}
PACKS=[('@3sln/donki-lle-voice-multi','0.1.1'),('@3sln/donki-lle-voice-multi-2','0.1.1'),('@3sln/donki-lle-voice-multi-3','0.1.1')]

# ── 글을 읽는 대로 ──
ONE='영일이삼사오육칠팔구';HOUR=['열두','한','두','세','네','다섯','여섯','일곱','여덟','아홉','열','열한','열두']
def sino(n):
    n=int(n);s=''
    for v,w in((1000,'천'),(100,'백'),(10,'십')):
        if n>=v:s+=('' if n//v==1 else ONE[n//v])+w;n%=v
    return s+(ONE[n] if n else '') or '영'
def read(t):
    """화면의 글 → 소리 내어 읽는 글"""
    for a,b in(('How are you today?','하우 아 유 투데이?'),('Perfect!','퍼펙트!'),('Hi!','하이!'),('IT','아이티')):t=t.replace(a,b)
    t=re.sub(r'(\d+)\.(\d+)',lambda m:sino(m[1])+'점'+''.join(ONE[int(c)] for c in m[2]),t);t=re.sub(r'(\d+)시',lambda m:HOUR[int(m[1])]+' 시',t);t=re.sub(r'\d+',lambda m:sino(m[0]),t)
    t=re.sub(r'^…\s*','',t);t=re.sub(r'…\s*',', ',t);assert re.fullmatch(r'[가-힣\s.,!?]+',t),t
    return t.strip()

# ── 소리 ──
def key(t):return hashlib.sha1(t.encode()).hexdigest()[:16]
def home(who):return os.path.join(CLIP,who+'-'+key(repr(CAST[who])+'|8')[:8])
def pack_styles(names,f):
    import numpy as np
    b=open(os.path.join(MODEL,'voice.bin'),'rb').read();h=struct.unpack('<6q',b[:48]);assert h==(10,50,256,10,8,16);a=np.frombuffer(b[48:],np.float32);T,P=a[:128000].reshape(10,50,256),a[128000:].reshape(10,8,16)
    m=lambda A:np.stack([sum(A[i]*w for i,w in CAST[n][0].items()) for n in names]).astype(np.float32).tobytes()
    open(f,'wb').write(struct.pack('<6q',len(names),50,256,len(names),8,16)+m(T)+m(P));return f
def engine(names):
    import sherpa_onnx as so
    f=os.path.join(WORK,'cast-'+str(os.getpid())+'.bin');pack_styles(names,f);p=lambda n:os.path.join(MODEL,n)
    e=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=p('duration_predictor.onnx'),text_encoder=p('text_encoder.onnx'),vector_estimator=p('vector_estimator.onnx'),vocoder=p('vocoder.onnx'),tts_json=p('tts.json'),unicode_indexer=p('unicode_indexer.bin'),voice_style=f),num_threads=1),max_num_sentences=1));os.remove(f);return e
def speak(e,names,who,text,steps=8):
    """어쩌다 소리가 비어 나오면 다시 만듦"""
    for n in range(6):
        x=_speak(e,names,who,text,steps+n)
        if x is not None:return x
    raise ValueError('소리가 나오지 않는 말: '+who+' '+text)
def _speak(e,names,who,text,steps):
    """몸집 r: 느리게 만든 뒤 r 배 빨리 돌려 높이와 울림을 함께 옮김"""
    import numpy as np,sherpa_onnx as so
    _,r,sp=CAST[who];g=so.GenerationConfig();g.sid=names.index(who);g.speed=sp/r;g.num_steps=steps;g.extra={'lang':'ko'};a=e.generate(text,g);x=np.array(a.samples,np.float32);s=a.sample_rate;p=int(s*.05);x=np.concatenate([np.zeros(p,np.float32),x,np.zeros(p,np.float32)]);n=int(len(x)/r*SR/s)
    X=np.fft.rfft(x);Y=np.zeros(n//2+1,complex);k=min(len(Y),len(X));Y[:k]=X[:k];x=(np.fft.irfft(Y,n)*n/len(x)).astype(np.float32)
    # 앞뒤 빈 곳을 잘라 내고 크기를 고르게
    w=SR//100;v=np.array([np.sqrt((x[i:i+w]**2).mean()) for i in range(0,len(x)-w,w)]);on=np.where(v>max(.012*v.max(),3e-4))[0]
    if len(on)<8:return None
    a,b=max(0,on[0]*w-int(.02*SR)),min(len(x),(on[-1]+1)*w+int(.06*SR));x=x[a:b].copy();k=int(.008*SR);x[:k]*=np.linspace(0,1,k);k=int(.04*SR);x[-k:]*=np.linspace(1,0,k)**1.5
    w=SR//50;v=np.array([(x[i:i+w]**2).mean() for i in range(0,max(1,len(x)-w),w)]);x*=10**(-22/20)/np.sqrt(v[v>v.max()*.01].mean());m=np.abs(x).max();return x*(.92/m) if m>.92 else x
def lines():return json.load(open(os.path.join(WORK,'lines.json'),encoding='utf-8'))
def _make(job):
    import soundfile as sf
    n,L=job;names=list(CAST);e=engine(names)
    for i,(who,t) in enumerate(L):
        f=os.path.join(home(who),key(t)+'.flac')
        if not os.path.exists(f):sf.write(f+'.tmp.flac',speak(e,names,who,read(t)),SR,subtype='PCM_16');os.replace(f+'.tmp.flac',f)
        if i%200==199:print(n,i+1,'/',len(L),flush=True)
def make(who,jobs=4):
    L=[(w,t) for w,m in lines().items() if not who or w in who for t in m if not os.path.exists(os.path.join(home(w),key(t)+'.flac'))];print('새로 만들 말',len(L),flush=True)
    for w in CAST:os.makedirs(home(w),exist_ok=True)
    if L:
        with mp.get_context('spawn').Pool(jobs) as p:p.map(_make,[(k,L[k::jobs]) for k in range(jobs)],1)
def get():
    os.makedirs(MODEL,exist_ok=True)
    for p,v in PACKS:
        u=f'https://registry.npmjs.org/{p}/-/{p.split("/")[1]}-{v}.tgz';print(u,flush=True);z=tarfile.open(fileobj=io.BytesIO(urllib.request.urlopen(u,timeout=300).read()))
        for m in z.getmembers():
            n=os.path.basename(m.name)
            if m.isfile() and n:open(os.path.join(MODEL,n),'wb').write(z.extractfile(m).read())

# ── 묶기 ──
def h32(s):
    h=0x811c9dc5
    for b in s.encode('utf-16-le'):h=((h^b)*16777619)&0xffffffff
    return h
def bucket(t,tag):
    """같은 이야기의 말은 같은 릴에. 말이 늘어도 다른 릴은 그대로 남음"""
    return f'{tag}{h32(t)%(3 if tag=="이름" else 4)}' if tag in('이름','숫자') else f'말{h32(tag)%40:02d}'
def opus(x,rate):
    import numpy as np
    return subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libopus','-b:a',rate,'-vbr','on','-application','voip','-frame_duration','60','-map_metadata','-1','-fflags','+bitexact','-flags:a','+bitexact','-f','webm','-'],input=np.asarray(x,np.float32).tobytes(),capture_output=True,check=True).stdout
def _pack(a):
    import numpy as np,soundfile as sf
    who,m,rate=a;R={}
    for t,tag in m.items():R.setdefault(bucket(t,tag),[]).append(t)
    idx=b'';reels=[];sec=0
    for n,b in enumerate(sorted(R)):
        x=[np.zeros(SR//20,np.float32)];at=5
        for t in sorted(R[b]):
            y,_=sf.read(os.path.join(home(who),key(t)+'.flac'),dtype='float32');k=-(-len(y)//240);y=np.pad(y,(0,k*240-len(y)));idx+=struct.pack('<IHHH',h32(t),n,at,k);x+=[y,np.zeros(240*8,np.float32)];at+=k+8;sec+=k/100
        reels.append(base64.b64encode(opus(np.concatenate(x),rate)).decode())
    assert len({idx[i:i+4] for i in range(0,len(idx),10)})==len(m),'해시가 겹침'
    f=os.path.join(OUT,who+'.js');open(f,'w',encoding='utf-8',newline='\n').write("/* 합성 음성(실제 사람의 목소리가 아님). Supertonic 3, Supertone Inc., OpenRAIL-M. tools/build_voice.py 가 씀. 손으로 고치지 않음 */\nSAYBANK({id:'"+who+"',k:'"+base64.b64encode(idx).decode()+"',r:[\n"+',\n'.join("'"+r+"'" for r in reels)+']});\n')
    return f'{who:8}{len(m):5}마디 {sec:6.0f}초 {len(reels)}릴 {os.path.getsize(f)//1024:5}KB'
def pack(rate='12k'):
    os.makedirs(OUT,exist_ok=True);o=lines()
    with mp.get_context('spawn').Pool(4) as p:
        for s in p.imap(_pack,[(w,o[w],rate) for w in CAST]):print(s,flush=True)

if __name__=='__main__':
    a=sys.argv[1:];c=a[0] if a else ''
    if c=='get':get()
    elif c=='make':make(a[1:])
    elif c=='check':
        sys.path.insert(0,os.path.join(ROOT,'tools'));import voice_check;voice_check.run(a[1:])
    elif c=='pack':pack(*a[1:2])
    else:print(__doc__)
