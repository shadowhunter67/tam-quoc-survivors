// Cảnh chiến trường: nền đất, đồ vật rải rác, bóng mây, ánh lửa, hạt bay, bóng đổ, ngọc, tên địch, làn báo lao. KHÔNG chứa luật chơi.
// Cùng nguyên tắc với hieu-ung.js: mảng màu chỉ nằm DƯỚI chân quân địch (hàm nen), phía trên chỉ có hạt nhỏ (hàm troi).
// Ảnh do cat-canh.py cắt sẵn vào thư mục anh/. Ảnh nào chưa tải xong thì vẽ tạm, game vẫn chơi được.
(function () {
  'use strict';
  const T = 800, TAU = Math.PI * 2, A = window.ANH, SP = window.SPRITES, V = (/\?v=[\w.-]+/.exec((document.currentScript || {}).src) || [''])[0]; // T: cạnh ô đất tính theo đơn vị thế giới
  function H(x, y, k) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 668265263); return ((h ^ h >>> 16) >>> 0) / 4294967296; } // số ngẫu nhiên cố định theo ô (x, y): đi xa quay lại vẫn thấy đúng cảnh cũ
  Object.assign(SP, A.quan); SP.vat = { a: 'vat', x: 0, y: 0, w: A.vat.n, h: A.vat.n, ax: A.vat.n / 2, n: 50, c: 10 }; for (const k in KyDuyen.THAN) SP['n-' + k] = { a: 'than', x: 0, y: KyDuyen.THAN[k].hang * 166, w: 292, h: 166, ax: 146, n: 4 };

  // ---- tải ảnh ----
  const kho = {}, C_ = { xong: null }; // xong: gọi lại khi một ảnh vừa sẵn sàng
  function anh(n) { // trả về ảnh đã sẵn sàng, chưa có thì bắt đầu tải và trả về null
    let k = kho[n]; if (!k) {
      k = kho[n] = { i: new Image(), ok: false, lan: 0 };
      const tai = () => { k.i.src = 'anh/' + n + V; k.i.decode().then(() => { k.ok = true; if (C_.xong) C_.xong(n); }, () => { if (++k.lan < 3) setTimeout(tai, 3000 * k.lan); }); }; tai(); // mạng chập chờn: thử lại 2 lần
    }
    return k.ok ? k.i : null;
  }
  const duong = n => 'anh/' + n + V; // đường dẫn kèm phiên bản, cho hình nền CSS
  const vung = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  let ve = {}, dat_ = null, datKhoa = '';
  const san = (k, f) => ve[k] || (ve[k] = f()); // hình vẽ sẵn, xóa hết khi đổi cỡ cửa sổ hoặc card đồ họa khởi động lại

  // ---- năm chiến trường ----
  // vat: [ô trong vat.png, cỡ, độ hay gặp, có bóng]; may: đốm lớn mờ [màu, đậm, tốc độ trôi, cỡ ô, bập bùng]; mep: màu tối dần ra mép; hat: hạt bay
  const TRAN = [
    { vat: [[0, 84, 2, 1], [1, 54, 5, 0], [2, 82, 2, 1], [3, 72, 1, 0], [4, 74, 1, 1], [5, 50, 9, 0], [6, 42, 3, 0], [7, 52, 1, 0], [8, 48, 1, 0], [9, 100, 2, 0]], may: [['#12300a', 0.30, 15, 640], ['#f7f3a0', 0.13, 0, 900]], mep: ['#0b260a', 0.46], bui: '#b7a878', hat: 'dao' },
    { vat: [[10, 86, 2, 1], [11, 70, 3, 0], [12, 72, 1, 0], [13, 54, 1, 0], [14, 70, 1, 0], [15, 58, 4, 0], [16, 50, 7, 0], [17, 50, 1, 1], [18, 70, 1, 0], [19, 74, 1, 0]], may: [['#4a2208', 0.30, 20, 700], ['#ffe2a0', 0.14, 0, 860]], mep: ['#2e1206', 0.50], bui: '#d9b98a', hat: 'cat' },
    { vat: [[20, 84, 3, 1], [21, 70, 4, 0], [22, 58, 1, 1], [23, 86, 1, 1], [24, 72, 1, 0], [25, 50, 7, 0], [26, 54, 2, 0], [27, 50, 1, 0], [28, 48, 1, 1], [29, 74, 1, 0]], may: [['#35200a', 0.32, 17, 660], ['#ffc766', 0.14, 0, 820]], mep: ['#261304', 0.50], bui: '#c2a066', hat: 'phong' },
    { vat: [[30, 60, 3, 0], [31, 66, 2, 1], [32, 62, 2, 1], [33, 64, 3, 0], [34, 108, 2, 0], [35, 70, 3, 0], [36, 64, 2, 0], [37, 74, 2, 0], [38, 58, 1.5, 0], [39, 72, 1, 0]], den: { 31: ['#ff8a2e', 150], 38: ['#ff7a24', 100] }, may: [['#0a0a1c', 0.42, 9, 620], ['#ff6a1e', 0.30, 0, 760, 1]], mep: ['#0a0612', 0.62], bui: '#8d7560', hat: 'tan' },
    { vat: [[40, 86, 2, 1], [41, 72, 2, 0], [42, 52, 1, 0], [43, 44, 1.5, 0], [44, 62, 1, 1], [45, 50, 7, 0], [46, 58, 2, 0], [47, 84, 3, 0], [48, 60, 1, 0], [49, 74, 1, 0]], den: { 43: ['#8fd8ff', 105], 46: ['#a8e2ff', 60] }, may: [['#10142e', 0.40, 8, 640], ['#dfeaff', 0.17, 22, 780]], mep: ['#080a1e', 0.58], bui: '#dfe9f7', hat: 'tuyet' },
  ];
  for (const B of TRAN) B.tong = B.vat.reduce((a, m) => a + m[2], 0);

  function dom(c) { return san('dom' + c, () => { const k = vung(128, 128), x = k.getContext('2d'), d = x.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, c); d.addColorStop(0.35, c + 'b0'); d.addColorStop(0.7, c + '38'); d.addColorStop(1, c + '00'); x.fillStyle = d; x.fillRect(0, 0, 128, 128); return k; }); }
  const dot = (g, c, x, y, rx, ry, a) => { g.globalAlpha = a; g.drawImage(dom(c), x - rx, y - ry, rx * 2, ry * 2); };
  function bong(g, x, y, r) { // bóng đổ mềm dưới chân
    g.globalAlpha = 1; g.drawImage(san('bong', () => { const k = vung(64, 32), v = k.getContext('2d'); v.scale(1, 0.5); const d = v.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, '#0a0c14a0'); d.addColorStop(0.6, '#0a0c1470'); d.addColorStop(1, '#0a0c1400'); v.fillStyle = d; v.fillRect(0, 0, 64, 64); return k; }), x - r * 1.15, y - r * 0.44, r * 2.3, r * 0.88);
  }

  // C = khung nhìn: x, y tâm; vw, vh nửa bề ngang/dọc (đơn vị thế giới); Z, dpr; tx, ty điểm ảnh của gốc thế giới; W, H cỡ cửa sổ; t giây; calm; put = hàm dán hình của view.js
  function datNen(g, C, b) {
    const im = anh('dat-' + (b + 1) + '.webp'), w = C.W * C.dpr, h = C.H * C.dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (!im) { g.fillStyle = A.dat[b + 1]; g.fillRect(0, 0, w, h); return; }
    const q = Math.max(64, Math.round(T * C.Z * C.dpr)), k = b + '|' + q; // thu phóng sẵn một lần, mỗi khung chỉ dán lại đúng điểm ảnh nên nền nét và không rung
    if (datKhoa !== k) { const s = Math.min(q, 2048); dat_ = vung(s, s); const x = dat_.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, s, s); datKhoa = k; }
    for (let y = ((C.ty % q) + q) % q - q; y < h; y += q) for (let x = ((C.tx % q) + q) % q - q; x < w; x += q) g.drawImage(dat_, x, y, q, q);
  }
  function damMo(g, C, m, k) { // các đốm lớn mờ: bóng mây trôi, vạt nắng, ánh lửa, sương. Phá cảm giác nền lặp lại
    const [c, a, v, o, bap] = m, dx = C.calm ? 0 : C.t * v, x0 = C.x - dx;
    for (let j = Math.floor((C.y - C.vh) / o - 1); j <= (C.y + C.vh) / o + 1; j++) for (let i = Math.floor((x0 - C.vw) / o - 1); i <= (x0 + C.vw) / o + 1; i++) {
      if (H(i, j, k) > 0.62) continue; const r = o * (0.36 + 0.3 * H(i, j, k + 1)), f = bap && !C.calm ? 0.8 + 0.13 * Math.sin(C.t * 7 + i * 3 + j) + 0.07 * Math.sin(C.t * 17 + j * 5) : 1;
      dot(g, c, (i + H(i, j, k + 2)) * o + dx, (j + H(i, j, k + 3)) * o, r * 1.35, r, a * f * (0.5 + 0.5 * H(i, j, k + 4)));
    }
  }
  function doVat(g, C, B, b) {
    if (!anh('vat.png')) return; const o = 185;
    for (let j = Math.floor((C.y - C.vh) / o - 1); j <= (C.y + C.vh) / o + 1; j++) for (let i = Math.floor((C.x - C.vw) / o - 1); i <= (C.x + C.vw) / o + 1; i++) {
      if (H(i, j, 20) > 0.52) continue; let r = H(i, j, 21) * B.tong, m = B.vat[0]; for (m of B.vat) if ((r -= m[2]) < 0) break;
      const x = (i + 0.15 + 0.7 * H(i, j, 22)) * o, y = (j + 0.15 + 0.7 * H(i, j, 23)) * o, h = m[1] * [0.88, 1, 1.12][H(i, j, 24) * 3 | 0], d = B.den && B.den[m[0]];
      if (m[3]) bong(g, x, y - h * 0.09, h * 0.4); if (d) dot(g, d[0], x, y - h * 0.2, d[1], d[1] * 0.72, C.calm ? 0.5 : 0.5 + 0.09 * Math.sin(C.t * 8 + i * 3) + 0.05 * Math.sin(C.t * 19 + j)); g.globalAlpha = 1;
      C.put('vat', m[0], h, 'vat' + b, x, y, H(i, j, 25) < 0.5 ? -1 : 1);
    }
  }
  function mep(g, C, B, b, W, H) { // tối dần ra bốn góc, vẽ dưới chân quân nên quân ở mép càng nổi
    const w = Math.ceil(C.W / 4), h = Math.ceil(C.H / 4); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.drawImage(san('mep' + b, () => { const k = vung(w, h), x = k.getContext('2d'), [c, a] = B.mep, hx = v => c + Math.round(v * a * 255).toString(16).padStart(2, '0'); x.translate(w / 2, h / 2); x.scale(w / 2, h / 2); const d = x.createRadialGradient(0, 0, 0.42, 0, 0, 1.42); d.addColorStop(0, hx(0)); d.addColorStop(0.35, hx(0.22)); d.addColorStop(0.7, hx(0.68)); d.addColorStop(1, hx(1)); x.fillStyle = d; x.fillRect(-1, -1, 2, 2); return k; }), 0, 0, W, H);
  }
  // Các đốm lớn chồng nhau từng tô gần 18 lần diện tích màn hình mỗi khung (29/12/2026, điện thoại giật vì vậy). Nay vẽ tất cả vào một tấm nhỏ bằng 1/8 rồi dán lên màn hình đúng một lần: đốm vốn mờ nên nhìn như cũ
  function phu(g, C, B, b) {
    const s = C.Z * C.dpr, w = Math.ceil(C.W * C.dpr / 8), h = Math.ceil(C.H * C.dpr / 8), k = san('phu', () => vung(w, h)), x = k.getContext('2d'), q = s / 8; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
    x.setTransform(q, 0, 0, q, C.tx / 8, C.ty / 8); damMo(x, C, B.may[1], 40); damMo(x, C, B.may[0], 30); mep(x, C, B, b, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(k, 0, 0, w * 8, h * 8);
  }
  function nen(g, S, C) {
    const b = S.diff, B = TRAN[b], s = C.Z * C.dpr; datNen(g, C, b); g.setTransform(s, 0, 0, s, C.tx, C.ty);
    doVat(g, C, B, b); phu(g, C, B, b); g.setTransform(s, 0, 0, s, C.tx, C.ty);
  }

  // ---- hạt bay trong gió: hoa đào, cát, lá phong, tàn lửa, tuyết. Tính thẳng từ thời gian, không lưu trạng thái ----
  const HINH = { // hình nhỏ vẽ theo điểm ảnh: mỗi ký tự một ô, số là màu
    dao: [['.12.', '1222', '1223', '.23.'], ['#fff0f5', '#ffc2d6', '#ef8fb0']],
    phong: [['...1...', '.1.2.1.', '.12221.', '1222221', '.12321.', '..131..', '...3...'], ['#ffb04a', '#e8622a', '#9c2f18']],
  };
  const LOAI = { // số hạt, tốc độ ngang, tốc độ dọc, cỡ nhỏ nhất, cỡ lớn nhất
    dao: [30, 30, 30, 4, 7], cat: [26, 170, 10, 14, 34], phong: [20, 34, 36, 9, 14], tan: [38, 20, -52, 2, 4.4], tuyet: [54, -24, 40, 1.8, 4.2],
  };
  function troi(g, C, b, it) { // it: hệ số bớt hạt khi máy yếu
    if (C.calm) return; const loai = TRAN[b].hat, [n0, vx, vy, s0, s1] = LOAI[loai], w = C.vw * 2 + 90, h = C.vh * 2 + 90, n = Math.round(n0 * Math.min(1.5, w * h / 620000) * (it || 1)), t = C.t;
    const hinh = HINH[loai] && san('hinh' + loai, () => { const [d, c] = HINH[loai], k = vung(d[0].length * 4, d.length * 4), x = k.getContext('2d'); d.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') { x.fillStyle = c[q - 1]; x.fillRect(i * 4, j * 4, 4, 4); } })); return k; });
    for (let i = 0; i < n; i++) {
      const a = H(i, 1, 50), v = 0.6 + 0.8 * H(i, 2, 50), s = s0 + (s1 - s0) * H(i, 3, 50), lac = Math.sin(t * (0.8 + a) + i * 2) * 16;
      let x = (a * w + t * vx * v + lac - C.x) % w, y = (H(i, 4, 50) * h + t * vy * v - C.y) % h; if (x < 0) x += w; if (y < 0) y += h; x += C.x - w / 2; y += C.y - h / 2;
      if (hinh) { g.globalAlpha = 0.9; const l = Math.cos(t * (1.6 + a * 2) + i); g.save(); g.translate(x, y); g.rotate(t * (a - 0.5) * 2 + i); g.scale(1, 0.35 + 0.65 * Math.abs(l)); g.drawImage(hinh, -s / 2, -s / 2, s, s); g.restore(); }
      else if (loai === 'cat') { g.globalAlpha = 0.34; g.fillStyle = '#fbe6bd'; g.fillRect(x, y, s, 1.4); if (i % 3 === 0) { g.globalAlpha = 0.55; g.fillRect(x + s * 0.5, y + 9, 2.4, 2.4); } }
      else if (loai === 'tan') { const f = 0.55 + 0.45 * Math.sin(t * 9 * v + i * 4); g.globalAlpha = 0.35 * f; g.drawImage(dom('#ff7a24'), x - s * 2.6, y - s * 2.6, s * 5.2, s * 5.2); g.globalAlpha = f; g.fillStyle = i % 3 ? '#ffb04a' : '#fff0b0'; g.fillRect(x - s / 2, y - s / 2, s, s); }
      else { g.globalAlpha = 0.45 + 0.45 * v / 1.4; g.fillStyle = '#ffffff'; g.fillRect(x - s / 2, y - s / 2, s, s); }
    }
    g.globalAlpha = 1;
  }

  // ---- ngọc kinh nghiệm: viên ngọc nhiều mặt có quầng sáng, vẽ sẵn theo cỡ màn hình ----
  const NGOC = { 1: ['#e2fbff', '#56d0f5', '#1f78bf', 22], 2: ['#f6e2ff', '#bd78f5', '#7030b8', 27], 5: ['#fffbd6', '#ffcf45', '#d58215', 32] };
  function ngoc(g, C, m) {
    const k = m.v >= 5 ? 5 : m.v >= 2 ? 2 : 1, [a, b, d, h] = NGOC[k], px = Math.max(12, Math.round(h * C.Z * C.dpr)), nhay = C.calm ? 0 : Math.sin(C.t * 3.2 + m.id * 1.7), im = san('ngoc' + k + '|' + px, () => {
      const c = vung(px, px), x = c.getContext('2d'); x.scale(px / 40, px / 40); x.translate(20, 20); const q = x.createRadialGradient(0, 0, 2, 0, 0, 20); q.addColorStop(0, b + 'cc'); q.addColorStop(0.5, b + '44'); q.addColorStop(1, b + '00'); x.fillStyle = q; x.fillRect(-20, -20, 40, 40);
      const p = (c, ...P) => { x.fillStyle = c; x.beginPath(); P.forEach(([i, j], n) => x[n ? 'lineTo' : 'moveTo'](i, j)); x.closePath(); x.fill(); };
      x.lineJoin = 'round'; x.strokeStyle = '#120c1c'; x.lineWidth = 5; p(d, [0, -13], [8, -5], [8, 5], [0, 13], [-8, 5], [-8, -5]); x.stroke(); p(d, [0, -13], [8, -5], [8, 5], [0, 13], [-8, 5], [-8, -5]); // viền tối rồi mặt tối
      p(b, [0, -13], [-8, -5], [-8, 5], [0, 13], [2.6, 5], [2.6, -5]); p(a, [0, -13], [-8, -5], [-2.6, -4.4]); p(a + '88', [-8, -5], [-2.6, -4.4], [-2.6, 5], [-8, 5]); p('#ffffffcc', [-1.6, -3.4], [0.6, -3.4], [0.6, 3], [-1.6, 3]); return c;
    });
    g.globalAlpha = 1; g.drawImage(im, m.x - h / 2, m.y - h / 2 + nhay * 1.6, h, h);
    if (nhay > 0.93) { const s = (nhay - 0.93) * 60, x = m.x - h * 0.1, y = m.y - h * 0.18; g.fillStyle = '#ffffff'; g.fillRect(x - s, y - 0.7, s * 2, 1.4); g.fillRect(x - 0.7, y - s, 1.4, s * 2); } // lóe sáng
  }
  function ruong(g, C, m, mau) { // quầng sáng và cột sáng gọi mắt cho rương báu
    const u = C.calm ? 1 : C.t * 2.4 + m.id; dot(g, mau, m.x, m.y + 4, 52, 40, 0.62 + 0.16 * Math.sin(u)); dot(g, '#ffffff', m.x, m.y + 6, 26, 17, 0.35); g.globalAlpha = 0.2 + 0.06 * Math.sin(u);
    g.drawImage(san('cot' + mau, () => { const k = vung(32, 96), x = k.getContext('2d'), d = x.createLinearGradient(0, 0, 0, 96); d.addColorStop(0, mau + '00'); d.addColorStop(1, mau); x.fillStyle = d; x.beginPath(); x.moveTo(0, 0); x.lineTo(32, 0); x.lineTo(25, 96); x.lineTo(7, 96); x.fill(); return k; }), m.x - 24, m.y - 84, 48, 92); bong(g, m.x, m.y + 13, 19);
  }

  // ---- địch: tên bay, làn báo trước cú lao, hào khí trùm ----
  function ten(g, C, s) { // mũi tên thật có quầng đỏ; vẽ sau cùng nên không bao giờ bị che. Chưa biết hướng bay (gói tin mạng đầu tiên) thì vẽ đốm
    const im = san('ten', () => { const q = Math.max(1, C.Z * C.dpr), k = vung(60 * q, 32 * q), x = k.getContext('2d'); x.scale(q, q); x.translate(40, 16); const d = x.createRadialGradient(0, 0, 2, 0, 0, 16); d.addColorStop(0, '#ff2a12ee'); d.addColorStop(0.55, '#ff2a1277'); d.addColorStop(1, '#ff2a1200'); x.fillStyle = d; x.fillRect(-20, -16, 40, 32);
      x.lineCap = 'round'; x.strokeStyle = '#2a0806'; x.lineWidth = 6.5; x.beginPath(); x.moveTo(-34, 0); x.lineTo(2, 0); x.stroke(); x.strokeStyle = '#ffe9b0'; x.lineWidth = 3; x.stroke();
      x.fillStyle = '#ff4a30'; x.strokeStyle = '#2a0806'; x.lineWidth = 2; for (const f of [-1, 1]) { x.beginPath(); x.moveTo(-26, f * 1.4); x.lineTo(-32, f * 6.5); x.lineTo(-38, f * 6.5); x.lineTo(-34, f * 1.4); x.closePath(); x.stroke(); x.fill(); }
      x.lineWidth = 3; x.lineJoin = 'round'; x.fillStyle = '#fff3a8'; x.beginPath(); x.moveTo(13, 0); x.lineTo(-4, -7.5); x.lineTo(-1, 0); x.lineTo(-4, 7.5); x.closePath(); x.stroke(); x.fill(); return k; });
    if (s.vx === undefined || (!s.vx && !s.vy)) { dot(g, '#ff2a12', s.x, s.y, 17, 17, 0.9); g.globalAlpha = 1; g.fillStyle = '#fff3a8'; g.beginPath(); g.arc(s.x, s.y, s.r * 0.7, 0, TAU); g.fill(); return; }
    g.globalAlpha = 1; g.save(); g.translate(s.x, s.y); g.rotate(Math.atan2(s.vy, s.vx)); g.drawImage(im, -40, -16, 60, 32); g.restore();
  }
  function lan(g, C, e, dai) { const trum = e.type === 'boss'; // làn đỏ mờ dần về phía trước, các mũi nhọn chạy dọc theo hướng lao
    const r = e.r; g.save(); g.translate(e.x, e.y); g.rotate(Math.atan2(e.ay, e.ax)); g.globalAlpha = trum ? 0.95 : 0.55;
    g.drawImage(san('lan', () => { const k = vung(128, 32), x = k.getContext('2d'), d = x.createLinearGradient(0, 0, 128, 0); d.addColorStop(0, '#ff2f1a'); d.addColorStop(0.65, '#ff2f1a88'); d.addColorStop(1, '#ff2f1a00'); x.fillStyle = d; x.fillRect(0, 0, 128, 32); x.globalCompositeOperation = 'destination-out'; const v = x.createLinearGradient(0, 0, 0, 32); v.addColorStop(0, '#0000'); v.addColorStop(0.16, '#000a'); v.addColorStop(0.5, '#0006'); v.addColorStop(0.84, '#000a'); v.addColorStop(1, '#0000'); x.fillStyle = v; x.fillRect(0, 0, 128, 32); return k; }), 0, -r, dai, r * 2); // hai mép đậm, giữa nhạt để thấy quân đứng trong làn
    if (trum) for (const [c, w] of [['#2a0403', 7], ['#ffd257', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, -r); g.lineTo(dai, -r); g.moveTo(0, r); g.lineTo(dai, r); g.stroke(); }
    g.strokeStyle = trum ? '#fff3b0' : '#ffd9a0'; g.lineWidth = trum ? 7 : 4; g.lineJoin = 'miter'; for (let i = 0; i < 5; i++) { const x = ((C.calm ? 0 : C.t * 260) + i * dai / 5) % dai; g.globalAlpha = 0.85 * (1 - x / dai) * Math.min(1, x / 30); g.beginPath(); g.moveTo(x - 9, -r * 0.55); g.lineTo(x + 5, 0); g.lineTo(x - 9, r * 0.55); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
  }
  function haoKhi(g, C, x, y, r) { // hào khí đỏ dưới chân trùm
    const t = C.calm ? 0 : C.t; dot(g, '#ff2f1a', x, y, r * 2.5, r * 1.15, 0.6 + 0.12 * Math.sin(t * 5)); g.strokeStyle = '#ffb04a'; g.lineWidth = 3; g.globalAlpha = 0.85; for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * TAU / 4; g.beginPath(); g.ellipse(x, y, r * 1.65, r * 0.62, 0, a, a + 0.9); g.stroke(); } g.globalAlpha = 1;
  }
  const quangTuong = (g, x, y, c) => dot(g, c || '#fff2c0', x, y, 105, 78, 0.34); // quầng sáng nhẹ giúp luôn thấy mình đang ở đâu

  // hình tám loại quân thêm sau: [tên ảnh, chiều cao, khung mỗi giây]; TIN: [tên, cách đánh, cách đối phó] dùng cho thông báo và wiki
  const QUAI = { soi: ['q-soi', 46, 12], thuan: ['q-thuan', 64, 6], camtu: ['q-camtu', 60, 11], lien: ['q-lien', 62, 6], trong: ['q-trong', 68, 6], daosi: ['q-daosi', 70, 5], phao: ['q-phao', 88, 5], voi: ['q-voi', 122, 4], luoi: ['q-luoi', 66, 7], thichkhach: ['q-thichkhach', 60, 11], hoanguu: ['q-hoanguu', 78, 10], phuthuy: ['q-phuthuy', 74, 5] };
  const DA = { xe: 330, thichkhach: 230, hoanguu: 450, boss: 330 }, SAP = { xe: 1, camtu: 1, voi: 1, thichkhach: 1, hoanguu: 1 }; // DA: chiều dài làn lao báo trước; SAP: loại quân hiện dấu chấm than khi sắp ra đòn
  const TIN = { tot: ['Lính bộ', 'Chạy thẳng tới, đông nhất', 'Để kỹ năng tự dọn'], ma: ['Kỵ binh', 'Phi một đoạn rồi khựng lại quay đầu', 'Bước ngang lúc ngựa đang phi'], cung: ['Cung thủ', 'Đứng xa, giương cung hiện vạch ngắm rồi bắn một hoặc ba mũi theo lượt', 'Áp sát hoặc chạy ngang'], xe: ['Lực sĩ', 'Dừng ngắm rồi lao thẳng', 'Bước khỏi làn đỏ'],
    soi: ['Bầy sói', 'Nhanh, ít máu, lao tới theo đàn', 'Đứng yên dọn hết bầy rồi hãy chạy'], thuan: ['Thuẫn binh', 'Khiên chặn một nửa sát thương từ phía trước', 'Vòng ra sau lưng, hoặc làm choáng'], camtu: ['Cảm tử quân', 'Áp sát rồi châm ngòi nổ', 'Hạ từ xa, thấy vòng đỏ thì chạy ra'], lien: ['Nỏ liên châu', 'Bắn ba mũi liền nhau', 'Chạy ngang, đừng dừng giữa loạt'],
    trong: ['Lính đánh trống', 'Quân trong vòng cam chạy nhanh hơn 30%', 'Hạ trước tiên'], daosi: ['Đạo sĩ', 'Đứng niệm chú rồi hồi máu cho quân trong vòng xanh', 'Hạ trước tiên, hoặc làm choáng'], phao: ['Xe bắn đá', 'Ném đá từ xa vào chỗ bạn đứng', 'Rời vòng đỏ, tới gần mà phá'], voi: ['Voi chiến', 'Rất trâu, giậm đất cả một vùng rộng, ngã xuống rơi nhiều vàng', 'Thấy vòng đỏ thì lùi xa rồi quay lại đánh'],
    luoi: ['Lính ném lưới', 'Quăng lưới vào chỗ bạn đứng, vướng lưới thì chạy chậm hơn một giây', 'Rời vòng cam trước khi lưới rơi'], thichkhach: ['Thích khách', 'Ẩn thân lượn quanh, hiện hình một nhịp rồi đâm thẳng', 'Thấy dấu chấm than thì bước ngang khỏi làn cam'], hoanguu: ['Hỏa ngưu', 'Húc một đường rất dài, để lại lửa cháy bùng dọc đường', 'Bước ngang khỏi làn, đừng quay lại ngay đường nó vừa chạy'], phuthuy: ['Phù thủy', 'Niệm chú trong vòng tím rồi gọi sáu lính bộ sống dậy', 'Hạ trước khi vòng tím đầy, hoặc làm choáng'] };
  function quai(g, C, e) { // vẽ dưới chân: vòng trống, vòng niệm chú, quầng vàng của quái tinh nhuệ
    const t = C.calm ? 0 : C.t;
    if (e.type === 'trong' && !e.bc) { const u = t * 1.6 % 1; g.strokeStyle = '#ff9a2e'; g.lineWidth = 2; g.globalAlpha = 0.16; g.beginPath(); g.arc(e.x, e.y, 180, 0, TAU); g.stroke(); g.globalAlpha = 0.4 * (1 - u); g.beginPath(); g.arc(e.x, e.y, 30 + 150 * u, 0, TAU); g.stroke(); }
    if (e.type === 'daosi' && e.st === 1) { g.fillStyle = '#4be08a'; g.globalAlpha = 0.13; g.beginPath(); g.arc(e.x, e.y, 170, 0, TAU); g.fill(); g.strokeStyle = '#4be08a'; g.lineWidth = 3; g.globalAlpha = 0.7; g.setLineDash([14, 10]); g.lineDashOffset = -t * 60; g.stroke(); g.setLineDash([]); }
    if (e.type === 'phuthuy' && e.st === 1) { g.fillStyle = '#a24bff'; g.globalAlpha = 0.18; g.beginPath(); g.arc(e.x, e.y, 95, 0, TAU); g.fill(); g.strokeStyle = '#d8a6ff'; g.lineWidth = 3; g.globalAlpha = 0.9; g.beginPath(); g.arc(e.x, e.y, 95, 0, TAU); g.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = 8 + 4 * Math.sin(t * 9 + i); dot(g, '#b56bff', e.x + Math.cos(a) * 70, e.y + Math.sin(a) * 70, c * 1.6, c * 2.2, 0.85); } }
    if (e.tinh) { dot(g, '#ffc23a', e.x, e.y + e.r * 0.8, e.r * 2.1, e.r, 0.6); g.globalAlpha = 0.9; g.strokeStyle = '#ffd257'; g.lineWidth = 3; g.beginPath(); g.ellipse(e.x, e.y + e.r * 0.8, e.r * 1.35, e.r * 0.55, 0, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
  }
  function tenQuai(g, e, y, ten) { // tên và thanh máu trên đầu quái tinh nhuệ
    const w = 62, k = Math.max(0, Math.min(1, e.hp / e.maxHp)); g.globalAlpha = 1; g.fillStyle = '#1d0806'; g.fillRect(e.x - w / 2 - 2, y - 2, w + 4, 9); g.fillStyle = '#5a2a20'; g.fillRect(e.x - w / 2, y, w, 5); g.fillStyle = '#ffb52e'; g.fillRect(e.x - w / 2, y, w * k, 5);
    g.font = '700 13px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3.5; g.strokeStyle = '#1d0806'; g.strokeText(ten, e.x, y - 7); g.fillStyle = '#ffe08a'; g.fillText(ten, e.x, y - 7);
  }
  function baoNo(g, h, M) { // vùng trùm sắp đánh: nền đỏ mờ dưới chân quân, vòng trong nở dần, chạm viền là nổ
    const u = 1 - Math.max(0, h.t / h.T); g.globalAlpha = (M ? 0.34 : 0.16) + 0.16 * u; g.fillStyle = '#ff2a14'; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 6.3); g.fill(); g.globalAlpha = 0.3; g.beginPath(); g.arc(h.x, h.y, h.r * u, 0, 6.3); g.fill();
    g.globalAlpha = 0.95; g.strokeStyle = u > 0.75 ? '#ffffff' : '#ff5a3c'; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 6.3); g.stroke(); g.strokeStyle = M ? M[1] : '#ffe0b0'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.r * u, 0, 6.3); g.stroke(); g.globalAlpha = 1;
  }
  function vienNo(g, h) { // viền vùng của trùm vẽ đè lên mọi hiệu ứng: nét đen ngoài, vàng trong, sắp nổ thì trắng nhấp nháy. Chỉ có nét, không che quân
    const u = 1 - Math.max(0, h.t / h.T); g.globalAlpha = 1; for (const [c, w] of [['#2a0403', 7], [u > 0.72 ? '#ffffff' : '#ffc83d', 3.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 6.3); g.stroke(); }
    g.strokeStyle = '#ff4a30'; g.lineWidth = 5; g.beginPath(); g.arc(h.x, h.y, h.r - 5, -1.57, -1.57 + TAU * u); g.stroke(); g.globalAlpha = 1; // vạch đỏ chạy hết vòng là nổ
  }
  function vienQuan(g, h, t, minh) { // viền vòng báo đòn của quân thường, vẽ đè lên mọi hiệu ứng. minh: mình đang đứng trong đó thì tô đỏ nhấp nháy để biết phải chạy
    const u = 1 - Math.max(0, h.t / h.T); if (minh) { g.globalAlpha = 0.16 + 0.08 * Math.sin(t * 14); g.fillStyle = '#ff2a14'; g.beginPath(); g.arc(h.x, h.y, h.r, 0, TAU); g.fill(); }
    g.globalAlpha = 1; for (const [c, w] of [['#2a0403', 4.5], [u > 0.72 ? '#ffffff' : '#ff8a3c', 2.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(h.x, h.y, h.r, 0, TAU); g.stroke(); }
  }
  function vienLan(g, C, e) { // hai mép làn lao và các mũi nhọn, vẽ đè lên quân để thấy hướng lao giữa đám đông
    const L = DA[e.type] || 330, r = e.r, t = C.calm ? 0 : C.t; g.save(); g.translate(e.x, e.y); g.rotate(Math.atan2(e.ay, e.ax)); g.globalAlpha = 1; g.lineJoin = g.lineCap = 'round'; const mep = () => { g.beginPath(); g.moveTo(r, -r); g.lineTo(L - r, -r); g.lineTo(L, 0); g.lineTo(L - r, r); g.lineTo(r, r); g.stroke(); };
    g.strokeStyle = '#2a0403'; g.lineWidth = 4.5; mep(); g.strokeStyle = '#ff8a3c'; g.lineWidth = 2.2; mep(); g.strokeStyle = '#ffe9b0'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const x = r + (t * 260 + i * (L - r * 2) / 3) % (L - r * 2); g.beginPath(); g.moveTo(x - 7, -r * 0.5); g.lineTo(x + 3, 0); g.lineTo(x - 7, r * 0.5); g.stroke(); } g.restore();
  }
  function vienNgam(g, e) { // vạch ngắm của cung thủ và nỏ thủ: mảnh, để đông vẫn nhìn ra khe lách
    const a = Math.atan2(e.ay, e.ax), n = e.type === 'cung' && Math.hypot(e.ax, e.ay) < 0.75 ? 1 : 0; g.globalAlpha = 0.85; g.lineCap = 'round'; for (const [c, w] of [['#2a0403', 4], ['#ff5a3c', 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = -n; i <= n; i++) { const x = Math.cos(a + i * Sim.XOE), y = Math.sin(a + i * Sim.XOE); g.moveTo(e.x + x * 24, e.y + y * 24); g.lineTo(e.x + x * 330, e.y + y * 330); } g.stroke(); } g.globalAlpha = 1;
  }
  function chamThan(g, x, y, t) { // dấu chấm than trên đầu quân sắp ra đòn
    const k = 1 + 0.12 * Math.sin(t * 16); g.save(); g.globalAlpha = 1; g.translate(x, y); g.scale(k, k); g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fillStyle = '#e8261a'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff3c0'; g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(-1.6, -6, 3.2, 7); g.fillRect(-1.6, 3, 3.2, 3.2); g.restore();
  }
  function luoi(g, x, y, r, a) { // tấm lưới tròn có quả chì ở mép
    g.save(); g.globalAlpha = a; g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.beginPath(); const b = r / 3; for (let i = -4; i < 5; i++) { g.moveTo(i * b - r, -r); g.lineTo(i * b + r, r); g.moveTo(i * b + r, -r); g.lineTo(i * b - r, r); } g.strokeStyle = '#2a1608'; g.lineWidth = 3.6; g.stroke(); g.strokeStyle = '#e8cf96'; g.lineWidth = 1.7; g.stroke(); g.restore();
    g.globalAlpha = a; for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; g.beginPath(); g.arc(x + Math.cos(q) * r, y + Math.sin(q) * r, 3.4, 0, TAU); g.fillStyle = '#4a4a52'; g.fill(); g.strokeStyle = '#1d0806'; g.lineWidth = 1.4; g.stroke(); } g.globalAlpha = 1;
  }
  function trumNoi(g, C, x, y, ten) { // mũi tên đỏ và tên trùm phía trên đầu, để cả đội thấy trùm ở đâu
    const n = C.calm ? 0 : 4 * Math.sin(C.t * 6); g.globalAlpha = 1; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y + 10 + n); g.lineTo(x - 15, y - 9 + n); g.lineTo(x + 15, y - 9 + n); g.closePath(); g.strokeStyle = '#1d0504'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#ff3a22'; g.fill(); g.strokeStyle = '#ffe08a'; g.lineWidth = 2.4; g.stroke();
    g.font = '700 16px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#1d0504'; g.strokeText(ten, x, y - 17 + n); g.fillStyle = '#ffd257'; g.fillText(ten, x, y - 17 + n);
  }
  function roi(g, C, h, mid) { // vật từ trên trời rơi xuống vùng sắp nổ: 1 đá, 2 tên, 3 cảm tử quân (ngòi nổ xì khói tại chỗ), 4 đá lửa
    if (h.q === 5) return; const T = 0.45, u = h.t / T; g.globalAlpha = 1;
    if (h.q === 3) { const n = 4 + 3 * Math.sin((C.calm ? 0 : C.t) * 40); dot(g, '#ffb43c', h.x, h.y - 4, 13 + n, 13 + n, 0.9); g.globalAlpha = 1; g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(h.x, h.y - 4, 4, 0, TAU); g.fill(); return; }
    if (h.q === 6) { const v = Math.min(1, u); luoi(g, h.x + 70 * v, h.y - 260 * v, h.r * (0.45 + 0.55 * (1 - v)), u > 1 ? 0 : 0.95); return; }
    if (h.q === 7) { const v = 1 - h.t / h.T, c = C.calm ? 0 : Math.sin(C.t * 22 + h.x) * 3; dot(g, '#ff5a14', h.x, h.y - 6 - 8 * v, 14 + 20 * v + c, 18 + 26 * v + c, 0.9); dot(g, '#ffd257', h.x, h.y - 2, 7 + 9 * v, 9 + 12 * v, 0.9); return; }
    if (u > 1) return; const cao = 430 * u, x = h.x + cao * 0.28, y = h.y - cao;
    if (h.q === 2) { for (let i = -1; i < 2; i++) ten(g, C, { x: x + i * 13, y: y - Math.abs(i) * 16, vx: -0.28, vy: 1, r: 6 }); return; }
    if (h.q === 4) { dot(g, '#ff6a1a', x, y, 46, 46, 0.95); dot(g, '#ffd257', x + cao * 0.05, y - 22, 26, 34, 0.7); }
    mid('ky3', 4, h.q === 4 ? 62 : 46, '', x, y, C.calm ? 0 : C.t * 7 + h.x);
  }
  window.Canh = { duong, DA, SAP, vienQuan, vienLan, vienNgam, chamThan, luoi, trumNoi, QUAI, TIN, quai, tenQuai, baoNo, vienNo, roi,
    anh, nen, troi, bong, dot, ngoc, ruong, ten, lan, haoKhi, quangTuong, V, bui: b => TRAN[b].bui, quen() { ve = {}; dat_ = null; datKhoa = ''; }, set xong(f) { C_.xong = f; },
    sanDau(x, w, h, b, t, calm) { // sân khấu ở trang chính: bức cảnh của trận đang chọn, thêm hạt bay của trận đó
      const im = anh('tran-' + (b + 1) + '.webp'); x.globalAlpha = 1; if (!im) { x.fillStyle = A.dat[b + 1]; x.fillRect(0, 0, w, h); return; }
      const q = im.naturalWidth, cao = q * h / w; x.imageSmoothingEnabled = true; x.drawImage(im, 0, (q - cao) * [0.55, 0.42, 0.62, 0.3, 0.5][b], q, cao, 0, 0, w, h);
      x.save(); x.scale(2, 2); troi(x, { x: 0, y: 0, vw: w / 4, vh: h / 4, t, calm, Z: 1, dpr: 2 }, b, 3); x.restore();
    },
  };
})();
