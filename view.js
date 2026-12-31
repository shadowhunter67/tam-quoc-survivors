// Vẽ, âm thanh, điều khiển. Không chứa luật chơi: luật nằm ở sim.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAY = /[?&]may-choi(?:=(\d+))?/.exec(location.search), FAST = MAY ? Math.max(1, Math.min(8, +MAY[1] || 1)) : 1; // ?may-choi=4: máy tự chơi, nhanh gấp 4
  let dirty = true, kin = false, bui = 0, W, H, Z, dpr, S = Sim.create(1), screen = 'menu', fx = [], nums = [], shake = 0, tab = '', camX = 0, camY = 0, acc = 0, last = 0;

  // Máy không vẽ kịp thì tự hạ từng nấc: hình trong trận bớt nét và vẽ gọn (`yeu`: bớt bóng, bớt lửa trang trí); chữ, nút, vùng báo đòn không đổi.
  // Hạ mà không nhanh hơn (máy bị khóa 30 khung vì tiết kiệm pin) thì trả lại nấc cũ, 60 giây sau mới thử lại
  const NET = [2, 1.5, 1.15]; let netMuc = 0, netT = 0, netN = 0, netCu = 0, netNghi = 0, netLuc = 0;
  function xetNet(now) {
    const d = (now - netLuc) / 1000; netLuc = now; if (!(d > 0 && d < 0.4) || document.hidden) return; netT += d; netN++; if (netT < 4) return; // xét 4 giây một lần theo thời gian trung bình mỗi khung
    const tb = netT / netN; netT = netN = 0; if (netNghi > 0) { netNghi -= 4; return; }
    if (netCu) { const cu = netCu; netCu = 0; if (tb > cu * 0.94) { netMuc--; netNghi = 60; resize(); return; } }
    if (tb > 0.0225 && netMuc < NET.length - 1) { netCu = tb; netMuc++; resize(); netT = -0.5; }
  }
  function resize() {
    dpr = Math.min(NET[netMuc], devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
    Z = Math.max(0.55, Math.min(1.6, Math.min(W / 620, H / 620))); cache = {}; Canh.quen(); dirty = true; setSpawnR();
  }
  cv.addEventListener('contextrestored', () => { cache = {}; Canh.quen(); VFX.quen(); dirty = true; const c = $('duel'); if (c) c.dataset.f = ''; }); // card đồ họa khởi động lại thì mọi hình vẽ sẵn bị xóa: vẽ lại, không thì màn hình đen
  function setSpawnR() { S.spawnR = Math.min(900, Math.hypot(W, H) / 2 / Z + 50); }

  // ---- sprite: thu nhỏ sẵn đúng cỡ màn hình rồi dán lại, nên đông quân vẫn nhẹ ----
  const SP = window.SPRITES, atlas = new Image(); let cache = {};
  const ART = { tot: ['d-tot', 56, 7], ma: ['d-ma', 74, 11], xe: ['d-xe', 84, 5], cung: ['d-cung', 56, 6], boss: ['', 150, 5], ...Canh.QUAI }; // tên ảnh, chiều cao, khung/giây; trùm lấy ảnh tướng theo trận
  const QUAN = Sim.DIFFS.map((_, i) => Object.fromEntries(Object.entries(ART).map(([k, [n, h, f]]) => [k, [i ? n.replace('d-', 'd' + (i + 1) + '-') : n, h, f]]))); // mỗi trận một đội quân riêng; ảnh chưa tải xong thì tạm dùng quân Khăn Vàng
  const art = t => t === 'boss' ? [S.lord, 150, 5] : (S.diff && Canh.anh('quan.png') ? QUAN[S.diff] : ART)[t], A = 'bieu-tuong', B2 = 'bieu-tuong-2', IC = 'icon';
  // mã kỹ năng / trợ lực / món cửa hàng -> [bảng biểu tượng, ô]
  const ICON = { mau: [A, 0], giap: [A, 1], chienma: [A, 2], binhphap: [IC, 19], trong: [A, 4], luong: [A, 5], baokich: [IC, 15], tam: [IC, 14], thuoc: [IC, 17], vanmay: [IC, 24], yencuong: [IC, 16],
    heal: [A, 6], luc: [B2, 1], toc: [A, 2], vang: [B2, 3], doi: [B2, 2], ruong: [IC, 20], coin: [B2, 0], box1: [IC, 20], box2: [IC, 21], box3: [IC, 22] };
  // ky1..3: tuyệt kỹ theo thứ tự CHARS; te1..3: hình bản tiến hóa, mã thêm dấu *; tt1..3: bản Tối thượng, mã thêm dấu !
  const TAM = (t, i) => i < 36 ? [t + (1 + (i >> 4)), i % 16] : [t + (t === 'tb' ? 9 : 4), i - 36]; // 48 tướng đầu nằm nối nhau ở tấm 1 đến 3, 12 tướng thêm 2026-12-31 ở tấm riêng
  Object.keys(Sim.CHARS).forEach((c, i) => { ICON['k_' + c] = i < 28 ? [i < 16 ? 'ky1' : 'ky2', i % 16] : i < 36 ? ['ky3', i - 28] : ['ky4', i - 36]; ICON['k_' + c + '*'] = TAM('te', i); ICON['k_' + c + '!'] = TAM('tt', i); });
  Object.keys(Sim.CHISO).forEach((k, i) => { ICON[k] = ['tt3', 4 + i]; }); ['kim', 'moc', 'thuy', 'hoa', 'tho'].forEach((k, i) => { ICON[k] = ['tt3', 9 + i]; }); // năm hành
  ['ruou', 'giapmay', 'giayco', 'binhthu', 'quatlong', 'camnang', 'doankiem', '', 'thanhmai', 'dongtuoc', 'cungvang'].forEach((k, i) => { if (k) ICON[k] = ['te3', 4 + i]; }); for (const k in Sim.NGUA) ICON[k] = ['n-' + k, 0];
  Object.keys(Sim.CHARS).forEach((c, i) => { ICON['h:' + c] = TAM('tb', i); }); // tb1..3: báu vật theo thứ tự CHARS, rồi đồ trắng, đồ xanh theo ô, cuối là giá binh khí
  const TB = window.TrangBi, O_TB = Object.keys(TB.O); for (const k in TB.MON) { const m = TB.MON[k]; if (m.bac !== 'h') ICON[k] = ['tb3', (m.bac === 'x' ? 8 : 4) + O_TB.indexOf(m.o)]; } const ICON0 = Object.assign({}, ICON); Object.assign(ICON, TB.hinhRieng); /* ICON0: hình gốc của báu vật, dùng khi người chơi chưa có món nào của bộ riêng */ ICON.thiet = ['tb5', 15]; ICON.gia = ['tb3', 12];
  const VFX = window.HieuUng, LOW = { ring: 1, seo: 1, slash: 1, bolt: 1 };
  // độ mờ chung của lớp chiêu người chơi: mọi lệnh đặt độ mờ trên khung vẽ đều nhân với mo. Càng nhiều chiêu càng mờ, trùm hay quân địch đang ra đòn thì mờ thêm để thấy chỗ né
  let mo = 1, moLop = 0.8; const GA = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha'); Object.defineProperty(g, 'globalAlpha', { get() { return GA.get.call(this); }, set(v) { GA.set.call(this, v * mo); } });
  function tinhMo() { let n = S.shots.length; for (const f of fx) if (!f.trum && f.k !== 'p' && f.k !== 'ghost') n++; const dich = S.vung.length || S.eshots.length || (S.boss && !S.boss.dead), dau = dich ? 0.55 : 0.8, m = Math.max(dich ? 0.22 : 0.4, dau - Math.max(0, n - 8) * 0.009); moLop += (m - moLop) * 0.12; return moLop; }
  const cuaDich = f => f.trum || f.k === 'ghost'; // đòn của trùm và xác quân ngã thì giữ nguyên độ đậm
  let nhe = 1; // giảm số hạt khi máy yếu (đo ở frame)
  // bắn n hạt ra quanh (x, y): o = { c: [màu], v: tốc độ, g: rơi xuống, T: giây, s: cỡ, a, w: hướng và độ xòe, k }
  function toe(x, y, n, o) { n = calm ? 0 : Math.round(n * nhe); for (let i = 0; i < n && fx.length < 320; i++) { const a = o.a === undefined ? Math.random() * 6.283 : o.a + (Math.random() * 2 - 1) * o.w, v = o.v * (0.35 + Math.random() * 0.65), d = o.d ? o.d * Math.random() : 0; fx.push({ k: o.k || 'p', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g || 0, c: o.c[i % o.c.length], s: o.s || 5, t: 0, T: o.T * (0.6 + Math.random() * 0.4) }); } }
  const ten = c => Sim.isChar(c) ? Sim.CHARS[c].name : 'Trùm', VH = i => !!Sim.DIFFS[i].endless; // VH: trận vô hạn
  const KHO = ['Dễ', 'Vừa', 'Khó', 'Rất khó', 'Cực khó, vô hạn'];
  const BAN = (/\?v=([\w.-]+)/.exec((document.currentScript || {}).src) || [])[1] || ''; // phiên bản, do dong-dau.js ghi vào index.html
  async function xemBanMoi() { // về trang chính thì hỏi máy chủ xem có bản mới không; mất mạng hoặc mở từ file thì thôi
    if (!BAN || !location.protocol.startsWith('http')) return; let moi = '';
    try { moi = (/view\.js\?v=([\w.-]+)/.exec(await (await fetch(location.pathname, { cache: 'no-store' })).text()) || [])[1]; } catch (e) { return; }
    const o = $('ban-moi'); if (o && moi && moi !== BAN) { o.innerHTML = '<button class="go">Có bản mới, bấm để cập nhật</button>'; o.firstChild.onclick = () => location.reload(); }
    if (moi && moi !== BAN) { banMoi = moi; if (screen === 'menu') taiBan(); }
  }
  // có bản mới thì tự tải lại: ngay nếu đang ở trang chính, còn vừa xong trận thì lúc bấm chơi ván mới. Đang đánh hoặc đang trong phòng thì không bao giờ. Mỗi bản chỉ thử một lần, không được thì còn nút bấm
  let banMoi = ''; function taiBan() { if (!banMoi || Net.ws) return false; try { if (sessionStorage.getItem('tst-ban') === banMoi) return false; sessionStorage.setItem('tst-ban', banMoi); } catch (e) { return false; } location.reload(); return true; }
  addEventListener('focus', () => { if (screen === 'menu') xemBanMoi(); }); setInterval(() => { if (!document.hidden && ['menu', 'end'].includes(screen)) xemBanMoi(); }, 180000);
  const MAX_P = 10, TEAM = ['#ff5a47', '#5aa9ff', '#6fe07a', '#d58bff', '#ffa63d', '#3fe0d8', '#ff8ac2', '#f4f1e6', '#b98a5e', '#c6e03f']; // màu vòng chân và tên từng người
  function sprite(name, f, hgt, look, lat) {
    const px = Math.max(8, Math.round(hgt * Z * dpr)), k = name + f + '|' + px + look + (lat ? '<' : ''); if (cache[k]) return cache[k];
    if (lat) { const a = sprite(name, f, hgt, look), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = a.width; c.height = a.height; x.translate(a.width, 0); x.scale(-1, 1); x.drawImage(a, 0, 0); c.ax = a.width - a.ax; c.pad = a.pad; return cache[k] = c; } // bản lật mặt vẽ sẵn: dán thẳng, khỏi đổi hệ trục cho từng quân
    const m = SP[name], cw = m.c || 99, fx0 = m.x + f % cw * m.w, fy0 = m.y + Math.floor(f / cw) * m.h, q = px / m.h, pad = look === 'do' ? 8 : 4, c = document.createElement('canvas'); c.width = Math.ceil(m.w * q) + pad * 2; c.height = px + pad * 2;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const src = m.a ? Canh.anh(m.a + '.png') : atlas, blit = (dx, dy) => x.drawImage(src, fx0, fy0, m.w, m.h, pad + dx, pad + dy, m.w * q, px);
    if (look === 'gold' || look === 'do') VFX.vien(c, x, (y, dx, dy) => y.drawImage(src, fx0, fy0, m.w, m.h, pad + dx, pad + dy, m.w * q, px), look); // viền vàng: bản tiến hóa, viền đỏ vàng: Tối thượng
    if (look === 'ghost') { blit(0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; } // 'ghost' = trắng toàn thân, 'flash' = sáng lên khi trúng đòn
    if (look !== 'ghost') blit(0, 0); if (look === 'ice' || look === 'flash') { x.globalCompositeOperation = 'source-atop'; x.fillStyle = look === 'ice' ? '#6fc4ff80' : '#ffffff48'; x.fillRect(0, 0, c.width, c.height); }
    if (look.startsWith('vat')) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = ANH.dat[+look[3] + 1] + '38'; x.fillRect(0, 0, c.width, c.height); } // đồ trên đất ngả theo màu nền để lùi ra sau quân
    c.ax = pad + m.ax * q; c.pad = pad; return cache[k] = c;
  }
  // (x, y) là điểm chân chạm đất; face = 1 nhìn phải, -1 nhìn trái
  function put(name, f, hgt, look, x, y, face, tilt) {
    const u = 1 / (Z * dpr); if (!tilt) { const c = sprite(name, f, hgt, look, face < 0); g.drawImage(c, x - c.ax * u, y - (c.height - c.pad) * u, c.width * u, c.height * u); return; }
    const c = sprite(name, f, hgt, look); g.save(); g.translate(x, y); g.rotate(tilt); g.scale(face < 0 ? -u : u, u); g.drawImage(c, -c.ax, -(c.height - c.pad)); g.restore();
  }
  function mid(name, f, size, look, x, y, rot) { const c = sprite(name, f, size, look), u = 1 / (Z * dpr), w = c.width * u, h = c.height * u; if (!rot) return g.drawImage(c, x - w / 2, y - h / 2, w, h); g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); }
  const shadow = (x, y, r) => Canh.bong(g, x, y, r), TV = { put, sprite, get u() { return 1 / (Z * dpr); } }; // cho hieu-ung.js vẽ hổ, rồng...
  // ---- chữ số nổi: vẽ sẵn từng ký tự (viền đậm, tô chuyển màu) rồi dán, nhẹ hơn viết chữ mỗi khung ----
  const CHU = '"Dela Gothic One","Segoe UI",sans-serif', KIEU = [['#ffffff', '#ffe0b0', 12.5], ['#fff7b8', '#ff9420', 19], ['#ffffff', '#35e6c0', 25]];
  function kyTu(t, chi) {
    const [c1, c2, h] = KIEU[chi], px = Math.max(8, Math.round(h * Z * dpr)), k = 'chu' + chi + t + '|' + px; if (cache[k]) return cache[k];
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = `400 ${px}px ${CHU}`, pad = Math.ceil(px * 0.3); x.font = f; const w = x.measureText(t).width; c.width = Math.ceil(w) + pad * 2; c.height = Math.ceil(px * 1.35) + pad * 2; const y = pad + px * 1.05;
    x.font = f; x.lineJoin = 'round'; x.lineWidth = px * 0.34; x.strokeStyle = '#250906'; x.strokeText(t, pad, y); const d = x.createLinearGradient(0, y - px * 0.8, 0, y); d.addColorStop(0, c1); d.addColorStop(1, c2); x.fillStyle = d; x.fillText(t, pad, y); c.w = w; c.pad = pad; return cache[k] = c;
  }
  function so(t, chi, x, y, to) { t = String(t); const u = to / (Z * dpr); let w = 0; for (const ch of t) w += kyTu(ch, chi).w; x -= w * u / 2; for (const ch of t) { const c = kyTu(ch, chi); g.drawImage(c, x - c.pad * u, y - c.height * u * 0.7, c.width * u, c.height * u); x += c.w * u; } }
  const CAM = {}; // khung nhìn gửi cho canh.js
  function draw() {
    const p = S.p; camX = p.x; camY = p.y; const sh = (calm ? 0 : shake) * dpr, s_ = Z * dpr, tx = Math.round(W * dpr / 2 + (Math.random() - 0.5) * sh - camX * s_), ty = Math.round(H * dpr / 2 + (Math.random() - 0.5) * sh - camY * s_); // tròn điểm ảnh để nền luôn nét
    const C = Object.assign(CAM, { x: camX, y: camY, vw: W / 2 / Z, vh: H / 2 / Z, W, H, Z, dpr, tx, ty, t: S.t, calm, put, yeu: VFX.yeu = netMuc > 0 }), choi = screen !== 'menu' && screen !== 'net';
    Canh.nen(g, S, C); if (choi && !p.dead) Canh.quangTuong(g, p.x, p.y + 8); g.globalAlpha = 1;
    const vx = W / 2 / Z + 60, vy = H / 2 / Z + 60, vis = o => Math.abs(o.x - camX) < vx && Math.abs(o.y - camY) < vy;
    for (const m of S.gems) if (vis(m)) {
      if (m.box) { const u = S.t * 3 + m.id; Canh.ruong(g, C, m, BOXC[m.box]); g.globalAlpha = 1; mid('icon', 19 + m.box, 44 + m.box * 3, '', m.x, m.y - 6 - Math.abs(Math.sin(u)) * 5); }
      else if (m.heal || m.coin || m.nam) { shadow(m.x, m.y + 11, 11); const y = m.y + (calm ? 0 : Math.sin(S.t * 3 + m.id) * 1.6); if (m.nam) mid('nam-cham', 1, 36, '', m.x, y); else if (m.heal) mid('bieu-tuong', 8, 34, '', m.x, y); else mid('bieu-tuong-2', 0, 23 + m.coin * 2, '', m.x, y); }
      else Canh.ngoc(g, C, m);
    }
    for (const e of S.enemies) if (e.st === 1 && (e.ax || e.ay)) { // báo trước cú lao
      Canh.lan(g, C, e, Canh.DA[e.type] || 330); if (e.type === 'boss') TrumVe.lan(g, C, e, 330, S.lord);
    }
    if (choi) BienCo.ve(g, S, put, calm);
    const visV = h => h.kieu ? Math.abs(h.x - camX) < vx + (h.d || 0) + h.r && Math.abs(h.y - camY) < vy + (h.d || 0) + h.r : vis(h); // vùng của trùm có thể dài hoặc rất to
    for (const h of S.vung) if (!(h.cho > 0) && visV(h)) h.q ? Canh.baoNo(g, h, null) : TrumVe.nen(g, C, h, S.lord);
    for (const f of fx) if (f.k === 'hinhno' && visV(f)) TrumVe.no(g, f, f.t / f.T);
    const pulse = Math.sin(S.t * 9);
    const lop = tinhMo(); mo = lop; for (const s of S.shots) if (s.k !== 'ten' && vis(s)) { mo = VFX.bai(s) ? Math.max(lop, 0.7) : lop; VFX.kyNen(g, s, S, mid); } for (const f of fx) if (LOW[f.k] && vis(f)) { mo = cuaDich(f) ? 1 : lop; VFX.ngan(g, f, f.t / f.T, true); } mo = 1; g.globalAlpha = 1;
    let trumVe = null; const seen = S.enemies.filter(vis).sort((a, b) => a.y - b.y); // xa vẽ trước, gần vẽ sau
    for (const e of seen) {
      const hop = e.type === 'ma' && e.st ? Math.abs(Math.sin(S.t * 14 + e.id)) * 5 : 0;
      if (e.tinh || e.type === 'trong' || e.type === 'daosi' || e.type === 'phuthuy') Canh.quai(g, C, e);
      const [name, h0, fps] = art(e.type), h = e.tinh ? h0 * Sim.TO : h0, stop = e.stun > 0 || (e.type === 'ma' ? !e.st : e.type === 'cung' ? e.st > 0 : e.st === 1), feet = e.y + e.r * 0.85;
      const tg = S.players.length > 1 ? S.players.reduce((a, q) => !q.dead && !q.gone && (a.dead || a.gone || Math.hypot(q.x - e.x, q.y - e.y) < Math.hypot(a.x - e.x, a.y - e.y)) ? q : a) : p;
      if (Math.abs(tg.x - e.x) > 6) e.face = tg.x > e.x ? 1 : -1;
      if (e.type === 'boss') Canh.haoKhi(g, C, e.x, feet, e.r); if (!C.yeu || e.type === 'boss') shadow(e.x, feet, e.r * 1.15); if (e.type === 'boss') { trumVe = [e, name, stop ? 1 : Math.floor(S.t * fps + e.id * 0.7) % 4, h, feet]; continue; } /* trùm vẽ sau chiêu của người chơi, xem veTrum */ if (e.type === 'thichkhach' && !e.st && !(e.stun > 0)) g.globalAlpha = 0.42; put(name, stop ? 1 : Math.floor(S.t * fps + e.id * 0.7) % 4, h, e.flash > 0.05 && !calm ? 'flash' : e.slow > 0 && !(e.slowBy < 0.5) ? 'ice' : e.type === 'camtu' && e.st === 1 && S.t * 9 % 1 < 0.5 ? 'do' : '', e.x, feet - hop, e.face || 1); g.globalAlpha = 1; const nhan = !C.yeu || e.tinh || seen.length < 45; if (nhan && e.burn > 0) mid('icon', 5, 12 + 2 * Math.min(5, e.tang || 1) + 2 * pulse, '', e.x, feet - h * 0.35);
      if (nhan && e.hh && ICON[e.hh]) mid(ICON[e.hh][0], ICON[e.hh][1], 14, '', e.x + e.r * 0.9, e.y + e.r - h * 0.8); // hành vừa dính
      if (e.stun > 0) { g.fillStyle = '#ffd257'; for (let i = 0; i < 3; i++) { const a = S.t * 7 + i * 2.1; g.fillRect(e.x + Math.cos(a) * e.r * 0.8 - 2.5, e.y + e.r - h - 4 + Math.sin(a) * 4, 4, 4); } }
    }
    for (const e of seen) if (e.tinh) Canh.tenQuai(g, e, e.y + e.r * 0.85 - art(e.type)[1] * Sim.TO - 8, Sim.TINH[e.type] || '');
    const team = S.players.length > 1;
    function drawHero(q) {
      if (q.gone) return; if (Math.abs(q.fx) > 0.2) q.face = q.fx > 0 ? 1 : -1; const col = TEAM[q.id];
      if (q.dead) { // ngã: nằm nghiêng, vòng tròn đầy dần khi có người cứu
        if (!team) return; g.globalAlpha = 0.6; put(hinhT(q.char, hienBo(q)), 1, 66, '', q.x + 24, q.y + 16, 1, -1.5); g.globalAlpha = 1;
        g.lineWidth = 5; g.strokeStyle = '#0d292599'; g.beginPath(); g.arc(q.x, q.y, 75, 0, 7); g.stroke(); g.strokeStyle = col; g.beginPath(); g.arc(q.x, q.y, 75, -1.57, -1.57 + q.rev * 6.283); g.stroke();
      } else {
        shadow(q.x, q.y + 13, 17); if (team) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, q.y + 13, 20, 8, 0, 0, 7); g.stroke(); }
        if (q.hm) { const n = calm ? 0 : S.t, r = 40 + (calm ? 0 : Math.sin(n * 3) * 2); g.strokeStyle = '#ffd257'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = n * 0.7 + i * Math.PI / 6, l = i % 2 ? 7 : 13; g.beginPath(); g.moveTo(q.x + Math.cos(a) * r, q.y - 14 + Math.sin(a) * r); g.lineTo(q.x + Math.cos(a) * (r + l), q.y - 14 + Math.sin(a) * (r + l)); g.stroke(); } g.globalAlpha = 0.3; g.fillStyle = '#ffd257'; g.beginPath(); g.arc(q.x, q.y - 14, r, 0, 7); g.fill(); g.globalAlpha = 1; g.lineWidth = 2; g.strokeStyle = '#fff3b0'; g.stroke(); }
        g.globalAlpha = q.inv > 0 && !q.hm && S.mode === 'play' && Math.floor(q.inv * 16) % 2 ? 0.55 : 1;
        if (q.m10) { const a = g.globalAlpha; haoMuoi(q); g.globalAlpha = a; }
        const hinh = hinhT(q.char, hienBo(q)), to = hienBo(q) ? SP[hinh].h / SP[q.char].h : 1; // tạo hình có mũ cao hơn thì vẽ cao hơn, để thân vẫn to như cũ
        const chay = q.moving && S.mode === 'play', T = q.than && Canh.anh('than.png') && KyDuyen.THAN[q.than], b = Math.floor(S.t * (T || q.ngua ? 10 : 9) + q.id) % 4;
        if (T) { // thần thú: chân người khuất sau yên, từ yên trở lên vẽ đè lên thần thú để cánh, đầu, bờm không che mặt
          const n = T.bay ? Math.sin(S.t * 5 + q.id) * 1.5 : chay ? [0, 2, 3, 1][b] : 0, m = q.face || 1, k = Math.floor(S.t * (chay ? 9 : T.bay ? 5 : 0) + q.id) % 4, yY = q.y + 16 - T.yen - T.bay - n, nguoi = () => put(hinh, 1, 62 * to, '', q.x, yY + 13, m);
          nguoi(); put('n-' + q.than, chay || T.bay ? k : 1, T.cao, '', q.x, q.y + 16 - T.bay - n, m); g.save(); g.beginPath(); g.rect(q.x - 90, yY - 130, 180, 131); g.clip(); nguoi(); g.restore(); }
        else if (q.ngua) { const nay = chay ? [0, 2, 3, 1][b] : 0, m = q.face || 1, N = Sim.NGUA[q.ngua]; put(hinh, 1, 62 * to, '', q.x + (N.lech === undefined ? -3 : N.lech) * m, q.y + 28 - (N.yen || 43) - nay, m); put('n-' + q.ngua, chay ? b : 1, N.cao || 70, '', q.x, q.y + 16 - nay, m); } // người vẽ trước, ngựa đè lên chân nên trông như ngồi trên yên
        else put(hinh, chay ? b : 1, 66 * to, '', q.x, q.y + 13, q.face || 1); g.globalAlpha = 1;
        if (q.vuong > 0) Canh.luoi(g, q.x, q.y - 12, 34, 0.9);
        VFX.quanh(g, q, S);
        { const k = Math.max(0, Math.min(1, q.hp / q.maxHp)), it = k < 0.3; g.fillStyle = '#1d0806'; g.fillRect(q.x - 26, q.y + 20, 52, 9); g.fillStyle = '#5a2a20'; g.fillRect(q.x - 24, q.y + 22, 48, 5); g.fillStyle = q.hm ? '#e8a818' : it ? '#e8301e' : '#35b877'; g.fillRect(q.x - 24, q.y + 22, 48 * k, 5); g.fillStyle = it ? '#ff9a80' : '#a8f5c8'; g.fillRect(q.x - 24, q.y + 22, 48 * k, 1.8); }
      }
      if (team) label(Net.names[q.id] + treMang(q.id) + (q.dead ? ' cần cứu!' : q.chon ? ' đang chọn thẻ' : ''), q.x, q.y + 42, col);
    }
    function veTrum(e, name, f, h, feet) {
      put(name, f, h, e.flash > 0.05 && !calm && S.t * 2.5 % 1 < 0.2 ? 'flash' : 'do', e.x, feet, e.face || 1); if (e.burn > 0) mid('icon', 5, 22 + 4 * pulse, '', e.x - e.r, feet - h * 0.3); if (e.hh && ICON[e.hh]) mid(ICON[e.hh][0], ICON[e.hh][1], 26, '', e.x + e.r, feet - h * 0.3);
      if (choi) Canh.trumNoi(g, C, e.x, feet - h - 16, ten(S.lord));
    }
    function label(t, x, y, col) { g.font = '700 13px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#0d2925'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
    const mc = Math.min(1, lop + 0.15); for (const s of S.shots) {
      if (!vis(s)) continue; mo = team && (s.p ? s.p.id : s.o) !== p.id ? mc * 0.6 : mc; g.globalAlpha = 1; /* chiêu của đồng đội mờ hơn chiêu của mình */ if (s.k === 'ten') VFX.vet(g, s); else VFX.ky(g, s, S, mid, ICON[s.k], TV); g.globalAlpha = 1;
    } mo = 1; g.globalAlpha = 1;
    for (const f of fx) if (vis(f)) { mo = cuaDich(f) ? 1 : lop; if (f.k === 'ghost') { const u = f.t / f.T, [n, h] = art(f.type); g.globalAlpha = 0.85 * (1 - u); put(n, 0, h, u < 0.22 ? 'ghost' : '', f.x - f.face * 26 * u, f.y - Math.sin(u * 3.1) * 11, f.face, calm ? 0 : -f.face * 1.35 * u * u); } /* lóe trắng rồi ngã ngửa */ else if (f.k !== 'seo' && f.k !== 'hinhno') VFX.ngan(g, f, f.t / f.T, false); } mo = 1; g.globalAlpha = 1;
    if (choi) Canh.troi(g, C, S.diff, nhe); // hạt bay trong gió
    { let gap = null; const V = S.vung.filter(h => !(h.cho > 0) && visV(h)); if (choi && !p.dead) for (const h of V) if ((!gap || h.t < gap.t) && Sim.cachVung(h, p.x, p.y) < p.r - 6) gap = h; // chỉ tô vùng nổ sớm nhất đang trùm lên mình, tô hết thì lớp đỏ dồn lại che mất người
      for (const h of V) h.q ? Canh.vienQuan(g, h, S.t, h === gap) : TrumVe.vien(g, h, S.t, h === gap); for (const e of seen) if (e.st === 1 && (e.ax || e.ay)) if (Canh.DA[e.type]) Canh.vienLan(g, C, e); else if (e.type === 'cung' || e.type === 'lien') Canh.vienNgam(g, e); g.globalAlpha = 1; } // viền báo đòn đè lên hiệu ứng và quân, nhưng nằm dưới trùm và người chơi
    if (trumVe) veTrum(...trumVe); // trùm nổi lên trên chiêu của cả đội và trên đám quân, có viền đỏ vàng
    if (choi) { for (const q of S.players) if (q !== p) drawHero(q); drawHero(p); } // mình luôn vẽ sau cùng để không lạc mất mình giữa đám đông
    for (const e of seen) if (e.st === 1 && Canh.SAP[e.type]) Canh.chamThan(g, e.x, e.y + e.r * 0.85 - art(e.type)[1] * (e.tinh ? Sim.TO : 1) - (e.tinh ? 34 : 10), S.t);
    for (const h of S.vung) if (h.q && !(h.cho > 0) && visV(h)) Canh.roi(g, C, h, mid); // đá, tên từ trên trời rơi xuống
    for (const s of S.eshots) if (vis(s)) s.tr ? TrumVe.dan(g, C, s, S.lord) : Canh.ten(g, C, s); // tên địch vẽ sau hiệu ứng để không bao giờ bị che
    for (const n of nums) { g.globalAlpha = Math.min(1, 2 - n.t / (n.T || 0.5) * 2) * (n.crit ? 1 : 0.85) * (typeof n.v === 'number' ? Math.min(1, lop + 0.15) : 1); so(n.v, n.kieu || (n.crit ? 1 : 0), n.x, n.y - 40 * Math.sqrt(n.t), (n.to || (n.crit ? 0.74 : 0.85)) * (n.crit && !calm ? 1 + 0.5 * Math.max(0, 1 - n.t / 0.1) : 1)); }
    g.globalAlpha = 1;
    if (choi) for (const m of S.gems) if (m.box) { // rương ngoài màn hình: biểu tượng ở mép chỉ đường
      const dx = m.x - camX, dy = m.y - camY, k = Math.max(Math.abs(dx) / (W / 2 / Z - 34), Math.abs(dy) / (H / 2 / Z - 60)); if (k <= 1 || Math.hypot(dx, dy) > 2200) continue; const x = camX + dx / k, y = neBD(x, camY + dy / k), a = Math.atan2(dy, dx);
      g.fillStyle = BOXC[m.box]; g.beginPath(); g.moveTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); g.lineTo(x + Math.cos(a + 0.6) * 20, y + Math.sin(a + 0.6) * 20); g.lineTo(x + Math.cos(a - 0.6) * 20, y + Math.sin(a - 0.6) * 20); g.fill(); mid('icon', 19 + m.box, 30, '', x, y);
    }
    const tr = choi && S.boss && !S.boss.dead ? S.enemies.find(e => e.type === 'boss') : null; if (tr) { // trùm ngoài màn hình: mặt trùm và mũi tên đỏ ở mép chỉ hướng
      const dx = tr.x - camX, dy = tr.y - camY, k = Math.max(Math.abs(dx) / (W / 2 / Z - 58), Math.abs(dy) / (H / 2 / Z - (H > W ? 118 : 84))); if (k > 1 && Math.abs(dx) + tr.r > 0 && (Math.abs(dx) > W / 2 / Z + 10 || Math.abs(dy) > H / 2 / Z + 10)) {
        const x = camX + dx / k, y = neBD(x, Math.max(camY - (H / 2 - (W > 560 ? 236 : 178)) / Z, Math.min(camY + (H / 2 - 128) / Z, camY + dy / k))), a = Math.atan2(tr.y - y, tr.x - x), n = calm ? 0 : 3 * Math.sin(S.t * 7);
        g.beginPath(); g.arc(x, y, 24, 0, 7); g.fillStyle = '#4d1611'; g.fill(); g.strokeStyle = '#1d0504'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#ff4a30'; g.lineWidth = 3; g.stroke(); g.save(); g.clip(); put(S.lord, 1, 78, '', x, y + 52, dx > 0 ? 1 : -1); g.restore(); g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = 'round'; g.beginPath(); g.moveTo(50 + n, 0); g.lineTo(30 + n, -15); g.lineTo(30 + n, 15); g.closePath(); g.strokeStyle = '#1d0504'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#ff4a30'; g.fill(); g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.stroke(); g.restore(); label(Math.round(Math.hypot(tr.x - p.x, tr.y - p.y) / 40) + ' bước', x, Math.sin(a) > 0.3 ? y - 32 : y + 42, '#ffd9a0');
      }
    }
    if (choi) BienCo.chiDuong(g, S, { x: camX, y: camY, w: W / 2 / Z, h: H / 2 / Z, ne: neBD });
    if (team) for (const q of S.players) { // mũi tên ở mép màn hình chỉ chỗ đồng đội
      if (q === p || q.gone) continue; const dx = q.x - camX, dy = q.y - camY, k = Math.max(Math.abs(dx) / (W / 2 / Z - 40), Math.abs(dy) / (H / 2 / Z - 70)); if (k <= 1) continue;
      const x = camX + dx / k, y = neBD(x, camY + dy / k), a = Math.atan2(dy, dx); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = TEAM[q.id]; g.strokeStyle = '#0d2925'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 0); g.lineTo(-9, -11); g.lineTo(-9, 11); g.closePath(); g.stroke(); g.fill(); g.restore(); label(Net.names[q.id] + (q.dead ? ' cần cứu!' : ''), x, y + 28, TEAM[q.id]);
    }
    if (joy) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.strokeStyle = '#ffe08a99'; g.lineWidth = 3; g.beginPath(); g.arc(joy.x, joy.y, 52, 0, 7); g.stroke(); g.fillStyle = '#e3b04bcc'; g.beginPath(); g.arc(joy.x + joy.dx * 52, joy.y + joy.dy * 52, 22, 0, 7); g.fill(); }
  }

  // ---- âm thanh tổng hợp, không cần file ----
  let ac = null, muted = false; try { muted = localStorage.getItem('tst-tat') === '1'; } catch (e) { /* không đọc được thì cứ bật tiếng */ } const lastSnd = {};
  function tone(name, gap, f0, f1, dur, vol, type) {
    if (!ac || muted) return; const t = ac.currentTime; if (t - (lastSnd[name] || -9) < gap) return; lastSnd[name] = t;
    const o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const arp = (n, fs) => fs.forEach((f, i) => setTimeout(() => tone(n + i, 0, f, f, 0.28, 0.12), i * 90));

  // tên chiêu trùm vừa ra và cách né, hiện dưới thanh máu trùm; bản đầy đủ nằm ở wiki.js

  const DAT = ['#8f7c52', '#c9b083', '#5c4a30'], no = v => tone('nolon', 0.09, 125, 32, 0.45, 0.26 * v, 'sine'); let khung = 0; // no: tiếng nổ trầm; khung: trận chậm lại tới lúc này (chỉ khi chơi đơn)
  const hangBao = []; let lucBao = -9e9, henBao = 0; // băng chữ giữa màn hình: nhiều tin tới cùng lúc thì lần lượt hiện, mỗi tin ít nhất 1,3 giây
  function banner(t, k) { hangBao.push([t, k]); if (hangBao.length > 3) hangBao.shift(); if (!henBao) henBao = setTimeout(bao, Math.max(0, 1300 - (performance.now() - lucBao))); }
  function bao() { if ($('ov').classList.contains('on')) { henBao = setTimeout(bao, 300); return; } if (!hangBao.length) { henBao = 0; return; } /* ván mới vừa xoá hàng chờ */ const b = $('ban'), [t, k] = hangBao.shift(); lucBao = performance.now(); b.textContent = t; if (k && (SP[k] || ICON[k])) b.insertAdjacentHTML('afterbegin', SP[k] ? mat(k, 58) : ico(k, 58)); b.style.opacity = 1; clearTimeout(banner.t); banner.t = setTimeout(() => b.style.opacity = 0, 2200); henBao = hangBao.length ? setTimeout(bao, 1300) : 0; }
  // tin báo địch lên một giai đoạn (sự kiện gd trong sim.js)
  const GDN = ['', 'Cung thủ địch bắn chùm ba mũi!', 'Lực sĩ địch bắt đầu ném đá!', 'Cảm tử quân ngã vẫn nổ, kỵ binh xông theo hàng!', 'Địch bắn mưa tên, chùm năm mũi!'];
  let dauT = 0; const BOXC = ['', '#d08a4e', '#dfe8ee', '#ffd23f'], NOVA = ['#8fd8ff', '#ff6a4a', '#ffd257', '#fff2cf', '#ffe08a'];
  const ring = (x, y, r, c, trum) => fx.push({ k: 'ring', x, y, r, c, trum, t: 0, T: trum ? 0.5 : 0.35 });
  function drain() {
    for (const e of S.events) { const other = e.p !== undefined && e.p !== S.p.id; if (other && !['down', 'revive', 'coin', 'thoat', 'nam', 'heal'].includes(e.k)) continue; // tiếng và rung chỉ cho việc của mình
    switch (e.k) {
      case 'hit': if (nums.length < (e.crit ? 22 : 10)) nums.push({ x: e.x + Math.random() * 14 - 7, y: e.y, v: e.v, crit: e.crit, t: 0 }); if (e.crit && fx.length < 260) fx.push({ k: 'chop', x: e.x, y: e.y + 12, r: 26, c: '#ffe9a0', t: 0, T: 0.18 }); tone('hit', 0.04, 420, 180, 0.06, 0.05); break;
      case 'die': tone('die', 0.05, 900, 300, 0.07, 0.06, 'square'); fx.push({ k: 'ghost', type: e.type, x: e.x, y: e.y + 12, face: S.p.x > e.x ? 1 : -1, t: 0, T: 0.34 }); toe(e.x, e.y, 5, { c: ['#f3e7c9', '#b89a62'], v: 190, g: 420, up: 60, T: 0.4 }); break;
      case 'boom': ring(e.x, e.y, e.r, '#ff9a4a'); if (fx.length < 260) fx.push({ k: 'seo', x: e.x, y: e.y, r: e.r, t: 0, T: 1.1 }); toe(e.x, e.y, 10, { c: VFX.LUA, v: 330, g: 520, up: 120, T: 0.55, s: 7 }); toe(e.x, e.y, 5, { k: 'khoi', c: VFX.KHOI, v: 50, up: 45, T: 0.8, s: 17, d: e.r * 0.5 }); shake = Math.max(shake, 5); tone('boom', 0.05, 150, 38, 0.32, 0.28); break;
      case 'slash': fx.push({ k: 'slash', x: e.x, y: e.y, a: e.a, w: e.w, r: e.r, evo: e.evo, m: e.m, trum: e.trum, t: 0, T: e.trum ? 0.5 : 0.3 }); toe(e.x + Math.cos(e.a) * e.r * 0.8, e.y + Math.sin(e.a) * e.r * 0.8, e.evo ? 9 : 5, { c: e.m ? TuyetKy.MAU[e.m] : e.evo ? ['#ffe9a0', '#ffb43c'] : ['#f2fff4', '#7fe0a8'], v: 260, a: e.a + 1.2, w: 0.9, T: 0.3, s: 5 }); tone('sl', 0.06, 800, 200, 0.12, 0.08, 'sawtooth'); break;
      case 'nova': ring(e.x, e.y, e.r, NOVA[e.c] || '#fff'); toe(e.x, e.y - 14, e.c === 4 ? 16 : 7, { c: [NOVA[e.c] || '#fff', '#ffffff'], v: 380, g: 260, T: 0.45, s: 6 }); tone('nv' + e.c, 0.1, 300, 90, 0.3, 0.1, 'triangle'); break;
      case 'bolt': if (fx.length < 350) fx.push({ k: 'bolt', x: e.x, y: e.y, x2: e.x2, y2: e.y2, z: Array.from({ length: 8 }, () => Math.random() * 26 - 13), trum: e.trum, t: 0, T: e.trum ? 0.4 : 0.24 }); toe(e.x, e.y, 4, { c: ['#ffffff', '#9fd0ff'], v: 260, g: 300, T: 0.3, s: 4 }); tone('bo', 0.05, 1500, 80, 0.2, 0.12, 'sawtooth'); break;
      case 'kytia': fx.push({ k: 'kytia', x: e.x, y: e.y, a: e.a, w: e.w, r: e.r, m: e.m, evo: e.evo, t: 0, T: 0.26 }); toe(e.x + Math.cos(e.a) * e.r * 0.8, e.y + Math.sin(e.a) * e.r * 0.8, 3, { c: TuyetKy.MAU[e.m], v: 240, a: e.a, w: 0.6, T: 0.3, s: 5 }); tone('kt', 0.06, 620, 180, 0.12, 0.08, 'sawtooth'); break;
      case 'kyroi': fx.push({ k: 'kyroi', x: e.x, y: e.y, a: e.a, w: e.w, r: e.r, m: e.m, evo: e.evo, t: 0, T: 0.28 }); toe(e.x + Math.cos(e.a) * e.r * 0.9, e.y + Math.sin(e.a) * e.r * 0.9, 4, { c: TuyetKy.MAU[e.m], v: 230, T: 0.3, s: 5 }); tone('kr', 0.06, 1500, 260, 0.1, 0.08, 'sawtooth'); break;
      case 'kychem': fx.push({ k: 'kychem', x: e.x, y: e.y, a: e.a, r: e.r, m: e.m, t: 0, T: 0.24 }); toe(e.x, e.y, 3, { c: TuyetKy.MAU[e.m], v: 240, T: 0.3, s: 5 }); tone('kc', 0.05, 1200, 420, 0.09, 0.06, 'sawtooth'); break;
      case 'kyvuot': if (fx.length < 300) fx.push({ k: 'kyvuot', x: e.x, y: e.y, a: e.a, r: e.r, m: e.m, t: 0, T: 0.24 }); toe(e.x, e.y, 3, { c: TuyetKy.MAU[e.m], v: 220, T: 0.3, s: 4 }); tone('kv', 0.07, 700, 240, 0.09, 0.05, 'sawtooth'); break;
      case 'nam': ring(e.x, e.y, 190, '#ff5a47'); ring(e.x, e.y, 95, '#dfe8ee'); toe(e.x, e.y, 14, { c: ['#ff5a47', '#ffffff', '#ffd257'], v: 340, T: 0.5, s: 6 }); nums.push({ x: e.x, y: e.y - 56, v: 'Nam châm!', crit: true, t: 0 }); if (!other) arp('na', [392, 523, 784, 1047]); break;
      case 'hinhno': { fx.push({ ...e, trum: 1, t: 0, T: 0.42 }); const dai = e.kieu === 1, n = dai ? Math.min(4, Math.ceil(e.d / 200)) : 0, giu = Math.max(0.35, 1 - Math.hypot(e.x - S.p.x, e.y - S.p.y) / 700); // đất văng dọc vệt chém hoặc quanh vành
        shake = Math.max(shake, giu * (dai ? 4 + e.r / 12 : 8)); if (dai) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * e.d; toe(e.x + Math.cos(e.a) * u, e.y + Math.sin(e.a) * u, 4, { c: DAT, v: 210, up: 120, g: 560, T: 0.5, s: 7 }); } else for (let i = 0; i < 6; i++) { const a = e.kieu === 3 ? e.a + (i / 5 - 0.5) * 1.6 * e.goc : i * 1.05, r = (e.r + e.trong) / 2; toe(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 3, { c: DAT, v: 210, up: 120, g: 560, T: 0.5, s: 7 }); }
        no(giu); break; }
      case 'kyno': { const M = TuyetKy.MAU[e.m]; if (e.trum) { const giu = Math.max(0.3, 1 - Math.hypot(e.x - S.p.x, e.y - S.p.y) / 600); shake = Math.max(shake, giu * Math.min(12, e.r / 13)); if (e.r > 75) { if (fx.length < 260) fx.push({ k: 'seo', x: e.x, y: e.y, r: e.r * 0.75, t: 0, T: 1.1 }); toe(e.x, e.y, 10, { c: DAT, v: 330, up: 140, g: 560, T: 0.6, s: 8 }); no(giu); } } if (e.trum) fx.push({ k: 'hinhno', kieu: 0, x: e.x, y: e.y, r: e.r, m: 'k_' + S.lord, trum: 1, t: 0, T: 0.34 }); if (e.evo > 1) { ring(e.x, e.y, e.r * 0.7, '#ffe9a0'); if (fx.length < 260) fx.push({ k: 'seo', x: e.x, y: e.y, r: e.r * 0.8, t: 0, T: 0.8, c: M }); } if (e.m === 'k_taothao') { if (fx.length < 300) fx.push({ k: 'kiem', x: e.x, y: e.y, m: e.m, trum: e.trum, t: 0, T: e.trum ? 0.55 : 0.4 }); toe(e.x, e.y, 3, { c: ['#8f7c52', M[1]], v: 170, g: 420, up: 90, T: 0.4, s: 6 }); } else { ring(e.x, e.y, e.r, e.trum ? '#ffb43c' : M[0], e.trum); toe(e.x, e.y, 8, { c: M, v: 280, g: 260, up: 60, T: 0.5, s: 7 }); } tone('kn', 0.05, 300, 70, 0.22, 0.12); break; }
      case 'thoat': nums.push({ x: e.x, y: e.y, v: 'Thoát hiểm!', crit: true, t: 0 }); toe(e.x, e.y + 40, 16, { c: ['#9fe8c0', '#ffffff'], v: 300, g: 260, T: 0.5, s: 6 }); arp('th', [392, 587, 784]); break;
      case 'duyen': { const d = Sim.DUYEN[e.i]; if (!d) break; ring(e.x, e.y, e.r, d.mau); ring(e.x, e.y, e.r * 0.6, '#fff2cf'); toe(e.x, e.y - 10, 14, { c: [d.mau, '#fff2cf'], v: 340, g: 200, up: 60, T: 0.6, s: 6 }); if (!d.can || !nums.some(n => n.v === d.ten + '!' && n.t < 0.5)) nums.push({ x: e.x, y: e.y - 60, v: d.ten + '!', crit: true, t: 0 }); shake = Math.max(shake, 5); tone('dy', 0.1, 520, 1040, 0.3, 0.1, 'triangle'); break; }
      case 'duyenmo': { const d = Sim.DUYEN[e.i]; if (!d) break; const moi = !save.duyen.includes(d.k); if (moi) { save.duyen.push(d.k); store(); } banner((moi ? 'Kỳ duyên mới: ' : 'Kỳ duyên: ') + d.ten + '!', d.t[0]); arp('dm', [523, 659, 784, 1047, 1319]); break; }
      case 'dodge': // né được: chữ xanh ngọc cho khác số sát thương; của mình thì to hơn, thêm vòng sáng quanh người và tiếng vút
        if (other) { nums.push({ x: e.x, y: e.y, v: 'Né!', crit: true, kieu: 2, to: 0.6, t: 0 }); break; }
        nums = nums.filter(n => !n.ne); nums.push({ x: e.x, y: e.y - 8, v: 'Né!', crit: true, kieu: 2, ne: 1, t: 0, T: 0.8 }); ring(e.x, e.y + 45, 62, '#35e6c0'); ring(e.x, e.y + 45, 40, '#ffffff'); toe(e.x, e.y + 45, 10, { c: ['#35e6c0', '#ffffff'], v: 260, T: 0.35, s: 5 }); tone('dg', 0, 500, 1500, 0.16, 0.16, 'sine'); break;
      case 'box': ring(e.x, e.y, 120, BOXC[e.b]); toe(e.x, e.y, 8 + e.b * 6, { c: [BOXC[e.b], '#ffffff'], v: 300, g: 380, up: 140, T: 0.7, s: 6 }); arp('bx', [523, 659, 784, 1047].slice(0, e.b + 1)); break;
      case 'boxhint': banner('Có rương báu ở gần, nhặt để lấy thẻ sớm!'); break;
      case 'gem': tone('gem', 0.03, 1100, 1500, 0.06, 0.04, 'sine'); break;
      case 'down': if (!other) { clearTimeout(henBao); henBao = 0; lucBao = -1e9; hangBao.length = 0; } /* tin mình ngã phải hiện ngay */ if (e.con || S.players.length > 1) { banner(other ? Net.names[e.p] + (e.con ? ' đã ngã, sắp tự đứng dậy' : ' đã ngã, đứng cạnh để cứu!') : e.con ? 'Bạn đã ngã! Dùng lượt hồi sinh, còn ' + (e.con - 1) + ' lượt' : 'Bạn đã ngã, chờ đồng đội cứu!'); arp('dn', [330, 247]); } break;
      case 'hm': banner(other ? Net.names[e.p] + Sim.GOI.s[0] : Sim.GOI.s[1]); ring(e.x, e.y, 110, '#ffd257', 1); toe(e.x, e.y, 24, { c: ['#ffd257', '#fff3b0', '#ffffff'], v: 340, up: 80, g: 200, T: 0.9, s: 7 }); arp('km', [392, 523, 659, 784, 1047, 1319]); break;
      case 'revive': banner((other ? Net.names[e.p] : 'Bạn') + ' đã đứng dậy!'); ring(e.x, e.y, 90, '#8df0b4'); arp('rv', [523, 784]); break;
      case 'coin': nums.push({ x: e.x, y: e.y, v: '+' + e.v + ' vàng', crit: true, t: 0 }); tone('coin', 0.03, 1300, 1900, 0.12, 0.07, 'square'); break;
      case 'heal': if (S.players.length > 1) ring(e.x, e.y, 46, '#8df0b4'); if (!other) tone('heal', 0, 500, 1000, 0.25, 0.12, 'sine'); break;
      case 'ouch': shake = 12; if (!calm) { $('dau').style.opacity = 0.5; clearTimeout(dauT); dauT = setTimeout(() => { last_.dau = -1; dirty = true; }, 140); } tone('ouch', 0, 210, 60, 0.22, 0.22, 'sawtooth'); break;
      case 'volley': tone('vol', 0, 700, 200, 0.3, 0.1, 'square'); break;
      case 'wave': banner('Quân địch bao vây!'); arp('w', [220, 220, 330]); break;
      case 'boss': banner((S.bosses && save.san.includes(e.lord) ? 'Tướng truy nã ' : '') + ten(e.lord) + ' xuất trận!', e.lord); shake = 16; arp('b', [165, 156, 147, 110]); break;
      case 'chieu': { const c = $('chieu'), tu = e.m.startsWith('t_'), [ten1, , n] = TrumTu.tin(e.m), t = ten1 || Sim.TT['k_' + e.lord].name; c.classList.toggle('tu', tu); c.innerHTML = `<b>${t}</b><small>${n}</small>`; c.classList.remove('hien'); void c.offsetWidth; c.classList.add('hien'); ring(e.x, e.y, 95, '#ff4a30', 1); tone('ch', 0.2, 210, 95, 0.28, 0.2, 'sawtooth'); break; }
      case 'gian': banner(ten(e.lord) + (e.n > 1 ? ' nổi giận!' : ' đổi thế trận!'), e.lord); shake = e.n > 1 ? 18 : 12; khung = performance.now() + (e.n > 1 ? 420 : 260);
        for (const [r, c] of e.n > 1 ? [[300, '#ff3b1f'], [210, '#ffb43c'], [120, '#ffffff']] : [[220, '#ffb43c'], [120, '#ffffff']]) ring(e.bx, e.by, r, c, 1); fx.push({ k: 'seo', x: e.bx, y: e.by, r: e.n > 1 ? 120 : 80, t: 0, T: 1.4 }); toe(e.bx, e.by, e.n > 1 ? 34 : 18, { c: ['#ff3b1f', '#ffb43c', '#5c4a30'], v: 460, up: 90, g: 420, T: 0.9, s: 8 });
        tone('gam', 0, 95, 38, 0.8, 0.3, 'sawtooth'); arp('b', [147, 165, 196, 220]); break;
      case 'level': if (!S.p.box) arp('l', [523, 659, 784, 1047]); if (S.mode === 'levelup') showCards(); break;
      case 'gd': if (e.n) { banner(GDN[e.n] || 'Quân địch đánh dồn dập hơn!'); arp('gd', [196, 220, 262]); } break;
      case 'quaino': { if (e.q === 6) { toe(e.x, e.y, 6, { c: ['#e8cf96', '#8f7c52'], v: 150, g: 480, up: 60, T: 0.4, s: 5 }); break; } const lon = e.q === 4 || e.q === 5 || e.q === 7; if (e.q === 3 || lon) { ring(e.x, e.y, e.r, lon ? '#ff9a4a' : '#ff5a47'); if (fx.length < 260) fx.push({ k: 'seo', x: e.x, y: e.y, r: e.r * 0.8, t: 0, T: 0.9 }); toe(e.x, e.y, lon ? 12 : 8, { c: VFX.LUA, v: 300, g: 480, up: 110, T: 0.5, s: 7 }); } if (e.q !== 3) toe(e.x, e.y, e.q === 2 ? 3 : 8, { c: ['#8f7c52', '#c9b083', '#5c4a30'], v: 230, g: 520, up: 110, T: 0.5, s: 6 }); if (e.q !== 2) toe(e.x, e.y, 3, { k: 'khoi', c: VFX.KHOI, v: 40, up: 35, T: 0.7, s: 15, d: e.r * 0.5 }); if (Math.hypot(e.x - S.p.x, e.y - S.p.y) < 260 && e.q !== 2) shake = Math.max(shake, lon ? 7 : 4); tone('qn' + e.q, 0.06, e.q === 2 ? 700 : 130, e.q === 2 ? 200 : 36, e.q === 2 ? 0.1 : 0.3, e.q === 2 ? 0.05 : 0.2); break; }
      case 'goihon': ring(e.x, e.y, 95, '#c98bff'); toe(e.x, e.y, 14, { c: ['#c98bff', '#7a35d8', '#ffffff'], v: 170, g: -60, up: 60, T: 0.7, s: 6, d: 70 }); break;
      case 'quanmoi': banner('Quân mới: ' + Canh.TIN[e.m][0]); tone('qm', 0, 150, 90, 0.35, 0.16, 'sawtooth'); break;
      case 'tinh': if (e.dau) banner(Sim.TINH[e.m] + ' xuất hiện! Hạ để lấy thưởng'); arp('gd', [262, 220, 262]); break;
      case 'bcmo': banner(BienCo.TIN[e.m].mo); arp('bc', [392, 523, 659, 523]); break;
      case 'bcphuc': banner('Có phục binh! Giữ đường cho A Đẩu'); arp('w', [220, 220, 330]); break;
      case 'bcxong': banner(BienCo.TIN[e.m].xong); ring(e.bx, e.by, 150, '#35e6c0'); toe(e.bx, e.by, 20, { c: ['#35e6c0', '#ffd257', '#ffffff'], v: 340, up: 80, g: 240, T: 0.8, s: 6 }); if (e.m === 'gio') { shake = Math.max(shake, 9); tone('gio', 0, 70, 240, 1.4, 0.2, 'sawtooth'); } arp('v', [523, 659, 784, 1047]); break;
      case 'tinhnga': ring(e.x, e.y, 110, '#ffd257'); toe(e.x, e.y, 20, { c: ['#ffd257', '#fff3b0', '#ff9a2e'], v: 340, up: 80, g: 240, T: 0.8, s: 7 }); shake = Math.max(shake, 7); arp('v', [523, 659, 784]); break;
      case 'themo': banner('Hạ trùm: thêm 1 ô kỹ năng, giờ có ' + e.n + ' ô'); arp('e', [392, 523, 659, 784, 1047]); break;
      case 'evolve': banner(Sim.EVOS[e.w].name + '!'); shake = 14; ring(S.p.x, S.p.y, 260, '#ffd257'); toe(S.p.x, S.p.y, 34, { c: ['#ffd257', '#fff3b0', '#ff9a2e'], v: 460, up: 60, g: 200, T: 0.9, s: 7 }); arp('e', [392, 523, 659, 784, 1047, 1319]); break;
      case 'toithuong': banner('Tối thượng: ' + Sim.TT[e.w].name + '!', S.p.char); shake = 18; for (const [r, c] of [[340, '#ff3b1f'], [240, '#ffd257'], [130, '#ffffff']]) ring(S.p.x, S.p.y, r, c); toe(S.p.x, S.p.y, 46, { c: ['#ff3b1f', '#ffd257', '#ffffff'], v: 560, up: 80, g: 200, T: 1.1, s: 8 }); arp('t', [392, 523, 659, 784, 1047, 1319, 1568, 2093]); break;
      case 'bossdie': khung = performance.now() + 380; banner('Đã hạ ' + ten(e.lord) + '! Đánh tiếp nào'); { const r = nhatDo(e.lord, e.n); banner(loiDo(r), r.ma); ring(S.p.x, S.p.y, 130, '#ffd257', 1); toe(S.p.x, S.p.y, 18, { c: ['#ffd257', '#fff3b0', r.bac === 'x' ? '#6fb7ff' : '#ffffff'], v: 330, up: 90, g: 220, T: 0.8, s: 7 }); } shake = 14; arp('v', [523, 659, 784, 1047, 1319]); break;
      case 'up': ring(S.p.x, S.p.y, 90, '#ffd257'); tone('heal', 0, 600, 900, 0.15, 0.08, 'sine'); break; // đồ đã tối đa: mạnh thêm 3%
      case 'win': arp('v', [523, 659, 784, 1047, 1319]); if (!S.net) setTimeout(() => showEnd(true), 900); break;
      case 'dead': arp('d', [330, 262, 196, 147]); if (!S.net) setTimeout(() => showEnd(false), 900); break;
    } }
    S.events.length = 0;
  }

  // ---- giao diện ----
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  let gearKey = ''; const last_ = {}; const set = (k, val, fn) => { if (last_[k] !== val) { last_[k] = val; fn(val); } };
  const mauBar = document.querySelector('#mau i'), mauSo = document.querySelector('#mau b'), xpBar = document.querySelector('#xp i'), bossBar = document.querySelector('#bossbar i'), bossSo = document.querySelector('#bossbar u');
  let vangCu = 0, vangGop = 0, vangLuc = 0; // số vàng đang hiện, và phần vừa nhặt gộp trong chưa tới 1 giây
  // ---- bản đồ nhỏ: mình ở giữa, thứ quan trọng ở xa thì ghim vào mép để chỉ hướng ----
  let bdLuc = 0; const bd = $('bd'), bc = bd.getContext('2d'), TAM_BD = 1000;
  const neBD = (x, y) => { const r = bd.getBoundingClientRect(); if (!r.width) return y; const X = (x - camX) * Z + W / 2, Y = (y - camY) * Z + H / 2; return X > r.left - 34 && Y > r.top - 40 && Y < r.bottom + 40 ? camY + (r.bottom + 40 - H / 2) / Z : y; }; // mũi tên chỉ hướng ở mép phải: tránh nằm dưới bản đồ
  function banDo() {
    const n = performance.now(); if (n - bdLuc < 100 || screen === 'menu' || !bd.clientWidth) return; bdLuc = n; const k = bd.clientWidth, px = Math.round(k * dpr); if (bd.width !== px) bd.width = bd.height = px;
    const p = S.p, q = k / 2 / TAM_BD, c = bc, cham = (x, y, m, f) => { let a = (x - p.x) * q, b = (y - p.y) * q; const L = Math.max(Math.abs(a), Math.abs(b)), M = k / 2 - m; if (L > M) { a *= M / L; b *= M / L; } c.save(); c.translate(a, b); f(); c.restore(); }, vien = (r, mau) => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = mau; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#1a0705'; c.stroke(); };
    c.setTransform(dpr, 0, 0, dpr, px / 2, px / 2); c.clearRect(-k, -k, 2 * k, 2 * k); c.strokeStyle = '#f8ebcd38'; c.lineWidth = 1; c.strokeRect(-W / 2 / Z * q, -H / 2 / Z * q, W / Z * q, H / Z * q); // khung mờ: phần đang thấy trên màn hình
    c.fillStyle = '#ff7a5a'; for (const e of S.enemies) if (e.type !== 'boss') { const a = (e.x - p.x) * q, b = (e.y - p.y) * q; if (Math.abs(a) < k / 2 && Math.abs(b) < k / 2) c.fillRect(a - 1, b - 1, 2, 2); }
    for (const m of S.gems) if (m.box || m.nam || m.heal) { if (m.box ? Math.hypot(m.x - p.x, m.y - p.y) > 2200 : Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) > TAM_BD) continue; cham(m.x, m.y, 5, () => { if (m.box) { c.rotate(Math.PI / 4); c.fillStyle = '#1a0705'; c.fillRect(-4, -4, 8, 8); c.fillStyle = BOXC[m.box]; c.fillRect(-2.8, -2.8, 5.6, 5.6); } else vien(2.6, m.nam ? '#7fd4ff' : '#6fe07a'); }); }
    for (const a of S.players) if (a !== p && !a.gone) cham(a.x, a.y, 6, () => { vien(4, TEAM[a.id]); if (a.dead) { c.lineWidth = 2; c.beginPath(); c.moveTo(-2.4, -2.4); c.lineTo(2.4, 2.4); c.moveTo(2.4, -2.4); c.lineTo(-2.4, 2.4); c.stroke(); } });
    if (S.bc) for (const e of BienCo.diem(S)) cham(e.x, e.y, 7, () => { vien(4.5, '#35e6c0'); c.strokeStyle = '#fff'; c.stroke(); });
    for (const e of S.enemies) if (e.type === 'boss' && !e.dead) cham(e.x, e.y, 8, () => { vien(5.5, '#ff2a1a'); c.strokeStyle = '#ffe08a'; c.stroke(); });
    c.rotate(Math.atan2(p.fy || 0, p.fx || 0)); c.beginPath(); c.moveTo(6, 0); c.lineTo(-4, -4.2); c.lineTo(-2, 0); c.lineTo(-4, 4.2); c.closePath(); c.lineWidth = 2; c.strokeStyle = '#1a0705'; c.stroke(); c.fillStyle = '#fffbe8'; c.fill();
  }
  // giữ màn hình sáng khi đang trong trận: điện thoại tắt màn hình lúc làm chủ phòng thì cả đội đứng theo
  let khoaSang = null, xinSang = 0; function giuSang() { const can = S.t > 0 && !['menu', 'net', 'shop', 'tk', 'bxh', 'end'].includes(screen); if (!can) { if (khoaSang) { khoaSang.release().catch(() => 0); khoaSang = null; } return; } if (khoaSang || document.hidden || !navigator.wakeLock || performance.now() - xinSang < 5000) return; xinSang = performance.now(); navigator.wakeLock.request('screen').then(k => { khoaSang = k; k.addEventListener('release', () => { if (khoaSang === k) khoaSang = null; }); }, () => 0); }
  // bảng chỉ số xem lúc đang đánh: không dừng trận (chơi nhóm thì nút Dừng dừng cả đội), không chắn ngón tay lái
  let moCS = false, csLuc = 0; const NGAN = { 'Tỉ lệ chí mạng': 'Chí mạng', 'Tốc độ ra đòn': 'Ra đòn', 'Tầm và cỡ chiêu': 'Tầm chiêu', 'Giảm sát thương': 'Giảm đòn', 'Hồi máu mỗi giây': 'Hồi máu/giây', 'Sát thương lên trùm': 'Đánh trùm', 'Sát thương lên quân ở xa': 'Đánh xa', 'Sát thương khi cạn máu, tối đa': 'Lúc cạn máu', 'Sát thương thêm mỗi phút': 'Mạnh thêm/phút', 'Phản đòn theo máu tối đa': 'Phản đòn', 'Máu tối đa hồi khi hạ đủ 12 quân': 'Hồi khi hạ 12', 'Sát thương lên quân bị chậm, choáng (trùm: một nửa)': 'Quân bị chậm', 'Cơ hội quân ngã phát nổ': 'Quân ngã nổ', 'Làm chậm quân ở gần': 'Làm chậm', 'Né đòn (tối đa 45%)': 'Né (tối đa 45%)' }; // tên gọn để bảng không che nhân vật
  function xemCS(x) { moCS = x; csLuc = 0; $('cso').setAttribute('aria-pressed', x); veCS(); }
  function veCS() { const h = moCS && screen === 'play'; if ($('csb').hidden === h) $('csb').hidden = !h; if (!h || performance.now() - csLuc < 500) return; csLuc = performance.now(); const p = S.p; $('csb').innerHTML = `<p><b>${ten(p.char)}</b> · Cấp ${p.level} · Máu ${Math.min(Math.ceil(Math.max(0, p.hp)), Math.round(p.maxHp))}/${Math.round(p.maxHp)}</p><div class="cs">${Sim.chiSo(p).filter(([, v]) => Math.abs(v) > 1e-9).map(([t, v, k]) => `<span>${NGAN[t] || t}<b>${soCS(v, k)}</b></span>`).join('')}</div>`; }
  function hud() {
    veCS();
    banDo(); giuSang();
    set('vis', screen === 'menu' ? 'hidden' : 'visible', x => $('hud').style.visibility = x);
    set('xp', Math.min(100, Math.round(S.p.xp / S.p.next * 100)), x => xpBar.style.width = x + '%');
    set('c', hinhT(S.p.char, S.p.bo), x => $('mat').innerHTML = `<span class="vien">${mat(x, 50)}</span>`); const hp = Math.max(0, S.p.hp), hm = S.p.maxHp; set('hp', Math.min(Math.ceil(hp), Math.round(hm)) + ' / ' + Math.round(hm), x => { mauSo.textContent = x; mauBar.style.width = Math.min(100, hp / hm * 100) + '%'; }); set('dau', hp > 0 && hp / hm < 0.3 && screen !== 'menu' ? 0.32 : 0, x => $('dau').style.opacity = x); // máu thấp: mép màn hình ửng đỏ
    set('lv', S.p.level, x => $('lv').innerHTML = '<span>Cấp </span>' + x); set('t', fmt(S.t), x => $('time').textContent = x); set('k', S.kills, x => $('hq').innerHTML = ico('luc', 26) + x);
    set('g', vangMinh(), x => { const e = $('vg'), n = x - vangCu, bay = performance.now(); vangCu = x; if (!e.firstChild) e.innerHTML = ico('coin', 30) + '<b></b><small>vàng</small><em></em>'; e.children[1].textContent = x.toLocaleString('vi-VN'); if (n > 0) { vangGop = bay - vangLuc < 900 ? vangGop + n : n; vangLuc = bay; e.lastChild.textContent = '+' + vangGop; e.className = ''; void e.offsetWidth; e.className = 'cong'; } });
    const h = Sim.hanhTran(S); if (S.he !== h && screen === 'play') { S.he = h; const v = Sim.heSo(S.p.char, h), e = $('he'); e.className = v > 1 ? 'he manh' : 'he yeu'; e.innerHTML = v === 1 ? '' : ico(h, 26) + (v > 1 ? '+20%' : '−15%'); e.title = loiHe(h); if (v !== 1) banner(loiHe(h)); }
    const b = S.boss; set('bb', b && !b.dead ? 'block' : 'none', x => $('bossbar').style.display = x); if (b) set('bn', ten(S.lord), x => document.querySelector('#bossbar b').textContent = x); if (b) set('bh', Math.max(0, Math.round(b.hp / b.maxHp * 200) / 2), x => bossBar.style.width = x + '%'); if (b) set('bs', Sim.soGon(Math.max(0, Math.ceil(b.hp))) + ' / ' + Sim.soGon(Math.ceil(b.maxHp)), x => bossSo.textContent = x);
    const k = JSON.stringify([Object.entries(S.weapons).map(([a, w]) => a + w.lv + !!w.evo + !!w.tt), S.passives, S.p.o]);
    if (k !== gearKey) { gearKey = k; $('gear').innerHTML = cacO(); $('gear').dataset.o = demO(); $('gear').classList.toggle('con', Sim.slots(S.p) < Sim.oMax(S.p)); $('gear').classList.toggle('nhieu', $('gear').childElementCount > 12); xepO(); }
  }
  function ico(k, size, evo) { // hình minh hoạ cắt từ sprites.png: tướng (khung đứng) hoặc biểu tượng. evo: 1 bản tiến hóa, 2 bản Tối thượng
    const [name, f] = (evo && ICON[k + (evo > 1 ? '!' : '*')]) || (TB.BR[k.slice(2)] && k[1] === ':' && !TB.coBo(save.kho, k.slice(2)) ? ICON0 : ICON)[k] || (Sim.isChar(k) ? [k, 1] : [IC, 19]), m = SP[name], cw = m.c || 99, q = size / Math.max(m.w, m.h);
    return `<span class="ic ${evo > 1 ? 'evo tthg' : evo ? 'evo' : ''}" style="width:${size}px;height:${size}px"><i style="width:${m.w * q}px;height:${m.h * q}px;background-size:${atlas.naturalWidth * q}px;background-position:${-(m.x + f % cw * m.w) * q}px ${-(m.y + Math.floor(f / cw) * m.h) * q}px"></i></span>`;
  }
  const demO = () => { const d = Sim.slots(S.p), m = Sim.oMax(S.p); return d < m ? `${d}/${m} ô, trống ${m - d}` : `${d}/${m} ô, đã đầy`; }; // khay kỹ năng: đang dùng mấy ô, còn trống mấy ô
  function xepO() { // số hàng chỉ theo tổng số ô: tới 10 ô một hàng, hơn thì chia đều các hàng (màn thấp thì xếp hết bề ngang); ô đang dùng hay trống đều tính nên ghép kỹ năng không làm khay nhảy hàng
    const e = $('gear'), n = e.childElementCount; e.style.width = ''; if (!n) return; const w = e.firstElementChild.offsetWidth, s = getComputedStyle(e), k = parseFloat(s.columnGap) || 0, le = parseFloat(s.paddingLeft) * 2 + parseFloat(s.borderLeftWidth) * 2;
    const vua = Math.max(1, Math.floor((innerWidth - 16 - le + k) / (w + k))), moi = Math.min(vua, innerHeight < 481 ? 99 : 10), cot = Math.ceil(n / Math.ceil(n / moi)); e.style.maxWidth = 'none'; e.style.width = Math.ceil(cot * (w + k) - k + le + 0.5) + 'px';
  }
  addEventListener('resize', xepO);
  const cacO = () => Object.entries(S.weapons).map(([a, w]) => chip(a, w.tt ? '★★' : w.evo ? '★' : w.lv, w.tt ? 'sao tthg' : w.evo ? 'sao' : '')).join('') + Object.entries(S.passives).filter(([a]) => !Sim.merged(S.p, a)).map(([a, l]) => chip(a, l, 'bt')).join('') + '<div class="chip trong">+</div>'.repeat(Math.max(0, Sim.oMax(S.p) - Sim.slots(S.p)));
  const chip = (k, lv, cl) => `<div class="chip ${cl}" data-k="${k}">${ico(k, 40, cl === 'sao' ? 1 : cl ? (cl === 'bt' ? 0 : 2) : 0)}<em>${lv}</em></div>`;
  function mat(k, size) { // chân dung: khung nhìn 62 điểm ảnh quanh khuôn mặt, vị trí mặt nằm trong anh/anh.js
    const m = SP[k], [x, y] = ANH.mat[k], q = size / 62; return `<span class="mat" style="width:${size}px;height:${size}px"><i style="left:${size / 2 - (x - 3) * q}px;top:${size / 2 - (y - 2) * q}px;width:${m.w * q}px;height:${m.h * q}px;background-size:${atlas.naturalWidth * q}px;background-position:${-(m.x + m.w) * q}px ${-m.y * q}px"></i></span>`;
  }
  function overlay(html) { // trang chính, phòng chờ, cửa hàng có tranh nền kín; lúc đánh thì phủ mờ để còn thấy trận
    hienTT(null); const nen = screen === 'menu' || screen === 'net' ? 'tranh' : screen === 'shop' || screen === 'tk' || screen === 'bxh' ? 'kho' : ''; kin = !!nen; $('box').innerHTML = html; $('ov').className = 'on ' + nen; $('ov').scrollTop = 0; joy = null; }
  // ---- khung thông tin: rê chuột (hoặc chạm, trừ trên thẻ vì chạm thẻ là chọn) vào hình có data-tt = mã kỹ năng/bổ trợ, thêm * là bản tiến hóa ----
  const tt = $('tt'); let ttEl = null;
  function thongTin(m) {
    const evo = m.endsWith('*') ? 1 : m.endsWith('!') ? 2 : 0, k = evo ? m.slice(0, -1) : m, W = Sim.WEAPONS[k], P = Sim.PASSIVES[k], E = Sim.EVOS[k], T = Sim.TT[k], N = Sim.CHISO[k], early = W ? capGhep(k) : 6, dong = (a, b) => `<p><em>${a}</em>${b}</p>`;
    const dau = (ten_, loai) => `<div class="tt0">${ico(k, 48, evo)}<div><b>${ten_}</b><small>${loai}</small></div></div>`;
    if (N) return dau(N.name, 'Chỉ số tiềm năng, đang có ' + S.p.tn[k]) + `<p>Mỗi lần lên cấp cộng ${Sim.DIEM} điểm. ${N.desc}.</p>`;
    if (evo > 1) return dau(T.name, 'Bậc Tối thượng') + `<p>${T.desc}</p>` + dong('Cần: ', E.name + ', ' + canTN(k)) + dong('Ai lên được: ', 'chỉ ' + ten(W.own));
    if (evo) return dau(E.name, 'Bản tiến hóa') + `<p>${E.desc}</p>` + dong('Cách ghép: ', `${W.name} cấp ${early} + ${Sim.PASSIVES[E.need].name}`);
    if (P) { const lv = S.passives[k] | 0, L = Object.keys(Sim.EVOS).filter(q => Sim.EVOS[q].need === k); return dau(P.name, `Bổ trợ, tối đa ${P.max} cấp${lv ? ', đang cấp ' + lv : ''}`) + `<p>${P.desc}${P.desc.endsWith('mỗi cấp') ? '' : ' mỗi cấp'}</p>` + dong('Ghép với: ', L.map(q => Sim.WEAPONS[q].name).join(', ')); }
    const w = S.weapons[k], lv = w ? w.lv : 0; return dau(W.name, 'Tuyệt kỹ ' + (W.loai === 'suc' ? 'ngoại' : 'nội') + ' công của ' + ten(W.own) + (w && w.tt ? ', đã lên Tối thượng' : w && w.evo ? ', đã tiến hóa' : lv ? ', đang cấp ' + lv : '')) + `<p>${W.desc[0]}</p>${W.own === S.p.char ? '' : '<p>Mượn của ' + ten(W.own) + ': sát thương còn ' + Math.round(Sim.MUON * 100) + '%.</p>'}<ol start="2">${W.desc.slice(1).map((d, i) => `<li class="${i + 2 <= lv ? 'on' : ''}">${d}</li>`).join('')}</ol>`;
  }
  const canTN = k => Object.entries(Sim.TT[k].can).map(([a, v]) => Sim.CHISO[a].name + ' ' + v).join(', ');
  function hienTT(el) {
    if (el === ttEl) return; ttEl = el; if (!el) { tt.hidden = true; return; } tt.innerHTML = thongTin(el.dataset.tt); tt.hidden = false;
    const r = el.getBoundingClientRect(), w = tt.offsetWidth, h = tt.offsetHeight, duoi = r.bottom + 8 + h <= innerHeight - 6; // ưu tiên dưới hình, hết chỗ thì lên trên, vẫn không đủ (hoặc là hình lớn trên thẻ, để khỏi che chữ của thẻ) thì sang bên
    let x = r.left + r.width / 2 - w / 2, y = duoi ? r.bottom + 8 : r.top - 8 - h; if (y < 6 || el.classList.contains('dia')) { y = Math.max(6, Math.min(innerHeight - h - 6, r.top)); x = r.right + 8 + w <= innerWidth - 6 ? r.right + 8 : r.left - 8 - w; }
    tt.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px'; tt.style.top = y + 'px';
  }
  $('ov').addEventListener('scroll', () => $('am').classList.toggle('cuon', $('ov').scrollTop > 12));
  const timTT = e => e.target.closest ? e.target.closest('[data-tt]') : null;
  document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') hienTT(timTT(e)); });
  document.addEventListener('click', e => { const el = timTT(e); hienTT(el && !el.closest('.card,.tn') ? el : null); });
  $('ov').addEventListener('scroll', () => hienTT(null)); addEventListener('blur', () => hienTT(null));
  function closeOv() { hienTT(null); $('ov').className = ''; kin = false; dirty = true; }
  // ---- kho lưu giữa các ván ----
  const SKEY = MAY ? 'tst-may' : 'tst-save', BEST = MAY ? 'tst-may-best' : 'tst-best'; // máy chơi thì dùng kho riêng, không đụng vàng của người
  // tài khoản Google: giữ bản lưu trên mạng (tai-khoan.js). Mở từ file hoặc máy tự chơi thì không có
  const kyLuc = () => { try { return +localStorage.getItem(BEST) || 0; } catch (e) { return 0; } };
  const TK = !MAY && window.TaiKhoan && /^https?:$/.test(location.protocol) ? window.TaiKhoan({
    doc: () => JSON.stringify({ s: save, b: kyLuc() }), ranh: () => ['menu', 'shop', 'tk'].includes(screen) && !choPhong, ve: () => showMenu(), overlay: h => { screen = 'tk'; overlay(h); },
    nhan: v => { const r = JSON.parse(v); localStorage.setItem(SKEY, JSON.stringify(r.s || {})); localStorage.setItem(BEST, Math.max(0, Math.floor(+r.b) || 0)); dongBoVe(); },
    tom: v => { let r = {}; try { r = JSON.parse(v); } catch (e) { r = {}; } const s = r.s || {}, n = x => Math.max(0, Math.floor(+x) || 0), khoS = TB.locKho(s.kho), bv = TB.CHUNG.filter(k => Object.hasOwn(khoS, k)).length, sh = Object.keys(Sim.SHOP).reduce((a, k) => a + n(s.up && s.up[k]), 0), th = [0, 1, 2, 3].filter(i => n(s.beat) >> i & 1).length; return `<span>${money(n(s.gold))}</span><span>Báu vật của tướng: ${bv}/${TB.CHUNG.length}</span><span>Báu vật tự chọn: ${TB.LTHEM.filter(k => Object.hasOwn(khoS, k)).length}/${TB.LTHEM.length}</span><span>Huyền Thiết: ${n(s.thiet)}</span><span>Cửa hàng: ${sh} bậc đã mua</span><span>Đã thắng ${th}/4 trận đầu</span><span>Kỷ lục trận 5: ${n(s.xa) ? fmt(n(s.xa)) : 'chưa có'}</span>`; },
    nut: () => { for (const b of [$('tkn'), $('tkm')]) if (b) { b.classList.toggle('co', TK.co); const t = TK.co ? 'Tài khoản: đang lưu lên mạng' : 'Giữ dữ liệu bằng Google'; b.title = t; b.setAttribute('aria-label', t); } },
  }) : null;
  const ghiTen = t => { try { localStorage.setItem('tst-name', t); } catch (e) { /* trình duyệt chặn lưu */ } };
  const XH = TK && window.XepHang ? window.XepHang({ mangCo: () => HP.mangCo(), TK, overlay: h => { screen = 'bxh'; overlay(h); }, mat: c => Sim.isChar(c) ? mat(c, 44) : '', fmt: t => fmt(t), ten: c => ten(c), docTen: () => myName(), ghiTen }) : null;
  const HP = XH ? window.HaiPhe({ TK, overlay: h => { screen = 'haiphe'; overlay(h); }, docTen: () => myName(), ghiTen, locTen: XH.locTen, esc: XH.esc }) : null; // hai phe theo tuần
  let choPhong = false; // đang mở Cửa hàng hoặc Trang bị từ trong phòng chơi nhóm
  let banLuu = null; const thoLuu = () => { try { return localStorage.getItem(SKEY); } catch (e) { return null; } }; // banLuu: bản lưu mà tab này đọc hoặc ghi gần nhất
  const docLuu = () => { // đọc và lọc lại, phòng dữ liệu hỏng
    let r = {}; try { r = JSON.parse(banLuu = thoLuu()) || {}; } catch (e) { r = {}; }
    const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0)), up = {}; for (const k in Sim.SHOP) up[k] = int(r.up && r.up[k], Sim.SHOP[k].cost.length);
    const s = { gold: int(r.gold, 1e9), up, xa: int(r.xa, 1e6), beat: r.beat === undefined ? (1 << int(r.won, 5)) - 1 : int(r.beat, 31), biet: int(r.biet, 1), san: Sim.locSan(r.san), qn: Sim.locQN(r.qn), hut: {}, diff: 0, char: Sim.isChar(r.char) ? r.char : 'quanvu' }; s.diff = int(r.diff, 4); // beat: mỗi bit một trận đã thắng; mọi trận đều chọn được ngay từ đầu
    const loc = (L, f) => Array.isArray(L) ? [...new Set(L.filter(f))] : []; s.ngua = loc(r.ngua, Sim.isNgua); s.cuoi = s.ngua.includes(r.cuoi) ? r.cuoi : ''; s.than = loc(r.than, KyDuyen.isThan); s.dungThan = s.than.includes(r.dungThan) ? r.dungThan : ''; /* thần thú đã nhận, con đang dùng */ s.duyen = loc(r.duyen, k => [...Sim.DUYEN, ...KyDuyen.TAT].some(d => d.k === k)); /* giữ cả kỳ duyên đang tắt để bật lại không mất dấu đã gặp */ // ngựa đã mua, ngựa đang cưỡi, kỳ duyên đã gặp
    if (typeof r.san === 'string') { if (s.san[0] && int(r.hut, TB.HUT - 1)) s.hut[r.san] = int(r.hut, TB.HUT - 1); } else for (const c of Object.keys(Sim.CHARS)) { const n = int(r.hut && r.hut[c], TB.HUT - 1); if (n) s.hut[c] = n; } // bản đầu chỉ truy nã một tướng: san là chữ, hut là số
    s.thiet = Math.max(0, Math.min(1e6, Math.floor(Number(r.thiet)) || 0)); s.kho = TB.locKho(r.kho); s.mac = {}; for (const o of O_TB) { const k = r.mac && r.mac[o]; if (TB.la(k) && TB.MON[k].o === o && Object.hasOwn(s.kho, k)) s.mac[o] = k; } // kho trang bị { mã: bậc rèn }, đang mặc { ô: mã }
    Object.assign(s, window.MaQua.locLuu(r)); window.MaQua.giuDoi(s); // tên khắc trên đồ, danh hiệu, các mã quà đã nhận
    for (const k of ['khoiphao', 'khoima']) if (r.up && r.up[k]) s.gold += 150; // món của bản cờ tướng cũ không còn: trả lại vàng
    return s;
  }, save = docLuu();
  function store() { if (choPhong && screen === 'shop') Net.send(hello()); window.MaQua.capDau(save); try { const x = JSON.stringify(save); localStorage.setItem(SKEY, x); banLuu = x; if (TK) TK.doi(); } catch (e) { /* trình duyệt chặn lưu: vẫn chơi được, chỉ không giữ lại */ } }
  // Mở game ở hai tab: tab kia vừa lưu thì tab này lấy bản mới, không thì lần lưu sau sẽ ghi đè mất đồ và vàng vừa nhận
  function dongBo() { const x = thoLuu(); if (x === null || x === banLuu) return false; Object.assign(save, docLuu()); return true; }
  function dongBoVe() { if (!dongBo()) return; if (screen === 'menu') showMenu(); else if (screen === 'shop') { const y = $('ov').scrollTop; veKho(); $('ov').scrollTop = y; } }
  addEventListener('storage', e => { if (e.key === SKEY) dongBoVe(); }); for (const n of ['focus', 'pageshow']) addEventListener(n, dongBoVe);
  let veKho = () => showShop(); const veTruoc = () => { if (!choPhong) return showMenu(); choPhong = false; screen = 'net'; Net.send(hello()); lobby(); };
  // ---- trang bị rơi từ trùm: ai cũng nhặt được một món riêng, cất ngay vào kho; ô đang trống thì mặc luôn ----
  // mặc đủ bộ riêng thì tướng đổi tạo hình (b-<mã tướng>); lop: màu khung của món đồ
  const hienBo = q => q.id === S.p.id && q.bo; // chơi nhóm: chỉ người mặc thấy tạo hình của mình, đồng đội thấy hình thường
  const hinhT = (c, bo) => bo && SP['b-' + c] ? 'b-' + c : c, boMinh = c => Sim.boRieng(TB.doc(doMac()), c) > 3, lop = m => m.bac + (save.kho[m.ma] >= TB.TRAN ? ' muoi' : '');
  function haoMuoi(q) { // có món +10: vòng sáng vàng xoay dưới chân, mỗi món một cung, đủ bốn món thì khép kín
    const t = calm ? 0 : S.t * 1.6, n = q.m10, R = hienBo(q) ? 52 : 47; g.lineCap = 'round'; for (const [w, c, a] of [[6, '#ff9d1e', 0.35], [2.5, '#ffe88a', 0.95]]) { g.lineWidth = w; g.strokeStyle = c; g.globalAlpha = a; for (let i = 0; i < n; i++) { const b = t + i * Math.PI * 2 / n; g.beginPath(); g.ellipse(q.x, q.y + 3, R, R * 0.32, 0, b, b + (n > 3 ? 1.6 : 1.3)); g.stroke(); } } g.lineCap = 'butt';
    for (let i = 0; i < n * 2; i++) { const u = ((calm ? 0.4 : S.t) * 0.5 + i * 0.29) % 1; g.globalAlpha = 1 - u; g.fillStyle = '#ffe88a'; g.fillRect(q.x + Math.sin(i * 2.1) * R - 1.5, q.y + 12 - u * 46, 3, 3); } g.globalAlpha = 1;
  }
  const doMac = () => O_TB.filter(o => save.mac[o]).map(o => save.mac[o] + '+' + save.kho[save.mac[o]]);
  const vangMinh = () => Math.floor(S.gold);
  function nhatDo(lord, trum) { dongBo(); const ma = TB.roiSan(save, lord, S.diff), m = TB.MON[ma], r = Object.assign({ ma, ten: m.ten, bac: m.bac }, TB.nhat(save.kho, ma)); if (!save.mac[m.o]) { save.mac[m.o] = ma; r.mac = 1; } if (r.vang) save.gold += r.vang; const t = (r.thiet || 0) + (trum ? TB.thietTrum(trum) : 0); if (t) { save.thiet += t; r.them = t; S.thiet = (S.thiet || 0) + t; } if (save.san.includes(lord) && m.bac !== 'h') r.hut = save.hut[lord]; store(); (S.nhat = S.nhat || []).push(r); return r; }
  const loiDo = r => (r.bac === 'h' ? 'Báu vật ' : 'Nhặt được ') + r.ten + (r.vang ? ' (đã +5, đổi ' + r.vang + ' vàng)' : r.thiet ? ' trùng món đã +5!' : r.moi ? '!' : ' +' + r.lv + '!') + (r.them ? ' Thêm ' + r.them + ' Huyền Thiết' : '') + (r.hut ? '. Truy nã hụt ' + r.hut + '/' + TB.HUT : '');
  function bank(win) { // cộng vàng đúng một lần mỗi ván
    if (S.banked) return S.banked; dongBo(); if (S.bosses) win = true; const xaMoi = VH(S.diff) && Math.floor(S.t - (S.tu || 0)) > save.xa; if (xaMoi) save.xa = Math.floor(S.t - (S.tu || 0)); const got = vangMinh(); save.gold += got; const d = S.diff, first = win && !(save.beat >> d & 1) && d < 4;
    if (win && !VH(d)) nhatDo(S.lord); if (win) { save.beat |= 1 << d; if (first) save.diff = d + 1; } store();
    const xh = VH(d) && XH ? XH.nop({ t: Math.min(36000, Math.floor(S.t - (S.tu || 0))), trum: Math.min(500, S.bosses), tuong: S.p.char, cap: Math.min(999, S.p.level), /* trần của firestore.rules */ n: S.players.length, nhom: !!S.net && S.players.length > 1, qn: !!S.daQN, ct: S.net ? S.ct : Sim.tkDay(S.p.tk) }) : null;
    const giay = Math.min(36000, Math.floor(S.t - (S.tu || 0))), hp = HP ? HP.nop({ l: Date.now(), k: !VH(d) ? 'tran' : S.net && S.players.length > 1 ? 'nhom' : 'don', t: giay, d, thang: !!win, ct: (S.net ? S.ct : Sim.tkDay(S.p.tk)) || [] }) : null;
    return S.banked = { got, first, xaMoi, xh, hp };
  }
  // ngũ hành: nhãn trên thẻ trận đánh cho biết tướng đang chọn mạnh hay yếu ở trận đó
  const heTag = i => { const h = Sim.DIFFS[i].hanh, v = Sim.heSo(save.char, h); return `<span class="he ${v > 1 ? 'manh' : v < 1 ? 'yeu' : ''}">${ico(h, 26)}${v > 1 ? '+20%' : v < 1 ? '−15%' : '0%'}</span>`; };
  const heLai = () => document.querySelectorAll('#diffs .opt').forEach((b, i) => { b.querySelector('.he').outerHTML = heTag(i); });
  const loiHe = h => { const m = Sim.hanhCua(S.p.char), v = Sim.heSo(S.p.char, h), T = Sim.HANH; return v > 1 ? `${T[m].name} khắc ${T[h].name}: bạn đánh mạnh hơn 20%` : v < 1 ? `${T[h].name} khắc ${T[m].name}: bạn đánh yếu đi 15%` : ''; };
  const tenHanh = h => Sim.HANH[h].name + ', gây ' + Sim.HIEU[h].ten.toLowerCase();
  const thietS = n => `<span class="money tq">${ico('thiet', 26)}${n.toLocaleString('vi-VN')}</span>`;
  const money = n => `<span class="money">${ico('coin', 30)}${n.toLocaleString('vi-VN')}</span>`;
  // bảng chọn tướng, dùng chung cho màn hình chính và phòng chơi nhóm
  function picker(k0 = save.char, side = tab || Sim.CHARS[k0].side) {
    const c = Sim.CHARS[k0]; return `<div class="opts phe" id="sides">${Object.entries(Sim.SIDES).map(([k, n]) => `<button class="opt" data-s="${k}" aria-pressed="${k === side}"><b>${n}</b></button>`).join('')}</div>
      <div class="chars">${Object.keys(Sim.CHARS).filter(k => Sim.CHARS[k].side === side).map(k => `<button class="opt" data-c="${k}" aria-pressed="${k === save.char}">${mat(hinhT(k, k === save.char && boMinh(k)), 60)}<small>${Sim.CHARS[k].name}</small></button>`).join('')}</div>
      <div class="bio"><span class="vien">${mat(hinhT(k0, boMinh(k0)), 76)}</span><div><b>${c.name}<i class="hh" title="Đòn đánh ${tenHanh(Sim.hanhCua(k0))}">${ico(Sim.hanhCua(k0), 26)}${Sim.HANH[Sim.hanhCua(k0)].name}</i></b><span><em>${c.buff}:</em> ${c.desc}</span><span class="sk" data-tt="${c.w}">${ico(c.w, 44)}<span><em>Tuyệt kỹ ${Sim.WEAPONS[c.w].name}:</em> ${Sim.WEAPONS[c.w].desc[0]}</span></span></div></div>`;
  }
  function giuCao() { // giữ khung chọn tướng đứng yên: đo phe đông nhất và mô tả dài nhất ở bề ngang hiện tại rồi chừa sẵn chỗ
    const el = $('pk'); if (!el) return; const o = el.cloneNode(false); o.removeAttribute('id'); o.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${el.offsetWidth}px`; el.parentNode.append(o); let a = 0, b = 0; const cao = q => Math.ceil(o.querySelector(q).getBoundingClientRect().height);
    for (const k in Sim.CHARS) { o.innerHTML = picker(k, Sim.CHARS[k].side); a = Math.max(a, cao('.chars')); b = Math.max(b, cao('.bio')); }
    o.remove(); el.style.setProperty('--ca', a + 'px'); el.style.setProperty('--cb', b + 'px');
  }
  addEventListener('resize', giuCao);
  function bindPicker(el, done) {
    if (!el.style.getPropertyValue('--cb')) giuCao();
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { tab = b.dataset.s; el.innerHTML = picker(); bindPicker(el, done); });
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { save.char = b.dataset.c; store(); el.innerHTML = picker(); bindPicker(el, done); heLai(); done(); });
  }
  const canh = i => `--a:url(anh/tran-${i + 1}.webp${Canh.V})`;
  function doi() { $('doi').innerHTML = `<span>${ten(save.char)}</span><small>${Sim.DIFFS[save.diff].name}<br>${KHO[save.diff]}</small><span>${ten(Sim.DIFFS[save.diff].lord)}</span>`; Canh.anh('dat-' + (save.diff + 1) + '.webp'); Canh.anh('vat.png'); if (save.diff) Canh.anh('quan.png'); } // tải sẵn cảnh của trận đang chọn
  // nhắc một lần cho người đã có vàng hoặc đồ mà chưa đăng nhập; bấm tắt hoặc đã từng đăng nhập thì thôi hẳn
  const thoiNhac = () => { try { localStorage.setItem('tst-nhac', 1); } catch (e) { /* trình duyệt chặn lưu */ } };
  function nhacTK() { let r; try { r = localStorage.getItem('tst-nhac'); } catch (e) { r = 1; } if (!TK || r) return ''; if (TK.co) { thoiNhac(); return ''; } return TK.coDo ? '<div class="nhac"><button id="nhacVao">Đăng nhập để không mất dữ liệu</button><button id="nhacTat" aria-label="Tắt lời nhắc" title="Không nhắc nữa">×</button></div>' : ''; }
  const treMang = i => S.net && Net.pings && Net.pings[i] > 0 ? ' ' + Net.pings[i] + ' ms' : ''; // độ trễ mạng, đo mỗi giây rưỡi
  function showMenu() {
    screen = 'menu'; choPhong = false;
    overlay(`<h1 class="home">Tam Quốc Survivors</h1><div id="ban-moi"></div>${nhacTK()}${HP ? '<div id="hpD"></div>' : ''}
      <div class="hai"><div class="khung san"><canvas id="duel" width="600" height="380"></canvas><div class="doi" id="doi"></div></div><div class="khung" id="pk">${picker()}</div></div>
      <div class="opts" id="diffs">${Sim.DIFFS.map((d, i) => `<button class="opt" data-i="${i}" aria-pressed="${i === save.diff}" style="${canh(i)}">${heTag(i)}<b>${i + 1}. ${d.name}</b><small>${KHO[i]} · Vàng x${String(d.gold).replace('.', ',')}${VH(i) && save.xa ? '<br>Kỷ lục ' + fmt(save.xa) : ''}</small>${save.beat >> i & 1 && !(VH(i) && save.xa) ? '<span class="an">Đã thắng</span>' : ''}</button>`).join('')}</div>
      <div class="row stick"><button class="go" id="go">Vào trận</button>${Net.can ? '<button class="alt" id="party">Chơi nhóm</button>' : ''}<button class="alt" id="shop">Cửa hàng ${money(save.gold)}</button><button class="alt" id="tbi">Trang bị</button><button class="alt" id="ghep">Bảng ghép</button>${XH ? `<button class="alt" id="bxm" aria-label="Bảng xếp hạng" title="Bảng xếp hạng">${$('bxn').innerHTML}</button>` : ''}${TK ? `<button class="alt" id="tkm">${$('tkn').innerHTML}</button>` : ''}<button class="alt" id="amm">${$('am').innerHTML}</button></div>
      <p class="chi"><a href="wiki.html" id="wiki">Wiki tuyệt kỹ: số liệu và sân tập của 48 tướng</a></p>
      <p class="chi">Chỉ cần di chuyển, kỹ năng tự ra đòn. Nhặt rương để lấy thẻ sớm, nhặt nam châm để hút hết đồ trên bản đồ, nhìn bản đồ nhỏ ở góc phải để tìm trùm, rương và đồng đội, trụ đến phút thứ 4 rồi hạ chủ tướng địch. Trùm ngã thì rơi trang bị, hạ đúng tướng nào mới có báu vật của tướng đó. Phe khắc hành của trận thì đánh mạnh hơn. Trận 5 đánh mãi không dừng. Máy tính: phím mũi tên hoặc WASD. Điện thoại: chạm và kéo.</p>${BAN ? '<p class="ban">Bản ' + BAN + '</p>' : ''}`); doi(); xemBanMoi(); $('ghep').onclick = () => bangGhep(showMenu); $('tbi').onclick = () => showTB(); $('wiki').onclick = () => { $('wiki').href = 'wiki.html#' + save.char; }; // mở đúng tướng đang chọn
    if (Net.can) $('party').onclick = openNet;
    $('ov').classList.toggle('cotk', !!TK); if (TK) { $('tkm').onclick = $('tkn').onclick = TK.mo; if ($('nhacVao')) { $('nhacVao').onclick = TK.mo; $('nhacTat').onclick = () => { thoiNhac(); $('box').querySelector('.nhac').remove(); }; } TK.vaoTrang(); if (screen !== 'menu') return; if (XH) { $('bxm').onclick = $('bxn').onclick = () => XH.mo(showMenu); XH.gui(); HP.dai($('hpD'), showMenu); } }
    dirty = true; $('go').onclick = start; $('amm').onclick = mute; hienTieng(); $('shop').onclick = showShop; $('go').focus({ preventScroll: true });
    const sel = (id, f) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { f(b); store(); $(id).querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); });
    sel('diffs', b => { save.diff = +b.dataset.i; doi(); }); bindPicker($('pk'), doi);
  }
  const tenBoCua = m => [m.rieng ? '' : TB.BO[Sim.CHARS[m.chu].side][0], TB.coBo(save.kho, m.chu) ? TB.BR[m.chu][0] : ''].filter(Boolean).join(', ');
  let oTB = 'vk';
  const chuDo = (m, lv) => TB.dong(m, lv, save.char).join('<br>');
  // bộ hoàng kim: mỗi phe một bộ, mốc 2 và 3 món. L: đồ đang mặc, dạng [món, bậc rèn]
  const dongBoDo = (s, n) => { const [t, a, b, c] = TB.BO[s], h = Sim.PHE_HANH[s]; return `<div class="bohk"><b>${ico(h, 26)}${t}<i>${n}/4 báu vật ${Sim.SIDES[s]}</i></b><span class="${n > 1 ? 'co' : ''}">2 món: ${TB.viet(a)}</span><span class="${n > 2 ? 'co' : ''}">3 món: ${TB.viet(b)}, đòn đánh ${h === Sim.hanhCua(S && screen !== 'shop' ? S.p.char : save.char) ? 'gây ' + Sim.HIEU[h].ten.toLowerCase() + ' thường gấp đôi' + (Sim.HIEU[h].doi ? ', ' + Sim.HIEU[h].doi.desc : '') : 'gây thêm ' + Sim.HIEU[h].ten.toLowerCase() + (Sim.HIEU[h].ngoai ? ', ' + Sim.HIEU[h].ngoai.desc : '')}</span><span class="${n > 3 ? 'co' : ''}">4 món: ${TB.viet(c)}</span></div>`; };
  const dongBoHon = L => { const co = Sim.boHon(L), n = L.filter(([m]) => m.bac === 'h' && !m.rieng).length; return `<div class="bohk"><b>${ico('gia', 26)}${TB.HON[0]}<i>${n}/4 báu vật bất kỳ, bộ hỗn hợp</i></b><span class="${co ? 'co' : ''}">4 món: ${TB.viet(TB.HON[1])}, cộng thêm vào mốc 2 và 3 của phe</span>${n > 3 && !co ? '<span>Đang mặc đủ 4 món cùng phe nên tính bộ của phe.</span>' : ''}</div>`; };
  // bộ riêng của tướng c; n: số món đang mặc, dung: tướng đang chọn có phải c không
  const dongBoRieng = (c, n, dung) => { const [t, a, b, d, tk] = TB.BR[c], h = Sim.hanhCua(c), D = Sim.HIEU[h].doi, x = i => dung && n >= i ? 'co' : ''; return `<div class="bohk"><b>${mat(hinhT(c, 1), 34)}${t}<i>${n}/4 món, bộ riêng của ${ten(c)}</i></b>${dung ? '' : `<span>Chỉ có tác dụng khi ${ten(c)} mặc.</span>`}<span class="${x(2)}">2 món: ${TB.viet(a)}</span><span class="${x(3)}">3 món: ${TB.viet(b)}, đòn đánh gây ${Sim.HIEU[h].ten.toLowerCase()} thường gấp đôi${D ? ', ' + D.desc : ''}</span><span class="${x(4)}">4 món: ${TB.viet(d, tk)}, đổi tạo hình</span></div>`; };
  // bán đồ trắng và xanh không mặc; bán hết thì phải bấm hai lần
  let banHoi = ''; const doThua = () => Object.keys(save.kho).filter(k => TB.giaBan(save, k));
  function banMon(L) { dongBo(); let v = 0; for (const k of L) { const g = TB.giaBan(save, k); if (g) { v += g; delete save.kho[k]; } } if (!v) return; save.gold += v; store(); tone('buy', 0, 900, 1500, 0.18, 0.12, 'square'); }
  function raMon(L) { dongBo(); let v = 0; for (const k of L) if (TB.raThiet(save, k)) { v++; delete save.kho[k]; } if (!v) return; save.thiet += v; store(); tone('buy', 0, 500, 1100, 0.22, 0.13, 'square'); }
  function nutNang(m) { // báu vật đã +5: nút nâng lên +6..+10, thiếu thứ gì thì ghi rõ thứ đó
    const c = TB.nang(save, m.ma); if (!c) return save.kho[m.ma] >= TB.TRAN ? '<small class="noi">Đã tối đa</small>' : ''; const lv = save.kho[m.ma] + 1, thieu = !c.moc ? 'Cần trụ trận 5<br>được ' + c.xa / 60 + ' phút' : save.gold < c.vang ? 'Thiếu vàng' : save.thiet < c.thiet ? 'Thiếu ' + (c.thiet - save.thiet) + '<br>Huyền Thiết' : '';
    return `<button class="buy nang" data-l="${m.ma}" ${c.du ? '' : 'disabled'} aria-label="Nâng ${m.ten} lên +${lv}, giá ${c.vang} vàng và ${c.thiet} Huyền Thiết"><b>Lên +${lv}</b><span>${ico('coin', 18)}${c.vang.toLocaleString('vi-VN')}</span><span>${ico('thiet', 18)}${c.thiet}</span></button>${thieu ? `<small class="noi">${thieu}</small>` : ''}`;
  }
  function dongBan() { const L = doThua(); if (!L.length) { banHoi = ''; return ''; } const x = L.filter(k => TB.raThiet(save, k)).length; const v = L.reduce((a, k) => a + TB.giaBan(save, k), 0).toLocaleString('vi-VN'); return `<div class="truyna mua ban"><div>${ico('coin', 40)}<span><b>Bán đồ thừa</b>${L.length} món trắng và xanh không mặc, được ${v} vàng. Báu vật hoàng kim, đồ khắc tên và đồ đang mặc thì giữ lại.${x ? ` Hoặc rã ${x} món xanh lấy ${x} Huyền Thiết.` : ''}</span><div class="nutb"><button class="${banHoi === 'ban' ? 'buy' : 'alt'}" id="banh">${banHoi === 'ban' ? 'Bấm lần nữa' : 'Bán hết'}</button>${x ? `<button class="${banHoi === 'ra' ? 'buy' : 'alt'}" id="rah">${banHoi === 'ra' ? 'Bấm lần nữa' : 'Rã đồ xanh'}</button>` : ''}</div></div></div>`; }
  function bangBo() { const L = TB.doc(doMac()), n = Sim.boDo(L), B = Object.keys(TB.BR).filter(c => TB.coBo(save.kho, c)), R = B.slice().sort((a, b) => (b === save.char) - (a === save.char)).map(c => dongBoRieng(c, L.filter(([m]) => m.chu === c).length, c === save.char)), minh = B.includes(save.char); return `<details class="bohks" data-mo="bo" ${moBang.bo ? 'open' : ''}><summary>Bộ hoàng kim: mặc 2, 3 hoặc 4 báu vật của tướng cùng phe được cộng thêm; đủ 4 món khác phe cũng có bộ hỗn hợp${B.length ? '. Bạn có bộ riêng của ' + B.map(ten).join(' và ') : ''}</summary>${minh ? R[0] : ''}${dongBoHon(L)}${Object.keys(TB.BO).sort((a, b) => (n[b] || 0) - (n[a] || 0)).map(s => dongBoDo(s, n[s] || 0)).join('')}${R.slice(minh ? 1 : 0).join('')}</details>`; }
  function choBau(moi) { // mua báu vật chưa có; moi: món vừa mua
    const n = TB.thieu(save.kho).length, tong = TB.CHUNG.length, m = moi && TB.MON[moi];
    return `<div class="truyna mua"><div>${m ? ico(moi, 48) : ico('gia', 40)}<span>${m ? `<b>Vừa nhận: ${m.ten}</b>${TB.O[m.o]}, ${save.mac[m.o] === moi ? 'đã mặc' : 'cất trong kho'}. ` : '<b>Mua báu vật còn thiếu</b>'}${n ? `Trả vàng nhận ngẫu nhiên một báu vật của tướng mà bạn chưa có. Bạn đã có ${tong - n}/${tong}.` : `Bạn đã có đủ ${tong} báu vật.`}</span>${n ? `<button class="buy" id="muab" ${save.gold < TB.MUA ? 'disabled' : ''} aria-label="Mua một báu vật còn thiếu, giá ${TB.MUA} vàng">${ico('coin', 20)}${TB.MUA.toLocaleString('vi-VN')}</button>` : ''}</div></div>`;
  }
  function muaBau() {
    dongBo(); const L = TB.thieu(save.kho); if (!L.length || save.gold < TB.MUA) return; const ma = L[Math.floor(Math.random() * L.length)], o = TB.MON[ma].o;
    save.gold -= TB.MUA; TB.nhat(save.kho, ma); if (!save.mac[o]) save.mac[o] = ma; oTB = o; store(); arp('v', [523, 659, 784, 1047, 1319]); const y = $('ov').scrollTop; showTB(ma); $('ov').scrollTop = y;
  }
  const moBang = {}; // bảng gập ở trang Trang bị: mặc định thu gọn, người chơi mở hay thu thì giữ nguyên khi trang vẽ lại
  function showTB(moi) { // bốn ô đang mặc vừa là nút lọc; dưới là mọi món của ô đó, chưa có thì mờ và ghi chỗ rơi
    screen = 'shop'; veKho = () => showTB(); const co = k => Object.hasOwn(save.kho, k), L = Object.values(TB.MON).filter(m => m.o === oTB && TB.hien(save.kho, m.ma)).sort((a, b) => (co(b.ma) - co(a.ma)) || 'hxt'.indexOf(a.bac) - 'hxt'.indexOf(b.bac) || TB.dungChu(b, save.char) - TB.dungChu(a, save.char) || !!b.them - !!a.them), tran = c => { const i = Sim.DIFFS.findIndex(d => d.lord === c); return i < 0 ? 'chỉ ở trận 5' : 'trận ' + (i + 1) + (i < 4 ? ' và 5' : ''); };
    overlay(`<h2>Trang bị</h2><p>Hạ trùm được một món. Trùng món thì món đó tự rèn thêm một bậc: +${Math.round(TB.REN * 100)}% chỉ số, tối đa +5. Có món rồi thì cũng rèn được bằng vàng. Báu vật hoàng kim nâng tiếp được tới +${TB.TRAN} bằng vàng và Huyền Thiết. Bạn có ${money(save.gold)} và ${thietS(save.thiet)} Huyền Thiết.</p><details class="bohks thi" data-mo="thiet" ${moBang.thiet ? 'open' : ''}><summary>Huyền Thiết lấy ở đâu?</summary><p>Hạ trùm trận 5: từ trùm thứ ba mỗi trùm 1 viên, từ trùm thứ sáu 2 viên. Nhặt trùng báu vật đã +5: ${TB.THIET_TRUNG} viên. Rã đồ xanh không mặc: 1 viên mỗi món.</p></details><div class="truyna"><p><b>Truy nã ${save.san.length}/${Sim.MAX_SAN}</b> ${save.san.length ? `Ra lần lượt từ trùm thứ hai của trận 5. Hạ một tướng tới lần thứ ${TB.HUT} chắc chắn rơi báu vật, rơi rồi thì xuống cuối hàng.` : `Bấm Truy nã ở tối đa ${Sim.MAX_SAN} báu vật bên dưới: chủ của chúng sẽ ra lần lượt từ trùm thứ hai của trận 5, hạ tới lần thứ ${TB.HUT} chắc chắn rơi.`}</p>${save.san.map((c, i) => `<div>${mat(c, 40)}<span><b>${i + 1}. ${ten(c)}</b>${(save.hut[c] | 0) >= TB.HUT - 1 ? 'Hạ lần tới chắc chắn rơi' : 'Đã hụt ' + (save.hut[c] | 0) + '/' + TB.HUT}</span><button class="alt" data-s="${c}" aria-label="Bỏ truy nã ${ten(c)}">Bỏ</button></div>`).join('')}</div>${choBau(moi)}${bangBo()}<div class="otb">${O_TB.map(o => { const k = save.mac[o], m = k && TB.MON[k]; return `<button class="opt ${m ? 'b-' + lop(m) : ''}" data-o="${o}" aria-pressed="${o === oTB}">${m ? ico(k, 60) : '<span class="ic rong"></span>'}<b>${TB.O[o]}</b><small>${m ? m.ten + (save.kho[k] ? ' +' + save.kho[k] : '') : 'Đang trống'}</small></button>`; }).join('')}</div>
      ${dongBan()}<div class="shop tb">${L.map(m => { const c = co(m.ma), lv = save.kho[m.ma] || 0, dang = save.mac[m.o] === m.ma, chu = TB.dungChu(m, save.char); return `<div class="item b-${lop(m)} ${dang ? 'dang' : ''} ${c ? '' : 'chua'}">${ico(m.ma, 56)}<div><b>${tenMon(m)}${lv ? ' +' + lv : ''}</b><span>${chuDo(m, lv)}</span>${m.chu ? `<span class="chu ${chu ? 'hop' : ''}">${chu ? 'Đúng chủ: đã tính gấp rưỡi' : ten(m.chu) + ' mặc thì gấp rưỡi'}</span><span class="chu">Bộ ${tenBoCua(m)}</span>` : m.them ? `<span class="chu ${chu ? 'hop' : ''}">${!m.hop.length ? 'Tướng nào mặc cũng như nhau' : chu ? 'Hợp tướng: đã tính gấp rưỡi' : 'Hợp với ' + m.hop.map(ten).join(', ') + ': gấp rưỡi'}</span><span class="chu">Không thuộc bộ phe nào, tính vào bộ hỗn hợp</span>` : ''}</div><div class="nutb">${c ? `<button class="buy" data-m="${m.ma}">${dang ? 'Cởi ra' : 'Mặc'}</button>${lv < TB.MAX ? `<button class="buy" data-r="${m.ma}" ${save.gold < TB.giaRen(save.kho, m.ma) ? 'disabled' : ''} aria-label="Rèn ${m.ten} lên +${lv + 1}, giá ${TB.giaRen(save.kho, m.ma)} vàng">Rèn ${ico('coin', 20)}${TB.giaRen(save.kho, m.ma).toLocaleString('vi-VN')}</button>` : ''}${nutNang(m)}${TB.giaBan(save, m.ma) ? `<button class="alt" data-b="${m.ma}" aria-label="Bán ${m.ten}, được ${TB.giaBan(save, m.ma)} vàng">Bán ${ico('coin', 20)}${TB.giaBan(save, m.ma)}</button>` : ''}${TB.raThiet(save, m.ma) ? `<button class="alt" data-x="${m.ma}" aria-label="Rã ${m.ten}, được 1 Huyền Thiết">Rã ${ico('thiet', 20)}1</button>` : ''}` : m.them ? `<button class="buy" data-d="${m.ma}" ${save.gold < TB.DUC ? 'disabled' : ''} aria-label="Mua ${m.ten}, giá ${TB.DUC} vàng">Mua ${ico('coin', 20)}${TB.DUC.toLocaleString('vi-VN')}</button><small class="noi">hoặc trùm<br>nào cũng rơi</small>` : `<small class="noi">${m.rieng ? 'Chỉ có từ<br>mã nhận quà' : m.chu ? 'Hạ ' + ten(m.chu) + ',<br>' + tran(m.chu) : 'Trùm nào<br>cũng rơi'}</small>`}${m.chu && !m.rieng ? `<button class="alt" data-s="${m.chu}" title="${c ? 'Không bắt buộc. Rơi trùng món này thì ' + (lv < TB.MAX ? 'được rèn miễn phí một bậc' : 'đổi ' + TB.THIET_TRUNG + ' Huyền Thiết') : 'Hạ ' + ten(m.chu) + ' tới lần thứ ' + TB.HUT + ' chắc chắn rơi'}" aria-pressed="${save.san.includes(m.chu)}" ${!save.san.includes(m.chu) && save.san.length >= Sim.MAX_SAN ? `disabled title="Đã đủ ${Sim.MAX_SAN} tướng, bỏ bớt một tướng trước"` : ''}>${!c ? save.san.includes(m.chu) ? 'Đang truy nã' : 'Truy nã' : `<span class="san2">${save.san.includes(m.chu) ? 'Đang săn' : 'Săn thêm'}<small>${lv < TB.MAX ? 'trùng: +1 bậc' : `trùng: ${TB.THIET_TRUNG} ${ico('thiet', 16)}`}</small></span>`}</button>` : ''}</div></div>`; }).join('')}</div><div class="row stick"><button class="go" id="go">Quay lại</button></div>`);
    $('box').querySelectorAll('[data-mo]').forEach(d => d.ontoggle = () => { moBang[d.dataset.mo] = d.open; });
    if ($('muab')) $('muab').onclick = muaBau; $('go').textContent = choPhong ? 'Về phòng' : 'Quay lại'; $('go').onclick = veTruoc; $('box').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { oTB = b.dataset.o; showTB(); }); $('box').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const k = b.dataset.m, o = TB.MON[k].o; if (save.mac[o] === k) delete save.mac[o]; else save.mac[o] = k; lai(); });
    const lai = () => { store(); const y = $('ov').scrollTop; showTB(); $('ov').scrollTop = y; };
    $('box').querySelectorAll('[data-b]').forEach(b => b.onclick = () => { banMon([b.dataset.b]); lai(); }); $('box').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { raMon([b.dataset.x]); lai(); });
    const hoi = (id, k, f) => { if ($(id)) $(id).onclick = () => { if (banHoi === k) { f(); banHoi = ''; } else banHoi = k; lai(); }; }; hoi('banh', 'ban', () => banMon(doThua())); hoi('rah', 'ra', () => raMon(doThua()));
    $('box').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { dongBo(); const k = b.dataset.l, c = TB.nang(save, k); if (!c || !c.du) return lai(); save.gold -= c.vang; save.thiet -= c.thiet; save.kho[k]++; if (save.kho[k] >= TB.TRAN) arp('v', [523, 659, 784, 1047, 1319]); else tone('buy', 0, 700, 1600, 0.3, 0.14, 'square'); lai(); });
    $('box').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { dongBo(); const k = b.dataset.d; if (save.gold < TB.DUC || co(k)) return lai(); save.gold -= TB.DUC; TB.nhat(save.kho, k); if (!save.mac[TB.MON[k].o]) save.mac[TB.MON[k].o] = k; arp('v', [523, 659, 784, 1047, 1319]); lai(); });
    $('box').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const k = b.dataset.r, c = TB.giaRen(save.kho, k); if (!c || save.gold < c) return; save.gold -= c; save.kho[k]++; tone('buy', 0, 700, 1400, 0.2, 0.12, 'square'); lai(); });
    $('box').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const c = b.dataset.s; save.san = save.san.includes(c) ? save.san.filter(x => x !== c) : Sim.locSan([...save.san, c]); lai(); });
  }
  function phi(k, size) { // ngựa trong chuồng phi nước đại tại chỗ
    if (KyDuyen.THAN[k]) { const T = KyDuyen.THAN[k], h = size * 166 / 292; return `<span class="phi" style="--m:${T.bui}"><i style="--b:${-4 * size}px;width:${size}px;height:${h}px;background-image:url(${Canh.duong('than.png')});background-size:${4 * size}px;background-position:0 ${-T.hang * h}px"></i></span>`; }
    const m = SP['n-' + k], q = size / m.w; return `<span class="phi" style="--m:${Sim.NGUA[k].bui}"><i style="--b:${-4 * m.w * q}px;width:${size}px;height:${m.h * q}px;background-size:${atlas.naturalWidth * q}px;background-position:0 ${-m.y * q}px"></i></span>`;
  }
  function showShop(focusKey) {
    screen = 'shop'; veKho = () => showShop();
    overlay(`<h2>Cửa hàng</h2><p>Bạn có ${money(save.gold)}.${TK ? ' <button class="lk" id="maq">Nhập mã nhận quà</button>' : ''}</p><h3>Quân nhu cho trận tới</h3><p class="phu">Dùng cho đúng một trận, vào trận là hết. Chưa vào trận thì trả lại được đủ vàng.</p><div class="shop qn">${Object.entries(Sim.QN).map(([k, d]) => { const co = save.qn.includes(k); return `<div class="item ${co ? 'dang' : ''}">${ico(IQN[k], 56)}<div><b>${d.name}</b><span>${d.desc}</span>${co ? '<span class="chu hop">Đã mua cho trận tới</span>' : ''}</div><button class="buy" data-q="${k}" ${!co && save.gold < d.gia ? 'disabled' : ''}>${co ? 'Trả lại' : ico('coin', 22) + d.gia}</button></div>`; }).join('')}</div><h3>Chuồng ngựa</h3><p class="phu">Ngựa và rèn luyện mua một lần, dùng cho mọi ván sau.</p><div class="shop ngua">${Object.entries(Sim.NGUA).map(([k, d]) => {
      const co = save.ngua.includes(k), dang = save.cuoi === k, hop = d.chu.includes(save.char); return `<div class="item ${dang ? 'dang' : ''}">${phi(k, 116)}<div><b>${d.name}</b><span>${d.desc}</span><span class="chu ${hop ? 'hop' : ''}">Hợp với ${d.chu.map(ten).join(', ')}: chỉ số tăng gấp rưỡi</span></div><button class="buy" data-n="${k}" ${!co && save.gold < d.gia ? 'disabled' : ''}>${dang ? 'Đang cưỡi' : co ? 'Cưỡi' : ico('coin', 22) + d.gia}</button></div>`;
    }).join('')}</div><h3>Thần thú Tứ Tượng</h3><p class="phu">Trụ đủ lâu ở trận 5, chơi đơn hay chơi nhóm đều được, là nhận ngay trong trận, ngã sau đó vẫn giữ. Chỉ đổi hình, chỉ số vẫn theo ngựa đang cưỡi. Chơi nhóm đồng đội cũng thấy.</p><div class="shop ngua than">${Object.entries(KyDuyen.THAN).map(([k, d]) => {
      const co = save.than.includes(k), dang = save.dungThan === k; return `<div class="item ${dang ? 'dang' : co ? '' : 'chua'}">${phi(k, 116)}<div><b>${d.name}</b><span>${co ? 'Đã nhận.' : `Trụ ${d.moc / 60} phút ở trận 5.`}</span></div>${co ? `<button class="buy" data-t="${k}">${dang ? 'Đang dùng' : 'Dùng'}</button>` : `<small class="noi">Chưa nhận</small>`}</div>`;
    }).join('')}</div><h3>Rèn luyện</h3><div class="shop">${Object.entries(Sim.SHOP).map(([k, d]) => {
      const lv = save.up[k], max = d.cost.length, c = d.cost[lv], full = lv >= max;
      return `<div class="item">${ico(k, 56)}<div><b>${d.name}</b><span>${d.desc}</span><span class="pips" aria-label="Cấp ${lv} trên ${max}">${d.cost.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span></div><button class="buy" data-k="${k}" ${full || save.gold < c ? 'disabled' : ''}>${full ? 'Đã đủ' : ico('coin', 22) + c}</button></div>`;
    }).join('')}</div><div class="row stick"><button class="go" id="go">Quay lại</button></div>`);
    if ($('maq')) $('maq').onclick = () => showMa(); $('go').textContent = choPhong ? 'Về phòng' : 'Quay lại'; $('go').onclick = veTruoc;
    $('box').querySelectorAll('.buy').forEach(b => b.onclick = () => b.dataset.q ? muaQN(b.dataset.q) : b.dataset.n ? nguaMoi(b.dataset.n) : b.dataset.t ? thanDoi(b.dataset.t) : buy(b.dataset.k));
    const f = typeof focusKey === 'string' && $('box').querySelector(`.buy[data-k="${focusKey}"]:not(:disabled),.buy[data-n="${focusKey}"],.buy[data-t="${focusKey}"],.buy[data-q="${focusKey.slice(3)}"]`); (f || $('go')).focus({ preventScroll: true });
  }
  const tenMon = m => save.khac[m.ma] ? `<span class="khacten">“${esc(save.khac[m.ma])}”</span> ${m.ten}` : m.ten; // món có khắc tên riêng
  let maDang = false; function showMa(bao, L) { // nhập mã nhận quà
    screen = 'shop'; veKho = () => { if (!maDang) showMa(bao, L); }; const go = $('maN') ? $('maN').value : '';
    overlay(`<h2>Nhập mã nhận quà</h2><div class="maq"><label>Mã quà <input id="maN" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ví dụ TET2027"></label><button class="go" id="maG">Nhận quà</button></div><p class="got" id="maT" role="status">${esc(bao || '')}</p>${L ? `<div class="nhat">${L.map(r => `<div class="b-${TB.MON[r.hinh] ? lop(TB.MON[r.hinh]) : r.bac || 'h'}">${r.hinh === 'k' ? '' : ico(r.hinh, 52)}<span><b>${esc(r.ten)}</b><small>${esc(r.ta)}</small></span></div>`).join('')}</div>` : ''}<p class="phu">Mỗi tài khoản nhận một lần cho mỗi mã. ${TK.co ? '' : 'Bấm Nhận quà sẽ mở đăng nhập Google, để quà được giữ lại khi đổi máy.'}</p>${save.dh ? `<p>Danh hiệu của bạn: <b class="dh">${esc(save.dh)}</b></p>` : ''}<div class="row"><button class="alt" id="maV">Về cửa hàng</button></div>`);
    $('maN').value = L ? '' : go; $('maV').onclick = () => showShop(); $('maG').onclick = nhanMa; $('maN').onkeydown = e => { if (e.key === 'Enter') nhanMa(); }; if (!L) $('maN').focus({ preventScroll: true });
  }
  async function nhanMa() {
    const c = window.MaQua.sach($('maN').value); if (maDang) return; const o = $('maG'), conO = () => $('maG') === o, xong = (b, L) => { maDang = false; if (conO()) showMa(b, L); }; if (c.length < 4) { $('maT').textContent = 'Mã có ít nhất 4 chữ hoặc số.'; return; }
    maDang = true; o.disabled = true; $('maT').textContent = 'Đang kiểm tra...';
    try {
      if (!TK.co) { await TK.tai(); const l = await TK.vao(); if (!TK.co) return xong(l || 'Chưa đăng nhập nên chưa nhận quà được.'); if (!TK.xong) return xong('Đã đăng nhập, nhưng máy này và trên mạng có hai bản lưu khác nhau. Về trang chính chọn bản lưu, rồi nhập lại mã.'); }
      dongBo(); const r = await window.MaQua.xin(TK, c, x => save.ma.includes(x), L => window.MaQua.thieuDoi(save, L)); if (r.loi) return xong(r.loi);
      dongBo(); if (save.ma.includes(c)) return xong('Bạn đã nhận mã này rồi.'); if (r.L.some(q => q.doi)) { const t = window.MaQua.thieuDoi(save, r.L); if (t) return xong(t); try { localStorage.setItem(SKEY + '-truoc-doi', JSON.stringify(save)); } catch (e) { /* hết chỗ lưu: vẫn đổi, chỉ không có bản dự phòng */ } } const L = window.MaQua.trao(save, r.L); save.ma.push(c); store(); arp('v', [523, 659, 784, 1047, 1319]); xong('Đã nhận quà!', L);
    } catch (e) { console.warn('Mã quà', e); xong(e.code === 'permission-denied' ? 'Máy chủ chưa mở phần mã quà. Báo cho người tặng.' : 'Chưa kiểm tra được mã, có thể do mạng. Thử lại sau, bạn chưa mất lượt.'); }
  }
  const IQN = { ruong: 'box2', doi: 'doi', song: 'thuoc' };
  function muaQN(k) { // mua rồi bấm lại là trả, lấy lại đủ vàng
    const d = Sim.QN[k]; if (save.qn.includes(k)) { save.qn = save.qn.filter(x => x !== k); save.gold += d.gia; } else { if (save.gold < d.gia) return; save.gold -= d.gia; save.qn = Sim.locQN([...save.qn, k]); tone('buy', 0, 700, 1400, 0.2, 0.12, 'square'); }
    store(); const y = $('ov').scrollTop; showShop('qn-' + k); $('ov').scrollTop = y;
  }
  function nguaMoi(k) { // chưa có thì mua rồi cưỡi luôn; có rồi thì cưỡi hoặc xuống ngựa
    if (!save.ngua.includes(k)) { const c = Sim.NGUA[k].gia; if (save.gold < c) return; save.gold -= c; save.ngua.push(k); save.cuoi = k; tone('buy', 0, 700, 1400, 0.2, 0.12, 'square'); } else save.cuoi = save.cuoi === k ? '' : k;
    store(); const y = $('ov').scrollTop; showShop(k); $('ov').scrollTop = y;
  }
  function thanDoi(k) { save.dungThan = save.dungThan === k ? '' : k; store(); const y = $('ov').scrollTop; showShop(k); $('ov').scrollTop = y; }
  function xetThan() { // trụ đủ mốc ở trận 5, đơn hay nhóm: nhận thần thú ngay trong trận và cưỡi luôn. Vào nhóm giữa chừng thì tính từ lúc vào; nằm chờ cứu vẫn nhận vì đội còn trụ
    const t = S.t - (S.tu || 0); if (!VH(S.diff) || t < 1200 || S.mode === 'dead' || (S.p.dead && !S.net)) return; const L = KyDuyen.thanMoi(t, save.than); if (!L.length) return;
    dongBo(); for (const k of L) if (!save.than.includes(k)) save.than.push(k); const k = L[L.length - 1]; save.dungThan = S.p.than = k; store(); if (S.net) Net.send({ t: 'than', k }); banner('Nhận thần thú ' + L.map(x => KyDuyen.THAN[x].name).join(', ') + '!'); ring(S.p.x, S.p.y, 130, KyDuyen.THAN[k].bui, 1); arp('km', [392, 523, 659, 784, 1047, 1319]);
  }
  const thanCuoi = () => { if (!VH(S.diff)) return ''; const k = KyDuyen.thanKe(save.than); return k ? `<p class="got">Thần thú kế tiếp: ${KyDuyen.THAN[k].name}, trụ ${KyDuyen.THAN[k].moc / 60} phút</p>` : ''; };
  function buy(k) {
    const lv = save.up[k], c = Sim.SHOP[k].cost[lv]; if (c == null || save.gold < c) return;
    save.gold -= c; save.up[k]++; store(); tone('buy', 0, 700, 1400, 0.2, 0.12, 'square'); const y = $('ov').scrollTop; showShop(k); $('ov').scrollTop = y;
  }
  function start() {
    if (taiBan()) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; }
    dongBo(); const qn = save.qn, tb = doMac(); Net.close(); S = Sim.create(null, { hoi: !MAY, diff: save.diff, up: save.up, char: save.char, ngua: save.cuoi, than: save.dungThan, tb, san: save.san, qn }); S.tb = tb; S.daQN = qn.length > 0; setSpawnR(); hangBao.length = 0; fx = []; nums = []; shake = 0; acc = 0; gearKey = ''; tnKhoa = ''; screen = 'play'; closeOv(); if (document.activeElement) document.activeElement.blur(); if (!save.beat && matchMedia('(pointer: coarse)').matches) banner('Chạm rồi kéo để đi'); dungQN(qn);
  }
  function dungQN(L) { L = Sim.locQN(L).filter(k => save.qn.includes(k)); if (!L.length) return; save.qn = save.qn.filter(k => !L.includes(k)); store(); banner('Dùng quân nhu: ' + L.map(k => Sim.QN[k].name).join(', ')); } // vào trận là trừ
  // ---- chơi nhóm ----
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); let note = '';
  const myName = () => { try { return localStorage.getItem('tst-name') || ''; } catch (e) { return ''; } };
  const hello = () => ({ t: 'hi', pb: GoiTin.PB, khoa: Net.khoa, name: myName() || 'Người chơi', dh: save.dh, up: save.up, char: save.char, ngua: save.cuoi, than: save.dungThan, tb: doMac(), san: save.san, qn: save.qn, view: Math.ceil(Math.max(W, H) / 2 / Z) });
  function openNet() { note = ''; if (Net.p2p) { Net.S = null; return lobby(); } screen = 'net'; Net.S = null; overlay('<h2>Chơi nhóm</h2><p>Đang nối tới máy chủ...</p>'); Net.connect(hello()); }
  function leaveNet() { if (Net.p2p) { const in_ = Net.room || Net.code || joining; joining = false; Net.close(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); return in_ ? lobby() : showMenu(); } if (Net.room) Net.send({ t: 'leave' }); else { Net.close(); showMenu(); } }
  function lobby() {
    if (Net.on || screen === 'end' || screen === 'bxh' || (choPhong && screen === 'shop')) return; if (screen === 'noi' || emNoi) { emNoi = 0; bank(false); note = (Net.room && Net.room.playing ? 'Chỗ cũ của bạn không còn.' : 'Trận đã kết thúc trong lúc bạn mất kết nối.') + ' Vàng nhặt được đã cộng vào kho.'; } screen = 'net'; dirty = true; const R = Net.room, was = document.activeElement && ['nm', 'ma'].includes(document.activeElement.id);
    if (was) return setTimeout(lobby, 700); // đang gõ tên thì đừng vẽ lại
    const tr = R ? R.tr | 0 : 0, boss = R && R.you === tr; if (Net.dangCho()) return choLai(); if (Net.p2p && !R) return doors(); joining = false; const cuon = R && $('pk') ? $('ov').scrollTop : 0; // có người đổi tướng thì vẽ lại, giữ chỗ đang cuộn
    overlay('<h2>Chơi nhóm</h2>' + (note ? `<p class="got">${esc(note)}</p>` : '') + (R && Net.code ? `<p class="ma">Mã phòng <b>${esc(Net.code)}</b><button class="alt" id="chep">Chép link mời</button></p>` : '') + (R
      ? `<div class="mem">${R.members.map((_, i) => `<div class="who" style="border-color:${TEAM[i]}"><i style="background:${TEAM[i]}"></i>${Sim.isChar(R.chars[i]) ? mat(hinhT(R.chars[i], i === R.you && Array.isArray(R.bo) && R.bo[i]), 44) : ''}<span>${esc(R.members[i])}${i === R.you ? ' (bạn)' : ''}<br>${Array.isArray(R.dh) && R.dh[i] ? `<small class="dh">${esc(R.dh[i])}</small><br>` : ''}<small>${Sim.isChar(R.chars[i]) ? Sim.CHARS[R.chars[i]].name : ''}${i === tr ? ' · Chủ phòng' : ''}</small></span></div>`).join('')}${R.members.length < MAX_P ? `<div class="who empty">Còn ${MAX_P - R.members.length} chỗ trống</div>` : ''}</div>
        <div class="lab">Tướng của bạn</div><div id="pk">${picker()}</div>${duyenPhong(R.chars, Sim.isChar(R.chars[R.you]) ? R.chars[R.you] : save.char)}
        <div class="lab">${Sim.DIFFS[R.diff].name}</div><p>${R.playing ? 'Phòng đang đánh. Chọn tướng rồi vào luôn: bạn được nhận bù lượt thẻ và điểm tiềm năng cho kịp cả đội, vàng tính từ lúc vào.' : 'Chơi nhóm luôn đánh trận 5, vô hạn. Đang đánh vẫn có người vào thêm được bằng mã phòng.'}</p>
        ${R.diff === 4 && Sim.locSan(R.san).length ? `<p class="got">Chủ phòng truy nã ${Sim.locSan(R.san).map(ten).join(', ')}: ra lần lượt từ trùm thứ hai.</p>` : ''}${save.qn.length ? `<p class="got">Quân nhu của bạn cho trận này: ${save.qn.map(k => Sim.QN[k].name).join(', ')}</p>` : ''}<p style="margin-top:14px">Kinh nghiệm và vàng chia chung, bình máu hồi cho cả đội. Ai ngã, đồng đội đứng cạnh 3 giây là cứu được.</p>
        <div class="row stick">${R.playing ? '<button class="go" id="go">Vào trận luôn</button>' : boss ? '<button class="go" id="go">Bắt đầu</button>' : '<b>Chờ chủ phòng bắt đầu...</b>'}<button class="alt" id="shop">Cửa hàng ${money(save.gold)}</button><button class="alt" id="tbi">Trang bị</button><button class="alt" id="out">Rời phòng</button></div>`
      : `<p><label>Tên của bạn <input id="nm" maxlength="16" value="${esc(myName())}" placeholder="Người chơi"></label></p>
        <div class="rooms">${Net.rooms.map(r => `<button class="alt" data-id="${Number(r.id)}" ${r.n >= MAX_P ? 'disabled' : ''}>Phòng của ${esc(r.name)} · ${Number(r.n)}/${MAX_P}${r.playing ? ' · đang đánh, vào luôn được' : ''}</button>`).join('') || '<p>Chưa có phòng nào. Hãy tạo phòng rồi gọi bạn bè vào.</p>'}</div>
        <div class="row"><button class="go" id="go">Tạo phòng</button><button class="alt" id="out">Trang chính</button></div>`));
    $('ov').scrollTop = cuon; note = ''; $('out').onclick = leaveNet; if (R && Net.code) $('chep').onclick = async () => { const u = invite(); try { await navigator.clipboard.writeText(u); $('chep').textContent = 'Đã chép'; } catch (e) { prompt('Chép link này gửi cho bạn bè:', u); } };
    if (R) { bindPicker($('pk'), () => Net.send(hello())); $('shop').onclick = () => { choPhong = true; showShop(); }; $('tbi').onclick = () => { choPhong = true; showTB(); }; }
    if (!R) { $('nm').onchange = () => { try { localStorage.setItem('tst-name', $('nm').value.trim()); } catch (e) { /* không lưu được tên */ } Net.send(hello()); }; $('go').onclick = () => Net.send({ t: 'new' }); $('box').querySelectorAll('[data-id]').forEach(b => b.onclick = () => Net.send({ t: 'join', id: +b.dataset.id })); }
    else if (R.playing || boss) $('go').onclick = () => Net.send({ t: R.playing ? 'vao' : 'start' });
  }
  // mặt các tướng của một kỳ duyên, ai có trong chars thì sáng; loại tướng bất kỳ thì hiện người đang có, chỗ thiếu là ô dấu hỏi
  const matDuyen = (d, chars) => { const o = d.can ? 32 : 38, co = d.moi ? [...new Set(chars)].filter(Sim.isChar).slice(0, d.can) : d.t; return co.map(c => `<span class="${chars.includes(c) ? 'co' : ''}" title="${ten(c)}">${mat(c, o)}</span>`).join('') + (d.moi ? '<i class="hoi">?</i>'.repeat(d.can - co.length) : ''); };
  function duyenPhong(chars, minh) { // các bộ của tướng mình đang chọn, rồi tới bộ mà đồng đội đang có từ hai người. Có hai người là chia nội tại, đủ cả bộ thì thêm hợp kích
    const L = Sim.DUYEN.map(d => ({ d, ta: d.t.includes(minh), n: Sim.thieuDuyen(d, chars) })).map(x => Object.assign(x, { du: !x.n, chay: x.d.t.length - x.n > 1 })).filter(x => x.ta || x.chay).sort((a, b) => b.ta - a.ta || a.n - b.n), so = L.filter(x => x.chay).length; if (!L.length) return '';
    return `<div class="lab">Kỳ duyên${so ? ': đội đang có ' + so : ' của ' + ten(minh)}</div><div class="dph">${L.map(({ d, ta, du, chay }) => `<div class="dp nh${chay ? ' du' : ''}"><div class="dpm">${matDuyen(d, chars)}</div><div><b>${d.ten}</b>${`<p>${ta ? 'Đồng đội chia cho bạn:' : 'Chỉ chia cho tướng trong bộ:'}</p><ul class="cps">` + d.t.filter(c => c !== minh).map(c => `<li class="${chars.includes(c) ? '' : 'mo'}">${ten(c)}: ${Sim.chiaBuff(c, d.chia).ta}</li>`).join('') + '</ul>'}<p>Đủ năm người, đứng gần nhau: ${Sim.TEN_KIEU[d.kieu].toLowerCase()}</p><small>${du ? 'Đủ năm người, đã mở hợp kích' : (chay ? 'Đang chia nội tại. ' : '') + 'Cần thêm ' + d.t.filter(c => !chars.includes(c)).map(ten).join(', ') + (chay ? ' để mở hợp kích' : '')}</small></div></div>`).join('')}</div>`;
  }
  // sảnh của kiểu nối thẳng: tạo phòng lấy mã, hoặc nhập mã / mở link mời để vào
  let joining = false; const invite = () => location.origin + location.pathname + location.search + '#phong=' + Net.code, hashCode_ = () => Net.cleanCode((/^#phong=(\w+)$/.exec(location.hash) || [])[1] || '');
  function doors() {
    const code = hashCode_(); overlay(`<h2>Chơi nhóm</h2>${note ? `<p class="got">${esc(note)}</p>` : ''}<p><label>Tên của bạn <input id="nm" maxlength="16" value="${esc(myName())}" placeholder="Người chơi"></label></p>
      <p><label>Mã phòng <input id="ma" maxlength="8" size="8" value="${esc(code)}" autocomplete="off" autocapitalize="characters" placeholder="6 ký tự"></label></p>
      <div class="row"><button class="${code ? 'go' : 'alt'}" id="vao">Vào phòng</button><button class="${code ? 'alt' : 'go'}" id="go">Tạo phòng mới</button><button class="alt" id="out">Trang chính</button></div>
      <p style="margin-top:18px">Các máy nối thẳng với nhau nên có thể thấy địa chỉ mạng của nhau, chỉ chơi với người bạn biết. Đang đánh mà người tạo phòng thoát thì máy khác tự lên thay, trận vẫn tiếp tục.</p>`); note = '';
    const keep = () => { try { localStorage.setItem('tst-name', $('nm').value.trim()); } catch (e) { /* không lưu được tên */ } }, wait = t => { document.activeElement.blur(); joining = true; overlay(`<h2>Chơi nhóm</h2><p>${t}</p><button class="alt" id="out">Hủy</button>`); $('out').onclick = leaveNet; };
    const enter = () => { const c = Net.cleanCode($('ma').value); if (c.length !== 6) { note = 'Mã phòng có 6 ký tự.'; $('ma').blur(); return lobby(); } keep(); history.replaceState(null, '', '#phong=' + c); wait('Đang vào phòng ' + esc(c) + '...'); Net.join(hello(), c); };
    $('nm').onchange = keep; $('vao').onclick = enter; $('ma').onkeydown = e => { if (e.key === 'Enter') enter(); }; $('out').onclick = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); showMenu(); };
    $('go').onclick = () => { keep(); wait('Đang tạo phòng...'); Net.host(hello()); };
  }
  if (Net.p2p) addEventListener('hashchange', () => { if (hashCode_() && !Net.ws && (screen === 'menu' || screen === 'net')) openNet(); });
  Object.assign(Net.on_, {
    lobby, err: m => { note = m; joining = false; if (screen === 'net') lobby(); }, bye: (n, rot) => { banner(n + (rot ? ' mất kết nối, đang giữ chỗ' : ' đã rời trận')); }, them: n => banner(n + ' vào trận cùng đội!'), lai: n => { if (n !== Net.names[S.p.id]) banner(n + ' đã trở lại!'); },
    lenChu: () => { setTimeout(() => { if (S.net) banner('Bạn là chủ phòng mới, trận tiếp tục!'); }, 60); },
    chao: () => Net.send(hello()), thuc: () => { if (screen === 'noi' && $('go') && maNoi) choNoi(maNoi); }, // thuc: vừa mở lại trang mà lần nối trước đã hết giờ thì tự thử tiếp
    lost: (was, code, dut, ke, phong, em) => { if (em) return doiEm(code, ke); if (was && !dut) return choNoi(code, ke); if (phong) { Net.noiLai(hello(), code, phong); if (screen === 'net' || screen === 'wait') { screen = 'net'; choLai(); } return; } if (screen === 'net' || was || screen === 'wait' || choPhong) matHan(was, dut === 'thay' ? 'Trận này đã được mở ở một tab khác.' : dut ? 'Chủ phòng đã rời.' : (Net.p2p ? 'Chủ phòng đã rời' : 'Máy chủ đã tắt') + ' hoặc mạng bị ngắt.'); },
    hetNoi: (m, code, dut, phong) => { if (phong) { note = dut ? m : 'Chủ phòng chưa quay lại. Bấm Vào phòng để thử tiếp, hoặc tạo phòng mới.'; joining = false; if (screen === 'net') lobby(); return; } maNoi = code; if (!S.net) { Net.quen(); note = dut ? m : 'Không vào lại được trận cũ, có thể trận đã kết thúc. Bạn vẫn vào được bằng mã phòng nếu cả đội còn đánh.'; screen = 'net'; joining = false; return lobby(); } if (dut) return matHan(true, m); addEventListener('online', () => { if (screen === 'noi' && $('go') && !Net.conThu()) choNoi(code); }, { once: true }); overlay(`<h2>Chưa nối lại được</h2><p>${esc(m || 'Mạng chưa có lại, hoặc chủ phòng đã đóng trò chơi.')}</p><p>Chỗ của bạn được giữ tới hết trận.</p><div class="row"><button class="go" id="go">Thử lại</button><button class="alt" id="out">Trang chính</button></div>`); $('go').onclick = () => choNoi(code); $('out').onclick = boTran; },
    go: (s, qn, lai, em) => { em = em && emNoi; emNoi = 0; choPhong = false; const cu = S && S.net ? S.nhat : null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; } S = s; if (!em) { fx = []; nums = []; shake = 0; } gearKey = ''; tnKhoa = ''; screen = 'play'; closeOv(); if (document.activeElement) document.activeElement.blur(); if (!em) banner(lai ? 'Đã nối lại!' : 'Vào trận!'); emDung = 0; if (lai && cu) S.nhat = cu; S.tb = doMac(); dongBo(); dungQN(qn); },
    cards: m => { const k = JSON.stringify(m.ch) + m.level; S.han = m.left; if (screen === 'netpause' || !S.p.choices.length || (screen === 'cards' && lvKey === k)) return; lvKey = k; if (!m.box) arp('l', [523, 659, 784, 1047]); showCards(); },
    thieuThe: () => screen === 'play', cham: () => { if (screen === 'play') banner('Mạng chập chờn, đang chờ chủ phòng'); },
    resume: () => { if (screen === 'cards') { closeOv(); screen = 'play'; lvKey = ''; S.p.choices = []; } }, // hết giờ, máy chủ đã chọn giúp
    dung: m => { if (m.em && m.ai && performance.now() - (emDung = emDung || performance.now()) < 2500) return; if (!m.ai) emDung = 0; if (m.ai) { if (screen !== 'netpause') veDung(String(m.ai), m.mat, m.doi); } else if (screen === 'netpause') { closeOv(); screen = 'play'; banner(m.boi ? m.boi + ' cho trận chạy tiếp' : 'Trận tiếp tục!'); if (S.p.choices.length) showCards(); } },
    end: m => { S.gold = m.gold; S.bossGold = m.bossGold; S.bosses = m.bosses | 0; if (Sim.isChar(m.lord)) S.lord = m.lord; S.kills = m.kills; S.p.level = m.level; S.t = m.time; S.bossSpawned = m.boss; const soTK = (a, i) => Array.isArray(a) && a.length >= 5 + i ? a.slice(i, i + Sim.TEN_TK.length) /* chủ phòng bản cũ gửi ít số hơn vẫn nhận */.map(v => Math.max(0, Math.min(1e15, Math.round(Number(v)) || 0))) : null; S.ds = (Array.isArray(m.ds) ? m.ds.slice(0, 10) : []).map(a => [String(a[0]), Sim.isChar(a[1]) ? a[1] : 'quanvu', ...(soTK(a, 2) || [])]); S.ct = soTK(m.ct, 0); S.opened = m.opened; S.mode = m.win ? 'win' : 'dead'; const s = S; setTimeout(() => { if (S === s) showEnd(m.win); }, 900); },
  });
  let maNoi = ''; function choLai() { // rớt lúc ở phòng chờ: tự vào lại
    joining = true; overlay('<h2>Đang vào lại phòng...</h2><p>Mất liên lạc với chủ phòng, có thể một trong hai máy vừa chuyển sang ứng dụng khác. Chủ phòng mở lại trang trò chơi là bạn vào phòng ngay.</p><p id="dem" role="status"></p><button class="alt" id="out">Thôi, rời phòng</button>'); $('out').onclick = leaveNet;
    const d = $('dem'), dem = () => { if (!d.isConnected || !Net.dangCho()) return; d.textContent = 'Còn thử trong ' + Net.conThu() + ' giây'; setTimeout(dem, 500); }; dem();
  }
  // rớt mạng giữa trận: tự nối lại. Vàng chỉ cộng khi thôi hẳn, vì nối lại được thì cuối trận mới cộng
  // chủ phòng yếu chuyển trận sang máy khác: giữ nguyên màn hình, chỉ khi quá 4 giây chưa xong mới báo
  let emNoi = 0, emDung = 0; function doiEm(code, ke) { const ma = emNoi = performance.now(); Net.noiLai(hello(), code); setTimeout(() => { if (emNoi !== ma || Net.on) return; emNoi = 0; choNoi(code, ke, true); }, 4000); }
  function choNoi(code, ke, dang) { // dang: đang nối dở, chỉ hiện màn chờ
    screen = 'noi'; overlay('<h2>Đang nối lại...</h2><p>' + (ke ? 'Mất liên lạc với chủ phòng. Trận không dừng: máy của ' + esc(ke) + ' sẽ lên thay nếu chủ phòng không quay lại.' : 'Mạng bị ngắt giữa trận. Cấp, kỹ năng và chỗ của bạn vẫn được giữ, đồng đội vẫn đang đánh.') + '</p><p id="dem" role="status"></p><button class="alt" id="out">Bỏ trận, về trang chính</button>'); $('out').onclick = boTran; if (!dang) Net.noiLai(hello(), code);
    const dem = () => { const d = $('dem'); if (screen !== 'noi' || !d) return; d.textContent = 'Còn thử trong ' + Net.conThu() + ' giây'; setTimeout(dem, 500); }; dem();
  }
  function boTran() { bank(false); Net.roi(); showMenu(); }
  function matHan(was, vi) { choPhong = false; if (was) bank(false); overlay('<h2>Mất kết nối</h2><p>' + vi + (was ? ' Vàng nhặt được đã cộng vào kho.' : '') + '</p><button class="go" id="go">Trang chính</button>'); screen = 'end'; $('go').onclick = showMenu; }
  addEventListener('pagehide', () => { if (screen === 'noi') { bank(false); Net.roi(); } }); // đóng trang trong lúc chờ thì vẫn giữ được vàng
  let lvKey = '';
  let cardsAt = 0;
  // gợi ý công thức ghép ngay trên thẻ. co: thứ đang có (phát sáng, có dấu tích hoặc cấp hiện tại); bản ghép ra (kq) để màu thường, đủ đồ thì nhấp nháy; còn lại tối đi
  const o_ = (k, ten, co, evo, nhan) => `<span class="${co === true ? 'co' : co || 'ko'}" data-tt="${k}${evo > 1 ? '!' : evo ? '*' : ''}">${ico(k, 44, evo)}${nhan || co === true ? `<em class="${nhan ? 'do' : ''}">${nhan || '✓'}</em>` : ''}<small>${ten}</small></span>`;
  // một công thức: [kỹ năng] + [bổ trợ] = [bản tiến hóa]
  const duocChia = () => Sim.nhanDuyen(S.p.char, S.players.map(q => q.char)); // nội tại đồng đội chia cho mình, tính từ danh sách tướng nên máy khách cũng có
  const capGhep = k => Sim.CHARS[S.p.char].early || (!Object.values(S.weapons).some(w => w.evo) && duocChia().some(n => n.b.ghepSom)) ? 5 : 6; // Hoàng Nguyệt Anh ghép sớm
  function cong(k) { const E = Sim.EVOS[k], w = S.weapons[k], c = capGhep(k), t = !!S.passives[E.need], du = w && (w.evo || w.lv >= c); return `<div class="ct ${w && w.evo ? 'xong' : ''}">${o_(k, Sim.WEAPONS[k].name + ' cấp\u00a0' + c, !!w, 0, w && !du ? w.lv + '/' + c : '')}<b>+</b>${o_(E.need, Sim.PASSIVES[E.need].name, t)}<b>=</b>${o_(k, E.name, w && w.evo ? true : du && t ? 'kq du' : 'kq', 1)}</div>`; }
  // công thức lên Tối thượng: [bản tiến hóa] + hai chỉ số = [bản Tối thượng]; gon: bỏ ô đầu
  function congTT(k, gon) { const w = S.p.char === Sim.WEAPONS[k].own ? S.weapons[k] : null, C = Object.entries(Sim.TT[k].can), co = a => w ? S.p.tn[a] : 0; return `<div class="ct ctt">${gon ? '' : o_(k, Sim.EVOS[k].name, !!(w && w.evo), 1) + '<b>+</b>'}${C.map(([a, v]) => o_(a, Sim.CHISO[a].name + ' ' + v, co(a) >= v, 0, co(a) && co(a) < v ? co(a) + '/' + v : '')).join('<b>+</b>')}<b>=</b>${o_(k, Sim.TT[k].name, w && w.tt ? true : w && w.evo && C.every(([a, v]) => co(a) >= v) ? 'kq du' : 'kq', 2)}</div>`; }
  function hint(c) {
    if (c.kind === 'tt') return congTT(c.k, true); if (c.kind === 'w' || c.kind === 'evo') return cong(c.k); if (c.kind !== 'p') return '';
    const L = Object.keys(Sim.EVOS).filter(k => Sim.EVOS[k].need === c.k && !(S.weapons[k] && S.weapons[k].evo)).sort((a, b) => !!S.weapons[b] - !!S.weapons[a]); return L.slice(0, S.weapons[L[0]] ? Math.max(1, L.filter(k => S.weapons[k]).length) : 1).slice(0, 2).map(cong).join('');
  }
  function bangGhep(ve) { // bảng tra mọi công thức; ve = hàm quay lại
    if (screen === 'menu') S = Sim.create(1, { diff: save.diff, char: save.char }); const own = Object.keys(S.weapons), char = S.p.char, phe = Sim.CHARS[char].side;
    const rieng = c => `<div class="ct2"><p>${mat(c, 34)}<b>${Sim.CHARS[c].name}</b><small>${Sim.WEAPONS[Sim.CHARS[c].w].loai === 'suc' ? 'Ngoại' : 'Nội'} công</small></p>${cong(Sim.CHARS[c].w)}${congTT(Sim.CHARS[c].w)}</div>`, L = Sim.DUYEN.slice().sort((a, b) => b.t.includes(char) - a.t.includes(char));
    overlay('<h2>Bảng ghép kỹ năng</h2><p>Trong trận, bạn nhặt được tuyệt kỹ của mọi tướng. Kỹ năng đủ cấp, có thêm thẻ bổ trợ thì thẻ tiến hóa sẽ hiện ra. Mang tối đa ' + Sim.MAX_O + ' ô (trận 5: mỗi trùm hạ được cho thêm 1 ô), ghép xong hai thẻ chỉ còn chiếm một ô, thẻ bổ trợ vẫn nâng tiếp được. Rương cho nhiều cấp hơn thẻ cần thì cấp dư tự chuyển sang món khác bạn đang có. Ô viền vàng là thứ bạn đang có.</p><p>Mỗi lần lên cấp được ' + Sim.DIEM + ' điểm tiềm năng. Tuyệt kỹ của chính tướng mình, đã tiến hóa và đủ hai chỉ số, thì lên bậc <b>Tối thượng</b>.</p><h3>' + (own.length > 1 ? 'Kỹ năng bạn đang có' : 'Tướng của bạn') + '</h3><div class="ghep">' + own.map(k => rieng(Sim.WEAPONS[k].own)).join('') + '</div><h3>Tuyệt kỹ của 48 tướng, tướng nào cũng nhặt được</h3><div class="opts phe" id="ghepPhe">' + Object.entries(Sim.SIDES).map(([k, n]) => `<button class="opt" data-g="${k}" aria-pressed="${k === phe}"><b>${n}</b></button>`).join('') + '</div><div id="ghepTuong">' + Object.keys(Sim.SIDES).map(p => `<div class="ghep" data-gp="${p}" ${p === phe ? '' : 'hidden'}>${Object.keys(Sim.CHARS).filter(c => Sim.CHARS[c].side === p).map(rieng).join('')}</div>`).join('') + '</div><h3>' + Sim.DUYEN.length + ' kỳ duyên khi chơi nhóm</h3><p>Đội có từ hai tướng cùng bộ thì mỗi người nhận 25% nội tại của từng đồng đội trong bộ đó, suốt trận. Đủ cả năm tướng thì có thêm hợp kích, tự nổ ra khi đứng gần nhau giữa đám quân địch.</p><div class="ghep kd">' + L.map(d => `<div class="ct2 ${d.t.includes(char) ? 'minh' : ''}${d.can ? ' nh' : ''}"><p>${d.can ? '' : d.t.map(c => mat(c, 34)).join('')}<b>${d.ten}</b>${save.duyen.includes(d.k) ? '<small>Đã gặp</small>' : ''}</p>${d.can ? `<div class="dpm">${matDuyen(d, d.moi ? [] : d.t)}</div>` : ''}<span>${d.moi ? `${d.can} tướng bất kỳ, khác nhau` : d.nam ? '' : d.can ? `Ít nhất ${d.can} trong ${d.t.length} tướng: ${d.t.map(ten).join(', ')}` : d.t.map(ten).join(' + ')}${d.chi ? '<br><em>Mỗi người:</em> ' + d.chi : ''}${d.chia ? `${d.nam ? '' : '<br>'}<em>Chia ${d.chia * 100}% nội tại:</em><ul class="cps">${d.t.map(c => `<li><b>${ten(c)}:</b> ${Sim.chiaBuff(c, d.chia).ta}</li>`).join('')}</ul>` : '<br>'}<em>${d.nam ? 'Đủ năm: h' : 'H'}ợp kích:</em> ${Sim.TEN_KIEU[d.kieu]}</span></div>`).join('') + '</div><div class="row stick"><button class="go" id="go">Quay lại</button></div>'); $('go').onclick = ve; $('go').focus({ preventScroll: true });
    $('ghepPhe').querySelectorAll('button').forEach(b => b.onclick = () => { $('ghepPhe').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('ghepTuong').querySelectorAll('.ghep').forEach(d => d.hidden = d.dataset.gp !== b.dataset.g); });
  }
  // ---- điểm tiềm năng: hàng bốn nút trên thẻ lên cấp, nút đang sáng được cộng khi chọn thẻ ----
  let tnChon = '', tnKhoa = '';
  // dòng dưới hàng điểm: cộng để làm gì. Thứ đã đủ có dấu tích
  function loiTN() {
    const k = Sim.rieng(S.p), w = S.weapons[k], T = Sim.TT[k]; if (!w) return ''; if (w.tt) return '<span>Càng về cuối địch đánh càng đau: cộng <b class="roi">Sinh khí</b> để trụ lâu hơn</span>'; const L = Object.entries(T.can).map(([a, v]) => [Sim.CHISO[a].name + ' ' + v, S.p.tn[a] >= v]); L.push(['bản tiến hóa', !!w.evo]);
    const c = L.map(([t, r]) => `<b class="${r ? 'roi' : ''}">${t}${r ? ' ✓' : ''}</b>`); return `<span>★ Đủ ${c[0]}, ${c[1]} và ${c[2]} thì mở chiêu Tối thượng <b class="tthg">${T.name}</b></span>`;
  }
  const TNN = { suc: 'Chiêu ngoại công +3%', noi: 'Chiêu nội công +3%', than: 'Chạy nhanh, né, chí mạng', sinh: 'Thêm máu và hồi máu' };
  function hangTN() {
    const C = Sim.TT[Sim.rieng(S.p)].can, kh = Object.values(S.p.tn).join(); if (kh !== tnKhoa) { tnKhoa = kh; tnChon = Sim.goiY(S.p); }
    return `<div class="tn ${save.biet ? '' : 'moi'}" id="tn" role="group" aria-label="Cộng ${Sim.DIEM} điểm tiềm năng vào">` + Object.entries(Sim.CHISO).map(([a, d]) => { const v = S.p.tn[a], c = C[a]; return `<button data-a="${a}" aria-pressed="${a === tnChon}" class="${c ? v >= c ? 'can du' : 'can' : ''}" style="--p:${c ? Math.min(100, v / c * 100) : 0}%">${ico(a, 34)}<span>${d.name}</span><em>+${Sim.DIEM}</em><b>${v}<i> → ${v + Sim.DIEM}</i></b>${c ? `<small>★ ${v >= c ? 'đủ' : 'cần'} ${c}</small>` : ''}<u>${TNN[a]}</u></button>`; }).join('') + `</div><p class="tnm" id="tnm">${loiTN()}</p>`;
  }
  function doiTN(a) { if (!$('tn') || !Sim.CHISO[a]) return; tnChon = a; if (!save.biet) { save.biet = 1; store(); $('tn').classList.remove('moi'); } $('tn').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a)); }
  const pt = v => String(Math.round(v * 1000) / 10).replace('.', ',') + '%', dangTN = { suc: v => 'Chiêu ngoại công +' + pt(v * Sim.CHISO.suc.v), noi: v => 'Chiêu nội công +' + pt(v * Sim.CHISO.noi.v), than: v => `Tốc độ +${pt(v * Sim.CHISO.than.chay)}, né +${pt(v * Sim.CHISO.than.ne)}, chí mạng +${pt(v * Sim.CHISO.than.chi)}`, sinh: v => `Máu gốc +${String(Math.round(v * Sim.CHISO.sinh.mau * 10) / 10).replace('.', ',')}%, hồi +${String(Math.round(v * Sim.CHISO.sinh.hoi * 100) / 100).replace('.', ',')}% mỗi giây` };
  function bangTN() { // màn dừng: đang có bao nhiêu điểm, được gì, còn thiếu gì
    const k = Sim.rieng(S.p), C = Sim.TT[k].can; return `<div class="tnb">${Object.entries(Sim.CHISO).map(([a, d]) => `<div>${ico(a, 40)}<span><b>${d.name} ${S.p.tn[a]}${C[a] ? ` <small>★ ${S.p.tn[a] >= C[a] ? 'đủ' : 'cần'} ${C[a]}</small>` : ''}</b>${dangTN[a](S.p.tn[a])}</span></div>`).join('')}</div>${congTT(k)}<p class="tnm">${S.weapons[k] && S.weapons[k].tt ? 'Đã lên Tối thượng: ' + Sim.TT[k].desc : loiTN()}</p>`;
  }
  const loiDu = c => { const d = Sim.capDu(S.p, c), n = d.nang.reduce((t, m) => t + m.lv - m.from, 0) + Math.round(d.hoi / Sim.DU); if (!n) return ''; const L = d.nang.map(m => (m.kind === 'w' ? Sim.WEAPONS : Sim.PASSIVES)[m.k].name + ' +' + (m.lv - m.from)); if (d.hoi) L.push('hồi ' + pt(d.hoi) + ' máu'); return `<span class="capdu">Dư ${n} cấp: ${L.join(', ')}</span>`; }; // rương: cấp thẻ này dùng không hết sẽ đi đâu
  const chiTN = () => S.p.choices.length > 0 && S.p.choices[0].kind === 'tn', HAN_TN = 10; // mọi kỹ năng đã tối đa: lên cấp chỉ còn chọn chỉ số, chạm một lần là xong. HAN_TN: chơi đơn chờ bấy nhiêu giây rồi tự cộng, để treo máy được
  function showTN() {
    overlay(`<h2>Lên cấp ${S.p.level}: cộng ${Sim.DIEM} điểm vào đâu?</h2><p class="tnh">Mọi kỹ năng đã tối đa. Chạm một chỉ số để cộng rồi đánh tiếp.</p>` + hangTN() + `<p class="cho">Mỗi lần như vậy còn được thêm 3% sát thương và hồi ${pt(Sim.DU)} máu. Quá ${S.net ? S.han | 0 : HAN_TN} giây không chọn thì tự cộng vào ${Sim.CHISO[Sim.goiY(S.p)].name}.</p><p class="phim">Bấm phím 1 đến 4 để chọn</p>`);
    $('tn').classList.add('mot'); $('tn').querySelectorAll('button').forEach(b => b.onclick = () => chonTN(b.dataset.a));
  }
  function chonTN(a) { if (performance.now() - cardsAt < 250) return; doiTN(a); pick(0); }
  function showCards() {
    screen = 'cards'; cardsAt = performance.now(); if (chiTN()) return showTN();
    const bx = S.p.box | 0; overlay((bx ? `<div class="chest b${bx}">${ico('box' + bx, 92)}</div><h2>${Sim.BOXES[bx].name}! Mỗi thẻ cộng ${bx > 1 ? 'tới ' : ''}${Sim.BOXES[bx].add} cấp</h2>` : '<h2>Lên cấp ' + S.p.level + '<span class="dai">: bấm +' + Sim.DIEM + ' để cộng điểm, rồi chọn 1 thẻ</span><span class="gon">. Bấm +' + Sim.DIEM + ', rồi chọn thẻ</span></h2>' + hangTN()) + `<div class="cards ${S.choices.length > 3 ? 'c4' : ''}">` + S.choices.map((c, i) => {
      const evo = c.kind === 'tt' ? 2 : c.kind === 'evo' ? 1 : 0, d = evo > 1 ? Sim.TT[c.k] : evo ? Sim.EVOS[c.k] : c.kind === 'w' ? Sim.WEAPONS[c.k] : c.kind === 'p' ? Sim.PASSIVES[c.k] : { name: 'Nghỉ chân', desc: 'Hồi ' + pt(Sim.NGHI) + ' máu tối đa' };
      return `<button class="card ${evo ? (evo > 1 ? 'cevo ctth' : 'cevo') : 'k' + c.kind}${c.from ? ' dang' : ''}" data-i="${i}" style="--i:${i}"><span class="dia" ${c.kind === 'heal' ? '' : `data-tt="${c.k}${['', '*', '!'][evo]}"`}>${ico(c.k, 96, evo)}</span><b>${d.name}</b><small>${evo ? (evo > 1 ? 'TỐI THƯỢNG' : 'TIẾN HÓA') : !c.lv ? 'Dùng ngay' : c.from ? 'Cấp ' + c.from + ' lên ' + c.lv : (c.lv > 1 ? 'Mới, cấp ' + c.lv : 'Mới') + (c.kind === 'w' && d.own !== S.p.char ? ' · ' + ten(d.own) : '')}</small><span>${c.kind === 'w' ? d.desc[c.from ? c.lv - 1 : 0] : d.desc + (c.kind === 'p' ? (d.desc.endsWith('mỗi cấp') ? '' : ' mỗi cấp') + `. <em class="tong">${c.from ? 'Đang ' + Sim.tongBT(c.k, c.from) + ', lên ' : 'Cấp ' + c.lv + ': '}${Sim.tongBT(c.k, c.lv)}</em>` : '')}${c.kind === 'evo' ? (Sim.merged(S.p, Sim.EVOS[c.k].need) ? '' : '. Hai thẻ nhập làm một, trống thêm 1 ô. ' + Sim.PASSIVES[Sim.EVOS[c.k].need].name + ' đang cấp ' + S.passives[Sim.EVOS[c.k].need] + ', vẫn nâng tiếp được') : ''}${loiDu(c)}</span>${hint(c)}</button>`;
    }).join('') + `</div><p class="odung">Kỹ năng: <b>${demO()}</b>${VH(S.diff) ? ', mỗi trùm hạ được cho thêm 1 ô' : Sim.slots(S.p) >= Sim.MAX_O ? ', ghép hai thẻ để trống thêm ô' : ''}</p>` + '<p class="phim">Bấm phím 1' + (S.choices.length > 1 ? ' đến ' + S.choices.length : '') + ' hoặc chạm vào thẻ' + (bx ? '' : ', phím 5 đến 8 để đổi chỉ số') + '</p>' + (S.net ? `<p class="cho">Trận không chờ: chọn xong là đánh tiếp ngay. Đang chọn thì bạn không bị thương, quá ${S.han | 0} giây máy chọn giúp.</p>` : '') + (S.rerolls > 0 ? `<button class="alt" id="re">${ico('doi', 30)} <span>Đổi thẻ (còn ${S.rerolls}<span class="phim">, phím R</span>)</span></button>` : ''));
    if (S.rerolls > 0) $('re').onclick = reroll;
    $('box').querySelectorAll('.card').forEach(b => b.onclick = () => pick(+b.dataset.i)); $('box').querySelectorAll('.tn button').forEach(b => b.onclick = () => doiTN(b.dataset.a));
  }
  function reroll() { if (screen !== 'cards' || chiTN() || performance.now() - cardsAt < 250 || S.rerolls <= 0) return; if (S.net) Net.send({ t: 're' }); else if (Sim.reroll(S)) drain(); }
  function pick(i) { if (performance.now() - cardsAt < 250 || !S.choices[i]) return;
    const a = S.p.box ? undefined : tnChon; if (S.net) { Net.send({ t: 'pick', i, a }); S.p.choices = []; closeOv(); screen = 'play'; lvKey = ''; return; }
    closeOv(); screen = 'play'; Sim.choose(S, i, 0, a); drain(); }
  const oNhat = L => L.length ? `<div class="nhat">${L.map(r => `<div class="b-${lop(TB.MON[r.ma])}">${ico(r.ma, 52)}<span><b>${r.ten}${r.lv ? ' +' + r.lv : ''}</b><small>${r.vang ? 'Đã +5, đổi ' + r.vang + ' vàng' : r.thiet ? 'Trùng món, đổi ' + r.thiet + ' Huyền Thiết' : r.mac ? 'Mới, đã mặc' : r.moi ? 'Mới, cất trong kho' : 'Rèn thêm một bậc'}</small></span></div>`).join('')}</div>` : '';
  const soCS = (v, k) => { const x = k ? Math.round(v * 1000) / 10 : Math.round(v * 100) / 100; return (k === 1 && x > 0 ? '+' : '') + x.toLocaleString('vi-VN') + (k ? '%' : ''); };
  function bangTuong() { // màn dừng: tướng của mình, đồ đang mặc, mọi chỉ số đang có
    const p = S.p, C = Sim.CHARS[p.char], tb = TB.doc(S.tb);
    return `<div class="tuong"><div class="ai">${mat(hinhT(p.char, p.bo), 62)}<div><b>${C.name}</b> · ${tenHanh(Sim.hanhCua(p.char))} · Cấp ${S.p.level} · Máu ${Math.min(Math.ceil(p.hp), Math.round(p.maxHp))}/${Math.round(p.maxHp)}${p.hm ? Sim.GOI.s[2] : ''}<br><span>${C.buff}: ${C.desc}</span>${p.ngua ? `<br><span>Cưỡi ${Sim.NGUA[p.ngua].name}: ${Sim.NGUA[p.ngua].desc}</span>` : ''}${duocChia().map(n => `<br><span>${ten(n.tu)} chia cho bạn: ${n.ta}</span>`).join('')}</div></div>
      <div class="cs">${Sim.chiSo(p).map(([t, v, k]) => `<span>${t}<b>${soCS(v, k)}</b></span>`).join('')}</div>
      <div class="mac">${O_TB.map(o => { const q = tb.find(([m]) => m.o === o); return q ? `<span class="b-${lop(q[0])}" title="${TB.dong(q[0], q[1], p.char).join(', ')}">${ico(q[0].ma, 34)}<i>${tenMon(q[0])}${q[1] ? ' +' + q[1] : ''}</i></span>` : `<span class="ko">${TB.O[o]}: trống</span>`; }).join('')}</div>${Object.entries(Sim.boDo(tb)).filter(([, n]) => n > 1).map(([s, n]) => dongBoDo(s, n)).join('')}${Sim.boHon(tb) ? dongBoHon(tb) : ''}${Sim.boRieng(tb, p.char) > 1 ? dongBoRieng(p.char, Sim.boRieng(tb, p.char), true) : ''}</div>`;
  }
  const btNhap = () => { const L = Object.entries(S.passives).filter(([a]) => Sim.merged(S.p, a)); return L.length ? `<p class="odem">Bổ trợ đã nhập, không chiếm ô:</p><div class="khay">${L.map(([a, l]) => chip(a, l, 'bt').replace('data-k=', 'data-tt=')).join('')}</div>` : ''; };
  const bangDo = () => bangTuong() + `<div class="khay">${cacO().replace(/<div class="chip ([^"]*)" data-k="([^"]*)"/g, (_, c, k) => `<div class="chip ${c}" data-tt="${k}${c.includes('tthg') ? '!' : c.includes('sao') ? '*' : ''}"`)}</div><p class="odem">Kỹ năng: <b>${demO()}</b></p>` + btNhap() + ((S.nhat || []).length ? `<p class="odem">Trang bị nhặt được trận này: <b>${S.nhat.length} món</b></p>${oNhat(S.nhat.slice(-20).reverse())}` : `<p class="odem">Chưa nhặt được trang bị. Hạ trùm được một món.</p>`); // màn dừng: các ô kỹ năng và đồ đã nhặt, món mới nhất đứng đầu
  function bangTK() { // cuối trận: so thống kê từng người, số cao nhất mỗi cột sáng lên
    const L = S.net ? S.ds || [] : [[myName() || 'Bạn', S.p.char, ...Sim.tkDay(S.p.tk)]]; if (!L.length) return ''; const T = Sim.TEN_TK.slice(0, S.net && L.length > 1 ? 7 : 6), /* một mình thì không có ai để cứu */ max = T.map((_, i) => Math.max(...L.map(a => a[i + 2] || 0)));
    return `<table class="tk" style="--n:${T.length}"><caption>Thống kê trận</caption><thead><tr><th></th>${T.map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${L.map((a, j) => [a, j]).sort((x, y) => y[0][2] - x[0][2]).map(([a, j]) => `<tr${S.net && j === S.p.id ? ' class="toi"' : ''}><th scope="row">${mat(a[1], 26)}<span title="${esc(a[0])}">${esc(a[0])}</span></th>${T.map((_, i) => a[i + 2] || 0).map((v, i) => `<td${L.length > 1 && i !== 4 && v && v === max[i] ? ' class="nhat1"' : ''}>${Sim.soGon(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function showEnd(win) {
    const b = bank(win), lord = ten(S.lord), vh = VH(S.diff) && S.bosses > 0, op = S.opened || []; screen = 'end'; xemBanMoi(); let best = 0; try { best = +localStorage.getItem(BEST) || 0; if (S.kills > best) localStorage.setItem(BEST, S.kills); } catch (e) { /* trình duyệt chặn lưu */ }
    overlay(`<div class="khung ket ${win || vh ? 'thang' : 'thua'}"><div class="kdau"><span class="vien">${mat(hinhT(S.p.char, S.p.bo), 96)}</span><div><h1>${win ? 'Đại thắng!' : vh ? 'Trụ được ' + fmt(S.t) : 'Tướng đã ngã'}</h1>${b.xaMoi ? '<p class="got">Kỷ lục mới!</p>' : ''}<p>${vh ? 'Trận ' + (S.diff + 1) + ': ' + Sim.DIFFS[S.diff].name : win ? 'Bạn đã hạ ' + lord + '.' : S.bossSpawned ? lord + ' vẫn còn đứng đó.' : 'Còn ' + fmt(Sim.BOSS_TIME - S.t) + ' nữa là gặp ' + lord + '.'}</p></div></div>
      <div class="so"><div>${vh ? `<b>${S.bosses}</b><small>Trùm đã hạ</small>` : `<b>${fmt(S.t)}</b><small>Thời gian</small>`}</div><div><b>${S.p.level}</b><small>Cấp</small></div><div><b>${S.kills}</b><small>Quân đã hạ${best && S.kills > best ? '<br>Kỷ lục mới' : best ? '<br>Kỷ lục ' + best : ''}</small></div><div><b>${(op[1] | 0) + (op[2] | 0) + (op[3] | 0)}</b><small>Rương đã mở</small></div></div>${bangTK()}
      <div class="thuong"><div>${ico('coin', 40)}<span><b>+${b.got.toLocaleString('vi-VN')} vàng</b><small>${(win || vh) && Math.min(b.got, S.bossGold) > 0 ? 'Có ' + Math.min(b.got, S.bossGold).toLocaleString('vi-VN') + ' thưởng hạ trùm. ' : ''}Tổng ${save.gold.toLocaleString('vi-VN')}</small></span></div>${S.thiet ? `<div>${ico('thiet', 40)}<span><b>+${S.thiet} Huyền Thiết</b><small>Tổng ${save.thiet.toLocaleString('vi-VN')}</small></span></div>` : ''}</div>${S.p.hm ? '<p class="got">' + Sim.GOI.s[3] + '</p>' : ''}${oNhat((S.nhat || []).slice(-6))}${XH && VH(S.diff) ? `<p class="got" id="xhd">${XH.coTen() ? '' : 'Bấm Bảng xếp hạng để ghi tên bạn.'}</p>` : ''}${b.hp ? '<p class="got" id="hpK">Đang góp điểm cho phe...</p>' : ''}${thanCuoi()}${b.first ? `<p class="got">Thử sức tiếp: trận ${S.diff + 2}, ${Sim.DIFFS[S.diff + 1].name}</p>` : ''}<div class="row"><button class="go" id="go">${b.first ? 'Đánh trận ' + (S.diff + 2) : 'Chơi ván mới'}</button><button class="alt" id="shop">Cửa hàng</button><button class="alt" id="tbi">Trang bị</button>${XH && VH(S.diff) ? '<button class="alt" id="bxe">Bảng xếp hạng</button>' : ''}<button class="alt" id="home">Trang chính</button></div></div>`);
    if ($('bxe')) $('bxe').onclick = () => XH.mo(() => showEnd(win)); if (b.xh) b.xh.then(n => { if (n && $('xhd')) $('xhd').textContent = n > 0 ? 'Đã ghi lên bảng xếp hạng.' : 'Chưa ghi được lên bảng xếp hạng, lần sau sẽ tự gửi lại.'; });
    if (b.hp) b.hp.then(g => { if ($('hpK')) $('hpK').textContent = g ? HP.loiKq(g) : HP.loi(); });
    $('go').onclick = start; $('shop').onclick = showShop; $('tbi').onclick = () => showTB(); $('home').onclick = () => { Net.close(); showMenu(); }; $('go').focus();
    if (S.net) { $('go').textContent = 'Về phòng'; $('go').onclick = () => { screen = 'net'; if (Net.dangCho()) lobby(); else if (Net.ws) { Net.send(hello()); lobby(); } else showMenu(); }; $('shop').hidden = $('tbi').hidden = true; }
  }
  function veDung(ai, mat, doi) { // chơi nhóm đang tạm dừng
    screen = 'netpause'; overlay('<h2>' + (doi ? 'Đã đổi chủ phòng</h2><p>Đang chờ đồng đội nối lại, tối đa 12 giây. Đủ người là tự chạy tiếp. ' : esc(ai) + (mat ? ' mất kết nối</h2><p>Cả đội chờ tối đa một phút để người này quay lại. Bấm chơi tiếp thì không chờ nữa, mà mọi người khác đều đã ngã nên trận sẽ kết thúc. ' : ' đã tạm dừng trận</h2><p>Cả đội cùng dừng. Ai bấm chơi tiếp cũng được. ')) + (Net.p2p && Net.room && Net.room.you === 0 && Net.room.members.length > 1 ? 'Bạn là chủ phòng, rời trận thì máy khác tự lên thay, đồng đội vẫn đánh tiếp. ' : '') + 'Rời trận vẫn giữ ' + money(vangMinh()) + ' của đội lúc này.</p>' + bangDo() + bangTN() + '<div class="row dung"><button class="go" id="go">Chơi tiếp</button><button class="alt" id="ghep">Bảng ghép</button><button class="alt" id="quit">Rời trận</button></div>');
    $('go').onclick = pause; $('ghep').onclick = () => bangGhep(() => veDung(ai, mat, doi)); $('quit').onclick = boTran; $('go').focus({ preventScroll: true });
  }
  function pause() {
    if (S.net) { if (['play', 'cards', 'netpause'].includes(screen)) Net.send({ t: 'dung', d: screen !== 'netpause' }); return; } // chơi nhóm: dừng và chạy tiếp cho cả đội, máy chủ báo lại thì mới đổi màn hình
    if (screen === 'pause') { closeOv(); screen = 'play'; return; } if (screen !== 'play' || S.mode !== 'play') return;
    screen = 'pause'; overlay('<h2>Đang dừng</h2><p>Trận này đã nhặt được ' + money(vangMinh()) + ', bỏ trận vẫn giữ.</p>' + bangDo() + bangTN() + '<div class="row dung"><button class="go" id="go">Chơi tiếp</button><button class="alt" id="ghep">Bảng ghép</button><button class="alt" id="quit">Bỏ trận</button></div>'); $('ghep').onclick = () => bangGhep(() => { screen = 'play'; pause(); }); $('quit').onclick = () => { bank(false); showMenu(); }; $('go').onclick = pause; $('go').focus({ preventScroll: true });
  }
  // ---- nhạc nền: nhac/menu, tran, trum. Máy mở được Opus thì tải .ogg cho nhẹ, không thì dùng .mp3; thiếu file nào thì im lặng bài đó ----
  const tracks = {}; let touched = false;
  for (const n of ['menu', 'tran', 'trum']) { const a = tracks[n] = new Audio(); a.loop = true; a.preload = 'none'; a.volume = 0; const nhe = !!a.canPlayType('audio/ogg; codecs=opus'); a.onerror = () => { if (a.src.endsWith('.ogg')) { a.src = 'nhac/' + n + '.mp3'; a.wait = false; } else a.bad = true; }; a.src = 'nhac/' + n + (nhe ? '.ogg' : '.mp3'); }
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { touched = true; }); // trình duyệt chỉ cho phát sau khi người dùng bấm
  function music(dt) {
    if (!touched) return; const fight = ['play', 'cards', 'pause', 'netpause', 'wait', 'noi'].includes(screen), want = fight ? (S.boss && !S.boss.dead && !tracks.trum.bad ? 'trum' : 'tran') : 'menu';
    for (const n in tracks) { const a = tracks[n]; if (a.bad) continue; const goal = n === want && !muted && !document.hidden ? (screen === 'play' || !fight ? 0.4 : 0.18) : 0;
      if (goal && a.paused && !a.wait) { a.wait = true; if (a.volume === 0 && n !== 'menu') a.currentTime = 0; a.play().catch(() => {}).finally(() => { a.wait = false; }); }
      a.volume = Math.max(0, Math.min(1, goal > a.volume ? Math.min(goal, a.volume + dt * 0.6) : Math.max(goal, a.volume - dt * 0.6))); if (!goal && a.volume === 0 && !a.paused) a.pause(); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) for (const n in tracks) tracks[n].pause(); });
  function hienTieng() { const n = muted ? 'Bật tiếng' : 'Tắt tiếng'; $('mute').lastElementChild.textContent = n; for (const b of [$('mute'), $('am'), $('amm')]) if (b) { b.setAttribute('aria-label', n); b.title = n; b.classList.toggle('tat', muted); } }
  function mute() { muted = !muted; try { localStorage.setItem('tst-tat', muted ? '1' : '0'); } catch (e) { /* không lưu được thì lần sau bật lại */ } hienTieng(); $('mute').blur(); }

  // ---- điều khiển ----
  const keys = new Set(); let joy = null;
  // Cần điều khiển: nhớ mọi ngón đang chạm (ngon), joy là ngón đang lái. Chạm thêm ngón, tì lòng bàn tay, hay bảng thẻ hiện lên giữa chừng thì ngón còn giữ vẫn lái tiếp, không phải nhấc ra chạm lại
  const ngon = new Map(), boNgon = () => { ngon.clear(); joy = null; }, manh = j => Math.hypot(j.dx, j.dy) > 0.2;
  const datNgon = e => { const j = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; ngon.set(j.id, j); return j; };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (/^(Arrow|Space)/.test(e.code) && screen === 'play') e.preventDefault(); keys.add(e.code);
    if (e.repeat) return;
    if (screen === 'cards' && chiTN()) { if (/^(Digit|Numpad)[1-8]$/.test(e.code)) chonTN(Object.keys(Sim.CHISO)[(+e.code.slice(-1) - 1) % 4]); } else if (screen === 'cards' && /^(Digit|Numpad)[1-4]$/.test(e.code)) pick(+e.code.slice(-1) - 1); if (screen === 'cards' && !chiTN() && /^(Digit|Numpad)[5-8]$/.test(e.code)) doiTN(Object.keys(Sim.CHISO)[+e.code.slice(-1) - 5]);
    if (screen === 'cards' && e.code === 'KeyR') reroll();
    if (e.code === 'Escape' && screen === 'shop') return showMenu();
    if (e.code === 'Escape' && screen === 'net') return leaveNet();
    if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code === 'KeyM') mute(); if (e.code === 'KeyC' && screen === 'play') xemCS(!moCS);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); boNgon(); if (screen === 'play' && !S.net) pause(); });
  cv.addEventListener('pointerdown', e => { if (e.isPrimary) boNgon(); /* ngón đầu tiên: ngón cũ nào còn sót là do trình duyệt quên báo nhấc */ const j = datNgon(e); if (!joy) joy = j; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ngón vừa nhấc */ } });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) return; const j = ngon.get(e.pointerId) || datNgon(e), x = (e.clientX - j.x) / 52, y = (e.clientY - j.y) / 52, l = Math.max(1, Math.hypot(x, y)); j.dx = x / l; j.dy = y / l; if (joy && joy !== j && !manh(joy) && manh(j)) joy = j; }); // ngón đang lái nằm im mà ngón khác kéo thì ngón kéo được lái
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { ngon.delete(e.pointerId); if (joy && joy.id === e.pointerId) joy = null; });
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { if (!e.touches.length) boNgon(); }, { passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) boNgon(); });
  cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault()); // giữ lâu, chụm hai ngón: đừng để trình duyệt cướp ngón đang lái
  $('pause').onclick = pause; $('cso').onclick = () => { xemCS(!moCS); $('cso').blur(); }; $('mute').onclick = $('am').onclick = mute; hienTieng();
  const K = (...c) => c.some(x => keys.has(x)) ? 1 : 0;

  let loiKhung = 0;
  function frame(now) { // hẹn khung sau TRƯỚC khi làm: một khung lỗi thì bỏ khung đó, không đứng cả trò chơi
    requestAnimationFrame(frame); try { khungHinh(now); } catch (e) { if (loiKhung++ < 5) console.error('Khung hình lỗi', e); for (let i = 0; i < 12; i++) g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; dirty = true; }
  }
  function khungHinh(now) {
    if (screen === 'cards' && !S.net && chiTN() && now - cardsAt > HAN_TN * 1000) pick(0); // không ai chọn: tự cộng theo gợi ý
    if (screen === 'cards' && now - cardsAt > 1500 && !$('ov').classList.contains('on')) pick(0); // bảng thẻ hỏng không hiện được: chọn giúp thẻ đầu, đừng để trận đứng im
    if (!joy && ngon.size && screen === 'play') joy = [...ngon.values()].pop();
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    nhe += ((dt > 0.024 ? 0.35 : 1) - nhe) * 0.03; if (screen === 'play') xetNet(now); const live = screen === 'play' || (S.net && Net.on && screen === 'cards');
    if (live) {
      if (screen === 'play') acc += dt * FAST * (!S.net && performance.now() < khung ? 0.25 : 1); const x = joy ? joy.dx : K('ArrowRight', 'KeyD') - K('ArrowLeft', 'KeyA'), y = joy ? joy.dy : K('ArrowDown', 'KeyS') - K('ArrowUp', 'KeyW');
      if (S.net) { acc = 0; if (Net.on) { Net.step(dt, screen === 'play' ? x : 0, screen === 'play' ? y : 0); drain(); } }
      while (acc >= Sim.DT && screen === 'play') { acc -= Sim.DT; Sim.step(S, x, y); drain(); } if (screen === 'play' || (S.net && Net.on)) xetThan();
      for (const f of fx) { f.t += dt; if (f.vx) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy += f.g * dt; } } for (const n of nums) n.t += dt;
      fx = fx.filter(f => f.t < f.T); nums = nums.filter(n => n.t < (n.T || 0.5)); shake *= Math.pow(0.002, dt); if (shake < 0.3) shake = 0;
    }
    if (live && !calm && (bui += dt) > 0.13) { bui = 0; for (const q of S.players) if (q.moving && !q.dead && !q.gone) { toe(q.x, q.y + 14, 1, { k: 'khoi', c: [Canh.bui(S.diff)], v: 16, up: 16, T: 0.5, s: 9 }); if (q.than || q.ngua) toe(q.x - (q.face || 1) * 26, q.y + 8, 2, { c: [(KyDuyen.THAN[q.than] || Sim.NGUA[q.ngua]).bui], v: 45, up: 25, T: 0.45, s: 4, d: 8 }); } } // bụi dưới chân
    if (live) dirty = true;
    if (dirty) { if (!kin) draw(); hud(); dirty = live; }
    music(dt);
    if (screen === 'menu') duel(now);
  }
  function cuoiThan(x, im, T, ai, px, dat, k, f) { // tranh trang chính: tướng ngồi trên thần thú, cùng cách ghép như trong trận. k: điểm ảnh mỗi đơn vị
    const m = SP[ai], q = 62 * k / SP[save.char].h, H = T.cao * k, W = H * 292 / 166, yen = dat - (T.yen + T.bay) * k; Canh.dot(x, '#ffe9a8', px, dat - 78, 150, 130, 0.5); Canh.bong(x, px, dat, 80); x.save(); x.imageSmoothingQuality = 'high';
    const nguoi = () => x.drawImage(atlas, m.x + m.w, m.y, m.w, m.h, px - m.ax * q, yen + 13 * k - m.h * q, m.w * q, m.h * q); nguoi(); x.drawImage(im, f * 292, T.hang * 166, 292, 166, px - W / 2, dat - T.bay * k - H, W, H); x.beginPath(); x.rect(0, 0, 600, yen + k); x.clip(); nguoi(); x.restore();
  }
  function duel(now) { // tướng đang chọn gặp trùm của trận đang chọn
    const c = $('duel'); if (!c) return; const n = Math.floor(now / (calm ? 1e12 : 50)), minh = hinhT(save.char, boMinh(save.char)), k = [n, minh, save.cuoi, save.dungThan, save.diff, !!Canh.anh('tran-' + (save.diff + 1) + '.webp'), !!(save.dungThan && Canh.anh('than.png'))].join(); if (c.dataset.f === k) return; c.dataset.f = k; // 20 hình mỗi giây là đủ
    const x = c.getContext('2d'), w = 600, h = 380, f = calm ? 1 : Math.floor(now / 170) % 4; Canh.sanDau(x, w, h, save.diff, now / 1000, calm); const d = x.createLinearGradient(0, h * 0.45, 0, h); d.addColorStop(0, '#1a070500'); d.addColorStop(1, '#1a0705d0'); x.fillStyle = d; x.fillRect(0, 0, w, h);
    const one = (n, px, fl, ng) => { const q = 2, hinh = (n, y, f) => { const m = SP[n]; x.drawImage(atlas, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.h - y, m.w, m.h); }; Canh.dot(x, fl > 0 ? '#ffe9a8' : '#ff5a3a', px, h - 100, 150, 130, 0.5); Canh.bong(x, px, h - 22, 80); x.save(); x.imageSmoothingEnabled = false; x.translate(px, h - 22); x.scale(fl * q * (ng ? 0.82 : 1), q * (ng ? 0.82 : 1)); hinh(n, ng ? 46 : 0, ng ? 1 : f); if (ng) hinh('n-' + ng, 0, f); x.restore(); };
    const im = save.dungThan && Canh.anh('than.png'); if (im) cuoiThan(x, im, KyDuyen.THAN[save.dungThan], minh, 185, h - 22, 2 * 0.82 * 1.5, f); else one(minh, 185, 1, save.cuoi); one(Sim.DIFFS[save.diff].lord, w - 185, -1);
  }
  Canh.xong = () => { dirty = true; }; if (document.fonts) document.fonts.load('20px "Dela Gothic One"', 'Quốc 0').then(() => { cache = {}; dirty = true; giuCao(); }, () => {});
  atlas.onload = () => { document.documentElement.style.setProperty('--sp', `url("${atlas.src}")`); addEventListener('resize', resize); resize(); showMenu(); if (Net.p2p && Net.can && (hashCode_() || Net.dangDanh())) { if (Net.dangDanh() && (!hashCode_() || Net.dangDanh() === hashCode_())) { screen = 'net'; joining = true; overlay('<h2>Đang vào lại trận...</h2><button class="alt" id="out">Hủy</button>'); $('out').onclick = leaveNet; Net.vaoLai(hello(), Net.dangDanh()); } else openNet(); } requestAnimationFrame(frame); };
  atlas.onerror = () => { $('ov').classList.add('on'); $('box').textContent = 'Không tải được sprites.png. File này phải nằm cạnh index.html.'; };
  atlas.src = 'sprites.png' + (BAN && '?v=' + BAN);
  window.__game = { get S() { return S; }, get screen() { return screen; }, draw }; // để kiểm thử
  if (MAY) { const s = document.createElement('script'); s.src = 'may-choi.js'; document.body.append(s); }
})();
