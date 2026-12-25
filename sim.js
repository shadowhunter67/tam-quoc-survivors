// Luật chơi thuần: không đụng DOM, chạy được cả trong trình duyệt lẫn Node (xem test-sim.js).
(function (root) {
  'use strict';
  if (!root.TuyetKy && typeof require === 'function') require('./tuyet-ky.js');
  const TK = root.TuyetKy, DT = 1 / 60, CELL = 48, MAX_ENEMIES = 500, BOSS_TIME = 240, MAX_O = 6, TAU = Math.PI * 2;

  // ---- tướng: mỗi người một kỹ năng khởi đầu (w) và một buff riêng. Thêm tướng: thêm một dòng ở đây + một hàng ảnh cùng mã trong cat-sprite.py ----
  // Các số trong buff được dùng ở hero(), hurt(), hitPlayer(), step(); tên phải trùng.
  const CHARS = {
    luubi: { name: 'Lưu Bị', side: 'thuc', w: 'dao', buff: 'Nhân đức', desc: 'Tự hồi 1,2 máu mỗi giây, đồng đội đứng gần cũng được hồi', regen: 1.2, share: 1 },
    quanvu: { name: 'Quan Vũ', side: 'thuc', w: 'dao', buff: 'Võ thánh', desc: '+15% tỉ lệ chí mạng', crit: 0.15 },
    truongphi: { name: 'Trương Phi', side: 'thuc', w: 'thet', buff: 'Tiếng thét Trường Bản', desc: 'Trúng đòn thì quát choáng mọi quân ở gần 1,2 giây (4 giây một lần)', shout: 1.2 },
    trieuvan: { name: 'Triệu Vân', side: 'thuc', w: 'thuong', buff: 'Thất tiến thất xuất', desc: '22% né hoàn toàn đòn đánh', dodge: 0.22 },
    gialuong: { name: 'Gia Cát Lượng', side: 'thuc', w: 'batquai', buff: 'Thần cơ diệu toán', desc: 'Luôn được chọn trong 4 thẻ thay vì 3', cards: 1 },
    macsieu: { name: 'Mã Siêu', side: 'thuc', w: 'ngua', buff: 'Tây Lương thiết kỵ', desc: 'Tốc độ di chuyển +18%', pace: 0.18 },
    hoangtrung: { name: 'Hoàng Trung', side: 'thuc', w: 'no', buff: 'Bách phát bách trúng', desc: '+30% sát thương lên quân ở xa', far: 0.3 },
    nguydien: { name: 'Ngụy Diên', side: 'thuc', w: 'dao', buff: 'Cuồng cốt', desc: 'Cứ hạ 12 quân thì hồi 2 máu', leech: 2 },
    nguyetanh: { name: 'Hoàng Nguyệt Anh', side: 'thuc', w: 'no', buff: 'Kỳ tài', desc: 'Kỹ năng tiến hóa được từ cấp 5, không cần chờ cấp 6', early: 1 },
    taothao: { name: 'Tào Tháo', side: 'nguy', w: 'dao', buff: 'Gian hùng', desc: 'Vàng nhận được +60%', greed: 0.6 },
    hahaudon: { name: 'Hạ Hầu Đôn', side: 'nguy', w: 'phi', buff: 'Cương liệt', desc: 'Trúng đòn thì phản 60 sát thương ra xung quanh', thorn: 60 },
    truonglieu: { name: 'Trương Liêu', side: 'nguy', w: 'thuong', buff: 'Đột kích', desc: 'Mọi kỹ năng ra đòn nhanh hơn 14%', haste: 0.14 },
    dienvi: { name: 'Điển Vi', side: 'nguy', w: 'phi', buff: 'Cổ chi Ác Lai', desc: 'Máu càng ít đánh càng đau, tối đa +60%', rage: 0.6 },
    huachu: { name: 'Hứa Chử', side: 'nguy', w: 'khien', buff: 'Hổ si', desc: 'Máu tối đa +50', hp: 50 },
    tumay: { name: 'Tư Mã Ý', side: 'nguy', w: 'set', buff: 'Ẩn nhẫn', desc: 'Mỗi phút trôi qua sát thương +14%', patient: 0.14 },
    quachgia: { name: 'Quách Gia', side: 'nguy', w: 'bang', buff: 'Quỷ mưu', desc: 'Rương nhặt được có 55% tăng thêm một bậc', upbox: 0.55 },
    tonsach: { name: 'Tôn Sách', side: 'ngo', w: 'thuong', buff: 'Tiểu Bá Vương', desc: 'Tầm và cỡ mọi kỹ năng +16%', area: 0.16 },
    tonquyen: { name: 'Tôn Quyền', side: 'ngo', w: 'khien', buff: 'Chế hành', desc: 'Thêm 3 lần đổi thẻ mỗi ván', rerolls: 3 },
    chudu: { name: 'Chu Du', side: 'ngo', w: 'hoa', buff: 'Hỏa công Xích Bích', desc: 'Mọi đòn đánh trực tiếp đều đốt cháy quân địch trong 3 giây', burn: 1 },
    lucton: { name: 'Lục Tốn', side: 'ngo', w: 'hoa', buff: 'Hỏa thiêu liên doanh', desc: 'Quân bị hạ có 14% phát nổ', boom: 0.14 },
    camninh: { name: 'Cam Ninh', side: 'ngo', w: 'phi', buff: 'Cẩm Phàm tặc', desc: 'Rương rơi nhiều hơn 60%', loot: 0.6 },
    thuonghuong: { name: 'Tôn Thượng Hương', side: 'ngo', w: 'no', buff: 'Cung yêu cơ', desc: 'Các kỹ năng bắn, ném, triệu hồi thêm 1 phát', more: 1 },
    lubo: { name: 'Lữ Bố', side: 'quan', w: 'dao', buff: 'Vô song', desc: 'Sát thương +35% nhưng chịu đòn đau hơn 10%', dmg: 0.35, frail: 0.1 },
    dieuthuyen: { name: 'Điêu Thuyền', side: 'quan', w: 'gio', buff: 'Bế nguyệt', desc: 'Quân địch ở gần chậm đi 32%', charm: 0.32 },
    dongtrac: { name: 'Đổng Trác', side: 'quan', w: 'doc', buff: 'Bạo ngược', desc: 'Mỗi đòn trúng người được giảm 3 sát thương', armor: 3 },
    vienthieu: { name: 'Viên Thiệu', side: 'quan', w: 'no', buff: 'Loạn tiễn', desc: 'Cứ 3,5 giây bắn 8 mũi tên ra xung quanh', volley: 3.5 },
    truonggiac: { name: 'Trương Giác', side: 'quan', w: 'set', buff: 'Thái Bình yếu thuật', desc: 'Cứ 1,3 giây một tia sét tự giáng xuống quân địch', storm: 1.3 },
    hoada: { name: 'Hoa Đà', side: 'quan', w: 'doc', buff: 'Thanh nang thư', desc: 'Gục lần đầu thì tự đứng dậy với nửa máu', revive: 1 },
    tumaviem: { name: 'Tư Mã Viêm', side: 'tan', w: 'phao', buff: 'Thái Khang thịnh thế', desc: 'Kinh nghiệm nhặt được +18%', wise: 0.18 },
    doduc: { name: 'Đỗ Dự', side: 'tan', w: 'thuong', buff: 'Thế như chẻ tre', desc: 'Mỗi quân hạ được +0,5% sát thương, tối đa +35%; trúng đòn thì mất một nửa', streak: 0.005 },
    vuongtuan: { name: 'Vương Tuấn', side: 'tan', w: 'ngua', buff: 'Thuận dòng xuôi nam', desc: 'Chạy liên tục thì ra đòn nhanh dần, sau 4 giây được +24%', flow: 0.24 },
    duongho: { name: 'Dương Hỗ', side: 'tan', w: 'bang', buff: 'Khinh cừu hoãn đới', desc: 'Bình máu rơi nhiều gấp rưỡi và hồi thêm một nửa', kind: 0.5 },
    dangngai: { name: 'Đặng Ngải', side: 'tan', w: 'phao', buff: 'Đồn điền', desc: 'Mỗi phút trôi qua được thêm 12 máu tối đa', farm: 12 },
    chunghoi: { name: 'Chung Hội', side: 'tan', w: 'phi', buff: 'Dã tâm', desc: 'Mỗi ô kỹ năng, bổ trợ đang có cho +6% sát thương', ambit: 0.06 },
    vanuong: { name: 'Văn Ương', side: 'tan', w: 'thet', buff: 'Đơn kỵ phá vạn quân', desc: 'Mỗi quân địch ở gần cho +2,5% sát thương, tối đa +40%', crowd: 0.025 },
    nguyenco: { name: 'Vương Nguyên Cơ', side: 'tan', w: 'gio', buff: 'Hiền đức', desc: 'Mỗi lần lên cấp hồi 12% máu', lvheal: 0.12 },
  };
  for (const c in CHARS) CHARS[c].w = 'k_' + c; // kỹ năng khởi đầu là tuyệt kỹ riêng (tuyet-ky.js); w ghi ở bảng trên chỉ là loại gần giống nhất
  const SIDES = { thuc: 'Thục', nguy: 'Ngụy', ngo: 'Ngô', quan: 'Quần hùng', tan: 'Tấn' };

  // ---- kỹ năng: số liệu từng cấp. n = số phát/mục tiêu, r = cỡ hoặc tầm ----
  const WEAPONS = {
    thuong: { name: 'Long Đảm Thương', dmg: [16, 19, 22, 26, 31, 37], cd: [1.4, 1.3, 1.25, 1.15, 1.1, 1], n: [1, 2, 2, 3, 3, 4], r: [22, 22, 26, 26, 30, 34], desc: ['Phóng thương vào quân gần nhất, xuyên mọi thứ trên đường', 'Phóng hai mũi', 'Mạnh hơn, mũi to hơn', 'Phóng ba mũi', 'Mạnh hơn, nhanh hơn', 'Phóng bốn mũi'] },
    phao: { name: 'Phích Lịch Xa', dmg: [36, 44, 50, 58, 64, 74], cd: [1.9, 1.8, 1.7, 1.6, 1.5, 1.4], n: [1, 1, 2, 2, 3, 3], r: [62, 72, 72, 84, 84, 100], desc: ['Máy bắn đá nã vào quân gần nhất, nổ lan', 'Vụ nổ rộng hơn', 'Bắn hai tảng mỗi lượt', 'Nổ rộng hơn, hồi nhanh hơn', 'Bắn ba tảng mỗi lượt', 'Vụ nổ khổng lồ'] },
    ngua: { name: 'Thiết Kỵ', dmg: [22, 26, 30, 36, 42, 52], cd: [2.6, 2.5, 2.4, 2.2, 2, 1.8], n: [3, 4, 5, 6, 7, 8], r: [46, 46, 52, 52, 58, 66], desc: ['Ngựa chiến nhảy vào chỗ đông địch, giẫm nát nơi đáp xuống', 'Nhảy bốn bước', 'Nhảy năm bước, giẫm rộng hơn', 'Nhảy sáu bước', 'Nhảy bảy bước, mạnh hơn', 'Nhảy tám bước'] },
    dao: { name: 'Thanh Long Đao', dmg: [26, 32, 38, 46, 54, 66], cd: [1.25, 1.2, 1.1, 1.05, 1, 0.9], n: [1, 1, 1, 2, 2, 2], r: [105, 115, 125, 130, 140, 155], desc: ['Vung đao quét một vòng cung rộng trước mặt', 'Đao dài hơn', 'Mạnh hơn, nhanh hơn', 'Chém thêm một nhát sau lưng', 'Đao dài hơn', 'Quét cực rộng, cực mạnh'] },
    no: { name: 'Gia Cát Liên Nỗ', dmg: [10, 11, 13, 15, 18, 21], cd: [0.85, 0.8, 0.72, 0.66, 0.6, 0.52], n: [2, 2, 3, 3, 4, 5], r: [9, 9, 9, 10, 10, 11], desc: ['Bắn liền hai mũi tên vào những quân gần nhất', 'Mạnh hơn, nhanh hơn', 'Bắn ba mũi', 'Mạnh hơn, nhanh hơn', 'Bắn bốn mũi', 'Bắn năm mũi liên tục'] },
    hoa: { name: 'Hỏa Kế', dmg: [7, 8, 10, 11, 13, 16], cd: [2.6, 2.5, 2.3, 2.2, 2, 1.8], n: [1, 1, 2, 2, 3, 3], r: [58, 66, 66, 76, 76, 90], desc: ['Đốt một đám lửa dưới chân địch, cháy liên tục 3 giây', 'Đám lửa rộng hơn', 'Đốt hai đám', 'Đám lửa rộng hơn', 'Đốt ba đám', 'Biển lửa'] },
    set: { name: 'Lôi Công Trợ Uy', dmg: [50, 60, 71, 82, 95, 113], cd: [1.5, 1.45, 1.35, 1.25, 1.15, 1], n: [3, 3, 4, 5, 6, 7], r: [130, 130, 140, 140, 150, 160], desc: ['Sét đánh một quân rồi lan sang hai quân kế bên', 'Mạnh hơn', 'Đánh bốn quân', 'Đánh năm quân, nhanh hơn', 'Đánh sáu quân', 'Đánh bảy quân'] },
    bang: { name: 'Hàn Băng Trận', dmg: [16, 22, 29, 36, 44, 55], cd: [3, 2.9, 2.7, 2.5, 2.3, 2], n: [1, 1, 1, 1, 1, 1], r: [120, 130, 145, 155, 170, 190], desc: ['Tỏa khí lạnh quanh người, làm chậm nửa tốc độ 2,5 giây', 'Rộng hơn', 'Rộng hơn, mạnh hơn', 'Rộng hơn, nhanh hơn', 'Rộng hơn, mạnh hơn', 'Băng giá phủ kín'] },
    batquai: { name: 'Bát Quái Trận', dmg: [18, 21, 26, 30, 35, 43], cd: [1, 1, 1, 1, 1, 1], n: [2, 3, 3, 4, 4, 5], r: [82, 86, 92, 96, 102, 110], desc: ['Hai bát quái bay vòng quanh người, chạm ai đánh người đó', 'Ba bát quái', 'Vòng rộng hơn, mạnh hơn', 'Bốn bát quái', 'Mạnh hơn', 'Năm bát quái'] },
    phi: { name: 'Phi Kích', dmg: [15, 17, 20, 24, 28, 34], cd: [1.7, 1.6, 1.5, 1.4, 1.3, 1.15], n: [1, 1, 2, 2, 3, 3], r: [20, 24, 24, 28, 28, 32], desc: ['Ném kích đi rồi bay về tay, đánh hai lượt', 'Lưỡi kích to hơn', 'Ném hai kích', 'Lưỡi kích to hơn', 'Ném ba kích', 'Mạnh hơn, nhanh hơn'] },
    thet: { name: 'Sư Tử Hống', dmg: [24, 30, 36, 43, 51, 62], cd: [2.4, 2.3, 2.2, 2, 1.9, 1.7], n: [1, 1, 1, 1, 1, 1], r: [135, 145, 160, 170, 185, 205], desc: ['Quát vang trước mặt, hất văng quân địch', 'Vang xa hơn', 'Vang xa hơn, mạnh hơn', 'Vang xa hơn, nhanh hơn', 'Vang xa hơn, mạnh hơn', 'Chấn động cả chiến trường'] },
    doc: { name: 'Độc Vụ', dmg: [8, 10, 12, 15, 18, 22], cd: [0.5, 0.5, 0.48, 0.46, 0.44, 0.4], n: [1, 1, 1, 1, 1, 1], r: [72, 80, 88, 96, 106, 118], desc: ['Sương độc bao quanh người, ăn mòn quân đứng trong đó', 'Rộng hơn', 'Rộng hơn, độc hơn', 'Rộng hơn', 'Rộng hơn, độc hơn', 'Sương độc dày đặc'] },
    gio: { name: 'Đông Phong', dmg: [11, 14, 16, 19, 23, 28], cd: [2.8, 2.6, 2.5, 2.3, 2.1, 1.9], n: [1, 1, 2, 2, 2, 3], r: [38, 44, 44, 50, 56, 60], desc: ['Thả lốc xoáy trôi chậm, cuốn và cứa quân địch liên tục', 'Lốc to hơn', 'Hai lốc xoáy', 'Lốc to hơn', 'Lốc to hơn, mạnh hơn', 'Ba lốc xoáy'] },
    khien: { name: 'Thiết Giáp Thuẫn', dmg: [48, 59, 72, 86, 104, 128], cd: [6, 5.5, 5.1, 4.7, 4.2, 3.7], n: [1, 1, 1, 1, 1, 1], r: [110, 118, 126, 136, 148, 165], desc: ['Khiên chặn trọn một đòn, nổ ra xung quanh cả khi dựng lên lẫn khi vỡ', 'Hồi nhanh hơn, nổ mạnh hơn', 'Hồi nhanh hơn, nổ mạnh hơn', 'Hồi nhanh hơn, nổ mạnh hơn', 'Hồi nhanh hơn, nổ mạnh hơn', 'Khiên gần như luôn sẵn sàng'] },
  };
  for (const k in WEAPONS) WEAPONS[k].max = 6;
  Object.assign(WEAPONS, TK.W); // tuyệt kỹ xếp sau 14 kỹ năng chung; own = chỉ tướng đó mới có
  // Tiến hóa: kỹ năng đạt cấp tối đa + có trợ lực `need` thì thẻ tiến hóa chắc chắn hiện ở lần chọn thẻ kế tiếp
  const EVOS = {
    thuong: { name: 'Thất Tham Bàn Xà', need: 'chienma', dmg: 43, cd: 0.95, n: 6, r: 36, desc: 'Sáu mũi thương phóng ra rồi quay về, quét địch hai lượt' },
    phao: { name: 'Thiên Lôi Pháo', need: 'binhphap', dmg: 78, cd: 1.35, n: 3, r: 104, desc: 'Mỗi vụ nổ văng tiếp hai tảng đá nhỏ sang quân gần đó' },
    ngua: { name: 'Xích Thố', need: 'yencuong', dmg: 58, cd: 1.7, n: 8, r: 72, desc: 'Hai ngựa Xích Thố cùng phi, quân bị giẫm choáng 0,7 giây' },
    dao: { name: 'Yển Nguyệt Trảm', need: 'baokich', dmg: 82, cd: 0.8, n: 2, r: 180, desc: 'Chém trọn một vòng quanh người, chí mạng gấp đôi cơ hội' },
    no: { name: 'Vạn Tiễn Tề Phát', need: 'trong', dmg: 23, cd: 0.42, n: 7, r: 12, desc: 'Bảy mũi tên mỗi lượt, mỗi mũi trúng tới ba quân' },
    hoa: { name: 'Hỏa Thiêu Xích Bích', need: 'tam', dmg: 22, cd: 1.6, n: 4, r: 105, desc: 'Bốn biển lửa cháy lâu gấp rưỡi' },
    set: { name: 'Ngũ Lôi Oanh Đỉnh', need: 'vanmay', dmg: 116, cd: 0.85, n: 10, r: 180, desc: 'Sét lan qua mười quân và làm choáng 0,4 giây' },
    bang: { name: 'Tuyết Phủ Kỳ Sơn', need: 'giap', dmg: 70, cd: 1.7, n: 1, r: 230, desc: 'Đóng băng hẳn quân địch 1,2 giây' },
    batquai: { name: 'Bát Trận Đồ', need: 'luong', dmg: 47, cd: 1, n: 8, r: 125, desc: 'Tám bát quái xoay kín quanh người, đẩy lùi quân địch' },
    phi: { name: 'Ác Lai Song Kích', need: 'mau', dmg: 41, cd: 1, n: 5, r: 36, desc: 'Năm kích bay ra mọi hướng rồi quay về' },
    thet: { name: 'Trường Bản Nhất Hống', need: 'thuoc', dmg: 78, cd: 1.5, n: 1, r: 250, desc: 'Tiếng quát tỏa ra mọi phía, choáng 0,8 giây' },
    doc: { name: 'Ôn Dịch', need: 'thuoc', dmg: 25, cd: 0.36, n: 1, r: 145, desc: 'Sương độc rất rộng, quân trong sương chậm đi 35%' },
    gio: { name: 'Mượn Gió Đông', need: 'tam', dmg: 30, cd: 1.7, n: 4, r: 74, desc: 'Bốn cơn lốc lớn hút quân địch vào giữa' },
    khien: { name: 'Hổ Vệ Quân', need: 'giap', dmg: 160, cd: 2.4, n: 1, r: 190, desc: 'Khiên hồi rất nhanh, mỗi lần vỡ hồi 6 máu' },
  };
  Object.assign(EVOS, TK.E);
  const PASSIVES = {
    mau: { name: 'Luyện Thể', desc: 'Máu tối đa +20 và hồi ngay 20 máu mỗi cấp' },
    giap: { name: 'Giáp Trụ', desc: 'Giảm 1,2 sát thương mỗi lần trúng đòn' },
    chienma: { name: 'Chiến Mã', desc: 'Tốc độ di chuyển +8%' },
    binhphap: { name: 'Tôn Tử Binh Pháp', desc: 'Sát thương mọi kỹ năng +12%' },
    trong: { name: 'Trống Trận', desc: 'Kỹ năng ra đòn nhanh hơn 8%' },
    luong: { name: 'Quân Lương', desc: 'Tầm hút kinh nghiệm +35%' },
    baokich: { name: 'Sát Khí', desc: 'Tỉ lệ chí mạng +6%, chí mạng gây gấp đôi' },
    tam: { name: 'Cờ Lệnh', desc: 'Tầm và cỡ kỹ năng +7%' },
    thuoc: { name: 'Thảo Dược', desc: 'Hồi thêm 0,5 máu mỗi giây' },
    vanmay: { name: 'Ngọc Tỷ', desc: 'Rương rơi nhiều hơn 20%, dễ ra bạc và vàng hơn' },
    yencuong: { name: 'Yên Cương', desc: 'Thương, tên, kích, lốc và ngựa đi nhanh, xa hơn 10%' },
  };
  for (const k in PASSIVES) PASSIVES[k].max = 5;
  const BOXES = [null, { name: 'Rương đồng', add: 1 }, { name: 'Rương bạc', add: 2 }, { name: 'Rương vàng', add: 3 }];

  const ENEMIES = {
    tot: { hp: 14, sp: 62, dmg: 6, r: 15, xp: 1, coin: 1, box: 0.0017 },
    ma: { hp: 24, sp: 78, dmg: 8, r: 17, xp: 2, coin: 2, box: 0.0043 },
    xe: { hp: 95, sp: 44, dmg: 14, r: 21, xp: 5, coin: 4, box: 0.032 },
    cung: { hp: 18, sp: 58, dmg: 6, r: 15, xp: 2, coin: 2, box: 0.0043 },
    boss: { hp: 8200, sp: 72, dmg: 20, r: 40, xp: 0 },
  };
  // Năm trận đánh: nhân máu, số lượng, sát thương địch, máu trùm và vàng. Thắng trận này mở trận kế. lord = trùm (mã trong CHARS)
  const DIFFS = [
    { name: 'Loạn Khăn Vàng', lord: 'truonggiac', hp: 1, n: 1, dmg: 1, boss: 1, gold: 1 },
    { name: 'Hổ Lao Quan', lord: 'lubo', hp: 1.5, n: 1.25, dmg: 1.3, boss: 1.6, gold: 1.5 },
    { name: 'Quan Độ', lord: 'vienthieu', hp: 1.75, n: 1.38, dmg: 1.42, boss: 2, gold: 2.2 },
    { name: 'Xích Bích', lord: 'taothao', hp: 2, n: 1.5, dmg: 1.5, boss: 2.4, gold: 3 },
    { name: 'Gò Ngũ Trượng', lord: 'tumay', hp: 2.35, n: 1.6, dmg: 1.65, boss: 3, gold: 4, endless: true }, // vô hạn: hạ trùm xong đánh tiếp, trùm sau mạnh hơn, nâng hết 6 ô thì mở giới hạn
  ];
  // Cửa hàng: mua bằng vàng, giữ mãi giữa các ván. cost[i] = giá lên cấp i+1
  const SHOP = {
    mau: { name: 'Luyện thể', desc: 'Máu ban đầu +10', cost: [40, 80, 140, 220, 320] },
    luc: { name: 'Rèn binh khí', desc: 'Sát thương +5%', cost: [50, 100, 170, 260, 380] },
    toc: { name: 'Ngựa tốt', desc: 'Tốc độ di chuyển +3%', cost: [30, 60, 110, 180, 260] },
    vang: { name: 'Hậu cần', desc: 'Vàng nhận được +10%', cost: [40, 90, 150, 240, 340] },
    doi: { name: 'Đổi quân lệnh', desc: 'Mỗi ván thêm 1 lần đổi thẻ', cost: [80, 200, 400] },
    ruong: { name: 'Mật thám', desc: 'Rương rơi nhiều hơn 8%', cost: [60, 120, 200, 300, 420] },
  };

  function mulberry(a) {
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const BOSS_GAP = 75, LV_GAP = 4; // trận vô hạn: trùm sau ra khi trùm trước ngã được BOSS_GAP giây; hai lần lên cấp cách nhau ít nhất LV_GAP giây
  const xpNeed = lv => lv === 1 ? 5 : Math.round(4 + lv * 3 + lv * lv * 0.65);

  // opt: { diff: 0..4, up: { mau: 2, ... }, char: 'quanvu' }; chơi nhóm: { diff, players: [{ up, char }, ...] }
  // Kinh nghiệm, cấp, vàng và rương dùng chung cả đội (cấp lưu ở players[0]); máu, kỹ năng, thẻ thì mỗi người một bộ.
  const isChar = k => typeof k === 'string' && Object.hasOwn(CHARS, k);
  function hero(o, i, n) {
    const up = o.up || {}, u = k => up[k] || 0, char = isChar(o.char) ? o.char : 'quanvu', B = CHARS[char], hp = 100 + 10 * u('mau') + (B.hp || 0);
    return { id: i, char, B, x: n > 1 ? Math.cos(i / n * TAU) * (n > 4 ? 90 : 45) : 0, y: n > 1 ? Math.sin(i / n * TAU) * (n > 4 ? 90 : 45) : 0, r: 15, hp, maxHp: hp, fx: 1, fy: 0, inv: 0, level: 1, xp: 0, next: 0, moving: false, ix: 0, iy: 0, dead: false, gone: false, rev: 0, shield: 0, eaten: 0, shoutCd: 0, extra: 0, mo: false, chuoi: 0, da: 0, vay: 0, vu: 0, revived: false,
      power: (1 + 0.05 * u('luc')) * (1 + (B.dmg || 0)), pace: 1 + 0.03 * u('toc') + (B.pace || 0), greed: 1 + 0.1 * u('vang') + (B.greed || 0), loot: 1 + 0.08 * u('ruong') + (B.loot || 0), rerolls: u('doi') + (B.rerolls || 0), weapons: { [B.w]: { lv: 1, cd: 0.6 } }, passives: {}, choices: [], box: 0 };
  }
  function create(seed, opt) {
    const o = opt || {}, list = o.players || [o], n = list.length, players = list.map((q, i) => hero(q, i, n));
    const S = {
      diff: o.diff || 0, D: DIFFS[o.diff || 0], crowd: 1 + 0.6 * (n - 1), tough: 1 + 0.5 * (n - 1), bossMul: 1 + 1.4 * Math.min(3, n - 1) + 0.7 * Math.max(0, n - 4), pain: 1 + 0.02 * Math.max(0, n - 4), gold: 0,
      rnd: mulberry(seed == null ? (Math.random() * 1e9) | 0 : seed), t: 0, mode: 'play', nextId: 1, sid: 1, spawnAcc: 0, waves: [60, 120, 180], bossSpawned: false, boss: null, bosses: 0, bossGold: 0, bossAt: BOSS_TIME, lord: DIFFS[o.diff || 0].lord, lvAt: -99, kills: 0, spawnR: 640, boxes: [], opened: [0, 0, 0, 0], firstBox: 28, later: [],
      players, live: players, p: players[0], enemies: [], shots: [], eshots: [], vung: [], conLai: Object.keys(TRUM).filter(c => c !== 'tumay'), gems: [], events: [], grid: new Map(),
    };
    for (const k of ['weapons', 'passives', 'choices', 'rerolls']) Object.defineProperty(S, k, { get: () => S.p[k], set: v => { S.p[k] = v; } }); // lối tắt cho chế độ một người
    S.p.next = need(S, 1); return S;
  }
  const need = (S, lv) => Math.round(xpNeed(lv) * (S.crowd - 0.25 * Math.max(0, S.players.length - 4))); // nhóm trên 4 người cần ít kinh nghiệm hơn, không thì yếu hẳn ở phút thứ 2
  const pas = (p, k) => p.passives[k] || 0;
  const area = p => (1 + 0.07 * pas(p, 'tam')) * (1 + (p.B.area || 0));
  const reach = p => 1 + 0.1 * pas(p, 'yencuong');
  const speed = p => 165 * p.pace * (1 + 0.08 * pas(p, 'chienma'));
  const SOLO = ['bang', 'thet', 'doc', 'khien', 'dao', 'ngua']; // kỹ năng không tính theo số phát
  // số liệu hiện tại của một kỹ năng, dùng chung cho luật và phần vẽ (bát quái, sương độc)
  function stat(p, k) { const w = p.weapons[k], d = WEAPONS[k], E = EVOS[k], i = w.lv - 1; return { dmg: w.evo ? E.dmg : d.dmg[i], n: (w.evo ? E.n : d.n[i]) + (SOLO.includes(k) ? 0 : p.B.more || 0), r: (w.evo ? E.r : d.r[i]) * area(p) }; }
  const cooldown = (p, k) => { const w = p.weapons[k]; return (w.evo ? EVOS[k].cd : WEAPONS[k].cd[w.lv - 1]) * Math.pow(0.92, pas(p, 'trong')) / (1 + (p.B.haste || 0) + (p.B.flow || 0) * p.da / 4); };
  const orbit = (t, i, n) => t * 2.6 + i / n * TAU; // góc của bát quái thứ i
  function gain(S, v, p) { const g = v * S.D.gold * (p || S.p).greed; S.gold += g; return Math.round(g); }
  function nearest(S, x, y) { const L = S.live; let b = L[0]; if (L.length > 1) { let bd = 1e18; for (const p of L) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; b = p; } } } return b || S.p; }
  const drop = (S, o) => { o.id = S.sid++; o.pull = 0; S.gems.push(o); };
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
  // trận vô hạn: sau phút thứ 4 địch mạnh theo cấp số nhân, để ván nào rồi cũng có hồi kết
  const grow = (S, v) => S.D.endless ? Math.pow(v, Math.max(0, S.t - BOSS_TIME) / 60) : 1;
  const ramp = (S, v) => 1 + (v - 1) * Math.min(1, 0.3 + 0.7 * S.t / 100);
  function spawn(S, type, x, y) {
    if (x == null) { const q = S.live.length > 1 ? pickOne(S, S.live) : S.live[0] || S.p, a = S.rnd() * TAU; x = q.x + Math.cos(a) * S.spawnR; y = q.y + Math.sin(a) * S.spawnR; }
    const d = ENEMIES[type], hp = type === 'boss' ? d.hp * S.D.boss * S.bossMul * (1 + 0.5 * S.bosses) * grow(S, 1.4) : d.hp * ramp(S, S.D.hp) * S.tough * (1 + S.t / 60 * 0.45 + late(S) * 0.5) * grow(S, 1.4);
    const e = { id: S.nextId++, type, x, y, r: d.r, hp, maxHp: hp, sp: d.sp * (0.9 + S.rnd() * 0.2), dmg: d.dmg * ramp(S, S.D.dmg) * (1 + late(S) * 0.12) * S.pain * grow(S, 1.25), vx: 0, vy: 0, kx: 0, ky: 0, st: 0, tm: S.rnd() * 0.5 + 0.2, cd: 1 + S.rnd(), flash: 0, stun: 0, slow: 0, slowBy: 0, burn: 0, burnP: null, dead: false };
    S.enemies.push(e); return e;
  }

  // o: { crit: nhân cơ hội chí mạng, push: nhân lực đẩy, quiet: sát thương theo thời gian (không đẩy, không chí mạng, không kích hoạt đốt), stun, slow (giây), by (tỉ lệ chậm) }
  const NONE = {};
  function hurt(S, p, e, dmg, sx, sy, o) {
    if (e.dead) return; o = o || NONE; const B = p.B, boss = e.type === 'boss';
    let m = (1 + 0.12 * pas(p, 'binhphap')) * p.power * (0.9 + S.rnd() * 0.2);
    if (B.far && dist(e, p) > 200) m *= 1 + B.far; if (B.rage) m *= 1 + B.rage * (1 - p.hp / p.maxHp); if (B.patient) m *= 1 + B.patient * S.t / 60; if (B.streak) m *= 1 + Math.min(0.35, B.streak * p.chuoi); if (B.crowd) m *= 1 + Math.min(0.4, B.crowd * p.vay); if (B.ambit) m *= 1 + B.ambit * slots(p);
    const crit = !o.quiet && S.rnd() < ((B.crit || 0) + 0.04 + 0.06 * pas(p, 'baokich')) * (o.crit || 1); if (crit) m *= 2;
    dmg *= m; e.hp -= dmg; if (!o.quiet) e.flash = 0.1;
    if (!boss && !o.quiet) { const d = Math.hypot(e.x - sx, e.y - sy) || 1, f = (e.type === 'xe' ? 90 : 200) * (o.push === undefined ? 1 : o.push); e.kx += (e.x - sx) / d * f; e.ky += (e.y - sy) / d * f; }
    if (o.stun && !boss) e.stun = Math.max(e.stun, o.stun);
    if (o.slow) { e.slowBy = Math.max(o.by, e.slow > 0 ? e.slowBy : 0); e.slow = Math.max(e.slow, o.slow); }
    if (B.burn && !o.quiet) { e.burn = 3; e.burnP = p; }
    S.events.push({ k: 'hit', x: e.x, y: e.y - e.r, v: Math.round(dmg), crit });
    if (e.hp > 0) return;
    e.dead = true; S.kills++; S.events.push({ k: 'die', x: e.x, y: e.y, type: e.type });
    if (boss && S.D.endless) { // trận vô hạn: thưởng vàng và một rương vàng rồi đánh tiếp
      S.bosses++; S.bossGold += gain(S, 100); S.bossAt = S.t + BOSS_GAP; drop(S, { x: e.x, y: e.y, v: 0, box: 3 }); S.events.push({ k: 'bossdie', lord: S.lord, n: S.bosses }); return;
    }
    if (boss) { S.bosses = 1; S.mode = 'win'; for (const g of S.gems) if (g.coin) gain(S, g.coin); S.bossGold = gain(S, 100); S.events.push({ k: 'win' }); return; }
    if (B.streak && p.chuoi < 70) p.chuoi++;
    if (B.leech && !p.dead && ++p.eaten % 12 === 0) p.hp = Math.min(p.maxHp, p.hp + B.leech);
    if (B.boom && S.rnd() < B.boom) { S.events.push({ k: 'boom', x: e.x, y: e.y, r: 75 }); S.later.push([p, e.x, e.y, 75, 30]); }
    loot(S, p, e);
  }
  function loot(S, p, e) {
    const d = ENEMIES[e.type];
    if (S.rnd() < 0.05 / S.crowd) drop(S, { x: e.x + 12, y: e.y + 6, v: 0, coin: d.coin });
    if (S.rnd() < d.box * p.loot * (1 + 0.2 * pas(p, 'vanmay')) / S.crowd) dropBox(S, p, e.x, e.y);
    if (S.rnd() < 0.03 * (1 + (p.B.kind || 0))) drop(S, { x: e.x, y: e.y, v: 0, heal: 20 });
    else if (S.gems.length < 350) drop(S, { x: e.x, y: e.y, v: d.xp });
    else { const m = pickOne(S, S.gems); if (m.v > 0) m.v += d.xp; else S.p.xp += d.xp; } // không gộp vào bình máu/đồng vàng/rương, vì sẽ mất kinh nghiệm
  }
  function dropBox(S, p, x, y) { const l = 0.03 * pas(p, 'vanmay'), r = S.rnd(); drop(S, { x: x + 14, y, v: 0, box: r < 0.1 + l ? 3 : r < 0.38 + l * 2 ? 2 : 1 }); } // đồng ~62%, bạc ~28%, vàng ~10%
  function openBox(S, p, g) { let b = g.box; if (b < 3 && p.B.upbox && S.rnd() < p.B.upbox) b++; S.boxes.push(b); S.opened[b]++; S.events.push({ k: 'box', x: p.x, y: p.y, b, o: p.id }); }

  function blast(S, p, x, y, r, dmg, o) { query(S, x, y, r, e => hurt(S, p, e, dmg, x, y, o)); }
  const nova = (S, p, r, c) => S.events.push({ k: 'nova', x: p.x, y: p.y, r, c, o: p.id }); // c: 0 băng, 1 đỏ, 2 vàng, 3 trắng, 4 khiên
  function hitPlayer(S, p, dmg) {
    if (p.inv > 0 || p.dead) return; const B = p.B;
    if (B.dodge && S.rnd() < B.dodge) { p.inv = 0.35; S.events.push({ k: 'dodge', p: p.id, x: p.x, y: p.y - 50 }); return; }
    const kh = p.weapons.khien;
    if (kh && p.shield) { // khiên vỡ thay cho một đòn
      const s = stat(p, 'khien'); p.shield = 0; kh.cd = cooldown(p, 'khien'); p.inv = 0.6; if (kh.evo) p.hp = Math.min(p.maxHp, p.hp + 6);
      nova(S, p, s.r, 4); S.later.push([p, p.x, p.y, s.r, s.dmg]); return;
    }
    p.hp -= Math.max(1, dmg * (1 + (B.frail || 0)) - 1.2 * pas(p, 'giap') - (B.armor || 0)); p.inv = 0.5; S.events.push({ k: 'ouch', p: p.id, x: p.x, y: p.y }); p.chuoi >>= 1;
    if (B.thorn) { nova(S, p, 90, 1); S.later.push([p, p.x, p.y, 90, B.thorn]); }
    if (B.shout && p.shoutCd <= 0) { p.shoutCd = 4; nova(S, p, 190, 3); S.later.push([p, p.x, p.y, 190, 8, { stun: B.shout }]); }
    if (p.hp > 0) return;
    if (B.revive && !p.revived) { p.revived = true; p.hp = p.maxHp / 2; p.inv = 2.5; S.events.push({ k: 'revive', p: p.id, x: p.x, y: p.y }); return; }
    p.hp = 0; p.dead = true; p.rev = 0; p.moving = false; S.events.push({ k: 'down', p: p.id }); checkOver(S);
  }
  function checkOver(S) { if (S.mode !== 'win' && S.mode !== 'dead' && S.players.every(q => q.dead || q.gone)) { S.mode = 'dead'; S.events.push({ k: 'dead' }); } }

  // ---- kỹ năng: trả về true nếu đã ra đòn (để tính hồi chiêu) ----
  const turn = (a, b) => { const t = a - b; return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); }; // độ lệch góc 0..π
  function fan(S, p, s, k, v, spread, evo, o) { // bắn n phát hình quạt về phía quân gần nhất, bản tiến hóa thì tỏa tròn
    const e = closest(S, p.x, p.y, 540); if (!e) return false; const a0 = Math.atan2(e.y - p.y, e.x - p.x);
    for (let i = 0; i < s.n; i++) { const a = a0 + (evo ? i / s.n * TAU : (i - (s.n - 1) / 2) * spread); shoot(S, p, Object.assign({ k, evo, x: p.x, y: p.y, vx: Math.cos(a) * v * reach(p), vy: Math.sin(a) * v * reach(p), r: s.r, dmg: s.dmg, seen: new Set() }, o)); }
    S.events.push({ k: 'throw', p: p.id }); return true;
  }
  const FIRE = {
    thuong: (S, p, s, evo) => fan(S, p, s, 'thuong', 640, 0.2, evo, { back: evo, life: evo ? 0.55 : 0.75 }),
    phi: (S, p, s, evo) => fan(S, p, s, 'phi', 480, 0.5, evo, { life: 0.55, home: false }),
    phao(S, p, s, evo) {
      const c = within(S, p, 460); if (!c.length) return false;
      for (let i = 0; i < s.n; i++) { const e = i ? pickOne(S, c) : closest(S, p.x, p.y, 1e9); shoot(S, p, { k: 'phao', evo, x: p.x, y: p.y, sx: p.x, sy: p.y, tx: e.x, ty: e.y, z: 0, u: -i * 0.15, r: s.r, dmg: s.dmg }); }
      S.events.push({ k: 'phao', p: p.id }); return true;
    },
    ngua(S, p, s, evo) { if (!closest(S, p.x, p.y, 420)) return false; for (let i = 0; i < (evo ? 2 : 1); i++) aimHorse(S, shoot(S, p, { k: 'ngua', evo, x: p.x, y: p.y, z: 0, u: 0, hops: s.n, r: s.r, dmg: s.dmg })); return true; },
    dao(S, p, s, evo) {
      const e = closest(S, p.x, p.y, s.r); if (!e) return false; const a = Math.atan2(e.y - p.y, e.x - p.x), half = evo ? Math.PI : 1.15, both = !evo && s.n > 1;
      for (let i = 0; i < (both ? 2 : 1); i++) S.events.push({ k: 'slash', x: p.x, y: p.y, a: a + i * Math.PI, w: half, r: s.r, evo, o: p.id });
      query(S, p.x, p.y, s.r, (q, d) => { const off = turn(Math.atan2(q.y - p.y, q.x - p.x), a); if (off < half || (both && Math.PI - off < half) || d < 30) hurt(S, p, q, s.dmg, p.x, p.y, { crit: evo ? 2 : 1 }); });
      return true;
    },
    no(S, p, s, evo) {
      const L = within(S, p, 520).sort((a, b) => dist(a, p) - dist(b, p)); if (!L.length) return false; const v = 720 * reach(p);
      for (let i = 0; i < s.n; i++) { const e = L[i % L.length], a = Math.atan2(e.y - p.y, e.x - p.x) + (i >= L.length ? (S.rnd() - 0.5) * 0.35 : 0); shoot(S, p, { k: 'no', evo, x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.8, r: s.r, dmg: s.dmg, left: evo ? 3 : 1, seen: new Set() }); }
      S.events.push({ k: 'bow', p: p.id }); return true;
    },
    hoa(S, p, s, evo) {
      const c = within(S, p, 400); if (!c.length) return false;
      for (let i = 0; i < s.n; i++) { const e = i ? pickOne(S, c) : closest(S, p.x, p.y, 1e9); shoot(S, p, { k: 'hoa', evo, x: e.x, y: e.y, vx: 0, vy: 0, life: evo ? 4.5 : 3, r: s.r, dmg: s.dmg, tick: 0 }); }
      S.events.push({ k: 'fire', p: p.id }); return true;
    },
    set(S, p, s, evo) { const c = within(S, p, 430); if (!c.length) return false; zap(S, p, pickOne(S, c), s, evo); return true; },
    bang(S, p, s, evo) { if (!closest(S, p.x, p.y, s.r)) return false; nova(S, p, s.r, 0); blast(S, p, p.x, p.y, s.r, s.dmg, { slow: 2.5, by: 0.5, stun: evo ? 1.2 : 0, push: 0.3 }); return true; },
    thet(S, p, s, evo) {
      const e = closest(S, p.x, p.y, s.r); if (!e) return false; const a = Math.atan2(e.y - p.y, e.x - p.x), half = evo ? Math.PI : 0.85;
      S.events.push({ k: 'roar', x: p.x, y: p.y, a, w: half, r: s.r, evo, o: p.id });
      query(S, p.x, p.y, s.r, q => { if (turn(Math.atan2(q.y - p.y, q.x - p.x), a) < half) hurt(S, p, q, s.dmg, p.x, p.y, { push: 3, stun: evo ? 0.8 : 0 }); });
      return true;
    },
    doc(S, p, s, evo) { blast(S, p, p.x, p.y, s.r, s.dmg, { quiet: true, slow: evo ? 0.6 : 0, by: 0.35 }); return true; },
    gio(S, p, s, evo) {
      const e = closest(S, p.x, p.y, 480); if (!e) return false; const a0 = Math.atan2(e.y - p.y, e.x - p.x), v = 95 * reach(p);
      for (let i = 0; i < s.n; i++) { const a = a0 + i / s.n * TAU; shoot(S, p, { k: 'gio', evo, x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 3.4, r: s.r, dmg: s.dmg, tick: 0 }); }
      S.events.push({ k: 'wind', p: p.id }); return true;
    },
    batquai(S, p, s, evo) { // chạy mỗi 0,1 giây; mỗi quân dính tối đa 1 lần trong 0,45 giây
      const seen = p.orb || (p.orb = new Map());
      for (let i = 0; i < s.n; i++) { const a = orbit(S.t, i, s.n); query(S, p.x + Math.cos(a) * s.r, p.y + Math.sin(a) * s.r, 20, e => { if ((seen.get(e.id) || 0) > S.t) return; seen.set(e.id, S.t + 0.45); hurt(S, p, e, s.dmg, p.x, p.y, { push: evo ? 1.6 : 0.7 }); }); }
      if (seen.size > 600) for (const [id, t] of seen) if (t < S.t) seen.delete(id);
      return true;
    },
    khien(S, p, s) { p.shield = 1; nova(S, p, s.r, 4); blast(S, p, p.x, p.y, s.r, s.dmg); S.events.push({ k: 'shield', p: p.id }); return true; },
  };
  const KY = TK.ra({ shoot, closest, within, blast, hurt, nova, dist, pickOne, reach, turn, query }); Object.assign(FIRE, KY.fire);
  function zap(S, p, e, s, evo) { // sét đánh e rồi lan sang quân gần đó
    const hit = new Set(); let x = e.x + 30, y = e.y - 420, dmg = s.dmg;
    for (let i = 0; i < s.n && e; i++) { S.events.push({ k: 'bolt', x: e.x, y: e.y, x2: x, y2: y, o: p.id }); hit.add(e.id); x = e.x; y = e.y; hurt(S, p, e, dmg, x, y - 10, { stun: evo ? 0.4 : 0, push: 0.4 }); dmg *= 0.88; e = closest(S, x, y, s.r, hit); }
  }
  function aimHorse(S, s) { // nhảy tới chỗ đông nhất trong 8 hướng
    const e = closest(S, s.x, s.y, 1e9), J = 104 * reach(s.p), a0 = e ? Math.atan2(e.y - s.y, e.x - s.x) : S.rnd() * TAU; let best = -1e9, bx = s.x, by = s.y;
    for (let i = 0; i < 8; i++) {
      const a = a0 + i / 8 * TAU, L = i || !e ? J : Math.min(J, dist(e, s)), x = s.x + Math.cos(a) * L, y = s.y + Math.sin(a) * L; let n = 0; query(S, x, y, s.r, () => n++);
      const score = n * 100 - (e ? Math.hypot(e.x - x, e.y - y) * 0.2 : 0) + S.rnd() - (S.shots.some(o => o !== s && o.k === 'ngua' && Math.hypot(o.tx - x, o.ty - y) < 50) ? 300 : 0); // hai ngựa không giẫm trùng chỗ
      if (score > best) { best = score; bx = x; by = y; }
    }
    s.sx = s.x; s.sy = s.y; s.tx = bx; s.ty = by; s.u = 0;
  }
  function stepShots(S) {
    for (const s of S.shots.slice()) {
      if (WEAPONS[s.k].own) { KY.buoc(S, s); continue; }
      if (s.k === 'phao' || s.k === 'ngua') { // bay vòng cung rồi đáp
        s.u += DT / (s.k === 'phao' ? 0.55 : 0.24); const u = Math.max(0, Math.min(1, s.u));
        s.x = s.sx + (s.tx - s.sx) * u; s.y = s.sy + (s.ty - s.sy) * u; s.z = Math.sin(u * Math.PI) * (s.k === 'phao' ? 110 : 34); if (s.u < 1) continue;
        S.events.push({ k: s.k === 'phao' ? 'boom' : 'stomp', x: s.x, y: s.y, r: s.r });
        blast(S, s.p, s.x, s.y, s.r, s.dmg, { stun: s.k === 'ngua' && s.evo ? 0.7 : 0 });
        if (s.k === 'phao' && s.evo) { const near = []; query(S, s.x, s.y, 230, e => near.push(e)); for (let n = 0; n < 2 && near.length; n++) { const e = near.splice((S.rnd() * near.length) | 0, 1)[0]; shoot(S, s.p, { k: 'phao', small: true, x: s.x, y: s.y, sx: s.x, sy: s.y, tx: e.x, ty: e.y, z: 0, u: 0, r: 60, dmg: s.dmg * 0.45 }); } }
        if (s.k === 'ngua' && --s.hops > 0) aimHorse(S, s); else s.done = true; continue;
      }
      s.life -= DT; s.x += s.vx * DT; s.y += s.vy * DT;
      if (s.k === 'hoa' || s.k === 'gio') { // vùng sát thương liên tục
        if (s.k === 'gio') query(S, s.x, s.y, s.r * (s.evo ? 2.2 : 1.3), (e, d) => { if (e.type === 'boss' || e.type === 'xe' || d < 6) return; const f = (s.evo ? 85 : 45) * DT / d; e.x += (s.x - e.x) * f; e.y += (s.y - e.y) * f; });
        s.tick -= DT; if (s.tick <= 0) { s.tick = s.k === 'hoa' ? 0.4 : 0.3; blast(S, s.p, s.x, s.y, s.r, s.dmg, { quiet: true }); }
        if (s.life <= 0) s.done = true; continue;
      }
      if (s.home) { const dx = s.p.x - s.x, dy = s.p.y - s.y, d = Math.hypot(dx, dy) || 1; s.vx = dx / d * 560; s.vy = dy / d * 560; if (d < 26 || s.life < -2.5) s.done = true; }
      else if (s.life <= 0) { if (s.k === 'phi') { s.home = true; s.seen.clear(); } else if (s.back) { s.back = false; s.vx = -s.vx; s.vy = -s.vy; s.life = 0.55; s.seen.clear(); } else s.done = true; }
      query(S, s.x, s.y, s.r, e => { if (s.done || s.seen.has(e.id)) return; s.seen.add(e.id); hurt(S, s.p, e, s.dmg, s.x - s.vx * 0.05, s.y - s.vy * 0.05); if (s.left && --s.left <= 0) s.done = true; });
    }
    S.shots = S.shots.filter(s => !s.done);
  }

  // ---- quân địch ----
  const arrow = (S, x, y, a, v, life) => S.eshots.push({ id: S.sid++, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 8, life });
  // ---- trùm: mỗi người một bộ chiêu, đánh lần lượt; dưới nửa máu nổi giận: nhanh hơn, thêm chiêu `gian` ----
  // Vùng sắp nổ (S.vung): báo trước t giây rồi mới gây đòn. cho = chờ thêm rồi mới hiện; bam = lúc hiện thì lấy chỗ người đó đang đứng; dich = trùm nhảy tới đó.
  const baoNo = (S, e, x, y, r, t, o) => S.vung.push(Object.assign({ id: S.sid++, x, y, r, t, T: t, cho: 0, dmg: e.dmg, lord: e.lord }, o));
  const toaTen = (S, e, n, v, life, a0) => { for (let i = 0; i < n; i++) arrow(S, e.x, e.y, (a0 || 0) + i / n * TAU, v, life); S.events.push({ k: 'volley' }); };
  const goiQuan = (S, e, L) => L.forEach((k, i) => { const a = i / L.length * TAU; spawn(S, k, e.x + Math.cos(a) * 85, e.y + Math.sin(a) * 85); });
  const lao = (e, dx, dy, d, tm) => { e.st = 1; e.tm = tm; e.vx = e.vy = 0; e.ax = dx / d; e.ay = dy / d; };
  const dungLai = (e, tm) => { e.st = 3; e.tm = tm; e.vx = e.vy = 0; };
  function tuongTen(S, p, a) { // bức tường tên quét qua chỗ người chơi, chừa một khe rộng để lách
    const N = 19, khe = 4 + (S.rnd() * (N - 9) | 0), c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < N; i++) if (i < khe || i > khe + 3) { const o = (i - (N - 1) / 2) * 32; arrow(S, p.x - c * 340 - n * o, p.y - n * 340 + c * o, a, 165, 4); } S.events.push({ k: 'volley' });
  }
  function hangKiem(S, e, a, tre) { for (let i = 0; i < 11; i++) baoNo(S, e, e.x + Math.cos(a) * (62 + i * 46), e.y + Math.sin(a) * (62 + i * 46), 30, 0.75 + (tre || 0) + i * 0.06, { kiem: 1 }); }
  const CHIEU = { // kho chiêu: (S, trùm, người gần nhất, đang giận, [dx, dy, d])
    // Trương Giác
    set(S, e, p, o) { dungLai(e, 0.6); for (const q of S.live) baoNo(S, e, q.x, q.y, 58, 0.95, { set: 1 }); for (let i = 0; i < (o ? 9 : 6); i++) { const q = pickOne(S, S.live), a = S.rnd() * TAU, r = 80 + S.rnd() * 150; baoNo(S, e, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 58, 1 + i * 0.08, { set: 1 }); } },
    thapset(S, e, p) { dungLai(e, 0.9); const a = S.rnd() * 0.8; for (let j = 0; j < 2; j++) for (let i = -4; i <= 4; i++) if (i || !j) baoNo(S, e, p.x + Math.cos(a + j * Math.PI / 2) * i * 74, p.y + Math.sin(a + j * Math.PI / 2) * i * 74, 40, 1.05 + Math.abs(i) * 0.07, { set: 1 }); },
    // Lữ Bố
    lao1(S, e, p, o, v) { lao(e, ...v, 0.75); }, lao3(S, e, p, o, v) { lao(e, ...v, 0.7); e.lao = 2; },
    quet(S, e) { dungLai(e, 0.9); baoNo(S, e, e.x, e.y, 165, 0.85, { quet: 1 }); }, quetlao(S, e, p, o, v) { baoNo(S, e, e.x, e.y, 200, 0.95, { quet: 1 }); lao(e, ...v, 1.05); e.lao = 3; },
    // Viên Thiệu
    mua(S, e) { dungLai(e, 0.6); for (const q of S.live.slice(0, 4)) for (let i = 0; i < 3; i++) { const a = S.rnd() * TAU, r = i ? 125 : 0; for (let j = 0; j < 2; j++) baoNo(S, e, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 82, 1.15 + j * 0.45 + i * 0.1, { dmg: e.dmg * 0.7 }); } },
    tuong(S, e, p) { tuongTen(S, p, S.rnd() * TAU); }, tuong2(S, e, p) { const a = S.rnd() * TAU; tuongTen(S, p, a); tuongTen(S, p, a + Math.PI / 2); },
    // Tào Tháo
    kiem(S, e, p, o, v) { dungLai(e, 0.8); const a = Math.atan2(v[1], v[0]); for (let i = o ? -1 : 0; i <= (o ? 1 : 0); i++) hangKiem(S, e, a + i * 0.42); }, kiem7(S, e) { dungLai(e, 1.1); const a = S.rnd() * TAU; for (let i = 0; i < 7; i++) hangKiem(S, e, a + i / 7 * TAU, 0.1); },
    // Tư Mã Ý
    lung(S, e, p) { dungLai(e, 1); baoNo(S, e, p.x - (p.fx || 1) * 95, p.y - (p.fy || 0) * 95, 62, 0.95, { dich: 1 }); },
    an(S, e, p, o) { dungLai(e, 0.5); for (const q of S.live.slice(0, 4)) for (let i = 0; i < (o ? 7 : 5); i++) baoNo(S, e, q.x, q.y, 56, 0.85, { cho: i * 0.38, bam: q }); },
    vongan(S, e, p) { dungLai(e, 0.6); const a = S.rnd() * TAU; for (let i = 0; i < 9; i++) if (i !== 4) { const b = a + i / 9 * TAU; baoNo(S, e, p.x + Math.cos(b) * 135, p.y + Math.sin(b) * 135, 50, 1.2); } baoNo(S, e, p.x, p.y, 88, 1.75); }, // vòng ấn chừa một cửa, giữa vòng nổ sau cùng
    // dùng chung
    toa(S, e, p, o) { toaTen(S, e, o ? 18 : 13, 150, 5, S.rnd()); }, toa3(S, e, p, o) { for (let i = 0; i < (o ? 3 : 2); i++) toaTen(S, e, 10, 125 + i * 40, 4, i * 0.31); },
    quat(S, e, p, o, v) { const a = Math.atan2(v[1], v[0]), n = o ? 4 : 2; for (let i = -n; i <= n; i++) arrow(S, e.x, e.y, a + i * 0.2, 260, 2.4); S.events.push({ k: 'volley' }); },
    xoan(S, e, p, o) { const n = o ? 36 : 26, a = S.rnd() * TAU; for (let i = 0; i < n; i++) arrow(S, e.x, e.y, a + i * 0.52, 95 + i * 5, 4.5); S.events.push({ k: 'volley' }); }, // tên xoắn ốc
    dam(S, e, p) { dungLai(e, 1.05); baoNo(S, e, p.x, p.y, 105, 1, { dich: 1 }); }, // nhảy tới giậm đất
    lan(S, e) { dungLai(e, 1.1); for (let j = 1; j < 4; j++) for (let i = 0; i < j * 7; i++) { const a = i / (j * 7) * TAU; baoNo(S, e, e.x + Math.cos(a) * j * 92, e.y + Math.sin(a) * j * 92, 38, 0.6 + j * 0.3); } }, // sóng nổ lan từ trùm ra
    bay(S, e, p, o) { const a = S.rnd() * TAU, n = o ? 14 : 10; for (let i = 0; i < n; i++) { const b = a + i * 2.4, r = 45 + i * 17; baoNo(S, e, p.x + Math.cos(b) * r, p.y + Math.sin(b) * r, 46, 1.3 + S.rnd() * 0.9); } }, // bẫy rải quanh người
    goitot(S, e) { goiQuan(S, e, ['tot', 'tot', 'tot', 'cung', 'tot', 'tot', 'tot', 'cung']); }, goima(S, e) { goiQuan(S, e, ['ma', 'ma', 'ma', 'ma', 'ma']); }, goicung(S, e) { goiQuan(S, e, ['cung', 'tot', 'cung', 'tot', 'cung', 'tot']); }, goixe(S, e) { goiQuan(S, e, ['xe', 'tot', 'xe', 'tot']); },
  };
  // mỗi tướng khi làm trùm: ba chiêu thường, chiêu cuối chỉ có khi nổi giận. Năm chủ tướng của năm trận đứng đầu; trận vô hạn dùng cả bảng.
  const TRUM = {
    truonggiac: 'set goitot toa thapset', lubo: 'lao3 quet quat quetlao', vienthieu: 'mua tuong goicung tuong2', taothao: 'kiem goima lao1 kiem7', tumay: 'lung an toa3 vongan',
    luubi: 'quet goitot quat kiem', quanvu: 'quet lao1 quat lao3', truongphi: 'dam lao1 lan quetlao', trieuvan: 'lao3 quat lung quetlao', gialuong: 'mua bay set vongan', macsieu: 'lao3 goima quat dam', hoangtrung: 'quat toa mua xoan', nguydien: 'quet lung xoan quetlao', nguyetanh: 'goixe quat bay tuong2',
    hahaudon: 'toa lao1 quat xoan', truonglieu: 'lung lao1 quet lao3', dienvi: 'quet dam xoan lan', huachu: 'dam lan lao1 quetlao', quachgia: 'bay an toa vongan',
    tonsach: 'quat lao3 dam kiem7', tonquyen: 'goima tuong an lan', chudu: 'lan mua xoan thapset', lucton: 'bay lan kiem kiem7', camninh: 'lung quat goixe lao3', thuonghuong: 'tuong mua quat tuong2',
    dieuthuyen: 'xoan an lung vongan', dongtrac: 'dam goixe bay lan', hoada: 'goitot xoan bay an',
    tumaviem: 'dam goitot kiem thapset', doduc: 'quat kiem tuong kiem7', vuongtuan: 'tuong lao1 goixe tuong2', duongho: 'an lan goitot vongan', dangngai: 'lung dam goitot lao3', chunghoi: 'an kiem quet kiem7', vanuong: 'lao3 quet xoan quetlao', nguyenco: 'xoan toa3 mua vongan',
  };
  for (const c in TRUM) TRUM[c] = TRUM[c].split(' ');
  function trumKe(S) { // trận vô hạn: Tư Mã Ý ra trước, sau đó ngẫu nhiên trong cả 36 tướng, ra hết một lượt mới lặp lại
    if (!S.bosses) return S.D.lord; if (!S.conLai.length) S.conLai = Object.keys(TRUM).filter(c => c !== S.lord); return S.conLai.splice(S.rnd() * S.conLai.length | 0, 1)[0];
  }
  function trumDi(S, e, p, dx, dy, d, k) {
    const rage = e.hp < e.maxHp / 2, B = TRUM[e.lord];
    if (rage && !e.gian) { e.gian = true; S.events.push({ k: 'gian', lord: e.lord }); }
    if (e.st === 0) {
      const sp = Math.max(rage ? e.sp * 1.3 : e.sp, d > 420 ? speed(p) * 1.3 / k : 0); /* bị bỏ xa thì phi nước đại đuổi kịp, không cho chạy trốn mãi */ e.vx = dx / d * sp; e.vy = dy / d * sp; if (e.cd > 0) return;
      const L = rage ? [B[3], B[0], B[1], B[2]] : B.slice(0, 3); e.pat = ((e.pat === undefined ? -1 : e.pat) + 1) % L.length; e.cd = rage ? 2 : 2.7; CHIEU[L[e.pat]](S, e, p, rage, [dx, dy, d]);
    } else if (e.tm <= 0) {
      if (e.st === 1) { e.st = 2; e.tm = 0.7; e.vx = e.ax * 460; e.vy = e.ay * 460; }
      else if (e.st === 2 && e.lao > 0) { e.lao--; lao(e, dx, dy, d, 0.42); } else e.st = 0;
    }
  }
  function buocVung(S) {
    for (const h of S.vung) {
      if (h.cho > 0) { h.cho -= DT; if (h.cho <= 0 && h.bam) { h.x = h.bam.x; h.y = h.bam.y; } continue; }
      h.t -= DT; if (h.t > 0) continue; const b = S.boss;
      if (h.dich && b && !b.dead) { b.x = h.x; b.y = h.y; }
      if (h.set) S.events.push({ k: 'bolt', x: h.x, y: h.y, x2: h.x + 30, y2: h.y - 420 });
      if (h.quet) S.events.push({ k: 'slash', x: h.x, y: h.y, a: 0, w: Math.PI, r: h.r, evo: true, m: 'k_' + h.lord });
      S.events.push({ k: 'kyno', x: h.x, y: h.y, r: h.r, m: 'k_' + (h.kiem ? 'taothao' : h.lord), evo: false });
      for (const p of S.live) if (!p.dead && dist(h, p) < h.r + p.r - 6) hitPlayer(S, p, h.dmg);
    }
    S.vung = S.boss && !S.boss.dead ? S.vung.filter(h => h.t > 0) : [];
  }
  function stepEnemy(S, e) {
    const p = nearest(S, e.x, e.y), dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, boss = e.type === 'boss';
    e.flash -= DT; e.x += e.kx * DT; e.y += e.ky * DT; e.kx *= 0.86; e.ky *= 0.86;
    if (e.burn > 0) { const b = Math.floor(e.burn * 2); e.burn -= DT; if (Math.floor(e.burn * 2) !== b) { hurt(S, e.burnP, e, 3, e.x, e.y, { quiet: true }); if (e.dead) return; } }
    if (e.stun > 0) { e.stun -= DT; return; } // choáng: đứng im, không gây sát thương
    let k = 1; if (e.slow > 0) { e.slow -= DT; k = 1 - e.slowBy * (boss ? 0.4 : 1); }
    if (p.B.charm && d < 210) k *= 1 - p.B.charm * (boss ? 0.4 : 1);
    e.tm -= DT; e.cd -= DT;
    if (e.type === 'tot') { e.vx = dx / d * e.sp; e.vy = dy / d * e.sp; }
    else if (e.type === 'ma') { // kỵ binh: phi một đoạn rồi khựng lại quay đầu
      if (e.tm <= 0) { if (e.st) { e.st = 0; e.tm = 0.4; e.vx = e.vy = 0; } else { const a = Math.atan2(dy, dx) + (S.rnd() - 0.5) * 0.7; e.st = 1; e.tm = 0.55; e.vx = Math.cos(a) * e.sp * 2.3; e.vy = Math.sin(a) * e.sp * 2.3; } }
    } else if (e.type === 'cung') { // cung thủ: giữ khoảng cách rồi bắn
      const go = d > 270 ? 1 : d < 190 ? -0.8 : 0; e.vx = dx / d * e.sp * go; e.vy = dy / d * e.sp * go; e.st = go ? 0 : 1;
      if (e.cd <= 0 && d < 340) { e.cd = 3 + S.rnd(); arrow(S, e.x, e.y, Math.atan2(dy, dx), 190, 2.6); }
    } else if (e.type === 'xe') { // lực sĩ: dừng ngắm rồi lao
      if (e.st === 0) { e.vx = dx / d * e.sp; e.vy = dy / d * e.sp; if (e.cd <= 0 && d < 260) { e.st = 1; e.tm = 0.65; e.vx = e.vy = 0; e.ax = dx / d; e.ay = dy / d; } }
      else if (e.tm <= 0) { if (e.st === 1) { e.st = 2; e.tm = 0.7; e.vx = e.ax * 400; e.vy = e.ay * 400; } else { e.st = 0; e.cd = 3; } }
    } else trumDi(S, e, p, dx, dy, d, k);
    e.x += e.vx * k * DT; e.y += e.vy * k * DT;
    if (d > S.spawnR * 1.7 && !boss) { const a = S.rnd() * TAU; e.x = p.x + Math.cos(a) * S.spawnR; e.y = p.y + Math.sin(a) * S.spawnR; }
    if (d < e.r + p.r - 3) hitPlayer(S, p, e.dmg);
  }
  function separate(S) {
    for (const e of S.enemies) {
      if (e.dead || e.type === 'boss' || (e.type === 'xe' && e.st === 2)) continue;
      const cx = Math.floor(e.x / CELL), cy = Math.floor(e.y / CELL);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const a = S.grid.get(key(cx + i, cy + j)); if (!a) continue;
        for (const o of a) {
          if (o.id <= e.id || o.dead || o.type === 'boss') continue;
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
      const r = S.rnd(); spawn(S, S.t > 100 && r < 0.09 ? 'xe' : S.t > 45 && r < 0.26 ? 'ma' : S.t > 75 && r < 0.35 ? 'cung' : 'tot');
    }
    if (S.t >= S.firstBox) { S.firstBox = 1e9; const q = S.live[0] || S.p, a = S.rnd() * TAU; drop(S, { x: q.x + Math.cos(a) * 240, y: q.y + Math.sin(a) * 240, v: 0, box: 1 }); S.events.push({ k: 'boxhint' }); } // rương đầu tiên luôn có, để ai cũng biết
    if (S.waves.length && S.t >= S.waves[0]) { // vòng vây
      S.waves.shift(); if (S.D.endless && !S.waves.length) S.waves.push(S.t + 60); const n = Math.round((26 + m * 8) * Math.sqrt(ramp(S, S.D.n))); // vòng vây tăng chậm hơn, không thì trận 5 chết ngay phút đầu
      const k = S.live.length > 1 ? 0.7 : 1; // nhiều người: mỗi người một vòng vây nhỏ hơn
      for (const q of S.live) for (let i = 0; i < n * k; i++) { const a = i / (n * k) * TAU; spawn(S, 'tot', q.x + Math.cos(a) * 430, q.y + Math.sin(a) * 430); }
      S.events.push({ k: 'wave' });
    }
    if ((!S.boss || S.boss.dead) && S.t >= S.bossAt) { S.bossSpawned = true; if (S.D.endless) S.lord = trumKe(S); S.boss = spawn(S, 'boss'); S.boss.cd = 2.5; S.boss.lord = S.lord; S.events.push({ k: 'boss', lord: S.lord }); }
  }

  // ---- chọn thẻ: lên cấp (box = 0) hoặc mở rương (box = 1..3, mỗi thẻ cộng tới 1..3 cấp) ----
  const canEvolve = (p, k) => { const w = p.weapons[k]; return !!w && !w.evo && w.lv >= WEAPONS[k].max - (p.B.early || 0) && pas(p, EVOS[k].need) > 0; };
  // Tối đa MAX_O ô, tính chung kỹ năng và bổ trợ. Ghép xong thì bổ trợ nhập vào bản tiến hóa: vẫn còn tác dụng ở cấp lúc ghép, không chiếm ô và không mời nâng cấp nữa.
  const merged = (p, k) => Object.keys(p.weapons).some(w => p.weapons[w].evo && EVOS[w].need === k);
  const slots = p => Object.keys(p.weapons).length + Object.keys(p.passives).filter(k => !merged(p, k)).length;
  const oMax = p => p.mo ? Infinity : MAX_O; // p.mo: đã mở giới hạn ô (chỉ trận vô hạn)
  // Trận vô hạn: đủ 6 ô và không còn gì để nâng hay ghép thì mở giới hạn, mở rồi thì giữ tới hết ván.
  function moO(S, p) {
    if (!S.D.endless || p.mo || slots(p) < MAX_O || Object.keys(p.weapons).some(k => canEvolve(p, k) || (!p.weapons[k].evo && p.weapons[k].lv < WEAPONS[k].max)) || Object.keys(p.passives).some(k => !merged(p, k) && p.passives[k] < PASSIVES[k].max)) return;
    p.mo = true; S.events.push({ k: 'moo', p: p.id });
  }
  function offer(S, p, box) {
    const add = box ? BOXES[box].add : 1, pool = [], free = oMax(p) - slots(p), want = 3 + (p.B.cards || 0), raw = Object.keys(p.weapons).filter(w => !p.weapons[w].evo);
    // còn đúng một ô mà chưa cặp nào ghép được: chỉ mời thứ ghép được với đồ đang có, để không bao giờ kẹt đầy ô mà không ghép được
    const last = free === 1 && raw.length && !raw.some(w => pas(p, EVOS[w].need)), fits = k => WEAPONS[k] ? pas(p, EVOS[k].need) > 0 : raw.some(w => EVOS[w].need === k), room = k => free > 0 && (!last || fits(k));
    const helps = k => Object.keys(p.weapons).some(w => EVOS[w].need === k && !p.weapons[w].evo); // trợ lực để tiến hóa thì dễ gặp hơn
    for (const k in WEAPONS) { const w = p.weapons[k], lv = w ? w.lv : 0; if (WEAPONS[k].own && !w) continue; if (lv < WEAPONS[k].max && !(w && w.evo) && (lv || room(k))) pool.push({ kind: 'w', k, from: lv, lv: Math.min(WEAPONS[k].max, lv + add), w: lv ? 3.2 : 0.75 }); }
    for (const k in PASSIVES) { const lv = pas(p, k); if (!merged(p, k) && lv < PASSIVES[k].max && (lv || room(k))) pool.push({ kind: 'p', k, from: lv, lv: Math.min(PASSIVES[k].max, lv + add), w: (lv ? 0.9 : 0.45) * (!lv && helps(k) ? 5 : 1) }); } // bổ trợ còn thiếu để ghép: dễ gặp gấp 5
    const out = [];
    for (const k in EVOS) if (canEvolve(p, k) && out.length < want) out.push({ kind: 'evo', k, from: 0, lv: 0 });
    // kỹ năng đã cấp 4 trở lên mà thiếu bổ trợ để ghép: chắc chắn mời một thẻ bổ trợ đó
    const thieu = Object.keys(p.weapons).filter(w => p.weapons[w].lv >= 4 && !p.weapons[w].evo && !pas(p, EVOS[w].need)).map(w => EVOS[w].need), gi = pool.findIndex(c => c.kind === 'p' && thieu.includes(c.k)); if (gi >= 0 && out.length < want) out.push(pool.splice(gi, 1)[0]);
    while (out.length < want && pool.length) {
      let r = S.rnd() * pool.reduce((a, c) => a + c.w, 0), i = 0; while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
      out.push(pool.splice(i, 1)[0]);
    }
    if (!out.length && S.D.endless) { p.choices = []; p.power += 0.03; if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + 30); S.events.push({ k: 'up', p: p.id }); return; } // vô hạn, mọi thứ đã tối đa: tự mạnh thêm, khỏi dừng trận
    if (!out.length) out.push({ kind: 'heal', k: 'heal', from: 0, lv: 0 });
    p.choices = out; p.box = box || 0; S.mode = 'levelup'; S.events.push({ k: 'level', p: p.id });
  }
  function reroll(S, pid) { const p = S.players[pid || 0]; if (S.mode !== 'levelup' || !p.choices.length || p.rerolls <= 0) return false; p.rerolls--; offer(S, p, p.box); return true; }
  function choose(S, i, pid) {
    const p = S.players[pid || 0], c = p.choices[i]; if (S.mode !== 'levelup' || !c) return false;
    if (c.kind === 'w') { if (p.weapons[c.k]) p.weapons[c.k].lv = c.lv; else p.weapons[c.k] = { lv: c.lv, cd: 0.3 }; }
    else if (c.kind === 'evo') { const w = p.weapons[c.k]; w.evo = true; w.lv = WEAPONS[c.k].max; w.cd = 0.3; S.events.push({ k: 'evolve', p: p.id, w: c.k }); }
    else if (c.kind === 'p') { const n = c.lv - pas(p, c.k); p.passives[c.k] = c.lv; if (c.k === 'mau') { p.maxHp += 20 * n; if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + 20 * n); } }
    else if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + 30);
    moO(S, p); p.choices = []; p.inv = Math.max(p.inv, 0.6); resume(S); return true;
  }
  function resume(S) { if (S.mode === 'levelup' && S.players.every(q => !q.choices.length)) { S.mode = 'play'; checkLevel(S); } } // cả đội chọn xong mới chạy tiếp
  function checkLevel(S) {
    const p = S.p; if (S.mode !== 'play') return; let box = 0;
    if (S.boxes.length) box = S.boxes.shift(); else if (p.xp >= p.next && S.t - S.lvAt >= LV_GAP) { S.lvAt = S.t; p.xp -= p.next; p.level++; p.next = need(S, p.level); for (const q of S.live) if (q.B.lvheal) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * q.B.lvheal); } else return;
    for (const q of S.players) if (!q.gone) offer(S, q, box);
  }
  function leave(S, pid) { const p = S.players[pid]; if (!p || p.gone) return; p.gone = true; p.choices = []; S.live = S.live.filter(q => q !== p); checkOver(S); resume(S); }

  // một người: step(S, ix, iy). Chơi nhóm: đặt ix, iy cho từng players[i] rồi gọi step(S)
  function step(S, ix, iy) {
    if (S.mode !== 'play') return;
    if (ix !== undefined) { S.p.ix = ix; S.p.iy = iy; }
    S.t += DT; S.later = []; const live = S.live = S.players.filter(p => !p.dead && !p.gone);
    for (const p of live) {
      const l = Math.hypot(p.ix, p.iy), B = p.B; p.inv -= DT; p.shoutCd -= DT; p.moving = l > 0.1;
      if (p.moving) { const n = Math.max(1, l), sp = speed(p); p.x += p.ix / n * sp * DT; p.y += p.iy / n * sp * DT; p.fx = p.ix / l; p.fy = p.iy / l; }
      p.hp = Math.min(p.maxHp, p.hp + (0.35 + (B.regen || 0) + 0.5 * pas(p, 'thuoc')) * DT);
      if (B.flow) p.da = p.moving ? Math.min(4, p.da + DT) : Math.max(0, p.da - DT * 4);
      if (B.farm && S.t >= (p.vu + 1) * 60) { p.vu++; p.maxHp += B.farm; p.hp += B.farm; }
      if (B.share) for (const q of live) if (q !== p && dist(q, p) < 220) q.hp = Math.min(q.maxHp, q.hp + B.share * DT);
    }
    director(S); rebuild(S);
    for (const e of S.enemies) if (!e.dead) stepEnemy(S, e);
    separate(S); rebuild(S);
    for (const p of live) {
      if (p.dead) continue; const B = p.B; if (B.crowd) { p.vay = 0; query(S, p.x, p.y, 150, () => p.vay++); }
      for (const k in p.weapons) { const w = p.weapons[k]; if (k === 'khien' && p.shield) continue; w.cd -= DT; if (w.cd <= 0) w.cd = FIRE[k](S, p, stat(p, k), !!w.evo) ? (k === 'batquai' ? 0.1 : cooldown(p, k)) : 0.2; }
      if (!B.storm && !B.volley) continue;
      p.extra -= DT; if (p.extra > 0) continue; p.extra = B.storm || B.volley;
      if (B.storm) { const c = within(S, p, 420); if (c.length) zap(S, p, pickOne(S, c), { n: 1, r: 1, dmg: 32 }); }
      else for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + S.t; shoot(S, p, { k: 'no', x: p.x, y: p.y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, life: 0.6, r: 9, dmg: 16, left: 2, seen: new Set() }); }
    }
    stepShots(S);
    for (let i = 0; i < S.later.length && i < 40; i++) { const [p, x, y, r, dmg, o] = S.later[i]; blast(S, p, x, y, r, dmg, o); } // nổ phụ để cuối bước, tránh gọi lồng nhau
    for (const s of S.eshots) { s.x += s.vx * DT; s.y += s.vy * DT; s.life -= DT; for (const p of live) if (s.life > 0 && dist(s, p) < s.r + p.r - 3) { hitPlayer(S, p, 12 * ramp(S, S.D.dmg) * S.pain * grow(S, 1.25)); s.life = 0; } }
    S.eshots = S.eshots.filter(s => s.life > 0); if (S.vung.length) buocVung(S);
    for (const g of S.gems) {
      const p = nearest(S, g.x, g.y), dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1;
      if (d < 75 * (1 + 0.35 * pas(p, 'luong'))) g.pull = Math.max(g.pull, 180);
      if (g.pull) { g.pull += 900 * DT; const m = Math.min(d, g.pull * DT); g.x += dx / d * m; g.y += dy / d * m; }
      if (d >= 18) continue; g.done = true;
      if (g.box) openBox(S, p, g);
      else if (g.coin) { const v = gain(S, g.coin, p); S.events.push({ k: 'coin', p: p.id, x: p.x, y: p.y - 50, v }); }
      else { if (g.heal) p.hp = Math.min(p.maxHp, p.hp + g.heal * (1 + (p.B.kind || 0))); else S.p.xp += g.v * (1 + (p.B.wise || 0)); S.events.push({ k: g.heal ? 'heal' : 'gem', p: p.id }); }
    }
    S.gems = S.gems.filter(g => !g.done); S.enemies = S.enemies.filter(e => !e.dead);
    for (const p of S.players) if (p.dead && !p.gone) { // đồng đội đứng cạnh 3 giây thì được cứu dậy
      p.rev = Math.max(0, p.rev + (S.players.some(q => !q.dead && !q.gone && dist(q, p) < 75) ? DT / 3 : -DT / 6));
      if (p.rev >= 1) { p.dead = false; p.rev = 0; p.hp = p.maxHp / 2; p.inv = 2; S.events.push({ k: 'revive', p: p.id, x: p.x, y: p.y }); }
    }
    checkLevel(S);
  }
  root.Sim = { DT, CELL, BOSS_TIME, CHARS, SIDES, WEAPONS, EVOS, PASSIVES, BOXES, ENEMIES, DIFFS, SHOP, MAX_O, oMax, slots, merged, isChar, create, step, choose, reroll, leave, speed, stat, orbit, spawn, TRUM, CHIEU };
})(typeof window !== 'undefined' ? window : globalThis);
