// Chiêu tủ của 36 trùm: ra khi nổi giận (dưới nửa máu). Nạp TRƯỚC sim.js; sim.js đưa bộ đồ nghề K vào khi ra chiêu.
// NE: mã tướng -> [mô tả, cách né]. Tên chiêu lấy theo bản Tối thượng của chính tướng đó (tuyet-ky.js).
// Vùng đánh có bốn hình (kieu): 0 tròn; 1 vệt dài (từ x,y theo góc a, dài d, nửa bề ngang r); 2 vành khuyên (trong..r); 3 hình quạt (góc a, nửa góc goc, tầm r).
(function (root) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const NE = {
    luubi: ['Hai nhát kiếm dài bắt chéo, rồi vành kiếm khí quanh trùm', 'Ra khỏi chữ X, rồi áp sát trùm hoặc lùi hẳn'],
    quanvu: ['Một nhát đao dài qua màn hình, rồi năm đao khí bay đi bay về', 'Bước ngang khỏi nhát đao, coi chừng đao khí quay lại'],
    truongphi: ['Tiếng thét quanh người, rồi mười nhát mâu tỏa ra', 'Lùi khỏi vòng, rồi đứng giữa hai nhát mâu'],
    trieuvan: ['Bảy đường thương nối nhau, trùm lao theo từng đường', 'Né lần lượt từng vệt, đừng đứng lại'],
    gialuong: ['Bát quái: bốn hướng nổ trước, bốn hướng nổ sau, cuối cùng nổ giữa', 'Bước chéo sang hướng vừa nổ, rồi ra khỏi tâm'],
    macsieu: ['Kỵ binh xông theo bảy làn, chừa một làn trống', 'Tìm làn trống rồi đứng vào'],
    hoangtrung: ['Năm phát tên ngắm thẳng vào bạn', 'Vệt vừa hiện là bước ngang'],
    nguydien: ['Mười lưỡi đao xoáy ra rồi xoáy về', 'Lách qua khe lúc ra, rồi lách lần nữa lúc về'],
    nguyetanh: ['Bốn nỏ gỗ dựng quanh bạn rồi thay nhau bắn', 'Chạy ra ngoài qua chỗ giữa hai nỏ'],
    taothao: ['Sáu hàng kiếm, rồi sáu hàng nữa mọc vào giữa', 'Đứng giữa hai hàng, nổ xong thì bước sang chỗ vừa nổ'],
    hahaudon: ['Hai vòng tên, vòng sau bắn vào khe của vòng trước', 'Lách khe rồi nhích nửa bước'],
    truonglieu: ['Bảy nhát chém chớp nhoáng ngay chỗ bạn đứng', 'Chạy liên tục một đường dài'],
    dienvi: ['Hai vòng kích trong và ngoài, rồi vòng ở giữa', 'Đứng vào khoảng giữa, nổ xong thì vào trong hoặc ra ngoài'],
    huachu: ['Bốn đợt sóng đất lan dần ra xa', 'Đợi sóng trong nổ xong rồi bước vào trong'],
    tumay: ['Chia chiến trường làm sáu múi, ba múi nổ trước, ba múi nổ sau', 'Đứng múi trống, rồi đổi sang múi vừa nổ'],
    quachgia: ['Bẫy băng nổ hai lần, lần sau rộng hơn', 'Ra hẳn khỏi bãi bẫy, đừng quay lại sớm'],
    tonsach: ['Ba nhát thương quét hình quạt từ bên này sang bên kia', 'Vòng về phía vừa quét xong'],
    tonquyen: ['Bạch hổ vồ ba lần, mỗi lần ba vệt vuốt', 'Chạy tiếp sau mỗi cú vồ'],
    chudu: ['Bức tường lửa quét từ bên này sang bên kia', 'Bước qua chỗ lửa vừa tắt'],
    lucton: ['Hai rồng lửa uốn lượn, đan chéo nhau', 'Chạy ngang khỏi hướng rồng bò'],
    camninh: ['Mỏ neo văng ra chín hướng rồi giật về', 'Đứng giữa hai dây neo cho tới khi neo về hết'],
    thuonghuong: ['Mưa tên trút theo dải, ngang rồi dọc, đuổi theo bạn', 'Đi chéo, đừng đi dọc theo dải'],
    lubo: ['Ba lượt chém chữ thập, mỗi lượt xoay một góc', 'Xoay quanh trùm cùng chiều với nhát chém'],
    dieuthuyen: ['Cánh hoa múa thành đường xoáy nở dần', 'Đi vòng theo chiều hoa bay'],
    dongtrac: ['Sáu vũng rượu độc sôi lên ba lần', 'Ra khỏi vũng và đợi đủ ba lần'],
    vienthieu: ['Bốn bức tường tên từ bốn phía', 'Tìm khe của bức sắp bắn'],
    truonggiac: ['Sét đánh theo ô bàn cờ, rồi đánh các ô còn lại', 'Đứng ô trống, rồi bước sang ô vừa bị đánh'],
    hoada: ['Năm cánh hoa quanh bạn, rồi vành ngoài, rồi tâm', 'Đứng yên ở giữa, hai đợt đầu qua thì chạy ra'],
    tumaviem: ['Ngọc tỷ khổng lồ giáng xuống', 'Thấy vòng là chạy thẳng ra ngoài ngay'],
    doduc: ['Cây tre chẻ làm ba, rồi lại chẻ tiếp', 'Đứng ngang hông trùm, đừng đứng cuối đường tre'],
    vuongtuan: ['Ba chiến thuyền lướt ngang, rồi ba chiếc lướt dọc', 'Đứng giữa hai thuyền, rồi tìm khe của lượt sau'],
    duongho: ['Bia đá dội sóng ra ngoài, rồi chính bia nổ', 'Đứng sát bia, sóng qua thì chạy ra'],
    dangngai: ['Ba tảng đá lăn, càng lăn càng to', 'Bước ngang khỏi đường lăn, về phía đá còn nhỏ'],
    chunghoi: ['Vòng kiếm hiện quanh bạn rồi cùng đâm vào', 'Chạy ra chỗ hở của vòng kiếm'],
    vanuong: ['Roi sắt quất lần lượt đủ một vòng quanh trùm', 'Chạy vòng theo sau ngọn roi'],
    nguyenco: ['Chín con hạc bay vòng tròn rồi về tổ', 'Lùi xa trùm hoặc áp sát trùm'],
  };
  // K: { S, e, p, th, vung(x, y, r, t, o), dan(x, y, a, v, life, o), nghi(giây), tuong(p, a, cho), R() }
  const RA = {};
  const nhom = K => K.S.live.slice(0, 3), vet = (K, x, y, a, d, r, t, o) => K.vung(x, y, r, t, Object.assign({ kieu: 1, a, d }, o)), tuTrum = (K, a, d, r, t, o) => vet(K, K.e.x, K.e.y, a, d, r, t, o);
  const giua = (K, q, a, d, r, t, o) => { const le = (o && o.le) || 0; vet(K, q.x - Math.cos(a) * d / 2 - Math.sin(a) * le, q.y - Math.sin(a) * d / 2 + Math.cos(a) * le, a, d, r, t, o); }; // vệt có tâm ở người chơi, lệch ngang le
  const vanh = (K, x, y, trong, r, t, o) => K.vung(x, y, r, t, Object.assign({ kieu: 2, trong }, o)), quat = (K, a, goc, r, t, o) => K.vung(K.e.x, K.e.y, r, t, Object.assign({ kieu: 3, a, goc }, o)), vong = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * TAU); };
  Object.assign(RA, {
    luubi(K) { K.nghi(1.1); for (const s of [-0.6, 0.6]) giua(K, K.p, K.th + s, 540, 28, 1); vanh(K, K.e.x, K.e.y, 95, 215, 1.75); },
    quanvu(K) { K.nghi(1.2); tuTrum(K, K.th, 780, 46, 1.1); for (let i = -2; i <= 2; i++) K.dan(K.e.x, K.e.y, K.th + i * 0.3, 240, 3.1, { cho: 1, ve: 1.5 }); },
    truongphi(K) { K.nghi(1.6); K.vung(K.e.x, K.e.y, 150, 1); vong(10, (i, a) => tuTrum(K, K.th + 0.31 + a, 400, 15, 1.7)); },
    trieuvan(K) { K.nghi(2.4); let x = K.e.x, y = K.e.y; for (let i = 0; i < 7; i++) { const q = K.th + (i % 2 ? PI : 0) + (K.R() - 0.5) * 1.6, nx = K.p.x + Math.cos(q) * 170, ny = K.p.y + Math.sin(q) * 170, d = Math.hypot(nx - x, ny - y) || 1; vet(K, x, y, Math.atan2(ny - y, nx - x), d, 19, 0.8, { cho: i * 0.24, dich: 1 }); x = nx; y = ny; } },
    gialuong(K) { K.nghi(1.2); const a = K.R(), { x, y } = K.p; vong(8, (i, b) => vet(K, x + Math.cos(a + b) * 62, y + Math.sin(a + b) * 62, a + b, 230, 25, i % 2 ? 1.7 : 1)); K.vung(x, y, 64, 2.4); },
    macsieu(K) { K.nghi(1); const a = K.R() * TAU, bo = K.R() * 7 | 0; for (let i = 0; i < 7; i++) if (i !== bo) giua(K, K.p, a, 820, 28, 1.05 + i * 0.1, { le: (i - 3) * 72 }); },
    hoangtrung(K) { K.nghi(2.6); for (const q of nhom(K)) for (let i = 0; i < 5; i++) tuTrum(K, 0, 900, 14, 0.75, { cho: i * 0.5, bam: q }); },
    nguydien(K) { K.nghi(1); vong(10, (i, a) => K.dan(K.e.x, K.e.y, K.th + a, 185, 3.8, { w: 1, ve: 1.9 })); },
    nguyetanh(K) { K.nghi(1); const a = K.R(); vong(4, (i, b) => { const x = K.p.x + Math.cos(a + b) * 230, y = K.p.y + Math.sin(a + b) * 230; K.vung(x, y, 34, 0.8); for (let j = 0; j < 4; j++) K.dan(x, y, a + b + PI + (j - 1.5) * 0.2, 215, 2.4, { cho: 0.85 + j * 0.22 + i * 0.12 }); }); },
    taothao(K) { K.nghi(1.6); vong(6, (i, a) => { tuTrum(K, K.th + a, 470, 23, 1); tuTrum(K, K.th + a + PI / 6, 470, 23, 1.75); }); },
    hahaudon(K) { K.nghi(1.2); vong(18, (i, a) => { K.dan(K.e.x + Math.cos(a) * 46, K.e.y + Math.sin(a) * 46, a, 180, 3.2, { cho: 0.45 }); const b = a + PI / 18; K.dan(K.e.x + Math.cos(b) * 60, K.e.y + Math.sin(b) * 60, b, 180, 3.2, { cho: 1.1 }); }); },
    truonglieu(K) { K.nghi(2); for (const q of nhom(K)) for (let i = 0; i < 7; i++) giua(K, q, K.R() * TAU, 250, 18, 0.72, { cho: i * 0.3, bam: q, giua: 1 }); },
    dienvi(K) { K.nghi(1.8); K.vung(K.e.x, K.e.y, 85, 1); vanh(K, K.e.x, K.e.y, 170, 250, 1); vanh(K, K.e.x, K.e.y, 85, 170, 1.8); },
    huachu(K) { K.nghi(2.2); K.vung(K.e.x, K.e.y, 95, 0.95); for (let i = 1; i < 4; i++) vanh(K, K.e.x, K.e.y, i * 95, i * 95 + 95, 0.95 + i * 0.45); },
    tumay(K) { K.nghi(1.8); const a = K.th + K.R() * 0.6; vong(6, (i, b) => quat(K, a + b, 0.47, 340, i % 2 ? 1.95 : 1.15)); },
    quachgia(K) { K.nghi(0.9); const a = K.R() * TAU; for (let i = 0; i < 9; i++) { const b = a + i * 2.4, r = 30 + i * 22, x = K.p.x + Math.cos(b) * r, y = K.p.y + Math.sin(b) * r; K.vung(x, y, 38, 1.05); K.vung(x, y, 56, 1.95); } },
    tonsach(K) { K.nghi(1.7); const s = K.R() < 0.5 ? 1 : -1; for (let i = 0; i < 3; i++) quat(K, K.th + (i - 1) * 0.62 * s, 0.33, 340, 0.9 + i * 0.4); },
    tonquyen(K) { K.nghi(1.7); for (const q of nhom(K)) for (let i = 0; i < 3; i++) { const a = K.R() * TAU; for (let j = -1; j < 2; j++) giua(K, q, a, 230, 13, 0.8, { cho: i * 0.55, bam: q, giua: 1, le: j * 46 }); } },
    chudu(K) { K.nghi(1.2); const a = K.R() * TAU; for (let i = 0; i < 7; i++) giua(K, K.p, a, 660, 40, 1 + i * 0.3, { le: (i - 3) * 86 }); },
    lucton(K) { K.nghi(1.2); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const u = (i - 6.5) * 50 * s, v = Math.sin(i * 0.62) * 85 * s; K.vung(K.p.x + c * u - n * v, K.p.y + n * u + c * v, 38, 0.85 + i * 0.09); } },
    camninh(K) { K.nghi(1.4); vong(9, (i, a) => K.dan(K.e.x, K.e.y, K.th + 0.35 + a, 300, 2.5, { cho: 0.35, ve: 1.25 })); },
    thuonghuong(K) { K.nghi(1.8); const a = K.R() * PI; for (const q of nhom(K)) for (let i = 0; i < 5; i++) giua(K, q, a + i % 2 * PI / 2, 560, 27, 0.9, { cho: i * 0.42, bam: q, giua: 1 }); },
    lubo(K) { K.nghi(2.2); for (let i = 0; i < 3; i++) vong(4, (j, b) => tuTrum(K, K.th + b + i * PI / 6, 440, 26, 1 + i * 0.55)); },
    dieuthuyen(K) { K.nghi(1.6); for (let i = 0; i < 30; i++) K.dan(K.e.x, K.e.y, K.th + i * 0.43, 125, 4.4, { w: 0.5, cho: i * 0.045 }); },
    dongtrac(K) { K.nghi(1); const a = K.R() * TAU; for (let i = 0; i < 6; i++) { const b = a + i * 2.4, r = 20 + i * 36; for (let j = 0; j < 3; j++) K.vung(K.p.x + Math.cos(b) * r, K.p.y + Math.sin(b) * r, 58, 1.1 + j * 0.75); } },
    vienthieu(K) { K.nghi(1.4); const a = K.R() * TAU; for (let i = 0; i < 4; i++) K.tuong(K.p, a + i * PI / 2, 0.3 + i * 0.9); },
    truonggiac(K) { K.nghi(1.4); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) K.vung(K.p.x + i * 92, K.p.y + j * 92, 44, (i + j) % 2 ? 1.95 : 1.1, { set: 1 }); },
    hoada(K) { K.nghi(1.4); const { x, y } = K.p, a = K.R() * TAU; vong(5, (i, b) => K.vung(x + Math.cos(a + b) * 118, y + Math.sin(a + b) * 118, 62, 0.95)); vanh(K, x, y, 58, 200, 1.7); K.vung(x, y, 66, 2.5); },
    tumaviem(K) { K.nghi(1.8); const { x, y } = K.p; K.vung(x, y, 205, 1.95); vong(4, (i, a) => K.vung(x + Math.cos(a + 0.78) * 285, y + Math.sin(a + 0.78) * 285, 56, 2.6)); },
    doduc(K) { K.nghi(1.6); const che = (x, y, a, d, n, t) => { vet(K, x, y, a, d, 15, t); if (n) for (const s of [-0.5, 0, 0.5]) che(x + Math.cos(a) * d, y + Math.sin(a) * d, a + s * (n > 1 ? 1 : 0.8), d * 0.78, n - 1, t + 0.4); }; che(K.e.x, K.e.y, K.th, 210, 2, 0.9); },
    vuongtuan(K) { K.nghi(1.2); const a = K.R() * TAU; for (let j = 0; j < 2; j++) for (let i = -1; i < 2; i++) giua(K, K.p, a + j * PI / 2, 840, 50, 1.2 + j * 0.95, { le: i * 165 + (K.R() - 0.5) * 30 }); },
    duongho(K) { K.nghi(1.4); const { x, y } = K.p; vanh(K, x, y, 76, 260, 1.35); K.vung(x, y, 86, 2.25); },
    dangngai(K) { K.nghi(1.4); for (let j = 0; j < 3; j++) { const a = K.R() * TAU, le = (K.R() - 0.5) * 90, c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < 9; i++) { const u = -300 + i * 72; K.vung(K.p.x + c * u - n * le, K.p.y + n * u + c * le, 22 + i * 4.5, 0.8 + i * 0.11 + j * 0.5); } } },
    chunghoi(K) { K.nghi(1.2); const b = K.R() * 16 | 0; for (let i = 3; i < 16; i++) { const a = (b + i) / 16 * TAU; K.dan(K.p.x + Math.cos(a) * 215, K.p.y + Math.sin(a) * 215, a + PI, 320, 1.35, { cho: 1 }); } },
    vanuong(K) { K.nghi(2.2); const s = K.R() < 0.5 ? 1 : -1; for (let i = 0; i < 12; i++) tuTrum(K, K.th + (i - 2) * PI / 6 * s, 330, 24, 0.8 + i * 0.13); },
    nguyenco(K) { K.nghi(1); vong(9, (i, a) => K.dan(K.e.x, K.e.y, K.th + a, 250, 3.55, { w: 1.75, cho: 0.3 })); },
  });
  root.TrumTu = { NE, RA };
})(typeof window !== 'undefined' ? window : globalThis);
