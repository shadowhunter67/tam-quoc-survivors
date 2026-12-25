// Hiệu ứng kỹ năng (VFX). Nguyên tắc: mảng màu chỉ nằm DƯỚI chân quân địch (hàm nen), phía trên chỉ có nét mảnh, tia và hạt nhỏ (hàm tren), để luôn nhìn rõ quái.
// Hạt lửa, khói, bọt... tính thẳng từ thời gian (không cấp phát); hạt bắn ra khi trúng đòn nằm trong fx của view.js.
(function () {
  'use strict';
  const TAU = Math.PI * 2, glows = {}, H = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; // H: số ngẫu nhiên cố định theo n
  const LUA = ['#fff3b0', '#ffd257', '#ff9a2e', '#f0561d', '#8a3a24'], CHIEN = ['#ffffff', '#fff3b0', '#ffd257', '#ff9a2e', '#d8541d'], KHOI = ['#efe6cf', '#c9bfa6', '#9a917e', '#77705f', '#5b564b'];
  let g;
  function quang(c) { // đốm sáng mờ dần ra mép, vẽ sẵn một lần cho mỗi màu
    if (glows[c]) return glows[c]; const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), d = x.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, c); d.addColorStop(0.55, c + '88'); d.addColorStop(1, c + '00'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); return glows[c] = k;
  }
  const sang = (c, x, y, r, a, k) => { g.globalAlpha = a; g.drawImage(quang(c), x - r, y - r * (k || 1), r * 2, r * 2 * (k || 1)); };
  const hat = (c, x, y, s) => { g.fillStyle = c; g.fillRect(x - s / 2, y - s / 2, s, s); };
  const cung = (x, y, r, a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  function lua(x, y, id, t, h, evo) { // một ngọn lửa: ba lớp giọt nhọn lắc lư, thêm tàn lửa bay lên
    const cao = h * (0.75 + 0.25 * Math.sin(t * 13 + id * 2.1) + 0.12 * Math.sin(t * 23 + id)), lac = Math.sin(t * 8 + id * 1.7) * h * 0.16; g.globalAlpha = 0.95;
    for (const [k, c] of evo ? [[1, '#e0341a'], [0.68, '#ff8a1f'], [0.36, '#fff0a0']] : [[1, '#e85a1c'], [0.66, '#ffa22e'], [0.34, '#ffe68a']]) { const w = h * 0.3 * k, z = cao * k; g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y - w * 0.5); g.quadraticCurveTo(x - w * 0.9, y - z * 0.55, x + lac * k, y - z); g.quadraticCurveTo(x + w * 1.1, y - z * 0.5, x + w, y - w * 0.5); g.quadraticCurveTo(x, y + w * 0.7, x - w, y - w * 0.5); g.fill(); }
    const u = (t * 0.9 + H(id)) % 1; g.globalAlpha = 1 - u; hat(u < 0.5 ? '#ffd257' : '#ff7a1f', x + Math.sin(t * 5 + id) * 7, y - h * 0.7 - u * 34, 4.5 * (1 - u) + 1);
  }

  // ---- lớp nền, dưới chân quân địch ----
  function nen(ctx, S, vis, calm) {
    g = ctx; const t = calm ? 0.4 : S.t;
    for (const s of S.shots) {
      if (!vis(s)) continue;
      if (s.k === 'hoa') { // đất cháy sém, than hồng và nhiều ngọn lửa nhỏ
        const o = Math.min(1, s.life * 2), n = Math.round(s.r / 9); g.globalAlpha = 0.34 * o; g.fillStyle = '#3a1a10'; g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * 0.8, 0, 0, TAU); g.fill(); sang(s.evo ? '#ff4a1a' : '#ff7a1f', s.x, s.y, s.r * 1.15, (0.6 + 0.08 * Math.sin(t * 9 + s.id)) * o, 0.8);
        g.globalAlpha = 0.6 * o; g.strokeStyle = '#ff9a2e'; g.lineWidth = 2.5; g.setLineDash([9, 7]); g.lineDashOffset = -t * 26; g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * 0.8, 0, 0, TAU); g.stroke(); g.setLineDash([]);
        if (o > 0.35) for (let i = 0; i < n; i++) { const a = i * 2.4 + s.id, d = s.r * 0.92 * Math.sqrt((i + 0.5) / n); lua(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8, s.id + i, t, (s.evo ? 38 : 30) * (0.75 + 0.5 * H(i + s.id)), s.evo); }
      } else if (s.k === 'gio') { sang('#e8dcb4', s.x, s.y + s.r * 0.6, s.r * 1.1, 0.6 * Math.min(1, s.life * 2), 0.4); g.globalAlpha = 0.5; for (let i = 0; i < 3; i++) { g.strokeStyle = '#f7f0d8'; g.lineWidth = 2; g.beginPath(); g.ellipse(s.x, s.y + s.r * 0.6, s.r * (0.5 + i * 0.25), s.r * (0.17 + i * 0.08), 0, t * 8 + i * 2, t * 8 + i * 2 + 2.2); g.stroke(); } }
      else if (s.k === 'phao' && s.u >= 0) { const u = Math.min(1, s.u); g.globalAlpha = 0.8; g.strokeStyle = s.evo ? '#ffb43c' : '#fff2cf'; g.lineWidth = 2; g.setLineDash([8, 6]); g.beginPath(); g.arc(s.tx, s.ty, s.r, 0, TAU); g.stroke(); g.setLineDash([]); sang('#ff7a1f', s.tx, s.ty, s.r * u, 0.35 * u); }
    }
    for (const q of S.players) if (!q.dead && !q.gone && q.weapons.doc) { // sương độc: các cuộn khói xoay chậm và bọt sủi, viền chấm để thấy tầm
      const r = Sim.stat(q, 'doc').r, evo = q.weapons.doc.evo, c = evo ? '#9a3fd0' : '#4fae3a', c2 = evo ? '#d9a2ff' : '#a6f078'; sang(c, q.x, q.y, r * 1.08, 0.5);
      for (let i = 0; i < 9; i++) { const a = t * (i % 2 ? 0.55 : -0.4) + i * 0.7, d = r * (0.45 + 0.3 * H(i)); sang(i % 3 ? c : c2, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, r * 0.34, 0.42); }
      for (let i = 0; i < 12; i++) { const u = (t * 0.8 + H(i + 7)) % 1, a = i * 2.4, d = r * 0.9 * Math.sqrt((i + 0.5) / 12); g.globalAlpha = 0.9 * (1 - u); g.strokeStyle = c2; g.lineWidth = 2; g.beginPath(); g.arc(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d - u * 14, 2 + u * 5, 0, TAU); g.stroke(); }
    }
    g.globalAlpha = 1;
  }

  // ---- tuyệt kỹ (tuyet-ky.js): mỗi tướng một biểu tượng, một cặp màu. duoi = lớp dưới chân quân địch ----
  const NGANG = { k_macsieu: 0, k_tonquyen: 0, k_lucton: 0, k_nguyetanh: 0 }, XOAY = { k_dienvi: 11, k_nguydien: 15 }, TIEN = { k_hoangtrung: 1, k_hahaudon: 1, k_vienthieu: 1, k_tonsach: 1, k_trieuvan: 1, k_doduc: 1 };
  function kyNen(ctx, s, S, mid) { // vùng: quầng màu, viền chấm và hoa văn riêng, tất cả nằm dưới chân quân
    g = ctx; const t = S.t, M = window.TuyetKy.MAU[s.k]; if (!M) return; const [c1, c2] = M, o = Math.max(0, Math.min(1, s.life * 2.5)), k = s.k;
    if (!KY_VUNG[k] && !s.small) return; if (k === 'k_nguyetanh') { sang(c1, s.x, s.y + 14, 34, 0.5 * o, 0.4); return; }
    if (s.small) { sang(c1, s.x, s.y, s.r * 1.1, 0.6 * o, 0.8); if (k === 'k_lucton') for (let i = 0; i < 3; i++) lua(s.x + (i - 1) * s.r * 0.5, s.y + (i % 2) * 7, s.id + i, t, 24, s.evo); else for (let i = 0; i < 7; i++) { const u = (t * 0.9 + H(i + s.id)) % 1, a = i * 2.4, d = s.r * 0.8 * Math.sqrt(i / 7); g.globalAlpha = (1 - u) * o; g.strokeStyle = c2; g.lineWidth = 2; g.beginPath(); g.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8, 2 + u * 6, 0, TAU); g.stroke(); } g.globalAlpha = 1; return; }
    if (k === 'k_huachu') { const u = 1 - Math.max(0, Math.min(1, s.life / 0.45)); if (u <= 0) return; sang(c1, s.x, s.y, s.r * u, 0.6 * (1 - u)); g.globalAlpha = 1 - u * 0.7; cung(s.x, s.y, s.r * u, 0, TAU, 11 * (1 - u) + 3, c1); cung(s.x, s.y, s.r * u * 0.8, 0, TAU, 3, c2); g.strokeStyle = '#4a3018'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + s.id; g.moveTo(s.x + Math.cos(a) * 14, s.y + Math.sin(a) * 14); g.lineTo(s.x + Math.cos(a + 0.14) * s.r * u * 0.5, s.y + Math.sin(a + 0.14) * s.r * u * 0.5); g.lineTo(s.x + Math.cos(a) * s.r * u * 0.9, s.y + Math.sin(a) * s.r * u * 0.9); } g.stroke(); g.globalAlpha = 1; return; }
    if (k === 'k_quachgia') { sang(c1, s.x, s.y, 30, 0.55 * o); mid('ky1', 15, 36, '', s.x, s.y + Math.sin(t * 4 + s.id) * 1.5); g.globalAlpha = 1; return; }
    const bao = k === 'k_gialuong' || k === 'k_taothao' || k === 'k_tumay' || k === 'k_dongtrac' || k === 'k_tumaviem'; // sắp nổ: vòng báo thu nhỏ dần
    if (bao) { g.globalAlpha = 0.8; g.setLineDash([7, 6]); cung(s.x, s.y, s.r, 0, TAU, 2, c2); g.setLineDash([]); sang(c1, s.x, s.y, s.r * 0.9, 0.35); g.globalAlpha = 0.9; cung(s.x, s.y, s.r * Math.max(0.05, Math.min(1, s.life / 0.8)), 0, TAU, 2.5, c1); g.globalAlpha = 1; return; }
    sang(c1, s.x, s.y, s.r * 1.12, 0.48 * o, k === 'k_truonggiac' ? 0.5 : 1); g.globalAlpha = 0.7 * o; g.setLineDash([10, 8]); g.lineDashOffset = -t * 30; cung(s.x, s.y, s.r, 0, TAU, 2.5, c2); g.setLineDash([]);
    if (k === 'k_duongho') { const u = 1 - (s.life / 0.7) % 1; for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + s.id, d = s.r * (1 - (u + i * 0.13) % 1 * 0.6); g.globalAlpha = 0.6 * o; cung(s.x, s.y, d, b, b + 0.5, 2.5, c2); } g.globalAlpha = (1 - u) * o; cung(s.x, s.y, s.r * u, 0, TAU, 6 * (1 - u) + 1.5, c1); } // vạch thu vào giữa: đang hút; vòng tỏa ra: sóng dội
    if (k === 'k_chudu') for (let i = 0; i < 5; i++) { const a = i * 2.4 + s.id, d = s.r * 0.75 * Math.sqrt(i / 5); lua(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8 + 6, s.id + i, t, s.evo ? 38 : 29, s.evo); }
    if (k === 'k_hoada') { g.globalAlpha = 0.75 * o; for (let i = 0; i < 6; i++) { const u = (t * 0.6 + i / 6) % 1, a = i * 2.4 + s.id, d = s.r * 0.75 * Math.sqrt((i + 0.5) / 6), x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d - u * 24; g.globalAlpha = (1 - u) * o; g.fillStyle = c2; g.fillRect(x - 6, y - 2, 12, 4); g.fillRect(x - 2, y - 6, 4, 12); } g.globalAlpha = 0.5 * o; for (let i = 0; i < 3; i++) cung(s.x, s.y, s.r * (0.35 + i * 0.2), t + i * 2, t + i * 2 + 2.4, 2, c2); }
    g.globalAlpha = 1;
  }
  const KY_VUNG = { k_gialuong: 1, k_taothao: 1, k_huachu: 1, k_tumay: 1, k_quachgia: 1, k_chudu: 1, k_thuonghuong: 1, k_dieuthuyen: 1, k_dongtrac: 1, k_truonggiac: 1, k_hoada: 1, k_nguyetanh: 1, k_tumaviem: 1, k_duongho: 1 };
  function ky(ctx, s, S, mid, bt) { // phần nổi: bt = [bảng ảnh, ô]
    g = ctx; const t = S.t, k = s.k, [c1, c2] = window.TuyetKy.MAU[k], a = Math.atan2(s.vy, s.vx), dx = Math.cos(a), dy = Math.sin(a), o = Math.min(1, Math.max(0, s.life * 4)), look = s.evo ? 'gold' : ''; if (s.small) return;
    if (KY_VUNG[k]) {
      if (k === 'k_gialuong') { const h = Math.max(0, s.life) * 520, x = s.x + h * 0.35, y = s.y - h; if (h > 330) return; g.globalAlpha = 0.6; g.fillStyle = c1; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 34, y - 92); g.lineTo(x + 7, y); g.fill(); g.globalAlpha = 1; g.fillStyle = c2; g.beginPath(); for (let i = 0; i < 10; i++) { const b = i * TAU / 10 + t * 7, q = i % 2 ? 5 : s.evo ? 18 : 13; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q, y + Math.sin(b) * q); } g.fill(); }
      else if (k === 'k_tumaviem') { const h = Math.max(0, s.life) * 560, z = s.evo ? 68 : 56; if (h > 330) return; g.globalAlpha = 0.45; g.fillStyle = c2; g.fillRect(s.x - z * 0.3, s.y - h - z * 1.6, z * 0.6, z); g.globalAlpha = 1; mid(bt[0], bt[1], z, look, s.x, s.y - h - z * 0.3); }
      else if (k === 'k_duongho') { g.globalAlpha = o; mid(bt[0], bt[1], s.evo ? 62 : 52, look, s.x, s.y - 16); }
      else if (k === 'k_tumay') { g.globalAlpha = 0.9; mid(bt[0], bt[1], 30, '', s.x, s.y - 46 - 4 * Math.sin(t * 9)); }
      else if (k === 'k_dongtrac') { const h = Math.min(1, s.life / 0.6); mid(bt[0], bt[1], 34, look, s.x - h * 60, s.y - 12 - Math.sin(h * Math.PI) * 60 - h * 30, t * 6); }
      else if (k === 'k_nguyetanh') { g.globalAlpha = o; mid(bt[0], bt[1], 52, look, s.x, s.y - 8 + Math.sin(t * 9) * 1.5); }
      else if (k === 'k_thuonghuong') { g.strokeStyle = c2; g.lineWidth = 2.5; for (let i = 0; i < (s.evo ? 16 : 11); i++) { const u = (t * 2.6 + H(i + s.id)) % 1, b = i * 2.4, d = s.r * 0.9 * Math.sqrt((i + 0.5) / 11), x = s.x + Math.cos(b) * Math.min(d, s.r), y = s.y + Math.sin(b) * Math.min(d, s.r); g.globalAlpha = o * (0.4 + 0.6 * u); g.beginPath(); g.moveTo(x - 9 * (1 - u), y - 130 * (1 - u)); g.lineTo(x - 9 * (1 - u) - 3, y - 130 * (1 - u) - 24); g.stroke(); hat(c1, x - 9 * (1 - u), y - 130 * (1 - u), 5); } }
      else if (k === 'k_dieuthuyen') for (let i = 0; i < (s.evo ? 22 : 14); i++) { const b = t * (1.6 + H(i) * 0.8) + i * 2.4, d = s.r * (0.35 + 0.6 * H(i + 3)), x = s.x + Math.cos(b) * d, y = s.y + Math.sin(b) * d - 10; g.globalAlpha = 0.95 * o; g.fillStyle = i % 3 ? c1 : c2; g.beginPath(); g.ellipse(x, y, 6.5, 3.2, b * 2, 0, TAU); g.fill(); }
      else if (k === 'k_truonggiac') { g.globalAlpha = 0.85 * o; for (let i = 0; i < (s.evo ? 3 : 2); i++) mid(bt[0], bt[1], s.evo ? 58 : 48, '', s.x + (i - 0.5) * 32, s.y - 84 + Math.sin(t * 3 + i * 2) * 4); }
      g.globalAlpha = 1; return;
    }
    // đạn: vệt sáng thon phía sau rồi tới hình riêng
    if (k === 'k_quanvu') { for (let i = 0; i < 3; i++) { g.globalAlpha = [0.95, 0.5, 0.25][i] * o; g.fillStyle = i ? c1 : c2; const x = s.x - dx * i * 13, y = s.y - dy * i * 13; g.beginPath(); g.arc(x, y, s.r, a - 1.25, a + 1.25); g.arc(x - dx * s.r * 0.42, y - dy * s.r * 0.42, s.r * 0.98, a + 0.98, a - 0.98, true); g.fill(); } g.globalAlpha = 1; return; }
    if (!XOAY[k]) { const L = s.r * (TIEN[k] ? 5 : 2.6), w = s.r * (TIEN[k] ? 0.42 : 0.7); g.globalAlpha = 0.5 * o; g.fillStyle = c1; g.beginPath(); g.moveTo(s.x - dy * w, s.y + dx * w); g.lineTo(s.x - dx * L, s.y - dy * L); g.lineTo(s.x + dy * w, s.y - dx * w); g.fill(); g.globalAlpha = 0.9 * o; g.fillStyle = c2; g.beginPath(); g.moveTo(s.x - dy * w * 0.4, s.y + dx * w * 0.4); g.lineTo(s.x - dx * L * 0.7, s.y - dy * L * 0.7); g.lineTo(s.x + dy * w * 0.4, s.y - dx * w * 0.4); g.fill(); }
    else { g.globalAlpha = 0.7; for (let i = 0; i < 2; i++) cung(s.x, s.y, s.r * 0.95, t * XOAY[k] + i * Math.PI, t * XOAY[k] + i * Math.PI + 1.7, 3, i ? c1 : c2); }
    for (let i = 0; i < 3; i++) { const u = (t * 4 + H(s.id + i)) % 1; g.globalAlpha = (1 - u) * o; hat(i % 2 ? c1 : c2, s.x - dx * u * s.r * 3 + (H(i + s.id * 3) - 0.5) * s.r, s.y - dy * u * s.r * 3 + (H(i * 5 + s.id) - 0.5) * s.r, 5 * (1 - u) + 1); }
    g.globalAlpha = 1;
    if (TIEN[k]) { g.save(); g.translate(s.x, s.y); g.rotate(a); const q = Math.max(9, s.r) * (k === 'k_trieuvan' ? 1.1 : 1); g.strokeStyle = '#1d2b3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-q * 2.2, 0); g.lineTo(0, 0); g.stroke(); g.strokeStyle = c1; g.lineWidth = 3; g.stroke(); g.fillStyle = s.evo ? '#ffd84a' : c2; g.strokeStyle = '#1d2b3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(q * 1.3, 0); g.lineTo(-q * 0.1, -q * 0.55); g.lineTo(q * 0.15, 0); g.lineTo(-q * 0.1, q * 0.55); g.closePath(); g.stroke(); g.fill(); g.restore(); return; }
    if (k === 'k_vuongtuan' || k === 'k_nguyenco') { g.save(); g.translate(s.x, s.y + Math.sin(t * 7 + s.id) * 2); if (dx < 0) g.scale(-1, 1); mid(bt[0], bt[1], Math.min(k === 'k_nguyenco' ? 60 : 74, s.r * 2.2), look, 0, 0); g.restore(); return; } // thuyền, hạc: quay mặt theo hướng đi
    if (k === 'k_dangngai') return mid(bt[0], bt[1], s.r * 2.15, look, s.x, s.y, (dx < 0 ? -1 : 1) * t * 7 || 0.01);
    if (k === 'k_chunghoi') { g.globalAlpha = 0.85; mid(bt[0], bt[1], Math.min(30, s.r * 2.4), '', s.x, s.y, a || 0.01); g.globalAlpha = 1; return; } // nhiều thanh chụm lại nên vẽ nhỏ, không viền vàng, khỏi che quân
    if (k === 'k_camninh') { const q = s.p || S.players[s.o]; if (q) { g.strokeStyle = '#5b4a2a'; g.lineWidth = 4; g.setLineDash([7, 4]); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(s.x, s.y); g.stroke(); g.setLineDash([]); } }
    mid(bt[0], bt[1], s.r * 2.1, look, s.x, s.y, XOAY[k] ? t * XOAY[k] : k === 'k_camninh' ? a + 1.57 : NGANG[k] === 0 ? Math.sin(t * 14 + s.id) * 0.12 || 0.01 : 0);
  }

  // ---- phần sáng của từng phát đang bay ----
  function vet(ctx, s, S) {
    g = ctx; const t = S.t, v = Math.hypot(s.vx, s.vy) || 1, dx = s.vx / v, dy = s.vy / v;
    if (s.k === 'thuong') { // vệt sáng thon nhọn về sau + tia lửa xẹt
      const L = s.r * 4.6, w = s.r * 0.36; for (const [k, c, a] of [[1, s.evo ? '#ffb43c' : '#7fc4ff', 0.5], [0.45, '#ffffff', 0.8]]) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(s.x + dx * s.r * 0.6, s.y + dy * s.r * 0.6); g.lineTo(s.x - dy * w * k, s.y + dx * w * k); g.lineTo(s.x - dx * L, s.y - dy * L); g.lineTo(s.x + dy * w * k, s.y - dx * w * k); g.fill(); }
      for (let i = 0; i < 4; i++) { const u = (t * 5 + H(s.id + i)) % 1, d = (H(i + s.id * 2) - 0.5) * s.r; g.globalAlpha = 1 - u; hat(s.evo ? '#ffd257' : '#cfe8ff', s.x - dx * L * u - dy * d, s.y - dy * L * u + dx * d, 4.5 * (1 - u) + 1); }
    } else if (s.k === 'no') { const L = s.evo ? 62 : 44; g.globalAlpha = 0.55; g.fillStyle = s.evo ? '#ffb43c' : '#fff2cf'; g.beginPath(); g.moveTo(s.x - dy * 3, s.y + dx * 3); g.lineTo(s.x - dx * L, s.y - dy * L); g.lineTo(s.x + dy * 3, s.y - dx * 3); g.fill(); if (s.evo) sang('#ffd257', s.x, s.y, 12, 0.7); }
    else if (s.k === 'phi') { const c = s.evo ? '#ffd257' : '#d9ecf2'; for (let i = 0; i < 3; i++) { const a = t * 17 + i * TAU / 3; g.globalAlpha = 0.7; cung(s.x, s.y, s.r * (0.95 + 0.1 * i), a, a + 1.5, 2.5, c); } g.globalAlpha = 0.45; g.fillStyle = c; for (let i = 1; i < 6; i++) hat(c, s.x - s.vx * 0.016 * i, s.y - s.vy * 0.016 * i, 7 - i); }
    else if (s.k === 'phao') for (let i = 1; i < 8; i++) { const u = Math.max(0, s.u - i * 0.045), x = s.sx + (s.tx - s.sx) * u, y = s.y + (s.y - s.ty) * (s.u < 0.98 ? (s.u - u) / Math.max(0.02, 1 - s.u) : 0), z = Math.sin(u * Math.PI) * 110 * (s.z ? Math.min(1, s.z / (Math.sin(Math.min(1, s.u) * Math.PI) * 110 || 1)) : 1); if (!u) break; g.globalAlpha = 0.8 - i * 0.09; hat((s.evo ? CHIEN : KHOI)[Math.min(4, i * 0.6 | 0)], x + (H(s.id + i) - 0.5) * 7, y - z, (s.small ? 7 : 12) - i); }
    else if (s.k === 'ngua') for (let i = 0; i < 6; i++) { const u = (t * 3.4 + i / 6) % 1, f = s.tx >= s.sx ? -1 : 1; g.globalAlpha = 0.75 * (1 - u); hat((s.evo ? LUA : KHOI)[Math.min(4, u * 5 | 0)], s.x + f * (12 + u * 38), s.y + 12 - u * (s.evo ? 24 : 12) + (H(i) - 0.5) * 10, s.evo ? 9 * (1 - u) + 2 : 5 + u * 6); }
    else if (s.k === 'gio') { // lốc xoáy vẽ bằng các vòng nét mảnh nên nhìn xuyên qua được
      const o = Math.min(1, s.life * 2), n = 9, hh = s.r * 1.9, c = s.evo ? ['#ffd257', '#fff3b0', '#ffb43c'] : ['#7fe0d6', '#ffffff', '#4fb8b4'];
      for (let j = 0; j < n; j++) { const h = j / (n - 1), a = t * (11 - h * 4) + j * 1.3 + s.id, w = s.r * (0.16 + 0.62 * h), y = s.y + s.r * 0.6 - h * hh, x = s.x + Math.sin(t * 4 + h * 3 + s.id) * s.r * 0.14 * h; g.strokeStyle = c[j % 3]; g.lineWidth = 2 + h * 3; g.globalAlpha = 0.85 * o; g.beginPath(); g.ellipse(x, y, w, w * 0.3, 0, a, a + 3.6); g.stroke(); }
      for (let i = 0; i < 7; i++) { const u = (t * 0.9 + H(i + s.id)) % 1, a = t * 9 + i * 1.7, w = s.r * (0.2 + 0.7 * u); g.globalAlpha = o * (1 - u * 0.6); hat(i % 2 ? '#8a6b3c' : '#7fa35a', s.x + Math.cos(a) * w, s.y + s.r * 0.6 - u * hh + Math.sin(a) * w * 0.3, 5); }
    }
    g.globalAlpha = 1;
  }

  // ---- quanh người: bát quái kéo đuôi sáng, khiên năng lượng ----
  function quanh(ctx, q, S) {
    g = ctx; const t = S.t;
    if (q.weapons.doc) { const r = Sim.stat(q, 'doc').r; g.globalAlpha = 0.9; g.strokeStyle = q.weapons.doc.evo ? '#d9a2ff' : '#a6f078'; g.lineWidth = 2.5; g.setLineDash([5, 10]); g.lineDashOffset = -t * 24; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke(); g.setLineDash([]); } // tầm sương độc: chỉ một viền chấm trên quân
    if (q.weapons.batquai) { const s = Sim.stat(q, 'batquai'), c = q.weapons.batquai.evo ? '#ffd257' : '#8fe6ff'; for (let i = 0; i < s.n; i++) { const a = Sim.orbit(t, i, s.n); for (let j = 0; j < 5; j++) { g.globalAlpha = 0.6 - j * 0.11; cung(q.x, q.y, s.r, a - 0.09 * (j + 1) - 0.1, a - 0.09 * j - 0.1, 9 - j * 1.6, c); } sang(c, q.x + Math.cos(a) * s.r, q.y + Math.sin(a) * s.r, 27, 0.55); } }
    if (q.shield) { const y = q.y - 16; for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * TAU / 3; g.globalAlpha = 0.95; g.strokeStyle = i ? '#ffe08a' : '#ffffff'; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, y, 33, 42, 0, a, a + 1.5); g.stroke(); } g.globalAlpha = 0.35; g.strokeStyle = '#ffe08a'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 6 * TAU + t * 0.5; g[i ? 'lineTo' : 'moveTo'](q.x + Math.cos(a) * 29, y + Math.sin(a) * 38); } g.stroke(); }
    g.globalAlpha = 1;
  }

  // ---- hiệu ứng ngắn khi ra đòn; low = vẽ dưới chân quân địch ----
  function ngan(ctx, f, u, low) {
    g = ctx; const o = 1 - u;
    if (low) {
      if (f.k === 'ring') { sang(f.c, f.x, f.y, f.r * (0.5 + 0.5 * Math.sqrt(u)), 0.5 * o); return; }
      if (f.k === 'seo') { g.globalAlpha = 0.42 * Math.min(1, o * 2); g.fillStyle = '#2f2018'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + f.x, d = f.r * 0.5 * Math.sqrt(i / 9); g.beginPath(); g.ellipse(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.8, f.r * 0.22, f.r * 0.15, 0, 0, TAU); g.fill(); } if (u < 0.5) sang('#ff7a1f', f.x, f.y, f.r * 0.6, 0.7 * (1 - u * 2), 0.8); return; }
      if (f.k === 'bang') { // mặt đất đóng băng, gai băng mọc ra theo vòng
        const q = Math.min(1, u * 4), r = f.r * q, e = Math.min(1, o * 2.5); sang('#9fe0ff', f.x, f.y, r * 1.1, 0.6 * e); g.globalAlpha = 0.9 * e; g.strokeStyle = '#e6f8ff'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.2; let x = f.x, y = f.y; g.moveTo(x, y); for (let j = 1; j < 5; j++) { const b = a + (H(i * 7 + j) - 0.5) * 0.4; x = f.x + Math.cos(b) * r * j / 4; y = f.y + Math.sin(b) * r * j / 4; g.lineTo(x, y); } } g.stroke();
        for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, d = r * (i % 2 ? 0.97 : 0.7), h = (i % 2 ? 26 : 18) * q * (0.7 + H(i) * 0.6), x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d; g.fillStyle = '#5fb4e8'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + Math.cos(a) * 7, y - h); g.lineTo(x + 6, y); g.fill(); g.fillStyle = '#eafaff'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + Math.cos(a) * 7, y - h); g.lineTo(x - 1, y); g.fill(); } return; }
      if (f.k === 'roar') { const c = f.evo ? '#ffb43c' : '#fff2cf'; g.globalAlpha = 0.32 * o; g.fillStyle = c; g.beginPath(); g.moveTo(f.x, f.y); g.arc(f.x, f.y, f.r * Math.min(1, u * 1.6), f.a - f.w, f.a + f.w); g.fill(); return; }
      if (f.k === 'slash') { g.globalAlpha = 0.22 * o; g.fillStyle = f.m ? window.TuyetKy.MAU[f.m][0] : f.evo ? '#ffd257' : '#d8f5dc'; g.beginPath(); g.moveTo(f.x, f.y); g.arc(f.x, f.y, f.r, f.a - f.w, f.a + f.w); g.fill(); return; }
      if (f.k === 'bolt') { sang('#7fb7ff', f.x, f.y + 8, 46, 0.9 * o, 0.5); return; }
      return;
    }
    if (f.k === 'kytia') { // nhát đâm, đường kích: lưỡi sáng thon phóng ra rồi tắt
      const [c1, c2] = window.TuyetKy.MAU[f.m], q = Math.min(1, u * 3.2), L = f.r * q, dx = Math.cos(f.a), dy = Math.sin(f.a), w = f.w * (1 - u * 0.8), b = f.r * 0.5 * Math.max(0, u - 0.35);
      for (const [n, c, z] of [[1, c1, 0.75], [0.45, c2, 1]]) { g.globalAlpha = z * Math.min(1, o * 1.8); g.fillStyle = c; g.beginPath(); g.moveTo(f.x + dx * L, f.y + dy * L); g.lineTo(f.x + dx * L * 0.72 - dy * w * n, f.y + dy * L * 0.72 + dx * w * n); g.lineTo(f.x + dx * b, f.y + dy * b); g.lineTo(f.x + dx * L * 0.72 + dy * w * n, f.y + dy * L * 0.72 - dx * w * n); g.fill(); }
    } else if (f.k === 'kyroi') { // roi sắt: cong rồi duỗi thẳng, đầu roi nổ lửa
      const [c1, c2] = window.TuyetKy.MAU[f.m], q = Math.min(1, u * 2.4), uon = f.w * (1 - q) * 1.5, P = []; for (let i = 0; i <= 14; i++) { const v = i / 14, b = f.a + uon * v + Math.sin(v * 7 - u * 16) * 0.09 * v, r = f.r * v * (0.55 + 0.45 * q); P.push([f.x + Math.cos(b) * r, f.y + Math.sin(b) * r]); }
      g.lineCap = 'round'; for (const [w, c] of [[7, '#2a1408'], [4, c1], [1.6, c2]]) { g.globalAlpha = Math.min(1, o * 2); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach((z, i) => g[i ? 'lineTo' : 'moveTo'](z[0], z[1])); g.stroke(); } g.lineCap = 'butt'; if (q === 1) { const z = P[14]; g.globalAlpha = o; g.strokeStyle = c2; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + f.a; g.moveTo(z[0] + Math.cos(b) * 7, z[1] + Math.sin(b) * 7); g.lineTo(z[0] + Math.cos(b) * 20, z[1] + Math.sin(b) * 20); } g.stroke(); }
    } else if (f.k === 'kychem') { const [c1, c2] = window.TuyetKy.MAU[f.m]; for (let i = 0; i < 2; i++) { const a = f.a + i * 1.2, dx = Math.cos(a), dy = Math.sin(a), L = f.r * (0.5 + u * 0.7), w = 5 * o; g.globalAlpha = o; g.fillStyle = i ? c1 : c2; g.beginPath(); g.moveTo(f.x + dx * L, f.y + dy * L); g.lineTo(f.x - dy * w, f.y + dx * w); g.lineTo(f.x - dx * L, f.y - dy * L); g.lineTo(f.x + dy * w, f.y - dx * w); g.fill(); } }
    else if (f.k === 'kiem') { const h = 70 * Math.min(1, u * 5) * (u > 0.7 ? (1 - u) / 0.3 : 1), [c1, c2] = window.TuyetKy.MAU[f.m]; g.globalAlpha = 0.95; g.fillStyle = '#1d2b3a'; g.beginPath(); g.moveTo(f.x - 9, f.y + 8); g.lineTo(f.x, f.y - h - 5); g.lineTo(f.x + 9, f.y + 8); g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(f.x - 6, f.y + 6); g.lineTo(f.x, f.y - h); g.lineTo(f.x + 6, f.y + 6); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(f.x - 6, f.y + 6); g.lineTo(f.x, f.y - h); g.lineTo(f.x, f.y + 6); g.fill(); }
    else if (f.k === 'ring') { g.globalAlpha = o; cung(f.x, f.y, f.r * (0.4 + 0.6 * Math.sqrt(u)), 0, TAU, 5 * o + 1, f.c); if (u < 0.35) { g.globalAlpha = 0.8 * (1 - u / 0.35); cung(f.x, f.y, f.r * (0.2 + u), 0, TAU, 2, '#ffffff'); } }
    else if (f.k === 'bang') { if (u < 0.25) { g.globalAlpha = 1 - u * 4; cung(f.x, f.y, f.r * u * 4, 0, TAU, 4, '#ffffff'); } }
    else if (f.k === 'slash') { // lưỡi sáng mảnh chạy theo cung, đuôi mờ dần
      const n = f.evo ? 26 : 16, dau = Math.min(1, u * 1.9), a0 = f.a - f.w, W = f.w * 2, dai = f.evo ? 0.55 : 0.75, day = Math.min(24, f.r * 0.16), c = f.m ? window.TuyetKy.MAU[f.m] : f.evo ? ['#ff9a2e', '#ffe9a0'] : ['#4fd08a', '#f2fff4'];
      for (let v = 0; v < (f.evo ? 2 : 1); v++) for (let i = 0; i < n; i++) { const k = i / n, q = dau - dai * (1 - k), q2 = q + dai / n + 0.004; if (q < 0) continue; const x = a0 + W * q + v * Math.PI, y = a0 + W * q2 + v * Math.PI, z = k * k * (u > 0.53 ? (1 - u) / 0.47 : 1); g.globalAlpha = 0.75 * z; cung(f.x, f.y, f.r * 0.9 - day * 0.25, x, y, day * k, c[0]); g.globalAlpha = z; cung(f.x, f.y, f.r * 0.95, x, y, 1 + 4 * k, c[1]); }
    } else if (f.k === 'roar') { const c = f.evo ? '#ffd257' : '#fff8e2'; for (let i = 0; i < 4; i++) { const q = u * 1.3 - i * 0.12; if (q <= 0 || q > 1) continue; g.globalAlpha = 1 - q; g.strokeStyle = c; g.lineWidth = 4 * (1 - q) + 1.5; g.beginPath(); for (let j = 0; j <= 30; j++) { const a = f.a - f.w + f.w * 2 * j / 30, r = f.r * q + (j % 2 ? 5 : -5) * (1 - q); g[j ? 'lineTo' : 'moveTo'](f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); } g.stroke(); } }
    else if (f.k === 'bolt') { // tia chính có quầng, hai nhánh rẽ, chớp giật
      if (u > 0.3 && u < 0.45) return; const P = [[f.x2, f.y2]]; for (let i = 1; i < 7; i++) P.push([f.x2 + (f.x - f.x2) * i / 7 + f.z[i], f.y2 + (f.y - f.y2) * i / 7 + f.z[7 - i]]); P.push([f.x, f.y]); g.lineJoin = 'round';
      for (const [w, c, a] of [[10, '#4f8dff', 0.35], [4.5, '#9fd0ff', 0.9], [2, '#ffffff', 1]]) { g.globalAlpha = a * o; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (w < 9) for (const i of [2, 4]) { g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i][0] + f.z[i] * 2.2, P[i][1] + 16); g.lineTo(P[i][0] + f.z[i] * 3.4, P[i][1] + 38); } g.stroke(); }
    } else if (f.k === 'chop') { g.globalAlpha = o; g.strokeStyle = f.c; g.lineWidth = 3 * o + 0.5; const r = f.r * (0.4 + 0.6 * u); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + f.x; g.moveTo(f.x + Math.cos(a) * r * 0.35, f.y + Math.sin(a) * r * 0.35); g.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); } g.stroke(); }
    else if (f.k === 'khoi') { g.globalAlpha = 0.38 * o; hat(f.c, f.x, f.y, f.s * (0.6 + u)); }
    else { g.globalAlpha = Math.min(1, o * 1.6); hat(f.c, f.x, f.y, (f.s || 5) * (0.4 + 0.6 * o)); }
  }
  window.HieuUng = { ky, kyNen, quen() { for (const k in glows) delete glows[k]; }, nen, vet, quanh, ngan, LUA, KHOI };
})();
