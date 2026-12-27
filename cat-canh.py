"""Ảnh gốc Codex (nguon-anh-goc/) -> thư mục anh/: nền 5 chiến trường, đồ vật rải trên đất, quân địch riêng từng trận, tranh trang chính.
Chạy: python cat-canh.py [dat|vat|quan|tranh|mat ...], không ghi gì là làm hết. Ghi thêm anh/anh.js (vị trí từng ảnh trong tấm)."""
import json, os, sys
import numpy as np
from PIL import Image, ImageEnhance
D = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(D, 'nguon-anh-goc'); OUT = os.path.join(D, 'anh'); os.makedirs(OUT, exist_ok=True)
sys.stdout.reconfigure(encoding='utf-8')  # cửa sổ lệnh Windows mặc định không in được tiếng Việt
LAM = set(sys.argv[1:]) or {'dat', 'vat', 'quan', 'tranh', 'mat'}
JS = os.path.join(OUT, 'anh.js'); meta = json.loads(open(JS, encoding='utf8').read().split('=', 1)[1].rstrip().rstrip(';')) if os.path.exists(JS) else {}

# ---- nền đất: khâu mép bằng đường cắt ít lộ nhất, để lặp không thấy đường nối ----
def duong_cat(err):  # err[y, x]: đi từ trên xuống, mỗi hàng lệch tối đa 1 điểm; lặp 3 lần rồi lấy khúc giữa để đầu và cuối khớp nhau
    e = np.concatenate([err] * 3); h, w = e.shape; c = e.copy(); INF = 1e18
    for y in range(1, h):
        p = c[y - 1]; c[y] += np.minimum(p, np.minimum(np.r_[INF, p[:-1]], np.r_[p[1:], INF]))
    x = int(c[-1].argmin()); d = [x]
    for y in range(h - 1, 0, -1):
        lo = max(0, x - 1); x = lo + int(c[y - 1, lo:min(w, x + 2)].argmin()); d.append(x)
    n = err.shape[0]; return np.array(d[::-1][n:2 * n]), float(c[-1].min()) / 3
def khau(a):  # khâu mép trái với mép phải
    h, w = a.shape[:2]; best = None
    for ov in range(90, 262, 4):
        err = np.abs(a[:, :ov] - a[:, w - ov:]).sum(-1); d, gia = duong_cat(err); gia /= h
        if best is None or gia < best[0]: best = (gia, ov, d)
    gia, ov, d = best; x = np.arange(ov)[None]; m = np.clip((x - d[:, None]) / 3 + .5, 0, 1)[..., None]  # trái đường cắt: phần đuôi, phải: phần đầu
    noi = a[:, w - ov:] * (1 - m) + a[:, :ov] * m; print('   mép chồng', ov, 'sai lệch', round(gia, 1)); return np.concatenate([noi, a[:, ov:w - ov]], 1)
DAT = {1: (.80, .97, .92), 2: (.80, .97, .82), 3: (.80, .98, .86), 4: (.86, 1.06, .88), 5: (.72, .88, .92)}  # độ tương phản, sáng, đậm màu: hạ bớt để quân nổi lên trên nền
CO = 1024
if 'dat' in LAM:
    meta['dat'] = {}
    for k, (tp, sg, mau) in DAT.items():
        a = np.asarray(Image.open(f'{SRC}/dat{k}.png').convert('RGB')).astype(float); print('nền', k); a = khau(a); a = khau(a.transpose(1, 0, 2)).transpose(1, 0, 2)
        tb = a.mean((0, 1)); a = ((a - tb) * tp + tb) * sg; im = ImageEnhance.Color(Image.fromarray(a.round().clip(0, 255).astype('uint8'))).enhance(mau)
        w, h = im.size; big = Image.new('RGB', (w * 3, h * 3)); [big.paste(im, (i * w, j * h)) for i in range(3) for j in range(3)]  # thu nhỏ trên bản lặp 3x3 để mép vẫn khớp
        im = big.resize((CO * 3, CO * 3), Image.LANCZOS).crop((CO, CO, CO * 2, CO * 2)); im.save(f'{OUT}/dat-{k}.webp', quality=62, method=6)
        meta['dat'][k] = '#%02x%02x%02x' % tuple(int(v) for v in np.asarray(im).mean((0, 1))); print('  ', w, h, os.path.getsize(f'{OUT}/dat-{k}.webp') // 1024, 'KB', meta['dat'][k])

# ---- cắt ô trong tấm lưới ----
def shrink(im, w, h):
    a = np.asarray(im.convert('RGBA')).astype(float) / 255; a[..., :3] *= a[..., 3:]
    b = np.stack([np.asarray(Image.fromarray(a[..., i].astype('float32')).resize((w, h), Image.BOX)) for i in range(4)], -1)
    al = b[..., 3:]; b[..., :3] = np.where(al > .01, b[..., :3] / np.maximum(al, .01), 0); b[..., 3] = al[..., 0] >= .5
    return (b * 255).round().clip(0, 255).astype('uint8')
def mang(a):  # đánh số các mảng dính liền
    lab = np.zeros(a.shape, int); out = []
    for y, x in zip(*np.nonzero(a)):
        if lab[y, x]: continue
        n = len(out) + 1; st = [(y, x)]; lab[y, x] = n; pts = []
        while st:
            q, p = st.pop(); pts.append((q, p))
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    u, v = q + i, p + j
                    if 0 <= u < a.shape[0] and 0 <= v < a.shape[1] and a[u, v] and not lab[u, v]: lab[u, v] = n; st.append((u, v))
        out.append(pts)
    return out
def sach(f):  # bỏ mảnh lẻ lọt từ ô bên cạnh
    a = f[..., 3] > 0; ms = mang(a); big = max(len(p) for p in ms); f = f.copy()
    for pts in ms:
        if len(pts) < 6 or (any(q in (0, a.shape[0] - 1) or p in (0, a.shape[1] - 1) for q, p in pts) and len(pts) < big * .3):
            for q, p in pts: f[q, p] = 0
    return f
def bbox(f):
    ys, xs = np.nonzero(f[..., 3]); return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
def luu(sheet, ten, mau=256): Image.fromarray(sheet).quantize(mau, method=Image.FASTOCTREE, dither=Image.NONE).save(f'{OUT}/{ten}', optimize=True); print(ten, sheet.shape, os.path.getsize(f'{OUT}/{ten}') // 1024, 'KB')

if 'vat' in LAM:  # 50 món đồ nằm trên đất: tấm 10 cột x 5 hàng, mỗi hàng một trận (5 món tấm vat1, 5 món tấm vat2)
    N = 96; hang = []; o = []
    S = [shrink(Image.open(f'{SRC}/vat{i}.png'), N * 5, N * 5) for i in (1, 2)]
    for r in range(5):
        cs = []
        for s in S:
            for c in range(5):
                f = sach(s[r * N:r * N + N, c * N:c * N + N]); x0, y0, x1, y1 = bbox(f); g = np.zeros_like(f); w, h = x1 - x0, y1 - y0; l = (N - w) // 2; g[N - h - 1:N - 1, l:l + w] = f[y0:y1, x0:x1]; cs.append(g); o.append([w, h])  # canh giữa, sát đáy ô
        hang.append(np.concatenate(cs, 1))
    luu(np.concatenate(hang), 'vat.png'); meta['vat'] = dict(n=N, o=o)

def lech(f, dx, dy):
    o = np.zeros_like(f); h, w = f.shape[:2]
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = f[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]; return o
if 'quan' in LAM:  # quân địch trận 2 đến 5, cùng bố cục với dich.png (bộ binh, kỵ binh, lực sĩ, cung thủ; mỗi hàng 4 khung bước)
    N = 128; hang = []; m = {}
    for b in (2, 3, 4, 5):
        if not os.path.exists(f'{SRC}/quan{b}.png'): print('thiếu quan', b); continue
        s = shrink(Image.open(f'{SRC}/quan{b}.png'), N * 4, N * 4)
        for r, k in enumerate(('tot', 'ma', 'xe', 'cung')):
            fr = [np.pad(sach(s[r * N:r * N + N, c * N:c * N + N]), ((24, 24), (24, 24), (0, 0))) for c in range(4)]
            x0, y0, x1, y1 = bbox(fr[0]); top = slice(y0, y0 + int((y1 - y0) * .5)); ref = fr[0][top].astype(int); out = [fr[0]]
            for f in fr[1:]:
                dys = range(-16, 17) if k == 'ma' else [y1 - bbox(f)[3]]
                _, dx, dy = min((np.abs(lech(f, dx, dy)[top].astype(int) - ref).sum(), dx, dy) for dx in range(-20, 21) for dy in dys); out.append(lech(f, dx, dy))
            bs = np.array([bbox(f) for f in out]); l, t = bs[:, :2].min(0) - 1; rr, bb = bs[:, 2:].max(0) + 1; out = [f[t:bb, l:rr] for f in out]
            lo = out[0][int((bb - t) * .8):, :, 3]; xs = np.nonzero(lo.sum(0))[0]; hang.append((f'd{b}-{k}', np.concatenate(out, 1), round(float(xs.min() + xs.max()) / 2, 1)))
    W = max(h[1].shape[1] for h in hang); cot = [[], []]; cao = [0, 0]  # xếp hai cột cho tấm ảnh vuông vắn
    for ten, g, ax in hang:
        i = 0 if cao[0] <= cao[1] else 1; m[ten] = dict(a='quan', x=i * W, y=cao[i], w=g.shape[1] // 4, h=g.shape[0], ax=ax, n=4); cot[i].append(np.pad(g, ((0, 0), (0, W - g.shape[1]), (0, 0)))); cao[i] += g.shape[0]
    H = max(cao); cs = [np.pad(np.concatenate(c), ((0, H - cao[i]), (0, 0), (0, 0))) for i, c in enumerate(cot)]; luu(np.concatenate(cs, 1), 'quan.png'); meta['quan'] = m

if 'tranh' in LAM:  # tranh nền trang chính và 6 bức cảnh
    if os.path.exists(f'{SRC}/menu.png'): Image.open(f'{SRC}/menu.png').convert('RGB').save(f'{OUT}/menu.webp', quality=74, method=6); print('menu', os.path.getsize(f'{OUT}/menu.webp') // 1024, 'KB')
    if os.path.exists(f'{SRC}/tran.png'):
        im = Image.open(f'{SRC}/tran.png').convert('RGB'); a = np.asarray(im).astype(int).max(-1); toi = a < 26
        def khoang(v, n):  # tìm các dải tối ngăn giữa các bức
            L = len(v); cut = [0]
            for i in range(1, n): c = L * i // n; r = range(c - L // 24, c + L // 24); b = [j for j in r if v[j] > .9]; cut += [min(b), max(b) + 1] if b else [c, c]
            return cut + [L]
        X, Y = khoang(toi.mean(0), 3), khoang(toi.mean(1), 2)
        for i in range(6):  # tran-1..5 là năm trận, tran-6 là kho báu (cửa hàng)
            c, r = i % 3, i // 3; im.crop((X[c * 2] + 3, Y[r * 2] + 3, X[c * 2 + 1] - 3, Y[r * 2 + 1] - 3)).resize((500, 500), Image.LANCZOS).save(f'{OUT}/tran-{i + 1}.webp', quality=72, method=6)
        print('tran', [os.path.getsize(f'{OUT}/tran-{i}.webp') // 1024 for i in range(1, 7)], 'KB')

if 'mat' in LAM:  # chân dung tròn: tìm cụm màu da trong khung đứng (khung 1) của từng tướng; vài người da đỏ, da sạm hoặc hở vai thì ghi tay
    SP = json.loads(open(f'{D}/sprites.js', encoding='utf8').read().split('=', 1)[1].rstrip().rstrip(';')); at = Image.open(f'{D}/sprites.png').convert('RGBA'); m = {}
    TAY = dict(quanvu=(.57, .22), truongphi=(.60, .30), nguydien=(.56, .32), dienvi=(.50, .18), huachu=(.55, .30), camninh=(.45, .37))  # tính theo cạnh dài của khung hình
    for k, v in SP.items():
        if v['n'] != 4 or k.startswith('d-') or k in ('ma-do', 'dan-phao', 'bieu-tuong-2'): continue
        w, h = v['w'], v['h']; f = np.asarray(at.crop((v['x'] + w, v['y'], v['x'] + 2 * w, v['y'] + h))).astype(int); R, G, B, A = (f[..., i] for i in range(4))
        da = (A > 0) & (R > 185) & (G > 120) & (B > 70) & (R - G > 18) & (G - B > 12) & (R - B < 150) & (R - B > 45); da[int(h * .62):] = False
        I = np.pad(da.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0))); cw, ch = 30, 24
        _, x, y = max((I[y + ch, x + cw] - I[y, x + cw] - I[y + ch, x] + I[y, x] - abs(x + cw / 2 - v['ax']) * 2.2, x + cw / 2, y + ch / 2) for y in range(h - ch) for x in range(w - cw))
        if k in TAY: x, y = TAY[k][0] * max(w, h), TAY[k][1] * max(w, h)
        m[k] = [round(float(x), 1), round(float(y), 1)]
    meta['mat'] = m; print('chân dung', len(m))
open(JS, 'w', encoding='utf8').write('// Sinh tự động bởi cat-canh.py\nwindow.ANH = ' + json.dumps(meta) + ';\n')
