"""주문서로 받은 그림(work/art/src/received/order2, 커밋하지 않음)을 새 사옥에서 쓰는 판으로 자름. python3 tools/build_seasons.py
→ app/hq/trees_spring·trees_autumn·trees_winter.webp (trees.webp 와 같은 4×4 칸, 나무만 바뀌고 덤불과 돌은 그대로),
  app/hq/party.webp (생일과 강아지 물건 4×4 칸), app/hq/views.webp (창밖 풍경 2×2)"""
import cv2, numpy as np
from pathlib import Path
from build_faces import key
R = Path(__file__).resolve().parents[1]; S = R / 'work/art/src/received/order2'; O = R / 'app/hq'
CW, CH = 640, 800
def things(name, n, nx):
    """분홍 바탕에서 그림을 하나씩. 오른쪽 아래 만든 표시는 뺌"""
    c, a = key(cv2.imread(str(S / (name + '.webp')))); h, w = a.shape; a[int(h * .89):, int(w * .915):] = 0
    m = cv2.dilate((a > .3).astype(np.uint8), np.ones((13, 13), np.uint8)); k, lab, st, ce = cv2.connectedComponentsWithStats(m); big = sorted(range(1, k), key=lambda i: -st[i, 4])[:n]; ny = n // nx
    big.sort(key=lambda i: (int(ce[i][1] / h * ny), ce[i][0])); out = []
    for i in big:
        x, y, bw, bh = st[i, :4]; q = np.dstack([c * a[..., None], a * 255])[y:y + bh, x:x + bw] * (lab[y:y + bh, x:x + bw] == i)[..., None]
        rows, cols = np.where(q[..., 3] > 90); out.append(q[rows.min():rows.max() + 1, cols.min():cols.max() + 1])
    return out
def put(G, q, x, y, w, h, foot):
    """칸 안에 가운데로, 밑을 맞춰 넣음 (미리 곱한 색)"""
    k = min(w / q.shape[1], h / q.shape[0]); s = cv2.resize(q.astype(np.float32), None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); H, W = s.shape[:2]; X = int(x - W / 2); Y = int(y - foot - H); G[Y:Y + H, X:X + W] = s
def save(G, name, q=86):
    a = np.clip(G[..., 3:], 0, 255); c = np.clip(G[..., :3] / np.maximum(a, 1) * 255, 0, 255); cv2.imwrite(str(O / name), np.dstack([c, a]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
def trunk(q):
    """줄기 밑동의 가운데를 칸 가운데에 맞추려고 옆을 채움. 밑의 땅 선은 지움"""
    m = q[..., 3] > 120; low = m[int(len(m) * .9):int(len(m) * .96)]; xs = np.where(low.any(0))[0]; cx = (xs.min() + xs.max()) / 2; line = np.where(m[-6:].any(0))[0]
    if line.max() - line.min() > (xs.max() - xs.min()) * 1.9: q = q[:-5].copy(); q[-3:, :int(xs.min()) - 2] = 0; q[-3:, int(xs.max()) + 3:] = 0
    W = q.shape[1]; pad = int(round(W - 2 * cx)); return np.pad(q, ((0, 0), (max(0, pad), max(0, -pad)), (0, 0)))
CELL = [0, 1, 2, 3, 4, 5, 6, 7, 12, 13]                # 나무가 있는 칸
PLAN = {'spring': ('a1_spring', [0, 1, 2, 3, 5, 2, 6, 4, 7, 1], []), 'autumn': ('a2_autumn', [0, 1, 2, 3, 4, 5, 6, 7, 2, 0], []), 'winter': ('a3_winter', [0, 1, 2, 3, 4, None, 6, 7, 5, None], [5, 13])}
if __name__ == '__main__':
    base = cv2.imread(str(O / 'trees.webp'), cv2.IMREAD_UNCHANGED).astype(np.float32); base[..., :3] *= base[..., 3:] / 255
    size = lambda k: (lambda a: (a[0].max() - a[0].min(), a[1].max() - a[1].min()))(np.where(base[k // 4 * CH:k // 4 * CH + CH, k % 4 * CW:k % 4 * CW + CW, 3] > 90))
    for n, (f, use, keep) in PLAN.items():
        L = [trunk(q) for q in things(f, 8, 4)]; G = base.copy()
        for k, u in zip(CELL, use):
            if u is None: continue
            x, y = k % 4 * CW, k // 4 * CH; G[y:y + CH, x:x + CW] = 0; put(G, L[u], x + CW / 2, y + CH, 636, max(size(k)[0], 690), 9)
        save(G, f'trees_{n}.webp')
    G = np.zeros((1280, 1280, 4), np.float32); P = things('c3_party', 16, 4)
    for i, q in enumerate(P): put(G, q, i % 4 * 320 + 160, i // 4 * 320 + 320, 304, 304, 5)
    save(G, 'party.webp', 88); print([(round(q.shape[1] / q.shape[0], 2)) for q in P])
    v = cv2.imread(str(S / 'b1_view.webp')); pink = (v[..., 1].astype(int) < 70) & (v[..., 0] > 190) & (v[..., 2] > 190); m = (~pink).astype(np.uint8); k, lab, st, ce = cv2.connectedComponentsWithStats(m); big = sorted(sorted(range(1, k), key=lambda i: -st[i, 4])[:4], key=lambda i: (ce[i][1] > v.shape[0] / 2, ce[i][0])); out = []
    for i in big:
        x, y, bw, bh = st[i, :4]; q = v[y + 8:y + bh - 8, x + 8:x + 8 + int((bw - 16) * (.93 if i == big[3] else 1))]      # 마지막 그림은 오른쪽 아래 만든 표시를 잘라 냄
        out.append(cv2.resize(q, (864, 534), interpolation=cv2.INTER_AREA))
    cv2.imwrite(str(O / 'views.webp'), np.vstack([np.hstack(out[:2]), np.hstack(out[2:])]), [cv2.IMWRITE_WEBP_QUALITY, 84])
    print({f.name: f.stat().st_size // 1024 for f in O.glob('*.webp')})
