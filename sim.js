// Luật chơi thuần: không đụng DOM, chạy được cả trong trình duyệt lẫn Node (xem test-sim.js).
(function (root) {
  'use strict';
  if (!root.TuyetKy && typeof require === 'function') require('./tuyet-ky.js');
  if (!root.KyDuyen && typeof require === 'function') require('./ky-duyen.js');
  if (!root.TrumTu && typeof require === 'function') require('./trum.js');
  if (!root.TrangBi && typeof require === 'function') require('./trang-bi.js');
  if (!root.BienCo && typeof require === 'function') require('./bien-co.js');
  const TK = root.TuyetKy, KD = root.KyDuyen, TB = root.TrangBi, DT = 1 / 60, CELL = 48, MAX_ENEMIES = 500, BOSS_TIME = 240, MAX_O = 6, GIAM = TB.GIAP, HUT_MAX = 2.5, TANG = 5, TAU = Math.PI * 2;

  // ---- tướng: mỗi người một tuyệt kỹ khởi đầu và một buff riêng. Thêm tướng: thêm một dòng ở đây + một hàng ảnh cùng mã trong cat-sprite.py ----
  // Các số trong buff được dùng ở hero(), hurt(), hitPlayer(), step(); tên phải trùng.
  const CHARS = {
    luubi: { name: 'Lưu Bị', side: 'thuc', buff: 'Nhân đức', desc: 'Mỗi giây tự hồi 1% máu tối đa, đồng đội đứng gần cũng được hồi. Máu tối đa +20%', regen: 1, share: 1, hp: 20 },
    quanvu: { name: 'Quan Vũ', side: 'thuc', buff: 'Võ thánh', desc: '+15% tỉ lệ chí mạng, máu tối đa +25%', crit: 0.15, hp: 25 },
    truongphi: { name: 'Trương Phi', side: 'thuc', buff: 'Tiếng thét Trường Bản', desc: 'Trúng đòn thì quát choáng quân ở gần 1,2 giây (mỗi 4 giây). Máu tối đa +20%', shout: 1.2, hp: 20 },
    trieuvan: { name: 'Triệu Vân', side: 'thuc', buff: 'Thất tiến thất xuất', desc: '22% né hoàn toàn đòn đánh', dodge: 0.22 },
    gialuong: { name: 'Gia Cát Lượng', side: 'thuc', buff: 'Thần cơ diệu toán', desc: 'Luôn được chọn trong 4 thẻ thay vì 3, máu tối đa +35%', cards: 1, hp: 35 },
    macsieu: { name: 'Mã Siêu', side: 'thuc', buff: 'Tây Lương thiết kỵ', desc: 'Tốc độ di chuyển +18%, máu tối đa +40%', pace: 0.18, hp: 40 },
    hoangtrung: { name: 'Hoàng Trung', side: 'thuc', buff: 'Bách phát bách trúng', desc: '+30% sát thương lên quân ở xa', far: 0.3 },
    nguydien: { name: 'Ngụy Diên', side: 'thuc', buff: 'Cuồng cốt', desc: 'Cứ hạ 12 quân thì hồi 3% máu tối đa', leech: 3 },
    nguyetanh: { name: 'Hoàng Nguyệt Anh', side: 'thuc', buff: 'Kỳ tài', desc: 'Kỹ năng tiến hóa được từ cấp 5, không cần chờ cấp 6', early: 1 },
    taothao: { name: 'Tào Tháo', side: 'nguy', buff: 'Gian hùng', desc: 'Vàng nhận được +60%, máu tối đa +20%', greed: 0.6, hp: 20 },
    hahaudon: { name: 'Hạ Hầu Đôn', side: 'nguy', buff: 'Cương liệt', desc: 'Trúng đòn thì phản 60% máu tối đa thành sát thương ra xung quanh', thorn: 60 },
    truonglieu: { name: 'Trương Liêu', side: 'nguy', buff: 'Đột kích', desc: 'Mọi kỹ năng ra đòn nhanh hơn 14%, máu tối đa +15%', haste: 0.14, hp: 15 },
    dienvi: { name: 'Điển Vi', side: 'nguy', buff: 'Cổ chi Ác Lai', desc: 'Máu càng ít đánh càng đau, tối đa +60%', rage: 0.6 },
    huachu: { name: 'Hứa Chử', side: 'nguy', buff: 'Hổ si', desc: 'Máu tối đa +45%', hp: 45 },
    tumay: { name: 'Tư Mã Ý', side: 'nguy', buff: 'Ẩn nhẫn', desc: 'Mỗi phút trôi qua sát thương +10%, tăng tới hết phút thứ 8', patient: 0.1, tranNhan: 8 },
    quachgia: { name: 'Quách Gia', side: 'nguy', buff: 'Quỷ mưu', desc: 'Đánh quân đang bị chậm hoặc choáng đau hơn 30%, với trùm thì luôn được một nửa. Máu tối đa +20%', muu: 0.3, hp: 20 },
    tonsach: { name: 'Tôn Sách', side: 'ngo', buff: 'Tiểu Bá Vương', desc: 'Tầm và cỡ mọi kỹ năng +16%, máu tối đa +20%', area: 0.16, hp: 20 },
    tonquyen: { name: 'Tôn Quyền', side: 'ngo', buff: 'Chế hành', desc: 'Thêm 3 lần đổi thẻ mỗi ván', rerolls: 3 },
    chudu: { name: 'Chu Du', side: 'ngo', buff: 'Hỏa công Xích Bích', desc: 'Đòn đánh đốt cháy tới 5 tầng, làm chậm 40%. Máu +45%', burn: 1, hp: 45 },
    lucton: { name: 'Lục Tốn', side: 'ngo', buff: 'Hỏa thiêu liên doanh', desc: 'Quân bị hạ có 14% phát nổ', boom: 0.14 },
    camninh: { name: 'Cam Ninh', side: 'ngo', buff: 'Cẩm Phàm tặc', desc: 'Rương rơi nhiều hơn 60%, máu tối đa +35%', loot: 0.6, hp: 35 },
    thuonghuong: { name: 'Tôn Thượng Hương', side: 'ngo', buff: 'Cung yêu cơ', desc: 'Các kỹ năng bắn, ném, triệu hồi thêm 1 phát, máu tối đa +20%', more: 1, hp: 20 },
    lubo: { name: 'Lữ Bố', side: 'quan', buff: 'Vô song', desc: 'Sát thương +35% nhưng chịu đòn đau hơn 5%. Máu tối đa +25%', dmg: 0.35, frail: 0.05, hp: 25 },
    dieuthuyen: { name: 'Điêu Thuyền', side: 'quan', buff: 'Bế nguyệt', desc: 'Quân địch ở gần chậm đi 40%, máu tối đa +20%', charm: 0.4, hp: 20 },
    dongtrac: { name: 'Đổng Trác', side: 'quan', buff: 'Bạo ngược', desc: 'Chịu đòn nhẹ hơn 7,5%', armor: 1.5 },
    vienthieu: { name: 'Viên Thiệu', side: 'quan', buff: 'Loạn tiễn', desc: 'Cứ 3,5 giây bắn 8 mũi tên ra xung quanh', volley: 3.5 },
    truonggiac: { name: 'Trương Giác', side: 'quan', buff: 'Thái Bình yếu thuật', desc: 'Cứ 1,3 giây một tia sét tự giáng xuống quân địch', storm: 1.3 },
    hoada: { name: 'Hoa Đà', side: 'quan', buff: 'Thanh nang thư', desc: 'Mỗi ván một lần, gục thì đứng dậy được với nửa máu', revive: 1 },
    tumaviem: { name: 'Tư Mã Viêm', side: 'tan', buff: 'Thái Khang thịnh thế', desc: 'Kinh nghiệm nhặt được +18%', wise: 0.18 },
    doduc: { name: 'Đỗ Dự', side: 'tan', buff: 'Thế như chẻ tre', desc: 'Mỗi quân hạ được +0,5% sát thương, tối đa +35%; trúng đòn thì mất một nửa', streak: 0.005 },
    vuongtuan: { name: 'Vương Tuấn', side: 'tan', buff: 'Thuận dòng xuôi nam', desc: 'Chạy liên tục thì ra đòn nhanh dần, sau 4 giây được +24%', flow: 0.24 },
    duongho: { name: 'Dương Hỗ', side: 'tan', buff: 'Khinh cừu hoãn đới', desc: 'Bình máu rơi nhiều gấp rưỡi và hồi thêm một nửa', kind: 0.5 },
    dangngai: { name: 'Đặng Ngải', side: 'tan', buff: 'Đồn điền', desc: 'Mỗi phút trôi qua máu gốc +10%, tới phút 10', farm: 10 },
    chunghoi: { name: 'Chung Hội', side: 'tan', buff: 'Dã tâm', desc: 'Mỗi ô kỹ năng, bổ trợ đang có cho +6% sát thương', ambit: 0.06 },
    vanuong: { name: 'Văn Ương', side: 'tan', buff: 'Đơn kỵ phá vạn quân', desc: 'Mỗi quân ở gần +2,5% sát thương, tối đa +40%. Máu +20%', crowd: 0.025, hp: 20 },
    nguyenco: { name: 'Vương Nguyên Cơ', side: 'tan', buff: 'Hiền đức', desc: 'Mỗi lần lên cấp hồi 16% máu, máu tối đa +20%', lvheal: 0.16, hp: 20 },
    tonkien: { name: 'Tôn Kiên', side: 'ngo', buff: 'Giang Đông mãnh hổ', desc: 'Sát thương lên trùm +25%, máu tối đa +30%', trum: 0.25, hp: 30 },
    thaisutu: { name: 'Thái Sử Từ', side: 'ngo', buff: 'Tín nghĩa', desc: 'Máu càng đầy đánh càng đau, nhiều nhất +25%. Máu tối đa +20%', hung: 0.25, hp: 20 },
    lamong: { name: 'Lã Mông', side: 'ngo', buff: 'Khắc mục tương khán', desc: 'Mỗi cấp được thêm 0,8% sát thương, tối đa +28%. Máu tối đa +20%', hoc: 0.008, hp: 20 },
    tieukieu: { name: 'Tiểu Kiều', side: 'ngo', buff: 'Nhẹ tựa cánh hoa', desc: '14% né hoàn toàn đòn đánh, tốc độ di chuyển +10%', dodge: 0.14, pace: 0.1 },
    manhhoach: { name: 'Mạnh Hoạch', side: 'quan', buff: 'Bảy lần bắt, bảy lần tha', desc: 'Dưới 40% máu thì hồi thêm 1,5% máu mỗi giây. Máu tối đa +30%', lan: 1.5, hp: 30 },
    chucdung: { name: 'Chúc Dung', side: 'quan', buff: 'Hỏa thần hậu duệ', desc: 'Đòn trúng quân còn đầy máu đau hơn 45%, máu tối đa +20%', mo: 0.45, hp: 20 },
    tatu: { name: 'Tả Từ', side: 'quan', buff: 'Biến ảo khôn lường', desc: '12% né đòn, né xong thì ra đòn nhanh hơn 30% trong 3 giây', dodge: 0.12, bien: 0.3 },
    hoahung: { name: 'Hoa Hùng', side: 'quan', buff: 'Tây Lương kiêu tướng', desc: 'Đánh quân dưới 40% máu đau hơn 40%, trùm một nửa. Máu tối đa +20%', ket: 0.4, hp: 20 },
    truongcap: { name: 'Trương Cáp', side: 'nguy', buff: 'Xảo biến', desc: 'Cứ 9 giây đỡ được trọn một đòn đánh trúng, máu tối đa +15%', chan: 9, hp: 15 },
    chanco: { name: 'Chân Cơ', side: 'nguy', buff: 'Khúc nhạc Lạc Thần', desc: 'Cả đội ra đòn nhanh hơn 10%, máu tối đa +20%', khuc: 0.1, hp: 20 },
    giahu: { name: 'Giả Hủ', side: 'nguy', buff: 'Độc sĩ', desc: 'Địch trúng đòn thì đánh yếu đi 18% trong 3 giây. Máu tối đa +20%', doc: 0.18, hp: 20 },
    khuongduy: { name: 'Khương Duy', side: 'thuc', buff: 'Cửu phạt Trung Nguyên', desc: 'Cứ 9 lần ra đòn thì lần thứ 9 đau gấp 2,5. Máu tối đa +20%', cuu: 9, hp: 20 },
  };
  for (const c in CHARS) CHARS[c].w = 'k_' + c; // kỹ năng khởi đầu là tuyệt kỹ riêng (tuyet-ky.js)
  // Ngũ hành: mỗi phe một hành, mỗi trận một hành. Mình khắc hành của trận thì đánh mạnh hơn, bị khắc thì yếu đi. khac = hành bị mình khắc
  const HANH = { kim: { name: 'Kim', khac: 'moc' }, moc: { name: 'Mộc', khac: 'tho' }, tho: { name: 'Thổ', khac: 'thuy' }, thuy: { name: 'Thủy', khac: 'hoa' }, hoa: { name: 'Hỏa', khac: 'kim' } }, PHE_HANH = { thuc: 'hoa', nguy: 'tho', ngo: 'thuy', quan: 'moc', tan: 'kim' }, HE = { manh: 1.2, yeu: 0.85 };
  const hanhCua = c => PHE_HANH[CHARS[c].side], heSo = (c, h) => { const m = hanhCua(c); return !h ? 1 : HANH[m].khac === h ? HE.manh : HANH[h].khac === m ? HE.yeu : 1; };
  // hiệu ứng ngũ hành: mỗi đòn trúng có cơ hội NGAM làm địch dính hiệu ứng của hành mình (p.B.nh). Bỏng và độc rút dần một phần sát thương của chính đòn đó, trúng thêm thì cộng dồn
  const BU_HANH = [1.21, 1.22], NGAM = 0.2, HIEU = {
    kim: { ten: 'Chảy máu', desc: 'địch chịu thêm 15% sát thương từ mọi đòn trong 3 giây, cả đội cùng hưởng', t: 3, them: 0.15, doi: { t: 4, them: 0.25, desc: 'địch chảy máu chịu thêm 25% sát thương trong 4 giây' } },
    moc: { ten: 'Độc', desc: 'mất thêm 50% sát thương của đòn đó trong 5 giây, trong lúc ấy địch đánh yếu đi 20%', t: 5, v: 0.5, yeu: 0.2, ngoai: { yeu: 0.12, desc: 'địch trúng độc đánh yếu đi 12%' }, doi: { yeu: 0.32, desc: 'địch trúng độc đánh yếu đi 32%' } },
    thuy: { ten: 'Thấm lạnh', desc: 'địch chậm 40% trong 2 giây, trùm chỉ chậm 16%', t: 2, cham: 0.4, doi: { t: 3, cham: 0.55, desc: 'địch chậm 55% trong 3 giây' } }, // ngoai: tướng phe khác có hành này nhờ mặc bộ; doi: tướng mặc đủ 3 món của chính phe mình; chậm và choáng không cộng dồn nên phải mạnh hơn mới có ích
    hoa: { ten: 'Bỏng', desc: 'mất thêm 70% sát thương của đòn đó trong 3 giây', t: 3, v: 0.7, doi: { v: 0.9, desc: 'bỏng rút thêm 90% sát thương của đòn đó' } },
    tho: { ten: 'Choáng', desc: 'địch đứng im 0,6 giây, mỗi tên tối đa 3 giây một lần; trùm không choáng mà chậm 12%', t: 0.6, nghi: 3, cham: 0.3, doi: { t: 0.9, nghi: 2, cong: { trum: 0.1 }, desc: 'choáng 0,9 giây, mỗi tên 2 giây một lần, đánh trùm đau thêm 10%' } },
  };
  const boDo = L => { const n = {}; for (const [m] of L) if (m.chu && !m.rieng) { const s = CHARS[m.chu].side; n[s] = (n[s] || 0) + 1; } return n; }; // đếm báu vật đang mặc theo phe
  const boHon = L => L.length === 4 && L.every(([m]) => m.bac === 'h' && !m.rieng) && !Object.values(boDo(L)).includes(4); // bộ hỗn hợp
  const boRieng = (L, c) => TB.BR[c] ? L.filter(([m]) => m.chu === c).length : 0; // số món đang mặc trong bộ riêng của tướng c
  const hanhTran = S => S.D && S.D.hanh === null ? null : (S.D || DIFFS[S.diff]).endless && S.bosses ? hanhCua(S.lord) : (S.D || DIFFS[S.diff]).hanh; // trận vô hạn: từ trùm thứ hai thì theo hành của trùm
  const SIDES = { thuc: 'Thục', nguy: 'Ngụy', ngo: 'Ngô', quan: 'Quần hùng', tan: 'Tấn' };

  // ---- kỹ năng và bản tiến hóa: số liệu ở tuyet-ky.js. own = chủ nhân; tướng nào cũng nhặt được tuyệt kỹ của mọi tướng. Kỹ năng cấp tối đa + có bổ trợ `need` thì thẻ tiến hóa chắc chắn hiện ----
  const WEAPONS = TK.W, EVOS = TK.E, TT = TK.TT, HEP = 0.85, BU = 1.2; // BU: bù sát thương cho phần tầm bị thu. HEP: thu tầm và cỡ của mọi chiêu, để khi nhiều chiêu vẫn thấy đòn địch mà né
  for (const L of [WEAPONS, EVOS, TT]) for (const k in L) { const s = (v, f) => Array.isArray(v) ? v.map(f) : f(v); L[k].r = s(L[k].r, x => Math.round(x * HEP)); L[k].dmg = s(L[k].dmg, x => Math.round(x * BU * 10) / 10); }
  // ---- điểm tiềm năng, đặt lại mỗi ván: mỗi lần lên cấp được DIEM điểm. suc, noi: tăng sát thương các chiêu cùng loại (WEAPONS[k].loai). Đủ hai chỉ số trong TT[k].can thì tuyệt kỹ của chính mình lên bậc Tối thượng ----
  const BINH = 0.15, NGHI = 0.2, DU = 0.1, HOI_MAX = 3; // phần máu tối đa hồi được từ bình máu, thẻ Nghỉ chân, mỗi cấp dư; trần tự hồi (% mỗi giây) để không thành bất tử
  const DIEM = 5, CHISO = {
    suc: { name: 'Sức mạnh', desc: 'Chiêu ngoại công đánh mạnh thêm 3%', v: 0.006 },
    noi: { name: 'Nội công', desc: 'Chiêu nội công đánh mạnh thêm 3%', v: 0.006 },
    than: { name: 'Thân pháp', desc: 'Chạy nhanh thêm 0,75%, né 0,5%, chí mạng 0,75%', chay: 0.0015, ne: 0.001, chi: 0.0015 },
    sinh: { name: 'Sinh khí', desc: 'Máu gốc +4%, mỗi giây hồi thêm 0,04% máu tối đa', mau: 0.8, hoi: 0.008 },
  }; // desc: tác dụng của một lần cộng DIEM điểm; các số bên cạnh là cho mỗi điểm
  const PASSIVES = {
    mau: { name: 'Dũng Khí', desc: 'Máu tối đa +20% và hồi ngay phần vừa thêm, mỗi cấp' },
    giap: { name: 'Khiên Voi Nam Man', desc: 'Chịu đòn nhẹ hơn 6%' },
    chienma: { name: 'Ủng Phi Vân', desc: 'Tốc độ di chuyển +8%' },
    binhphap: { name: 'Bản Đồ Tây Xuyên', desc: 'Sát thương mọi kỹ năng +12%' },
    trong: { name: 'Trống Trận', desc: 'Kỹ năng ra đòn nhanh hơn 8%' },
    luong: { name: 'Quân Lương', desc: 'Tầm hút kinh nghiệm +35%' },
    baokich: { name: 'Thanh Công Kiếm', desc: 'Tỉ lệ chí mạng +6%, chí mạng gây gấp đôi' },
    tam: { name: 'Cờ Soái', desc: 'Tầm và cỡ kỹ năng +7% (quá 30% thì phần dư tính một nửa)' },
    thuoc: { name: 'Hồ Lô Tiên Dược', desc: 'Mỗi giây hồi thêm 0,4% máu tối đa' },
    vanmay: { name: 'Kỳ Lân Ngọc', desc: 'Rương rơi nhiều hơn 20%, dễ ra bạc và vàng hơn' },
    yencuong: { name: 'Xe Chỉ Nam', desc: 'Tên, thương, ngựa và mọi thứ bay đi nhanh, xa hơn 10%' },
  };
  for (const k in PASSIVES) PASSIVES[k].max = 5;
  // tổng của bổ trợ khi đang ở cấp n, ghi trên thẻ để thấy nó tăng theo cấp
  const phay = v => String(Math.round(v * 10) / 10).replace('.', ','), tongBT = (k, n) => k === 'mau' ? '+' + 100 * MAU_BT * n + '% máu' : k === 'giap' ? 'giảm ' + phay(giamPt({ passives: { giap: n }, B: {} }) * 100) + '%' : k === 'trong' ? 'nhanh hơn ' + phay((1 - Math.pow(0.92, n)) * 100) + '%' : k === 'tam' ? '+' + phay((area({ passives: { tam: n }, B: {} }) - 1) * 100) + '%' : '+' + phay({ chienma: 8, binhphap: 12, luong: 35, baokich: 6, thuoc: 0.4, vanmay: 20, yencuong: 10 }[k] * n) + '%';
  const BOXES = [null, { name: 'Rương đồng', add: 1 }, { name: 'Rương bạc', add: 2 }, { name: 'Rương vàng', add: 3 }];

  const ENEMIES = {
    tot: { hp: 14, sp: 62, dmg: 6, r: 15, xp: 1, coin: 1, box: 0.0009 },
    ma: { hp: 24, sp: 78, dmg: 8, r: 17, xp: 2, coin: 2, box: 0.0024 },
    xe: { hp: 95, sp: 44, dmg: 14, r: 21, xp: 5, coin: 4, box: 0.0175 },
    cung: { hp: 18, sp: 58, dmg: 6, r: 15, xp: 2, coin: 2, box: 0.0024 },
    boss: { hp: 8200, sp: 72, dmg: 20, r: 40, xp: 0 },
    soi: { hp: 14, sp: 100, dmg: 6, r: 14, xp: 1, coin: 1, box: 0.0009 }, // sói: chạy theo bầy
    thuan: { hp: 40, sp: 46, dmg: 8, r: 18, xp: 2, coin: 2, box: 0.005 }, // thuẫn binh: đòn từ phía trước chỉ còn CHAN
    camtu: { hp: 16, sp: 84, dmg: 4, r: 15, xp: 2, coin: 2, box: 0.0024 }, // cảm tử quân: áp sát thì châm ngòi
    lien: { hp: 22, sp: 52, dmg: 6, r: 15, xp: 2, coin: 2, box: 0.0024 }, // nỏ liên châu: ba mũi liền
    trong: { hp: 48, sp: 52, dmg: 5, r: 17, xp: 4, coin: 3, box: 0.01 }, // lính đánh trống: quân quanh đó chạy nhanh hơn
    daosi: { hp: 38, sp: 50, dmg: 5, r: 16, xp: 4, coin: 3, box: 0.01 }, // đạo sĩ: hồi máu cho quân quanh đó
    phao: { hp: 105, sp: 28, dmg: 10, r: 24, xp: 6, coin: 5, box: 0.0175 }, // xe bắn đá: ném từ xa
    luoi: { hp: 40, sp: 54, dmg: 5, r: 16, xp: 3, coin: 3, box: 0.005 }, // lính ném lưới: vướng lưới thì chạy chậm
    thichkhach: { hp: 34, sp: 92, dmg: 12, r: 15, xp: 4, coin: 3, box: 0.01 }, // thích khách: ẩn thân lượn quanh, hiện hình rồi mới đâm
    hoanguu: { hp: 150, sp: 58, dmg: 16, r: 25, xp: 8, coin: 5, box: 0.02 }, // hỏa ngưu: húc một đường dài, lửa rơi dọc đường
    phuthuy: { hp: 70, sp: 46, dmg: 5, r: 17, xp: 6, coin: 4, box: 0.015 }, // phù thủy: gọi lính bộ sống dậy quanh mình
    voi: { hp: 430, sp: 36, dmg: 20, r: 34, xp: 18, coin: 6, box: 0.05 }, // voi chiến: giậm đất
  };
  // ---- đội quân: loại -> [ra từ giây, phần, nhiều nhất cùng lúc (mỗi 2 người chơi), ra mỗi bầy]. Tổng số quân mỗi giây vẫn do director quyết ----
  const DOI = { tot: [0, 52], soi: [60, 2.6, 0, 5], ma: [45, 14], cung: [75, 7], xe: [100, 6.5], thuan: [120, 6], camtu: [120, 3.5], lien: [180, 4], trong: [240, 1.1, 2], daosi: [300, 1, 2], phao: [360, 1, 3], voi: [420, 0.6, 2],
    luoi: [600, 1.6, 3], thichkhach: [780, 2.4, 4], hoanguu: [960, 1, 2], phuthuy: [1200, 0.9, 2] }; // bốn loại ra muộn, chỉ gặp ở trận 5: chiếm chỗ của quân khác chứ không thêm quân, để sau phút 10 vẫn còn cái mới
  const HON = 6, VUONG = 1.2, CHAM_LUOI = 0.55; // số lính phù thủy gọi mỗi lần, số giây vướng lưới, tốc độ còn lại khi vướng
  const SOM = ['daosi', 'trong', 'phao', 'voi']; // trận 1 đến 4 ngắn nên mỗi trận có một loại hiếm ra sớm, từ giây 150
  const PHE_QUAN = { nguy: { ma: 1.6, thuan: 2, thichkhach: 1.5 }, thuc: { cung: 1.6, phao: 2.5, thuan: 1.3, hoanguu: 1.6 }, ngo: { lien: 2.2, camtu: 2.2, luoi: 2 }, quan: { soi: 2, daosi: 2, voi: 2, phuthuy: 1.8 }, tan: { trong: 2, phao: 1.6, lien: 1.5, thichkhach: 1.3 } }; // phe của trùm mới nhất quyết định đội quân
  const CHAN = 0.5, NHIP = 1.3, TINH_GAP = 50; // khiên chặn, trống tăng tốc, giây giữa hai quái tinh nhuệ
  const TINH = { tot: 'Bách phu trưởng', ma: 'Thiết kỵ tướng', cung: 'Thần tiễn', xe: 'Cự lực sĩ', soi: 'Sói đầu đàn', thuan: 'Thiết vệ', lien: 'Nỏ vương', voi: 'Tượng vương' };
  // Tên địch: trước 29/12/2026 không có trần, mọi cung thủ bắn 5 mũi bất cứ lúc nào, về sau cả trăm mũi trên màn hình không né nổi. Nay có trần số cung và nỏ, bắn theo lượt, ngắm có báo trước
  const TRAN_TEN = { cung: 8, lien: 5 }, tranTen = (k, n) => Math.round(TRAN_TEN[k] * (1 + 0.16 * (n - 1))), GIUONG = 0.7, LUOT_TEN = 1.2, denLuot = (S, o) => (S.t / LUOT_TEN | 0) % 3 === o && S.t % LUOT_TEN < 0.8, quaTen = S => S.eshots.length > 40 + 5 * S.live.length; // ba lượt: cung chẵn, cung lẻ, nỏ
  const XOE = 0.28, giuong = (e, dx, dy, d, k) => { e.st = 1; e.tm = GIUONG; e.vx = e.vy = 0; e.ax = dx / d * k; e.ay = dy / d * k; }; // hướng khóa ngay lúc ngắm; độ dài hướng 1 = một mũi, 0,5 = ba mũi (đi kèm gói tin nên máy khách vẽ đúng)
  function chonQuai(S) {
    const ph = PHE_QUAN[CHARS[S.lord].side] || {}, som = S.D.endless ? '' : SOM[S.diff], L = []; let T = 0;
    for (const k in DOI) if (S.t > (k === som ? 150 : DOI[k][0])) { const w = DOI[k][1] * (ph[k] || 1); L.push([k, w]); T += w; }
    let r = S.rnd() * T; const x = (L.find(a => (r -= a[1]) < 0) || L[0])[0], toi = DOI[x][2] || TRAN_TEN[x]; if (!toi) return x;
    let n = 0; for (const e of S.enemies) if (e.type === x) n++; return n < (TRAN_TEN[x] ? tranTen(x, S.live.length) : toi * Math.ceil(S.live.length / 2)) ? x : 'tot';
  }
  // Năm trận đánh: nhân máu, số lượng, sát thương địch, máu trùm và vàng. Thắng trận này mở trận kế. lord = trùm (mã trong CHARS)
  const DIFFS = [
    { name: 'Loạn Khăn Vàng', lord: 'truonggiac', hanh: 'tho', hp: 1, n: 1, dmg: 1, boss: 1, gold: 1, nhom: [2.5, 2.5] },
    { name: 'Hổ Lao Quan', lord: 'lubo', hanh: 'kim', hp: 1.4, n: 1.25, dmg: 1.32, boss: 1.6, gold: 1.5, nhom: [1.1, 2] },
    { name: 'Quan Độ', lord: 'vienthieu', hanh: 'moc', hp: 1.8, n: 1.38, dmg: 1.48, boss: 2, gold: 2.2, nhom: [1.3, 0.9] },
    { name: 'Xích Bích', lord: 'taothao', hanh: 'hoa', hp: 1.9, n: 1.5, dmg: 1.55, boss: 2.4, gold: 3, nhom: [1.1, 0.9], bienco: true },
    { name: 'Gò Ngũ Trượng', lord: 'tumay', hanh: 'thuy', hp: 2.25, n: 1.6, dmg: 1.72, boss: 3, gold: 4, nhom: [0, -0.2], don: [0.93, 0.88], endless: true }, // vô hạn: hạ trùm xong đánh tiếp, trùm sau mạnh hơn, mỗi trùm hạ được cho thêm 1 ô
  ];
  // Cửa hàng: mua bằng vàng, giữ mãi giữa các ván. cost[i] = giá lên cấp i+1
  const SHOP = {
    mau: { name: 'Luyện thể', desc: 'Máu tối đa +10%', cost: [40, 80, 140, 220, 320] },
    luc: { name: 'Rèn binh khí', desc: 'Sát thương +5%', cost: [50, 100, 170, 260, 380] },
    toc: { name: 'Ngựa tốt', desc: 'Tốc độ di chuyển +3%', cost: [30, 60, 110, 180, 260] },
    vang: { name: 'Hậu cần', desc: 'Vàng nhận được +10%', cost: [40, 90, 150, 240, 340] },
    doi: { name: 'Đổi quân lệnh', desc: 'Mỗi ván thêm 1 lần đổi thẻ', cost: [80, 200, 400] },
    ruong: { name: 'Mật thám', desc: 'Rương rơi nhiều hơn 8%', cost: [60, 120, 200, 300, 420] },
    // từ đây xuống: b là số cộng vào buff của tướng cho mỗi cấp (xem hero)
    giapmay: { name: 'Giáp mây', desc: 'Chịu đòn nhẹ hơn 1,5%', cost: [60, 120, 200, 300, 440], b: { armor: 0.3 } },
    doankiem: { name: 'Đoản kiếm', desc: 'Tỉ lệ chí mạng +1%', cost: [70, 140, 230, 350, 500], b: { crit: 0.01 } },
    quatlong: { name: 'Quạt lông', desc: 'Kỹ năng ra đòn nhanh hơn 1%', cost: [80, 160, 260, 380, 540], b: { haste: 0.01 } },
    cungvang: { name: 'Cung vàng', desc: 'Tầm và cỡ kỹ năng +2%', cost: [70, 140, 230, 350], b: { area: 0.02 } },
    ruou: { name: 'Rượu hâm nóng', desc: 'Sát thương lên chủ tướng địch +4%', cost: [90, 180, 300, 450], b: { trum: 0.04 } },
    giayco: { name: 'Giày cỏ', desc: 'Né hoàn toàn 1% đòn đánh', cost: [80, 170, 280, 420], b: { dodge: 0.01 } },
    binhthu: { name: 'Binh thư', desc: 'Kinh nghiệm nhặt được +2%', cost: [60, 120, 200, 300, 420], b: { wise: 0.02 } },
    camnang: { name: 'Túi gấm', desc: 'Tầm hút kinh nghiệm +15%', cost: [30, 60, 100, 150], b: { hut: 0.15 } },
    thanhmai: { name: 'Thanh mai', desc: 'Mỗi giây hồi thêm 0,1% máu tối đa', cost: [50, 110, 190, 290], b: { regen: 0.1 } },
    dongtuoc: { name: 'Đồng Tước', desc: 'Mỗi ván một lượt hồi sinh: gục thì đứng dậy được với 30% máu', cost: [1200], b: { song: 1 } },
  };

  // Quân nhu: mua cho đúng một trận, vào trận là dùng hết
  const QN = {
    ruong: { name: 'Rương tiếp tế', desc: 'Vào trận mở ngay một rương bạc', gia: 400 },
    doi: { name: 'Cờ lệnh', desc: 'Thêm 2 lần đổi thẻ', gia: 300 },
    song: { name: 'Thuốc hồi sinh', desc: 'Thêm một lượt hồi sinh: gục thì đứng dậy được với 30% máu', gia: 900 },
  }, locQN = L => Array.isArray(L) ? Object.keys(QN).filter(k => L.includes(k)) : [];
  function mulberry(a) {
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const BOSS_GAP = 75, LV_GAP = 4, RUONG_GAP = 10; // hai rương rơi cách nhau ít nhất RUONG_GAP giây, không thì cuối trận vô hạn rương rơi như mưa; trận vô hạn: trùm sau ra khi trùm trước ngã được BOSS_GAP giây; hai lần lên cấp cách nhau ít nhất LV_GAP giây
  const xpNeed = lv => lv === 1 ? 5 : Math.round(4 + lv * 3 + lv * lv * 0.8);

  // opt: { diff: 0..4, up: { mau: 2, ... }, char: 'quanvu' }; chơi nhóm: { diff, players: [{ up, char }, ...] }
  // Kinh nghiệm, cấp, vàng và rương dùng chung cả đội (cấp lưu ở players[0]); máu, kỹ năng, thẻ thì mỗi người một bộ.
  const isChar = k => typeof k === 'string' && Object.hasOwn(CHARS, k);
  const MAX_SAN = 3, locSan = L => [...new Set((Array.isArray(L) ? L : [L]).filter(isChar))].slice(0, MAX_SAN); // danh sách tướng truy nã, bỏ mã lạ và mã trùng
  const GOI = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('UlDaJnfN/VsY1GtuuewXQOQuafb/HDSaZiPyrAdClXQh57RHT+vTavL4GTeXljey9QAKxpAp/foNSMGZIuu5AjSe2SCv7C5Yndgmru8oS5KKYLGPP0bDjThraJsLjoMoSnJ1DI203jJ0bkPonN88V21C4J1QpptwogidHafiNSJISJ7w7VI2SUq99+xeN8rQbeoItjOHz3PpCacyws5QQ2UyM0VXl18MgJwTDY7dpDA7Q1GVE+ZhuRpFUl7pLHdiXhIwrWB2y4Dy2K0uebwjoLphKzjon87DRmRz6I3t165hctkFl9PLKBXzApfyyicb8I8LINXF7fbPCC7B'), (c, i) => c.charCodeAt(0) ^ (i * 73 + 41 & 255))));
  // ---- chia nội tại trong kỳ duyên: phần `f` nội tại gốc của tướng `c` mà người cùng bộ nhận được. Chỉ tính nội tại chính, máu cộng kèm không chia (Hứa Chử thì máu là nội tại) ----
  // Nội tại nào không chia đôi thẳng được thì đổi sang tên riêng (theCo, moreCo, ghepSom, nhan, chay, dam, tenN, setN, hsNho) để không lẫn với nội tại gốc hay trang bị của người nhận.
  const sv = v => String(Math.round(v * 100) / 100).replace('.', ','), pv = v => sv(v * 100) + '%', CHIA = {
    regen: (v, f) => [{ regen: v * f }, `hồi ${sv(v * f)}% máu tối đa mỗi giây`], crit: (v, f) => [{ crit: v * f }, `chí mạng +${pv(v * f)}`], shout: (v, f) => [{ shout: v * f }, `trúng đòn thì choáng quân ở gần ${sv(v * f)} giây`], dodge: (v, f) => [{ dodge: v * f }, `né đòn ${pv(v * f)}`],
    cards: (v, f) => [{ theCo: f }, `${pv(f)} cơ hội có thêm một thẻ`], pace: (v, f) => [{ pace: v * f }, `tốc độ chạy +${pv(v * f)}`], far: (v, f) => [{ far: v * f }, `sát thương lên quân ở xa +${pv(v * f)}`], leech: (v, f) => [{ leech: v * f }, `hạ 12 quân hồi ${sv(v * f)}% máu`],
    early: () => [{ ghepSom: 1 }, 'kỹ năng đầu tiên tiến hóa từ cấp 5'], greed: (v, f) => [{ greed: v * f }, `vàng +${pv(v * f)}`], thorn: (v, f) => [{ thorn: v * f }, `trúng đòn phản ${sv(v * f)}% máu tối đa`], haste: (v, f) => [{ haste: v * f }, `tốc độ ra đòn +${pv(v * f)}`],
    rage: (v, f) => [{ rage: v * f }, `cạn máu đánh đau hơn, tối đa +${pv(v * f)}`], patient: (v, f) => [{ nhan: v * f }, `sát thương +${pv(v * f)} mỗi phút, tới phút 8`], muu: (v, f) => [{ muu: v * f }, `đánh quân bị chậm, choáng đau hơn ${pv(v * f)}, trùm một nửa`], area: (v, f) => [{ area: v * f }, `tầm và cỡ chiêu +${pv(v * f)}`],
    rerolls: (v, f) => [{ rerolls: Math.ceil(v * f) }, `đổi thẻ thêm ${Math.ceil(v * f)} lần`], burn: () => [{ chay: 1 }, 'đốt cháy 2 tầng, làm chậm 20%'], boom: (v, f) => [{ boom: v * f }, `${pv(v * f)} cơ hội quân ngã phát nổ`], loot: (v, f) => [{ loot: v * f }, `rương rơi +${pv(v * f)}`],
    more: (v, f) => [{ moreCo: f }, `${pv(f)} cơ hội bắn thêm một phát`], dmg: (v, f, C) => [{ dmg: v * f, frail: (C.frail || 0) * f }, `sát thương +${pv(v * f)}` + (C.frail ? `, chịu đòn đau hơn ${pv(C.frail * f)}` : '')], charm: (v, f) => [{ charm: v * f }, `quân ở gần chậm ${pv(v * f)}`],
    armor: (v, f) => [{ armor: v * f }, `chịu đòn nhẹ hơn ${pv(1 - Math.pow(1 - GIAM, v * f))}`], volley: (v, f) => [{ tenN: v / f }, `bắn 8 mũi tên mỗi ${sv(v / f)} giây`], storm: (v, f) => [{ setN: v / f }, `một tia sét mỗi ${sv(v / f)} giây`], revive: (v, f) => [{ hsNho: 1 }, `hồi sinh một lần với ${pv(HS_NHO)} máu`],
    wise: (v, f) => [{ wise: v * f }, `kinh nghiệm +${pv(v * f)}`], streak: (v, f) => [{ streak: v * f }, `sát thương +${pv(v * f)} mỗi quân hạ, tối đa +${pv(0.35 * f)}, trúng đòn mất nửa`], flow: (v, f) => [{ flow: v * f }, `chạy liền 4 giây thì tốc độ ra đòn +${pv(v * f)}`], kind: (v, f) => [{ kind: v * f }, `bình máu rơi và hồi thêm ${pv(v * f)}`],
    farm: (v, f) => [{ farm: v * f }, `máu gốc +${sv(v * f)}% mỗi phút, tới phút ${FARM_MAX}`], ambit: (v, f) => [{ ambit: v * f }, `sát thương +${pv(v * f)} mỗi ô kỹ năng, bổ trợ`], crowd: (v, f) => [{ dam: v * f }, `sát thương +${pv(v * f)} mỗi quân ở gần, tối đa +${pv(0.4 * f)}`], lvheal: (v, f) => [{ lvheal: v * f }, `lên cấp hồi ${pv(v * f)} máu`],
    trum: (v, f) => [{ trum: v * f }, `sát thương lên trùm +${pv(v * f)}`], hung: (v, f) => [{ hung: v * f }, `máu càng đầy đánh càng đau, tối đa +${pv(v * f)}`], hoc: (v, f) => [{ hoc: v * f }, `mỗi cấp thêm ${pv(v * f)} sát thương, tới cấp ${HOC_MAX + 1}`], lan: (v, f) => [{ lan: v * f }, `dưới 40% máu thì mỗi giây hồi thêm ${sv(v * f)}% máu tối đa`],
    mo: (v, f) => [{ mo: v * f }, `đòn trúng quân còn đầy máu đau hơn ${pv(v * f)}`], ket: (v, f) => [{ ket: v * f }, `đánh quân còn dưới 40% máu đau hơn ${pv(v * f)}, trùm một nửa`], chan: (v, f) => [{ chanN: v / f }, `cứ ${sv(v / f)} giây đỡ được trọn một đòn`], khuc: (v, f) => [{ haste: v * f }, `tốc độ ra đòn +${pv(v * f)}`],
    doc: (v, f) => [{ doc: v * f }, `địch trúng đòn đánh yếu đi ${pv(v * f)}`], cuu: (v, f) => [{ cuuN: v / f }, `cứ ${sv(v / f)} lần ra đòn thì một lần đau gấp 2,5`],
  }, HS_NHO = 0.25, HOC_MAX = 35, FARM_MAX = 10; // Đồn điền lớn tối đa 10 phút: để không trần thì máu lớn mãi, hồi máu theo % càng lời
  function chiaBuff(c, f) { const C = CHARS[c], k = Object.keys(CHIA).find(k => C[k]); const [b, ta] = k ? CHIA[k](C[k], f, C) : [{ hp: Math.round(C.hp * f) }, `máu tối đa +${Math.round(C.hp * f)}%`]; return { b, ta }; }
  // tướng c nhận gì từ các tướng trong đội: [{ tu, b, ta }]. Hai người chung nhiều bộ, hay đội có hai người cùng một tướng, thì vẫn chỉ chia một lần
  const nhanDuyen = (c, chars) => [...new Set(chars)].filter(q => q !== c && isChar(q)).map(q => [q, Math.max(0, ...KD.DUYEN.map(d => d.t.includes(c) && d.t.includes(q) ? d.chia || 0 : 0))]).filter(x => x[1]).map(([q, f]) => Object.assign({ tu: q }, chiaBuff(q, f)));
  // máu tối đa = máu gốc mg (100, lớn dần nhờ Sinh khí và Đồn điền) x (1 + mp), mp là tổng % từ tướng, đồ, ngựa, kỳ duyên, cửa hàng, Dũng Khí. Cộng phần chênh để không đụng tới chỗ khác đã đổi maxHp
  const MAU_BT = 0.2, tangMau = (p, goc, pt) => { const cu = p.mg * (1 + p.mp); p.mg += goc; p.mp += pt; const d = p.mg * (1 + p.mp) - cu; p.maxHp += d; if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + d); };
  function congBuff(a, b) { // cộng thêm buff cho người đang đánh
    const c = k => a.B[k] || 0; a.power *= (1 + c('dmg') + (b.dmg || 0)) / (1 + c('dmg')); a.pace += b.pace || 0; a.greed += b.greed || 0; a.loot += b.loot || 0; a.rerolls += b.rerolls || 0; tangMau(a, 0, (b.hp || 0) / 100); for (const k in b) a.B[k] = c(k) + b[k];
  }
  function hero(o, i, n, duyen, chars) { // chars: mọi tướng trong đội
    const up = o.up || {}, u = k => up[k] || 0, char = isChar(o.char) ? o.char : 'quanvu', B = Object.assign({}, CHARS[char]), ngua = KD.isNgua(o.ngua) ? o.ngua : '', N = KD.NGUA[ngua], cong = (b, x) => { for (const k in b) B[k] = (B[k] || 0) + b[k] * x; }; B.nh = [PHE_HANH[B.side]]; // các hành mà đòn đánh mang theo
    for (const k in SHOP) if (SHOP[k].b && u(k)) cong(SHOP[k].b, u(k)); for (const j of duyen) if (KD.DUYEN[j].t.includes(char)) cong(KD.DUYEN[j].b, 1); const nhan = nhanDuyen(char, chars); for (const x of nhan) cong(x.b, 1); // buff của tướng + cửa hàng + kỳ duyên + ngựa
    if (N) { cong(N.b, N.chu.includes(char) ? 1.5 : 1); B.huc = N.huc; B.thoat = N.thoat; }
    for (const [m, lv] of TB.doc(o.tb)) cong(m.b, TB.heSo(m, lv, char)); // trang bị đang mặc
    for (const [s, k] of Object.entries(boDo(TB.doc(o.tb)))) { if (k > 1) cong(TB.BO[s][1], 1); if (k > 2) { cong(TB.BO[s][2], 1); B.nh.push(PHE_HANH[s]); const d = HIEU[PHE_HANH[s]].doi; if (s === B.side && d && d.cong) cong(d.cong, 1); } if (k > 3) cong(TB.BO[s][3], 1); } if (boHon(TB.doc(o.tb))) cong(TB.HON[1], 1); // bộ hoàng kim, bộ hỗn hợp
    { const k = boRieng(TB.doc(o.tb), char), r = TB.BR[char], h = PHE_HANH[B.side], d = HIEU[h].doi; if (k > 1) cong(r[1], 1); if (k > 2) { cong(r[2], 1); B.nh.push(h); if (d && d.cong) cong(d.cong, 1); } if (k > 3) cong(r[3], 1); } // bộ riêng của tướng
    const qn = locQN(o.qn); if (qn.includes('song')) cong({ song: 1 }, 1); if (qn.includes('doi')) cong({ rerolls: 2 }, 1);
    const L4 = TB.doc(o.tb), vm = L4.length === 4 && L4.every(([m, lv]) => m.bac === 'h' && !m.them && lv >= GOI.d && GOI.c.some(k => m.b[k])), hp = 100 + 10 * u('mau') + (B.hp || 0);
    return { id: i, char, B, nhanTu: nhan.map(x => x.tu), /* đã nhận nội tại của ai */ ngua, than: KD.isThan(o.than) ? o.than : '', /* chỉ là hình cưỡi */ vot: 0, hucCd: 2, thoat: false, x: n > 1 ? Math.cos(i / n * TAU) * (n > 4 ? 90 : 45) : 0, y: n > 1 ? Math.sin(i / n * TAU) * (n > 4 ? 90 : 45) : 0, r: 15, hp, maxHp: hp, mg: 100, mp: hp / 100 - 1, fx: 1, fy: 0, inv: 0, level: 1, xp: 0, next: 0, moving: false, ix: 0, iy: 0, dead: false, gone: false, rev: 0, eaten: 0, shoutCd: 0, extra: 0, o: 0, nem: 4, chuoi: 0, da: 0, vay: 0, vu: 0, revived: 0, nga: 0, bo: +(boRieng(TB.doc(o.tb), char) > 3), /* mặc đủ bộ riêng: đổi tạo hình */ m10: TB.doc(o.tb).filter(([, lv]) => lv === TB.TRAN).length, /* số món +10: vòng sáng vàng dưới chân */ vm, hm: false, tk: { st: 0, tr: 0, ha: 0, nc: 0, ng: 0, ch: 0, cu: 0 }, /* thống kê: sát thương, lên trùm, quái hạ, nam châm, số lần nằm xuống, sát thương phải chịu, số lần cứu đồng đội */
      power: (1 + 0.05 * u('luc')) * (1 + (B.dmg || 0)), pace: 1 + 0.03 * u('toc') + (B.pace || 0), greed: 1 + 0.1 * u('vang') + (B.greed || 0), loot: 1 + 0.08 * u('ruong') + (B.loot || 0), rerolls: u('doi') + (B.rerolls || 0), weapons: { [B.w]: { lv: 1, cd: 0.6 } }, passives: {}, tn: { suc: 0, noi: 0, than: 0, sinh: 0 }, tuChon: '', choices: [], cho: [], box: 0, tiep: qn.includes('ruong') };
  }
  function doKho(S, n) { // độ khó theo số người. kho: chơi nhóm thì địch cứng và đánh đau thêm; nhom = [nhóm 2 người, nhóm từ 4 người], vì càng đông thì trận đầu càng dễ mà trận sau càng khó
    const kho = n > 1 ? (([a, b]) => a + (b - a) * Math.min(1, (n - 2) / 2))(S.D.nhom) : 0, don = S.D.don || [1, 1]; // chơi đơn trận 5 không có ai cứu nên địch nhẹ tay hơn một chút [máu, sát thương]
    S.soNguoi = n; S.crowd = 1 + 0.6 * (n - 1); S.tough = (n > 1 ? 1 : don[0]) * (1 + 0.5 * (n - 1)) * (1 + 0.1 * kho) * (n > 4 ? 1 - 0.075 * Math.min(2, n - 4) - 0.0125 * Math.max(0, n - 6) : 1); S.bossMul = 1 + 1.2 * Math.min(3, n - 1) + 0.7 * Math.max(0, n - 4); S.pain = (n > 1 ? 1 : don[1]) * (1 + 0.02 * Math.max(0, n - 4)) * (1 + Math.min(kho < 0 ? 0.2 : 0.4, 0.05 * n) * kho);
  }
  // người mới vào giữa trận: lấy chỗ trống (hoặc chỗ người đã rời), đứng cạnh đồng đội, nhận bù điểm tiềm năng và lượt thẻ cho kịp đội. Trả về số thứ tự, -1 là hết chỗ
  const nguoiDuyen = (K, L) => K.can ? L.filter(a => a && !a.gone && K.t.includes(a.char)) : K.t.map(c => L.find(a => a.char === c && !a.gone)); // những người thuộc một kỳ duyên; h trong S.duyen: ai đã được cộng chỉ số, để không cộng hai lần
  function them(S, o) {
    const L = S.players; let i = L.findIndex((q, j) => j && q.gone && !q.vang); if (i < 0 && L.length < 10) i = L.length; if (i < 0) i = L.findIndex((q, j) => j && q.gone); if (i < 0 || !dangDanh(S)) return -1;
    const C = [...L.filter((q, j) => j !== i && !q.gone).map(q => q.char), isChar(o.char) ? o.char : 'quanvu'], D = KD.co(C), p = hero(o, i, 2, D, C), q = S.live.find(a => !a.dead && !a.gone) || S.p; L[i] = p;
    for (const d of D) { const K = KD.DUYEN[d]; if (!K.t.includes(p.char)) continue; const nguoi = nguoiDuyen(K, L), cu = S.duyen.find(y => y.i === d), h = cu ? cu.h : new Set(); if (cu) cu.p = nguoi; else S.duyen.push({ i: d, cd: 8, mo: false, p: nguoi, h });
      h.add(p); for (const a of nguoi) if (!h.has(a)) { h.add(a); congBuff(a, K.b); } } // kỳ duyên vừa đủ người: đồng đội cũng được cộng
    for (const a of L) if (a !== p && !a.gone) for (const x of nhanDuyen(a.char, [p.char])) if (!(a.nhanTu = a.nhanTu || []).includes(x.tu)) { a.nhanTu.push(x.tu); congBuff(a, x.b); } // đồng đội nhận nội tại của người mới, mỗi tướng một lần
    p.x = q.x + 45; p.y = q.y; p.o = S.bosses; p.vaoLuc = S.t; p.tv = S.bosses; p.goldTru = S.gold; p.bossTru = S.bossGold; for (let k = 1; k < S.p.level; k++) congDiem(p); p.hp = p.maxHp; p.inv = 5;
    let n = S.p.level - 1 + BOXES.reduce((s, b, k) => s + (b ? b.add * S.opened[k] : 0), 0); while (n > 0 && p.cho.length < 24) { const b = Math.min(3, n); p.cho.push(b); n -= b; } while (p.cho.length && !p.choices.length) offer(S, p, p.cho.shift()); // gộp ba cấp một lượt cho nhanh
    S.live = L.filter(a => !a.dead && !a.gone); p.bu = p.choices.length > 0; khoNhom(S); xetDung(S); return i;
  }
  // số người tính vào độ khó. bu: đang chọn bù thẻ, chọn xong mới tính. Bấm rời thì thôi tính ngay; rớt mạng thì GIU_CHO giây sau mới thôi tính, nối lại thì tính lại. Quân và trùm đang có trên sân giữ nguyên, chỉ lứa ra sau đổi theo
  const GIU_CHO = 45, tinhKho = (S, p) => !p.bu && (!p.gone || (p.vang && S.t - (p.vangLuc || 0) < GIU_CHO));
  const khoNhom = S => { const n = Math.max(1, S.players.filter(p => tinhKho(S, p)).length), cu = S.soNguoi; doKho(S, n); if (n < cu) S.p.next = Math.min(S.p.next, need(S, S.p.level)); };
  function create(seed, opt) {
    const o = opt || {}, list = o.players || [o], n = list.length, chars = list.map(q => isChar(q.char) ? q.char : 'quanvu'), duyen = n > 1 ? KD.co(chars) : [], players = list.map((q, i) => hero(q, i, n, duyen, chars));
    const san = locSan(o.san);
    const S = {
      hoi: !!o.hoi, diff: o.diff || 0, D: DIFFS[o.diff || 0], gold: 0,
      rnd: mulberry(seed == null ? (Math.random() * 1e9) | 0 : seed), t: 0, mode: 'play', nextId: 1, sid: 1, spawnAcc: 0, waves: [60, 120, 180], bossSpawned: false, boss: null, bosses: 0, bossGold: 0, bossAt: BOSS_TIME, lord: DIFFS[o.diff || 0].lord, lvAt: -99, kills: 0, spawnR: 640, boxes: [], opened: [0, 0, 0, 0], biet: [], firstBox: 28, ruongAt: 0, gd: 0, later: [], hen: [],
      san, players, live: players, p: players[0], enemies: [], shots: [], eshots: [], vung: [], conLai: Object.keys(TRUM).filter(c => c !== 'tumay' && !san.includes(c)), gems: [], events: [], grid: new Map(), duyenCho: 0, duyen: duyen.map((i, j) => ({ i, cd: 8 + Math.min(j, 5) * 3, mo: false, p: nguoiDuyen(KD.DUYEN[i], players), h: new Set(players.filter(p => KD.DUYEN[i].t.includes(p.char))) })),
    };
    loiTat(S);
    doKho(S, n); S.p.next = need(S, 1); return S;
  }
  // ---- đóng cả trận thành dữ liệu thường rồi dựng lại ở máy khác, khi chủ phòng rời giữa trận. Vật tham chiếu nhau (người, quân, đạn) vẫn đúng quan hệ; đòn hẹn giờ và hình thoáng qua thì bỏ ----
  const BO_QUA = new Set(['D', 'rnd', 'grid', 'events', 'hen', 'later', 'shots', 'eshots']), BO_QUAI = new Set(['vx', 'vy', 'kx', 'ky', 'flash', 'dn', 'dnT', 'lk', 'loan', 'banT']), gon = v => Number.isFinite(v) ? Math.abs(v) > 50 ? Math.round(v) : Math.abs(v) < 0.1 ? Math.round(v * 1e4) / 1e4 : Math.round(v * 100) / 100 : null; // số nhỏ giữ bốn chữ số, không thì +0,5% thành +1%
  function dongTran(S) {
    const quan = new Set(S.enemies), so = new Map(), T = [], ma = v => { // vật -> [số thứ tự trong T]
      if (typeof v === 'number') return gon(v); if (typeof v !== 'object' || v === null) return v; let i = so.get(v); if (i !== undefined) return [i]; so.set(v, i = T.length); T.push(0);
      if (Array.isArray(v)) T[i] = [0, ...v.map(ma)]; else if (v instanceof Set) T[i] = [1, ...[...v].map(ma)]; else if (v instanceof Map) T[i] = [2, ...[...v].flat().map(ma)];
      else { const o = T[i] = {}, quai = quan.has(v); for (const k in v) if (typeof v[k] !== 'function' && v[k] !== undefined && !(v === S && BO_QUA.has(k)) && !(quai && BO_QUAI.has(k))) o[k] = ma(v[k]); } return [i];
    }; ma(S); return T;
  }
  function moTran(T) {
    const V = T.map(o => Array.isArray(o) ? o[0] === 1 ? new Set() : o[0] === 2 ? new Map() : [] : {}), ra = v => Array.isArray(v) ? V[v[0]] : v;
    T.forEach((o, i) => { const v = V[i]; if (!Array.isArray(o)) for (const k in o) { if (k !== '__proto__') v[k] = ra(o[k]); } else for (let j = 1; j < o.length; j++) if (o[0] === 1) v.add(ra(o[j])); else if (o[0] === 2) { v.set(ra(o[j]), ra(o[j + 1])); j++; } else v.push(ra(o[j])); });
    const S = V[0]; if (!S || !DIFFS[S.diff] || !Array.isArray(S.players) || !S.players.length) throw new Error('bản lưu trận hỏng'); Object.assign(S, { D: DIFFS[S.diff], rnd: mulberry((Math.random() * 1e9) | 0), grid: new Map(), events: [], hen: [], later: [], shots: [], eshots: [] }); for (const p of S.players) p.tk = Object.assign({ st: 0, tr: 0, ha: 0, nc: 0, ng: 0, ch: 0, cu: 0 }, p.tk); for (const e of S.enemies) e.vx = e.vy = e.kx = e.ky = e.flash = 0; loiTat(S); return S;
  }
  const loiTat = S => { for (const k of ['weapons', 'passives', 'choices', 'rerolls']) Object.defineProperty(S, k, { get: () => S.p[k], set: v => { S.p[k] = v; } }); }; // lối tắt cho chế độ một người
  const need = (S, lv) => Math.round(xpNeed(lv) * (S.crowd - 0.25 * Math.max(0, (S.soNguoi || S.players.length) - 4))); // nhóm trên 4 người cần ít kinh nghiệm hơn, không thì yếu hẳn ở phút thứ 2
  const pas = (p, k) => p.passives[k] || 0;
  const area = p => { const v = (1 + 0.07 * pas(p, 'tam')) * (1 + (p.B.area || 0)) - 1; return 1 + (v > 0.3 ? 0.3 + (v - 0.3) * 0.5 : v); }; // cộng quá 30% thì phần dư chỉ còn một nửa
  const reach = p => 1 + 0.1 * pas(p, 'yencuong');
  const speed = p => 165 * p.pace * (p.vot > 0 ? 1.6 : 1) * (p.vuong > 0 ? CHAM_LUOI : 1) * (1 + 0.08 * pas(p, 'chienma')) * (1 + CHISO.than.chay * p.tn.than);
  const MUON = 0.75; // dùng tuyệt kỹ của tướng khác: sát thương còn 75%, để tuyệt kỹ của chính mình vẫn nổi bật
  // số liệu hiện tại của một kỹ năng
  function stat(p, k) { const w = p.weapons[k], d = WEAPONS[k], E = (w.tt ? TT : EVOS)[k], i = w.lv - 1; return { dmg: (w.evo ? E.dmg : d.dmg[i]) * (d.own === p.char ? 1 : MUON) * (1 + CHISO[d.loai].v * p.tn[d.loai]), n: (w.evo ? E.n : d.n[i]) + (p.B.more || 0) + (d.own === p.char ? p.B.tk || 0 : 0), r: (w.evo ? E.r : d.r[i]) * area(p) }; }
  const them1 = s => { s.n++; return s; };
  const giangSet = (S, p) => { const c = within(S, p, 420); if (c.length) zap(S, p, pickOne(S, c), { n: 1, r: 1, dmg: 32 }); }, loanTen = (S, p) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + S.t; shoot(S, p, { k: 'ten', x: p.x, y: p.y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, life: 0.6, r: 9, dmg: 16, left: 2, seen: new Set() }); } };
  const cooldown = (p, k) => { const w = p.weapons[k]; return (w.evo ? (w.tt ? TT : EVOS)[k].cd : WEAPONS[k].cd[w.lv - 1]) * Math.pow(0.92, pas(p, 'trong')) / (1 + (p.B.haste || 0) + (p.B.flow || 0) * p.da / 4 + (p.khuc || 0) + (p.bienCon > 0 ? p.B.bien || 0 : 0)); };
  function gain(S, v, p) { const g = v * S.D.gold * (p || S.p).greed; S.gold += g; return Math.round(g); }
  function nearest(S, x, y) { const L = S.live; let b = L[0]; if (L.length > 1) { let bd = 1e18; for (const p of L) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; b = p; } } } return b || S.p; }
  const laNgoc = g => g.v > 0 && !g.box && !g.heal && !g.coin && !g.nam;
  const drop = (S, o) => { if (S.gems.length >= 700 && laNgoc(o)) { const g = S.gems.find(laNgoc); if (g) { g.v += o.v; return; } } o.id = S.sid++; o.pull = 0; S.gems.push(o); };
  const shoot = (S, p, o) => { o.id = S.sid++; o.p = p; S.shots.push(o); return o; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---- lưới ô để tìm va chạm nhanh ----
  const key = (cx, cy) => (cx + 32768) * 65536 + (cy + 32768);
  function rebuild(S) {
    const g = S.grid; g.clear();
    for (const e of S.enemies) {
      if (e.dead) continue;
      const k = key(Math.floor(e.x / CELL), Math.floor(e.y / CELL)); const a = g.get(k);
      if (a) a.push(e); else g.set(k, [e]);
    }
  }
  function query(S, x, y, r, fn) {
    const R = r + 44; // cộng bán kính lớn nhất (trùm 40) vì ô lưới chỉ ghi tâm quân
    for (let cx = Math.floor((x - R) / CELL); cx <= Math.floor((x + R) / CELL); cx++)
      for (let cy = Math.floor((y - R) / CELL); cy <= Math.floor((y + R) / CELL); cy++) {
        const a = S.grid.get(key(cx, cy)); if (!a) continue;
        for (const e of a) if (!e.dead) { const d = Math.hypot(e.x - x, e.y - y); if (d < r + e.r) fn(e, d); }
      }
  }
  function closest(S, x, y, max, skip) { let b = null, bd = max; for (const e of S.enemies) { if (e.dead || (skip && skip.has(e.id))) continue; const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < bd) { bd = d; b = e; } } return b; }
  const within = (S, p, max) => S.enemies.filter(e => !e.dead && dist(e, p) < max);
  const pickOne = (S, L) => L[(S.rnd() * L.length) | 0];

  // hệ số khó của trận: vào trận mới chịu 30%, tăng dần tới đủ ở giây 100, để người chơi kịp có vài thẻ
  // Từ phút thứ 2, địch ở trận 2 đến 5 cứng dần thêm vì lúc đó người chơi đã có thẻ tiến hóa.
  const late = S => S.diff ? Math.max(0, S.t / 60 - 2) : 0;
  const lateQ = S => S.D.endless ? Math.min(2, late(S)) : late(S); // sát thương quân thường và trùm ở trận 5: từ lúc trùm đầu ra chỉ còn tăng theo grow, không tăng hai lần
  // trận vô hạn: sau phút thứ 4 địch mạnh theo cấp số nhân, để ván nào rồi cũng có hồi kết
  // trận 5: máu quân (cung) ngừng tăng theo giờ từ lúc trùm đầu ra, sau đó cứ mỗi trùm đã hạ thì quân nhân 1,5, trùm nhân 1,3. Sát thương vẫn tăng theo giờ (grow) để ván nào cũng có hồi kết
  // sát thương trận 5: +25% mỗi phút từ phút 4, từ phút DAU_CHAM chỉ còn +12% để máu và giáp vẫn có ích khi đánh lâu
  // bù cho việc bớt tên địch (29/12/2026): ở trận 5 lính cận chiến nhanh và đau dần từ phút 5, đủ mức ở phút 15
  const CAN = { tot: 1, ma: 1, xe: 1, soi: 1, thuan: 1, camtu: 1 }, CAN_NHANH = 0.2, CAN_DAU = 0.4;
  const DAU_CHAM = 15, grow = S => S.D.endless ? Math.pow(1.25, Math.max(0, Math.min(S.t, DAU_CHAM * 60) - BOSS_TIME) / 60) * Math.pow(1.12, Math.max(0, S.t / 60 - DAU_CHAM)) : 1;
  const cung = S => { const t = S.D.endless ? Math.min(S.t, BOSS_TIME) : S.t; return 1 + t / 60 * 0.62 + (S.diff ? Math.max(0, t / 60 - 2) : 0) * 0.95; };
  const ramp = (S, v) => 1 + (v - 1) * Math.min(1, 0.3 + 0.7 * S.t / 100);
  const TO = 1.4;
  function spawn(S, type, x, y, tinh) { // tinh: quái tinh nhuệ, to hơn, có tên và thanh máu
    if (x == null) { const q = S.live.length > 1 ? pickOne(S, S.live) : S.live[0] || S.p, a = S.rnd() * TAU; x = q.x + Math.cos(a) * S.spawnR; y = q.y + Math.sin(a) * S.spawnR; }
    const d = ENEMIES[type], hp = BU_HANH[S.D.endless ? 1 : 0] * (type === 'boss' ? d.hp * S.D.boss * S.bossMul * (1 + 0.5 * S.bosses) * Math.pow(1.3, S.bosses) : (tinh ? Math.max(220, d.hp * 2.2) : d.hp) * ramp(S, S.D.hp) * S.tough * cung(S) * Math.pow(1.5, S.bosses)); // BU_HANH [trận 1-4, trận 5]: bù cho phần người chơi mạnh lên nhờ hiệu ứng ngũ hành
    const no = type === 'camtu' && S.gd >= 3; // từ giai đoạn 3, cảm tử quân ngã xuống vẫn nổ
    const sc = S.D.endless ? Math.max(0, Math.min(1, (S.t / 60 - 5) / 10)) : 0;
    const e = { id: S.nextId++, no, type, x, y, r: d.r * (tinh ? TO : 1), hp, maxHp: hp, sp: d.sp * (0.9 + S.rnd() * 0.2) * (CAN[type] ? 1 + CAN_NHANH * sc : 1), dmg: d.dmg * (CAN[type] ? 1 + CAN_DAU * sc : 1) * ramp(S, S.D.dmg) * (1 + lateQ(S) * 0.25) * S.pain * grow(S), vx: 0, vy: 0, kx: 0, ky: 0, st: 0, tm: S.rnd() * 0.5 + 0.2, cd: 1 + S.rnd(), flash: -1, stun: 0, slow: 0, slowBy: 0, burn: 0, burnP: null, dead: false }; if (tinh) { e.tinh = 1; e.dmg *= 1.3; } if (type === 'boss' && S.D.endless) e.dmg *= 0.82; // trùm nhiều chiêu hơn từ 2026-12-27, bớt đau để trận 5 dài như trước
    if (S.biet && !S.biet.includes(type) && DOI[type] && DOI[type][0] > 45) { S.biet.push(type); S.events.push({ k: 'quanmoi', m: type }); }
    S.enemies.push(e); return e;
  }

  // o: { crit: nhân cơ hội chí mạng, push: nhân lực đẩy, quiet: sát thương theo thời gian (không đẩy, không chí mạng, không kích hoạt đốt trừ khi có lua), stun, slow (giây), by (tỉ lệ chậm) }
  const NONE = {}, LAN = { quiet: true, dot: true };
  const chiMang = p => (p.B.crit || 0) + 0.04 + 0.06 * pas(p, 'baokich') + CHISO.than.chi * p.tn.than, NE_MAX = 0.45, neDon = p => Math.min(NE_MAX, (p.B.dodge || 0) + CHISO.than.ne * p.tn.than), hoiMau = p => Math.min(HOI_MAX, 0.35 + (p.B.regen || 0) + (p.B.lan && p.hp < p.maxHp * 0.4 ? p.B.lan : 0) + 0.4 * pas(p, 'thuoc') + CHISO.sinh.hoi * p.tn.sinh), /* phần trăm máu tối đa mỗi giây */ giamDon = p => 1.2 * pas(p, 'giap') + (p.B.armor || 0), giamPt = p => Math.min(0.6, 1 - Math.pow(1 - GIAM, giamDon(p))), // chỉ giảm theo %, không trừ thẳng nữa (người dùng yêu cầu 2026-12-28)
     satThuong = p => (1 + 0.12 * pas(p, 'binhphap')) * p.power * (p.hop > 0 ? 1.25 : 1);
  // mọi chỉ số đang có của một người, gộp tướng, cửa hàng, trang bị, ngựa, kỳ duyên, bổ trợ, tiềm năng: [tên, số, kiểu: 1 phần trăm cộng thêm, 2 phần trăm, 0 số thường]
  function chiSo(p) {
    const B = p.B, L = [['Sát thương', satThuong(p) - 1, 1], ['Tỉ lệ chí mạng', chiMang(p), 2], ['Tốc độ ra đòn', (1 + (B.haste || 0)) / Math.pow(0.92, pas(p, 'trong')) - 1, 1], ['Tầm và cỡ chiêu', area(p) - 1, 1], ['Tốc độ chạy', p.pace * (1 + 0.08 * pas(p, 'chienma')) * (1 + CHISO.than.chay * p.tn.than) - 1, 1], [`Né đòn (tối đa ${NE_MAX * 100}%)`, neDon(p), 2], ['Giảm sát thương', 1 - (1 - (B.giam || 0)) * (1 - giamPt(p)), 2], ['Hồi máu mỗi giây', hoiMau(p) / 100, 2], ['Kinh nghiệm', B.wise || 0, 1], ['Vàng', p.greed - 1, 1], ['Rương rơi', p.loot * (1 + 0.2 * pas(p, 'vanmay')) - 1, 1], ['Tầm hút', (1 + 0.35 * pas(p, 'luong') + (B.hut || 0)) - 1, 1]];
    const dung = (B.revive || 0) + (B.song || 0) + (B.hsNho || 0) - p.revived; if (dung > 0) L.push(['Lượt hồi sinh còn', dung, 0]); if (B.trum) L.push(['Sát thương lên trùm', B.trum, 1]);
    for (const k of ['far', 'rage', 'patient', 'thorn', 'leech', 'muu', 'boom', 'charm']) if (B[k]) L.push(k === 'leech' || k === 'thorn' ? [TB.DONG[k][0], B[k] / 100, 2] : [TB.DONG[k][0], B[k], 1]); return L;
  }
  function hurt(S, p, e, dmg, sx, sy, o) {
    if (e.dead) return; o = o || NONE; if (p.bong) p = p.bong; /* phân thân của Tả Từ đánh thì tính cho người thật */ const B = p.B, boss = e.type === 'boss';
    const H = e.hieu; let m = 1, crit = false; if (!o.dot) { // dot: bỏng, độc đã tính đủ hệ số lúc trúng đòn
    m = satThuong(p) * heSo(p.char, hanhTran(S)) * (0.9 + S.rnd() * 0.2); if (H && H.kim > 0) m *= 1 + (H.them || HIEU.kim.them);
    if (boss && B.trum) m *= 1 + B.trum; if (B.muu && (boss || e.slow > 0 || e.stun > 0 || (e.burn > 0 && e.burnP && (e.burnP.B.burn || e.burnP.B.chay)))) m *= 1 + B.muu * (boss ? 0.5 : 1); if (B.far && dist(e, p) > 200) m *= 1 + B.far; if (B.rage) m *= 1 + B.rage * (1 - p.hp / p.maxHp); if (B.patient) m *= 1 + B.patient * Math.min(S.t / 60, B.tranNhan || Infinity); if (B.nhan) m *= 1 + B.nhan * Math.min(S.t / 60, 8); /* tranNhan: Tư Mã Ý ngừng tăng sau phút thứ 8, tính cả phần cộng từ đồ */ if (B.streak) m *= 1 + Math.min(0.35, B.streak * p.chuoi); if (B.crowd) m *= 1 + Math.min(0.4, B.crowd * p.vay); if (B.dam) m *= 1 + B.dam * Math.min(16, p.vay); if (B.ambit) m *= 1 + B.ambit * slots(p); if (B.hung) m *= 1 + B.hung * p.hp / p.maxHp; if (B.hoc) m *= 1 + B.hoc * Math.min(HOC_MAX, S.p.level - 1); if (B.mo && e.hp >= e.maxHp * 0.999) m *= 1 + B.mo; if (B.ket && e.hp < e.maxHp * 0.4) m *= 1 + B.ket * (boss ? 0.5 : 1); if (B.doc) { e.nhun = e.nhunT > S.t ? Math.max(e.nhun, B.doc) : B.doc; e.nhunT = S.t + 3; }
    crit = !o.quiet && S.rnd() < chiMang(p) * (o.crit || 1); if (crit) m *= 2; }
    if (e.type === 'thuan' && !o.dot && e.hx !== undefined && !(e.stun > 0) && (sx - e.x) * e.hx + (sy - e.y) * e.hy > 10) dmg *= CHAN; // khiên chặn đòn từ phía trước
    dmg *= m; { const v = Math.min(dmg, e.hp); p.tk.st += v; if (boss) p.tk.tr += v; } const mat = Math.min(dmg, e.hp); e.hp -= dmg; /* chỉ tính phần máu thật sự mất, đòn dư không tính */ if (!o.quiet && e.flash < -0.25) e.flash = 0.1; // lóe trắng khi trúng đòn, mỗi quân dưới 3 lần một giây cho khỏi chớp liên tục
    if (e.lk && !o.dot) { const l = e.lk; if (l.t <= S.t) e.lk = null; else for (const q of l.L) if (q !== e && !q.dead) hurt(S, l.p, q, mat * l.v * (q.type === 'boss' ? 0.5 : 1), q.x, q.y, LAN); } // tiếng sáo Chân Cơ: đánh một con, cả nhóm cùng đau
    if (!boss && !o.quiet) { const d = Math.hypot(e.x - sx, e.y - sy) || 1, f = (e.type === 'voi' || e.tinh ? 35 : e.type === 'xe' || e.type === 'phao' || e.type === 'thuan' || e.type === 'hoanguu' ? 90 : 200) * (o.push === undefined ? 1 : o.push); e.kx += (e.x - sx) / d * f; e.ky += (e.y - sy) / d * f; }
    if (o.stun && !boss) e.stun = Math.max(e.stun, o.stun);
    if (o.slow) { e.slowBy = Math.max(o.by, e.slow > 0 ? e.slowBy : 0); e.slow = Math.max(e.slow, o.slow); }
    if (B.burn && (!o.quiet || o.lua)) { e.tang = e.burn > 0 ? Math.min(TANG, (e.tang || 1) + 1) : 1; e.burn = 3; e.burnP = p; }
    else if (B.chay && (!o.quiet || o.lua) && !(e.burn > 0 && e.burnP && e.burnP.B.burn)) { e.tang = e.burn > 0 ? Math.min(2, (e.tang || 1) + 1) : 1; e.burn = 3; e.burnP = p; } // lửa được chia: tối đa 2 tầng, không đè lên lửa của Chu Du
    if (!o.dot || boss) S.events.push({ k: 'hit', x: e.x, y: e.y - e.r, v: Math.round(dmg), crit });
    if (e.hp > 0) { if (!o.dot && B.nh) for (const h of B.nh) if (S.rnd() < NGAM) ngam(S, p, e, h, dmg, boss); return; }
    e.dead = true; S.kills++; p.tk.ha++; S.events.push({ k: 'die', x: e.x, y: e.y, type: e.type }); if (e.no) quaiNo(S, 3, e.x, e.y, 54, 0.75, 0.7);
    if (boss && S.D.endless) { // trận vô hạn: thưởng vàng và một rương vàng rồi đánh tiếp
      S.bosses++; S.bossGold += gain(S, 100); S.bossAt = S.t + BOSS_GAP; drop(S, { x: e.x, y: e.y, v: 0, box: 3 }); S.events.push({ k: 'bossdie', lord: S.lord, n: S.bosses }); for (const q of S.players) if (!q.gone || q.vang) { q.o++; S.events.push({ k: 'themo', p: q.id, n: oMax(q), lord: S.lord }); } return;
    }
    if (boss) { S.bosses = 1; S.mode = 'win'; for (const g of S.gems) if (g.coin) gain(S, g.coin); S.bossGold = gain(S, 100); S.events.push({ k: 'win' }); return; }
    if (B.streak && p.chuoi < 70) p.chuoi++;
    if (B.leech && !p.dead && ++p.eaten % 12 === 0) { /* hồi theo % máu tối đa; quân đông hạ nhanh nên có trần HUT_MAX % mỗi giây, dồn được tối đa 3 giây */ const co = Math.min(3 * HUT_MAX, (p.hutCon === undefined ? 3 * HUT_MAX : p.hutCon) + (S.t - (p.hutLuc || 0)) * HUT_MAX), v = Math.min(B.leech, co); p.hutCon = co - v; p.hutLuc = S.t; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * v / 100); }
    if (B.boom && S.rnd() < B.boom) { S.events.push({ k: 'boom', x: e.x, y: e.y, r: 75 }); S.later.push([p, e.x, e.y, 75, 30]); }
    loot(S, p, e);
  }
  function ngam(S, p, e, h, dmg, boss) {
    let K = HIEU[h]; if (K.doi && p.B.nh.length > 1 && p.B.nh[0] === h && p.B.nh[1] === h) K = Object.assign({}, K, K.doi); else if (K.ngoai && p.B.nh[0] !== h) K = Object.assign({}, K, K.ngoai); const H = e.hieu || (e.hieu = { kim: 0, moc: null, hoa: null, nghi: 0 });
    if (h === 'tho' && !boss) { if (S.t < H.nghi) return; H.nghi = S.t + K.nghi; e.stun = Math.max(e.stun, K.t); }
    else if (K.cham) { e.slowBy = Math.max(K.cham, e.slow > 0 ? e.slowBy : 0); e.slow = Math.max(e.slow, h === 'thuy' ? K.t : 2); }
    else if (h === 'kim') { H.them = Math.max(K.them, H.kim > 0 ? H.them || 0 : 0); H.kim = Math.max(H.kim, K.t); } else { const q = H[h] || (H[h] = { v: 0, t: 0, n: 0 }); q.v += dmg * K.v; q.y = Math.max(K.yeu || 0, q.t > 0 ? q.y : 0); q.t = K.t; q.p = p; }
    e.hh = h; e.ht = K.t < 1 ? 1 : K.t; // hành vừa dính, để vẽ
  }
  function ngamDan(S, e) { // bỏng và độc rút máu mỗi nửa giây
    const H = e.hieu; if (e.ht > 0 && (e.ht -= DT) <= 0) e.hh = ''; if (H.kim > 0) H.kim -= DT;
    for (const q of [H.hoa, H.moc]) if (q && q.t > 0 && !e.dead) { q.t -= DT; if ((q.n += DT) >= 0.5 || q.t <= 0) { const v = q.t > 0 ? q.v * q.n / (q.t + q.n) : q.v; q.v -= v; q.n = 0; if (v > 0) hurt(S, q.p, e, v, e.x, e.y, { quiet: true, dot: true }); } }
  }
  const sucDich = (e, t) => (e && e.hieu && e.hieu.moc && e.hieu.moc.t > 0 ? 1 - e.hieu.moc.y : 1) * (e && e.nhunT > t ? 1 - e.nhun : 1); // trúng độc, trúng đòn Giả Hủ thì đánh yếu đi
  function loot(S, p, e) {
    const d = ENEMIES[e.type];
    if (e.tinh) { drop(S, { x: e.x, y: e.y + 16, v: 0, coin: 3 }); drop(S, { x: e.x - 16, y: e.y, v: 0, heal: 1 }); drop(S, { x: e.x + 18, y: e.y - 8, v: 5 }); S.events.push({ k: 'tinhnga', m: e.type, x: e.x, y: e.y }); }
    if (e.type === 'voi' || S.rnd() < 0.05 / S.crowd) drop(S, { x: e.x + 12, y: e.y + 6, v: 0, coin: d.coin });
    if (S.t >= S.ruongAt && S.rnd() < d.box * p.loot * (1 + 0.2 * pas(p, 'vanmay')) / S.crowd) { S.ruongAt = S.t + RUONG_GAP; dropBox(S, p, e.x, e.y); }
    if (S.rnd() < 0.015) drop(S, { x: e.x - 12, y: e.y + 4, v: 0, nam: 1 }); // nam châm: tỉ lệ bằng nửa bình máu
    if (S.rnd() < 0.03 / (1 + 0.35 * ((S.soNguoi || S.players.length) - 1)) * (1 + (p.B.kind || 0))) drop(S, { x: e.x, y: e.y, v: 0, heal: 1 });
    else if (S.gems.length < 350) drop(S, { x: e.x, y: e.y, v: d.xp });
    else { const m = pickOne(S, S.gems); if (m.v > 0 && !m.ve) m.v += d.xp; else S.p.xp += d.xp; } // không gộp vào bình máu/đồng vàng/rương, vì sẽ mất kinh nghiệm
  }
  function hoiDoi(S, v) { for (const q of S.players) if (!q.dead && !q.gone) { q.hp = Math.min(q.maxHp, q.hp + q.maxHp * v * (1 + (q.B.kind || 0))); S.events.push({ k: 'heal', p: q.id, x: q.x, y: q.y }); } } // một người nhặt bình máu, cả đội còn đứng cùng hồi, đứng xa cũng được
  function hutHet(S, p) { for (const g of S.gems) if (!g.nam && !g.done) { g.ve = p; g.pull = Math.max(g.pull, 420); } S.events.push({ k: 'nam', p: p.id, x: p.x, y: p.y }); } // nhặt nam châm: mọi thứ trên bản đồ bay về người nhặt, trừ các nam châm khác để dành
  function dropBox(S, p, x, y) { const l = 0.03 * pas(p, 'vanmay'), r = S.rnd(); drop(S, { x: x + 14, y, v: 0, box: r < 0.1 + l ? 3 : r < 0.38 + l * 2 ? 2 : 1 }); } // đồng ~62%, bạc ~28%, vàng ~10%
  function openBox(S, p, g) { const b = g.box; S.boxes.push(b); S.opened[b]++; S.events.push({ k: 'box', x: p.x, y: p.y, b, o: p.id }); }

  function blast(S, p, x, y, r, dmg, o) { query(S, x, y, r, e => hurt(S, p, e, dmg, x, y, o)); }
  const nova = (S, p, r, c) => S.events.push({ k: 'nova', x: p.x, y: p.y, r, c, o: p.id }); // c: 0 băng, 1 đỏ, 2 vàng, 3 trắng
  function hitPlayer(S, p, dmg) {
    if (p.inv > 0 || p.dead) return; const B = p.B, ne = neDon(p), do1 = Math.min(B.chan || 1e9, B.chanN || 1e9);
    if (do1 < 1e9 && S.t >= (p.chanLuc || 0)) { p.chanLuc = S.t + do1; p.inv = 0.5; S.events.push({ k: 'dodge', p: p.id, x: p.x, y: p.y - 50 }); return; } // Trương Cáp: đỡ trọn một đòn
    if (ne && S.rnd() < ne) { p.inv = 0.35; if (B.bien) p.bienCon = 3; S.events.push({ k: 'dodge', p: p.id, x: p.x, y: p.y - 50 }); return; }
    if (p.hm) p.inv = 0.5; else {
    const mat = Math.max(1, dmg * (1 + (B.frail || 0)) * (1 - (B.giam || 0)) * (1 - giamPt(p)) * (B.nguy && p.hp < p.maxHp * 0.35 ? 1 - B.nguy : 1)); p.tk.ch += Math.min(mat, p.hp); /* chỉ tính phần máu thật sự mất */ p.hp -= mat; p.inv = 0.5; S.events.push({ k: 'ouch', p: p.id, x: p.x, y: p.y }); p.chuoi >>= 1; }
    if (B.thorn) { nova(S, p, 90, 1); S.later.push([p, p.x, p.y, 90, B.thorn * p.maxHp / 100]); }
    if (B.shout && p.shoutCd <= 0) { p.shoutCd = 4; nova(S, p, 190, 3); S.later.push([p, p.x, p.y, 190, 8, { stun: B.shout }]); }
    if (p.hp > 0) return;
    if (B.thoat && !p.thoat) { p.thoat = true; p.hp = 1; p.inv = 2.5; p.vot = 2.5; nova(S, p, 130, 3); S.later.push([p, p.x, p.y, 130, 20, { push: 2.5 }]); S.events.push({ k: 'thoat', p: p.id, x: p.x, y: p.y - 50 }); return; }
    if (!S.hoi && luotHS(p) > 0) { p.hp = p.maxHp * mauDay(p); p.inv = 2.5; S.events.push({ k: 'revive', p: p.id, x: p.x, y: p.y }); return; }
    p.hp = 0; p.dead = true; p.tk.ng++; p.rev = 0; p.moving = false; p.nga = HS_CHO; S.events.push({ k: 'down', p: p.id, con: luotHS(p) }); checkOver(S);
  }
  // ---- hồi sinh. S.hoi bật (người thật chơi): ngã xuống nằm HS_CHO giây cho người chơi kịp thấy rồi tự dùng lượt đang có; hết lượt thì thôi (chơi nhóm: chờ đồng đội cứu).
  // Cả đội cùng nằm mà còn ai có lượt thì trận đứng yên ở chế độ 'guc' tới khi người đó dậy. S.hoi tắt (kiểm thử, máy tự đo): còn lượt thì đứng dậy ngay ----
  const HS_CHO = 2, luotHS = p => Math.max(0, (p.B.revive || 0) + (p.B.song || 0) + (p.B.hsNho || 0) - p.revived), mauDay = p => { const n = p.revived++, a = p.B.revive || 0; return n < a ? 0.5 : n < a + (p.B.song || 0) ? 0.3 : HS_NHO; }; // dùng lượt tốt nhất trước
  function hoiSinh(S, p) {
    p.hp = p.maxHp * mauDay(p); p.dead = false; p.rev = p.nga = 0; p.inv = 3;
    S.events.push({ k: 'revive', p: p.id, x: p.x, y: p.y }); xetDung(S); nova(S, p, 170, 3); blast(S, p, p.x, p.y, 170, 20, { push: 3 }); // đẩy quân vây quanh ra để kịp chạy
  }
  function demNga(S) { for (const p of S.players) if (p.dead && !p.gone && luotHS(p) && (p.nga -= DT) <= 0) hoiSinh(S, p); }
  function checkOver(S) {
    if (S.mode === 'win' || S.mode === 'dead') return; const L = S.players.filter(q => !q.gone); if (L.some(q => !q.dead)) return;
    if (S.hoi && L.some(luotHS)) { S.mode = 'guc'; return; } S.mode = 'dead'; S.events.push({ k: 'dead' });
  }

  // ---- kỹ năng: trả về true nếu đã ra đòn (để tính hồi chiêu) ----
  const turn = (a, b) => { const t = a - b; return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); }; // độ lệch góc 0..π
  const KY = TK.ra({ shoot, closest, within, blast, hurt, nova, dist, pickOne, reach, turn, query, stat }), FIRE = KY.fire;
  function zap(S, p, e, s, evo) { // sét đánh e rồi lan sang quân gần đó
    const hit = new Set(); let x = e.x + 30, y = e.y - 420, dmg = s.dmg;
    for (let i = 0; i < s.n && e; i++) { S.events.push({ k: 'bolt', x: e.x, y: e.y, x2: x, y2: y, o: p.id }); hit.add(e.id); x = e.x; y = e.y; hurt(S, p, e, dmg, x, y - 10, { stun: evo ? 0.4 : 0, push: 0.4 }); dmg *= 0.88; e = closest(S, x, y, s.r, hit); }
  }
  function stepShots(S) {
    for (const s of S.shots.slice()) {
      if (s.k !== 'ten') { KY.buoc(S, s); continue; }
      s.life -= DT; s.x += s.vx * DT; s.y += s.vy * DT; if (s.life <= 0) { s.done = true; continue; } // mũi tên thường
      query(S, s.x, s.y, s.r, e => { if (s.done || s.seen.has(e.id)) return; s.seen.add(e.id); hurt(S, s.p, e, s.dmg, s.x - s.vx * 0.05, s.y - s.vy * 0.05); if (--s.left <= 0) s.done = true; });
    }
    S.shots = S.shots.filter(s => !s.done);
  }

  // ---- giai đoạn (S.gd): địch học thêm cách đánh ở các mốc giây trong MOC, trận vô hạn thì mỗi trùm ngã lên thêm một bậc. Không có đòn nào phạt riêng người đứng yên: người dùng cho phép treo máy. Trận đầu học chậm hơn một mốc ----
  // 1: cung thủ bắn chùm 3 mũi. 2: lực sĩ ném đá vào chỗ người chơi đứng, kỵ binh phi xa hơn. 3: cảm tử quân ngã xuống vẫn nổ, kỵ binh xông theo hàng. 4: mưa tên, chùm 5 mũi. Sau đó: dồn dập hơn
  const MOC = [70, 135, 200], bacDich = S => Math.max(0, MOC.filter(t => S.t >= t).length - (S.diff ? 0 : 1)) + (S.D.endless ? S.bosses : 0);
  // Vùng sắp nổ do quân thường gây ra: q = 1 đá, 2 mưa tên, 3 cảm tử quân nổ, 5 voi giậm
  const quaiNo = (S, q, x, y, r, t, k) => { if (S.vung.length < 60) S.vung.push({ id: S.sid++, q, x, y, r, t, T: t, cho: 0, dmg: 12 * k * ramp(S, S.D.dmg) * (1 + lateQ(S) * 0.3) * S.pain * grow(S) }); }; // trận 5: từ lúc trùm đầu ra chỉ còn tăng theo grow, không tính tăng hai lần
  function hangKy(S, p) { // một hàng kỵ binh phi thẳng qua chỗ người chơi, có làn đỏ báo trước
    const a = S.rnd() * TAU, c = Math.cos(a), n = Math.sin(a), N = 4 + Math.min(4, S.gd - 2), v = 330; if (S.enemies.length > MAX_ENEMIES - 20) return;
    for (let i = 0; i < N; i++) { const o = (i - (N - 1) / 2) * 50, e = spawn(S, 'ma', p.x - c * S.spawnR - n * o, p.y - n * S.spawnR + c * o); e.st = 1; e.tm = S.spawnR * 1.9 / v; e.vx = c * v; e.vy = n * v; e.ax = c; e.ay = n; }
  }
  function donQuai(S) {
    const moi = bacDich(S); if (moi !== S.gd) { S.gd = moi; if (!S.boss || S.boss.dead || S.D.endless) S.events.push({ k: 'gd', n: moi }); } const g = moi; if (!g) return;
    for (const p of S.live) {
      if (p.choices.length || p.dead) continue;
      if (g < 2 || (p.nem -= DT) > 0) continue; p.nem = Math.max(1.5, 7 - g * 0.75) * (0.8 + S.rnd() * 0.4) * Math.sqrt(S.live.length); const r = S.rnd();
      if (g >= 3 && r < 0.22) hangKy(S, p);
      else if (g >= 4 && r < 0.55) for (let i = 0; i < 6; i++) { const b = S.rnd() * TAU, d = i ? 62 + S.rnd() * 62 : 0; quaiNo(S, 2, p.x + Math.cos(b) * d, p.y + Math.sin(b) * d, 38, 0.9 + i * 0.1, 0.5); }
      else for (let i = 0; i < 1 + (g > 3) + (g > 6); i++) { const d = i * 0.55 * speed(p) * (p.moving ? 1 : 0); quaiNo(S, 1, p.x + p.fx * d, p.y + p.fy * d, 58, 1.05 + i * 0.15, 0.7); } // hòn sau đón đầu hướng chạy
    }
  }

  // ---- quân địch ----
  // đạn của địch. o: cho = treo tại chỗ bao lâu rồi mới bay, w = lượn (radian mỗi giây), ve = bay bao lâu thì quay đầu
  const arrow = (S, x, y, a, v, life, o) => S.eshots.push(Object.assign({ id: S.sid++, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 8, life }, o));
  // ---- trùm: mỗi người một bộ chiêu, đánh lần lượt; dưới nửa máu nổi giận: nhanh hơn, thêm chiêu `gian` ----
  // Vùng sắp nổ (S.vung): báo trước t giây rồi mới gây đòn. cho = chờ thêm rồi mới hiện; bam = lúc hiện thì lấy chỗ người đó đang đứng; dich = trùm nhảy tới đó.
  const baoNo = (S, e, x, y, r, t, o) => S.vung.push(Object.assign({ id: S.sid++, x, y, r, t, T: t, cho: 0, dmg: e.dmg, lord: e.lord }, o));
  const goiQuan = (S, e, L) => L.forEach((k, i) => { if (S.enemies.length >= MAX_ENEMIES) return; const a = i / L.length * TAU; spawn(S, k, e.x + Math.cos(a) * 85, e.y + Math.sin(a) * 85); });
  const lao = (e, dx, dy, d, tm) => { e.st = 1; e.tm = tm; e.vx = e.vy = 0; e.ax = dx / d; e.ay = dy / d; };
  const dungLai = (e, tm) => { e.st = 3; e.tm = tm; e.vx = e.vy = 0; };
  function tuongTen(S, p, a, cho) { // bức tường tên quét qua chỗ người chơi, chừa một khe rộng để lách
    const N = 19, khe = 4 + (S.rnd() * (N - 9) | 0), c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < N; i++) if (i < khe || i > khe + 3) { const o = (i - (N - 1) / 2) * 32; arrow(S, p.x - c * 340 - n * o, p.y - n * 340 + c * o, a, 165, 4, { cho: cho || 0 }); } S.events.push({ k: 'volley' });
  }
  // Bộ 5 chiêu của mỗi trùm, tất cả viết ở trum.js và không dùng chung: 0 chiêu tủ bản nhẹ, 1-3 ba chiêu thường, 4 chiêu tủ bản đầy đủ. LUOT: thứ tự ra chiêu ở ba giai đoạn (trên 70% máu, 35-70%, dưới 35%)
  const TRUM = {}, CHIEU = {}, LUOT = [[1, 0, 2], [3, 1, 0, 2], [4, 3, 1, 2]], GDT = [0.7, 0.35];
  const doNghe = (S, e, p, v) => ({ S, e, p, th: Math.atan2(v[1], v[0]), R: S.rnd, vung: (x, y, r, t, o) => baoNo(S, e, x, y, r, t, o), dan: (x, y, a, v, life, o) => arrow(S, x, y, a, v, life, o), nghi: t => { dungLai(e, t); e.cd = t + 1.6; }, lao: (n, tm) => { lao(e, ...v, tm); e.lao = n - 1; }, tuong: (q, a, cho) => tuongTen(S, q, a, cho), goi: L => goiQuan(S, e, L) });
  function banNhe(f, K) { // bản nhẹ: chỉ 60% số vùng, số đạn đầu tiên, báo trước lâu hơn, đau bớt
    const V = [], D = [], T = [], ra = (L, g) => L.slice(0, Math.ceil(L.length * 0.6)).forEach(a => g(...a)), e = K.e;
    f(Object.assign({}, K, { vung: (...a) => V.push(a), dan: (...a) => D.push(a), tuong: (...a) => T.push(a) })); ra(V, (x, y, r, t, o) => K.vung(x, y, r, t * 1.12, Object.assign({}, o, { dmg: e.dmg * 0.85 }))); ra(D, K.dan); ra(T, K.tuong);
  }
  for (const c in CHARS) { // mã chiêu: n_ và t_ là chiêu tủ, a_ b_ c_ là ba chiêu thường
    const f = root.TrumTu.RA[c]; TRUM[c] = ['n_', 'a_', 'b_', 'c_', 't_'].map(k => k + c); CHIEU['t_' + c] = (S, e, p, v) => f(doNghe(S, e, p, v)); CHIEU['n_' + c] = (S, e, p, v) => banNhe(f, doNghe(S, e, p, v));
    root.TrumTu.RI[c].forEach((r, i) => { CHIEU['abc'[i] + '_' + c] = (S, e, p, v) => r[3](doNghe(S, e, p, v)); });
  }
  const goc = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  function cachVung(h, x, y) { // cách mép vùng bao xa, âm là đang ở trong; bốn hình xem đầu trum.js
    const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); if (!h.kieu) return d - h.r;
    if (h.kieu === 1) { const c = Math.cos(h.a), n = Math.sin(h.a), u = Math.max(0, Math.min(h.d, dx * c + dy * n)); return Math.hypot(dx - c * u, dy - n * u) - h.r; }
    if (h.kieu === 2) return Math.max(d - h.r, h.trong - d);
    const g = goc(Math.atan2(dy, dx) - h.a) - h.goc; return Math.max(d - h.r, g > 0 ? d * Math.sin(Math.min(g, Math.PI / 2)) : -d * Math.sin(Math.min(-g, Math.PI / 2)));
  }
  function trumKe(S) { // trận vô hạn: Tư Mã Ý ra trước, rồi lần lượt các tướng đang truy nã, sau đó ngẫu nhiên trong mọi tướng, ra hết một lượt mới lặp lại
    if (!S.bosses) return S.D.lord; if (S.bosses <= S.san.length) return S.san[S.bosses - 1]; if (!S.conLai.length) S.conLai = Object.keys(TRUM).filter(c => c !== S.lord); return S.conLai.splice(S.rnd() * S.conLai.length | 0, 1)[0];
  }
  function trumDi(S, e, p, dx, dy, d, k) {
    const B = TRUM[e.lord], g0 = e.gd || 0, ti = e.hp / e.maxHp, g = Math.max(g0, ti < GDT[1] ? 2 : ti < GDT[0] ? 1 : 0);
    if (g > g0) { e.gd = g; e.pat = -1; e.cd = Math.min(e.cd, 0.9); S.events.push({ k: 'gian', lord: e.lord, n: g, bx: e.x, by: e.y }); } // sang giai đoạn mới: gầm lên rồi ra chiêu đầu của giai đoạn đó
    if (e.st === 0) {
      const sp = Math.max(e.sp * [1, 1.15, 1.3][g], d > 420 ? speed(p) * Math.min(2.5, 1.3 + (d - 420) / 400) / k : 0); /* bị bỏ xa thì phi nước đại đuổi kịp, càng xa càng nhanh; quá 700 thì đuổi đã, chưa ra chiêu */ e.vx = dx / d * sp; e.vy = dy / d * sp; if (e.cd > 0 || d > 700 && !e.ep) return;
      const L = e.ep ? [e.ep] : LUOT[g].map(i => B[i]), n0 = S.eshots.length; e.pat = ((e.pat === undefined ? -1 : e.pat) + 1) % L.length; e.cd = [2.7, 2.35, 2][g]; S.events.push({ k: 'chieu', m: L[e.pat], x: e.x, y: e.y, lord: e.lord }); CHIEU[L[e.pat]](S, e, p, [dx, dy, d]); for (let i = n0; i < S.eshots.length; i++) S.eshots[i].tr = 1; // đạn của trùm vẽ theo biểu tượng của trùm
    } else if (e.tm <= 0) {
      if (e.st === 1) { e.st = 2; e.tm = 0.7; e.vx = e.ax * 460; e.vy = e.ay * 460; }
      else if (e.st === 2 && e.lao > 0) { e.lao--; lao(e, dx, dy, d, 0.42); } else e.st = 0;
    }
  }
  function buocVung(S) {
    for (const h of S.vung) {
      if (h.cho > 0) { h.cho -= DT; if (h.cho <= 0 && h.bam) { if (!h.kieu) { h.x = h.bam.x; h.y = h.bam.y; } else if (h.giua) { const c = Math.cos(h.a), n = Math.sin(h.a), le = h.le || 0; h.x = h.bam.x - c * h.d / 2 - n * le; h.y = h.bam.y - n * h.d / 2 + c * le; } else if (S.boss) { h.x = S.boss.x; h.y = S.boss.y; h.a = Math.atan2(h.bam.y - h.y, h.bam.x - h.x); } } continue; }
      if (h.t > 0.45) { if (h.vx || h.vy) { h.x += h.vx * DT; h.y += h.vy * DT; } if (h.xoay) h.a += h.xoay * DT; if (h.lon) h.r += h.lon * DT; if (h.duoi && !h.bam2.dead) { const x = h.bam2.x - h.x, y = h.bam2.y - h.y, d = Math.hypot(x, y); if (d > 4) { h.x += x / d * h.duoi * DT; h.y += y / d * h.duoi * DT; } } } // vùng động đứng lại 0,45 giây trước khi nổ
      h.t -= DT; if (h.t > 0) continue; const b = S.boss;
      if (h.dich && b && !b.dead) { b.x = h.x; b.y = h.y; }
      if (h.q) S.events.push({ k: 'quaino', q: h.q, x: h.x, y: h.y, r: h.r }); else {
      if (h.set) S.events.push({ k: 'bolt', x: h.x, y: h.y, x2: h.x + 30, y2: h.y - 420, trum: 1 });
      if (h.kieu) S.events.push({ k: 'hinhno', x: h.x, y: h.y, r: h.r, kieu: h.kieu, a: h.a || 0, d: h.d || 0, trong: h.trong || 0, goc: h.goc || 0, m: 'k_' + h.lord }); else S.events.push({ k: 'kyno', x: h.x, y: h.y, r: h.r, m: 'k_' + h.lord, evo: false, trum: 1 }); }
      for (const p of S.live) if (!p.dead && cachVung(h, p.x, p.y) < p.r - 6) { const cu = p.hp; hitPlayer(S, p, h.dmg * (h.q ? 1 : sucDich(S.boss, S.t))); if (h.q === 6 && p.hp < cu) p.vuong = VUONG; } /* né được đòn thì không vướng lưới */
    }
    const con = S.boss && !S.boss.dead; S.vung = S.vung.filter(h => h.t > 0 && (h.q || con)); // trùm ngã thì vùng của trùm tắt theo
  }
  // tám loại quân thêm sau; ux, uy: hướng tới người chơi gần nhất. Trả về true nếu quân vừa tự nổ
  function quaiMoi(S, e, p, ux, uy, d) {
    const di = v => { e.vx = ux * e.sp * v; e.vy = uy * e.sp * v; }, giu = (gan, xa) => di(d > xa ? 1 : d < gan ? -0.8 : 0), t = e.type;
    if (t === 'soi') { const a = d > 90 ? Math.sin(S.t * 2.4 + e.id) * 0.7 : 0, c = Math.cos(a), n = Math.sin(a); e.vx = (ux * c - uy * n) * e.sp; e.vy = (uy * c + ux * n) * e.sp; } // chạy lượn, tới gần thì vồ thẳng
    else if (t === 'thuan') { e.hx = ux; e.hy = uy; di(1); }
    else if (t === 'camtu') {
      if (e.st === 0) { di(1); if (d < 78) { e.st = 1; e.tm = 0.85; e.vx = e.vy = 0; quaiNo(S, 3, e.x, e.y, 66, 0.85, 0.75); } }
      else if (e.tm <= 0) { e.dead = true; S.events.push({ k: 'die', x: e.x, y: e.y, type: t }); return true; }
    } else if (t === 'lien') {
      if (e.st === 1) { e.vx = e.vy = 0; if (e.tm <= 0) { e.ban = (e.ban || 3) - 1; e.tm = 0.17; arrow(S, e.x, e.y, Math.atan2(e.ay, e.ax), 235, 2.3); if (!e.ban) { e.st = 0; e.cd = 1.8; } } }
      else { giu(200, 300); if (e.cd <= 0 && d < 380 && denLuot(S, 2) && !quaTen(S)) giuong(e, ux, uy, 1, 1); }
    } else if (t === 'trong' && e.bc) e.vx = e.vy = 0; /* trống của biến cố: đứng yên, không thúc quân */ else if (t === 'trong') { giu(170, 240); if (e.tm <= 0) { e.tm = 0.5; query(S, e.x, e.y, 180, o => { if (o.type !== 'boss' && o.type !== 'trong') o.hang = 0.7; }); } }
    else if (t === 'daosi') {
      if (e.st === 0) { giu(190, 270); if (e.cd <= 0 && d < 520) { e.st = 1; e.tm = 0.8; e.vx = e.vy = 0; } }
      else if (e.tm <= 0) { e.st = 0; e.cd = 4; query(S, e.x, e.y, 170, o => { if (o.type !== 'boss' && o !== e) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (o.tinh || o.type === 'voi' ? 0.06 : 0.25)); }); }
    } else if (t === 'phao') { giu(230, 370); if (e.cd <= 0 && d < 460) { e.cd = 5 + S.rnd(); quaiNo(S, 1, p.x, p.y, 64, 1.25, 0.8); } }
    else if (t === 'voi') {
      if (e.st === 0) { di(1); if (e.cd <= 0 && d < 125) { e.st = 1; e.tm = 1; e.vx = e.vy = 0; quaiNo(S, 5, e.x, e.y, 135, 1, 1); } }
      else if (e.tm <= 0) { e.st = 0; e.cd = 3.5; }
    } else if (t === 'luoi') { giu(170, 280); if (e.cd <= 0 && d < 360) { e.cd = 5.5 + S.rnd(); quaiNo(S, 6, p.x, p.y, 60, 1.1, 0.35); } }
    else if (t === 'thichkhach' || t === 'hoanguu') { // lấy đà rồi lao thẳng theo hướng đã báo; hỏa ngưu để lửa lại dọc đường
      const bo = t === 'hoanguu';
      if (e.st === 0) { if (bo) di(1); else giu(130, 190); if (e.cd <= 0 && d < (bo ? 380 : 210)) { e.st = 1; e.tm = bo ? 1 : 0.9; e.vx = e.vy = 0; e.ax = ux; e.ay = uy; } }
      else if (e.st === 1) { if (e.tm <= 0) { const v = bo ? 430 : 540; e.st = 2; e.tm = bo ? 1.05 : 0.42; e.lua = 0; e.vx = e.ax * v; e.vy = e.ay * v; } }
      else { if (bo && (e.lua -= DT) <= 0) { e.lua = 0.2; quaiNo(S, 7, e.x, e.y, 40, 1, 0.55); } if (e.tm <= 0) { e.st = 0; e.cd = bo ? 4.5 : 3.2; } }
    } else if (t === 'phuthuy') {
      if (e.st === 0) { giu(230, 330); if (e.cd <= 0 && d < 480) { e.st = 1; e.tm = 1.6; e.vx = e.vy = 0; } }
      else if (e.tm <= 0) { e.st = 0; e.cd = 8; S.events.push({ k: 'goihon', x: e.x, y: e.y }); for (let i = 0; i < HON && S.enemies.length < MAX_ENEMIES; i++) { const a = i / HON * TAU; spawn(S, 'tot', e.x + Math.cos(a) * 70, e.y + Math.sin(a) * 70); } }
    }
  }
  function stepEnemy(S, e) {
    const boss = e.type === 'boss', p = nearest(S, e.x, e.y), nham = !boss && e.dn && e.dnT > S.t ? e.dn : p, dx = nham.x - e.x, dy = nham.y - e.y, d = Math.hypot(dx, dy) || 1; // dn: bị khiêu khích (Mạnh Hoạch) hoặc ly gián (Giả Hủ) nên nhắm chỗ khác
    e.flash -= DT; e.x += e.kx * DT; e.y += e.ky * DT; e.kx *= 0.86; e.ky *= 0.86;
    if (e.burn > 0) { e.burn -= DT; if ((e.nhip = (e.nhip || 0) + DT) >= 0.5) { e.nhip = 0; hurt(S, e.burnP, e, 5 * (e.tang || 1), e.x, e.y, { quiet: true }); if (e.dead) return; } if (e.burn <= 0) e.tang = 0; }
    if (e.hieu) { ngamDan(S, e); if (e.dead) return; }
    if (e.stun > 0) { e.stun -= DT; return; } // choáng: đứng im, không gây sát thương
    let k = 1; if (e.hang > 0) { e.hang -= DT; k = NHIP; } if (e.slow > 0) { e.slow -= DT; k *= 1 - e.slowBy * (boss ? 0.4 : 1); }
    if (e.burn > 0 && e.burnP && e.burnP.B.burn) k *= boss ? 0.84 : 0.6; else if (e.burn > 0 && e.burnP && e.burnP.B.chay) k *= boss ? 0.92 : 0.8; // lửa Chu Du làm chậm
    if (p.B.charm && d < 210) k *= 1 - p.B.charm * (boss ? 0.4 : 1);
    e.tm -= DT; e.cd -= DT;
    if (e.type === 'tot') { e.vx = dx / d * e.sp; e.vy = dy / d * e.sp; }
    else if (e.type === 'ma') { // kỵ binh: phi một đoạn rồi khựng lại quay đầu
      if (e.tm <= 0) { if (e.st) { e.st = 0; e.tm = 0.4; e.vx = e.vy = 0; e.ax = null; } else { const xa = S.gd >= 2, a = Math.atan2(dy, dx) + (S.rnd() - 0.5) * (xa ? 0.35 : 0.7), v = e.sp * (xa ? 2.7 : 2.3); e.st = 1; e.tm = xa ? 0.7 : 0.55; e.vx = Math.cos(a) * v; e.vy = Math.sin(a) * v; } }
    } else if (e.type === 'cung') { // cung thủ: giữ khoảng cách rồi bắn
      const go = d > 270 ? 1 : d < 190 ? -0.8 : 0, ba = S.gd >= 4 || S.gd && (e.id >> 1) % 2;
      if (e.st === 1) { e.vx = e.vy = 0; if (e.tm <= 0) { e.st = 2; e.cd = 1.8; const n = Math.hypot(e.ax, e.ay) < 0.75 ? 1 : 0; for (let i = -n; i <= n; i++) arrow(S, e.x, e.y, Math.atan2(e.ay, e.ax) + i * XOE, 190, 2.6); } }
      else { e.vx = dx / d * e.sp * go; e.vy = dy / d * e.sp * go; e.st = go ? 0 : 2; if (e.cd <= 0 && d < 340 + 20 * Math.min(4, S.gd) && denLuot(S, e.id % 2) && !quaTen(S)) giuong(e, dx, dy, d, ba ? 0.5 : 1); }
    } else if (e.type === 'xe') { // lực sĩ: dừng ngắm rồi lao
      if (e.st === 0) { e.vx = dx / d * e.sp; e.vy = dy / d * e.sp; if (e.cd <= 0 && d < 260) { e.st = 1; e.tm = 0.65; e.vx = e.vy = 0; e.ax = dx / d; e.ay = dy / d; } }
      else if (e.tm <= 0) { if (e.st === 1) { e.st = 2; e.tm = 0.7; e.vx = e.ax * 400; e.vy = e.ay * 400; } else { e.st = 0; e.cd = 3; } }
    } else if (boss) trumDi(S, e, p, dx, dy, d, k); else { if (quaiMoi(S, e, nham, dx / d, dy / d, d)) return; }
    e.x += e.vx * k * DT; e.y += e.vy * k * DT;
    if (d > S.spawnR * 1.7 && !boss && !e.bc) { const a = S.rnd() * TAU; e.x = p.x + Math.cos(a) * S.spawnR; e.y = p.y + Math.sin(a) * S.spawnR; }
    if ((nham === p ? d : dist(e, p)) < e.r + p.r - 3 && !(e.loan > S.t) && !(e.banT > S.t)) hitPlayer(S, p, e.dmg * sucDich(e, S.t));
  }
  function separate(S) {
    for (const e of S.enemies) {
      if (e.dead || e.type === 'boss' || e.type === 'voi' || ((e.type === 'xe' || e.type === 'hoanguu' || e.type === 'thichkhach') && e.st === 2)) continue;
      const cx = Math.floor(e.x / CELL), cy = Math.floor(e.y / CELL);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const a = S.grid.get(key(cx + i, cy + j)); if (!a) continue;
        for (const o of a) {
          if (o.id <= e.id || o.dead || o.type === 'boss' || o.type === 'voi') continue;
          const dx = o.x - e.x, dy = o.y - e.y, m = e.r + o.r, d2 = dx * dx + dy * dy;
          if (d2 < m * m && d2 > 0.01) { const d = Math.sqrt(d2), f = (m - d) * 0.2 / d; e.x -= dx * f; e.y -= dy * f; o.x += dx * f; o.y += dy * f; }
        }
      }
    }
  }
  function director(S) {
    const m = Math.min(8, S.t / 60);
    S.spawnAcc += DT * (S.boss && !S.boss.dead ? 2.5 : 1.3 + m * 2.4) * ramp(S, S.D.n) * S.crowd;
    while (S.spawnAcc >= 1) {
      S.spawnAcc--; if (S.enemies.length >= MAX_ENEMIES) continue;
      const k = chonQuai(S), bay = DOI[k][3]; if (!bay) { spawn(S, k); continue; }
      S.spawnAcc -= bay * 0.6 - 1; const c = spawn(S, k); for (let i = 1; i < bay; i++) spawn(S, k, c.x + (S.rnd() - 0.5) * 90, c.y + (S.rnd() - 0.5) * 90); // cả bầy ra một chỗ
    }
    if (S.t >= (S.tinhAt || 100) && (S.D.endless || S.t < BOSS_TIME - 15)) { // quái tinh nhuệ
      const dau = !S.tinhAt; S.tinhAt = S.t + TINH_GAP; let k = chonQuai(S); if (!TINH[k]) k = 'tot'; spawn(S, k, null, null, true); S.events.push({ k: 'tinh', m: k, dau });
    }
    if (S.t >= S.firstBox) { S.firstBox = 1e9; const q = S.live[0] || S.p, a = S.rnd() * TAU; drop(S, { x: q.x + Math.cos(a) * 240, y: q.y + Math.sin(a) * 240, v: 0, box: 1 }); S.events.push({ k: 'boxhint' }); } // rương đầu tiên luôn có, để ai cũng biết
    if (S.waves.length && S.t >= S.waves[0]) { // vòng vây
      S.waves.shift(); if (S.D.endless && !S.waves.length) S.waves.push(S.t + 60); const n = Math.round((26 + m * 8) * Math.sqrt(ramp(S, S.D.n))); // vòng vây tăng chậm hơn, không thì trận 5 chết ngay phút đầu
      const k = S.live.length > 1 ? 0.7 : 1; // nhiều người: mỗi người một vòng vây nhỏ hơn
      const v = S.t > 170 ? S.rnd() : 1, loai = v < 0.25 ? 'soi' : v < 0.45 ? 'thuan' : 'tot', it = loai === 'soi' ? 0.8 : loai === 'thuan' ? 0.5 : 1; // vòng vây về sau có khi là bầy sói hoặc tường khiên
      for (const q of S.live) for (let i = 0; i < n * k * it && S.enemies.length < MAX_ENEMIES + 60; i++) { const a = i / (n * k * it) * TAU; spawn(S, loai, q.x + Math.cos(a) * 430, q.y + Math.sin(a) * 430); }
      S.events.push({ k: 'wave' });
    }
    if ((!S.boss || S.boss.dead) && S.t >= S.bossAt) { S.bossSpawned = true; if (S.D.endless) S.lord = trumKe(S); S.boss = spawn(S, 'boss'); S.boss.cd = 2.5; S.boss.lord = S.lord; S.events.push({ k: 'boss', lord: S.lord }); }
  }

  // ---- chọn thẻ: lên cấp (box = 0) hoặc mở rương (box = 1..3, mỗi thẻ cộng tới 1..3 cấp) ----
  const somGhep = p => p.B.early || (p.B.ghepSom && !Object.values(p.weapons).some(w => w.evo) ? 1 : 0); // được chia từ Hoàng Nguyệt Anh: chỉ sớm cho kỹ năng đầu tiên
  const canEvolve = (p, k) => { const w = p.weapons[k]; return !!w && !w.evo && w.lv >= WEAPONS[k].max - somGhep(p) && pas(p, EVOS[k].need) > 0; };
  // Tối đa MAX_O ô, tính chung kỹ năng và bổ trợ. Ghép xong thì bổ trợ nhập vào bản tiến hóa: vẫn còn tác dụng ở cấp lúc ghép, không chiếm ô, và vẫn mời nâng cấp như thường.
  // Bậc Tối thượng: chỉ tuyệt kỹ của chính mình, đã tiến hóa và đủ hai chỉ số tiềm năng
  const rieng = p => CHARS[p.char].w, canTT = (p, k) => { const w = p.weapons[k]; return k === rieng(p) && !!w && !!w.evo && !w.tt && Object.entries(TT[k].can).every(([a, v]) => p.tn[a] >= v); };
  // Chỉ số sẽ được cộng lần tới: cái người chơi vừa bấm chọn; không bấm thì đủ chỉ số chính của Tối thượng, rồi chỉ số phụ, sau đó dồn vào Sinh khí vì về cuối địch đánh đau lên rất nhanh
  function goiY(p) { if (p.tuChon) return p.tuChon; const C = TT[rieng(p)].can, [m, q] = Object.keys(C); return p.tn[m] < C[m] ? m : p.tn[q] < C[q] ? q : 'sinh'; }
  function congDiem(p, a) {
    const g = goiY(p), C = TT[rieng(p)].can; if (typeof a === 'string' && Object.hasOwn(CHISO, a) && a !== g) p.tuChon = a; else a = g;
    const cu = p.tn[a]; p.tn[a] += DIEM; if (cu < C[a] && p.tn[a] >= C[a]) p.tuChon = ''; // vừa đủ mức cần thì quay về tự chọn
    if (a === 'sinh') tangMau(p, DIEM * CHISO.sinh.mau, 0);
  }
  const merged = (p, k) => Object.keys(p.weapons).some(w => p.weapons[w].evo && EVOS[w].need === k);
  const slots = p => Object.keys(p.weapons).length + Object.keys(p.passives).filter(k => !merged(p, k)).length;
  const oMax = p => MAX_O + (p.o || 0); // p.o: số ô được thêm, mỗi trùm hạ được 1 ô (chỉ trận vô hạn, xem hurt)
  // Thẻ kỹ năng mới lấy từ tuyệt kỹ của mọi tướng nên mỗi thẻ có trọng số nhỏ; thứ ghép được với bổ trợ đang có thì dễ gặp hơn.
  function offer(S, p, box) {
    const add = box ? BOXES[box].add : 1, pool = [], free = oMax(p) - slots(p), want = 3 + (p.B.cards || 0) + (p.B.theCo && S.rnd() < p.B.theCo ? 1 : 0), raw = Object.keys(p.weapons).filter(w => !p.weapons[w].evo);
    // còn đúng một ô mà chưa cặp nào ghép được: chỉ mời thứ ghép được với đồ đang có, để không bao giờ kẹt đầy ô mà không ghép được
    const last = free === 1 && raw.length && !raw.some(w => pas(p, EVOS[w].need)), fits = k => WEAPONS[k] ? pas(p, EVOS[k].need) > 0 : raw.some(w => EVOS[w].need === k), room = k => free > 0 && (!last || fits(k));
    const cua = rieng(p), helps = k => Object.keys(p.weapons).some(w => EVOS[w].need === k && !p.weapons[w].evo); // trợ lực để tiến hóa thì dễ gặp hơn
    for (const k in WEAPONS) { const w = p.weapons[k], lv = w ? w.lv : 0; if (lv < WEAPONS[k].max && !(w && w.evo) && (lv || room(k))) pool.push({ kind: 'w', k, from: lv, lv: Math.min(WEAPONS[k].max, lv + add), w: lv ? (k === cua ? 5.5 : 3.2) : pas(p, EVOS[k].need) ? 0.45 : 0.18 }); } // tuyệt kỹ của chính mình dễ gặp nhất, để kịp lên Tối thượng
    for (const k in PASSIVES) { const lv = pas(p, k); if (lv < PASSIVES[k].max && (lv || room(k))) pool.push({ kind: 'p', k, from: lv, lv: Math.min(PASSIVES[k].max, lv + add), w: (lv ? 0.9 : 0.45) * (lv || !helps(k) ? 1 : EVOS[cua].need === k ? 8 : 5) }); } // bổ trợ còn thiếu để ghép: dễ gặp gấp 5, cho tuyệt kỹ của mình thì gấp 8. Đã nhập vào bản tiến hóa thì vẫn nâng tiếp được và dễ gặp như bổ trợ thường
    const out = []; if (canTT(p, cua)) out.push({ kind: 'tt', k: cua, from: 0, lv: 0 });
    for (const k in EVOS) if (canEvolve(p, k) && out.length < want) out.push({ kind: 'evo', k, from: 0, lv: 0 });
    // kỹ năng đã cấp 4 trở lên mà thiếu bổ trợ để ghép: chắc chắn mời một thẻ bổ trợ đó
    const thieu = Object.keys(p.weapons).filter(w => p.weapons[w].lv >= 4 && !p.weapons[w].evo && !pas(p, EVOS[w].need)).map(w => EVOS[w].need), gi = pool.findIndex(c => c.kind === 'p' && thieu.includes(c.k)); if (gi >= 0 && out.length < want) out.push(pool.splice(gi, 1)[0]);
    while (out.length < want && pool.length) {
      let r = S.rnd() * pool.reduce((a, c) => a + c.w, 0), i = 0; while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
      out.push(pool.splice(i, 1)[0]);
    }
    if (!out.length && S.D.endless && !box) out.push({ kind: 'tn', k: 'tn', from: 0, lv: 0 }); // vô hạn, mọi thứ đã tối đa: vẫn cho tự chọn chỉ số để cộng điểm
    if (!out.length && S.D.endless) { p.choices = []; p.power += box ? 0.02 * box : 0.03; if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * DU); S.events.push({ k: 'up', p: p.id }); return; } // rương thì không có điểm để cộng: tự mạnh thêm, khỏi dừng trận
    if (!out.length) out.push({ kind: 'heal', k: 'heal', from: 0, lv: 0 });
    p.choices = out; p.box = box || 0; S.events.push({ k: 'level', p: p.id });
  }
  function reroll(S, pid) { const p = S.players[pid || 0]; if (!dangDanh(S) || !p.choices.length || p.choices[0].kind === 'tn' || p.rerolls <= 0) return false; p.rerolls--; offer(S, p, p.box); return true; }
  // Cấp dư của rương: thẻ đã chọn dùng không hết thì từng cấp chuyển sang món đang có (không mở món mới), ưu tiên tuyệt kỹ của mình, bổ trợ để ghép, rồi món gần đầy nhất. Mọi món đều đầy thì mỗi cấp hồi DU máu tối đa.
  function capDu(p, c) { // trả về { nang: [{ kind, k, from, lv }], hoi: phần máu tối đa được hồi }; view.js dùng chung để ghi sẵn trên thẻ
    let n = p.box ? BOXES[p.box].add - (c.kind === 'w' || c.kind === 'p' ? c.lv - c.from : 1) : 0; const nang = [], L = []; if (n <= 0) return { nang, hoi: 0 };
    const evo = k => !!(p.weapons[k] && p.weapons[k].evo) || (c.kind === 'evo' && c.k === k), W = Object.keys(p.weapons); if (c.kind === 'w' && !p.weapons[c.k]) W.push(c.k);
    for (const k of W) if (!evo(k)) L.push({ kind: 'w', k, from: c.kind === 'w' && c.k === k ? c.lv : p.weapons[k].lv, max: WEAPONS[k].max, uu: k === rieng(p) ? 0 : 2 });
    const P = Object.keys(p.passives); if (c.kind === 'p' && !p.passives[c.k]) P.push(c.k);
    for (const k of P) L.push({ kind: 'p', k, from: c.kind === 'p' && c.k === k ? c.lv : p.passives[k], max: PASSIVES[k].max, uu: W.some(w => !evo(w) && EVOS[w].need === k) ? 1 : W.some(w => EVOS[w].need === k) ? 3 : 2 });
    for (const m of L) m.lv = m.from;
    for (; n > 0; n--) { const m = L.filter(o => o.lv < o.max).sort((x, y) => x.uu - y.uu || (x.max - x.lv) - (y.max - y.lv))[0]; if (!m) break; m.lv++; if (!nang.includes(m)) nang.push(m); }
    return { nang, hoi: n * DU };
  }
  function nangBT(p, k, lv) { const n = lv - pas(p, k); p.passives[k] = lv; if (k === 'mau') tangMau(p, 0, MAU_BT * n); }
  function choose(S, i, pid, a) { // a: chỉ số muốn cộng điểm (mã trong CHISO), bỏ trống thì theo goiY
    const p = S.players[pid || 0], c = p.choices[i]; if (!dangDanh(S) || !c) return false; if (!p.box) congDiem(p, a);
    const du = capDu(p, c); // tính trước khi áp thẻ, đúng như đã ghi trên thẻ
    if (c.kind === 'w') { if (p.weapons[c.k]) p.weapons[c.k].lv = c.lv; else p.weapons[c.k] = { lv: c.lv, cd: 0.3 }; }
    else if (c.kind === 'evo') { const w = p.weapons[c.k]; w.evo = true; w.lv = WEAPONS[c.k].max; w.cd = 0.3; S.events.push({ k: 'evolve', p: p.id, w: c.k }); }
    else if (c.kind === 'tt') { const w = p.weapons[c.k]; w.tt = true; w.cd = 0.3; S.events.push({ k: 'toithuong', p: p.id, w: c.k }); }
    else if (c.kind === 'p') nangBT(p, c.k, c.lv);
    else if (c.kind === 'tn') { p.power += 0.03; if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * DU); S.events.push({ k: 'up', p: p.id }); }
    else if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * NGHI);
    for (const m of du.nang) if (m.kind === 'w') p.weapons[m.k].lv = m.lv; else nangBT(p, m.k, m.lv);
    if (du.hoi && !p.dead) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * du.hoi);
    p.choices = []; p.inv = Math.max(p.inv, S.players.length > 1 ? 1.2 : 0.6); while (p.cho.length && !p.choices.length) offer(S, p, p.cho.shift()); if (p.bu && !p.choices.length) { p.bu = false; khoNhom(S); } resume(S); return true;
  }
  const xongBT = (p, k) => pas(p, k) >= PASSIVES[k].max || (pas(p, k) > 0 && merged(p, k));
  const TEN_TK = ['Sát thương', 'Sát thương trùm', 'Quái hạ', 'Nam châm', 'Nằm xuống', 'Sát thương chịu', 'Cứu đồng đội'], soGon = v => { const [c, d] = v >= 1e9 ? [1e9, ' tỷ'] : v >= 1e6 ? [1e6, ' tr'] : v >= 1e4 ? [1e3, 'k'] : [1, '']; const x = v / c; return (d && x < 100 ? Math.round(x * 10) / 10 : Math.round(x)).toLocaleString('vi-VN') + d; }; // 12.345.678 -> 12,3 tr
  const tkDay = t => ['st', 'tr', 'ha', 'nc', 'ng', 'ch', 'cu'].map(k => Math.max(0, Math.min(1e15, Math.round(t[k]) || 0))); // thống kê dạng dãy, để gửi và lưu
  function xetM(S) { for (const p of S.live) if (p.vm && !p.hm && !p.dead && p.tn[GOI.a[0]] >= GOI.a[1] && GOI.b.every(k => xongBT(p, k)) && S.bosses - (p.tv || 0) >= GOI.e && !p.tk.ng && !p.revived && (p.weapons[rieng(p)] || {}).tt) { p.hm = true; p.hp = p.maxHp; S.events.push({ k: 'hm', p: p.id, x: p.x, y: p.y }); } }
  const dangDanh = S => S.mode === 'play' || S.mode === 'levelup' || S.mode === 'guc';
  // Trận chỉ dừng khi MỌI người còn đứng đều đang chọn thẻ; một người chọn xong là chạy tiếp, ai chưa chọn thì đứng yên và không bị thương (step)
  function xetDung(S) { if (!dangDanh(S)) return; const L = S.players.filter(q => !q.gone && !q.dead); if (S.mode === 'guc' && !L.length) return; S.mode = L.length && L.every(q => q.choices.length) ? 'levelup' : 'play'; }
  function resume(S) { const cu = S.mode; xetDung(S); if (cu === 'levelup' && S.mode === 'play') checkLevel(S); }
  function checkLevel(S) {
    const p = S.p; if (S.mode !== 'play') return; let box = 0;
    if (S.t > 1) { let co = 0; for (const q of S.live) if (q.tiep && !q.choices.length) { q.tiep = false; co = 1; S.opened[2]++; offer(S, q, 2); } if (co) return xetDung(S); } // rương tiếp tế: chỉ người mua được mở
    if (S.boxes.length) box = S.boxes.shift(); else if (p.xp >= p.next && S.t - S.lvAt >= LV_GAP) { S.lvAt = S.t; p.xp -= p.next; p.level++; p.next = need(S, p.level); for (const q of S.live) if (q.B.lvheal) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * q.B.lvheal); } else return;
    for (const q of S.players) if (!q.gone && !q.choices.length) offer(S, q, box); else if ((!q.gone || q.vang) && q.cho.length < 20) q.cho.push(box); // đang chọn dở thì xếp hàng lượt sau
    xetDung(S);
  }
  // vang: rớt mạng, có thể nối lại. Giữ lượt chọn thẻ đang dở và xếp hàng các lượt mới cho tới khi quay lại
  function leave(S, pid, vang) { const p = S.players[pid]; if (!p || p.gone) return; p.gone = true; p.vang = !!vang; p.vangLuc = S.t; if (!vang) p.cho = []; else if (p.choices.length) p.cho.unshift(p.box); p.choices = []; S.live = S.live.filter(q => q !== p); khoNhom(S); checkOver(S); resume(S); }

  function back(S, pid) { // nối lại: đứng cạnh đồng đội, ba giây đầu không bị thương, nhận đủ lượt chọn thẻ đã lỡ
    const p = S.players[pid]; if (!p || !p.vang || !dangDanh(S)) return false; const q = S.live.find(o => o !== p); p.gone = p.vang = false; p.ix = p.iy = 0; p.inv = Math.max(p.inv, 3); if (q && !p.dead) { p.x = q.x + 45; p.y = q.y; } khoNhom(S);
    while (p.cho.length && !p.choices.length) offer(S, p, p.cho.shift()); xetDung(S); return true;
  }

  const buocDuyen = KD.tao({ query, hurt, zap, within, pickOne, shoot, dist });
  const buocBC = root.BienCo.tao({ spawn, drop, hurt, hoiDoi });
  // một người: step(S, ix, iy). Chơi nhóm: đặt ix, iy cho từng players[i] rồi gọi step(S)
  function step(S, ix, iy) {
    if (S.mode === 'guc') return demNga(S); if (S.mode !== 'play') return;
    if (ix !== undefined) { S.p.ix = ix; S.p.iy = iy; }
    S.t += DT; S.later = []; const live = S.live = S.players.filter(p => !p.dead && !p.gone); if (S.players.length > 1 && S.players.some(p => p.vang && p.gone && S.t - (p.vangLuc || 0) >= GIU_CHO && S.t - DT - (p.vangLuc || 0) < GIU_CHO)) khoNhom(S); // có người rớt mạng vừa quá hạn giữ chỗ
    for (const p of live) {
      if (p.choices.length) { p.ix = p.iy = 0; p.inv = Math.max(p.inv, 0.2); } // chơi nhóm: đang chọn thẻ
      const l = Math.hypot(p.ix, p.iy), B = p.B; p.inv -= DT; p.shoutCd -= DT; p.vot -= DT; p.vuong = Math.max(0, (p.vuong || 0) - DT); p.moving = l > 0.1;
      if (p.moving) { const n = Math.max(1, l), sp = speed(p); p.x += p.ix / n * sp * DT; p.y += p.iy / n * sp * DT; p.fx = p.ix / l; p.fy = p.iy / l; }
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * hoiMau(p) / 100 * DT);
      if (B.flow) p.da = p.moving ? Math.min(4, p.da + DT) : Math.max(0, p.da - DT * 4);
      if (B.farm && p.vu < FARM_MAX && S.t >= (p.vu + 1) * 60) { p.vu++; tangMau(p, B.farm, 0); }
      if (B.share) for (const q of live) if (q !== p && dist(q, p) < 220) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * B.share / 100 * DT);
    }
    { let v = 0; for (const p of live) v = Math.max(v, p.B.khuc || 0); for (const p of live) { p.khuc = v; if (p.bienCon > 0) p.bienCon -= DT; } } // khúc nhạc của Chân Cơ: cả đội ra đòn nhanh hơn
    xetM(S); director(S); buocBC(S); donQuai(S); rebuild(S);
    for (const p of live) if (p.B.huc && p.moving && (p.hucCd -= DT) <= 0) { let n = 0; query(S, p.x + p.fx * 30, p.y + p.fy * 30, 62, () => n++); if (n) { p.hucCd = p.B.huc; nova(S, p, 85, 1); S.later.push([p, p.x + p.fx * 30, p.y + p.fy * 30, 85, 30 * (1 + S.t / 60 * 0.5), { push: 2.4, stun: 0.5 }]); } } // Xích Thố húc
    buocDuyen(S);
    for (const e of S.enemies) if (!e.dead) stepEnemy(S, e);
    separate(S); rebuild(S);
    for (const p of live) {
      if (p.dead || p.choices.length) continue; const B = p.B; if (B.crowd || B.dam) { p.vay = 0; query(S, p.x, p.y, 150, () => p.vay++); }
      for (const k in p.weapons) { const w = p.weapons[k]; w.cd -= DT; if (w.cd <= 0) { const s = B.moreCo && S.rnd() < B.moreCo ? them1(stat(p, k)) : stat(p, k), n = p.dem || 0; if (B.cuu && n % B.cuu === B.cuu - 1 || B.cuuN && n % B.cuuN === B.cuuN - 1) s.dmg *= 2.5; if (FIRE[k](S, p, s, w.evo ? (w.tt ? 2 : 1) : 0)) { p.dem = n + 1; w.cd = cooldown(p, k); } else w.cd = 0.2; } }
      if (B.setN && (p.cSet = (p.cSet || 0) - DT) <= 0) { p.cSet = B.setN; giangSet(S, p); } if (B.tenN && (p.cTen = (p.cTen || 0) - DT) <= 0) { p.cTen = B.tenN; loanTen(S, p); } // được chia từ Trương Giác, Viên Thiệu
      if (!B.storm && !B.volley) continue;
      p.extra -= DT; if (p.extra > 0) continue; p.extra = B.storm || B.volley;
      if (B.storm) giangSet(S, p); else loanTen(S, p);
    }
    if (S.hen.length) { for (const h of S.hen) if ((h.t -= DT) <= 0 && !h.p.dead && !h.p.gone) h.f(); S.hen = S.hen.filter(h => h.t > 0); } // đòn hẹn giờ của chiêu Tối thượng
    stepShots(S);
    for (let i = 0; i < S.later.length && i < 40; i++) { const [p, x, y, r, dmg, o] = S.later[i]; blast(S, p, x, y, r, dmg, o); } // nổ phụ để cuối bước, tránh gọi lồng nhau
    for (const s of S.eshots) { if (s.cho > 0) { s.cho -= DT; continue; } if (s.w) { const c = Math.cos(s.w * DT), n = Math.sin(s.w * DT), vx = s.vx; s.vx = vx * c - s.vy * n; s.vy = vx * n + s.vy * c; } if (s.ve > 0 && (s.ve -= DT) <= 0) { s.vx = -s.vx; s.vy = -s.vy; } s.x += s.vx * DT; s.y += s.vy * DT; s.life -= DT; for (const p of live) if (s.life > 0 && dist(s, p) < s.r + p.r - 3) { hitPlayer(S, p, 12 * ramp(S, S.D.dmg) * S.pain * grow(S)); s.life = 0; } }
    S.eshots = S.eshots.filter(s => s.life > 0); if (S.vung.length) buocVung(S);
    for (const g of S.gems) {
      const p = g.ve && !g.ve.dead && !g.ve.gone ? g.ve : nearest(S, g.x, g.y), dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1;
      if (d < 75 * (1 + 0.35 * pas(p, 'luong') + (p.B.hut || 0))) g.pull = Math.max(g.pull, 180);
      if (g.pull) { g.pull += 900 * DT; const m = Math.min(d, g.pull * DT); g.x += dx / d * m; g.y += dy / d * m; }
      if (d >= 18) continue; g.done = true;
      if (g.nam) { p.tk.nc++; hutHet(S, p); } else if (g.box) openBox(S, p, g);
      else if (g.coin) { const v = gain(S, g.coin, p); S.events.push({ k: 'coin', p: p.id, x: p.x, y: p.y - 50, v }); }
      else { if (g.heal) hoiDoi(S, BINH); else S.p.xp += g.v * (1 + (p.B.wise || 0)); if (!g.heal && !(p.tGem > S.t)) { p.tGem = S.t + 0.04; S.events.push({ k: 'gem', p: p.id }); } } // hút cả trăm viên một lúc thì cũng chỉ kêu vài tiếng
    }
    S.gems = S.gems.filter(g => !g.done); S.enemies = S.enemies.filter(e => !e.dead);
    for (const p of S.players) if (p.dead && !p.gone) { // đồng đội đứng cạnh 3 giây thì được cứu dậy
      p.rev = Math.max(0, p.rev + (S.players.some(q => !q.dead && !q.gone && dist(q, p) < 75) ? DT / 3 : -DT / 6));
      if (p.rev >= 1) { for (const q of S.players) if (!q.dead && !q.gone && dist(q, p) < 75) q.tk.cu++; /* ai đứng cạnh lúc dậy đều được tính một lần cứu */ p.dead = false; p.rev = 0; p.hp = p.maxHp / 2; p.inv = 2; S.events.push({ k: 'revive', p: p.id, x: p.x, y: p.y }); }
    }
    if (S.hoi && S.mode === 'play') demNga(S); checkLevel(S);
  }
  root.Sim = { XOE, TRAN_TEN, tranTen, HS_CHO, luotHS, cachVung, QN, locQN, DT, CELL, BOSS_TIME, CHARS, SIDES, HANH, HE, HIEU, NGAM, boDo, boHon, boRieng, PHE_HANH, hanhCua, heSo, hanhTran, WEAPONS, EVOS, TT, CHISO, DIEM, goiY, canTT, rieng, PASSIVES, BOXES, ENEMIES, DIFFS, SHOP, MAX_O, oMax, slots, chiSo, capDu, merged, isChar, create, TEN_TK, soGon, tkDay, dongTran, moTran, step, choose, reroll, leave, back, them, speed, stat, spawn, TRUM, CHIEU, GDT, LUOT, MOC, DOI, SOM, PHE_QUAN, TINH, TINH_GAP, TO, CHAN, NHIP, MUON, GOI, GIAM, giamPt, tongBT, BINH, NGHI, DU, HOI_MAX, HUT_MAX, DAU_CHAM, MAX_SAN, locSan, somGhep, chiaBuff, nhanDuyen, NGUA: KD.NGUA, DUYEN: KD.DUYEN, TEN_KIEU: KD.TEN_KIEU, isNgua: KD.isNgua, coDuyen: KD.co, thieuDuyen: KD.thieu };
})(typeof window !== 'undefined' ? window : globalThis);
