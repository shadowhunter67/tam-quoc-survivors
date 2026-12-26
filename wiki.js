// Wiki tuyệt kỹ (wiki.html): số liệu lấy thẳng từ sim.js + tuyet-ky.js, sân tập chạy đúng luật của trận thật.
// Đổi cách ra đòn của một tuyệt kỹ thì sửa lại dòng cùng mã ở CO_CHE; số sát thương, hồi chiêu, tầm thì tự cập nhật.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), { CHARS, SIDES, WEAPONS, EVOS, TT, CHISO, DIEM, PASSIVES, TRUM, MUON, DUYEN } = Sim, KD = window.KyDuyen, ALL = Object.keys(CHARS), TAU = Math.PI * 2;
  const V = (/\?v=[\w.-]+/.exec((document.currentScript || {}).src) || [''])[0], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vn = (v, d = 2) => v.toLocaleString('vi-VN', { maximumFractionDigits: d });

  // mã: [đơn vị của "số lượng", ý nghĩa của "tầm", nhắm vào đâu, cách trúng đòn, bản tiến hóa khác gì]
  const CO_CHE = {
    luubi: ['nhát', 'Tầm chém', 'Quân gần nhất trong tầm chém', 'Hai nhát lệch sang hai bên, mỗi nhát quét khoảng 97 độ nên quân ở chính diện dính cả hai. Tổng cộng trúng từ 3 lần thì hồi 1 máu', 'Chia đều bốn nhát kín vòng, hồi 3 máu'],
    quanvu: ['luồng', 'Cỡ đao khí', 'Quân gần nhất trong 460', 'Bay khoảng 365, xuyên mọi quân, mỗi quân dính một lần mỗi luồng', 'Năm luồng xòe 24 độ một'],
    truongphi: ['nhát', 'Độ dài nhát đâm', 'Quân gần nhất trong tầm', 'Đâm thẳng, trúng mọi quân trên đường. Quân đứng sát dính nhiều nhát cùng lúc', 'Các nhát xòe rộng hơn, choáng 0,4 giây'],
    trieuvan: ['lần trúng', 'Cỡ mũi thương', 'Quân gần nhất trong 420', 'Lao từ quân này sang quân kế tiếp trong 460, không quay lại quân đã trúng. Ít quân thì phí lượt nảy', 'Hai ngọn thương, mỗi ngọn nảy riêng'],
    gialuong: ['ngôi sao', 'Bán kính nổ', 'Sao đầu nhắm quân gần nhất, các sao sau rơi ngẫu nhiên trong 420', 'Rơi sau 0,4 giây, mỗi sao cách nhau 0,12 giây. Không bám theo quân đang chạy', 'Chỉ khác số liệu'],
    macsieu: ['ngựa', 'Cỡ ngựa', 'Quân gần nhất trong 460', 'Chạy từ sau lưng tới, đi 450, xuyên mọi quân và làm choáng 0,5 giây. Các ngựa cách nhau 50', 'Hàng ngựa dài gấp đôi, gần 350'],
    hoangtrung: ['mũi tên', 'Cỡ mũi tên', 'Các quân gần nhất trong 560. Từ hai mũi trở lên, có trùm trong tầm thì luôn có một mũi bắn trùm', 'Bay 700, xuyên mọi quân, cơ hội chí mạng gấp 5 lần bình thường', 'Cơ hội chí mạng gấp 14 lần: 56% khi chưa có gì, chắc chắn chí mạng khi có thêm Thanh Công Kiếm'],
    nguydien: ['lưỡi đao', 'Độ lan ra', 'Tự ra đòn khi có quân ở gần', 'Xoáy từ chỗ đứng lúc ra đòn lan dần ra trong 1,3 giây. Một quân có thể dính lại sau 0,35 giây', 'Lưỡi đao to hơn'],
    nguyetanh: ['mũi mỗi lượt', '', 'Trâu gỗ nhắm các quân gần nó nhất trong 420', 'Đứng yên 5 giây, cứ 0,45 giây bắn một lượt. Mỗi mũi tên dừng ở quân đầu tiên', 'Mỗi mũi xuyên 3 quân'],
    taothao: ['thanh kiếm', 'Bán kính mỗi kiếm', 'Quân gần nhất trong 300', 'Kiếm mọc lần lượt, cách nhau 42, chạy ra xa dần. Vùng của các kiếm chồng nhau nên quân dính nhiều lần', 'Ba hàng kiếm, mỗi hàng 8 thanh'],
    hahaudon: ['mũi tên', 'Cỡ mũi tên', 'Tỏa đều mọi hướng khi có quân trong 300', 'Mỗi mũi trúng tối đa 2 quân. Mất bao nhiêu phần máu thì thêm bấy nhiêu phần tên, tối đa gần gấp đôi', 'Chỉ khác số liệu'],
    truonglieu: ['quân', 'Tầm chém', 'Các quân gần nhất trong tầm', 'Chém trúng ngay lập tức, không cần bay tới, choáng 0,35 giây. Đứng sát nhau thì quân bên cạnh cũng dính', 'Chỉ khác số liệu'],
    dienvi: ['kích', 'Bán kính vòng quay lớn nhất', 'Tự ra đòn khi có quân trong 300', 'Quay theo người 2,6 giây, vòng lúc thu lúc mở. Một quân có thể dính lại sau 0,4 giây', 'Kích to hơn'],
    huachu: ['đợt sóng', 'Tầm sóng', 'Tự ra đòn khi có quân trong tầm', 'Sóng lan hết tầm trong 0,45 giây, hất rất mạnh và choáng 0,5 giây', 'Ba đợt cách nhau 0,3 giây, đợt sau nổ ở chỗ bạn đang đứng'],
    tumay: ['dấu ấn', 'Bán kính nổ', 'Dấu đầu nhắm quân gần nhất, các dấu sau ngẫu nhiên trong 420', 'Dấu bám theo quân rồi nổ sau 0,8 giây, trúng cả quân xung quanh', 'Chỉ khác số liệu'],
    quachgia: ['bẫy', 'Bán kính nổ', 'Một bẫy về phía quân gần nhất, còn lại rải ngẫu nhiên quanh người', 'Bẫy nằm 8 giây, nổ khi địch tới gần, làm chậm 50% trong 2,5 giây. Đang có 15 bẫy thì ngừng đặt', 'Nổ thêm choáng 1 giây'],
    tonsach: ['mũi thương', 'Cỡ mũi thương', 'Quân gần nhất trong 260', 'Chỉ bay 235 nhưng xuyên mọi quân và đẩy lùi mạnh. Đứng càng sát càng dính nhiều mũi', 'Xòe rộng hơn, khoảng 150 độ'],
    tonquyen: ['con hổ', 'Cỡ hổ', 'Quân gần nhất trong 480, sau đó hổ tự tìm mồi', 'Hổ rượt 3 giây, cắn lại cùng một quân sau 0,35 giây', 'Chỉ khác số liệu'],
    chudu: ['đốm lửa', 'Bán kính đốm lửa', 'Tỏa đều mọi hướng khi có quân trong 320', 'Trôi ra xa 190 trong 2,3 giây, đốt mỗi 0,35 giây. Mỗi đòn trúng thêm một tầng cháy và đặt lại 3 giây, tối đa 5 tầng; mỗi tầng gây 5 sát thương gốc mỗi nửa giây, không chí mạng', 'Chỉ khác số liệu'],
    lucton: ['con rồng', 'Cỡ rồng', 'Quân gần nhất trong 480, sau đó rồng tự đuổi', 'Rồng bay 2,3 giây, để lại vệt lửa gây 30% sát thương mỗi 0,4 giây', 'Chỉ khác số liệu'],
    camninh: ['mỏ neo', 'Cỡ mỏ neo', 'Quân gần nhất trong 420', 'Bay ra 280 rồi quay về, trúng cả hai lượt. Lượt về kéo quân lại gần và choáng 0,3 giây', 'Năm mỏ neo tỏa đều quanh người'],
    thuonghuong: ['đám mưa', 'Bán kính mưa tên', 'Đám đầu nhắm quân gần nhất, còn lại ngẫu nhiên trong 420', 'Trút 1,6 giây, trúng mỗi 0,22 giây. Đứng yên tại chỗ, có thể chí mạng', 'Chỉ khác số liệu'],
    lubo: ['đường kích', 'Độ dài đường kích', 'Quân gần nhất trong tầm', 'Bốn đường chữ thập, trúng mọi quân trên đường, đẩy lùi mạnh', 'Tám đường tỏa đều quanh người'],
    dieuthuyen: ['vũ khúc', 'Bán kính', 'Luôn ra đòn, không cần có quân', 'Đi theo người 3 giây, trúng mỗi 0,4 giây và làm chậm 40%. Không chí mạng', 'Hồi chiêu ngắn hơn thời gian múa nên không bao giờ ngắt, làm chậm 60%'],
    dongtrac: ['hũ rượu', 'Bán kính', 'Hũ đầu nhắm quân gần nhất, còn lại ngẫu nhiên trong 400', 'Vỡ ra gây đủ sát thương, để lại vũng độc 3 giây gây 35% mỗi 0,45 giây', 'Chỉ khác số liệu'],
    vienthieu: ['mũi tên', 'Cỡ mũi tên', 'Hướng về quân gần nhất trong 420', 'Tường tên xuất phát từ sau lưng 200, quét gần 600, xuyên mọi quân. Các mũi cách nhau 32', 'Thêm một bức tường từ phía ngược lại'],
    truonggiac: ['quân mỗi lượt', 'Tầm sét của mây', 'Mây hiện trên đầu quân gần nhất trong 420 rồi trôi theo địch', 'Mây sống 4 giây, cứ 0,5 giây giáng sét xuống quân ngẫu nhiên trong tầm, choáng 0,15 giây', 'Hai đám mây'],
    hoada: ['vòng thuốc', 'Bán kính', 'Đặt ngay chỗ đứng khi có quân trong 420', 'Vòng đứng yên 4 giây, cứ 0,5 giây gây sát thương và hồi 0,8 máu cho mọi đồng đội ở trong. Không chí mạng', 'Hồi 1,6 máu mỗi nhịp'],
    tumaviem: ['ấn ngọc', 'Bán kính', 'Dò 9 chỗ ngẫu nhiên trong 420, chọn chỗ đông nhất', 'Giáng xuống sau 0,55 giây, choáng 0,6 giây. Các ấn không rơi chồng lên nhau', 'Choáng 1,2 giây'],
    doduc: ['cây tre', 'Cỡ cây tre', 'Quân gần nhất trong 460', 'Trúng quân đầu tiên thì chẻ làm ba mảnh bay tiếp 300, mỗi mảnh gây 60%. Mạnh khi địch đứng thành nhiều lớp', 'Các mảnh chẻ thêm lần nữa, còn 36%'],
    vuongtuan: ['chiến thuyền', 'Cỡ thuyền', 'Quân gần nhất trong 440', 'Lướt chậm từ sau lưng, đi 530, trúng lại sau 0,5 giây, đẩy mạnh. Sóng phía sau gây 30% mỗi 0,4 giây', 'Bốn thuyền dàn hàng ngang'],
    duongho: ['tấm bia', 'Tầm hút', 'Bia đầu ở quân gần nhất, còn lại ngẫu nhiên trong 330', 'Đứng 4,2 giây, cứ 0,7 giây dội một đợt và hút quân vào giữa. Gom quân cho kỹ năng khác', 'Hút mạnh hơn khoảng 50%'],
    dangngai: ['tảng đá', 'Cỡ lúc đầu', 'Quân gần nhất trong 440', 'Lăn 570, càng lăn càng to, cán lại cùng một quân sau 0,4 giây', 'Tỏa đều quanh người'],
    chunghoi: ['thanh kiếm', 'Cỡ kiếm', 'Vây quanh quân gần nhất trong 420', 'Kiếm hiện cách mục tiêu 125 rồi cùng đâm qua giữa. Mục tiêu dính trọn cả vòng, rất mạnh lên một quân', 'Hai vòng kiếm, vòng sau chọn quân ngẫu nhiên'],
    vanuong: ['roi', 'Độ dài roi', 'Quân gần nhất trong tầm', 'Quạt rộng khoảng 48 độ, roi thứ hai quất ra sau. Quân ở 35% ngoài cùng của roi chịu gấp đôi', 'Tám roi kín vòng'],
    nguyenco: ['con hạc', 'Cỡ hạc', 'Tự ra đòn khi có quân trong 380', 'Mỗi con bay một vòng tròn bán kính 160 trong 2,5 giây rồi về chỗ cũ, trúng lại sau 0,5 giây', 'Chỉ khác số liệu'],
  };
  const CHIEU = { set: 'Gọi sét xuống từng người', thapset: 'Sét giáng thành hình chữ thập', lao1: 'Lao thẳng một lần', lao3: 'Lao liên tiếp ba lần', quet: 'Quét một vòng quanh người', quetlao: 'Quét vòng lớn rồi lao bốn lần', mua: 'Mưa tên, mỗi chỗ hai đợt', tuong: 'Tường tên chừa một khe', tuong2: 'Hai tường tên vuông góc', kiem: 'Hàng kiếm mọc về phía bạn', kiem7: 'Bảy hàng kiếm tỏa quanh', lung: 'Hiện ra sau lưng rồi đánh', an: 'Chuỗi ấn đuổi theo chân', vongan: 'Vòng ấn chừa một cửa, giữa nổ sau cùng', toa: 'Tên tỏa một vòng', toa3: 'Nhiều vòng tên nối nhau', quat: 'Tên xòe hình quạt', xoan: 'Tên bay xoắn ốc', dam: 'Nhảy tới giậm đất', lan: 'Sóng nổ lan từ trùm ra', bay: 'Bẫy rải quanh người', goitot: 'Gọi bộ binh và cung thủ', goima: 'Gọi kỵ binh', goicung: 'Gọi cung thủ', goixe: 'Gọi lực sĩ' }; for (const c of ALL) CHIEU['t_' + c] = TT['k_' + c].name; // chiêu tủ, viết ở trum.js

  // ---- hình từ sprites.png, cùng bảng với view.js ----
  const SP = window.SPRITES, atlas = new Image(), A = 'bieu-tuong', IC = 'icon';
  const ICON = { mau: [A, 0], giap: [A, 1], chienma: [A, 2], binhphap: [IC, 19], trong: [A, 4], luong: [A, 5], baokich: [IC, 15], tam: [IC, 14], thuoc: [IC, 17], vanmay: [IC, 24], yencuong: [IC, 16] };
  ALL.forEach((c, i) => { ICON['k_' + c] = i < 28 ? [i < 16 ? 'ky1' : 'ky2', i % 16] : ['ky3', i - 28]; ICON['k_' + c + '*'] = ['te' + (1 + (i >> 4)), i % 16]; ICON['k_' + c + '!'] = ['tt' + (1 + (i >> 4)), i % 16]; }); Object.keys(CHISO).forEach((k, i) => { ICON[k] = ['tt3', 4 + i]; }); ['kim', 'moc', 'thuy', 'hoa', 'tho'].forEach((k, i) => { ICON[k] = ['tt3', 9 + i]; });
  const TB = window.TrangBi, O_TB = Object.keys(TB.O); ALL.forEach((c, i) => { ICON['h:' + c] = ['tb' + (1 + (i >> 4)), i % 16]; }); for (const k in TB.MON) { const m = TB.MON[k]; if (m.bac !== 'h') ICON[k] = ['tb3', (m.bac === 'x' ? 8 : 4) + O_TB.indexOf(m.o)]; } Object.keys(TB.MON).filter(k => TB.MON[k].rieng).forEach((k, i) => { ICON[k] = ['tb4', i]; }); Object.keys(TB.BR).forEach((c, i) => { ICON['h:' + c] = ['tb4', 6 + i]; });
  const o = (m, x, y, q) => `width:${m.w * q}px;height:${m.h * q}px;background-size:${atlas.naturalWidth * q}px;background-position:${-x * q}px ${-y * q}px`;
  function ico(k, size) { const [n, f] = ICON[k], m = SP[n], c = m.c || 99; return `<span class="ic" style="width:${size}px;height:${size}px"><i style="${o(m, m.x + f % c * m.w, m.y + Math.floor(f / c) * m.h, size / Math.max(m.w, m.h))}"></i></span>`; }
  function mat(k, size) { const m = SP[k], [x, y] = ANH.mat[k], q = size / 62; return `<span class="mat" style="width:${size}px;height:${size}px"><i style="left:${size / 2 - (x - 3) * q}px;top:${size / 2 - (y - 2) * q}px;${o(m, m.x + m.w, m.y, q)}"></i></span>`; }

  // ---- sân tập: một trận thật nhưng không có quân tự ra, không lên cấp, người chơi bất tử ----
  const DAM = Array.from({ length: 4 }, (_, d) => Array.from({ length: 24 }, (_, i) => { const a = (i + d * 5) * (2.39996 + d * 0.35), r = 62 + 190 * Math.sqrt(i / 24); return [Math.cos(a) * r, Math.sin(a) * r * 0.8]; })); // bốn đội hình 24 bia quanh người
  function san(c, lv, kieu, { buff, muon, doi = 0 } = {}) { // lv: 1..6, 'evo' hoặc 'tt' (Tối thượng); muon: tướng khác dùng, chỉ tới được bản tiến hóa
    const k = 'k_' + c, S = Sim.create(7, { char: muon ? (c === 'quanvu' ? 'luubi' : 'quanvu') : c }); S.D = Object.assign({}, S.D, { hanh: null }); S.waves = []; S.spawnAcc = -1e9; S.firstBox = S.bossAt = 1e9; S.p.next = 1e9; S.p.inv = 1e9; if (!buff) S.p.B = {}; // không buff: chỉ đo riêng tuyệt kỹ
    S.p.power = buff ? S.p.power : 1; S.p.weapons = { [k]: { lv: lv > 0 ? lv : 6, evo: !(lv > 0), tt: lv === 'tt' && !muon, cd: 0.3 } }; S.kieu = kieu;
    if (kieu !== 'tran') for (const [x, y] of kieu === 'mot' ? [[100, 0]] : DAM[doi]) { const e = Sim.spawn(S, 'tot', x, y); e.hp = e.maxHp = 1e9; e.sp = 0; e.nha = [x, y]; }
    return S;
  }
  function buoc(S, cung) { // cung: bia đứng im tuyệt đối (lúc đo); không thì bị đẩy rồi trôi về
    if (S.kieu === 'tran') while (S.enemies.length < 26) { const a = S.rnd() * TAU, r = 300 + S.rnd() * 90; Sim.spawn(S, S.rnd() < 0.2 ? 'ma' : 'tot', Math.cos(a) * r, Math.sin(a) * r); }
    Sim.step(S, 0, 0); S.gems.length = 0; S.p.hp = S.p.maxHp;
    for (const e of S.enemies) if (e.nha) { const f = cung ? 1 : 0.05; if (cung) e.kx = e.ky = 0; e.x += (e.nha[0] - e.x) * f; e.y += (e.nha[1] - e.y) * f; }
  }
  const GIAY = 20, daDo = {};
  function doST(c, lv, kieu) { // sát thương trung bình mỗi giây lên bia ; 24 bia thì lấy trung bình bốn đội hình, để chiêu có hướng không bị hên xui. Hạt giống cố định nên luôn ra cùng con số
    const k = c + lv + kieu; if (daDo[k] !== undefined) return daDo[k]; let t = 0; const n = kieu === 'mot' ? 1 : DAM.length;
    for (let doi = 0; doi < n; doi++) { const S = san(c, lv, kieu, { doi }); for (let i = 0; i < GIAY * 60; i++) { buoc(S, true); for (const e of S.enemies) { t += 1e9 - e.hp; e.hp = 1e9; } S.events.length = 0; } }
    return daDo[k] = t / GIAY / n;
  }

  // ---- vẽ sân tập, dùng chung canh.js và hieu-ung.js với trận thật ----
  let cv = null, g = null, S = null, W = 0, H = 0, Z = 1, dpr = 1, cache = {}, fx = [], nums = [], acc = 0, last = 0, dung = false, cham = 1, tong = [], c0 = '', lv0 = 1, kieu0 = 'dam', buff0 = false, muon0 = false, ve = 0;
  const VFX = window.HieuUng, LOW = { ring: 1, seo: 1, slash: 1, bolt: 1 }, NOVA = ['#8fd8ff', '#ff6a4a', '#ffd257', '#fff2cf', '#ffe08a'];
  function sprite(n, f, h, look) {
    const px = Math.max(8, Math.round(h * Z * dpr)), k = n + f + '|' + px + look; if (cache[k]) return cache[k];
    const m = SP[n], w = m.c || 99, q = px / m.h, pad = look === 'do' ? 8 : 4, c = document.createElement('canvas'); c.width = Math.ceil(m.w * q) + pad * 2; c.height = px + pad * 2; const x = c.getContext('2d'), src = m.a ? Canh.anh(m.a + '.png') : atlas; x.imageSmoothingQuality = 'high';
    const dan = (a, b) => src && x.drawImage(src, m.x + f % w * m.w, m.y + Math.floor(f / w) * m.h, m.w, m.h, pad + a, pad + b, m.w * q, px);
    if (src && (look === 'gold' || look === 'do')) VFX.vien(c, x, (y, a, b) => y.drawImage(src, m.x + f % w * m.w, m.y + Math.floor(f / w) * m.h, m.w, m.h, pad + a, pad + b, m.w * q, px), look);
    dan(0, 0); const phu = look === 'ice' ? '#6fc4ff80' : look === 'flash' ? '#ffffff48' : look.startsWith('vat') ? ANH.dat[+look[3] + 1] + '38' : ''; if (phu) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = phu; x.fillRect(0, 0, c.width, c.height); }
    c.ax = pad + m.ax * q; c.pad = pad; return src ? cache[k] = c : c;
  }
  function put(n, f, h, look, x, y, face, tilt) { const c = sprite(n, f, h, look), u = 1 / (Z * dpr); g.save(); g.translate(x, y); if (tilt) g.rotate(tilt); g.scale(face < 0 ? -u : u, u); g.drawImage(c, -c.ax, -(c.height - c.pad)); g.restore(); }
  function mid(n, f, h, look, x, y, rot) { const c = sprite(n, f, h, look), u = 1 / (Z * dpr); g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(c, -c.width * u / 2, -c.height * u / 2, c.width * u, c.height * u); g.restore(); }
  const TV = { put, sprite, get u() { return 1 / (Z * dpr); } }; // cho hieu-ung.js vẽ hổ, rồng...
  function toe(x, y, n, c, v, T) { if (calm) return; for (let i = 0; i < n && fx.length < 320; i++) { const a = Math.random() * TAU, q = v * (0.35 + Math.random() * 0.65); fx.push({ k: 'p', x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, g: 260, c: c[i % c.length], s: 5, t: 0, T: T * (0.6 + Math.random() * 0.4) }); } }
  function suKien() { // sự kiện của luật chơi thành hiệu ứng, bản rút gọn của drain() trong view.js
    for (const e of S.events) {
      const M = TuyetKy.MAU[e.m] || ['#ffd257', '#ffffff'];
      if (e.k === 'hit') { tong.push([S.t, e.v]); if (nums.length < 30) nums.push({ x: e.x + Math.random() * 14 - 7, y: e.y, v: e.v, crit: e.crit, t: 0 }); }
      else if (e.k === 'ouch') { nums.push({ x: e.x, y: e.y - 30, v: 'Trúng!', crit: true, t: 0 }); toe(e.x, e.y, 10, ['#ff5a47', '#ffffff'], 260, 0.4); }
      else if (e.k === 'die') toe(e.x, e.y, 6, ['#f3e7c9', '#b89a62'], 190, 0.4);
      else if (e.k === 'slash') { fx.push({ ...e, t: 0, T: 0.3 }); toe(e.x + Math.cos(e.a) * e.r * 0.8, e.y + Math.sin(e.a) * e.r * 0.8, 5, M, 240, 0.3); }
      else if (e.k === 'kytia') fx.push({ ...e, t: 0, T: 0.26 }); else if (e.k === 'kyroi') fx.push({ ...e, t: 0, T: 0.28 }); else if (e.k === 'kychem' || e.k === 'kyvuot') { fx.push({ ...e, t: 0, T: 0.24 }); toe(e.x, e.y, 3, M, 240, 0.3); }
      else if (e.k === 'bolt') { fx.push({ ...e, z: Array.from({ length: 8 }, () => Math.random() * 26 - 13), t: 0, T: 0.24 }); toe(e.x, e.y, 4, ['#ffffff', '#9fd0ff'], 260, 0.3); }
      else if (e.k === 'nova' || e.k === 'boom') fx.push({ k: 'ring', x: e.x, y: e.y, r: e.r, c: NOVA[e.c] || '#ff9a4a', t: 0, T: 0.35 });
      else if (e.k === 'hinhno') fx.push({ ...e, t: 0, T: 0.42 });
      else if (e.k === 'kyno') { if (e.trum) fx.push({ k: 'hinhno', kieu: 0, x: e.x, y: e.y, r: e.r, m: 'k_' + S.lord, t: 0, T: 0.34 }); if (e.m === 'k_taothao') fx.push({ k: 'kiem', x: e.x, y: e.y, m: e.m, trum: e.trum, t: 0, T: e.trum ? 0.55 : 0.4 }); else fx.push({ k: 'ring', x: e.x, y: e.y, r: e.r, c: e.trum ? '#ffb43c' : M[0], trum: e.trum, t: 0, T: e.trum ? 0.5 : 0.35 }); toe(e.x, e.y, 6, M, 260, 0.45); }
    }
    S.events.length = 0;
  }
  function co() { // cỡ khung vẽ
    const kv = cv || (sT && sT.cv); if (!kv) return; dpr = Math.min(2, devicePixelRatio || 1); W = kv.clientWidth; H = kv.clientHeight; if (!W || !H) return; for (const k of [cv, sT && sT.cv]) if (k) { k.width = Math.round(W * dpr); k.height = Math.round(H * dpr); } Z = Math.min(1.3, W / 620, H / 470); cache = {}; Canh.quen(); if (S && cv) veSan(); if (sT) voiTrum(veSan);
  }
  // ---- sân tập của trùm (sT): cùng luật và cách vẽ với sân của tướng, chạy lần lượt với nó. i: chiêu đang xem (3 = chiêu lúc nổi giận, 4 = chiêu tủ), chay: người chơi chạy vòng quanh hay đứng yên ----
  let sT = null;
  function voiTrum(f) { const cu = [cv, g, S, fx, nums, acc, tong]; ({ cv, g, S, fx, nums, acc } = sT); tong = []; f(); Object.assign(sT, { fx, nums, acc }); [cv, g, S, fx, nums, acc, tong] = cu; }
  function datTrum(c, i) {
    const Q = Sim.create(7, { char: c === 'quanvu' ? 'luubi' : 'quanvu', diff: 1 }), p = Q.p; p.weapons = {}; p.B = {}; p.hp = p.maxHp = 1e9; Q.waves = []; Q.spawnAcc = -1e9; Q.firstBox = Q.bossAt = p.next = p.nem = 1e9; Q.lord = c; Q.bossSpawned = true;
    const b = Q.boss = Sim.spawn(Q, 'boss', 200, -20); b.lord = c; b.cd = 0.5; b.sp = 0; Object.assign(sT, { c, i, S: Q, fx: [], nums: [], acc: 0 });
  }
  function buocTrum() {
    const b = S.boss, p = S.p, i = sT.i; b.hp = b.maxHp * (i > 2 ? 0.4 : 1); b.gian = i > 2; b.pat = i > 2 ? 3 - i : i - 1; if (S.t > 50) S.t = 1; // luôn ra đúng chiêu đang xem
    if (b.st === 0 && b.cd < 2) { b.x += (200 - b.x) * 0.07; b.y += (-20 - b.y) * 0.07; } // đánh xong thì về chỗ
    const a = S.t * 1.5, dx = sT.chay ? Math.cos(a) * 105 - p.x : -p.x, dy = sT.chay ? Math.sin(a) * 85 - p.y : -p.y, d = Math.hypot(dx, dy); Sim.step(S, d > 4 ? dx / d : 0, d > 4 ? dy / d : 0); p.hp = p.maxHp; S.gems.length = 0;
    for (const e of S.enemies) if (e !== b && (e.song = (e.song || 0) + 1) > 330) e.dead = true; // quân được gọi ra thì ở lại vài giây
  }
  function veSan() {
    const p = S.p, s = Z * dpr, tx = Math.round(W * dpr / 2), ty = Math.round(H * dpr / 2); g.setTransform(1, 0, 0, 1, 0, 0);
    const C = { x: 0, y: 0, vw: W / 2 / Z, vh: H / 2 / Z, W, H, Z, dpr, tx, ty, t: S.t, calm, put }; Canh.nen(g, S, C); g.globalAlpha = 1; for (const e of S.enemies) if (e.st === 1 && e.ax != null) { Canh.lan(g, C, e, 330); if (e.type === 'boss') TrumVe.lan(g, C, e, 330, S.lord); } for (const h of S.vung) if (!(h.cho > 0)) h.q ? Canh.baoNo(g, h, null) : TrumVe.nen(g, C, h, S.lord); for (const f of fx) if (f.k === 'hinhno') TrumVe.no(g, f, f.t / f.T);
    for (const q of S.shots) if (q.k !== 'ten') VFX.kyNen(g, q, S, mid); for (const f of fx) if (LOW[f.k]) VFX.ngan(g, f, f.t / f.T, true); g.globalAlpha = 1;
    for (const e of S.enemies.slice().sort((a, b) => a.y - b.y)) {
      const [n, h, fps] = { ma: ['d-ma', 74, 11], cung: ['d-cung', 56, 6], xe: ['d-xe', 84, 5], boss: [S.lord, 150, 5] }[e.type] || ['d-tot', 56, 7], feet = e.y + e.r * 0.85, yen = e.nha || e.stun > 0 || (e.type === 'boss' && (e.st === 1 || e.st === 3)); if (e.type === 'boss') Canh.haoKhi(g, C, e.x, feet, e.r); Canh.bong(g, e.x, feet, e.r * 1.15);
      put(n, yen ? 1 : Math.floor(S.t * fps + e.id * 0.7) % 4, h, e.flash > 0 ? 'flash' : e.slow > 0 ? 'ice' : '', e.x, feet, p.x > e.x ? 1 : -1);
      if (e.stun > 0) { g.fillStyle = '#ffd257'; for (let i = 0; i < 3; i++) { const a = S.t * 7 + i * 2.1; g.fillRect(e.x + Math.cos(a) * e.r * 0.8 - 2.5, feet - h - 4 + Math.sin(a) * 4, 5, 5); } }
    }
    for (const q of S.shots) { if (q.k === 'ten') VFX.vet(g, q); else VFX.ky(g, q, S, mid, ICON[q.k], TV); g.globalAlpha = 1; }
    Canh.bong(g, p.x, p.y + 13, 17); put(p.char, p.moving ? Math.floor(S.t * 9) % 4 : 1, 66, '', p.x, p.y + 13, S.boss && S.boss.x < p.x ? -1 : 1);
    for (const f of fx) if (f.k !== 'hinhno') { VFX.ngan(g, f, f.t / f.T, false); g.globalAlpha = 1; }
    for (const h of S.vung) if (!(h.cho > 0)) h.q ? Canh.roi(g, C, h, mid) : TrumVe.vien(g, h); for (const q of S.eshots) q.tr ? TrumVe.dan(g, C, q, S.lord) : Canh.ten(g, C, q); g.globalAlpha = 1;
    g.textAlign = 'center'; g.lineJoin = 'round'; for (const n of nums) { g.globalAlpha = Math.min(1, 2 - n.t / 0.25); g.font = `400 ${n.crit ? 19 : 13}px "Dela Gothic One","Segoe UI",sans-serif`; const y = n.y - 40 * Math.sqrt(n.t); g.lineWidth = 4; g.strokeStyle = '#250906'; g.strokeText(n.v, n.x, y); g.fillStyle = n.crit ? '#ffb43c' : '#fff3d8'; g.fillText(n.v, n.x, y); } g.globalAlpha = 1;
  }
  const troiFx = (L, dt) => { for (const f of L) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; } } return L.filter(f => f.t < f.T); };
  function khung(now) {
    requestAnimationFrame(khung); const dt0 = Math.min(0.1, (now - last) / 1000 || 0), dt = dt0 * cham; last = now;
    if (sT && W) { const o = sT.cv.getBoundingClientRect(), d = dt0 * sT.cham; if (o.bottom > 0 && o.top < innerHeight) voiTrum(() => { acc += d; while (acc >= Sim.DT) { acc -= Sim.DT; buocTrum(); suKien(); } fx = troiFx(fx, d); for (const n of nums) n.t += d; nums = nums.filter(n => n.t < 0.5); veSan(); }); }
    if (!S || !cv || !W || dung) return;
    acc += dt; while (acc >= Sim.DT) { acc -= Sim.DT; buoc(S); suKien(); }
    fx = troiFx(fx, dt); for (const n of nums) n.t += dt; nums = nums.filter(n => n.t < 0.5);
    veSan(); tong = tong.filter(x => S.t - x[0] < 5); if (now - ve > 250) { ve = now; const e = $('dps'); if (e) e.textContent = vn(tong.reduce((a, x) => a + x[1], 0) / Math.max(1, Math.min(5, S.t)), 0); }
  }
  function lamLai() { S = san(c0, lv0, kieu0, { buff: buff0, muon: muon0 }); fx = []; nums = []; tong = []; acc = 0; if (W) veSan(); }

  // ---- trang từng tướng ----
  const nut = (nhom, v, t, on) => `<button class="opt" data-${nhom}="${v}" aria-pressed="${on}">${t}</button>`;
  const hang = (a, b) => b ? `<dt>${a}</dt><dd>${b}</dd>` : '', LV = [1, 2, 3, 4, 5, 6, 'evo', 'tt'], TEN_LV = { evo: 'Tiến hóa', tt: 'Tối thượng' }, tenLv = l => TEN_LV[l] || 'Cấp ' + l, bangLv = l => l === 'evo' ? EVOS : l === 'tt' ? TT : null;
  const loai = X => X.loai === 'suc' ? 'Ngoại công' : 'Nội công', can = k => Object.entries(TT[k].can);
  // một kỳ duyên; c: tướng đang xem, khỏi ghi lại tên
  const theDuyen = (d, c) => `<div class="kd"><div class="mats">${d.t.map(q => `<a href="#${q}" title="${CHARS[q].name}">${mat(q, 44)}</a>`).join('')}</div><div><b>${d.ten}</b><small>${c ? 'Cùng ' + d.t.filter(q => q !== c).map(q => CHARS[q].name).join(' và ') : d.t.map(q => CHARS[q].name).join(', ')}</small><p><em>Mỗi người:</em> ${d.chi}</p><p><em>Hợp kích:</em> ${KD.TA_KIEU[d.kieu]}</p>${c ? '' : `<p class="tich">${d.goi}.</p>`}</div></div>`;
  let luot = 0; // đổi trang thì bỏ phép đo đang chạy dở
  function theoLuot(viec) { const my = ++luot; let i = 0; (function lam() { if (my !== luot) return; const t0 = performance.now(); while (i < viec.length && performance.now() - t0 < 12) viec[i++](); if (i < viec.length) setTimeout(lam); })(); }
  const { HANH, hanhCua, heSo } = Sim, tranHe = (c, m) => Sim.DIFFS.map((D, i) => [D, i]).filter(([D]) => m ? heSo(c, D.hanh) > 1 : heSo(c, D.hanh) < 1).map(([D, i]) => `trận ${i + 1} ${D.name}`).join(', ');
  function tuong(c) {
    const T = CHARS[c], k = 'k_' + c, X = WEAPONS[k], E = EVOS[k], [dv, tam, nham, trung, tien] = CO_CHE[c] || ['', 'Tầm', '', X.desc[0], E.desc], early = T.early || 0, duyen = DUYEN.filter(d => d.t.includes(c)), chung = ALL.filter(q => q !== c && EVOS['k_' + q].need === E.need);
    c0 = c; document.title = `${X.name}, tuyệt kỹ của ${T.name} | Wiki Tam Quốc Survivors`;
    $('nd').innerHTML = `<header class="dau"><span class="vien">${mat(c, 92)}</span><div><h1>${T.name}</h1><p class="phe">${SIDES[T.side]}, hành ${HANH[hanhCua(c)].name}. Đánh mạnh hơn 20% ở ${tranHe(c, 1)}; yếu đi 15% ở ${tranHe(c, 0)}. Đòn đánh có thể gây ${Sim.HIEU[hanhCua(c)].ten.toLowerCase()}: ${Sim.HIEU[hanhCua(c)].desc}.</p><p><b>${T.buff}.</b> ${T.desc}</p></div></header>
      <section class="ten">${ico(k, 72)}<div><h2>${X.name}</h2><p>${X.desc[0]}</p></div></section>
      <section class="tap"><canvas id="san" role="img" aria-label="Sân tập ${X.name}"></canvas>
        <div class="dk"><div class="nhom" role="group" aria-label="Cấp">${LV.map(l => nut('lv', l, tenLv(l), l === lv0)).join('')}</div>
        <div class="nhom" role="group" aria-label="Mục tiêu">${nut('kieu', 'mot', 'Một bia', kieu0 === 'mot')}${nut('kieu', 'dam', '24 bia', kieu0 === 'dam')}${nut('kieu', 'tran', 'Quân tràn tới', kieu0 === 'tran')}</div>
        <div class="nhom" role="group" aria-label="Tùy chọn">${nut('tc', 'cham', 'Chậm 4 lần', cham < 1)}${nut('tc', 'dung', 'Dừng', dung)}${nut('tc', 'buff', 'Kèm buff của tướng', buff0)}${nut('tc', 'muon', 'Tướng khác dùng', muon0)}</div>
        <p class="so">Sát thương mỗi giây, tính 5 giây gần nhất: <b id="dps">0</b></p></div></section>
      <section><h3>Cách ra đòn</h3><dl>${hang('Loại', loai(X) + ', mạnh thêm theo điểm ' + CHISO[X.loai].name)}${hang('Nhắm', nham)}${hang('Trúng đòn', trung)}${hang('Khi tiến hóa', tien)}${hang('Bậc Tối thượng', TT[k].desc)}</dl></section>
      <section><h3>Số liệu từng cấp</h3><div class="cuon"><table><thead><tr><th>Cấp</th><th>Mỗi đòn</th><th>Hồi chiêu</th>${dv ? `<th>Số ${dv}</th>` : ''}${tam ? `<th>${tam}</th>` : ''}<th>Một bia, mỗi giây</th><th>24 bia, mỗi giây</th></tr></thead><tbody>${LV.map((l, i) => { const e = bangLv(l), v = f => e ? e[k][f] : X[f][i]; return `<tr data-lv="${l}" class="${l === lv0 ? 'on' : ''}"><th>${e ? tenLv(l) : l}</th><td>${vn(v('dmg'), 1)}</td><td>${vn(v('cd'))} giây</td>${dv ? `<td>${v('n')}</td>` : ''}${tam ? `<td>${v('r')}</td>` : ''}<td id="m${l}">…</td><td id="d${l}">…</td></tr>`; }).join('')}</tbody></table></div>
        <p class="ghi">Hai cột cuối đo bằng máy trong ${GIAY} giây: bia bất tử đứng yên, không tính buff, điểm tiềm năng, bổ trợ hay cửa hàng. Tướng khác mượn chiêu thì sát thương còn ${MUON * 100}% và chỉ lên tới bản tiến hóa.</p></section>
      <section><h3>Tiến hóa và Tối thượng</h3><div class="ghep">${ico(k, 60)}<span>${X.name}<br><small>cấp ${6 - early}${early ? ' (tướng khác: cấp 6)' : ''}</small></span><b>+</b>${ico(E.need, 60)}<span>${PASSIVES[E.need].name}<br><small>${PASSIVES[E.need].desc}</small></span><b>=</b>${ico(k + '*', 60)}<span>${E.name}<br><small>${E.desc}</small></span></div>
        <div class="ghep">${ico(k + '*', 60)}<span>${E.name}<br><small>chỉ khi ${T.name} tự dùng</small></span>${can(k).map(([a, v]) => `<b>+</b>${ico(a, 60)}<span>${CHISO[a].name} ${v}<br><small>điểm tiềm năng</small></span>`).join('')}<b>=</b>${ico(k + '!', 60)}<span>${TT[k].name}<br><small>${TT[k].desc}</small></span></div>
        <p class="ghi">Mỗi lần lên cấp được ${DIEM} điểm tiềm năng, tính lại từ đầu ở mỗi ván. Cộng hết vào hai chỉ số trên thì cấp ${1 + can(k).reduce((t, x) => t + x[1], 0) / DIEM} là đủ, thẻ Tối thượng sẽ hiện ra ở lần chọn thẻ kế tiếp.</p>
        <p>Một thẻ ${PASSIVES[E.need].name} dùng ghép được cho nhiều tuyệt kỹ. Cùng cần thẻ này:</p><div class="lk">${chung.map(q => `<a href="#${q}">${ico('k_' + q, 34)}<span>${WEAPONS['k_' + q].name}<small>${CHARS[q].name}</small></span></a>`).join('')}</div></section>
      ${duyen.length ? `<section><h3>Kỳ duyên khi chơi nhóm</h3><div class="kds">${duyen.map(d => theDuyen(d, c)).join('')}</div><p class="ghi">${LUAT_DUYEN} <a href="#ky-duyen">Xem cả ${DUYEN.length} kỳ duyên</a></p></section>` : ''}
      <section><h3>Báu vật của ${T.name}</h3><div class="kds">${TB.cua(c).map(k => theDo(TB.MON[k], c)).join('')}</div>${TB.BR[c] ? `<p style="display:flex;align-items:center;gap:14px"><span class="vien">${mat('b-' + c, 76)}</span><span>Mặc đủ bốn món thì ${T.name} đổi sang tạo hình này.</span></p><p><b>Bộ riêng ${TB.BR[c][0]}</b>, chỉ có tác dụng khi ${T.name} mặc. ${boRiengCua(c).map((t, i) => (i + 2) + ' món: ' + t).join('. ')}.</p>` : ''}<p class="ghi">Rơi khi hạ ${T.name} làm trùm${TB.BR[c] ? ', mỗi lần một món, ưu tiên món bạn chưa có' : ''}. Chỉ số trên đã tính gấp rưỡi vì đúng chủ. <a href="#trang-bi" style="text-decoration:underline">Xem mọi trang bị</a></p></section>
      <section><h3>Khi ${T.name} làm trùm</h3>${sanTrum()}<div style="margin-top:12px">${dongChieu(c)}</div><p class="ghi"><a href="#trum" style="text-decoration:underline">Xem tất cả trùm và quân địch</a></p></section>`;
    cv = $('san'); g = cv.getContext('2d', { alpha: false }); lamLai(); ganTrum(c);
    $('nd').querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { lv0 = TEN_LV[b.dataset.lv] ? b.dataset.lv : +b.dataset.lv; $('nd').querySelectorAll('[data-lv]').forEach(q => { const on = q.dataset.lv === String(lv0); if (q.tagName === 'TR') q.classList.toggle('on', on); else q.setAttribute('aria-pressed', on); }); lamLai(); });
    $('nd').querySelectorAll('[data-kieu]').forEach(b => b.onclick = () => { kieu0 = b.dataset.kieu; $('nd').querySelectorAll('[data-kieu]').forEach(q => q.setAttribute('aria-pressed', q === b)); lamLai(); });
    $('nd').querySelectorAll('[data-tc]').forEach(b => b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true', x = b.dataset.tc; b.setAttribute('aria-pressed', on); if (x === 'cham') cham = on ? 0.25 : 1; else if (x === 'dung') dung = on; else { if (x === 'buff') buff0 = on; else muon0 = on; lamLai(); } });
    theoLuot(LV.flatMap(l => [['m', 'mot'], ['d', 'dam']].map(([id, kieu]) => () => { $(id + l).textContent = vn(doST(c, l, kieu), 0); })));
  }

  // ---- kỳ duyên: số liệu ở ky-duyen.js ----
  const LUAT_DUYEN = `Đủ các tướng này trong một đội thì từng người trong nhóm được cộng chỉ số suốt trận. Đứng cách nhau dưới ${KD.GAN} mà quanh đó có từ 5 quân địch thì hợp kích tự nổ ra, ${KD.HOI} giây một lần.`;
  function kyDuyen() {
    cv = null; S = null; document.title = 'Kỳ duyên khi chơi nhóm | Wiki Tam Quốc Survivors'; const L = DUYEN.map(d => ({ d, t: bo([d.ten, d.chi, d.goi, KD.TA_KIEU[d.kieu], ...d.t.map(q => CHARS[q].name)].join(' ')) }));
    $('nd').innerHTML = `<header><h1>${DUYEN.length} kỳ duyên khi chơi nhóm</h1><p>${LUAT_DUYEN} Hợp kích mạnh dần theo thời gian trận đấu.</p><input id="tim2" type="search" placeholder="Tìm tướng hoặc tác dụng" aria-label="Tìm kỳ duyên"></header><div class="kds">${DUYEN.map(d => theDuyen(d)).join('')}</div><p id="khong2" hidden>Không có kỳ duyên nào khớp. Thử tên một tướng, ví dụ: Quan Vũ.</p>`;
    $('tim2').oninput = () => { const t = bo($('tim2').value.trim()); let n = 0; document.querySelectorAll('.kds .kd').forEach((e, i) => { e.hidden = !L[i].t.includes(t); if (!e.hidden) n++; }); $('khong2').hidden = !!n; };
  }

  // ---- trùm và quân địch: máu, sát thương đo bằng chính luật chơi ----
  const NE = { set: 'Chạy liên tục, đừng dừng lại', thapset: 'Bước chéo ra giữa hai nhánh', lao1: 'Bước ngang khỏi làn đỏ', lao3: 'Cứ hiện làn đỏ là bước ngang, đủ ba lần', quet: 'Lùi xa khỏi vòng đỏ quanh trùm', quetlao: 'Lùi khỏi vòng rồi bước ngang bốn lần', mua: 'Ra khỏi vòng đỏ và chờ hết đợt hai', tuong: 'Tìm khe trống rồi đứng vào', tuong2: 'Tìm khe của từng bức, bức nào tới trước lách trước', kiem: 'Bước ngang, đừng lùi thẳng', kiem7: 'Đứng giữa hai hàng kiếm', lung: 'Chạy tới trước, đừng quay lại', an: 'Chạy một đường dài, đừng vòng lại chỗ cũ', vongan: 'Thoát qua cửa trống trước khi giữa vòng nổ', toa: 'Lách giữa hai mũi tên', toa3: 'Lùi xa cho khe tên rộng ra', quat: 'Chạy ngang ra ngoài hình quạt', xoan: 'Đi vòng theo chiều xoắn', dam: 'Rời khỏi vòng đỏ dưới chân', lan: 'Chạy ra xa trùm', bay: 'Đi giữa các vòng, đừng đứng lại', goitot: 'Dọn cung thủ trước', goima: 'Bước ngang khi ngựa phi tới', goicung: 'Áp sát hoặc ra ngoài tầm bắn', goixe: 'Đừng đứng trên làn đỏ của lực sĩ' };
  for (const c of ALL) NE['t_' + c] = TrumTu.NE[c][1];
  const nghin = v => Math.round(v).toLocaleString('vi-VN'), GDW = ['Cung thủ bắn chùm 3 mũi', 'Lực sĩ ném đá vào chỗ bạn đứng, kỵ binh phi xa và chuẩn hơn', 'Tử sĩ viền đỏ nổ khi ngã, kỵ binh xông theo hàng', 'Mưa tên, cung thủ bắn chùm 5 mũi (chỉ trận 5)'];
  const sanTrum = c => `<div class="tap"><canvas id="sanT" role="img" aria-label="Trùm ra chiêu"></canvas><div class="dk"><div class="nhom" id="chieuT" role="group" aria-label="Chiêu của trùm"></div><div class="nhom" role="group" aria-label="Người chơi">${nut('nt', 'yen', 'Đứng yên', true)}${nut('nt', 'chay', 'Chạy vòng', false)}${nut('nt', 'cham', 'Chậm 4 lần', false)}</div><p id="neT" class="so"></p></div></div>`;
  function ganTrum(c) { // gắn sân tập trùm vào khung vừa vẽ; bấm tên chiêu ở bất kỳ danh sách nào trong trang cũng xem được
    const k = $('sanT'); sT = { cv: k, g: k.getContext('2d', { alpha: false }), chay: false, cham: 1 };
    const xem = (c, i) => { datTrum(c, i); $('chieuT').innerHTML = TRUM[c].map((x, j) => nut('ct', j, CHIEU[x] + (j === 3 ? ' (nổi giận)' : j === 4 ? ' (chiêu tủ)' : ''), j === i)).join(''); $('neT').innerHTML = `${CHARS[c].name}: ${CHIEU[TRUM[c][i]]}. ${i === 4 ? TrumTu.NE[c][0] + '. ' : ''}<span class="ne">Né: ${NE[TRUM[c][i]]}</span>`; const s = $('chonT'); if (s) s.value = c; if (W) voiTrum(veSan); };
    $('chieuT').onclick = e => { const b = e.target.closest('[data-ct]'); if (b) xem(sT.c, +b.dataset.ct); }; $('nd').querySelectorAll('[data-nt]').forEach(b => b.onclick = () => { if (b.dataset.nt === 'cham') { sT.cham = sT.cham < 1 ? 1 : 0.25; b.setAttribute('aria-pressed', sT.cham < 1); return; } sT.chay = b.dataset.nt === 'chay'; $('nd').querySelectorAll('[data-nt="yen"],[data-nt="chay"]').forEach(q => q.setAttribute('aria-pressed', q === b)); });
    $('nd').querySelectorAll('[data-xem]').forEach(b => b.onclick = () => { const [c, i] = b.dataset.xem.split(':'); xem(c, +i); $('sanT').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }); if ($('chonT')) $('chonT').onchange = () => xem($('chonT').value, 0);
    xem(c, 0); co();
  }
  const dongChieu = c => `<ol class="trum">${TRUM[c].map((x, i) => `<li><button class="xem" data-xem="${c}:${i}" title="Xem trên sân tập">${CHIEU[x]}</button>${i === 3 ? ' (khi dưới nửa máu)' : i === 4 ? ' (chiêu tủ, khi dưới nửa máu)<small>' + TrumTu.NE[c][0] + '</small>' : ''}<small class="ne">Né: ${NE[x]}</small></li>`).join('')}</ol>`;
  function trumDich() {
    cv = null; S = null; document.title = 'Trùm và quân địch | Wiki Tam Quốc Survivors'; const moc = (d, them) => { const Q = Sim.create(1, { diff: d }); Q.t = Sim.BOSS_TIME; Q.bosses = them || 0; if (them) Q.t += them * 100; return Sim.spawn(Q, 'boss', 900, 0); };
    const L = ALL.map(c => bo([CHARS[c].name, SIDES[CHARS[c].side], ...TRUM[c].map(x => CHIEU[x])].join(' ')));
    $('nd').innerHTML = `<header><h1>Trùm và quân địch</h1><p>Trùm ra ở phút thứ ${Sim.BOSS_TIME / 60}. Mỗi trùm đánh lần lượt ba chiêu; còn dưới nửa máu thì nổi giận, chạy nhanh hơn 30%, ra chiêu dày hơn, có thêm chiêu thứ tư và tung chiêu tủ riêng của mình. Mỗi trùm có biểu tượng, màu và hoa văn đòn đánh riêng. Bỏ chạy quá xa thì trùm phi nước đại đuổi kịp. Trùm không bị choáng hay đẩy lùi, làm chậm chỉ còn 40% tác dụng. Ở trận 5, cứ hạ một trùm thì quân thường trâu thêm 50%, trùm kế tiếp cũng trâu hơn; đánh chậm thì địch không trâu thêm, chỉ đánh đau dần theo thời gian.</p></header>
      <section><h3>Xem trùm ra chiêu</h3><p style="margin-bottom:10px"><label>Chọn trùm <select id="chonT">${Object.entries(SIDES).map(([k, n]) => `<optgroup label="${n}">${ALL.filter(c => CHARS[c].side === k).map(c => `<option value="${c}">${CHARS[c].name}</option>`).join('')}</optgroup>`).join('')}</select></label></p>${sanTrum()}<p class="ghi">Bấm tên một chiêu ở các bảng bên dưới cũng xem được. Vùng viền vàng khép kín là chỗ trùm sắp đánh, vạch đỏ chạy hết là nổ. Vùng có cung xanh ngọc là chiêu của phe mình, đứng vào không sao.</p></section>
      <section><h3>Trùm của năm trận</h3><div class="kds">${Sim.DIFFS.map((D, i) => { const e = moc(i); return `<div class="kd"><div class="mats"><a href="#${D.lord}">${mat(D.lord, 56)}</a></div><div><b>${CHARS[D.lord].name}</b><small>Trận ${i + 1}: ${D.name}, hành ${HANH[D.hanh].name}</small><p><em>Máu:</em> ${nghin(e.maxHp)}. <em>Sát thương mỗi đòn:</em> ${nghin(e.dmg)}</p>${dongChieu(D.lord)}</div></div>`; }).join('')}</div><p class="ghi">Số liệu khi chơi một mình, chưa tính giảm sát thương của bạn. Chơi nhóm thì trùm nhiều máu và đánh đau hơn.</p></section>
      <section><h3>Ngũ hành</h3><div class="cuon"><table class="nh"><thead><tr><th>Hành</th><th class="trai">Phe</th><th class="trai">Trận</th><th class="trai">Khắc</th><th class="trai">Hiệu ứng khi đánh trúng</th></tr></thead><tbody>${['kim', 'moc', 'tho', 'thuy', 'hoa'].map(h => `<tr><th><span class="hh">${ico(h, 30)}${HANH[h].name}</span></th><td class="trai">${SIDES[CHARS[ALL.find(c => hanhCua(c) === h)].side]}</td><td class="trai">${Sim.DIFFS.map((D, i) => D.hanh === h ? i + 1 + '. ' + D.name : '').join('')}</td><td class="trai">${HANH[HANH[h].khac].name}</td><td class="trai"><b>${Sim.HIEU[h].ten}:</b> ${Sim.HIEU[h].desc}</td></tr>`).join('')}</tbody></table></div><p class="ghi">Phe của bạn khắc hành của trận thì mọi đòn mạnh hơn 20%, bị khắc thì yếu đi 15%, còn lại như thường. Ở trận 5, hạ trùm đầu xong thì hành của trận đổi theo phe của trùm mới nhất.</p><p class="ghi">Mỗi lần đánh trúng, dù bằng kỹ năng nào, có ${Math.round(Sim.NGAM * 100)}% cơ hội gây hiệu ứng của hành mình. Bỏng và độc cộng dồn khi trúng thêm. Địch vừa dính thì có biểu tượng của hành đó cạnh đầu. Mặc đủ 3 báu vật cùng phe thì đòn mang thêm hành của <a href="#trang-bi" style="text-decoration:underline">bộ hoàng kim</a> đó.</p></section>
      <section><h3>Bình máu</h3><p>Quân địch ngã có thể rơi bình máu, hồi 20 máu. Chơi nhóm thì một người nhặt là cả đội còn đứng cùng hồi, ở xa cũng được. Người đã ngã phải được cứu dậy trước. Vì hồi cho cả đội nên nhóm càng đông bình máu rơi càng thưa.</p></section>
      <section><h3>Vào trận đang đánh</h3><p>Chơi nhóm luôn đánh trận 5. Có mã phòng hoặc link mời thì vào lúc nào cũng được, kể cả khi phòng đang đánh: chọn tướng rồi bấm Vào trận luôn. Trong lúc chờ ở phòng vẫn mở Cửa hàng và Trang bị để nâng cấp, thay đồ được. Người vào sau đứng cạnh đồng đội, được bù đủ điểm tiềm năng, ô kỹ năng và lượt chọn thẻ (gộp ba cấp một lượt, tối đa 24 lượt) theo cấp và số rương của đội. Vàng và kỷ lục tính từ lúc vào. Người mới chọn bù thẻ xong thì địch mới mạnh lên theo số người; đủ tướng thì kỳ duyên cũng mở. Trùm ở ngoài màn hình thì mép màn hình có mặt trùm và mũi tên đỏ chỉ hướng.</p></section>
      <section><h3>Mã nhận quà</h3><p>Vào Cửa hàng, bấm Nhập mã nhận quà. Mã có thể tặng vàng, trang bị, đồ khắc tên riêng hoặc danh hiệu. Cần đăng nhập Google, mỗi tài khoản nhận một lần cho mỗi mã. Đồ khắc tên có chỉ số như món thường. Danh hiệu hiện cạnh tên trong phòng chơi nhóm.</p></section>
      <section><h3>Rớt mạng khi chơi nhóm</h3><p>Rớt mạng giữa trận thì trò chơi tự nối lại, lỡ tải lại trang cũng tự vào lại. Chỗ của bạn được giữ tới hết trận: còn nguyên cấp, kỹ năng, các lượt chọn thẻ và báu vật trùm rơi trong lúc vắng. Quay lại thì đứng cạnh đồng đội, ba giây đầu không bị thương. Nếu người cuối cùng còn đứng bị rớt, cả đội chờ tối đa một phút. Bấm Rời trận thì không vào lại được. Trận chạy trên máy chủ phòng. Chủ phòng thoát hoặc mất mạng giữa trận thì một máy khác tự lên thay, trận lùi lại vài giây rồi đánh tiếp, chủ cũ vẫn vào lại được bằng chính máy đó.</p><p>Số ms cạnh tên mỗi người là độ trễ mạng tới chủ phòng: dưới 100 là tốt, trên 250 thì dễ thấy chậm. Nên để người có mạng ổn định nhất tạo phòng. Cả phòng phải dùng cùng một bản trò chơi, máy nào đang mở bản cũ sẽ được nhắc tải lại trang.</p></section>
      <section><h3>Bảng xếp hạng trận 5</h3><p>Bấm nút hình cúp ở trang chính để xem. Xếp theo thời gian trụ được, có bảng tuần (làm mới lúc 0 giờ thứ Hai) và bảng mọi lúc, chia riêng Đơn, Đơn + quân nhu và Nhóm. Trụ từ 1 phút là lên được bảng, mỗi người giữ thành tích tốt nhất. Muốn có tên thì đăng nhập Google rồi tự chọn tên hiện ra. Ai luyện thành Bất Diệt Kim Thân thì chỉ tính tới lúc đó, chơi nhóm thì tính tới lúc người đầu tiên trong đội luyện thành. Vào trận giữa chừng thì tính từ lúc vào.</p><p>Bấm vào một người trên bảng để xem thống kê của họ: tổng sát thương, sát thương lên trùm, số quái hạ, số nam châm nhặt được và số lần nằm xuống. Sát thương chỉ tính phần máu địch thật sự mất, quái hạ tính cho người đánh đòn cuối. Hết trận cũng có bảng so cả đội, số cao nhất mỗi cột có màu vàng.</p></section>
      <section><h3>Quân nhu</h3><p>Mua ở Cửa hàng trước khi vào trận, dùng cho đúng một trận, mỗi loại một phần. Chơi nhóm thì quân nhu của ai người ấy dùng.</p><div class="cuon"><table><thead><tr><th>Quân nhu</th><th>Tác dụng</th><th>Giá</th></tr></thead><tbody>${Object.values(Sim.QN).map(d => `<tr><th>${d.name}</th><td>${d.desc}</td><td>${nghin(d.gia)} vàng</td></tr>`).join('')}</tbody></table></div></section>
      <section><h3>Rương và cấp dư</h3><p>Rương đồng cho 1 cấp, rương bạc 2 cấp, rương vàng 3 cấp. Thẻ bạn chọn dùng không hết thì cấp dư tự chuyển sang món bạn đang có, lần lượt: tuyệt kỹ của tướng mình, bổ trợ dùng để ghép, rồi món gần đầy nhất. Thẻ tiến hóa, Tối thượng và Nghỉ chân tính là 1 cấp. Cấp dư không mở món mới; mọi món đều đầy thì mỗi cấp dư hồi 30 máu.</p></section>
      <section><h3>Trận 5 không có hồi kết</h3><p>Hạ một trùm được 100 vàng (nhân hệ số trận) và một rương vàng, 75 giây sau trùm kế xuất hiện. Từ trùm thứ hai là các tướng bạn đang <a href="#trang-bi" style="text-decoration:underline">truy nã</a>, ra lần lượt. Hết danh sách, hoặc không truy nã ai, thì trùm là một trong 36 tướng, ra hết lượt mới lặp lại. Mỗi trùm hạ được cho thêm 1 ô kỹ năng, kể từ trùm đầu.</p><p class="ghi">Máu trùm nếu hạ mỗi trùm mất khoảng 25 giây: ${[0, 1, 2, 3, 4].map(n => 'trùm ' + (n + 1) + ' là ' + nghin(moc(4, n).maxHp)).join(', ')}.</p></section>
      <section><h3>Quân thường học thêm chiêu theo thời gian</h3><div class="cuon"><table><thead><tr><th>Giai đoạn</th><th>Trận 1</th><th>Trận 2 đến 5</th><th class="trai">Có thêm</th></tr></thead><tbody>${GDW.map((t, i) => { const g = n => n < Sim.MOC.length ? Math.floor(Sim.MOC[n] / 60) + ':' + String(Sim.MOC[n] % 60).padStart(2, '0') : ''; return `<tr><th>${i + 1}</th><td>${g(i + 1) || 'không có'}</td><td>${g(i) || 'hạ trùm đầu'}</td><td class="trai">${t}</td></tr>`; }).join('')}</tbody></table></div><p class="ghi">Ở trận 5, mỗi trùm ngã thì quân thường lên thêm một giai đoạn và ra đòn dày hơn. Treo máy đứng yên không bị phạt gì thêm, nhưng đá, tên và quân địch vẫn đánh như thường.</p><p class="ghi">Ở trận 5, từ phút thứ ${Sim.BOSS_TIME / 60} quân địch đánh đau thêm 25% mỗi phút. Mỗi điểm «giảm mỗi đòn» trừ thẳng 1 sát thương và còn bớt thêm ${Math.round(Sim.GIAM * 100)}%, tối đa 50%.</p></section>
      <section><h3>Chiêu của cả 36 trùm</h3><input id="tim2" type="search" placeholder="Tìm tướng hoặc chiêu" aria-label="Tìm trùm"><div class="kds" id="dsTrum" style="margin-top:12px">${ALL.map(c => `<div class="kd"><div class="mats"><a href="#${c}">${mat(c, 48)}</a>${TrumVe.anh(c, 44)}</div><div><b>${CHARS[c].name}</b><small>${SIDES[CHARS[c].side]}</small>${dongChieu(c)}</div></div>`).join('')}</div><p id="khong2" hidden>Không có trùm nào khớp. Thử tên một tướng hoặc một chiêu, ví dụ: tên xoắn ốc.</p></section>`;
    $('tim2').oninput = () => { const t = bo($('tim2').value.trim()); let n = 0; document.querySelectorAll('#dsTrum .kd').forEach((e, i) => { e.hidden = !L[i].includes(t); if (!e.hidden) n++; }); $('khong2').hidden = !!n; }; ganTrum('truonggiac');
  }

  // ---- trang bị: số liệu ở trang-bi.js ----
  const tenBoCua = m => [m.rieng ? '' : TB.BO[CHARS[m.chu].side][0], TB.BR[m.chu] ? TB.BR[m.chu][0] + ' (riêng)' : ''].filter(Boolean).join(', ');
  const boRiengCua = c => { const r = TB.BR[c], h = hanhCua(c), D = Sim.HIEU[h].doi; return [TB.viet(r[1]), TB.viet(r[2]) + ', đòn đánh gây ' + Sim.HIEU[h].ten.toLowerCase() + ' thường gấp đôi' + (D ? ', ' + D.desc : ''), TB.viet(r[3], r[4])]; };
  const theDo = (m, c) => `<div class="kd do b-${m.bac}${TB.BR[m.chu] ? ' r-' + m.chu : ''}">${ico(m.ma, 56)}<div><b>${m.ten}</b><small>${TB.O[m.o]}${m.chu && !c ? ', rơi từ <a href="#' + m.chu + '" style="text-decoration:underline">' + CHARS[m.chu].name + '</a>, bộ ' + tenBoCua(m) : ''}</small><p>${TB.dong(m, 0, c).join('<br>')}</p></div></div>`;
  // lời đồn; ai đã luyện thành (kho lưu có kim) thì mới thấy đủ điều kiện
  function kimThan() {
    let co = 0; try { co = (JSON.parse(localStorage.getItem('tst-save')) || {}).kim; } catch (e) { co = 0; }
    return co ? `<section><h3>Bất Diệt Kim Thân</h3><p>Trong trận 5, Sinh khí đạt ${Sim.KIM} điểm, ${PASSIVES.giap.name} và ${PASSIVES.thuoc.name} đều cấp ${PASSIVES.giap.max} hoặc đã ghép vào tuyệt kỹ, mình mặc bốn báu vật hoàng kim +${TB.MAX} mà món nào cũng có dòng máu, giảm đòn hoặc hồi máu. Khi đó không gì hạ được bạn nữa, vàng và trang bị vẫn nhặt được như thường.</p></section>` : `<section><h3>Lời đồn</h3><p>Có người dồn cả đời vào sinh khí, khiên thuốc không thiếu thứ gì, mình mang bốn báu vật hộ thân rèn tới tận cùng. Từ đó gươm giáo chẳng làm gì được.</p></section>`;
  }
  function trangBi() {
    cv = null; S = null; document.title = 'Trang bị và báu vật | Wiki Tam Quốc Survivors'; const D = Object.values(TB.MON), pt = v => Math.round(v * 100) + '%', L = D.filter(m => m.bac === 'h'), chu = L.map(m => bo([m.ten, TB.O[m.o], CHARS[m.chu].name, tenBoCua(m), ...TB.dong(m, 0)].join(' ')));
    $('nd').innerHTML = `<header><h1>Trang bị và báu vật</h1><p>Hạ một trùm thì mỗi người trong đội nhặt được một món. Có bốn ô: vũ khí, giáp, mũ, bảo vật. Trùng món đã có thì món đó tự rèn thêm một bậc, mỗi bậc +${pt(TB.REN)} chỉ số, tối đa +${TB.MAX}; rèn đủ rồi thì món trùng đổi thành vàng (trắng ${TB.BAN.t}, xanh ${TB.BAN.x}, hoàng kim ${TB.BAN.h}).</p></header>
      ${kimThan()}<section><h3>Bộ hoàng kim</h3><p>Báu vật của các tướng cùng một phe là một bộ. Mặc 2 món thì được dòng đầu, mặc 3 món thì được thêm dòng thứ hai và đòn đánh mang thêm hành của phe đó, mặc đủ 4 món thì được cả ba dòng, kể cả khi tướng của bạn thuộc phe khác. Tướng cùng phe với bộ thì hiệu ứng của mình ra thường gấp đôi; riêng ${['thuy', 'tho', 'moc'].map(h => SIDES[ALL.map(c => CHARS[c].side).find(s => Sim.PHE_HANH[s] === h)] + ' còn mạnh hơn: ' + Sim.HIEU[h].doi.desc).join(', ')}. Bậc rèn không ảnh hưởng tới phần cộng của bộ. Có 4 ô nên có thể mặc đủ 4 món một phe, 3 món kèm một món phe khác, hoặc 2 món mỗi phe.</p><div class="cuon"><table><thead><tr><th>Phe</th><th class="trai">Bộ</th><th class="trai">2 món</th><th class="trai">3 món</th><th class="trai">4 món</th></tr></thead><tbody>${Object.entries(TB.BO).map(([s, [t, a, b, c]]) => `<tr><th>${SIDES[s]}</th><td class="trai">${t}</td><td class="trai">${TB.viet(a)}</td><td class="trai">${TB.viet(b)}, đòn gây thêm ${Sim.HIEU[Sim.PHE_HANH[s]].ten.toLowerCase()}${Sim.HIEU[Sim.PHE_HANH[s]].ngoai ? ' (tướng phe khác: ' + Sim.HIEU[Sim.PHE_HANH[s]].ngoai.desc + ')' : ''}</td><td class="trai">${TB.viet(c)}</td></tr>`).join('')}</tbody></table></div></section>
      <section><h3>Bộ riêng của tướng</h3><p>${Object.keys(TB.BR).map(c => CHARS[c].name).join(' và ')} có thêm ba báu vật, cùng với báu vật cũ thành một bộ bốn món. Bộ riêng chỉ có tác dụng khi chính tướng đó mặc; tướng khác mặc vẫn được chỉ số của từng món. Ba món thêm không tính vào bộ của phe, còn báu vật cũ thì tính cho cả hai bộ. Mỗi lần rơi được một món, ưu tiên món bạn chưa có. Mặc đủ bốn món thì tướng đổi tạo hình, đồng đội cũng nhìn thấy.</p>${Object.keys(TB.BR).map(c => `<p><b><a href="#${c}" style="text-decoration:underline">${CHARS[c].name}</a>, bộ ${TB.BR[c][0]}</b><br>${boRiengCua(c).map((t, i) => (i + 2) + ' món: ' + t).join('<br>')}</p>`).join('')}</section>
      <section><h3>Tỉ lệ rơi</h3><div class="cuon"><table><thead><tr><th>Trận</th><th>Trắng</th><th>Xanh</th><th>Hoàng kim</th></tr></thead><tbody>${Sim.DIFFS.map((d, i) => { const [h, x] = TB.TI_LE[i]; return `<tr><th>${i + 1}. ${d.name}</th><td>${pt(1 - h - x)}</td><td>${pt(x)}</td><td>${pt(h)}</td></tr>`; }).join('')}</tbody></table></div><p class="ghi">Đồ hoàng kim là báu vật riêng của trùm vừa ngã. Bốn trận đầu chỉ có một chủ tướng, muốn báu vật của 36 tướng thì đánh trận 5. Tướng mặc đúng báu vật của mình thì chỉ số tăng gấp rưỡi.</p></section>
      <section><h3>Truy nã</h3><p>Ở trang Trang bị trong trò chơi, chọn tối đa ${Sim.MAX_SAN} tướng để truy nã. Ở trận 5, sau trùm đầu, các tướng này ra lần lượt theo thứ tự đã chọn. Hạ tướng đang truy nã, ở bất cứ trận nào, mà không rơi báu vật thì được đếm một lần hụt; tới lần thứ ${TB.HUT} chắc chắn rơi, rơi rồi thì tướng đó xuống cuối hàng. Mỗi tướng đếm riêng, bỏ ra rồi chọn lại vẫn giữ số lần hụt. Chơi nhóm thì trùm ra theo danh sách của chủ phòng, còn số lần hụt mỗi người đếm riêng.</p></section>
      <section><h3>Mua báu vật còn thiếu</h3><p>Ở trang Trang bị, trả ${nghin(TB.MUA)} vàng để nhận ngẫu nhiên một báu vật hoàng kim mà bạn chưa có, nên không bao giờ trùng. Muốn đúng một món thì truy nã chủ của nó.</p></section>
      <section><h3>Rèn bằng vàng</h3><div class="cuon"><table><thead><tr><th>Đồ</th>${TB.GIA.h.map((_, i) => `<th>Lên +${i + 1}</th>`).join('')}<th>Tổng</th></tr></thead><tbody>${Object.entries(TB.GIA).map(([b, L]) => `<tr><th>${TB.BAC[b]}</th>${L.map(v => `<td>${nghin(v)}</td>`).join('')}<td>${nghin(L.reduce((a, v) => a + v, 0))}</td></tr>`).join('')}</tbody></table></div><p class="ghi">Phải có món đó trong kho rồi mới rèn được.</p></section>
      <section><h3>${L.length} báu vật hoàng kim</h3><input id="tim2" type="search" placeholder="Tìm món, tướng hoặc chỉ số" aria-label="Tìm báu vật"><div class="kds" id="dsDo" style="margin-top:12px">${L.map(m => theDo(m)).join('')}</div><p id="khong2" hidden>Không có báu vật nào khớp. Thử: chí mạng, Lữ Bố, giáp.</p></section>
      <section><h3>Đồ xanh, hai dòng chỉ số</h3><div class="kds">${D.filter(m => m.bac === 'x').map(m => theDo(m)).join('')}</div></section><section><h3>Đồ trắng, một dòng chỉ số</h3><div class="kds">${D.filter(m => m.bac === 't').map(m => theDo(m)).join('')}</div></section>`;
    $('tim2').oninput = () => { const t = bo($('tim2').value.trim()); let n = 0; document.querySelectorAll('#dsDo .kd').forEach((e, i) => { e.hidden = !chu[i].includes(t); if (!e.hidden) n++; }); $('khong2').hidden = !!n; };
  }

  // ---- bảng so sánh 36 tuyệt kỹ ----
  let ssLv = 6, ssCot = 'dam';
  function soSanh() {
    cv = null; S = null; document.title = 'So sánh tuyệt kỹ | Wiki Tam Quốc Survivors';
    $('nd').innerHTML = `<header><h1>So sánh 36 tuyệt kỹ</h1><p>Sát thương mỗi giây do máy đo trong ${GIAY} giây lên bia bất tử đứng yên, không tính buff, điểm tiềm năng, bổ trợ hay cửa hàng. Choáng, làm chậm, hút, hồi máu không nằm trong con số này. Bấm tên cột để sắp xếp.</p><div class="nhom">${LV.map(l => nut('ss', l, tenLv(l), l === ssLv)).join('')}</div></header><p id="dang" role="status"></p><div class="cuon" id="bang"></div>`;
    $('nd').querySelectorAll('[data-ss]').forEach(b => b.onclick = () => { ssLv = TEN_LV[b.dataset.ss] ? b.dataset.ss : +b.dataset.ss; $('nd').querySelectorAll('[data-ss]').forEach(q => q.setAttribute('aria-pressed', q === b)); chay(); });
    const COT = { mot: 'Một bia', dam: '24 bia', cd: 'Hồi chiêu' };
    function bang() {
      const L = ALL.map(c => { const B = bangLv(ssLv); return { c, mot: doST(c, ssLv, 'mot'), dam: doST(c, ssLv, 'dam'), cd: B ? B['k_' + c].cd : WEAPONS['k_' + c].cd[ssLv - 1] }; }).sort((a, b) => ssCot === 'cd' ? a.cd - b.cd : b[ssCot] - a[ssCot]);
      $('dang').textContent = ''; $('bang').innerHTML = `<table class="ss"><thead><tr><th>Hạng</th><th>Tuyệt kỹ</th><th>Bổ trợ để tiến hóa</th>${Object.entries(COT).map(([k, t]) => `<th aria-sort="${k !== ssCot ? 'none' : k === 'cd' ? 'ascending' : 'descending'}"><button data-cot="${k}">${t}</button></th>`).join('')}</tr></thead><tbody>${L.map((r, i) => `<tr><td>${i + 1}</td><th><a href="#${r.c}">${ico('k_' + r.c + (ssLv === 'evo' ? '*' : ssLv === 'tt' ? '!' : ''), 34)}<span>${(bangLv(ssLv) || WEAPONS)['k_' + r.c].name}<small>${CHARS[r.c].name}, ${SIDES[CHARS[r.c].side]}</small></span></a></th><td>${PASSIVES[EVOS['k_' + r.c].need].name}</td><td>${vn(r.mot, 0)}</td><td>${vn(r.dam, 0)}</td><td>${vn(r.cd)} giây</td></tr>`).join('')}</tbody></table>`;
      $('bang').querySelectorAll('[data-cot]').forEach(b => b.onclick = () => { ssCot = b.dataset.cot; bang(); $('bang').querySelector(`[data-cot="${ssCot}"]`).focus(); });
    }
    function chay() { $('bang').innerHTML = ''; theoLuot([...ALL.map((c, i) => () => { doST(c, ssLv, 'mot'); doST(c, ssLv, 'dam'); $('dang').textContent = `Đang đo ${i + 1}/${ALL.length}`; }), bang]); }
    chay();
  }

  // ---- danh sách bên trái, tìm kiếm, địa chỉ #mã ----
  const bo = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  function danhSach() {
    $('ds').innerHTML = Object.entries(SIDES).map(([p, n]) => `<div class="phe1"><h2>${n}</h2><div class="luoi">${ALL.filter(c => CHARS[c].side === p).map(c => `<a href="#${c}" data-c="${c}">${mat(c, 40)}<span>${CHARS[c].name}<small>${WEAPONS['k_' + c].name}</small></span></a>`).join('')}</div></div>`).join('');
    const tim = {}; for (const c of ALL) { const k = 'k_' + c; tim[c] = bo([CHARS[c].name, CHARS[c].buff, CHARS[c].desc, WEAPONS[k].name, WEAPONS[k].desc[0], EVOS[k].name, TT[k].name, TT[k].desc, loai(WEAPONS[k]), PASSIVES[EVOS[k].need].name, ...DUYEN.filter(d => d.t.includes(c)).map(d => d.ten), ...(CO_CHE[c] || [])].join(' ')); }
    $('tim').oninput = () => { const t = bo($('tim').value.trim()); let co_ = 0; document.querySelectorAll('.phe1').forEach(d => { let n = 0; d.querySelectorAll('a').forEach(a => { a.hidden = !tim[a.dataset.c].includes(t); if (!a.hidden) n++; }); d.hidden = !n; co_ += n; }); $('khong').hidden = !!co_; };
  }
  function di(dau) {
    let h = location.hash.slice(1); if (h !== 'so-sanh' && h !== 'ky-duyen' && h !== 'trum' && h !== 'trang-bi' && !Sim.isChar(h)) h = ALL[0]; luot++; sT = null;
    if (h === 'so-sanh') soSanh(); else if (h === 'ky-duyen') kyDuyen(); else if (h === 'trum') trumDich(); else if (h === 'trang-bi') trangBi(); else tuong(h);
    document.querySelectorAll('nav a').forEach(a => { if (a.getAttribute('href') === '#' + h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (!dau) { const y = $('nd').getBoundingClientRect().top; if (y < 0 || innerWidth <= 820) $('nd').scrollIntoView(); }
  }
  atlas.onload = () => { document.documentElement.style.setProperty('--sp', `url("${atlas.src}")`); danhSach(); di(!location.hash); addEventListener('hashchange', () => di()); addEventListener('resize', co); Canh.xong = () => { cache = {}; if (S && W && dung) veSan(); }; requestAnimationFrame(khung); };
  atlas.onerror = () => { $('nd').textContent = 'Không tải được sprites.png. File này phải nằm cạnh wiki.html.'; };
  atlas.src = 'sprites.png' + V;
  window.__wiki = { doST, CO_CHE, CHIEU, NE, get sT() { return sT; }, get S() { return S; } }; // để kiểm thử
})();
