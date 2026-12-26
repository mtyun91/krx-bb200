"""자판 소리 묶음 만들기: app/hq/keys.js

실제 기계식 자판을 녹음한 소리(https://github.com/tplai/kbsim, MIT, Copyright (c) Thomas Lai)를 받아
요즘 많이 쓰는 낮고 둥근 자판("도각도각")의 높이와 길이에 맞게 다듬어 한 파일로 묶는다.
쓰는 법: python3 tools/build_keys.py work/keys
  work/keys 아래에 자판 이름마다 폴더(alpaca, gateron-black-ink, gateron-red-ink, holy-panda, mx-black, mx-brown)가 있고
  그 안에 press_key1~5 · press_space · press_enter · press_back · release_key … 가 있어야 한다. 원본은 저장소에 넣지 않는다.
"""
import base64, json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, resample, sosfiltfilt

SR, OUT = 48000, 24000
A, B, C, D, E, F = 'gateron-black-ink', 'gateron-red-ink', 'alpaca', 'holy-panda', 'mx-brown', 'mx-black'
# 자판 넷. 소리마다 (폴더, 파일, 높이, 낮은 소리 dB, 높은 소리 dB). 글자 다섯 줄 · 사이띄개 · 엔터 · 지우개 · 글자 떼기 · 큰 키 떼기
# 글자에는 큰 키를 눌렀을 때의 통울림을 겹침(높이, 크기). 낮고 둥근 자판을 녹음한 소리와 재어 가장 닮은 값
keys = lambda f, r, hi, r2, m, a, b: [(f, f'press_key{n}', r * (1 + (3 - n) * a), 0, hi, r2 * (1 + (3 - n) * b), m) for n in range(1, 6)]
BOARDS = [
    keys(A, .94, -6, .80, 1.4, .014, .016) + [(A, 'press_space', 1.05, 0, -6), (B, 'press_enter', .94, 0, -6), (B, 'press_back', .86, 0, -6), (A, 'release_key', .82, 0, -6), (B, 'release_space', .74, 0, -3)],
    keys(B, .90, -6, .92, 1.4, .014, .008) + [(B, 'press_space', .90, 0, 0), (B, 'press_enter', .90, 0, -6), (B, 'press_back', .82, 0, -6), (B, 'release_key', .74, 0, -6), (B, 'release_space', .70, 0, -3)],
    keys(C, .90, -10, .92, 1.7, .008, .008) + [(C, 'press_space', .85, 0, 0), (C, 'press_enter', .86, 0, -6), (C, 'press_back', 1.02, 6, 0), (C, 'release_key', .74, 6, -6), (C, 'release_space', .72, 0, 0)],
    keys(D, .94, -10, .80, 1.1, .008, .016) + [(D, 'press_space', 1.05, 0, -6), (D, 'press_enter', 1.05, 0, -6), (D, 'press_back', .90, 0, -6), (E, 'release_key', .85, 0, -6), (D, 'release_back', .95, 0, 0)],
]
LEVEL = [0, 0, 0, 0, 0, 2, 2.5, .8, -5, -3.5]  # 글자를 0 으로 본 크기(dB)
# 마우스: 스위치 소리를 높이고 짧게 잘라, 누르는 '딸' 셋과 떼는 '깍' 셋. (폴더, 파일, 높이, 낮은 소리, 높은 소리, 통울림 높이, 크기)
MOUSE = [(F, 'press_key1', 1.12, 0, 0, 1.0, .62), (F, 'press_key3', 1.18, 0, 0, 1.06, .56), (F, 'press_key5', 1.1, 0, 0, .96, .66), (F, 'release_key', 1.36, 0, 0, 1.3, .42), (B, 'release_key', 1.42, 0, 0, 1.36, .4), (F, 'release_space', 1.4, 0, 0, 1.26, .44)]
MOUSE_LEVEL = [-6, -6, -6, -10, -10, -10]


def read(root, folder, name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(root / folder / f'{name}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, '<f4').astype(float)


def shape(x, rate, low, high, hold=.004, tail=.02):
    x = sosfiltfilt(butter(2, 90, 'hp', fs=SR, output='sos'), x)
    env = np.convolve(x ** 2, np.ones(48) / 48, 'same')
    x = x[max(0, int(np.argmax(env > env.max() * .05)) - 60):][:int(.06 * SR)]  # 닿기 1 ms 앞에서 자름
    x = np.pad(x, (240, 480))
    x = resample(x, int(len(x) / rate))[int(240 / rate):]
    f = np.fft.rfftfreq(1 << 14, 1 / SR) + 1
    x = np.fft.irfft(np.fft.rfft(x, 1 << 14) * 10 ** ((low / (1 + (f / 750) ** 4) + high * (1 - 1 / (1 + (f / 3600) ** 4))) / 20))[:len(x)]
    t, top = np.arange(len(x)) / SR, int(np.argmax(np.convolve(x ** 2, np.ones(96) / 96, 'same'))) / SR
    x = x * np.where(t < top + hold, 1, np.exp(-(t - top - hold) / tail)) * np.clip((len(x) - np.arange(len(x))) / (.006 * SR), 0, 1)  # 녹음한 방의 잡음은 지움
    x[:24] *= np.linspace(0, 1, 24)
    return resample(x, len(x) * OUT // SR)


def loud(x):  # 귀에 들리는 크기(A 가중)
    f = np.fft.rfftfreq(1 << 13, 1 / OUT) + 1e-3
    a = 12194 ** 2 * f ** 4 / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2))
    return np.sqrt((np.abs(np.fft.rfft(x, 1 << 13) * a) ** 2).sum())


def one(root, f, n, r, lo, hi, r2=0, m=0, *cut):
    x = shape(read(root, f, n), r, lo, hi, *cut)
    if not m:
        return x
    y, top = shape(read(root, C, 'press_space'), r2, 0, -6, *cut), lambda v: int(np.argmax(np.convolve(v ** 2, np.ones(24), 'same')))
    out, d = np.zeros(max(len(x), len(y)) + 200), top(x) - top(y)  # 두 소리의 꼭대기를 맞춤
    out[max(0, -d):][:len(x)] += x / np.sqrt((x ** 2).sum())
    out[max(0, d):][:len(y)] += y / np.sqrt((y ** 2).sum()) * m
    return out[:max(len(x) + max(0, -d), len(y) + max(0, d))]


def main(root):
    made = [[one(root, *k) for k in b] for b in BOARDS]
    made = [[x / loud(x) * 10 ** (LEVEL[k] / 20) for k, x in enumerate(b)] for b in made]
    made.append([x[:int(.03 * OUT)] / loud(x) * 10 ** (v / 20) for v, x in ((v, one(root, *k, .0012, .0035)) for k, v in zip(MOUSE, MOUSE_LEVEL))])
    peak = max(np.abs(x).max() for b in made for x in b)
    blob, table = bytearray(), []
    for b in made:
        row = []
        for x in b:
            m = np.abs(x).max()
            y = np.clip(x / m, -1, 1)
            y = np.sign(y) * np.log1p(255 * np.abs(y)) / np.log(256)  # 한 소리 점을 1 바이트로
            row.append([len(blob), len(y), round(float(m / peak), 4)])
            blob += np.round(y * 127 + 128).astype(np.uint8).tobytes()
        table.append(row)
    notice = (root / A / 'LICENSE').read_text(encoding='utf-8').strip()
    out = Path(__file__).resolve().parent.parent / 'app' / 'hq' / 'keys.js'
    out.write_text('/* 새 사옥 — 자판과 마우스 소리. 실제 기계식 자판 녹음을 tools/build_keys.py 로 다듬어 묶음(손으로 고치지 않음). 소리를 켰을 때만 불러옴.\n\n' + notice + '\n*/\nwindow.KEYREC=' + json.dumps({'sr': OUT, 't': table}, separators=(',', ':'))[:-1] + ',"b":"' + base64.b64encode(bytes(blob)).decode() + '"};\n', encoding='utf-8', newline='\n')
    print(out, out.stat().st_size, '바이트', sum(len(b) for b in made), '소리', len(blob) / OUT, '초')
    return made


if __name__ == '__main__':
    main(Path(sys.argv[1] if len(sys.argv) > 1 else 'work/keys'))
