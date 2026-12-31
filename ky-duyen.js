// Ngựa chiến (mua ở cửa hàng) và kỳ duyên (buff ẩn khi chơi nhóm). Nạp TRƯỚC sim.js. Mọi chỉ số ở đây được CỘNG vào buff của tướng (p.B) lúc vào trận, tên phải trùng với tên dùng trong sim.js.
(function (root) {
  'use strict';
  // chu: cưỡi đúng chủ thì các số trong b tăng gấp rưỡi. thoat, huc không nhân. Tướng nào cũng phải có ít nhất một con hợp. cao: cỡ vẽ, yen: mặt yên cao hơn đất bao nhiêu, lech: yên lệch về phía đầu bao nhiêu (bỏ trống: 70, 43, -3)
  const NGUA = {
    xichtho: { name: 'Xích Thố', gia: 900, desc: 'Chạy nhanh hơn 14%, né 8% đòn đánh. Đang chạy thì cứ 4 giây húc văng quân chắn đường', b: { pace: 0.14, dodge: 0.08 }, huc: 4, chu: ['lubo', 'quanvu'], bui: '#ff7a3c' },
    dichlu: { name: 'Đích Lư', gia: 800, desc: 'Dưới 35% máu thì chịu đòn nhẹ hơn 35%. Mỗi ván một lần, đòn kết liễu chỉ để lại 1 máu rồi ngựa phóng thoát', b: { nguy: 0.35, pace: 0.04 }, thoat: 1, chu: ['luubi'], bui: '#9fe8c0' },
    tuyetanh: { name: 'Tuyệt Ảnh', gia: 600, desc: 'Công thủ cân bằng: sát thương +8%, chịu đòn nhẹ hơn 8%, chạy nhanh hơn 5%', b: { dmg: 0.08, giam: 0.08, pace: 0.05 }, chu: ['taothao'], bui: '#8fb8ff' },
    hacvan: { name: 'Hắc Vân', gia: 700, desc: 'Xông trận lì đòn: máu tối đa +26%, chí mạng +5%, chạy nhanh hơn 5%', b: { hp: 26, crit: 0.05, pace: 0.05 }, chu: ['truongphi', 'truonglieu', 'truongcap'], bui: '#b7a6d8' },
    traohoang: { name: 'Trảo Hoàng Phi Điện', gia: 500, desc: 'Vàng nhận được +25%, kinh nghiệm +8%, chạy nhanh hơn 5%', b: { greed: 0.25, wise: 0.08, pace: 0.05 }, chu: ['taothao', 'tonquyen'], bui: '#ffe08a' },
    chieuda: { name: 'Chiếu Dạ Ngọc Sư Tử', gia: 700, desc: 'Mọi kỹ năng ra đòn nhanh hơn 7%, chạy nhanh hơn 7%', b: { haste: 0.07, pace: 0.07 }, chu: ['trieuvan', 'macsieu', 'khuongduy'], bui: '#eaf6ff' },
    lyphisa: { name: 'Lý Phi Sa', gia: 650, desc: 'Cuốn cát mà chạy: chạy nhanh hơn 9%, tầm và cỡ chiêu +5%, tầm hút kinh nghiệm +25%', b: { pace: 0.09, area: 0.05, hut: 0.25 }, chu: ['macsieu'], bui: '#e0b878' },
    khoaihang: { name: 'Khoái Hàng', gia: 700, desc: 'Bền bỉ như sóng: mỗi giây hồi 0,35% máu tối đa, máu tối đa +14%, chạy nhanh hơn 5%', b: { regen: 0.35, hp: 14, pace: 0.05 }, chu: ['tonquyen', 'camninh'], bui: '#5fd8d0' },
    kinhpham: { name: 'Kinh Phàm', gia: 750, desc: 'Nhẹ như buồm gió: né 7% đòn đánh, kỹ năng ra đòn nhanh hơn 4%, chạy nhanh hơn 6%', b: { dodge: 0.07, haste: 0.04, pace: 0.06 }, chu: ['hahaudon', 'thuonghuong', 'chanco'], bui: '#ff9ad0' },
    hanhuyet: { name: 'Hãn Huyết Đại Uyển', gia: 900, desc: 'Khát máu: sát thương +7%, chí mạng +4%, cứ hạ đủ 12 quân thì hồi 1% máu, chạy nhanh hơn 4%', b: { dmg: 0.07, crit: 0.04, leech: 1, pace: 0.04 }, chu: ['dongtrac', 'vienthieu', 'hoahung'], bui: '#c8283a' },
    bontieu: { name: 'Bôn Tiêu', gia: 700, desc: 'Sừng bạc đạp sao mà chạy: sát thương lên quân ở xa +14%, chí mạng +4%, chạy nhanh hơn 6%', b: { far: 0.14, crit: 0.04, pace: 0.06 }, chu: ['hoangtrung', 'truonggiac'], bui: '#8a8cff', cao: 66, yen: 35, lech: 8 },
    otruy: { name: 'Ô Truy', gia: 800, desc: 'Giáp sắt phủ kín: máu tối đa +22%, chịu đòn nhẹ hơn 6%, chạy nhanh hơn 3%', b: { hp: 22, armor: 1.2, pace: 0.03 }, chu: ['huachu', 'dangngai'], bui: '#8d8f98', cao: 70, yen: 47, lech: 0 },
    phienvu: { name: 'Phiên Vũ', gia: 700, desc: 'Nhẹ tựa lông vũ: né 5% đòn đánh, mỗi giây hồi 0,3% máu tối đa, chạy nhanh hơn 6%', b: { dodge: 0.05, regen: 0.3, pace: 0.06 }, chu: ['dieuthuyen', 'hoada', 'duongho', 'nguyenco', 'tieukieu', 'tatu'], bui: '#b8f0cf', cao: 60, yen: 40, lech: 6 },
    truydien: { name: 'Truy Điện', gia: 750, desc: 'Càng chạy càng hăng: mỗi phút trôi qua sát thương +1,2%, kỹ năng ra đòn nhanh hơn 3%, chạy nhanh hơn 9%', b: { patient: 0.012, haste: 0.03, pace: 0.09 }, chu: ['tumay', 'chunghoi'], bui: '#ffe93a', cao: 54, yen: 36, lech: 5 },
    duhuy: { name: 'Du Huy', gia: 650, desc: 'Kỳ lân mang điềm lành: kinh nghiệm +10%, kỹ năng ra đòn nhanh hơn 4%, sát thương +4%, máu tối đa +10%, chạy nhanh hơn 4%', b: { wise: 0.1, haste: 0.04, dmg: 0.04, hp: 10, pace: 0.04 }, chu: ['gialuong', 'quachgia', 'tumaviem', 'giahu'], bui: '#ffc83d', cao: 73, yen: 37, lech: 5 },
    mocma: { name: 'Thần Cơ Mộc Mã', gia: 750, desc: 'Ngựa gỗ chạy bằng bánh răng: kỹ năng ra đòn nhanh hơn 6%, tầm và cỡ chiêu +4%, máu tối đa +16%, chạy nhanh hơn 4%', b: { haste: 0.06, area: 0.04, hp: 16, pace: 0.04 }, chu: ['nguyetanh', 'vuongtuan'], bui: '#8fcf4a', cao: 74, yen: 43, lech: 1 },
    hoanham: { name: 'Hỏa Nham Câu', gia: 800, desc: 'Mình đá ruột lửa: kỹ năng ra đòn nhanh hơn 5%, sát thương +5%, máu tối đa +16%, chạy nhanh hơn 4%', b: { haste: 0.05, dmg: 0.05, hp: 16, pace: 0.04 }, chu: ['tonsach', 'chudu', 'lucton'], bui: '#ff5a1c', cao: 66, yen: 47, lech: -7 },
    bacmac: { name: 'Bắc Mạc Cuồng Câu', gia: 700, desc: 'Mãnh thú phương bắc: máu càng ít đánh càng đau, tối đa +18%, sát thương +4%, máu tối đa +12%, chạy nhanh hơn 4%', b: { rage: 0.18, dmg: 0.04, hp: 12, pace: 0.04 }, chu: ['nguydien', 'dienvi', 'doduc', 'vanuong'], bui: '#b98a5c', cao: 70, yen: 41, lech: 1 },
    hoatong: { name: 'Hoa Tông Hổ Câu', gia: 750, desc: 'Vằn hổ bờm đỏ, thấy trùm là chồm tới: sát thương lên trùm +8%, sát thương +5%, máu tối đa +12%, chạy nhanh hơn 5%', b: { trum: 0.08, dmg: 0.05, hp: 12, pace: 0.05 }, chu: ['tonkien', 'thaisutu', 'lamong'], bui: '#ffa93c', cao: 70, yen: 42, lech: 5 },
    manbao: { name: 'Nam Man Báo Câu', gia: 750, desc: 'Mãnh thú rừng nam: máu tối đa +16%, phản đòn 10% máu tối đa, mỗi giây hồi 0,2% máu tối đa, sát thương +3%, chạy nhanh hơn 5%', b: { hp: 16, thorn: 10, regen: 0.2, dmg: 0.03, pace: 0.05 }, chu: ['manhhoach', 'chucdung'], bui: '#35d8c8', cao: 72, yen: 42, lech: 3 },
  };
  const isNgua = k => typeof k === 'string' && Object.hasOwn(NGUA, k);
  // Tứ Tượng: hình cưỡi thưởng cho người trụ lâu ở trận 5, đơn hay nhóm. Chỉ đổi hình, chỉ số vẫn theo ngựa đang cưỡi. moc: giây phải trụ; hang: hàng trong anh/than.png (cat-than.py); cao: cỡ vẽ cả ô; yen: yên cao hơn đáy ô bao nhiêu; bay: lơ lửng cách đất bao nhiêu
  const THAN = {
    huyenvu: { name: 'Huyền Vũ', moc: 1200, hang: 0, cao: 74, yen: 41, bay: 0, bui: '#5fb8ff' }, bachho: { name: 'Bạch Hổ', moc: 1500, hang: 1, cao: 80, yen: 43, bay: 0, bui: '#eaf6ff' },
    chutuoc: { name: 'Chu Tước', moc: 1800, hang: 2, cao: 92, yen: 53, bay: -9, bui: '#ff8a2c' }, thanhlong: { name: 'Thanh Long', moc: 2100, hang: 3, cao: 88, yen: 44, bay: 8, bui: '#5fe8ff' },
  }, isThan = k => typeof k === 'string' && Object.hasOwn(THAN, k), thanMoi = (t, co) => Object.keys(THAN).filter(k => t >= THAN[k].moc && !co.includes(k)), thanKe = co => Object.keys(THAN).find(k => !co.includes(k)) || '';

  // Kỳ duyên: đủ các tướng trong `t` cùng một đội thì mọi người trong nhóm đó được b suốt trận; đứng gần nhau thì hợp kích `kieu` tự nổ ra.
  const D = (k, t, ten, goi, chi, b, kieu, mau) => ({ k, t: t.split(' '), ten, goi, chi, b, kieu, mau });
  const DUYEN = [
    D('mynhan', 'lubo dieuthuyen', 'Anh hùng mỹ nhân', 'Điệu múa dưới trăng làm vị tướng mạnh nhất thiên hạ xiêu lòng', 'Sát thương +10%', { dmg: 0.1 }, 'me', '#ff8fc0'),
    D('daovien', 'luubi quanvu truongphi', 'Đào viên kết nghĩa', 'Ba người thề dưới vườn đào', 'Sát thương +10%, mỗi giây hồi 0,6% máu tối đa', { dmg: 0.1, regen: 0.6 }, 'chem', '#ffb3c8'),
    D('canuoc', 'luubi gialuong', 'Như cá gặp nước', 'Ba lần tới lều tranh mới gặp', 'Ra đòn nhanh hơn 6%', { haste: 0.06 }, 'hoi', '#8fe0ff'),
    D('longphung', 'luubi thuonghuong', 'Long phụng trình tường', 'Hỉ sự bên bờ sông của chúa Thục', 'Chịu đòn nhẹ hơn 5%', { armor: 1 }, 'khien', '#ff9a8a'),
    D('cuuchua', 'trieuvan truongphi', 'Trường Bản song hùng', 'Một người phá vây, một người chặn cầu', 'Chí mạng +6%', { crit: 0.06 }, 'chem', '#cfe6ff'),
    D('phuthe', 'gialuong nguyetanh', 'Phu thê kỳ tài', 'Chủ nhân quạt lông và người chế trâu gỗ', 'Tầm và cỡ kỹ năng +8%', { area: 0.08 }, 'ten', '#a8f0c8'),
    D('dichthu', 'gialuong tumay', 'Kỳ phùng địch thủ', 'Tiếng đàn trên thành trống dọa lui đại quân', 'Kinh nghiệm +8%', { wise: 0.08 }, 'bang', '#b9a8ff'),
    D('dongphong', 'gialuong chudu', 'Gió đông Xích Bích', 'Muôn việc đủ cả, chỉ thiếu gió', 'Sát thương +7%', { dmg: 0.07 }, 'lua', '#ff8a3c'),
    D('songbich', 'tonsach chudu', 'Giang Đông song bích', 'Đôi bạn thân cùng tuổi dựng nghiệp Giang Đông', 'Sát thương +8%', { dmg: 0.08 }, 'lua', '#ffa24a'),
    D('tongia', 'tonsach tonquyen thuonghuong', 'Tôn gia tam kiệt', 'Ba anh em một nhà ở phương nam', 'Máu tối đa +25%, chạy nhanh hơn 5%', { hp: 25, pace: 0.05 }, 'ten', '#ff7d5c'),
    D('hoacong', 'chudu lucton', 'Hỏa công truyền đời', 'Hai đô đốc cùng thắng nhờ một thứ', 'Tầm và cỡ kỹ năng +7%', { area: 0.07 }, 'lua', '#ff6a2a'),
    D('kiepdoanh', 'camninh tonquyen', 'Cẩm Phàm về Ngô', 'Trăm kỵ binh, đêm tối, tiếng chuông', 'Rương rơi nhiều hơn 15%', { loot: 0.15 }, 'chem', '#ffd257'),
    D('tieudao', 'truonglieu tonquyen', 'Bến Tiêu Dao', 'Trẻ con Giang Đông nghe tên người này là nín khóc', 'Chạy nhanh hơn 6%', { pace: 0.06 }, 'bang', '#9ec8ff'),
    D('cotri', 'quanvu truonglieu', 'Cố tri hai chiến tuyến', 'Người khuyên hàng trên núi đất', 'Chí mạng +5%', { crit: 0.05 }, 'chem', '#a5e8a0'),
    D('caoxuong', 'quanvu hoada', 'Cạo xương trị độc', 'Vừa đánh cờ vừa để thầy thuốc chữa tay', 'Mỗi giây hồi 0,7% máu tối đa', { regen: 0.7 }, 'hoi', '#9ff0b0'),
    D('laotuong', 'hoangtrung quanvu', 'Nghĩa đấu Trường Sa', 'Mũi tên chỉ bắn trúng chòm tua mũ', 'Sát thương +7%', { dmg: 0.07 }, 'ten', '#ffd98a'),
    D('truongsa', 'hoangtrung nguydien', 'Trường Sa về Thục', 'Người cứu vị lão tướng khỏi bị chém', 'Máu tối đa +20%', { hp: 20 }, 'chem', '#e8c08a'),
    D('loay', 'macsieu huachu', 'Lõa y ác đấu', 'Đánh hăng tới mức cởi cả giáp', 'Ra đòn nhanh hơn 6%', { haste: 0.06 }, 'khien', '#ffc09a'),
    D('hove', 'dienvi huachu', 'Hổ vệ song hùng', 'Hai cận vệ khỏe nhất doanh Tào', 'Chịu đòn nhẹ hơn 5%', { armor: 1 }, 'khien', '#e0b070'),
    D('uyenthanh', 'taothao dienvi', 'Hộ chúa Uyển Thành', 'Một người chặn cửa cho chúa công chạy thoát', 'Mỗi giây hồi 0,6% máu tối đa', { regen: 0.6 }, 'khien', '#c8a0ff'),
    D('triky', 'taothao quachgia', 'Tri kỷ quân thần', 'Nếu người ấy còn, đã không thua ở Xích Bích', 'Kinh nghiệm +8%', { wise: 0.08 }, 'bang', '#a0c0ff'),
    D('dongtong', 'taothao hahaudon', 'Tào Hạ Hầu một nhà', 'Người ngồi chung xe với chúa công', 'Máu tối đa +20%', { hp: 20 }, 'chem', '#8fa8ff'),
    D('quando', 'taothao vienthieu', 'Quan Độ tranh hùng', 'Bạn thuở nhỏ, địch thủ lúc lớn', 'Vàng +15%', { greed: 0.15 }, 'ten', '#ffd23f'),
    D('nghiaphu', 'lubo dongtrac', 'Nghĩa phụ nghĩa tử', 'Tình cha con đổi bằng một con ngựa', 'Sát thương +8%', { dmg: 0.08 }, 'chem', '#ff5a4a'),
    D('lienhoan', 'dongtrac dieuthuyen', 'Liên hoàn kế', 'Kế của quan Tư đồ họ Vương', 'Vàng +15%', { greed: 0.15 }, 'me', '#e890ff'),
    D('loanthe', 'truonggiac dongtrac', 'Loạn thế gian hùng', 'Trời xanh đã chết, kinh thành bốc cháy', 'Sát thương +7%', { dmg: 0.07 }, 'set', '#ffe45a'),
    D('phuthuy', 'truonggiac hoada', 'Phù thủy và thần y', 'Kẻ chữa bệnh bằng bùa, người chữa bằng thuốc', 'Mỗi giây hồi 0,6% máu tối đa', { regen: 0.6 }, 'hoi', '#d8f08a'),
    D('mautu', 'tumaviem nguyenco', 'Mẫu tử nhà Tấn', 'Người mẹ hiền của vị vua khai quốc', 'Kinh nghiệm +8%', { wise: 0.08 }, 'hoi', '#f4e6ff'),
    D('tiencu', 'duongho doduc', 'Tiến cử hiền tài', 'Người trước khi mất xin vua dùng người sau', 'Sát thương +7%', { dmg: 0.07 }, 'khien', '#b0e0a0'),
    D('dietngo', 'doduc vuongtuan', 'Lưỡng lộ diệt Ngô', 'Một người đường bộ, một người đường sông', 'Ra đòn nhanh hơn 6%', { haste: 0.06 }, 'lua', '#ff9050'),
    D('nhisi', 'dangngai chunghoi', 'Nhị sĩ tranh công', 'Hai người cùng vào Thục, không ai trở về', 'Sát thương +8%', { dmg: 0.08 }, 'set', '#c0a0ff'),
    D('vetan', 'vanuong tumaviem', 'Dũng tướng về Tấn', 'Tay roi sắt một mình bảy lần xông vào truy binh', 'Chí mạng +6%', { crit: 0.06 }, 'chem', '#ffb060'),
    D('tochu', 'tumay tumaviem', 'Tổ tôn đại nghiệp', 'Ông gieo hạt, cháu hái quả', 'Kinh nghiệm +8%', { wise: 0.08 }, 'set', '#d0b0ff'),
  ];
  // Kỳ duyên nhóm: chỉ cần đủ `can` tướng KHÁC NHAU trong danh sách `t`, không cần đủ cả danh sách; ai trong danh sách cũng được cộng. t = '*': tướng nào cũng tính.
  const N = (k, can, t, ...x) => Object.assign(D(k, t, ...x), { can, moi: t === '*' });
  DUYEN.push(
    N('nguho', 4, 'quanvu truongphi trieuvan macsieu hoangtrung', 'Ngũ hổ tướng', 'Năm con hổ dưới cờ nhà Hán', 'Sát thương +6%', { dmg: 0.06 }, 'tran', '#ffb04a'),
    N('muusi', 4, 'gialuong chudu tumay quachgia lucton doduc chunghoi nguyetanh', 'Mưu sĩ luận thiên hạ', 'Ngồi trong trướng mà định thắng thua ngoài nghìn dặm', 'Tầm và cỡ kỹ năng +5%', { area: 0.05 }, 'hut', '#b0a4ff'),
    N('vannhan', 4, 'lubo quanvu truongphi dienvi huachu macsieu tonsach vanuong nguydien hahaudon', 'Mãnh tướng xung trận', 'Mỗi người một mình chống nổi cả vạn quân', 'Chí mạng +4%', { crit: 0.04 }, 'chem', '#ff7a5a'),
    N('xungde', 4, 'taothao luubi tonquyen vienthieu dongtrac tumaviem truonggiac tonsach', 'Quần hùng tranh đỉnh', 'Ai cũng muốn ngồi lên chiếc ngai ấy', 'Vàng +10%', { greed: 0.1 }, 'tran', '#ffe07a'),
    N('tumy', 4, 'dieuthuyen thuonghuong nguyetanh nguyenco', 'Tứ mỹ hội ngộ', 'Bốn giai nhân của bốn phương trời', 'Mỗi giây hồi 0,4% máu tối đa', { regen: 0.4 }, 'me', '#ffa8d8'),
    N('thietky', 4, 'macsieu trieuvan truonglieu lubo vanuong quanvu tonsach hahaudon', 'Thiết kỵ liên doanh', 'Vó ngựa tới trước, tiếng trống tới sau', 'Chạy nhanh hơn 5%', { pace: 0.05 }, 'chem', '#d8c8a0'),
    N('thanxa', 4, 'hoangtrung thuonghuong lubo vienthieu camninh trieuvan', 'Thần xạ tranh tài', 'Một mũi tên trúng ngọn kích ngoài viên môn', 'Chí mạng +4%', { crit: 0.04 }, 'ten', '#ffe6a0'),
    N('bienlua', 4, 'chudu lucton gialuong vuongtuan dongtrac taothao', 'Biển lửa Tam Quốc', 'Lạc Dương, Ô Sào, Xích Bích, Di Lăng', 'Sát thương +5%', { dmg: 0.05 }, 'lua', '#ff7030'),
    N('truonggiang', 4, 'chudu gialuong taothao camninh luubi quanvu truonglieu trieuvan lucton', 'Đại chiến Trường Giang', 'Ba nhà gặp nhau trên một dòng sông', 'Ra đòn nhanh hơn 4%', { haste: 0.04 }, 'lua', '#ff9a50'),
    N('holao', 4, 'lubo dongtrac luubi quanvu truongphi taothao vienthieu', 'Hổ Lao quan', 'Mười tám lộ chư hầu trước một cửa ải', 'Sát thương +5%', { dmg: 0.05 }, 'tran', '#ff6a6a'),
    N('vanthuyen', 4, 'camninh chudu vuongtuan lucton tonquyen doduc tonsach', 'Vạn thuyền xuôi dòng', 'Buồm gấm che kín mặt sông', 'Chạy nhanh hơn 5%', { pace: 0.05 }, 'bang', '#7ad0ff'),
    N('quytan', 4, 'tumay dangngai chunghoi doduc vuongtuan duongho tumaviem vanuong nguyenco', 'Thiên hạ về một mối', 'Chia lâu ắt hợp', 'Kinh nghiệm +6%', { wise: 0.06 }, 'set', '#d8c0ff'),
    N('hochua', 4, 'dienvi huachu trieuvan truongphi camninh nguydien quanvu hahaudon', 'Liều chết hộ chúa', 'Còn người thì còn cờ', 'Chịu đòn nhẹ hơn 3%', { armor: 0.6 }, 'khien', '#e8d090'),
    N('cuukho', 4, 'luubi hoada duongho nguyenco truonggiac gialuong', 'Cứu khổ phò nguy', 'Thương dân như con', 'Mỗi giây hồi 0,4% máu tối đa', { regen: 0.4 }, 'cuu', '#a0f0b0'),
    N('thucdao', 4, 'dangngai chunghoi luubi gialuong nguydien hoangtrung macsieu', 'Đường vào đất Thục', 'Khó hơn đường lên trời xanh', 'Máu tối đa +15%', { hp: 15 }, 'bang', '#a8c8b0'),
    N('kinhchau', 4, 'quanvu lucton luubi tonquyen gialuong chudu taothao hoangtrung', 'Tranh đoạt Kinh Châu', 'Mượn thì dễ, trả thì khó', 'Rương rơi nhiều hơn 10%', { loot: 0.1 }, 'hut', '#c8e07a'),
    N('datam', 4, 'lubo dongtrac tumay chunghoi nguydien vienthieu taothao', 'Dã tâm ngút trời', 'Không ai chịu đứng dưới ai', 'Sát thương +5%', { dmg: 0.05 }, 'set', '#c07aff'),
    N('khanvang', 4, 'truonggiac luubi quanvu truongphi taothao dongtrac vienthieu', 'Loạn Khăn Vàng', 'Từ đây thiên hạ không còn yên', 'Kinh nghiệm +6%', { wise: 0.06 }, 'set', '#ffe85a'),
    N('khoilua', 4, 'taothao vienthieu quanvu truonglieu quachgia luubi huachu', 'Khói lửa Bạch Mã', 'Một nhát đao đổi lấy ơn tri ngộ', 'Chí mạng +4%', { crit: 0.04 }, 'chem', '#ffc060'),
    N('huynhde', 4, '*', 'Tứ hải giai huynh đệ', 'Khác cờ khác nước, chung một chiến hào', 'Máu tối đa +10%', { hp: 10 }, 'cuu', '#b0ffd0'),
    N('luclo', 6, '*', 'Lục lộ hội quân', 'Sáu đạo quân cùng về một điểm hẹn', 'Sát thương +4%', { dmg: 0.04 }, 'tran', '#ffd27a'),
    N('batphuong', 8, '*', 'Bát phương tụ nghĩa', 'Tám phương trời cùng giương một lá cờ', 'Ra đòn nhanh hơn 4%', { haste: 0.04 }, 'hut', '#ffe9b0'),
  );
  // Bộ năm tướng: có từ hai người cùng bộ là chia nội tại, mỗi người nhận `chia` phần nội tại gốc của từng đồng đội cùng bộ (cách tính ở sim.js, chiaBuff). Đủ cả năm thì đội có thêm một hợp kích (dùng lại các KIEU ở dưới, cả năm cùng ra đòn)
  const NAM = (k, t, ten, goi, kieu, mau) => Object.assign(D(k, t, ten, goi, '', {}, kieu, mau), { can: 5, nam: 1, chia: 0.25 });
  DUYEN.push(
    NAM('nam_ho', 'quanvu truongphi trieuvan macsieu hoangtrung', 'Ngũ hổ tề tựu', 'Đủ mặt năm tướng, không thiếu một ai', 'chem', '#ffc46a'),
    NAM('nam_han', 'luubi gialuong nguyetanh nguydien thuonghuong', 'Phục hưng Hán thất', 'Từ lều tranh tới ngai vàng đất Thục', 'hoi', '#a8ffb0'),
    NAM('nam_tao', 'taothao hahaudon truonglieu dienvi huachu', 'Hổ báo Tào doanh', 'Chúa công ở giữa, bốn bức tường thịt ở quanh', 'khien', '#a8b8ff'),
    NAM('nam_muu', 'gialuong tumay chudu lucton quachgia', 'Ngũ đại mưu sĩ', 'Năm cái đầu ấy mà ngồi chung thì thiên hạ hết loạn', 'bang', '#a0e0ff'),
    NAM('nam_ngo', 'tonsach tonquyen chudu lucton camninh', 'Giang Đông hùng cứ', 'Ba đời dựa vào một dòng sông', 'lua', '#ff8848'),
    NAM('nam_quan', 'lubo dieuthuyen dongtrac vienthieu truonggiac', 'Quần hùng loạn thế', 'Trời sập thì mỗi người chống một góc', 'tran', '#ffe070'),
    NAM('nam_chinh', 'tumaviem duongho doduc vuongtuan vanuong', 'Nam chinh diệt Ngô', 'Xích sắt chắn sông cũng không giữ được', 'ten', '#e0d0a0'),
    NAM('nam_tan', 'tumay tumaviem dangngai chunghoi nguyenco', 'Tấn thế quy nhất', 'Ba nước rồi cũng chảy về một nhà', 'hut', '#d8b0ff'),
    NAM('nam_cuu', 'hoada luubi duongho nguyenco truonggiac', 'Tế thế cứu dân', 'Còn dân thì còn nước', 'cuu', '#90f8c0'),
    NAM('nam_giangdong', 'tonkien tonsach tonquyen thaisutu lamong', 'Mãnh hổ Giang Đông', 'Cha gầm một tiếng, cả vùng sông nước nghe theo', 'chem', '#ff6a48'),
    NAM('nam_giainhan', 'tieukieu chanco dieuthuyen thuonghuong nguyetanh', 'Khuynh quốc khuynh thành', 'Năm đóa hoa nở giữa thời loạn', 'me', '#ffa0dc'),
    NAM('nam_man', 'manhhoach chucdung gialuong khuongduy nguydien', 'Bảy lần tha, chín lần đánh', 'Phương nam đã yên, phương bắc còn dang dở', 'khien', '#c8e060'),
    NAM('nam_nguy', 'truongcap chanco giahu taothao truonglieu', 'Hà Bắc về Tào', 'Kẻ thua trận hôm qua là công thần hôm nay', 'bang', '#8fa0ff'),
    NAM('nam_loan', 'hoahung dongtrac lubo giahu truongcap', 'Khói lửa Tây Lương', 'Vó ngựa Tây Lương giẫm nát kinh thành', 'set', '#ff8060'),
    NAM('nam_phuthuat', 'tatu truonggiac hoada gialuong manhhoach', 'Kỳ nhân dị sĩ', 'Gọi gió, hóa phép, chữa bệnh, luyện thú', 'hut', '#b890ff'),
  );
  { const het = [...new Set(DUYEN.flatMap(d => d.moi ? [] : d.t))]; for (const d of DUYEN) if (d.moi) d.t = het; } // các bộ riêng đã đủ mặt mọi tướng (test-sim.js kiểm)
  // Tạm tắt: chỉ dùng các bộ năm tướng. Kỳ duyên trong TAT không kích hoạt và không hiện ở đâu cả. Muốn bật lại bộ nào thì cho nó qua được `dung`.
  const dung = d => d.nam, TAT = DUYEN.filter(d => !dung(d)); DUYEN.splice(0, DUYEN.length, ...DUYEN.filter(dung));
  const TEN_KIEU = { tran: 'Cả đội đánh mạnh hơn 25% trong 6 giây', hut: 'Hút quân địch dồn lại một chỗ', cuu: 'Hồi máu cả đội, đỡ dậy một người đang ngã', me: 'Mê hoặc quân địch', chem: 'Cùng quét một vòng', hoi: 'Hồi máu cả đội', khien: 'Cả đội không bị thương trong chốc lát', ten: 'Mưa tên tám hướng', bang: 'Quân địch gần như đứng yên', lua: 'Lửa bùng quanh cả nhóm', set: 'Sét đánh dồn dập' };
  const TA_KIEU = { tran: 'cả đội đánh mạnh hơn 25% trong 6 giây, đẩy lùi quân trong 200', hut: 'hút quân trong 340 dồn vào giữa nhóm rồi làm chậm 60% trong 3 giây, trùm không bị hút', cuu: 'cả đội hồi 12% máu, một đồng đội đang ngã đứng dậy ngay dù ở xa', me: 'mỗi người mê hoặc quân trong 260, choáng 2,2 giây', chem: 'mỗi người quét một vòng 210, hất văng quân địch', hoi: 'cả đội hồi 15% máu, đẩy lùi quân trong 200', khien: 'cả đội không bị thương trong 2 giây, đẩy lùi quân trong 200', ten: 'mỗi người bắn 14 mũi tên ra khắp phía', bang: 'quân trong 270 chậm 70% trong 3 giây', lua: 'lửa bùng vòng 230, đốt quân địch 3 giây', set: 'mỗi người gọi 5 tia sét, mỗi tia lan thêm một quân' }; // nói kỹ hơn cho wiki, sửa KIEU ở dưới thì sửa theo
  const thieu = (d, chars) => { const n = d.t.filter(c => chars.includes(c)).length; return Math.max(0, (d.can || d.t.length) - n); }; // còn thiếu mấy tướng (trùng tướng chỉ tính một)
  const co = chars => DUYEN.map((d, i) => thieu(d, chars) ? -1 : i).filter(i => i >= 0); // các kỳ duyên có trong một đội

  const GAN = 280, HOI = 16, GAN_N = 340, HOI_N = 24, NO_N = 4; // _N: của kỳ duyên nhóm, GAN_N tính từ người đứng giữa; chỉ NO_N người ra đòn để đông người cũng không mạnh quá hay rối mắt. đứng cách nhau dưới GAN thì kích hoạt được; hồi chiêu HOI giây
  // api từ sim.js: { query, hurt, zap, within, pickOne, shoot, dist }
  root.KyDuyen = { NGUA, DUYEN, TAT, TEN_KIEU, TA_KIEU, GAN, HOI, GAN_N, HOI_N, isNgua, THAN, isThan, thanMoi, thanKe, co, thieu, tao: api => {
    const { query, hurt, zap, within, pickOne, shoot, dist } = api, TAU = Math.PI * 2;
    const no = (S, p, r, dmg, o, them) => { S.events.push({ k: 'duyen', x: p.x, y: p.y, r, i: o.i }); const L = []; query(S, p.x, p.y, r, e => { L.push(e); }); for (const e of L) if (!e.dead) { hurt(S, p, e, dmg, p.x, p.y, o); if (them) them(e, p); } };
    const KIEU = {
      tran: (S, p, d, i) => no(S, p, 200, d * 0.5, { i, push: 1.8 }),
      hut: (S, p, d, i) => no(S, p, 200, d * 0.6, { i, slow: 3, by: 0.6 }),
      cuu: (S, p, d, i) => no(S, p, 200, d * 0.4, { i, push: 1.4 }),
      me: (S, p, d, i) => no(S, p, 260, d * 0.5, { i, stun: 2.2, push: 0.2 }),
      chem: (S, p, d, i) => no(S, p, 210, d * 1.3, { i, push: 1.6 }),
      hoi: (S, p, d, i) => no(S, p, 200, d * 0.4, { i, push: 1.4 }),
      khien: (S, p, d, i) => no(S, p, 200, d * 0.5, { i, push: 2 }),
      bang: (S, p, d, i) => no(S, p, 270, d * 0.6, { i, slow: 3, by: 0.7, push: 0.3 }),
      lua: (S, p, d, i) => no(S, p, 230, d * 0.8, { i, push: 0.6 }, (e, q) => { e.burn = 3; e.burnP = q; }),
      ten: (S, p, d, i) => { no(S, p, 90, d * 0.4, { i }); for (let j = 0; j < 14; j++) { const a = j / 14 * TAU + 0.1; shoot(S, p, { k: 'ten', x: p.x, y: p.y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, life: 0.7, r: 9, dmg: d * 0.7, left: 3, seen: new Set() }); } },
      set: (S, p, d, i) => { no(S, p, 90, d * 0.4, { i }); for (let j = 0; j < 5; j++) { const L = within(S, p, 420); if (L.length) zap(S, p, pickOne(S, L), { n: 2, r: 1, dmg: d * 0.8 }); } },
    };
    // kỳ duyên nhóm: tìm một người mà quanh đó đủ số tướng khác nhau còn đứng; trả về những người ở gần, người đó đứng đầu
    const tu = (S, y, T) => { const L = y.p.filter(p => !p.dead && !p.gone), can = T.can - (T.nam && T.kieu === 'cuu' && y.p.some(p => p.dead && !p.gone) ? 1 : 0); /* bộ năm cứu người: một người đang ngã thì bốn người kia vẫn tung được */ if (L.length < can) return null; for (const p of L) { const G = L.filter(q => dist(p, q) <= GAN_N); if (new Set(G.map(q => q.char)).size >= can && within(S, p, 260).length > 4) return [p, ...G.filter(q => q !== p)]; } return null; };
    const hut = (S, p) => query(S, p.x, p.y, 340, e => { if (e.dead || e.type === 'boss' || e.bc) return; const a = dist(p, e), k = a > 70 ? 0.7 * (1 - 70 / a) : 0; e.x += (p.x - e.x) * k; e.y += (p.y - e.y) * k; });
    return S => { // gọi mỗi bước
      for (const p of S.players) if (p.hop > 0) p.hop -= DT;
      if (!S.duyen.length) return; S.duyenCho -= DT; const n = S.duyenCho > 0;
      for (const y of S.duyen) y.cd -= DT; if (n) return;
      for (const y of S.duyen.slice().sort((a, b) => a.cd - b.cd)) { // chờ lâu nhất ra trước, không thì đội nhiều kỳ duyên có cái không bao giờ tới lượt
        if (y.cd > 0 || S.duyenCho > 0) continue; const T = DUYEN[y.i], L = T.can ? tu(S, y, T) : y.p; if (!L) continue; if (!T.can && (L.some(p => p.dead || p.gone) || L.some(p => L.some(q => dist(p, q) > GAN)) || !L.some(p => within(S, p, 260).length > 4))) continue;
        y.cd = T.can ? HOI_N : HOI; S.duyenCho = 1.5; if (!y.mo) { y.mo = true; S.events.push({ k: 'duyenmo', i: y.i }); }
        const d = 45 * (1 + S.t / 60 * 0.6); if (T.kieu === 'hut') hut(S, L[0]); for (const p of L.slice(0, T.nam ? 5 : NO_N)) KIEU[T.kieu](S, p, d, y.i);
        if (T.kieu === 'tran') for (const q of S.live) q.hop = 6; if (T.kieu === 'cuu') { for (const q of S.live) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.12); const q = S.players.find(a => a.dead && !a.gone); if (q) q.rev = 1.1; } // quá 1 một chút vì sim.js trừ dần khi không ai đứng cạnh; ngay bước này của sim.js cho đứng dậy
       
        if (T.kieu === 'hoi') for (const q of S.live) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.15); if (T.kieu === 'khien') for (const q of S.live) q.inv = Math.max(q.inv, 2);
      }
      if (S.duyenCho <= 0) S.duyenCho = 0.2; // chưa cái nào nổ được: lát nữa xét lại, khỏi quét quân địch 60 lần một giây
    };
  } };
  const DT = 1 / 60;
})(typeof window !== 'undefined' ? window : globalThis);
