// Trang bị rơi từ trùm. Bốn ô: vũ khí, giáp, mũ, bảo vật. Ba bậc: trắng (1 dòng), xanh (2 dòng), hoàng kim (báu vật riêng của từng tướng, chỉ rơi khi hạ đúng tướng đó).
// Trùng món đã có thì món đó lên một bậc rèn (+20% chỉ số, tối đa +5); đủ +5 rồi thì đồ trắng, xanh đổi thành vàng, báu vật đổi thành Huyền Thiết. Báu vật nâng tiếp +6 đến +10 bằng vàng và Huyền Thiết (NANG). Mã món: 't:vk:dmg', 'x:vk:dmg.crit', 'h:lubo'; gửi qua mạng thêm bậc rèn: 'h:lubo+2'.
(function (root) {
  'use strict';
  const O = { vk: 'Vũ khí', giap: 'Giáp', mu: 'Mũ', bao: 'Bảo vật' }, BAC = { t: 'Trắng', x: 'Xanh', h: 'Hoàng kim' }, MAX = 5, TRAN = 10, REN = 0.2, REN2 = 0.05, CHU = 1.5, BAN = { t: 40, x: 90, h: 250 };
  // một dòng chỉ số: [câu, cách viết số]
  const pt = v => (Math.round(v * 1000) / 10).toLocaleString('vi-VN') + '%', so = v => (Math.round(v * 100) / 100).toLocaleString('vi-VN');
  const GIAP = 0.05; // mỗi điểm armor giảm 5% sát thương, cộng dồn kiểu nhân
  const DONG = { dmg: ['Sát thương', pt], crit: ['Tỉ lệ chí mạng', pt], haste: ['Tốc độ ra đòn', pt], hp: ['Máu tối đa', v => so(v) + '%'], armor: ['Giảm sát thương trúng người', v => pt(1 - Math.pow(1 - GIAP, v))], dodge: ['Né đòn', pt], wise: ['Kinh nghiệm', pt], regen: ['Máu tối đa hồi mỗi giây', v => so(v) + '%'], area: ['Tầm và cỡ chiêu', pt], greed: ['Vàng', pt], pace: ['Tốc độ chạy', pt], loot: ['Rương rơi', pt], far: ['Sát thương lên quân ở xa', pt], rage: ['Sát thương khi cạn máu, tối đa', pt], thorn: ['Phản đòn theo máu tối đa', v => so(v) + '%'], leech: ['Máu tối đa hồi khi hạ đủ 12 quân', v => so(v) + '%'], patient: ['Sát thương thêm mỗi phút', pt], muu: ['Sát thương lên quân bị chậm, choáng (trùm: một nửa)', pt], boom: ['Cơ hội quân ngã phát nổ', pt], charm: ['Làm chậm quân ở gần', pt], giam: ['Giảm sát thương trúng người', pt], trum: ['Sát thương lên trùm', pt] };
  const CO_BAN = { vk: { dmg: 0.03, crit: 0.02, haste: 0.02 }, giap: { hp: 6, armor: 0.3, dodge: 0.015 }, mu: { wise: 0.03, regen: 0.08, area: 0.025 }, bao: { greed: 0.06, pace: 0.02, loot: 0.08 } };
  const TEN = { 't:vk:dmg': 'Đao Sắt', 't:vk:crit': 'Chủy Thủ', 't:vk:haste': 'Kiếm Nhẹ', 't:giap:hp': 'Áo Bông Dày', 't:giap:armor': 'Giáp Da Trâu', 't:giap:dodge': 'Áo Vải Gọn', 't:mu:wise': 'Khăn Thư Sinh', 't:mu:regen': 'Nón Lá Thuốc', 't:mu:area': 'Mũ Lính Canh', 't:bao:greed': 'Túi Tiền Vải', 't:bao:pace': 'Bùa Đi Đường', 't:bao:loot': 'La Bàn Gỗ',
    'x:vk:dmg.crit': 'Bách Luyện Đao', 'x:vk:dmg.haste': 'Thanh Phong Kiếm', 'x:vk:crit.haste': 'Truy Hồn Kiếm', 'x:giap:hp.armor': 'Minh Quang Giáp', 'x:giap:hp.dodge': 'Liên Hoàn Giáp', 'x:giap:armor.dodge': 'Ngư Lân Giáp', 'x:mu:wise.regen': 'Tiến Hiền Quan', 'x:mu:wise.area': 'Thông Thiên Quan', 'x:mu:regen.area': 'Hổ Văn Khôi', 'x:bao:greed.pace': 'Tụ Bảo Bội', 'x:bao:greed.loot': 'Thông Bảo Bội', 'x:bao:pace.loot': 'Thần Hành Bội' };
  const MON = {}; // mã -> { ma, ten, o, bac, b, chu }
  for (const ma in TEN) { const [bac, o, d] = ma.split(':'), b = {}; for (const k of d.split('.')) b[k] = CO_BAN[o][k] * (bac === 'x' ? 1.5 : 1); MON[ma] = { ma, ten: TEN[ma], o, bac, b }; }
  // báu vật, theo thứ tự các tướng trong CHARS (hình cũng cắt theo thứ tự này)
  const HK = {
    luubi: ['bao', 'Huyết Chiếu Y Đái', { regen: 0.25, wise: 0.06 }], quanvu: ['giap', 'Lục Cẩm Chiến Bào', { armor: 0.7, crit: 0.04 }], truongphi: ['mu', 'Báo Đầu Khôi', { hp: 10, dmg: 0.05 }], trieuvan: ['vk', 'Thanh Công Bảo Kiếm', { crit: 0.05, dodge: 0.03 }],
    gialuong: ['mu', 'Luân Cân Ngọa Long', { haste: 0.05, wise: 0.06 }], macsieu: ['giap', 'Thú Diện Ngân Giáp', { pace: 0.05, armor: 0.55 }], hoangtrung: ['vk', 'Thước Họa Cung', { far: 0.12, crit: 0.03 }], nguydien: ['vk', 'Huyết Ẩm Đao', { leech: 0.7, dmg: 0.05 }],
    nguyetanh: ['bao', 'Thiên Công Đồ Phổ', { haste: 0.05, area: 0.04, wise: 0.03 }], taothao: ['bao', 'Mạnh Đức Tân Thư', { dmg: 0.03, greed: 0.15, wise: 0.06 }], hahaudon: ['mu', 'Bàn Long Khôi', { thorn: 20, armor: 0.5 }], truonglieu: ['vk', 'Câu Liêm Đao', { haste: 0.05, pace: 0.04 }],
    dienvi: ['giap', 'Ác Lai Thiết Giáp', { rage: 0.15, hp: 10 }], huachu: ['giap', 'Hổ Vệ Trọng Giáp', { hp: 18, armor: 0.5 }], tumay: ['mu', 'Trủng Hổ Quan', { patient: 0.03, hp: 8 }], quachgia: ['bao', 'Di Kế Cẩm Thư', { dmg: 0.03, muu: 0.08, wise: 0.05 }],
    tonsach: ['mu', 'Bá Vương Khôi', { area: 0.05, dmg: 0.05 }], tonquyen: ['vk', 'Bạch Hồng Kiếm', { dmg: 0.06, loot: 0.12 }], chudu: ['bao', 'Cố Khúc Dao Cầm', { muu: 0.06, haste: 0.04 }], lucton: ['bao', 'Đại Đô Đốc Ấn', { boom: 0.04, dmg: 0.05 }],
    camninh: ['bao', 'Cẩm Phàm Linh Đang', { haste: 0.03, loot: 0.2, pace: 0.04 }], thuonghuong: ['giap', 'Loan Phụng Giáp', { crit: 0.03, dodge: 0.03 }], lubo: ['mu', 'Tam Xoa Tử Kim Quan', { dmg: 0.07, crit: 0.03 }], dieuthuyen: ['giap', 'Nghê Thường Vũ Y', { charm: 0.08, dodge: 0.03 }],
    dongtrac: ['vk', 'Thất Bảo Đao', { dmg: 0.06, armor: 0.5 }], vienthieu: ['vk', 'Tư Triệu Kiếm', { far: 0.08, dmg: 0.05 }], truonggiac: ['vk', 'Cửu Tiết Trượng', { area: 0.05, haste: 0.04 }], hoada: ['bao', 'Thanh Nang Kim Châm', { regen: 0.3, hp: 10 }],
    tumaviem: ['mu', 'Cửu Lưu Miện', { haste: 0.03, wise: 0.08, greed: 0.12 }], doduc: ['giap', 'Vũ Khố Giáp', { armor: 0.55, dmg: 0.05 }], vuongtuan: ['bao', 'Lâu Thuyền Soái Kỳ', { pace: 0.05, area: 0.04 }], duongho: ['giap', 'Khinh Cừu Bào', { hp: 12, regen: 0.2 }],
    dangngai: ['vk', 'Khai Sơn Phủ', { dmg: 0.06, hp: 8 }], chunghoi: ['vk', 'Lăng Vân Kiếm', { crit: 0.04, haste: 0.04, far: 0.03 }], vanuong: ['mu', 'Phượng Sí Khôi', { dmg: 0.06, dodge: 0.02 }], nguyenco: ['mu', 'Cửu Vĩ Phượng Thoa', { regen: 0.2, wise: 0.07 }],
  };
  for (const c in HK) { const [o, ten, b] = HK[c]; MON['h:' + c] = { ma: 'h:' + c, ten, o, bac: 'h', b, chu: c }; }
  // bộ riêng của một tướng: báu vật ở trên cộng ba món dưới đây (mã 'h:tonsach.vk'), chỉ nhận bằng mã quà. Chỉ có tác dụng khi chính tướng đó mặc; ba món này không tính vào bộ của phe.
  // BR[tướng] = [tên bộ, mốc 2, mốc 3 (kèm hành của mình mạnh gấp đôi), mốc 4, câu tả tk]; tk: tuyệt kỹ của chính mình thêm bấy nhiêu đòn mỗi lượt (stat trong sim.js)
  const RIENG = {
    tonsach: [['vk', 'Phá Trận Thương', { dmg: 0.07, area: 0.03, crit: 0.02 }], ['giap', 'Mãnh Hổ Chiến Giáp', { hp: 16, armor: 0.6, dmg: 0.02 }], ['bao', 'Cam Lộ Ngọc Tỷ', { dmg: 0.04, regen: 0.4 }]],
    tumay: [['vk', 'Hắc Vũ Phiến', { dmg: 0.05, haste: 0.04 }], ['giap', 'Lang Cừu Bào', { hp: 12, dodge: 0.03 }], ['bao', 'Ưng Nhãn Hổ Phù', { patient: 0.02, armor: 0.4 }]],
    dongtrac: [['giap', 'Thao Thiết Hùng Giáp', { hp: 14, armor: 0.4, leech: 0.4 }], ['mu', 'Thao Thiết Ma Khôi', { dmg: 0.05, regen: 0.2 }], ['bao', 'Tửu Trì Kim Đỉnh', { area: 0.05, greed: 0.12 }]],
    chudu: [['vk', 'Phượng Hoàng Cổ Kiếm', { dmg: 0.05, haste: 0.03, muu: 0.03 }], ['giap', 'Bạch Long Chiến Bào', { hp: 15, armor: 0.5, dodge: 0.015 }], ['mu', 'Vũ Linh Kim Quan', { muu: 0.05, regen: 0.2 }]],
    quachgia: [['vk', 'Huyền Băng Ngọc Phiến', { dmg: 0.05, crit: 0.02, muu: 0.03 }], ['giap', 'Tuyết Hồ Cừu', { hp: 14, dodge: 0.025, muu: 0.02 }], ['mu', 'Thanh Vân Luân Cân', { haste: 0.04, regen: 0.2 }]],
  }, BR = {
    tonsach: ['Giang Đông Mãnh Hổ', { area: 0.08, hp: 20 }, { dmg: 0.12, armor: 0.4 }, { haste: 0.08, giam: 0.12, tk: 4 }, 'Bá Vương Thương thêm 4 mũi thương'],
    tumay: ['Trủng Hổ Lang Cố', { crit: 0.03, hp: 10 }, { patient: 0.02 }, { haste: 0.05, giam: 0.03, tk: 2 }, 'Ưng Thị Lang Cố thêm 2 dấu ấn'],
    dongtrac: ['Tây Lương Bạo Chúa', { armor: 0.8, hp: 15 }, { dmg: 0.08, regen: 0.2 }, { haste: 0.05, giam: 0.12, tk: 1 }, 'Tửu Trì Nhục Lâm thêm 1 hũ rượu độc'],
    chudu: ['Xích Bích Đô Đốc', { haste: 0.04, hp: 15 }, { dmg: 0.08 }, { haste: 0.06, giam: 0.08, tk: 3 }, 'Liệt Hỏa Cầm Khúc thêm 3 đốm lửa'],
    quachgia: ['Quỷ Tài Phụng Hiếu', { haste: 0.05, hp: 22 }, { dmg: 0.1 }, { area: 0.05, giam: 0.13, tk: 3 }, 'Thiên Đố Kỳ Mưu thêm 3 bẫy băng'],
  };
  for (const c in RIENG) for (const [o, ten, b] of RIENG[c]) { const ma = 'h:' + c + '.' + o; MON[ma] = { ma, ten, o, bac: 'h', b, chu: c, rieng: true }; }
  // bộ riêng là bí mật: chỉ hiện (trang Trang bị, số đếm, wiki) khi trong kho đã có ít nhất một trong ba món thêm của bộ đó
  const coBo = (kho, c) => !!BR[c] && Object.keys(MON).some(k => MON[k].rieng && MON[k].chu === c && Object.hasOwn(kho || {}, k)), hien = (kho, k) => !MON[k].rieng || coBo(kho, MON[k].chu);
  const cua = c => Object.keys(MON).filter(k => MON[k].chu === c), CHUNG = Object.keys(MON).filter(k => MON[k].bac === 'h' && !MON[k].rieng); // CHUNG: báu vật ai cũng gom được; món của bộ riêng không rơi, không mua được, chỉ nhận bằng mã quà
  // bộ hoàng kim theo phe của chủ báu vật: đủ 2 món được b2, đủ 3 món được thêm b3 và đòn đánh mang thêm hành của phe đó (sim.js, hero), đủ 4 món được thêm b4. Phe nào cũng phải có báu vật ở đủ bốn ô
  const BO = {
    thuc: ['Đào Viên Kết Nghĩa', { dmg: 0.05, hp: 10 }, { dmg: 0.05, armor: 0.4 }, { dmg: 0.05, boom: 0.08 }], nguy: ['Hổ Báo Kỵ', { hp: 12 }, { armor: 0.5 }, { giam: 0.08, trum: 0.08 }], ngo: ['Giang Đông Thủy Sư', { haste: 0.05, hp: 25 }, { giam: 0.08, haste: 0.05, regen: 0.4 }, { dmg: 0.12, haste: 0.05, charm: 0.2 }],
    quan: ['Quần Hùng Cát Cứ', { area: 0.05 }, { regen: 0.25 }, { dmg: 0.08, leech: 2 }], tan: ['Tam Quốc Quy Tấn', { crit: 0.03, hp: 10 }, { crit: 0.03 }, { crit: 0.05, patient: 0.03 }],
  }, HON = ['Tứ Hải Quy Tâm', { dmg: 0.03, haste: 0.02, giam: 0.02 }], // bộ hỗn hợp: đủ 4 báu vật hoàng kim nhưng không đủ 4 món cùng phe; món thêm của bộ riêng không tính. Cộng chồng với mốc 2, 3 của phe. Phải yếu hơn bộ 4 món cùng phe
    viet = (b, tk) => Object.entries(b).map(([k, v]) => k === 'tk' ? tk : DONG[k][0] + (['armor', 'giam'].includes(k) ? ' ' : ' +') + DONG[k][1](v)).join(', ');
  const la = ma => typeof ma === 'string' && Object.hasOwn(MON, ma), tran = m => m.bac === 'h' ? TRAN : MAX, heSo = (m, lv, c) => (1 + REN * Math.min(lv, MAX) + REN2 * Math.max(0, lv - MAX)) * (dungChu(m, c) ? CHU : 1);
  const TI_LE = [[0.06, 0.3], [0.12, 0.38], [0.18, 0.42], [0.24, 0.44], [0.3, 0.45]]; // mỗi trận: [cơ hội hoàng kim, cơ hội xanh], còn lại là trắng
  const GIA = { t: [60, 120, 180, 240, 300], x: [150, 300, 450, 600, 750], h: [500, 1000, 1500, 2000, 2500] }, HUT = 3, MUA = 4000; // MUA: giá một báu vật ngẫu nhiên chưa có. GIA: vàng để rèn lên bậc 1..5. HUT: hạ tướng đang truy nã tới lần thứ mấy thì chắc chắn rơi báu vật
  // nâng báu vật từ +5 lên +6..+10: [vàng, Huyền Thiết, kỷ lục trận 5 phải đạt (giây)]. Huyền Thiết chỉ có từ trùm trận 5 (THIET_TRUM), báu vật trùng khi đã +5 (THIET_TRUNG), rã đồ xanh (1 viên) và mã quà
  const NANG = [[5000, 3, 360], [8000, 5, 420], [12000, 8, 480], [18000, 12, 540], [25000, 17, 600]], THIET_TRUNG = 3, thietTrum = n => n >= 6 ? 2 : n >= 3 ? 1 : 0;
  const nang = (s, ma) => { if (!Object.hasOwn(s.kho, ma) || MON[ma].bac !== 'h' || s.kho[ma] < MAX || s.kho[ma] >= TRAN) return null; const [vang, thiet, xa] = NANG[s.kho[ma] - MAX]; return { vang, thiet, xa, du: s.gold >= vang && s.thiet >= thiet && s.xa >= xa, moc: s.xa >= xa }; };
  const raThiet = (s, ma) => giaBan(s, ma) && MON[ma].bac === 'x' ? 1 : 0;
  // bán đồ trắng và xanh: mỗi lần đã nhặt được món đó tính một lần giá bán, bằng đúng số vàng đổi được khi món đã +5. Báu vật hoàng kim, món khắc tên và món đang mặc thì không bán
  const giaBan = (s, ma) => Object.hasOwn(s.kho, ma) && MON[ma].bac !== 'h' && s.mac[MON[ma].o] !== ma && !(s.khac && s.khac[ma]) ? BAN[MON[ma].bac] * (s.kho[ma] + 1) : 0;
  // THEM: báu vật không thuộc phe nào, không tính vào bộ của phe; để người chơi tự bù chỗ thiếu của tướng mình thích. [ô, tên, chỉ số, tướng hợp]: tướng hợp mặc thì gấp rưỡi như đúng chủ,
  // không ghi tướng thì ai mặc cũng như nhau nên số gốc cao hơn. Mua đúng món bằng vàng (DUC), hoặc trùm nào cũng có thể rơi. Tướng nào cũng có báu vật riêng ở một ô và đúng một món hợp ở mỗi ô còn lại, để mặc được trọn bốn món gấp rưỡi. Hai món hoàng kim cùng ô không được có các dòng chỉ số giống hệt nhau (kiểm trong test-sim.js)
  // Thứ tự là thứ tự hình trong tb6, tb7 (4x4, mỗi tấm 14 món), tb8 (4x4, 16 món, đã hết chỗ); thêm món thì nối vào cuối tấm
  const THEM = [{
    kich: ['vk', 'Họa Long Kích', { dmg: 0.11 }, ['lubo', 'dienvi', 'vanuong']], songkiem: ['vk', 'Thư Hùng Song Kiếm', { haste: 0.07, crit: 0.03, dodge: 0.01 }, ['luubi', 'thuonghuong', 'dieuthuyen']], ythien: ['vk', 'Thiên Tử Kiếm', { dmg: 0.08, trum: 0.1 }, ['taothao', 'tumay', 'tumaviem']], lienno: ['vk', 'Gia Cát Liên Nỗ', { haste: 0.07, far: 0.1 }, ['gialuong', 'nguyetanh', 'lucton']],
    codinh: ['vk', 'Cổ Đĩnh Đao', { dmg: 0.08, leech: 0.5, pace: 0.02 }, ['tonsach', 'camninh', 'vuongtuan']], xamau: ['vk', 'Trượng Bát Xà Mâu', { crit: 0.06, dmg: 0.05 }, ['truongphi', 'macsieu', 'hahaudon']], thanhlong: ['vk', 'Thanh Long Yển Nguyệt Đao', { area: 0.05, dmg: 0.08 }, ['quanvu', 'huachu', 'doduc']], duongnghe: ['giap', 'Đường Nghê Khải', { hp: 15, armor: 0.4, thorn: 12 }, ['dongtrac', 'nguydien', 'vienthieu']],
    huyenquang: ['giap', 'Huyền Quang Trọng Khải', { armor: 1.3 }], bachvan: ['giap', 'Bạch Vân Bào', { dodge: 0.04, pace: 0.04 }, ['trieuvan', 'truonglieu', 'chunghoi']], danggiap: ['giap', 'Đằng Giáp', { giam: 0.05, hp: 8 }], kinhcuc: ['giap', 'Kinh Cức Giáp', { thorn: 30, armor: 0.7 }],
    huyetlong: ['giap', 'Huyết Long Bào', { dmg: 0.05, hp: 14, regen: 0.2 }], hoahoan: ['giap', 'Hỏa Hoán Bào', { boom: 0.08, hp: 18 }],
  }, {
    thattinh: ['mu', 'Thất Tinh Quan', { haste: 0.1, hp: 8 }], batquai: ['mu', 'Bát Quái Cân', { muu: 0.06, haste: 0.03 }, ['chudu', 'truonggiac', 'quachgia']], duocvuong: ['mu', 'Dược Vương Quan', { regen: 0.3, hp: 10 }, ['hoada', 'duongho']], thienlang: ['mu', 'Thiên Lang Khôi', { crit: 0.09, hp: 10 }],
    trigia: ['mu', 'Trí Giả Cân', { wise: 0.12, dmg: 0.07 }], tranquoc: ['mu', 'Trấn Quốc Khôi', { patient: 0.035, hp: 10, armor: 0.2 }], kimung: ['mu', 'Kim Ưng Khôi', { far: 0.1, crit: 0.05 }, ['hoangtrung', 'tonquyen', 'dangngai']], hoathi: ['bao', 'Hòa Thị Bích', { hp: 20, regen: 0.22, giam: 0.015 }],
    hophu: ['bao', 'Điều Binh Hổ Phù', { dmg: 0.12, armor: 0.4 }], thaibinh: ['bao', 'Thái Bình Yếu Thuật', { area: 0.05, haste: 0.05 }], dongiap: ['bao', 'Độn Giáp Thiên Thư', { dodge: 0.03, giam: 0.03 }], truyphong: ['bao', 'Truy Phong Linh', { pace: 0.08, haste: 0.04 }],
    nhiephon: ['bao', 'Nhiếp Hồn Linh', { charm: 0.1, crit: 0.03, hp: 8 }, ['nguyenco']], tubao: ['bao', 'Tụ Bảo Bồn', { greed: 0.25, loot: 0.15, dmg: 0.03 }],
  }, {
    ngoctieu: ['vk', 'Thất Bảo Ngọc Tiêu', { dmg: 0.05, haste: 0.05, regen: 0.15 }, ['quachgia', 'chudu', 'hoada', 'duongho', 'nguyenco']], thuccam: ['giap', 'Thục Cẩm Bào', { hp: 12, haste: 0.04 }, ['gialuong', 'nguyetanh', 'lucton', 'truonggiac', 'vuongtuan']],
    longlan: ['giap', 'Long Lân Hoàng Bào', { hp: 12, armor: 0.4, wise: 0.04 }, ['luubi', 'taothao', 'tonquyen', 'tumaviem', 'nguyenco']], toannghe: ['giap', 'Toan Nghê Xích Giáp', { dmg: 0.05, hp: 12 }, ['truongphi', 'tonsach', 'lubo', 'vanuong']],
    khoatu: ['giap', 'Hộ Tâm Tỏa Giáp', { hp: 10, armor: 0.5, crit: 0.02 }, ['hoangtrung', 'hahaudon', 'camninh', 'dangngai']], hacvu: ['giap', 'Hạc Vũ Cừu', { hp: 12, regen: 0.15, dodge: 0.015 }, ['tumay', 'quachgia', 'chudu', 'hoada']],
    phuonglinh: ['mu', 'Phượng Linh Khôi', { crit: 0.04, haste: 0.03, hp: 8 }, ['trieuvan', 'macsieu', 'truonglieu', 'chunghoi', 'thuonghuong']], hungsu: ['mu', 'Hùng Sư Khôi', { hp: 10, armor: 0.4, dmg: 0.02 }, ['quanvu', 'nguydien', 'dienvi', 'huachu', 'dongtrac']],
    kimtoa: ['mu', 'Kim Tỏa Quan', { dmg: 0.05, armor: 0.4 }, ['luubi', 'taothao', 'camninh', 'vienthieu', 'doduc']], luuly: ['mu', 'Lưu Ly Bảo Quan', { area: 0.03, haste: 0.03, hp: 7 }, ['nguyetanh', 'lucton', 'vuongtuan', 'dieuthuyen']],
    chienthan: ['bao', 'Chiến Thần Lệnh', { dmg: 0.06, hp: 8 }, ['truongphi', 'dienvi', 'tonsach', 'lubo', 'vanuong']], hodau: ['bao', 'Hổ Đầu Ngọc Bội', { crit: 0.04, dodge: 0.02, hp: 8 }, ['trieuvan', 'macsieu', 'truonglieu', 'thuonghuong', 'dieuthuyen']],
    transon: ['bao', 'Trấn Sơn Ấn', { hp: 14, armor: 0.4 }, ['quanvu', 'hahaudon', 'huachu', 'dongtrac', 'duongho']], tienho: ['bao', 'Phá Quân Tiễn Hồ', { far: 0.08, dmg: 0.04 }, ['hoangtrung', 'tonquyen', 'vienthieu', 'doduc']],
    thienco: ['bao', 'Thiên Cơ Bàn', { haste: 0.04, dmg: 0.04 }, ['gialuong', 'tumay', 'truonggiac', 'tumaviem']], phiho: ['bao', 'Phi Hổ Chiến Kỳ', { dmg: 0.05, crit: 0.03 }, ['nguydien', 'dangngai', 'chunghoi']],
  }], DUC = 6000;
  THEM.forEach(T => { for (const k in T) { const [o, ten, b, hop] = T[k], ma = 'h:them.' + k; MON[ma] = { ma, ten, o, bac: 'h', b, hop: hop || [], them: true }; } });
  // hình của bộ riêng: hai bộ đầu nằm trong tb4 (3x3), các bộ sau mỗi bộ một hàng trong tb5 (4x4)
  const hinhRieng = {}; Object.keys(BR).forEach((c, i) => { RIENG[c].forEach(([o], j) => { hinhRieng['h:' + c + '.' + o] = i < 2 ? ['tb4', i * 3 + j] : ['tb5', (i - 2) * 4 + j]; }); hinhRieng['h:' + c] = i < 2 ? ['tb4', 6 + i] : ['tb5', (i - 2) * 4 + 3]; });
  THEM.forEach((T, i) => Object.keys(T).forEach((k, j) => { hinhRieng['h:them.' + k] = ['tb' + (6 + i), j]; })); const LTHEM = Object.keys(MON).filter(k => MON[k].them), dungChu = (m, c) => !!c && (m.chu === c || !!m.hop && m.hop.includes(c));
  root.TrangBi = { GIAP, DUC, LTHEM, dungChu, TRAN, REN2, NANG, THIET_TRUNG, thietTrum, nang, raThiet, tran, giaBan, hinhRieng, BO, HON, BR, coBo, hien, CHUNG, cua, viet, GIA, HUT, MUA, thieu: kho => CHUNG.filter(k => !Object.hasOwn(kho, k)),
    roiSan(s, lord, diff, rnd) { // s: { san: [tướng truy nã], hut: { tướng: số lần hụt } }; hụt đủ lần thì lần này chắc chắn rơi báu vật, rơi rồi thì tướng đó xuống cuối hàng
      const ma = this.roi(lord, diff, rnd), i = s.san.indexOf(lord), n = s.hut[lord] | 0; if (i < 0) return ma; if (ma !== 'h:' + lord && n < HUT - 1) { s.hut[lord] = n + 1; return ma; }
      delete s.hut[lord]; s.san.push(s.san.splice(i, 1)[0]); return 'h:' + lord; },
    giaRen: (kho, ma) => Object.hasOwn(kho, ma) && kho[ma] < MAX ? GIA[MON[ma].bac][kho[ma]] : 0, O, BAC, MAX, REN, CHU, BAN, MON, DONG, TI_LE, la, heSo,
    dong: (m, lv, c) => Object.entries(m.b).map(([k, v]) => { const [t, f] = DONG[k], x = v * heSo(m, lv, c); return t + ' ' + (k === 'thorn' || k === 'armor' || k === 'giam' ? '' : '+') + f(x); }), // các dòng chỉ số để đọc
    roi(lord, diff, rnd = Math.random) { const [h, x] = TI_LE[diff], u = rnd(); if (u < h && Object.hasOwn(HK, lord)) return 'h:' + lord; if (u >= 1 - h / 2) return LTHEM[Math.floor(rnd() * LTHEM.length)]; /* lấy từ phần của đồ trắng */ const L = Object.keys(MON).filter(k => MON[k].bac === (u < h + x ? 'x' : 't')); return L[Math.floor(rnd() * L.length)]; },
    nhat(kho, ma) { if (!Object.hasOwn(kho, ma)) { kho[ma] = 0; return { moi: true, lv: 0 }; } if (kho[ma] < MAX) return { lv: ++kho[ma] }; if (MON[ma].bac === 'h') return { lv: kho[ma], thiet: THIET_TRUNG }; return { lv: MAX, vang: BAN[MON[ma].bac] }; }, // nhặt vào kho
    locKho(r) { const s = {}; if (r && typeof r === 'object') for (const k in MON) if (Object.hasOwn(r, k)) s[k] = Math.max(0, Math.min(tran(MON[k]), Math.floor(Number(r[k])) || 0)); return s; },
    doc(L) { const s = [], co = {}; if (Array.isArray(L)) for (const x of L.slice(0, 8)) { const q = /^([\w:.]{4,40})\+(10|\d)$/.exec(x); if (q && la(q[1]) && +q[2] <= tran(MON[q[1]]) && !co[MON[q[1]].o]) { co[MON[q[1]].o] = 1; s.push([MON[q[1]], +q[2]]); } } return s; }, // danh sách gửi qua mạng: mỗi ô một món, mã lạ thì bỏ
  };
})(typeof window !== 'undefined' ? window : globalThis);
