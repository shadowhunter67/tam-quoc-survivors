// Ngựa chiến (mua ở cửa hàng) và kỳ duyên (buff ẩn khi chơi nhóm). Nạp TRƯỚC sim.js. Mọi chỉ số ở đây được CỘNG vào buff của tướng (p.B) lúc vào trận, tên phải trùng với tên dùng trong sim.js.
(function (root) {
  'use strict';
  // chu: cưỡi đúng chủ thì các số trong b tăng gấp rưỡi. thoat, huc không nhân.
  const NGUA = {
    xichtho: { name: 'Xích Thố', gia: 900, desc: 'Chạy nhanh hơn 14%, né 8% đòn đánh. Đang chạy thì cứ 4 giây húc văng quân chắn đường', b: { pace: 0.14, dodge: 0.08 }, huc: 4, chu: ['lubo', 'quanvu'], bui: '#ff7a3c' },
    dichlu: { name: 'Đích Lư', gia: 800, desc: 'Dưới 35% máu thì chịu đòn nhẹ hơn 35%. Mỗi ván một lần, đòn kết liễu chỉ để lại 1 máu rồi ngựa phóng thoát', b: { nguy: 0.35, pace: 0.04 }, thoat: 1, chu: ['luubi'], bui: '#9fe8c0' },
    tuyetanh: { name: 'Tuyệt Ảnh', gia: 600, desc: 'Công thủ cân bằng: sát thương +8%, chịu đòn nhẹ hơn 8%, chạy nhanh hơn 5%', b: { dmg: 0.08, giam: 0.08, pace: 0.05 }, chu: ['taothao'], bui: '#8fb8ff' },
    hacvan: { name: 'Hắc Vân', gia: 700, desc: 'Xông trận lì đòn: máu tối đa +26, chí mạng +5%, chạy nhanh hơn 5%', b: { hp: 26, crit: 0.05, pace: 0.05 }, chu: ['truongphi', 'truonglieu'], bui: '#b7a6d8' },
    traohoang: { name: 'Trảo Hoàng Phi Điện', gia: 500, desc: 'Vàng nhận được +25%, kinh nghiệm +8%, chạy nhanh hơn 5%', b: { greed: 0.25, wise: 0.08, pace: 0.05 }, chu: ['taothao', 'tonquyen'], bui: '#ffe08a' },
    chieuda: { name: 'Chiếu Dạ Ngọc Sư Tử', gia: 700, desc: 'Mọi kỹ năng ra đòn nhanh hơn 7%, chạy nhanh hơn 7%', b: { haste: 0.07, pace: 0.07 }, chu: ['trieuvan', 'macsieu'], bui: '#eaf6ff' },
    lyphisa: { name: 'Lý Phi Sa', gia: 650, desc: 'Cuốn cát mà chạy: chạy nhanh hơn 9%, tầm và cỡ chiêu +5%, tầm hút kinh nghiệm +25%', b: { pace: 0.09, area: 0.05, hut: 0.25 }, chu: ['macsieu'], bui: '#e0b878' },
    khoaihang: { name: 'Khoái Hàng', gia: 700, desc: 'Bền bỉ như sóng: mỗi giây hồi 0,35% máu tối đa, máu tối đa +14, chạy nhanh hơn 5%', b: { regen: 0.35, hp: 14, pace: 0.05 }, chu: ['tonquyen', 'camninh'], bui: '#5fd8d0' },
    kinhpham: { name: 'Kinh Phàm', gia: 750, desc: 'Nhẹ như buồm gió: né 7% đòn đánh, kỹ năng ra đòn nhanh hơn 4%, chạy nhanh hơn 6%', b: { dodge: 0.07, haste: 0.04, pace: 0.06 }, chu: ['hahaudon', 'thuonghuong'], bui: '#ff9ad0' },
    hanhuyet: { name: 'Hãn Huyết Đại Uyển', gia: 900, desc: 'Khát máu: sát thương +7%, chí mạng +4%, cứ hạ đủ 12 quân thì hồi 1 máu, chạy nhanh hơn 4%', b: { dmg: 0.07, crit: 0.04, leech: 1, pace: 0.04 }, chu: ['dongtrac', 'vienthieu'], bui: '#c8283a' },
  };
  const isNgua = k => typeof k === 'string' && Object.hasOwn(NGUA, k);

  // Kỳ duyên: đủ các tướng trong `t` cùng một đội thì mọi người trong nhóm đó được b suốt trận; đứng gần nhau thì hợp kích `kieu` tự nổ ra.
  const D = (k, t, ten, goi, chi, b, kieu, mau) => ({ k, t: t.split(' '), ten, goi, chi, b, kieu, mau });
  const DUYEN = [
    D('mynhan', 'lubo dieuthuyen', 'Anh hùng mỹ nhân', 'Điệu múa dưới trăng làm vị tướng mạnh nhất thiên hạ xiêu lòng', 'Sát thương +10%', { dmg: 0.1 }, 'me', '#ff8fc0'),
    D('daovien', 'luubi quanvu truongphi', 'Đào viên kết nghĩa', 'Ba người thề dưới vườn đào', 'Sát thương +10%, mỗi giây hồi 0,6% máu tối đa', { dmg: 0.1, regen: 0.6 }, 'chem', '#ffb3c8'),
    D('canuoc', 'luubi gialuong', 'Như cá gặp nước', 'Ba lần tới lều tranh mới gặp', 'Ra đòn nhanh hơn 6%', { haste: 0.06 }, 'hoi', '#8fe0ff'),
    D('longphung', 'luubi thuonghuong', 'Long phụng trình tường', 'Hỉ sự bên bờ sông của chúa Thục', 'Mỗi đòn trúng người giảm 1 sát thương', { armor: 1 }, 'khien', '#ff9a8a'),
    D('cuuchua', 'trieuvan truongphi', 'Trường Bản song hùng', 'Một người phá vây, một người chặn cầu', 'Chí mạng +6%', { crit: 0.06 }, 'chem', '#cfe6ff'),
    D('phuthe', 'gialuong nguyetanh', 'Phu thê kỳ tài', 'Chủ nhân quạt lông và người chế trâu gỗ', 'Tầm và cỡ kỹ năng +8%', { area: 0.08 }, 'ten', '#a8f0c8'),
    D('dichthu', 'gialuong tumay', 'Kỳ phùng địch thủ', 'Tiếng đàn trên thành trống dọa lui đại quân', 'Kinh nghiệm +8%', { wise: 0.08 }, 'bang', '#b9a8ff'),
    D('dongphong', 'gialuong chudu', 'Gió đông Xích Bích', 'Muôn việc đủ cả, chỉ thiếu gió', 'Sát thương +7%', { dmg: 0.07 }, 'lua', '#ff8a3c'),
    D('songbich', 'tonsach chudu', 'Giang Đông song bích', 'Đôi bạn thân cùng tuổi dựng nghiệp Giang Đông', 'Sát thương +8%', { dmg: 0.08 }, 'lua', '#ffa24a'),
    D('tongia', 'tonsach tonquyen thuonghuong', 'Tôn gia tam kiệt', 'Ba anh em một nhà ở phương nam', 'Máu tối đa +25, chạy nhanh hơn 5%', { hp: 25, pace: 0.05 }, 'ten', '#ff7d5c'),
    D('hoacong', 'chudu lucton', 'Hỏa công truyền đời', 'Hai đô đốc cùng thắng nhờ một thứ', 'Tầm và cỡ kỹ năng +7%', { area: 0.07 }, 'lua', '#ff6a2a'),
    D('kiepdoanh', 'camninh tonquyen', 'Cẩm Phàm về Ngô', 'Trăm kỵ binh, đêm tối, tiếng chuông', 'Rương rơi nhiều hơn 15%', { loot: 0.15 }, 'chem', '#ffd257'),
    D('tieudao', 'truonglieu tonquyen', 'Bến Tiêu Dao', 'Trẻ con Giang Đông nghe tên người này là nín khóc', 'Chạy nhanh hơn 6%', { pace: 0.06 }, 'bang', '#9ec8ff'),
    D('cotri', 'quanvu truonglieu', 'Cố tri hai chiến tuyến', 'Người khuyên hàng trên núi đất', 'Chí mạng +5%', { crit: 0.05 }, 'chem', '#a5e8a0'),
    D('caoxuong', 'quanvu hoada', 'Cạo xương trị độc', 'Vừa đánh cờ vừa để thầy thuốc chữa tay', 'Mỗi giây hồi 0,7% máu tối đa', { regen: 0.7 }, 'hoi', '#9ff0b0'),
    D('laotuong', 'hoangtrung quanvu', 'Nghĩa đấu Trường Sa', 'Mũi tên chỉ bắn trúng chòm tua mũ', 'Sát thương +7%', { dmg: 0.07 }, 'ten', '#ffd98a'),
    D('truongsa', 'hoangtrung nguydien', 'Trường Sa về Thục', 'Người cứu vị lão tướng khỏi bị chém', 'Máu tối đa +20', { hp: 20 }, 'chem', '#e8c08a'),
    D('loay', 'macsieu huachu', 'Lõa y ác đấu', 'Đánh hăng tới mức cởi cả giáp', 'Ra đòn nhanh hơn 6%', { haste: 0.06 }, 'khien', '#ffc09a'),
    D('hove', 'dienvi huachu', 'Hổ vệ song hùng', 'Hai cận vệ khỏe nhất doanh Tào', 'Mỗi đòn trúng người giảm 1 sát thương', { armor: 1 }, 'khien', '#e0b070'),
    D('uyenthanh', 'taothao dienvi', 'Hộ chúa Uyển Thành', 'Một người chặn cửa cho chúa công chạy thoát', 'Mỗi giây hồi 0,6% máu tối đa', { regen: 0.6 }, 'khien', '#c8a0ff'),
    D('triky', 'taothao quachgia', 'Tri kỷ quân thần', 'Nếu người ấy còn, đã không thua ở Xích Bích', 'Kinh nghiệm +8%', { wise: 0.08 }, 'bang', '#a0c0ff'),
    D('dongtong', 'taothao hahaudon', 'Tào Hạ Hầu một nhà', 'Người ngồi chung xe với chúa công', 'Máu tối đa +20', { hp: 20 }, 'chem', '#8fa8ff'),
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
  const TEN_KIEU = { me: 'Mê hoặc quân địch', chem: 'Cùng quét một vòng', hoi: 'Hồi máu cả đội', khien: 'Cả đội không bị thương trong chốc lát', ten: 'Mưa tên tám hướng', bang: 'Quân địch gần như đứng yên', lua: 'Lửa bùng quanh hai người', set: 'Sét đánh dồn dập' };
  const TA_KIEU = { me: 'mỗi người mê hoặc quân trong 260, choáng 2,2 giây', chem: 'mỗi người quét một vòng 210, hất văng quân địch', hoi: 'cả đội hồi 15% máu, đẩy lùi quân trong 200', khien: 'cả đội không bị thương trong 2 giây, đẩy lùi quân trong 200', ten: 'mỗi người bắn 14 mũi tên ra khắp phía', bang: 'quân trong 270 chậm 70% trong 3 giây', lua: 'lửa bùng vòng 230, đốt quân địch 3 giây', set: 'mỗi người gọi 5 tia sét, mỗi tia lan thêm một quân' }; // nói kỹ hơn cho wiki, sửa KIEU ở dưới thì sửa theo
  const co = chars => DUYEN.map((d, i) => d.t.every(c => chars.includes(c)) ? i : -1).filter(i => i >= 0); // các kỳ duyên có trong một đội

  const GAN = 280, HOI = 16; // đứng cách nhau dưới GAN thì kích hoạt được; hồi chiêu HOI giây
  // api từ sim.js: { query, hurt, zap, within, pickOne, shoot, dist }
  root.KyDuyen = { NGUA, DUYEN, TEN_KIEU, TA_KIEU, GAN, HOI, isNgua, co, tao: api => {
    const { query, hurt, zap, within, pickOne, shoot, dist } = api, TAU = Math.PI * 2;
    const no = (S, p, r, dmg, o, them) => { S.events.push({ k: 'duyen', x: p.x, y: p.y, r, i: o.i }); const L = []; query(S, p.x, p.y, r, e => { L.push(e); }); for (const e of L) if (!e.dead) { hurt(S, p, e, dmg, p.x, p.y, o); if (them) them(e, p); } };
    const KIEU = {
      me: (S, p, d, i) => no(S, p, 260, d * 0.5, { i, stun: 2.2, push: 0.2 }),
      chem: (S, p, d, i) => no(S, p, 210, d * 1.3, { i, push: 1.6 }),
      hoi: (S, p, d, i) => no(S, p, 200, d * 0.4, { i, push: 1.4 }),
      khien: (S, p, d, i) => no(S, p, 200, d * 0.5, { i, push: 2 }),
      bang: (S, p, d, i) => no(S, p, 270, d * 0.6, { i, slow: 3, by: 0.7, push: 0.3 }),
      lua: (S, p, d, i) => no(S, p, 230, d * 0.8, { i, push: 0.6 }, (e, q) => { e.burn = 3; e.burnP = q; }),
      ten: (S, p, d, i) => { no(S, p, 90, d * 0.4, { i }); for (let j = 0; j < 14; j++) { const a = j / 14 * TAU + 0.1; shoot(S, p, { k: 'ten', x: p.x, y: p.y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, life: 0.7, r: 9, dmg: d * 0.7, left: 3, seen: new Set() }); } },
      set: (S, p, d, i) => { no(S, p, 90, d * 0.4, { i }); for (let j = 0; j < 5; j++) { const L = within(S, p, 420); if (L.length) zap(S, p, pickOne(S, L), { n: 2, r: 1, dmg: d * 0.8 }); } },
    };
    return S => { // gọi mỗi bước
      if (!S.duyen.length) return; S.duyenCho -= DT; const n = S.duyenCho > 0;
      for (const y of S.duyen) {
        y.cd -= DT; if (n || y.cd > 0 || S.duyenCho > 0) continue; const T = DUYEN[y.i], L = y.p; if (L.some(p => p.dead || p.gone) || L.some(p => L.some(q => dist(p, q) > GAN)) || !L.some(p => within(S, p, 260).length > 4)) continue;
        y.cd = HOI; S.duyenCho = 1.5; if (!y.mo) { y.mo = true; S.events.push({ k: 'duyenmo', i: y.i }); }
        const d = 45 * (1 + S.t / 60 * 0.6); for (const p of L) KIEU[T.kieu](S, p, d, y.i);
        if (T.kieu === 'hoi') for (const q of S.live) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.15); if (T.kieu === 'khien') for (const q of S.live) q.inv = Math.max(q.inv, 2);
      }
    };
  } };
  const DT = 1 / 60;
})(typeof window !== 'undefined' ? window : globalThis);
