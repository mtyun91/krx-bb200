"""얼굴마다의 입체 자료 app/hq/heads.js 와 펼친 그림 app/hq/face/hNN.webp 를 만듦. 화면을 켤 때는 쓰지 않음.

  python3 tools/build_heads.py            입체로 된 얼굴을 모두 다시 만듦 (1분쯤)
  python3 tools/build_heads.py 4 18       고른 얼굴만 다시 만들고 함께 묶음. 새 번호를 적으면 그 얼굴이 더해짐

바탕은 얼굴 그림 app/hq/face/NN.webp 하나뿐이고, 새 그림을 그리지 않음. 그림의 앞모습을 얼굴 모형에 펴 바르고
옆과 뒤는 같은 머리카락 그림을 이어 덮음. 사람마다 다른 값(귀 자리, 안경, 묶은 머리)은 tools/heads 의 표에 적음.
필요한 것: numpy scipy opencv-python Pillow
자료(tools/heads/data.npz)의 출처: 표시점의 짜임과 삼각형은 Google MediaPipe 의 얼굴 모형(Apache License 2.0,
github.com/google-ai-edge/mediapipe), 머리통 둘레는 MakeHuman 기본 몸(CC0 1.0). 얼굴마다의 표시점 자리는 우리 그림에서 잼.
"""
import json,os,re,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parent;OUT=ROOT/'work/heads'
def run(code):
    r=subprocess.run([sys.executable,'-c',code],cwd=HERE/'heads',env={**os.environ,'OMP_NUM_THREADS':'1','PYTHONDONTWRITEBYTECODE':'1'},capture_output=True,text=True)
    if r.returncode:raise SystemExit(r.stderr[-1500:])
    print(r.stdout,end='',flush=True)
if __name__=='__main__':
    js=ROOT/'app/hq/heads.js';now=[int(k) for k in json.loads(re.search(r'"at":(\{[^}]*\})',js.read_text()).group(1))] if js.exists() else []
    pick=[int(a) for a in sys.argv[1:]];todo=sorted(set(pick or now)|{i for i in now if not(OUT/('%02d.npz'%i)).exists()})
    with ThreadPoolExecutor(min(4,os.cpu_count() or 1)) as P:list(P.map(lambda i:run(f'from pack import *;make({i})'),todo))
    run('from pack import *;bundle()')
