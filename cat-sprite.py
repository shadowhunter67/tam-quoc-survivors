"""Cắt ảnh gốc Codex (nguon-anh-goc/) thành sprites.png + sprites.js. Chạy: python cat-sprite.py
Bảng tướng: lưới 4x4, mỗi HÀNG một nhân vật, 4 cột là 4 khung bước. Thêm tướng: thêm bảng vào SHEETS, mã phải trùng CHARS trong sim.js.
Canh các khung theo phần thân trên để nhân vật không giật ngang khi bước."""
import json, os
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(D, 'nguon-anh-goc'); N = 128  # điểm ảnh thật mỗi ô
SHEETS = {'shu1': ['luubi', 'quanvu', 'truongphi', 'trieuvan'], 'shu2': ['gialuong', 'macsieu', 'hoangtrung', 'nguydien'], 'wei1': ['taothao', 'hahaudon', 'truonglieu', 'dienvi'], 'wei2': ['huachu', 'tumay', 'quachgia', 'vienthieu'],
          'wu1': ['tonsach', 'tonquyen', 'chudu', 'lucton'], 'wu2': ['camninh', 'thuonghuong', 'dieuthuyen', 'hoada'], 'qun1': ['lubo', 'dongtrac', 'truonggiac', 'nguyetanh'], 'tan1': ['tumaviem', 'doduc', 'vuongtuan', 'duongho'], 'tan2': ['dangngai', 'chunghoi', 'vanuong', 'nguyenco'], 'moi1': ['tonkien', 'thaisutu', 'lamong', 'tieukieu'], 'moi2': ['manhhoach', 'chucdung', 'tatu', 'hoahung'], 'moi3': ['truongcap', 'chanco', 'giahu', 'khuongduy'], 'ngua1': ['n-xichtho', 'n-dichlu', 'n-tuyetanh', 'n-hacvan'], 'ngua2': ['n-traohoang', 'n-chieuda'], 'thu1': ['', '', 't-ngua', 't-nguavang'], 'thu2': ['t-hac', 't-hacvang', 't-trau', 't-traulua'], 'ho': ['t-ho', 't-bachho'], 'bo1': ['b-tonsach', 'b-tumay', 'b-dongtrac', ''], 'bo2': ['b-chudu', 'b-quachgia'], 'ngua3': ['n-lyphisa', 'n-khoaihang', 'n-kinhpham', 'n-hanhuyet'], 'ngua4': ['n-bontieu', 'n-otruy'], 'ngua5': ['n-phienvu', 'n-truydien'], 'ngua6': ['n-duhuy', 'n-mocma'], 'ngua7': ['n-hoanham', 'n-bacmac'], 'ngua8': ['n-hoatong', 'n-manbao'], 'dich': ['d-tot', 'd-ma', 'd-xe', 'd-cung'],
          'quai1': ['q-soi', 'q-thuan', 'q-camtu', 'q-lien'], 'quai2': ['q-trong', 'q-daosi', 'q-phao', 'q-voi'], 'quai3': ['q-luoi', 'q-thichkhach', 'q-hoanguu', 'q-phuthuy']}
RIDE = ['q-hoanguu', 'q-soi', 'q-phao', 'q-voi', 'ma-do', 'd-ma', 'n-xichtho', 'n-dichlu', 'n-tuyetanh', 'n-hacvan', 'n-traohoang', 'n-chieuda', 'n-lyphisa', 'n-khoaihang', 'n-kinhpham', 'n-hanhuyet', 'n-bontieu', 'n-otruy', 'n-phienvu', 'n-truydien', 'n-duhuy', 'n-mocma', 'n-hoanham', 'n-bacmac', 'n-hoatong', 'n-manbao']; BALL = ['dan-phao']
YEN = ['n-bontieu', 'n-otruy', 'n-phienvu', 'n-truydien', 'n-duhuy', 'n-mocma', 'n-hoanham', 'n-bacmac', 'n-hoatong', 'n-manbao']  # canh các khung theo vùng yên và lưng, để người cưỡi không trượt khỏi yên
GIU = ['t-ho', 't-bachho', 't-ngua', 't-nguavang', 't-hac', 't-hacvang', 't-trau', 't-traulua']  # thú của tuyệt kỹ: ảnh gốc đã vẽ đúng chỗ trong ô, canh lại chỉ làm giật
def shrink(im, w, h):
    a = np.asarray(im.convert('RGBA')).astype(float) / 255; a[..., :3] *= a[..., 3:]
    b = np.stack([np.asarray(Image.fromarray(a[..., i].astype('float32')).resize((w, h), Image.BOX)) for i in range(4)], -1)
    al = b[..., 3:]; b[..., :3] = np.where(al > .01, b[..., :3] / np.maximum(al, .01), 0); b[..., 3] = al[..., 0] >= .5
    return (b * 255).round().clip(0, 255).astype('uint8')
def bbox(f):
    ys, xs = np.nonzero(f[..., 3]); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def shift(f, dx, dy):
    o = np.zeros_like(f); h, w = f.shape[:2]
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = f[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]; return o
def clean(f):  # bỏ mảnh lẻ lọt từ ô bên cạnh: chỉ giữ các mảng dính liền đủ lớn, hoặc không chạm mép ô
    a = f[..., 3] > 0; lab = np.zeros(a.shape, int); n = 0; sizes = {}
    for y, x in zip(*np.nonzero(a)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n; pts = []
        while st:
            q, p = st.pop(); pts.append((q, p))
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    u, v = q + i, p + j
                    if 0 <= u < a.shape[0] and 0 <= v < a.shape[1] and a[u, v] and not lab[u, v]: lab[u, v] = n; st.append((u, v))
        sizes[n] = pts
    big = max(len(p) for p in sizes.values()); f = f.copy()
    for pts in sizes.values():
        edge = any(q in (0, a.shape[0] - 1) or p in (0, a.shape[1] - 1) for q, p in pts)
        if len(pts) < 6 or (edge and len(pts) < big * .3):
            for q, p in pts: f[q, p] = 0
    return f
frames = {}
for sh, names in SHEETS.items():
    if not os.path.exists(f'{SRC}/{sh}.png'): print('thiếu', sh); continue
    s = shrink(Image.open(f'{SRC}/{sh}.png'), N * 4, N * (2 if sh in ('ho', 'ngua2', 'bo2', 'ngua4', 'ngua5', 'ngua6', 'ngua7', 'ngua8') else 4))
    for r, name in enumerate(names):
        if name: frames[name] = [s[r * N:r * N + N, c * N:c * N + N] for c in range(4)]
for name in ('ma-do', 'dan-phao'):  # hai ảnh cũ, lưới 2x2
    s = shrink(Image.open(f'{SRC}/{name}.png'), N * 2, N * 2); frames[name] = [s[r * N:r * N + N, c * N:c * N + N] for r in (0, 1) for c in (0, 1)]
rows, meta, y = [], {}, 0
for name, fr in frames.items():
    fr = [np.pad(clean(f), ((24, 24), (24, 24), (0, 0))) for f in fr]
    x0, y0, x1, y1 = bbox(fr[0]); top = slice(y0, y0 + int((y1 - y0) * .5)); ref = fr[0][top].astype(int); out = [fr[0]]; cot = slice(None)
    if name in YEN: h0, w0 = y1 - y0, x1 - x0; cot = slice(x0 + int(w0 * .42), x0 + int(w0 * .7)); top = slice(y0 + int(h0 * .1), y0 + int(h0 * .72)); ref = fr[0][top, cot].astype(int)
    for f in fr[1:]:
        if name in GIU: out.append(f); continue
        if name in BALL: b = bbox(f); out.append(shift(f, (x0 + x1 - b[0] - b[2]) // 2, (y0 + y1 - b[1] - b[3]) // 2)); continue
        dys = range(-16, 17) if name in RIDE else [y1 - bbox(f)[3]]
        _, dx, dy = min((np.abs(shift(f, dx, dy)[top, cot].astype(int) - ref).sum(), dx, dy) for dx in range(-20, 21) for dy in dys)
        out.append(shift(f, dx, dy))
    bs = np.array([bbox(f) for f in out]); l, t = bs[:, :2].min(0) - 1; r, b = bs[:, 2:].max(0) + 1
    out = [f[t:b, l:r] for f in out]; rows.append(np.concatenate(out, 1))
    lo = out[0][0 if name in GIU or name in YEN else int((b - t) * .8):, :, 3]; xs = np.nonzero(lo.sum(0))[0]  # ax = giữa hai bàn chân, để vũ khí dài không làm lệch người
    meta[name] = dict(x=0, y=y, w=int(r - l), h=int(b - t), ax=round(float(xs.min() + xs.max()) / 2, 1), n=4); y += int(b - t)
# rồng vẽ thẳng một đường, đầu bên phải; hieu-ung.js cắt lát uốn theo đường bay. ay = trục thân (từ trên xuống), co = chỗ cổ (đầu là khối cứng từ đó sang phải)
im = Image.open(f'{SRC}/rong.png').convert('RGBA'); al = np.asarray(im)[..., 3] >= 128; ho = np.nonzero(~al[im.height // 4:im.height * 3 // 4].any(1))[0] + im.height // 4; giua = int(ho[len(ho) // 2])
for name, a, b in (('rong-do', 0, giua), ('rong-vang', giua, im.height)):
    ys, xs = np.nonzero(al[a:b]); l, r, t, d = int(xs.min()), int(xs.max()) + 1, a + int(ys.min()), a + int(ys.max()) + 1; w = 500; h = round((d - t) * w / (r - l)); f = shrink(im.crop((l, t, r, d)), w, h); rows.append(f)
    than = np.nonzero(f[:, int(w * .4):int(w * .55), 3].all(1))[0]; meta[name] = dict(x=0, y=y, w=w, h=h, ax=w / 2, n=1, ay=round(float(than.min() + than.max()) / 2, 1), co=0.735); y += h
I = 48
def giua_o(f):  # biểu tượng vẽ lệch trong ô thì đưa về giữa, không thì nhìn lệch trong khung tròn của thẻ
    if not f[..., 3].any(): return f
    x0, y0, x1, y1 = bbox(f); return shift(f, int(np.floor((I - x0 - x1) / 2 + .5)), int(np.floor((I - y0 - y1) / 2 + .5)))
for name, k in (('ky1', 4), ('ky2', 4), ('ky3', 4), ('te1', 4), ('te2', 4), ('te3', 4), ('tt1', 4), ('tt2', 4), ('tt3', 4), ('icon', 5), ('bieu-tuong', 3), ('bieu-tuong-2', 2), ('nam-cham', 2), ('tb1', 4), ('tb2', 4), ('tb3', 4), ('tb4', 3), ('tb5', 4), ('tb6', 4), ('tb7', 4), ('tb8', 4), ('ky4', 4), ('te4', 4), ('tt4', 4), ('tb9', 4)):  # lưới biểu tượng k x k (ky1 đến ky3: tuyệt kỹ, te1 đến te3: bản tiến hóa, tt1 đến tt3: bản Tối thượng, đều theo thứ tự CHARS; tt3: ô 4 đến 7 là bốn chỉ số tiềm năng, ô 9 đến 13 là ngũ hành kim mộc thủy hỏa thổ để dành; te3: hàng đầu là tiến hóa, 11 ô sau là món cửa hàng; tb1 đến tb3: 36 báu vật theo thứ tự CHARS, rồi 4 món trắng, 4 món xanh theo ô vũ khí giáp mũ bảo vật, cuối cùng là giá binh khí; tb4: món thêm của bộ riêng từng tướng, 3 món một hàng, hàng cuối là mũ của từng bộ; tb5: các bộ riêng sau đó, mỗi tướng một hàng, 3 món thêm rồi tới báu vật cũ vẽ lại, ô cuối cùng là Huyền Thiết), trải thành các hàng 9 ô
    s = shrink(Image.open(f'{SRC}/{name}.png'), I * k, I * k); c = [giua_o((clean if name == 'icon' else lambda f: f)(s[r * I:r * I + I, q * I:q * I + I])) for r in range(k) for q in range(k)]
    C = 9; c += [np.zeros((I, I, 4), 'uint8')] * (-len(c) % C); g = np.concatenate([np.concatenate(c[i:i + C], 1) for i in range(0, len(c), C)]); rows.append(g); meta[name] = dict(x=0, y=y, w=I, h=I, ax=I / 2, n=len(c), c=C); y += g.shape[0]
W = max(r.shape[1] for r in rows); sheet = np.concatenate([np.pad(r, ((0, 0), (0, W - r.shape[1]), (0, 0))) for r in rows])
Image.fromarray(sheet).quantize(256, method=Image.FASTOCTREE, dither=Image.NONE).save(f'{D}/sprites.png', optimize=True)
open(f'{D}/sprites.js', 'w', encoding='utf8').write('// Sinh tự động bởi cat-sprite.py\nwindow.SPRITES = ' + json.dumps(meta) + ';\n')
print(sheet.shape, os.path.getsize(f'{D}/sprites.png'), {k: (v['w'], v['h']) for k, v in meta.items()})
