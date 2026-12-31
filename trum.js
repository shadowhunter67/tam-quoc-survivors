// Chiêu riêng của mọi trùm: bản nhẹ ra ngay từ đầu, bản đầy đủ khi nổi giận (dưới 35% máu). Cuối file (RI) là ba chiêu thường, cũng riêng từng trùm. Nạp TRƯỚC sim.js; sim.js đưa bộ đồ nghề K vào khi ra chiêu.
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
    tonkien: ['Sáu vạch đao vây thành vòng quanh bạn, rồi giữa vòng nổ', 'Chui qua khe giữa hai vạch ra ngoài'],
    thaisutu: ['Vòng đấu khóa quanh bạn, sáu nhát song kích bổ dồn', 'Ở trong vòng, đổi chỗ liên tục'],
    lamong: ['Đâm thẳng, quét ngang, bổ nổ, rồi lặp lại từ hướng khác', 'Bước ngang, lùi ra, rồi chạy tiếp'],
    tieukieu: ['Bốn lốc xoáy đuổi theo bạn rồi nổ tung', 'Chạy một mạch cho tới khi lốc dừng'],
    manhhoach: ['Năm lính đằng giáp vây quanh, lần lượt nổ, rồi tâm nổ', 'Đứng giữa lúc đầu, rồi thoát qua chỗ vừa nổ'],
    chucdung: ['Mười hai phi đao tỏa ra, dừng lại rồi bay ngược về', 'Lách khe lúc ra, đừng đứng cùng hướng lúc về'],
    tatu: ['Bốn phân thân hiện ra, mỗi phân thân tung bùa một vòng', 'Đứng xa các phân thân, lách giữa các lá bùa'],
    hoahung: ['Ba nhát chém nửa vòng nối nhau, nhát sau dài hơn nhát trước', 'Lùi xa dần sau mỗi nhát'],
    truongcap: ['Hai hàng vuốt từ hai bên khép lại, rồi thêm hai hàng trên dưới', 'Đứng chính giữa rồi chạy dọc theo khe'],
    chanco: ['Sáu nốt nhạc nối thành dây quanh bạn, dây nổ rồi nốt nổ', 'Ở giữa vòng dây, hoặc ra hẳn ngoài'],
    giahu: ['Khói độc loang từ sáu góc vào tâm, xen kẽ hai đợt', 'Bước vào vũng vừa nổ xong'],
    khuongduy: ['Chín nhát thương liên hoàn quanh trùm, rồi vành thương quét rộng', 'Lùi khỏi trùm, đợi vành thương quét xong'],
  };
  // K: { S, e, p, th, vung(x, y, r, t, o), dan(x, y, a, v, life, o), nghi(giây), tuong(p, a, cho), lao(số lượt, giây báo trước), goi([loại quân]), R() }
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
    tonkien(K) { K.nghi(1.5); const { x, y } = K.p, a = K.R() * TAU; vong(6, (i, b) => { const [u, v] = [x + Math.cos(a + b) * 150, y + Math.sin(a + b) * 150], c = a + b + PI / 2; vet(K, u - Math.cos(c) * 62, v - Math.sin(c) * 62, c, 124, 20, 1 + i * 0.06); }); K.vung(x, y, 112, 2.1); },
    thaisutu(K) { K.nghi(2.4); const { x, y } = K.p; vanh(K, x, y, 190, 285, 1); for (let i = 0; i < 6; i++) K.vung(x, y, 56, 0.72, { cho: 0.3 + i * 0.36, bam: K.p }); },
    lamong(K) { K.nghi(2.5); for (let i = 0; i < 2; i++) { const o = i * 1.35, a = K.th + i * 0.5; tuTrum(K, a, 520, 30, 0.85, { cho: o }); quat(K, a, 1.05, 250, 0.85, { cho: o + 0.4 }); K.vung(K.p.x, K.p.y, 84, 0.85, { cho: o + 0.8, bam: K.p }); } },
    tieukieu(K) { K.nghi(1.2); for (const q of nhom(K)) vong(4, (i, a) => K.vung(q.x + Math.cos(a) * 190, q.y + Math.sin(a) * 190, 50, 1.9 + i * 0.35, { duoi: 104, bam2: q })); },
    manhhoach(K) { K.nghi(1.5); const { x, y } = K.p, a = K.R() * TAU; vong(5, (i, b) => K.vung(x + Math.cos(a + b) * 135, y + Math.sin(a + b) * 135, 72, 1 + i * 0.28)); K.vung(x, y, 70, 2.75); },
    chucdung(K) { K.nghi(1.2); vong(12, (i, a) => K.dan(K.e.x, K.e.y, K.th + a + 0.13, 265, 3.3, { cho: 0.3 + (i % 3) * 0.12, ve: 1.55 })); },
    tatu(K) { K.nghi(1.4); const a = K.R() * TAU; vong(4, (i, b) => { const x = K.p.x + Math.cos(a + b) * 210, y = K.p.y + Math.sin(a + b) * 210; K.vung(x, y, 42, 0.85); vong(6, (j, u) => K.dan(x, y, u + i * 0.26, 170, 2.6, { cho: 0.9 + i * 0.25 })); }); },
    hoahung(K) { K.nghi(2.3); for (let i = 0; i < 3; i++) quat(K, K.th + (i - 1) * 0.45, 1.2, 200 + i * 75, 0.9, { cho: i * 0.62 }); },
    truongcap(K) { K.nghi(1.7); const { x, y } = K.p, a = K.R() * TAU; for (let j = 0; j < 2; j++) for (const s of [-1, 1]) for (let i = -2; i < 3; i++) { const b = a + j * PI / 2, u = 185 * s, v = i * 60; K.vung(x + Math.cos(b) * u - Math.sin(b) * v, y + Math.sin(b) * u + Math.cos(b) * v, 28, 1.75, Object.assign({ cho: j * 0.95 }, troi(s > 0 ? b + PI : b, 122))); } },
    chanco(K) { K.nghi(1.7); const a = K.R() * TAU, D = [0, 1, 2, 3, 4, 5].map(i => cach(K.p, a + i * TAU / 6, 165)); for (let i = 0; i < 6; i++) { noi(K, ...D[i], ...D[(i + 1) % 6], 20, 1 + i * 0.1); K.vung(...D[i], 74, 2 + i * 0.1); } },
    giahu(K) { K.nghi(1.6); const { x, y } = K.p, a = K.R() * TAU; for (let j = 0; j < 3; j++) vong(6, (i, b) => K.vung(x + Math.cos(a + b + j * 0.26) * (230 - j * 85), y + Math.sin(a + b + j * 0.26) * (230 - j * 85), 52 - j * 8, (i % 2 ? 1.75 : 1) + j * 0.3)); },
    khuongduy(K) { K.nghi(2.4); const s = K.R() < 0.5 ? 1 : -1; for (let i = 0; i < 9; i++) tuTrum(K, K.th + (i * 4 % 9) * TAU / 9 * s, 350, 21, 0.85 + i * 0.13); vanh(K, K.e.x, K.e.y, 100, 260, 2.6); },
  });
  // Ba chiêu thường của từng trùm, không trùm nào dùng chung với trùm nào: mã tướng -> [[tên, mô tả, cách né, ra chiêu] x 3]. Chiêu thứ ba chỉ có từ khi dưới 70% máu.
  // Vùng biết động (dừng lại 0,45 giây trước khi nổ): vx, vy trôi; xoay quay quanh gốc; duoi: tốc độ bám theo người trong bam2; lon: phình to mỗi giây.
  const cach = (q, a, d) => [q.x + Math.cos(a) * d, q.y + Math.sin(a) * d], xa = K => Math.hypot(K.p.x - K.e.x, K.p.y - K.e.y), dau = K => K.R() < 0.5 ? 1 : -1;
  const troi = (a, v) => ({ vx: Math.cos(a) * v, vy: Math.sin(a) * v }), noi = (K, x, y, x2, y2, r, t, o) => vet(K, x, y, Math.atan2(y2 - y, x2 - x), Math.hypot(x2 - x, y2 - y), r, t, o);
  const quan2 = (K, al, v) => 2 * v * Math.sin(al) / Math.max(130, Math.min(420, xa(K))); // độ lượn để đạn bay lệch góc al vòng lại đúng chỗ người chơi
  const RI = {
    luubi: [
      ['Ngũ Hổ hợp vây', 'Năm mũi thương từ năm hướng lần lượt đâm qua chỗ bạn', 'Bước ngang vào giữa hai vệt', K => { K.nghi(1.9); const { x, y } = K.p, a = K.R() * TAU; vong(5, (i, b) => vet(K, x + Math.cos(a + b) * 330, y + Math.sin(a + b) * 330, a + b + PI, 460, 24, 0.95 + i * 0.3)); }],
      ['Đào viên tụ nghĩa', 'Gọi bốn bộ binh và hai thuẫn binh, kiếm khí che kín quanh người', 'Lùi khỏi vành kiếm, dọn quân trước', K => { K.nghi(1.2); vanh(K, K.e.x, K.e.y, 60, 165, 1); K.goi(['tot', 'tot', 'thuan', 'tot', 'tot', 'thuan']); }],
      ['Đích Lư phi khê', 'Ngựa Đích Lư nhảy ba bước dài, bước nào cũng giậm nổ', 'Chạy ngang khỏi hướng nhảy', K => { K.nghi(2.1); const d = Math.max(110, xa(K) * 0.55); for (let i = 1; i < 4; i++) K.vung(...cach(K.e, K.th, d * i), 78, 0.45 + i * 0.45, { dich: 1 }); }]],
    quanvu: [
      ['Thanh Long yển nguyệt', 'Đao quét nửa vòng phía trước, rồi quét nốt nửa vòng sau', 'Vòng ra sau lưng trùm, quét xong thì vòng lại', K => { K.nghi(1.8); quat(K, K.th, 1.35, 270, 0.95); quat(K, K.th + PI, 1.35, 270, 0.95, { cho: 0.75 }); }],
      ['Ôn tửu trảm tướng', 'Một đường đao thẳng tới sau lưng bạn, rồi trùm hiện ra ở cuối đường', 'Bước ngang, đừng chạy theo đường đao', K => { K.nghi(1.6); const d = xa(K) + 130; tuTrum(K, K.th, d, 34, 0.85); K.vung(...cach(K.e, K.th, d), 92, 1.35, { dich: 1 }); }],
      ['Thủy yêm thất quân', 'Ba dải nước lũ trôi ngang qua chỗ bạn', 'Đứng giữa hai dải và trôi cùng chiều nước', K => { K.nghi(1.5); const a = K.R() * TAU; for (let i = -1; i < 2; i++) giua(K, K.p, a, 700, 40, 1.9, Object.assign({ le: i * 160 - 150 }, troi(a + PI / 2, 105))); }]],
    truongphi: [
      ['Đương Dương nhất hống', 'Tiếng quát hình quạt rất rộng, rồi sóng âm dội ra mọi phía', 'Ra khỏi quạt, rồi lách giữa hai mũi', K => { K.nghi(1.5); quat(K, K.th, 0.75, 380, 1); vong(12, (i, a) => K.dan(K.e.x, K.e.y, K.th + a, 170, 3, { cho: 1.05 })); }],
      ['Trượng bát liên kích', 'Ba loạt đâm, mỗi loạt ba mũi mâu xen vào khe của loạt trước', 'Đứng giữa hai mũi, nổ xong bước sang', K => { K.nghi(2.2); for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) tuTrum(K, K.th + i * 0.42 + (j % 2 ? 0.21 : 0), 420, 21, 0.85, { cho: j * 0.55 }); }],
      ['Túy tửu loạn vũ', 'Say rượu nhảy loạn năm lần quanh bạn, chỗ nào cũng giậm nổ', 'Chạy thẳng ra xa, đừng đứng xem', K => { K.nghi(2.6); for (let i = 0; i < 5; i++) K.vung(...cach(K.p, K.R() * TAU, 30 + K.R() * 110), 66, 0.85 + i * 0.38, { dich: 1 }); }]],
    trieuvan: [
      ['Thất tiến thất xuất', 'Phi ngựa xuyên qua chỗ bạn ba lượt, mỗi lượt đổi một hướng', 'Bước ngang từng lượt, đừng quay về chỗ cũ', K => { K.nghi(2.5); let x = K.e.x, y = K.e.y; for (let i = 0; i < 3; i++) { const a = Math.atan2(K.p.y - y, K.p.x - x), d = Math.hypot(K.p.x - x, K.p.y - y) + 170, u = x + Math.cos(a) * d, v = y + Math.sin(a) * d; vet(K, x, y, a, d, 30, 0.8, { cho: i * 0.6 }); K.vung(u, v, 46, 0.8, { cho: 0.08 + i * 0.6, dich: 1 }); x = u + (K.R() - 0.5) * 120; y = v + (K.R() - 0.5) * 120; } }],
      ['Long đảm toàn phong', 'Năm ngọn thương xoay quanh trùm như chong chóng', 'Chạy cùng chiều thương xoay, hoặc lùi hẳn ra', K => { K.nghi(1.9); const s = dau(K) * 0.55; vong(5, (i, a) => tuTrum(K, K.th - s * 1.15 + a, 330, 20, 1.6, { xoay: s })); }],
      ['Song long xuất hải', 'Hai dòng thương khí lượn chữ S đan vào nhau', 'Chạy ngang ra ngoài hai dòng', K => { K.nghi(1.3); for (let i = 0; i < 10; i++) for (const s of [-1, 1]) K.dan(K.e.x, K.e.y, K.th + s * 0.55, 240, 2.8, { cho: 0.4 + i * 0.09, w: -s * quan2(K, 0.55, 240) }); }]],
    gialuong: [
      ['Thuyền cỏ mượn tên', 'Hai hàng tên từ hai phía bay ngược chiều, xen kẽ nhau', 'Đứng vào khe, đừng chạy dọc theo tên', K => { K.nghi(1.2); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); for (let i = -6; i < 7; i++) { const s = i % 2 ? 1 : -1, le = i * 40; K.dan(K.p.x - c * 330 * s - n * le, K.p.y - n * 330 * s + c * le, s > 0 ? a : a + PI, 175, 3.7, { cho: 0.6 }); } }],
      ['Mộc ngưu lưu mã', 'Gọi hai lực sĩ, bốn trâu gỗ lăn dồn về phía bạn', 'Lách giữa hai trâu ra ngoài', K => { K.nghi(1.1); const a = K.R() * TAU; vong(4, (i, b) => K.vung(...cach(K.p, a + b, 235), 50, 1.9, troi(a + b + PI, 125))); K.goi(['xe', 'xe']); }],
      ['Thất tinh đăng', 'Bảy ngọn đèn xếp hình Bắc Đẩu, nổ lần lượt', 'Bước vào chỗ đèn vừa tắt', K => { K.nghi(1.8); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); [[-190, -30], [-110, -55], [-40, -25], [25, 10], [40, 95], [140, 110], [150, 15]].forEach(([u, v], i) => K.vung(K.p.x + c * u - n * v, K.p.y + n * u + c * v, 58, 0.95 + i * 0.2)); }]],
    macsieu: [
      ['Tây Lương thiết kỵ', 'Gọi ba kỵ binh rồi cùng lao hai lượt', 'Bước ngang khỏi làn đỏ', K => { K.goi(['ma', 'ma', 'ma']); K.lao(2, 0.8); }],
      ['Vó ngựa dồn dập', 'Hai hàng dấu vó giậm dài từ trùm qua chỗ bạn', 'Bước hẳn sang một bên', K => { K.nghi(1.8); for (let i = 0; i < 12; i++) { const [x, y] = cach(K.e, K.th, 60 + i * 44), s = i % 2 ? 1 : -1; K.vung(x - Math.sin(K.th) * 30 * s, y + Math.cos(K.th) * 30 * s, 36, 0.75 + i * 0.09); } }],
      ['Hồi mã thương', 'Đâm tới trước, quay ngựa đâm ra sau, rồi quét rộng phía trước', 'Ra bên hông trùm, đừng vòng ra sau', K => { K.nghi(2.1); tuTrum(K, K.th, 440, 32, 0.85); tuTrum(K, K.th + PI, 440, 32, 0.85, { cho: 0.45 }); quat(K, K.th, 0.6, 320, 0.9, { cho: 0.95 }); }]],
    hoangtrung: [
      ['Bách bộ xuyên dương', 'Bia tên hiện dưới chân bạn: vành ngoài nổ trước, hồng tâm nổ sau', 'Đứng giữa hồng tâm và vành ngoài', K => { K.nghi(1.6); for (const q of nhom(K)) { const { x, y } = q; vanh(K, x, y, 92, 170, 0.95); K.vung(x, y, 50, 0.95, { cho: 0.25 }); vanh(K, x, y, 170, 235, 0.95, { cho: 0.65 }); } }],
      ['Lạc nhật cung', 'Hai loạt tên xòe rộng, loạt sau bắn vào khe', 'Lách một khe rồi nhích nửa bước', K => { K.nghi(1.5); for (let j = 0; j < 2; j++) for (let i = -4; i < 5; i++) K.dan(K.e.x, K.e.y, K.th + (i + j * 0.5) * 0.26, 290, 2.2, { cho: 0.35 + j * 0.65 }); }],
      ['Định Quân Sơn', 'Từ đỉnh núi chém xuống: nêm giữa trước, hai sườn sau', 'Tránh sang sườn, nổ xong lại vào giữa', K => { K.nghi(1.8); quat(K, K.th, 0.24, 540, 0.95); for (const s of [-1, 1]) quat(K, K.th + s * 0.54, 0.27, 540, 0.95, { cho: 0.7 }); }]],
    nguydien: [
      ['Phản cốt', 'Hiện ra ngay sau lưng bạn rồi chém vòng rộng', 'Chạy tới trước thật xa, đừng quay lại', K => { K.nghi(1.8); const x = K.p.x - (K.p.fx || 1) * 100, y = K.p.y - (K.p.fy || 0) * 100; K.vung(x, y, 74, 0.9, { dich: 1 }); vanh(K, x, y, 74, 178, 0.85, { cho: 0.7 }); }],
      ['Tý Ngọ kỳ mưu', 'Bốn lưỡi đao cắm quanh chỗ bạn rồi xoay như kim đồng hồ', 'Ra xa theo khe giữa hai lưỡi', K => { K.nghi(1.6); const a = K.th + PI / 4, s = dau(K) * 0.8; vong(4, (i, b) => vet(K, K.p.x, K.p.y, a + b, 270, 19, 1.5, { xoay: s })); }],
      ['Huyết đao cuồng vũ', 'Đao bay xoáy ra từng lưỡi rồi quay đầu xoáy về', 'Đi vòng ngược chiều xoáy', K => { K.nghi(1.5); for (let i = 0; i < 16; i++) K.dan(K.e.x, K.e.y, K.th + i * 0.785 + (i >> 3) * 0.39, 210, 3, { cho: 0.3 + i * 0.05, w: 1.3, ve: 1.5 }); }]],
    nguyetanh: [
      ['Hỏa Ngưu trận', 'Trâu lửa xông theo làn: làn chẵn trước, làn lẻ sau', 'Đứng vào làn trống, loạt sau hiện ra thì bước sang làn vừa nổ', K => { K.nghi(1.8); const a = K.R() * TAU; for (let i = 0; i < 8; i++) giua(K, K.p, a, 760, 34, 1.05, { le: (i - 3.5) * 70, cho: i % 2 ? 0.95 : 0 }); }],
      ['Cơ quan mộc nhân', 'Gọi mộc nhân, sáu bánh răng lăn vòng quanh bạn', 'Đứng yên ở tâm hoặc chui qua khe', K => { K.nghi(1.1); const a = K.R() * TAU, s = dau(K); vong(6, (i, b) => K.vung(...cach(K.p, a + b, 155), 45, 1.7, troi(a + b + s * PI / 2, 95))); K.goi(['thuan', 'xe', 'thuan']); }],
      ['Bánh răng nghiền', 'Ba vành răng quanh trùm nổ trước, các vành xen giữa nổ sau', 'Đứng vành trống, rồi bước sang vành vừa nổ', K => { K.nghi(1.9); const { x, y } = K.e; for (let i = 0; i < 5; i++) vanh(K, x, y, 60 + i * 62, 122 + i * 62, 1, i % 2 ? { cho: 0.85 } : null); }]],
    taothao: [
      ['Hổ Báo Kỵ', 'Ba đường kỵ binh xông thẳng qua chỗ bạn, gọi thêm bốn kỵ binh', 'Chạy tiếp, đừng dừng sau mỗi vệt', K => { K.nghi(1.8); for (const q of nhom(K)) for (let i = 0; i < 3; i++) giua(K, q, K.R() * TAU, 700, 38, 0.85, { cho: i * 0.6, bam: q, giua: 1 }); K.goi(['ma', 'ma', 'ma', 'ma']); }],
      ['Vọng mai chỉ khát', 'Một vùng lớn nổ dưới chân, rồi bốn vùng chờ sẵn ở bốn lối thoát', 'Ra khỏi vùng giữa rồi quay lại ngay', K => { K.nghi(1.7); const { x, y } = K.p, a = K.R() * TAU; K.vung(x, y, 118, 1.05); vong(4, (i, b) => K.vung(x + Math.cos(a + b) * 185, y + Math.sin(a + b) * 185, 88, 0.95, { cho: 0.75 })); }],
      ['Bảy mươi hai mộ giả', 'Mười hai ngôi mộ hiện quanh bạn, một nửa nổ trước, một nửa nổ sau', 'Đứng trên mộ mờ, rồi bước sang mộ vừa nổ', K => { K.nghi(1.5); const a = K.R() * TAU; for (let i = 0; i < 12; i++) K.vung(...cach(K.p, a + i * 2.4, 28 + i * 18), 47, i % 2 ? 1.85 : 1.05); }]],
    hahaudon: [
      ['Bạt tiễn hoàn địch', 'Ba hàng tên song song bắn dồn về phía bạn', 'Đứng giữa hai hàng', K => { K.nghi(1.4); for (let s = -1; s < 2; s++) for (let i = 0; i < 5; i++) K.dan(K.e.x - Math.sin(K.th) * s * 82, K.e.y + Math.cos(K.th) * s * 82, K.th, 280, 2.3, { cho: 0.45 + i * 0.16 }); }],
      ['Độc nhãn trừng', 'Hai luồng mắt từ hai bên khép lại trước mặt trùm', 'Chạy ngang ra ngoài trước khi khép', K => { K.nghi(1.9); for (const s of [-1, 1]) quat(K, K.th + s * 1.35, 0.3, 390, 1.6, { xoay: -s * 1 }); }],
      ['Đạm tinh cuồng kích', 'Vòng tên tung ra, rồi lao theo tên ba lượt', 'Lách khe tên, rồi bước ngang ba lần', K => { vong(12, (i, a) => K.dan(K.e.x, K.e.y, K.th + 0.26 + a, 150, 3.4)); K.lao(3, 0.9); }]],
    truonglieu: [
      ['Tiêu Dao Tân đột kích', 'Vồ tới chỗ bạn bốn lần liền', 'Chạy một đường dài, đừng vòng lại', K => { K.nghi(2.5); for (let i = 0; i < 4; i++) K.vung(K.p.x, K.p.y, 64, 0.75, { cho: i * 0.5, bam: K.p, dich: 1 }); }],
      ['Tám trăm tử sĩ', 'Gọi bốn bộ binh, hai kỵ binh, chém mở đường phía trước', 'Tránh sang bên, dọn bộ binh', K => { K.nghi(1.2); quat(K, K.th, 0.85, 235, 0.95); K.goi(['tot', 'ma', 'tot', 'tot', 'ma', 'tot']); }],
      ['Dạ tập liên hoàn', 'Phi tiêu từ bốn góc bay chéo qua quanh bạn', 'Đứng sát giữa, tiêu bay sượt qua', K => { K.nghi(1.3); const a = K.R() * TAU; vong(4, (i, b) => { for (let j = 0; j < 4; j++) { const [x, y] = cach(K.p, a + b, 290); K.dan(x, y, a + b + PI + 0.26 + j * 0.1, 260, 2.6, { cho: 0.7 + j * 0.15 }); } }); }]],
    dienvi: [
      ['Phi kích song hoàn', 'Kích ném vòng ra hai bên rồi khép lại chỗ bạn', 'Áp sát trùm hoặc chạy ngang thật nhanh', K => { K.nghi(1.4); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.dan(K.e.x, K.e.y, K.th + s * (0.75 + i * 0.14), 270, 2.2, { cho: 0.4 + i * 0.07, w: -s * quan2(K, 0.75 + i * 0.14, 270) }); }],
      ['Lồng kích Ác Lai', 'Bốn ngọn kích đóng thành lồng vuông, rồi giữa lồng nổ', 'Nép vào góc lồng hoặc ra hẳn ngoài', K => { K.nghi(1.7); const { x, y } = K.p, a = K.R() * TAU; for (let j = 0; j < 2; j++) for (const s of [-1, 1]) giua(K, { x, y }, a + j * PI / 2, 360, 24, 0.95, { le: s * 140 }); K.vung(x, y, 100, 1, { cho: 0.75 }); }],
      ['Song kích phá sơn', 'Hai kích bổ song song hai bên, rồi cả hai chập vào giữa', 'Đứng chính giữa, nổ xong bước ngang', K => { K.nghi(1.8); for (const s of [-1, 1]) vet(K, K.e.x - Math.sin(K.th) * 64 * s, K.e.y + Math.cos(K.th) * 64 * s, K.th, 430, 32, 0.9); tuTrum(K, K.th, 460, 40, 0.9, { cho: 0.65 }); }]],
    huachu: [
      ['Lõa y đại chiến', 'Nhảy bổ xuống đầu bạn, đá văng ra sáu hướng', 'Rời vòng lớn, rồi lách đá', K => { K.nghi(1.6); const { x, y } = K.p; K.vung(x, y, 112, 1.05, { dich: 1 }); vong(8, (i, a) => K.dan(x, y, a + 0.2, 190, 2.4, { cho: 1.1 })); }],
      ['Ném đá tảng', 'Bốn tảng đá lăn từ trùm tới, càng lăn càng to', 'Lùi ngang, đứng xa đường lăn', K => { K.nghi(1.4); const d = xa(K); for (let i = 0; i < 4; i++) K.vung(K.e.x, K.e.y, 26, 1.35 + i * 0.22, Object.assign({ lon: 34 }, troi(K.th + (i - 1.5) * 0.34, Math.min(330, d / (0.9 + i * 0.22))))); }],
      ['Kéo đuôi trâu', 'Quật trâu quét hai cánh tay dài quanh người', 'Chạy cùng chiều, hoặc áp sát trùm sau lưng cánh tay', K => { K.nghi(2); const s = dau(K) * 1.25; for (const b of [1.5, 1.5 + PI]) tuTrum(K, K.th - b * Math.sign(s), 370, 36, 1.7, { xoay: s }); }]],
    tumay: [
      ['Lang cố', 'Hiện ra sau lưng, rồi đánh chặn ngay trước mặt', 'Bước sang ngang, đừng tới cũng đừng lùi', K => { K.nghi(1.7); const fx = K.p.fx || 1, fy = K.p.fy || 0, { x, y } = K.p; K.vung(x - fx * 85, y - fy * 85, 68, 0.95, { dich: 1 }); K.vung(x + fx * 85, y + fy * 85, 82, 0.9, { cho: 0.55 }); }],
      ['Bóng sói bám gót', 'Hai bóng ấn bám theo chân bạn rồi nổ', 'Chạy liền một mạch, tới lúc bóng dừng hẳn', K => { K.nghi(1.2); for (const q of nhom(K)) for (let i = 0; i < 2; i++) K.vung(...cach(q, K.R() * TAU, 150), 62, 2 + i * 0.7, { duoi: 118, bam2: q }); }],
      ['Thao quang dưỡng hối', 'Năm ấn nổ lần lượt, mỗi ấn vỡ ra bốn mảnh bay đi', 'Đi theo sau thứ tự nổ, coi chừng mảnh', K => { K.nghi(1.6); const a = K.R() * TAU; vong(5, (i, b) => { const [x, y] = cach(K.p, a + b, 145), t = 1 + i * 0.25; K.vung(x, y, 55, t); vong(4, (j, u) => K.dan(x, y, a + b + u, 135, 2.2, { cho: t })); }); }]],
    quachgia: [
      ['Băng phong tam trùng', 'Ba vòng băng khép dần từ ngoài vào, cuối cùng nổ ở tâm', 'Đứng yên giữa tâm, ba vòng nổ xong thì chạy ra', K => { K.nghi(1.8); const { x, y } = K.p; vanh(K, x, y, 250, 350, 1); vanh(K, x, y, 160, 250, 1.55); vanh(K, x, y, 85, 160, 2.1); K.vung(x, y, 85, 2.95); }],
      ['Mưa băng trùy', 'Băng trùy rơi so le từ một phía', 'Nhìn khe giữa hai trùy rồi lách', K => { K.nghi(1.2); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < 16; i++) { const le = (i * 7 % 16 - 7.5) * 44; K.dan(K.p.x - c * 330 - n * le, K.p.y - n * 330 + c * le, a, 225, 3, { cho: 0.5 + i * 0.11 }); } }],
      ['Lục giác tuyết hoa', 'Bông tuyết sáu cánh nở dưới chân bạn, mỗi cánh có hai nhánh', 'Ra giữa hai cánh, sát tâm', K => { K.nghi(1.5); const { x, y } = K.p, a = K.R() * TAU; vong(6, (i, b) => { vet(K, x, y, a + b, 260, 15, 1.1); const [u, v] = cach(K.p, a + b, 150); for (const s of [-1, 1]) vet(K, u, v, a + b + s * 0.95, 95, 12, 1.1, { cho: 0.45 }); }); }]],
    tonsach: [
      ['Tiểu Bá Vương xung trận', 'Xông thẳng qua chỗ bạn, tới nơi thì thương tỏa năm hướng', 'Bước ngang, rồi đứng giữa hai mũi', K => { K.nghi(1.9); const d = xa(K) + 70, [x, y] = cach(K.e, K.th, d); tuTrum(K, K.th, d, 38, 0.85); K.vung(x, y, 80, 0.95, { dich: 1 }); vong(5, (i, b) => vet(K, x, y, K.th + b + PI / 5, 330, 19, 0.85, { cho: 0.7 })); }],
      ['Quyết đấu Thần Đình', 'Vòng đấu vây quanh bạn, ba nhát thương đâm xuyên bên trong', 'Ở trong vòng, né từng nhát', K => { K.nghi(2.2); const { x, y } = K.p, a = K.R() * TAU; vanh(K, x, y, 215, 310, 1.05); for (let i = 0; i < 3; i++) giua(K, { x, y }, a + i * 1.05, 430, 26, 0.85, { cho: 0.35 + i * 0.5 }); }],
      ['Giang Đông mãnh tướng', 'Gọi kỵ binh và thuẫn binh, phóng bảy ngọn thương mở đường', 'Lách giữa hai thương, bước ngang khi ngựa phi', K => { K.nghi(1); for (let i = -3; i < 4; i++) K.dan(K.e.x, K.e.y, K.th + i * 0.24, 300, 2, { cho: 0.45 + Math.abs(i) * 0.12 }); K.goi(['ma', 'thuan', 'ma', 'thuan']); }]],
    tonquyen: [
      ['Xạ hổ Lăng Đình', 'Thả năm con sói, bắn kèm ba mũi tên lớn', 'Dọn sói trước, bước ngang khi tên bay', K => { K.nghi(1); for (let i = -1; i < 2; i++) for (let j = 0; j < 2; j++) K.dan(K.e.x, K.e.y, K.th + i * 0.2, 310, 2, { cho: 0.5 + j * 0.4 }); K.goi(['soi', 'soi', 'soi', 'soi', 'soi']); }],
      ['Thế chân vạc', 'Ba vệt đóng thành tam giác quanh bạn, rồi ba đỉnh nổ lớn', 'Đứng giữa tam giác', K => { K.nghi(1.8); const a = K.R() * TAU, D = [0, 1, 2].map(i => cach(K.p, a + i * TAU / 3, 225)); for (let i = 0; i < 3; i++) { noi(K, ...D[i], ...D[(i + 1) % 3], 25, 1); K.vung(...D[i], 125, 0.95, { cho: 0.7 }); } }],
      ['Thiết tỏa hoành giang', 'Ba dây xích giăng ngang sông, rồi hai dây giăng chéo', 'Đứng giữa hai dây, rồi dịch dọc theo dây', K => { K.nghi(1.8); const a = K.R() * TAU; for (let i = -1; i < 2; i++) giua(K, K.p, a, 700, 24, 0.95, { le: i * 125 + 62 }); for (const s of [-1, 1]) giua(K, K.p, a + 0.95, 700, 24, 0.95, { le: s * 78, cho: 0.75 }); }]],
    chudu: [
      ['Mưa lửa Xích Bích', 'Lửa phủ kín quanh bạn, chỉ chừa một chỗ trống, chỗ trống nổ sau cùng', 'Chạy vào chỗ trống, nổ xong thì ra ngay', K => { K.nghi(1.5); const { x, y } = K.p, a = K.R() * TAU, ho = K.R() * 6 | 0; K.vung(x, y, 56, 1.6); for (const [n, r] of [[6, 104], [12, 208]]) vong(n, (i, b) => K.vung(x + Math.cos(a + b) * r, y + Math.sin(a + b) * r, 56, n === 6 && i === ho ? 1.45 : 1.6, n === 6 && i === ho ? { cho: 1.35 } : null)); }],
      ['Khúc hữu ngộ', 'Bốn nhịp đàn, mỗi nhịp một cung sóng âm lệch khe nhau', 'Lách khe theo nhịp, trái rồi phải', K => { K.nghi(1.7); for (let j = 0; j < 4; j++) for (let i = -3; i < 4; i++) K.dan(K.e.x, K.e.y, K.th + (i + (j % 2) * 0.5) * 0.3, 165, 3.6, { cho: 0.35 + j * 0.42 }); }],
      ['Hỏa thuyền liên hoàn', 'Hàng thuyền lửa trôi về phía bạn, chừa đúng một khe', 'Tìm khe giữa hai thuyền', K => { K.nghi(1.4); const a = K.R() * TAU, ho = 1 + (K.R() * 4 | 0), c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < 6; i++) if (i !== ho) { const le = (i - 2.5) * 108; K.vung(K.p.x - c * 230 - n * le, K.p.y - n * 230 + c * le, 60, 2.1, troi(a, 140)); } }]],
    lucton: [
      ['Hỏa thiêu liên doanh', 'Các dãy trại cháy lan dần từ bên này sang bên kia', 'Băng qua dãy vừa cháy xong', K => { K.nghi(1.6); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < 6; i++) for (let j = -1; j < 2; j++) { const u = (i - 2.5) * 88, v = j * 96 + (i % 2) * 30; K.vung(K.p.x + c * u - n * v, K.p.y + n * u + c * v, 46, 0.95 + i * 0.24); } }],
      ['Bát trận mê đồ', 'Tường đá mọc thành đường xoắn vuông vây quanh bạn', 'Đứng yên ở lõi, hoặc men theo lối trống', K => { K.nghi(1.7); let [x, y] = cach(K.p, K.th + 0.78, 95), a = K.th + 0.78 + PI * 0.75; for (let i = 0; i < 6; i++) { const d = 135 + i * 48; vet(K, x, y, a, d, 20, 0.95 + i * 0.16); x += Math.cos(a) * d; y += Math.sin(a) * d; a += PI / 2; } }],
      ['Nhẫn nhục phụ trọng', 'Lửa tích quanh trùm, càng chờ càng to rồi bùng nổ', 'Chạy ra xa ngay từ đầu', K => { K.nghi(2.2); K.vung(K.e.x, K.e.y, 70, 2.1, { lon: 105 }); vong(6, (i, a) => K.dan(K.e.x, K.e.y, K.th + a, 210, 2.4, { cho: 2.1 })); }]],
    camninh: [
      ['Sóng dữ Trường Giang', 'Sáu lớp sóng từ trùm dội thẳng về phía bạn', 'Vượt qua lớp sóng ngay khi nó vừa vỡ, hoặc chạy ngang ra ngoài', K => { K.nghi(1.8); const c = Math.cos(K.th), n = Math.sin(K.th); for (let i = 0; i < 6; i++) { const d = 90 + i * 92; vet(K, K.e.x + c * d + n * 240, K.e.y + n * d - c * 240, K.th + PI / 2, 480, 34, 0.9 + i * 0.24); } }],
      ['Trăm kỵ cướp trại', 'Thả ba cảm tử quân, ném neo chéo ba đường', 'Tránh xa cảm tử quân, đứng giữa hai dây neo', K => { K.nghi(1.3); for (let i = -1; i < 2; i++) tuTrum(K, K.th + i * 0.5, 460, 22, 0.9 + Math.abs(i) * 0.25); K.goi(['camtu', 'camtu', 'camtu']); }],
      ['Chuông vàng đoạt mệnh', 'Hai hồi chuông, sóng âm hồi sau xoáy ngược hồi trước', 'Đi vòng, đổi chiều ở hồi thứ hai', K => { K.nghi(1.5); for (let j = 0; j < 2; j++) vong(14, (i, a) => K.dan(K.e.x, K.e.y, K.th + a + j * 0.22, 155, 3.5, { cho: 0.35 + j * 0.8, w: j ? -0.55 : 0.55 })); }]],
    thuonghuong: [
      ['Cung yêu tam xạ', 'Ba lượt bắn nhanh, mỗi lượt ba mũi chụm', 'Bước ngang đều, đừng đứng lại', K => { K.nghi(1.6); for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) K.dan(K.e.x, K.e.y, K.th + (j - 1) * 0.22 + i * 0.09, 340, 1.9, { cho: 0.45 + j * 0.38 }); }],
      ['Nữ binh hộ giá', 'Gọi ba cung thủ và ba bộ binh, tên cắm rào quanh người', 'Lùi khỏi rào, dọn cung thủ trước', K => { K.nghi(1.2); vong(8, (i, a) => K.vung(...cach(K.e, a, 105), 40, 1)); K.goi(['cung', 'tot', 'cung', 'tot', 'cung', 'tot']); }],
      ['Song môn khép cánh', 'Hai hàng tên cắm từ hai bên khép lại chỗ bạn', 'Chạy dọc ra đầu hàng', K => { K.nghi(1.4); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const v = (i - 1.5) * 84; K.vung(K.p.x + c * 210 * s - n * v, K.p.y + n * 210 * s + c * v, 46, 1.85, troi(s > 0 ? a + PI : a, 122)); } }]],
    lubo: [
      ['Loạn đao bốn phương', 'Hai lưỡi kích đối nhau quét hai vòng quanh trùm', 'Bước vào múi vừa nổ, hoặc lùi hẳn ra xa', K => { K.nghi(2.1); const s = K.R() < 0.5 ? 1 : -1; for (let i = 0; i < 8; i++) for (const b of [0, PI]) quat(K, K.th + b + i * PI / 4 * s, 0.38, 310, 0.85 + i * 0.2); }],
      ['Xích Thố truy phong', 'Lao năm lần liền, nhanh hơn mọi trùm khác', 'Bước ngang năm lần, giữ hơi mà chạy', K => K.lao(5, 0.7)],
      ['Viên môn xạ kích', 'Tên cắm xuống chỗ bạn, từ đó nứt ra sáu đường', 'Rời vòng, đứng giữa hai đường nứt', K => { K.nghi(1.7); const { x, y } = K.p, a = K.R() * TAU; K.vung(x, y, 74, 0.9); vong(6, (i, b) => vet(K, x, y, a + b, 350, 21, 0.9, { cho: 0.6 })); }]],
    dieuthuyen: [
      ['Bế nguyệt', 'Hai vành trăng lệch nhau lần lượt sáng lên', 'Đứng trong lòng trăng, rồi sang lòng trăng thứ hai', K => { K.nghi(1.8); const { x, y } = K.p, [u, v] = cach(K.p, K.R() * TAU, 110); vanh(K, x, y, 88, 195, 1); vanh(K, u, v, 88, 195, 0.95, { cho: 0.75 }); }],
      ['Liên hoàn kế', 'Chuỗi vòng nối từ trùm qua bạn, tới cuối thì chạy ngược về', 'Bước ngang, đợi lượt về rồi hãy quay lại', K => { K.nghi(1.9); const d = Math.max(60, (xa(K) + 120) / 7); for (let i = 1; i < 8; i++) { const [x, y] = cach(K.e, K.th, i * d); K.vung(x, y, 43, 0.75 + i * 0.09); K.vung(x, y, 43, 0.75, { cho: 1.75 - i * 0.09 }); } }],
      ['Lụa đào quấn', 'Hai dải lụa vòng từ hai bên quấn về phía bạn', 'Lùi thẳng ra xa trước khi lụa khép', K => { K.nghi(1.5); for (const s of [-1, 1]) for (let i = 0; i < 11; i++) K.dan(K.e.x, K.e.y, K.th + s * 1.5, 230, 2.6, { cho: 0.35 + i * 0.08, w: -s * quan2(K, 1.5, 230) }); }]],
    dongtrac: [
      ['Hỏa thiêu cung điện', 'Vòng lửa quanh bạn khép dần, chừa một cửa', 'Thoát qua cửa trống', K => { K.nghi(1.3); const a = K.R() * TAU; vong(10, (i, b) => { if (i > 1) K.vung(...cach(K.p, a + b, 225), 50, 2.1, troi(a + b + PI, 85)); }); }],
      ['Phi Hùng quân', 'Gọi hai lực sĩ, hai thuẫn binh, hũ rượu độc đổ dưới chân bạn', 'Rời vũng độc, đừng đứng trên làn đỏ của lực sĩ', K => { K.nghi(1); for (const q of nhom(K)) K.vung(q.x, q.y, 84, 1.05); K.goi(['xe', 'thuan', 'xe', 'thuan']); }],
      ['Thao thiết đại yến', 'Thân hình đồ sộ đè xuống, đất quanh đó nứt thêm một vành', 'Chạy ra xa, đừng đứng sát mép', K => { K.nghi(1.8); const { x, y } = K.p; K.vung(x, y, 122, 1.1, { dich: 1 }); vanh(K, x, y, 122, 225, 0.95, { cho: 0.75 }); }]],
    vienthieu: [
      ['Tứ thế tam công', 'Bốn cánh quân lần lượt bắn, mỗi cánh một góc phần tư', 'Chạy vòng sang góc vừa bắn xong', K => { K.nghi(1.9); const s = dau(K); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) K.dan(K.e.x, K.e.y, K.th + s * (j * PI / 2 + (i - 2) * 0.24), 215, 2.8, { cho: 0.4 + j * 0.4 }); }],
      ['Giới Kiều cường nỗ', 'Gọi bốn cung thủ, hai làn nỏ kẹp hai bên rồi làn thứ ba bắn thẳng vào giữa', 'Đứng giữa hai làn, nổ xong thì bước sang bên', K => { K.nghi(1.2); for (const s of [-1, 1]) tuTrum(K, K.th + s * 0.24, 760, 26, 1); tuTrum(K, K.th, 760, 22, 0.85, { cho: 0.7 }); K.goi(['cung', 'cung', 'cung', 'cung']); }],
      ['Kho lương Quan Độ', 'Ba kho lương bắt lửa, lửa phình to dần rồi nổ', 'Rời chỗ có lửa ngay từ lúc còn nhỏ', K => { K.nghi(1.4); const a = K.R() * TAU; vong(3, (i, b) => K.vung(...cach(K.p, a + b, 95), 34, 1.7 + i * 0.3, { lon: 58 })); }]],
    truonggiac: [
      ['Lồng sấm', 'Tám cột sét vây quanh, bên trong ba lượt chém chữ thập xoay dần', 'Ở trong lồng, đứng giữa hai nhát và nhích theo từng lượt', K => { K.nghi(2); const { x, y } = K.p, a = K.R() * TAU; vong(8, (i, b) => K.vung(x + Math.cos(b) * 205, y + Math.sin(b) * 205, 42, 1, { set: 1 })); for (let j = 0; j < 3; j++) for (const s of [0, PI / 2]) giua(K, { x, y }, a + j * PI / 6 + s, 310, 20, 1.1, { cho: 0.1 + j * 0.65 }); }],
      ['Khăn Vàng khởi nghĩa', 'Gọi năm bộ binh và một đạo sĩ, sét đánh xuống từng người', 'Rời chỗ đứng, hạ đạo sĩ trước', K => { K.nghi(1); for (const q of K.S.live) K.vung(q.x, q.y, 60, 0.95, { set: 1 }); K.goi(['tot', 'tot', 'daosi', 'tot', 'tot', 'tot']); }],
      ['Thái Bình yếu thuật', 'Ba tia chớp gãy khúc lần lượt xé qua chỗ bạn', 'Bước qua khe giữa hai khúc gãy', K => { K.nghi(2); for (let j = 0; j < 3; j++) { const a = K.th + j * 1.05; let [x, y] = cach(K.p, a + PI, 270); for (let i = 1; i < 5; i++) { const [u, v] = cach(K.p, a, -270 + i * 135), s = i % 2 ? (i === 1 ? 62 : -62) : 0, nx = u - Math.sin(a) * s, ny = v + Math.cos(a) * s; noi(K, x, y, nx, ny, 17, 0.85, { cho: j * 0.55 }); x = nx; y = ny; } } }]],
    hoada: [
      ['Ngũ cầm hí', 'Năm thế thú nối nhau: hổ vồ, hươu húc, gấu ôm, vượn nhảy, hạc sải', 'Chạy liên tục, thế nào cũng nhắm chỗ bạn đứng', K => { K.nghi(2.4); const q = K.p, th = i => ({ cho: i * 0.45, bam: q }); K.vung(q.x, q.y, 62, 0.8, th(0)); giua(K, q, K.R() * TAU, 420, 24, 0.8, Object.assign({ giua: 1 }, th(1))); K.vung(q.x, q.y, 92, 0.9, th(2)); K.vung(q.x, q.y, 48, 0.75, th(3)); for (const s of [-0.5, 0.5]) giua(K, q, K.th + s, 460, 19, 0.85, Object.assign({ giua: 1 }, th(4))); }],
      ['Kim châm ba huyệt', 'Kim bay từ ba phía, mỗi phía ba cây song song', 'Nhích nửa bước cho lọt khe từng loạt', K => { K.nghi(1.6); const a = K.R() * TAU; for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) { const b = a + j * TAU / 3, [x, y] = cach(K.p, b + PI, 300); K.dan(x - Math.sin(b) * i * 62, y + Math.cos(b) * i * 62, b, 270, 2.4, { cho: 0.6 + j * 0.5 }); } }],
      ['Dược viên bách thảo', 'Hai vòng thảo dược quanh trùm nở xen kẽ', 'Đứng chỗ chưa nở, rồi bước sang chỗ vừa tàn', K => { K.nghi(1.7); for (const [n, r] of [[6, 95], [12, 195]]) vong(n, (i, a) => K.vung(...cach(K.e, K.th + a, r), 47, 1, i % 2 ? { cho: 0.8 } : null)); }]],
    tumaviem: [
      ['Tam phân quy nhất', 'Ba vùng lớn quanh bạn nổ lần lượt, rồi một vùng lớn ở giữa', 'Đi vào vùng vừa nổ, rồi chạy hẳn ra ngoài', K => { K.nghi(1.8); const { x, y } = K.p, a = K.R() * TAU; vong(3, (i, b) => K.vung(x + Math.cos(a + b) * 125, y + Math.sin(a + b) * 125, 112, 1.1 + i * 0.5)); K.vung(x, y, 150, 3); }],
      ['Nhất thống thiên hạ', 'Bốn bức tường vuông khép dần quanh bạn', 'Đứng yên chính giữa, tường dừng sát người', K => { K.nghi(1.7); const { x, y } = K.p, a = K.R() * TAU; vong(4, (i, b) => giua(K, { x, y }, a + b, 480, 27, 2, Object.assign({ le: 200 }, troi(a + b - PI / 2, 82)))); }],
      ['Dương xa du cung', 'Hai cỗ xe dê nối nhau lăn thẳng về phía bạn', 'Bước ngang, chờ cả hai xe qua', K => { K.nghi(1.5); const v = Math.min(300, xa(K) / 1.1); for (let i = 0; i < 2; i++) K.vung(...cach(K.e, K.th, 20), 78, 1.55, Object.assign({ cho: i * 0.6 }, troi(K.th, v + i * 45))); }]],
    doduc: [
      ['Tả truyện trúc giản', 'Chín thẻ tre dựng dọc, sập lần lượt từ trái sang phải', 'Băng qua phía thẻ đã sập', K => { K.nghi(1.8); const a = K.R() * TAU; for (let i = 0; i < 9; i++) giua(K, K.p, a, 460, 17, 0.9 + i * 0.16, { le: (i - 4) * 62 }); }],
      ['Phá trúc chi thế', 'Đường tre nứt tới, đoạn sau rộng và mạnh hơn đoạn trước', 'Bước ngang sớm, càng xa trùm càng rộng', K => { K.nghi(1.7); [[0, 150, 22], [150, 170, 42], [320, 190, 66]].forEach(([u, d, r], i) => vet(K, ...cach(K.e, K.th, u), K.th, d, r, 0.85 + i * 0.3)); }],
      ['Giang Lăng thủy công', 'Tre lao trôi ngang năm cây, rồi trôi dọc năm cây', 'Đứng giữa hai cây, đổi khe ở lượt sau', K => { K.nghi(1.5); const a = K.R() * TAU; for (let j = 0; j < 2; j++) for (let i = -2; i < 3; i++) { const b = a + j * PI / 2, [x, y] = cach(K.p, b + PI, 310); K.dan(x - Math.sin(b) * (i * 82 + 41), y + Math.cos(b) * (i * 82 + 41), b, 250, 2.7, { cho: 0.5 + j * 0.9 }); } }]],
    vuongtuan: [
      ['Lâu thuyền hạ thủy', 'Hai đoàn thuyền ngược chiều lướt qua hai bên bạn', 'Đứng chính giữa hai đoàn', K => { K.nghi(1.5); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (-250 - i * 105) * s, v = 86 * s; K.vung(K.p.x + c * u - n * v, K.p.y + n * u + c * v, 56, 1.9, troi(s > 0 ? a : a + PI, 235)); } }],
      ['Hỏa đoạn thiết tỏa', 'Dây xích cháy từ hai đầu vào giữa, rồi một đường cắt ngang', 'Rời khỏi dây, đừng chạy vuông góc ở giữa', K => { K.nghi(1.8); const a = K.R() * TAU; for (let i = -5; i < 6; i++) K.vung(...cach(K.p, a, i * 58), 33, 1.75 - Math.abs(i) * 0.17); giua(K, K.p, a + PI / 2, 620, 34, 0.95, { cho: 1.05 }); }],
      ['Xoáy nước Ích Châu', 'Bốn cánh xoáy nổ dần từ ngoài vào tâm', 'Đi vào giữa hai cánh, tránh tâm', K => { K.nghi(1.7); const a = K.R() * TAU; for (let i = 0; i < 4; i++) vong(4, (j, b) => K.vung(...cach(K.p, a + b + i * 0.38, 245 - i * 62), 42, 0.95 + i * 0.24)); K.vung(K.p.x, K.p.y, 50, 2); }]],
    duongho: [
      ['Khinh cừu hoãn đái', 'Thong thả đặt một vệt rất rộng, rồi bất ngờ cắt ngang', 'Ra khỏi vệt rộng theo đường chéo', K => { K.nghi(1.8); const { x, y } = K.p; giua(K, { x, y }, K.th, 700, 70, 1.4); giua(K, { x, y }, K.th + PI / 2, 700, 36, 0.8, { cho: 1 }); }],
      ['Trấn thủ Tương Dương', 'Gọi bốn thuẫn binh, dựng tường thành quanh người', 'Lùi khỏi tường, vòng ra sau thuẫn binh', K => { K.nghi(1.3); vong(4, (i, a) => { const [x, y] = cach(K.e, K.th + a, 135); vet(K, x + Math.sin(K.th + a) * 120, y - Math.cos(K.th + a) * 120, K.th + a + PI / 2, 240, 34, 1.05); }); K.goi(['thuan', 'thuan', 'thuan', 'thuan']); }],
      ['Lệ rơi bia đá', 'Bốn giọt lệ rơi quanh bạn, mỗi giọt loang thêm một vành', 'Đứng yên ở giữa, hoặc vào chỗ giọt vừa rơi', K => { K.nghi(1.7); const a = K.R() * TAU; vong(4, (i, b) => { const [x, y] = cach(K.p, a + b, 150); K.vung(x, y, 48, 1 + i * 0.12); vanh(K, x, y, 48, 112, 0.9, { cho: 0.7 + i * 0.12 }); }); }]],
    dangngai: [
      ['Quấn chăn vượt Âm Bình', 'Lăn xuống núi theo đường ngoằn ngoèo, dừng lại sau lưng bạn', 'Ra xa hẳn đường lăn', K => { K.nghi(1.9); const d = (xa(K) + 110) / 9; for (let i = 1; i < 10; i++) { const [x, y] = cach(K.e, K.th, i * d), s = Math.sin(i * 1.1) * 58; K.vung(x - Math.sin(K.th) * s, y + Math.cos(K.th) * s, 44, 0.72 + i * 0.1, i === 9 ? { dich: 1 } : null); } }],
      ['Đồn điền ba luống', 'Ba cặp luống cày cắt chéo qua chỗ bạn', 'Đứng yên đúng giữa, luống nào cũng chừa tâm', K => { K.nghi(2); const { x, y } = K.p, a = K.R() * TAU; for (let j = 0; j < 3; j++) for (const s of [-1, 1]) giua(K, { x, y }, a + j * PI / 3, 480, 24, 0.9, { le: s * 66, cho: j * 0.55 }); }],
      ['Lở núi Miên Trúc', 'Mười tảng đá to nhỏ rơi rải rác', 'Tìm khoảng trống rồi đứng vào', K => { K.nghi(1.3); const a = K.R() * TAU; for (let i = 0; i < 10; i++) K.vung(...cach(K.p, a + i * 2.4, i * 27), 30 + (i * 5 % 8) * 5, 0.95 + K.R() * 1.1); }]],
    chunghoi: [
      ['Thiên la địa võng', 'Năm vệt dọc nổ trước, năm vệt ngang nổ sau', 'Đứng giữa hai vệt, rồi né tiếp loạt ngang', K => { K.nghi(1.7); const a = K.R() * TAU; for (let j = 0; j < 2; j++) for (let i = -2; i < 3; i++) giua(K, K.p, a + j * PI / 2, 660, 29, 1.05, { le: i * 118, cho: j * 0.9 }); }],
      ['Mưu phản Thành Đô', 'Gọi bốn bộ binh, bốn thanh kiếm đâm vào quanh bạn rồi giữa nổ', 'Lách ra giữa hai thanh kiếm', K => { K.nghi(1.4); const { x, y } = K.p, a = K.R() * TAU; vong(4, (i, b) => vet(K, ...cach({ x, y }, a + b, 310), a + b + PI, 215, 21, 0.95)); K.vung(x, y, 88, 0.95, { cho: 0.6 }); K.goi(['tot', 'tot', 'tot', 'tot']); }],
      ['Ngũ tinh kiếm trận', 'Năm đường kiếm vẽ thành ngôi sao quanh bạn', 'Đứng yên giữa ngôi sao, hoặc ra hẳn ngoài', K => { K.nghi(1.9); const a = K.R() * TAU, D = [0, 1, 2, 3, 4].map(i => cach(K.p, a + i * TAU / 5, 235)); for (let i = 0; i < 5; i++) noi(K, ...D[i * 2 % 5], ...D[(i * 2 + 2) % 5], 20, 0.9 + i * 0.2); }]],
    vanuong: [
      ['Roi sắt xé gió', 'Hai đường roi cong từ hai bên bắt chéo ngay chỗ bạn', 'Lùi hoặc tiến, đừng đứng ở chỗ bắt chéo', K => { K.nghi(1.8); const d = xa(K); for (const s of [-1, 1]) for (let i = 1; i < 10; i++) { const u = i / 7, [x, y] = cach(K.e, K.th, d * u), le = Math.sin(u * PI) * 105 * s; K.vung(x - Math.sin(K.th) * le, y + Math.cos(K.th) * le, 34, 0.75 + i * 0.09); } }],
      ['Độc kỵ thoái địch', 'Nhảy lùi ra xa, rồi xông ngược một vệt dài qua chỗ bạn', 'Bước ngang ngay khi trùm chạm đất', K => { K.nghi(1.9); const { x, y } = K.p, a = K.th + (K.R() - 0.5) * 2, [u, v] = cach({ x, y }, a + PI, 250); K.vung(u, v, 58, 0.8, { dich: 1 }); vet(K, u, v, a, 620, 44, 0.9, { cho: 0.55 }); }],
      ['Song tiên hợp bích', 'Hai cây roi dài vung từ hai bên hông khép ra trước mặt', 'Vòng ra sau lưng trùm', K => { K.nghi(2); for (const s of [-1, 1]) for (const r of [0, 0.35]) tuTrum(K, K.th + s * (1.36 + r), 380, 21, 1.7, { xoay: -s * 1.05 }); }]],
    nguyenco: [
      ['Quạt hạc xòe', 'Sáu lông hạc xòe quanh trùm nổ trước, sáu khe còn lại nổ sau', 'Đứng khe trống, rồi bước sang lông vừa nổ', K => { K.nghi(1.8); vong(12, (i, a) => quat(K, K.th + a, 0.2, 390, 0.95, i % 2 ? { cho: 0.75 } : null)); }],
      ['Đàn hạc di cư', 'Hai đàn hạc bay hình chữ V từ hai phía lướt qua', 'Lách sang cạnh chữ V, đừng đứng trước mũi', K => { K.nghi(1.4); const a = K.R() * TAU; for (let j = 0; j < 2; j++) for (let i = -4; i < 5; i++) { const b = a + j * 1.9, [x, y] = cach(K.p, b + PI, 290 + Math.abs(i) * 34); K.dan(x - Math.sin(b) * i * 42, y + Math.cos(b) * i * 42, b, 235, 3, { cho: 0.5 + j * 0.85 }); } }],
      ['Gương băng song ảnh', 'Từng cặp vùng đối xứng qua bạn nổ lần lượt theo vòng', 'Xoay theo thứ tự nổ, đứng vào cặp vừa tắt', K => { K.nghi(1.8); const a = K.R() * TAU; for (let i = 0; i < 4; i++) for (const b of [0, PI]) K.vung(...cach(K.p, a + b + i * PI / 4, 112), 64, 0.95 + i * 0.32); }]],
    tonkien: [
      ['Hổ gầm Tị Thủy', 'Tiếng gầm hình quạt lan theo ba nấc xa dần', 'Vòng ra sau lưng trùm', K => { K.nghi(1.7); for (let i = 0; i < 3; i++) quat(K, K.th, 0.95 - i * 0.22, 180 + i * 130, 0.9 + i * 0.35); }],
      ['Khăn đỏ kim thiền', 'Để lại chiếc khăn rồi hiện ra bên kia, cả hai chỗ đều nổ', 'Chạy ngang, tránh đường nối hai chỗ', K => { K.nghi(1.7); const { x, y } = K.e, [u, v] = cach(K.p, K.th, 150); K.vung(x, y, 105, 0.95); K.vung(u, v, 88, 1.35, { dich: 1 }); noi(K, x, y, u, v, 22, 1.7); }],
      ['Tiên phong phá Đổng', 'Gọi ba bộ binh và hai kỵ binh, cắm bốn cọc cờ chặn quanh bạn', 'Lách giữa hai cọc cờ, tránh kỵ binh', K => { K.nghi(1.2); const a = K.R() * TAU; vong(4, (i, b) => K.vung(...cach(K.p, a + b, 95), 46, 1 + i * 0.15)); K.goi(['tot', 'ma', 'tot', 'ma', 'tot']); }]],
    thaisutu: [
      ['Song kích đoạt mũ', 'Hai kích ném chéo nhau rồi quay đầu bay về', 'Đứng giữa hai đường kích', K => { K.nghi(1.4); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.dan(K.e.x, K.e.y, K.th + s * (0.18 + i * 0.13), 290, 3, { cho: 0.4 + i * 0.1, ve: 1.4 }); }],
      ['Xạ tiễn ghim tay', 'Bốn mũi tên thật nhanh nhắm thẳng chỗ bạn, xen giữa là vệt đâm dài', 'Bước ngang đều tay, đừng đổi chiều', K => { K.nghi(2.2); for (let i = 0; i < 4; i++) tuTrum(K, 0, 760, i % 2 ? 26 : 14, 0.75, { cho: i * 0.48, bam: K.p }); }],
      ['Bắc Hải cầu viện', 'Phá vây ba bước, bước nào cũng quét một vành', 'Áp sát chỗ trùm đáp xuống', K => { K.nghi(2.3); const d = Math.max(90, xa(K) * 0.5); for (let i = 1; i < 4; i++) { const [x, y] = cach(K.e, K.th, d * i); K.vung(x, y, 40, 0.5 + i * 0.5, { dich: 1 }); vanh(K, x, y, 62, 140, 0.75 + i * 0.5); } }]],
    lamong: [
      ['Áo trắng vượt sông', 'Bốn chiếc thuyền buôn trôi so le từ hai bên, tới nơi thì nổ', 'Chạy dọc giữa hai hàng thuyền', K => { K.nghi(1.5); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, u = 230 * s, v = (i - 1.5) * 82; K.vung(K.p.x + c * u - n * v, K.p.y + n * u + c * v, 52, 1.85 + i * 0.12, troi(s > 0 ? a + PI : a, 150)); } }],
      ['Đọc sách ba ngày', 'Ba trang sách mở ra lần lượt, trang sau rộng hơn trang trước', 'Lùi dần theo từng trang', K => { K.nghi(1.9); for (let i = 0; i < 3; i++) { const [x, y] = cach(K.e, K.th, 95 + i * 120); vet(K, x - Math.sin(K.th) * (80 + i * 45), y + Math.cos(K.th) * (80 + i * 45), K.th - PI / 2, 160 + i * 90, 46, 0.9 + i * 0.42); } }],
      ['Úp sọt Kinh Châu', 'Gọi bốn thuẫn binh, hai vòng vây khép lại quanh bạn', 'Ra khỏi vòng trong rồi đợi vòng ngoài nổ', K => { K.nghi(1.4); const { x, y } = K.p; K.vung(x, y, 78, 1); vanh(K, x, y, 140, 215, 1.65); K.goi(['thuan', 'thuan', 'thuan', 'thuan']); }]],
    tieukieu: [
      ['Hoa rơi Đồng Tước', 'Cánh hoa rơi thành bốn cánh cung lệch nhau', 'Lách khe theo từng lượt hoa', K => { K.nghi(1.6); for (let j = 0; j < 4; j++) for (let i = -2; i < 3; i++) K.dan(K.e.x, K.e.y, K.th + i * 0.36 + (j % 2) * 0.18, 150 + j * 22, 3.6, { cho: 0.35 + j * 0.3, w: (j % 2 ? 1 : -1) * 0.28 }); }],
      ['Quạt tròn che trăng', 'Mặt quạt xoay nửa vòng quanh trùm', 'Chạy cùng chiều quạt xoay', K => { K.nghi(1.9); const s = dau(K) * 1.1; quat(K, K.th - s * 1.1, 0.62, 330, 1.7, { xoay: s }); quat(K, K.th - s * 1.1 + PI, 0.62, 330, 1.7, { xoay: s }); }],
      ['Hương phong mê trận', 'Bảy cơn gió nhỏ trôi loạn quanh bạn', 'Nhìn hướng gió trôi rồi đi ngược lại', K => { K.nghi(1.4); for (let i = 0; i < 7; i++) { const a = K.R() * TAU; K.vung(...cach(K.p, a, 90 + K.R() * 110), 40, 1.4 + i * 0.14, troi(a + PI * (0.6 + K.R() * 0.8), 80)); } }]],
    manhhoach: [
      ['Vua voi đất nam', 'Gọi hai lực sĩ và ba con sói, giậm một vòng rộng quanh người', 'Lùi khỏi vòng giậm, dọn sói trước', K => { K.nghi(1.3); K.vung(K.e.x, K.e.y, 165, 1.15); K.goi(['xe', 'soi', 'soi', 'xe', 'soi']); }],
      ['Chùy gai Tượng Lâm', 'Ba cú bổ chùy đuổi theo bạn, chỗ nào trúng cũng nứt chữ thập', 'Chạy chéo, đừng chạy thẳng hàng', K => { K.nghi(2.4); for (let i = 0; i < 3; i++) { const [x, y] = cach(K.p, K.R() * TAU, i * 45); K.vung(x, y, 60, 0.85 + i * 0.5); for (let j = 0; j < 2; j++) giua(K, { x, y }, i * 0.4 + j * PI / 2, 260, 15, 1.15 + i * 0.5); } }],
      ['Suối độc Tây Nhĩ', 'Suối độc uốn khúc chảy qua chỗ bạn', 'Bước sang bờ suối, đừng đi dọc dòng', K => { K.nghi(1.5); const a = K.R() * TAU, c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < 12; i++) { const u = (i - 5.5) * 58, v = Math.sin(i * 0.95) * 62; K.vung(K.p.x + c * u - n * v, K.p.y + n * u + c * v, 42, 0.95 + i * 0.1); } }]],
    chucdung: [
      ['Dây thừng bắt tướng', 'Hai dây thừng quăng từ trùm, đầu dây thắt lại thành vòng', 'Bước ngang, tránh đầu dây', K => { K.nghi(1.7); const d = xa(K); for (const s of [-1, 1]) { const a = K.th + s * 0.17; tuTrum(K, a, d, 17, 0.9); K.vung(...cach(K.e, a, d), 66, 1.35); } }],
      ['Hỏa vũ Chúc Dung', 'Múa lửa: tám ngọn lửa chạy vòng tròn quanh bạn', 'Đứng yên ở giữa vòng lửa', K => { K.nghi(1.5); const a = K.R() * TAU, s = dau(K); vong(8, (i, b) => K.vung(...cach(K.p, a + b * s, 128), 47, 0.9 + i * 0.13)); }],
      ['Năm dao ghim đất', 'Năm phi đao cắm thành hàng, từng con dao nổ bung', 'Chạy về phía dao đã nổ', K => { K.nghi(1.8); const a = K.th + PI / 2; for (let i = -2; i < 3; i++) { const [x, y] = cach(K.p, a, i * 92); K.vung(x, y, 34, 0.8 + (i + 2) * 0.14); vanh(K, x, y, 34, 74, 1.4 + (i + 2) * 0.14); } }]],
    tatu: [
      ['Chén rượu cắt đôi', 'Một vệt xẻ đôi màn hình, nửa bên này nổ rồi tới nửa bên kia', 'Đứng xa đường xẻ, rồi đổi sang nửa vừa nổ', K => { K.nghi(2); const { x, y } = K.p, a = K.R() * TAU; giua(K, { x, y }, a, 760, 20, 0.85); for (const s of [-1, 1]) giua(K, { x, y }, a, 640, 62, s < 0 ? 1.4 : 2.1, { le: s * 84 }); }],
      ['Hóa dê lẫn bầy', 'Biến mất rồi hiện ra ở một trong ba chỗ', 'Đứng xa cả ba chỗ', K => { K.nghi(1.8); const a = K.R() * TAU, that = K.R() * 3 | 0; vong(3, (i, b) => K.vung(...cach(K.p, a + b, 120), 84, 1.15 + i * 0.2, i === that ? { dich: 1 } : null)); }],
      ['Bùa âm dương', 'Hai nửa âm dương quay quanh bạn rồi chập lại', 'Ra ngoài trước khi hai nửa chập', K => { K.nghi(1.7); const { x, y } = K.p, a = K.R() * TAU; for (const s of [0, PI]) for (let i = 0; i < 5; i++) K.vung(x + Math.cos(a + s + i * 0.5) * (150 - i * 26), y + Math.sin(a + s + i * 0.5) * (150 - i * 26), 44, 0.95 + i * 0.22); }]],
    hoahung: [
      ['Chém tướng trước trận', 'Một nhát bổ dọc rất rộng, rồi hai nhát chẻ hai bên', 'Bước ngang thật xa, đừng dừng giữa đường', K => { K.nghi(1.9); tuTrum(K, K.th, 440, 58, 1.1); for (const s of [-1, 1]) tuTrum(K, K.th + s * 0.42, 440, 26, 1.75); }],
      ['Đêm cướp trại Lương Đông', 'Gọi ba kỵ binh và hai cảm tử quân, rồi trùm lao tới', 'Tránh cảm tử quân, bước ngang khi trùm lao', K => { K.goi(['ma', 'camtu', 'ma', 'camtu', 'ma']); K.lao(1, 0.95); }],
      ['Đao lớn Quan Tây', 'Đao quay trọn một vòng, nửa trong trước, nửa ngoài sau', 'Đứng ngoài trước, nổ xong thì vào sát', K => { K.nghi(1.8); K.vung(K.e.x, K.e.y, 135, 0.95); vanh(K, K.e.x, K.e.y, 135, 285, 1.65); }]],
    truongcap: [
      ['Bướm vờn hoa', 'Bay lượn chữ chi tới chỗ bạn, để lại ba vết vuốt', 'Đứng yên tới khi thấy đường, rồi bước ngang', K => { K.nghi(2); const d = (xa(K) + 60) / 4; for (let i = 1; i < 5; i++) { const [x, y] = cach(K.e, K.th, d * i), s = (i % 2 ? 1 : -1) * 70; K.vung(x - Math.sin(K.th) * s, y + Math.cos(K.th) * s, 52, 0.55 + i * 0.28, i === 4 ? { dich: 1 } : null); } }],
      ['Trảo ảnh ba hàng', 'Ba bộ vuốt cào chéo qua chỗ bạn, mỗi bộ ba vệt sát nhau', 'Lùi khỏi chỗ cào, không chui giữa các vệt', K => { K.nghi(2); for (let i = 0; i < 3; i++) for (let j = -1; j < 2; j++) giua(K, K.p, K.th + 0.8 * (i % 2 ? 1 : -1), 300, 14, 0.78, { cho: i * 0.55, bam: K.p, giua: 1, le: j * 34 }); }],
      ['Nhai Đình chặn suối', 'Đá chặn kín một nửa quanh bạn, nửa kia để trống', 'Nhìn nửa trống rồi chạy sang', K => { K.nghi(1.5); const a = K.R() * TAU; for (let i = 0; i < 9; i++) K.vung(...cach(K.p, a + (i % 5 - 2) * 0.62, i < 5 ? 78 : 168), i < 5 ? 48 : 62, 1.15 + (i > 4 ? 0.3 : 0)); }]],
    chanco: [
      ['Sáo ngọc ba cung', 'Ba cung âm bay ra, cung giữa lượn trái, hai cung bên lượn phải', 'Đi vòng, lách giữa hai cung', K => { K.nghi(1.6); for (let j = 0; j < 3; j++) for (let i = -3; i < 4; i++) K.dan(K.e.x, K.e.y, K.th + i * 0.25, 175, 3.4, { cho: 0.35 + j * 0.5, w: j % 2 ? 0.42 : -0.42 }); }],
      ['Bước sen trên sóng', 'Bảy đóa sen nở theo bước chân, đi quanh bạn rồi khép vào', 'Thoát qua chỗ sen chưa nở', K => { K.nghi(1.6); const a = K.R() * TAU; for (let i = 0; i < 7; i++) K.vung(...cach(K.p, a + i * 0.9, 175 - i * 22), 50, 0.9 + i * 0.17); }],
      ['Nước Lạc dâng', 'Nước dâng thành vành từ xa thu về phía bạn, chừa tâm', 'Đứng yên ở tâm', K => { K.nghi(1.7); const { x, y } = K.p; for (let i = 0; i < 3; i++) vanh(K, x, y, 210 - i * 72, 282 - i * 72, 0.95 + i * 0.4); }]],
    giahu: [
      ['Kế độc Uyển Thành', 'Khói độc dưới chân bạn, bốn vũng nữa chờ ở bốn đường chéo', 'Thoát theo hàng dọc hoặc hàng ngang', K => { K.nghi(1.5); const { x, y } = K.p; K.vung(x, y, 96, 1); vong(4, (i, a) => K.vung(x + Math.cos(a + PI / 4) * 172, y + Math.sin(a + PI / 4) * 172, 74, 1.35)); }],
      ['Phản gián trong quân', 'Gọi bốn bộ binh và một phù thủy, khói độc trôi theo hai hàng', 'Hạ phù thủy trước, đi ngược chiều khói', K => { K.nghi(1.2); const a = K.R() * TAU; for (const s of [-1, 1]) for (let i = -1; i < 2; i++) K.vung(K.p.x + Math.cos(a) * i * 100 - Math.sin(a) * 105 * s, K.p.y + Math.sin(a) * i * 100 + Math.cos(a) * 105 * s, 44, 1.6, troi(a, 70 * s)); K.goi(['tot', 'tot', 'phuthuy', 'tot', 'tot']); }],
      ['Mặt nạ hai mặt', 'Trước mặt nổ, sau lưng nổ, rồi hai bên hông cùng nổ', 'Đứng bên hông trùm, nổ xong thì ra trước', K => { K.nghi(1.9); quat(K, K.th, 0.78, 330, 0.95); quat(K, K.th + PI, 0.78, 330, 0.95); for (const s of [-1, 1]) quat(K, K.th + s * PI / 2, 0.78, 330, 1.65); }]],
    khuongduy: [
      ['Đấu trí Thiên Thủy', 'Thương đâm bốn góc quanh bạn rồi đâm thẳng vào giữa', 'Đứng giữa lúc đầu, rồi bước ngang', K => { K.nghi(1.8); const { x, y } = K.p, a = K.R() * TAU; vong(4, (i, b) => { const [u, v] = cach({ x, y }, a + b, 130); vet(K, u, v, a + b + PI / 2, 150, 23, 0.95 + i * 0.12); }); tuTrum(K, K.th, xa(K) + 140, 32, 1.75); }],
      ['Gạt tên bắn trả', 'Tên bay ngược từ quanh bạn về phía trùm', 'Nhìn khe giữa hai mũi, đừng đứng thẳng hàng với trùm', K => { K.nghi(1.4); for (let i = -4; i < 5; i++) { const [x, y] = cach(K.p, K.th + i * 0.3, 230); K.dan(x, y, Math.atan2(K.e.y - y, K.e.x - x), 255, 2.3, { cho: 0.75 + Math.abs(i) * 0.1 }); } }],
      ['Kỳ lân vượt núi', 'Nhảy hai bước dài rồi thương tỏa bảy hướng', 'Chạy ngang, rồi đứng giữa hai mũi thương', K => { K.nghi(2.2); const d = xa(K), [x, y] = cach(K.e, K.th, d); K.vung(...cach(K.e, K.th, d / 2), 62, 0.8, { dich: 1 }); K.vung(x, y, 74, 1.2, { dich: 1 }); vong(7, (i, b) => vet(K, x, y, K.th + b + 0.22, 300, 17, 1.95)); }]],
  };
  const tin = ma => { const i = 'abc'.indexOf(ma[0]), c = ma.slice(2); return i < 0 ? ['', ...NE[c]] : RI[c][i].slice(0, 3); }; // mã chiêu -> [tên, mô tả, cách né]; chiêu tủ thì tên để trống, lấy theo bản Tối thượng
  root.TrumTu = { NE, RA, RI, tin };
})(typeof window !== 'undefined' ? window : globalThis);
