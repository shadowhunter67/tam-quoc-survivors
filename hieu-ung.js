// Hiệu ứng kỹ năng (VFX). Nguyên tắc: mảng màu chỉ nằm DƯỚI chân quân địch (hàm nen), phía trên chỉ có nét mảnh, tia và hạt nhỏ (hàm tren), để luôn nhìn rõ quái.
// Hạt lửa, khói, bọt... tính thẳng từ thời gian (không cấp phát); hạt bắn ra khi trúng đòn nằm trong fx của view.js.
(function () {
  'use strict';
  const TAU = Math.PI * 2, glows = {}, H = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; // H: số ngẫu nhiên cố định theo n
  const LUA = ['#fff3b0', '#ffd257', '#ff9a2e', '#f0561d', '#8a3a24'], CHIEN = ['#ffffff', '#fff3b0', '#ffd257', '#ff9a2e', '#d8541d'], KHOI = ['#efe6cf', '#c9bfa6', '#9a917e', '#77705f', '#5b564b'];
  let yeu = false, g, manh = 0.6; // manh: độ dày và đậm. Chiêu của người chơi vẽ mảnh, nhạt; chiêu của trùm (f.trum) vẽ đậm
  const NHO_ = {}, CO = 0.72; // đạn vẽ nhỏ hơn vùng chạm thật
  function quang(c) { // đốm sáng mờ dần ra mép, vẽ sẵn một lần cho mỗi màu
    if (glows[c]) return glows[c]; const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), d = x.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, c); d.addColorStop(0.55, c + '88'); d.addColorStop(1, c + '00'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); return glows[c] = k;
  }
  const sang = (c, x, y, r, a, k) => { g.globalAlpha = Math.min(1, a * (manh < 1 ? 0.6 : 1.2)); g.drawImage(quang(c), x - r, y - r * (k || 1), r * 2, r * 2 * (k || 1)); };
  const hat = (c, x, y, s) => { g.fillStyle = c; g.fillRect(x - s / 2, y - s / 2, s, s); };
  const cung = (x, y, r, a, b, w, c) => { g.strokeStyle = c; g.lineWidth = Math.max(1.2, w * manh); g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const GIOT = {}; function giot(n, evo) { // giọt lửa vẽ sẵn ở bảy độ nghiêng (mỗi khung có khi hơn trăm ngọn, vẽ lại từng đường cong thì điện thoại giật). Khung 80 x 104, gốc lửa ở (40, 90), cao 80
    const m = n + (evo ? '*' : ''); if (GIOT[m]) return GIOT[m]; const K = document.createElement('canvas'); K.width = 160; K.height = 208; const c2 = K.getContext('2d'), h = 80, lac = n / 18.75 * h; c2.scale(2, 2); c2.translate(40, 90);
    for (const [k, c] of evo ? [[1, '#e0341a'], [0.68, '#ff8a1f'], [0.36, '#fff0a0']] : [[1, '#e85a1c'], [0.66, '#ffa22e'], [0.34, '#ffe68a']]) { const w = h * 0.3 * k, z = h * k; c2.fillStyle = c; c2.beginPath(); c2.moveTo(-w, -w * 0.5); c2.quadraticCurveTo(-w * 0.9, -z * 0.55, lac * k, -z); c2.quadraticCurveTo(w * 1.1, -z * 0.5, w, -w * 0.5); c2.quadraticCurveTo(0, w * 0.7, -w, -w * 0.5); c2.fill(); }
    return GIOT[m] = K;
  }
  function lua(x, y, id, t, h, evo) { // một ngọn lửa: ba lớp giọt nhọn lắc lư, thêm tàn lửa bay lên
    const cao = h * (0.75 + 0.25 * Math.sin(t * 13 + id * 2.1) + 0.12 * Math.sin(t * 23 + id)), lac = Math.sin(t * 8 + id * 1.7) * h * 0.16; g.globalAlpha = 0.95;
    const im = giot(Math.max(-3, Math.min(3, Math.round(lac / h * 18.75))), evo), q = h / 80, d = cao / h; g.drawImage(im, x - 40 * q, y - 90 * q * d, 80 * q, 104 * q * d);
    if (yeu) return; const u = (t * 0.9 + H(id)) % 1; g.globalAlpha = 1 - u; hat(u < 0.5 ? '#ffd257' : '#ff7a1f', x + Math.sin(t * 5 + id) * 7, y - h * 0.7 - u * 34, 4.5 * (1 - u) + 1);
  }

  // viền sáng quanh hình, dùng khi vẽ sẵn sprite: gold = bản tiến hóa, do = bản Tối thượng (đỏ ngoài, vàng trong). dan(y, dx, dy) dán hình gốc lệch (dx, dy) vào y
  function vien(c, x, dan, look) {
    const lop = (r, m) => { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const y = k.getContext('2d'); for (let i = 0; i < 8; i++) dan(y, Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r); y.globalCompositeOperation = 'source-in'; y.fillStyle = m; y.fillRect(0, 0, k.width, k.height); x.drawImage(k, 0, 0); };
    if (look === 'do') lop(5, '#ff3b1f'); lop(look === 'do' ? 2.5 : 3, '#ffd84a');
  }

  // ---- thú thật biết cử động. Hổ, ngựa chạy và hạc vỗ cánh theo 4 khung hình; rồng là hình vẽ thẳng băng, cắt lát rồi uốn theo đúng đường đã bay. T = { put, sprite, u } của trang đang vẽ (view.js, wiki.js) ----
  const THU = { k_tonquyen: ['t-ho', 't-bachho', 13], k_macsieu: ['t-ngua', 't-nguavang', 12], k_nguyenco: ['t-hac', 't-hacvang', 9] }, NHO = new WeakMap(), kep = (v, m) => Math.max(-m, Math.min(m, v));
  function nho(s, dx) { let n = NHO.get(s); if (!n) NHO.set(s, n = { f: dx < 0 ? -1 : 1, v: dx < 0 ? -1 : 1, P: [] }); if (dx > 0.25) n.f = 1; else if (dx < -0.25) n.f = -1; return n; } // f: đang quay mặt bên nào, nhớ lại để không lật qua lật lại khi đi thẳng đứng
  function thu(s, t, o, dx, dy, T) {
    const [a, b, nhip] = THU[s.k], n = nho(s, dx), hac = s.k === 'k_nguyenco', ngua = s.k === 'k_macsieu', h = 0.82 * (hac ? Math.min(74, s.r * 2.4) : ngua ? Math.min(60, s.r * 1.7) : Math.min(s.evo > 1 ? 70 : 62, s.r * 1.95));
    g.globalAlpha = o; T.put(s.evo > 1 ? b : a, Math.floor(t * nhip + s.id * 1.7) % 4, h, s.evo === 1 ? 'gold' : '', s.x, s.y + h / 2 - (hac ? 12 : 0), n.f, dy * (hac ? 0.5 : 0.32) * n.f); g.globalAlpha = 1;
  }
  const LAT = 24; // số lát của thân rồng
  function rong(s, t, o, a, T) {
    const n = nho(s, Math.cos(a)), P = n.P, ten = s.evo > 1 ? 'rong-vang' : 'rong-do', m = window.SPRITES[ten], L = 0.8 * Math.min(s.evo > 1 ? 250 : 210, s.r * 5.4); let c = P[P.length - 1], d = c ? Math.hypot(s.x - c.x, s.y - c.y) : 0;
    if (d > 90) { P.length = 0; c = null; } if (!c || d > 3) P.push(c = { x: s.x, y: s.y, l: c ? c.l + d : 0 }); while (P.length > 3 && c.l - P[1].l > L) P.shift(); // đường đã bay
    n.v += kep(n.f - n.v, 0.16); const A = T.sprite(ten, 0, L * m.h / m.w, s.evo === 1 ? 'gold' : ''), W = A.width - A.pad * 2, ay = A.pad + m.ay / m.h * (A.height - A.pad * 2), dau = (1 - m.co) * L, buoc = m.co * L / LAT, het = c.l + Math.hypot(s.x - c.x, s.y - c.y), B = []; let j = P.length - 1;
    for (let i = 0; i <= LAT; i++) { const z = het - dau * 0.5 - i * buoc; while (j > 0 && P[j].l > z) j--; const p = P[j], q = P[j + 1] || { x: s.x, y: s.y, l: het }; if (z < p.l) break; const f = q.l > p.l ? (z - p.l) / (q.l - p.l) : 0; B.push([p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f]); } // mới bay ra thì thân còn ngắn, dài dần
    const Q = B.map((p, i) => { const e = B[Math.max(0, i - 1)], f = B[Math.min(B.length - 1, i + 1)], x = e[0] - f[0], y = e[1] - f[1], l = Math.hypot(x, y) || 1, w = Math.sin(i * buoc * 0.052 - t * 9 + s.id) * L * 0.036 * Math.min(1, i / 6); return [p[0] - y / l * w, p[1] + x / l * w]; }); // thân lượn sóng
    const M = g.getTransform(), k = M.a * T.u, dat = (x, y, r, v) => { const cs = Math.cos(r) * k, sn = Math.sin(r) * k; g.setTransform(cs, sn, -sn * v, cs * v, M.e + M.a * x, M.f + M.a * y); }, V = []; let v = n.v, f = n.f; g.globalAlpha = o;
    for (let i = 0; i + 1 < Q.length; i++) { const r = Math.atan2(Q[i][1] - Q[i + 1][1], Q[i][0] - Q[i + 1][0]), cs = Math.cos(r); if (cs > 0.3) f = 1; else if (cs < -0.3) f = -1; v += kep(f - v, 0.3); V.push([r, Math.abs(v) < 0.35 ? (v < 0 ? -0.35 : 0.35) : v]); } // bụng luôn quay xuống: chỗ thân đổi chiều thì vặn dần qua vài lát
    const sw = W * m.co / LAT; for (let i = V.length - 1; i >= 0; i--) { dat((Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2, V[i][0], V[i][1]); g.drawImage(A, A.pad + W * m.co - (i + 1) * sw, 0, sw + 1, A.height, -sw / 2 - 1, -ay, sw + 2.5, A.height); }
    const co = Q[0] || [s.x - Math.cos(a) * dau * 0.5, s.y - Math.sin(a) * dau * 0.5], hx = s.x - co[0], hy = s.y - co[1], r = Math.hypot(hx, hy) > 3 ? Math.atan2(hy, hx) : a, x0 = A.pad + W * m.co - 2; dat(co[0], co[1], r + Math.sin(t * 7 + s.id) * 0.06, Math.abs(n.v) < 0.35 ? (n.v < 0 ? -0.35 : 0.35) : n.v); g.drawImage(A, x0, 0, A.width - x0, A.height, -2, -ay, A.width - x0, A.height); g.setTransform(M); // đầu là một khối cứng
    for (let i = 0; i < 4; i++) { const q = Q[(i * 5 + 2) % Math.max(1, Q.length)], u = (t * 1.6 + H(s.id + i)) % 1; if (!q) break; g.globalAlpha = (1 - u) * o; hat(i % 2 ? '#ffd257' : '#ff7a1f', q[0] + (H(i + s.id * 3) - 0.5) * 20, q[1] - 6 - u * 26, 5 * (1 - u) + 1); } g.globalAlpha = 1;
  }

  // ---- tuyệt kỹ (tuyet-ky.js): mỗi tướng một biểu tượng, một cặp màu. duoi = lớp dưới chân quân địch ----
  const XOAY = { k_dienvi: 11, k_nguydien: 15 }, TIEN = { k_hoangtrung: 1, k_hahaudon: 1, k_vienthieu: 1, k_tonsach: 1, k_trieuvan: 1, k_doduc: 1 };
  // vùng nằm lại trên đất của NGƯỜI CHƠI: nền mờ và vài cung ngắn màu xanh ngọc ở đúng tầm gây sát thương. Vòng khép kín viền đen vàng chỉ dành cho trùm (trum-ve.js), đừng dùng ở đây
  const TA = '#7df5d6', vienTa = (s, o, t) => { const n = 4, q = t * 0.35 + s.id; for (const [w, c, z] of [[5, '#06231d', 0.4], [2.6, TA, 0.95]]) { g.globalAlpha = z * o; g.strokeStyle = c; g.lineWidth = Math.max(1.2, w * manh); g.beginPath(); for (let i = 0; i < n; i++) { const a = q + i / n * TAU; g.moveTo(s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r); g.arc(s.x, s.y, s.r, a, a + 0.75); } g.stroke(); } }; // gộp cả vòng thành một nét: mỗi lệnh vẽ đều tốn sức điện thoại
  const BAI = { k_thuonghuong: 1, k_dieuthuyen: 1, k_hoada: 1, k_duongho: 1, k_chudu: 1 }, BAI_NHO = { k_gialuong: 1, k_dongtrac: 1, k_tumaviem: 1 }, VET = { k_lucton: 1, k_vuongtuan: 1, k_trieuvan: 1 }, bai = s => !!(s.small ? BAI_NHO[s.k] || VET[s.k] : BAI[s.k]);
  function kyNen(ctx, s, S, mid) {
    if (bai(s)) { g = ctx; const M = window.TuyetKy.MAU[s.k], o = Math.max(0, Math.min(1, s.life * 2.5)), lan = s.k === 'k_chudu'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.globalAlpha = (lan ? 0.12 : 0.22) * o; g.fillStyle = M[0]; g.fill(); if (lan && Math.hypot(s.vx, s.vy) > 40) { const a = Math.atan2(s.vy, s.vx); g.globalAlpha = 0.4 * o; cung(s.x, s.y, s.r, a - 0.62, a + 0.62, 5, '#06231d'); g.globalAlpha = 0.95 * o; cung(s.x, s.y, s.r, a - 0.62, a + 0.62, 2.8, TA); } else if (!lan && !VET[s.k]) vienTa(s, o, S.t); g.globalAlpha = 1; } /* tiếng đàn Chu Du: chỉ vẽ cung mặt trước lúc cụm lửa đang bay, cháy tại chỗ thì chỉ tô nền cho khỏi rối viền */ // vệt kéo dài thì chỉ tô nền, nhiều viền chồng nhau sẽ rối
    veNen(ctx, s, S, mid);
  }
  function veNen(ctx, s, S, mid) { // vùng: quầng màu, viền chấm và hoa văn riêng, tất cả nằm dưới chân quân
    g = ctx; const t = S.t, M = window.TuyetKy.MAU[s.k]; if (!M) return; const [c1, c2] = M, o = Math.max(0, Math.min(1, s.life * 2.5)), k = s.k;
    if (THU[k] && !s.small) { const v = k === 'k_nguyenco'; g.globalAlpha = 0.3 * o; g.fillStyle = '#1a0d05'; g.beginPath(); g.ellipse(s.x, s.y + (v ? 42 : Math.min(k === 'k_macsieu' ? 28 : s.evo > 1 ? 32 : 28, s.r * 0.9)), v ? 17 : Math.min(40, s.r * 1.2), v ? 5 : 7, 0, 0, TAU); g.fill(); g.globalAlpha = 1; return; } // bóng con thú dưới đất
    if (k === 'k_lucton' && !s.small) { sang(c1, s.x, s.y, s.r * 1.5, 0.4 * o); g.globalAlpha = 1; return; }
    if (!KY_VUNG[k] && !s.small) return; if (k === 'k_nguyetanh') { sang(c1, s.x, s.y + 14, 34, 0.5 * o, 0.4); return; }
    if (s.small && k === 'k_gialuong') { sang(c1, s.x, s.y, s.r, 0.4 * o); g.globalAlpha = 0.75 * o; g.strokeStyle = c2; g.lineWidth = 2; g.beginPath(); for (const q of [0.92, 0.6]) for (let i = 0; i <= 8; i++) { const b = i / 8 * TAU + t * 0.5 * (q > 0.8 ? 1 : -1); g[i ? 'lineTo' : 'moveTo'](s.x + Math.cos(b) * s.r * q, s.y + Math.sin(b) * s.r * q * 0.86); } g.stroke(); g.globalAlpha = 1; return; } // Bát Trận Đồ
    if (s.small && k === 'k_trieuvan') { sang(c1, s.x, s.y, s.r * 1.4, 0.34 * o, 0.42); sang('#eaf8ff', s.x, s.y, s.r * 0.8, 0.5 * o, 0.2); g.strokeStyle = '#d8f2ff'; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const u = (t * 1.7 + H(s.id * 3 + i)) % 1, x = s.x + (H(s.id + i * 7) - 0.5) * s.r * 1.7, y = s.y + (H(s.id * 5 + i) - 0.5) * s.r * 0.5; g.globalAlpha = 0.75 * o * Math.sin(u * 3.14); g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y - 3 - u * 9); g.lineTo(x, y + 6 - u * 9); g.stroke(); } g.globalAlpha = 1; return; } // vệt long thương: ánh bạc xanh lấp lánh sát đất
    if (s.small) { sang(c1, s.x, s.y, s.r * 1.1, 0.6 * o, 0.8); if (k === 'k_lucton') for (let i = 0; i < 3; i++) lua(s.x + (i - 1) * s.r * 0.5, s.y + (i % 2) * 7, s.id + i, t, 24, s.evo); else { g.globalAlpha = 0.55 * o; g.strokeStyle = c2; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 7; i++) { const u = (t * 0.9 + H(i + s.id)) % 1, a = i * 2.4, d = s.r * 0.8 * Math.sqrt(i / 7), x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d * 0.8, R = 1 + 7 * Math.sin(u * Math.PI * 0.5) * (u < 0.85 ? 1 : (1 - u) / 0.15); g.moveTo(x + R, y); g.arc(x, y, R, 0, TAU); } g.stroke(); } /* bong bóng nở rồi xẹp, vẽ chung một nét */ g.globalAlpha = 1; return; }
    if (k === 'k_huachu') { const u = 1 - Math.max(0, Math.min(1, s.life / 0.45)); if (u <= 0) return; sang(c1, s.x, s.y, s.r * u, 0.6 * (1 - u)); g.globalAlpha = 1 - u * 0.7; cung(s.x, s.y, s.r * u, 0, TAU, 11 * (1 - u) + 3, c1); cung(s.x, s.y, s.r * u * 0.8, 0, TAU, 3, c2); g.strokeStyle = '#4a3018'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + s.id; g.moveTo(s.x + Math.cos(a) * 14, s.y + Math.sin(a) * 14); g.lineTo(s.x + Math.cos(a + 0.14) * s.r * u * 0.5, s.y + Math.sin(a + 0.14) * s.r * u * 0.5); g.lineTo(s.x + Math.cos(a) * s.r * u * 0.9, s.y + Math.sin(a) * s.r * u * 0.9); } g.stroke(); g.globalAlpha = 1; return; }
    if (k === 'k_quachgia') { sang(c1, s.x, s.y, 30, 0.55 * o); mid('ky1', 15, 36, '', s.x, s.y + Math.sin(t * 4 + s.id) * 1.5); g.globalAlpha = 1; return; }
    const bao = k === 'k_gialuong' || k === 'k_taothao' || k === 'k_tumay' || k === 'k_dongtrac' || k === 'k_tumaviem'; // sắp nổ: vòng báo thu nhỏ dần
    if (bao) { g.globalAlpha = 0.8; g.setLineDash([7, 6]); cung(s.x, s.y, s.r, 0, TAU, 2, TA); g.setLineDash([]); sang(c1, s.x, s.y, s.r * 0.9, 0.35); g.globalAlpha = 0.9; cung(s.x, s.y, s.r * Math.max(0.05, Math.min(1, s.life / 0.8)), 0, TAU, 2.5, TA); g.globalAlpha = 1; return; }
    sang(c1, s.x, s.y, s.r * 1.12, (k === 'k_chudu' ? 0.2 : 0.48) * o, k === 'k_truonggiac' ? 0.5 : 1); if (!bai(s)) vienTa(s, 0.8 * o, t);
    if (k === 'k_duongho') { const u = 1 - (s.life / 0.7) % 1; for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + s.id, d = s.r * (1 - (u + i * 0.13) % 1 * 0.6); g.globalAlpha = 0.6 * o; cung(s.x, s.y, d, b, b + 0.5, 2.5, c2); } g.globalAlpha = (1 - u) * o; cung(s.x, s.y, s.r * u, 0, TAU, 6 * (1 - u) + 1.5, c1); } // vạch thu vào giữa: đang hút; vòng tỏa ra: sóng dội
    if (k === 'k_chudu') for (let i = 0; i < 5; i += yeu ? 2 : 1) { const a = i * 2.4 + s.id, d = s.r * 0.75 * Math.sqrt(i / 5); lua(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8 + 6, s.id + i, t, s.evo ? 38 : 29, s.evo); }
    if (k === 'k_hoada') { g.globalAlpha = 0.75 * o; for (let i = 0; i < 6; i++) { const u = (t * 0.6 + i / 6) % 1, a = i * 2.4 + s.id, d = s.r * 0.75 * Math.sqrt((i + 0.5) / 6), x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d - u * 24; g.globalAlpha = (1 - u) * o; g.fillStyle = c2; g.fillRect(x - 6, y - 2, 12, 4); g.fillRect(x - 2, y - 6, 4, 12); } g.globalAlpha = 0.5 * o; for (let i = 0; i < 3; i++) cung(s.x, s.y, s.r * (0.35 + i * 0.2), t + i * 2, t + i * 2 + 2.4, 2, c2); }
    g.globalAlpha = 1;
  }
  const KY_VUNG = { k_gialuong: 1, k_taothao: 1, k_huachu: 1, k_tumay: 1, k_quachgia: 1, k_chudu: 1, k_thuonghuong: 1, k_dieuthuyen: 1, k_dongtrac: 1, k_truonggiac: 1, k_hoada: 1, k_nguyetanh: 1, k_tumaviem: 1, k_duongho: 1 };
  function ky(ctx, s, S, mid, bt, T) { // phần nổi: bt = [bảng ảnh, ô]; T: xem THU
    g = ctx; const t = S.t, k = s.k, [c1, c2] = window.TuyetKy.MAU[k], a = Math.atan2(s.vy, s.vx), dx = Math.cos(a), dy = Math.sin(a), o = Math.min(1, Math.max(0, s.life * 4)), look = s.evo > 1 ? 'do' : s.evo ? 'gold' : ''; if (s.small) return;
    if (THU[k]) return thu(s, t, o, dx, dy, T); if (k === 'k_lucton') return rong(s, t, o, a, T);
    if (KY_VUNG[k]) {
      if (k === 'k_gialuong') { const h = Math.max(0, s.life) * 520, x = s.x + h * 0.35, y = s.y - h; if (h > 330) return; g.globalAlpha = 0.6; g.fillStyle = c1; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 34, y - 92); g.lineTo(x + 7, y); g.fill(); g.globalAlpha = 1; g.fillStyle = c2; g.beginPath(); for (let i = 0; i < 10; i++) { const b = i * TAU / 10 + t * 7, q = i % 2 ? 5 : s.evo ? 18 : 13; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q, y + Math.sin(b) * q); } g.fill(); }
      else if (k === 'k_tumaviem') { const h = Math.max(0, s.life) * 560, z = s.evo ? 68 : 56; if (h > 330) return; g.globalAlpha = 0.45; g.fillStyle = c2; g.fillRect(s.x - z * 0.3, s.y - h - z * 1.6, z * 0.6, z); g.globalAlpha = 1; mid(bt[0], bt[1], z, look, s.x, s.y - h - z * 0.3); }
      else if (k === 'k_duongho') { g.globalAlpha = o; mid(bt[0], bt[1], s.evo ? 62 : 52, look, s.x, s.y - 16); }
      else if (k === 'k_tumay') { g.globalAlpha = 0.9; mid(bt[0], bt[1], 30, '', s.x, s.y - 46 - 4 * Math.sin(t * 9)); }
      else if (k === 'k_dongtrac') { const h = Math.min(1, s.life / 0.6); mid(bt[0], bt[1], 34, look, s.x - h * 60, s.y - 12 - Math.sin(h * Math.PI) * 60 - h * 30, t * 6); }
      else if (k === 'k_nguyetanh') { const n = nho(s, 0); if (!(n.den > t)) { let gan = 520, e0; for (const e of S.enemies) { const l = e.dead ? 999 : Math.hypot(e.x - s.x, e.y - s.y); if (l < gan) { gan = l; e0 = e; } } if (e0) n.f = e0.x < s.x ? -1 : 1; n.den = t + 0.6; } g.globalAlpha = o; T.put(s.evo > 1 ? 't-traulua' : 't-trau', Math.floor(t * 8.9 + s.id) % 4, s.evo > 1 ? 74 : 64, s.evo === 1 ? 'gold' : '', s.x, s.y + 22, n.f); } // trâu gỗ quay mặt về quân địch gần nhất, rùn mình nhả tên
      else if (k === 'k_thuonghuong') { g.strokeStyle = c2; g.lineWidth = 2.5; g.globalAlpha = o * 0.75; g.beginPath(); for (let i = 0; i < (s.evo ? 16 : 11); i++) { const u = (t * 2.6 + H(i + s.id)) % 1, b = i * 2.4, d = s.r * 0.9 * Math.sqrt((i + 0.5) / 11), x = s.x + Math.cos(b) * Math.min(d, s.r), y = s.y + Math.sin(b) * Math.min(d, s.r); g.moveTo(x - 9 * (1 - u), y - 130 * (1 - u)); g.lineTo(x - 9 * (1 - u) - 3, y - 130 * (1 - u) - 24); hat(c1, x - 9 * (1 - u), y - 130 * (1 - u), 5); } g.stroke(); }
      else if (k === 'k_dieuthuyen') for (let i = 0; i < (s.evo ? 22 : 14); i++) { const b = t * (1.6 + H(i) * 0.8) + i * 2.4, d = s.r * (0.35 + 0.6 * H(i + 3)), x = s.x + Math.cos(b) * d, y = s.y + Math.sin(b) * d - 10; g.globalAlpha = 0.95 * o; g.fillStyle = i % 3 ? c1 : c2; g.beginPath(); g.ellipse(x, y, 6.5, 3.2, b * 2, 0, TAU); g.fill(); }
      else if (k === 'k_truonggiac') { g.globalAlpha = 0.85 * o; for (let i = 0; i < (s.evo ? 3 : 2); i++) mid(bt[0], bt[1], s.evo ? 58 : 48, '', s.x + (i - 0.5) * 32, s.y - 84 + Math.sin(t * 3 + i * 2) * 4); }
      g.globalAlpha = 1; return;
    }
    // đạn: vệt sáng thon phía sau rồi tới hình riêng
    if (k !== 'k_vuongtuan') { const S0 = s; s = NHO_; for (const q of ['x', 'y', 'vx', 'vy', 'id', 'k', 'evo', 'life', 'p', 'o']) s[q] = S0[q]; s.r = S0.r * CO; }
    if (k === 'k_quanvu') { for (let i = 0; i < 3; i++) { g.globalAlpha = [0.85, 0.3, 0.12][i] * o; g.fillStyle = i ? c1 : c2; const x = s.x - dx * i * 13, y = s.y - dy * i * 13; g.beginPath(); g.arc(x, y, s.r, a - 1.25, a + 1.25); g.arc(x - dx * s.r * 0.42, y - dy * s.r * 0.42, s.r * 0.98, a + 0.98, a - 0.98, true); g.fill(); } g.globalAlpha = 1; return; }
    if (!XOAY[k]) { const L = s.r * (TIEN[k] ? 5 : 2.6), w = s.r * (TIEN[k] ? 0.42 : 0.7); g.globalAlpha = 0.5 * o; g.fillStyle = c1; g.beginPath(); g.moveTo(s.x - dy * w, s.y + dx * w); g.lineTo(s.x - dx * L, s.y - dy * L); g.lineTo(s.x + dy * w, s.y - dx * w); g.fill(); g.globalAlpha = 0.9 * o; g.fillStyle = c2; g.beginPath(); g.moveTo(s.x - dy * w * 0.4, s.y + dx * w * 0.4); g.lineTo(s.x - dx * L * 0.7, s.y - dy * L * 0.7); g.lineTo(s.x + dy * w * 0.4, s.y - dx * w * 0.4); g.fill(); }
    else { g.globalAlpha = 0.7; for (let i = 0; i < 2; i++) cung(s.x, s.y, s.r * 0.95, t * XOAY[k] + i * Math.PI, t * XOAY[k] + i * Math.PI + 1.7, 3, i ? c1 : c2); }
    for (let i = 0; i < 3; i++) { const u = (t * 4 + H(s.id + i)) % 1; g.globalAlpha = (1 - u) * o; hat(i % 2 ? c1 : c2, s.x - dx * u * s.r * 3 + (H(i + s.id * 3) - 0.5) * s.r, s.y - dy * u * s.r * 3 + (H(i * 5 + s.id) - 0.5) * s.r, 5 * (1 - u) + 1); }
    g.globalAlpha = 1;
    if (TIEN[k]) { g.save(); g.translate(s.x, s.y); g.rotate(a); const q = Math.max(9, s.r) * (k === 'k_trieuvan' ? 1.1 : 1); g.strokeStyle = '#1d2b3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-q * 2.2, 0); g.lineTo(0, 0); g.stroke(); g.strokeStyle = c1; g.lineWidth = 3; g.stroke(); g.fillStyle = s.evo > 1 ? '#ff5a3a' : s.evo ? '#ffd84a' : c2; g.strokeStyle = s.evo > 1 ? '#fff0a8' : '#1d2b3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(q * 1.3, 0); g.lineTo(-q * 0.1, -q * 0.55); g.lineTo(q * 0.15, 0); g.lineTo(-q * 0.1, q * 0.55); g.closePath(); g.stroke(); g.fill(); g.restore(); return; }
    if (k === 'k_vuongtuan') { g.save(); g.translate(s.x, s.y + Math.sin(t * 7 + s.id) * 2); if (dx < 0) g.scale(-1, 1); mid(bt[0], bt[1], Math.min(74, s.r * 2.2), look, 0, 0); g.restore(); return; } // thuyền quay mũi theo hướng đi
    if (k === 'k_dangngai') return mid(bt[0], bt[1], s.r * 2.15, look, s.x, s.y, (dx < 0 ? -1 : 1) * t * 7 || 0.01);
    if (k === 'k_chunghoi') { g.globalAlpha = 0.85; mid(bt[0], bt[1], Math.min(30, s.r * 2.4), '', s.x, s.y, a || 0.01); g.globalAlpha = 1; return; } // nhiều thanh chụm lại nên vẽ nhỏ, không viền vàng, khỏi che quân
    if (k === 'k_camninh') { const q = s.p || S.players[s.o]; if (q) { g.strokeStyle = '#5b4a2a'; g.lineWidth = 4; g.setLineDash([7, 4]); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(s.x, s.y); g.stroke(); g.setLineDash([]); } }
    mid(bt[0], bt[1], s.r * 2.1, look, s.x, s.y, XOAY[k] ? t * XOAY[k] : k === 'k_camninh' ? a + 1.57 : 0);
  }

  // ---- mũi tên thường ----
  function vet(ctx, s) {
    g = ctx; const v = Math.hypot(s.vx, s.vy) || 1, dx = s.vx / v, dy = s.vy / v, L = s.evo ? 62 : 44;
    g.globalAlpha = 0.55; g.fillStyle = s.evo ? '#ffb43c' : '#fff2cf'; g.beginPath(); g.moveTo(s.x - dy * 3, s.y + dx * 3); g.lineTo(s.x - dx * L, s.y - dy * L); g.lineTo(s.x + dy * 3, s.y - dx * 3); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#1d2b3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(s.x - dx * 20, s.y - dy * 20); g.lineTo(s.x + dx * 6, s.y + dy * 6); g.stroke(); g.strokeStyle = s.evo ? '#ffd84a' : '#f4e3b8'; g.lineWidth = 2.5; g.stroke();
  }

  // ---- quanh người: lớp xác ve chặn đòn ----
  function quanh(ctx, q, S) {
    g = ctx; const t = S.t;
    g.globalAlpha = 1;
  }

  // ---- hiệu ứng ngắn khi ra đòn; low = vẽ dưới chân quân địch ----
  function ngan(ctx, f, u, low) {
    g = ctx; const o = 1 - u, D = f.trum ? 1.25 : 0.6; manh = D; veNgan(f, u, low, o, D); manh = 0.6;
  }
  function veNgan(f, u, low, o, D) {
    if (low) {
      if (f.k === 'ring') { sang(f.c, f.x, f.y, f.r * (0.5 + 0.5 * Math.sqrt(u)), 0.5 * o); return; }
      if (f.k === 'seo') { const [m1, m2] = f.c || ['#2f2018', '#ff7a1f']; g.globalAlpha = (f.c ? 0.16 : 0.42) * Math.min(1, o * 2); g.fillStyle = m1; for (let i = 0; i < 9; i++) { const a = i * 2.4 + f.x, d = f.r * 0.5 * Math.sqrt(i / 9); g.beginPath(); g.ellipse(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.8, f.r * 0.22, f.r * 0.15, 0, 0, TAU); g.fill(); } if (u < 0.5) sang(m2, f.x, f.y, f.r * 0.6, 0.7 * (1 - u * 2), 0.8); return; }
      if (f.k === 'slash') { g.globalAlpha = (f.trum ? 0.34 : 0.1) * o; g.fillStyle = f.m ? window.TuyetKy.MAU[f.m][0] : f.evo ? '#ffd257' : '#d8f5dc'; g.beginPath(); g.moveTo(f.x, f.y); g.arc(f.x, f.y, f.r, f.a - f.w, f.a + f.w); g.fill(); return; }
      if (f.k === 'bolt') { sang('#7fb7ff', f.x, f.y + 8, 46, 0.9 * o, 0.5); return; }
      return;
    }
    if (f.k === 'kytia') { // nhát đâm, đường kích: lưỡi sáng thon phóng ra rồi tắt
      const [c1, c2] = window.TuyetKy.MAU[f.m], q = Math.min(1, u * 3.2), L = f.r * q, dx = Math.cos(f.a), dy = Math.sin(f.a), w = f.w * D * (1 - u * 0.8), b = f.r * 0.5 * Math.max(0, u - 0.35);
      for (const [n, c, z] of f.evo > 1 ? [[1.9, '#ff3b1f', 0.45], [1.1, c1, 0.85], [0.5, '#fff8dc', 1]] : [[1, c1, 0.75], [0.45, c2, 1]]) { g.globalAlpha = z * Math.min(1, o * 1.8); g.fillStyle = c; g.beginPath(); g.moveTo(f.x + dx * L, f.y + dy * L); g.lineTo(f.x + dx * L * 0.72 - dy * w * n, f.y + dy * L * 0.72 + dx * w * n); g.lineTo(f.x + dx * b, f.y + dy * b); g.lineTo(f.x + dx * L * 0.72 + dy * w * n, f.y + dy * L * 0.72 - dx * w * n); g.fill(); }
    } else if (f.k === 'kyroi') { // roi sắt: cong rồi duỗi thẳng, đầu roi nổ lửa
      const [c1, c2] = window.TuyetKy.MAU[f.m], q = Math.min(1, u * 2.4), uon = f.w * (1 - q) * 1.5, P = []; for (let i = 0; i <= 14; i++) { const v = i / 14, b = f.a + uon * v + Math.sin(v * 7 - u * 16) * 0.09 * v, r = f.r * v * (0.55 + 0.45 * q); P.push([f.x + Math.cos(b) * r, f.y + Math.sin(b) * r]); }
      g.lineCap = 'round'; for (const [w, c] of [[7, '#2a1408'], [4, c1], [1.6, c2]]) { g.globalAlpha = Math.min(1, o * 2); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach((z, i) => g[i ? 'lineTo' : 'moveTo'](z[0], z[1])); g.stroke(); } g.lineCap = 'butt'; if (q === 1) { const z = P[14]; g.globalAlpha = o; g.strokeStyle = c2; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + f.a; g.moveTo(z[0] + Math.cos(b) * 7, z[1] + Math.sin(b) * 7); g.lineTo(z[0] + Math.cos(b) * 20, z[1] + Math.sin(b) * 20); } g.stroke(); }
    } else if (f.k === 'kyvuot') { // hổ vồ: ba vệt vuốt xéo
      const c2 = window.TuyetKy.MAU[f.m][1], q = Math.min(1, u * 2.8), b = f.a + 0.95, dx = Math.cos(b), dy = Math.sin(b); for (let i = -1; i < 2; i++) { const x = f.x - dy * i * f.r * 0.36, y = f.y + dx * i * f.r * 0.36, L = f.r * (i ? 0.78 : 1), e = L * (2 * q - 1), w = 4.5 * (1 - u); for (const [n, c] of [[1.9, '#3a1206'], [1, i ? c2 : '#ffffff']]) { g.globalAlpha = Math.min(1, o * 1.7) * (n > 1 ? 0.6 : 1); g.fillStyle = c; g.beginPath(); g.moveTo(x - dx * L, y - dy * L); g.lineTo(x - dy * w * n, y + dx * w * n); g.lineTo(x + dx * e, y + dy * e); g.lineTo(x + dy * w * n, y - dx * w * n); g.fill(); } }
    } else if (f.k === 'kychem') { const [c1, c2] = window.TuyetKy.MAU[f.m]; for (let i = 0; i < 2; i++) { const a = f.a + i * 1.2, dx = Math.cos(a), dy = Math.sin(a), L = f.r * (0.5 + u * 0.7), w = 5 * D * o; g.globalAlpha = o; g.fillStyle = i ? c1 : c2; g.beginPath(); g.moveTo(f.x + dx * L, f.y + dy * L); g.lineTo(f.x - dy * w, f.y + dx * w); g.lineTo(f.x - dx * L, f.y - dy * L); g.lineTo(f.x + dy * w, f.y - dx * w); g.fill(); } }
    else if (f.k === 'kiem') { const h = (f.trum ? 78 : 48) * Math.min(1, u * 5) * (u > 0.7 ? (1 - u) / 0.3 : 1), [c1, c2] = window.TuyetKy.MAU[f.m]; g.globalAlpha = 0.95; g.fillStyle = '#1d2b3a'; g.beginPath(); g.moveTo(f.x - 9, f.y + 8); g.lineTo(f.x, f.y - h - 5); g.lineTo(f.x + 9, f.y + 8); g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(f.x - 6, f.y + 6); g.lineTo(f.x, f.y - h); g.lineTo(f.x + 6, f.y + 6); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(f.x - 6, f.y + 6); g.lineTo(f.x, f.y - h); g.lineTo(f.x, f.y + 6); g.fill(); }
    else if (f.k === 'ring') { g.globalAlpha = o; cung(f.x, f.y, f.r * (0.4 + 0.6 * Math.sqrt(u)), 0, TAU, 5 * o + 1, f.c); if (u < 0.35) { g.globalAlpha = 0.8 * (1 - u / 0.35); cung(f.x, f.y, f.r * (0.2 + u), 0, TAU, 2, '#ffffff'); } }
    else if (f.k === 'slash') { // lưỡi sáng mảnh chạy theo cung, đuôi mờ dần
      const n = f.evo ? 26 : 16, dau = Math.min(1, u * 1.9), a0 = f.a - f.w, W = f.w * 2, dai = f.evo ? 0.55 : 0.75, day = Math.min(24, f.r * 0.16) * D, c = f.m ? window.TuyetKy.MAU[f.m] : f.evo ? ['#ff9a2e', '#ffe9a0'] : ['#4fd08a', '#f2fff4'];
      for (let v = 0; v < (f.evo ? 2 : 1); v++) for (let i = 0; i < n; i++) { const k = i / n, q = dau - dai * (1 - k), q2 = q + dai / n + 0.004; if (q < 0) continue; const x = a0 + W * q + v * Math.PI, y = a0 + W * q2 + v * Math.PI, z = k * k * (u > 0.53 ? (1 - u) / 0.47 : 1); g.globalAlpha = 0.75 * z; cung(f.x, f.y, f.r * 0.9 - day * 0.25, x, y, day * k, c[0]); g.globalAlpha = z; cung(f.x, f.y, f.r * 0.95, x, y, 1 + 4 * k, c[1]); }
    }
    else if (f.k === 'bolt') { // tia chính có quầng, hai nhánh rẽ, chớp giật
      if (u > 0.3 && u < 0.45) return; const P = [[f.x2, f.y2]]; for (let i = 1; i < 7; i++) P.push([f.x2 + (f.x - f.x2) * i / 7 + f.z[i], f.y2 + (f.y - f.y2) * i / 7 + f.z[7 - i]]); P.push([f.x, f.y]); g.lineJoin = 'round';
      for (const [w, c, a] of [[10, '#4f8dff', 0.35], [4.5, '#9fd0ff', 0.9], [2, '#ffffff', 1]]) { g.globalAlpha = a * o; g.strokeStyle = c; g.lineWidth = w * (f.trum ? 1.5 : 0.7); g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (w < 9) for (const i of [2, 4]) { g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i][0] + f.z[i] * 2.2, P[i][1] + 16); g.lineTo(P[i][0] + f.z[i] * 3.4, P[i][1] + 38); } g.stroke(); }
    } else if (f.k === 'chop') { g.globalAlpha = o; g.strokeStyle = f.c; g.lineWidth = 3 * o + 0.5; const r = f.r * (0.4 + 0.6 * u); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + f.x; g.moveTo(f.x + Math.cos(a) * r * 0.35, f.y + Math.sin(a) * r * 0.35); g.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); } g.stroke(); }
    else if (f.k === 'khoi') { g.globalAlpha = 0.38 * o; hat(f.c, f.x, f.y, f.s * (0.6 + u)); }
    else { g.globalAlpha = Math.min(1, o * 1.6); hat(f.c, f.x, f.y, (f.s || 5) * (0.4 + 0.6 * o)); }
  }
  window.HieuUng = { set yeu(v) { yeu = v; }, ky, kyNen, bai, quen() { for (const k in glows) delete glows[k]; }, vet, quanh, ngan, vien, LUA, KHOI };
})();
