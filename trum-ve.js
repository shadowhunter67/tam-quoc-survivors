// Vẽ đòn của mọi trùm: mỗi trùm một biểu tượng (đạn và vùng đất cùng dùng) và một loại hoa văn. Luật ở sim.js, trum.js. Nạp trước view.js và wiki.js.
// Viền báo nguy hiểm (nét đen, vàng, vạch đỏ chạy) giống nhau ở mọi trùm để người chơi luôn nhận ra chỗ phải né.
(function () {
  'use strict';
  const TAU = Math.PI * 2, san = {}, MAU = window.TuyetKy.MAU;
  const rang = () => { let s = ''; for (let i = 0; i < 32; i++) { const r = i % 4 < 2 ? 19 : 14, a = (i + 0.5) / 32 * TAU; s += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } return s + 'ZM6 0A6 6 0 1 0 -6 0A6 6 0 1 0 6 0Z'; };
  const HINH = { // khung 40x40, tâm ở giữa, mũi quay sang phải
    co: 'M-20-2H-4V-14L16-10L10-3L20 1L-4 4V2H-20ZM-1-10V0L12-0L6-3L10-8Z', sach: 'M-16-14H14L18-10V14H-16ZM-12-10V10H-9V-10ZM-5-8V-5H12V-8ZM-5-1V2H12V-1ZM-5 6V9H8V6Z', xoay: 'M18-4Q8-18-8-14Q-20-8-17 4Q-10-6 2-6Q10-5 9 2Q6 8-1 5Q-4 12 4 14Q18 14 18-4ZM-14 9Q-8 18 4 18Q-4 15-6 9Z', khien: 'M18 0A18 18 0 1 0-18 0A18 18 0 1 0 18 0ZM11-3L4-4L0-12L-4-4L-11-3L-6 2L-8 10L0 6L8 10L6 2Z', phi: 'M20 0L4-7L-2-3L-8-3L-10-6L-19-6L-15 0L-19 6L-10 6L-8 3L-2 3L4 7Z', amduong: 'M18 0A18 18 0 1 0-18 0A18 18 0 1 0 18 0ZM0-15Q9-12 7-4Q4 1-2 2Q-9 5-6 14Q-16 10-15-1Q-13-13 0-15ZM8 6A3 3 0 1 0 2 6A3 3 0 1 0 8 6Z', bua2: 'M-17 9L4-13Q15-14 19-6Q12-7 8-3L-9 14ZM-12 9L-9 11L5-3L3-6Z', sao: 'M-20-4H16L20-6V6L16 4H-20ZM-14-1.5H-11V1.5H-14ZM-6-1.5H-3V1.5H-6ZM2-1.5H5V1.5H2ZM10-1.5H13V1.5H10Z', matna: 'M-15-15Q0-9 15-15Q19 6 0 18Q-19 6-15-15ZM-10-4L-3-1Q-6 4-10-4ZM10-4L3-1Q6 4 10-4ZM-6 7Q0 11 6 7Q0 14-6 7Z',
    kiem: 'M19 0L11-4H-8V-10H-12V-3H-19V3H-12V10H-8V4H11Z', trang: 'M-4-18Q20-12 18 0Q20 12-4 18Q8 8 8 0Q8-8-4-18Z', mau: 'M20 0L10-6L4-3L-2-7L-8-2H-20V2H-8L-2 7L4 3L10 6Z', thuong: 'M20 0L8-6L4-2H1L-5-9L-3-2H-20V2H-3L-5 9L1 2H4L8 6Z',
    quat: 'M-19-2L-4-4Q-2-17 8-17Q18-12 19 0Q18 12 8 17Q-2 17-4 4L-19 2ZM2-9L13-8L15-6L3-6ZM2 6L15 6L13 8L2 9ZM3-1.5H17V1.5H3Z', mong: 'M12-15Q-18-19-18 0Q-18 19 12 15V7Q-8 10-8 0Q-8-10 12-7Z', ten: 'M20 0L8-7L10-2H-12L-17-8H-20L-15 0L-20 8H-17L-12 2H10L8 7Z', dao: 'M-18 13Q-20-5 0-14Q12-18 19-14Q7-8 1 2Q-4 11-9 16Z',
    rang: rang(), mat: 'M-19 0Q0-18 19 0Q0 18-19 0ZM6 0A6 6 0 1 0 -6 0A6 6 0 1 0 6 0Z', tieu: 'M0-19L4-4L19 0L4 4L0 19L-4 4L-19 0L-4-4Z', kich: 'M20 0L11-5V-2H6Q9-12-1-16Q3-8 0-2H-20V2H0Q3 8-1 16Q9 12 6 2H11V5Z', da: 'M-8-17L8-16L18-5L15 10L3 18L-13 13L-19-2ZM-6-9L-10 1L-7 1L-3-8ZM6-2L10 6L12 4L9-3Z',
    an: 'M0-19L19 0L0 19L-19 0ZM0-10L-10 0L0 10L10 0ZM0-4L4 0L0 4L-4 0Z', bang: 'M20 0L5-8L-17-6L-9 0L-17 6L5 8ZM12 0L3 3L-3 0L3-3Z', vuot: 'M18-9Q0-16-17-11Q0-9 8-5ZM20 0Q0-5-18 0Q0 5 20 0ZM18 9Q0 16-17 11Q0 9 8 5Z', lua: 'M19 0Q8-13-4-12Q2-8-8-6L-19-13Q-12-3-19 0Q-12 3-19 13L-8 6Q2 8-4 12Q8 13 19 0ZM11 0Q3 5-7 0Q3-5 11 0Z',
    neo: 'M19 0Q15-15 1-17L5-9Q9-7 10-2H-10Q-13-7-17-4Q-21 0-17 4Q-13 7-10 2H10Q9 7 5 9L1 17Q15 15 19 0Z', hoa: 'M19 0Q8-15-14-8L-8 0L-14 8Q8 15 19 0ZM10 0L-3 2V-2Z', hu: 'M-16-7H-10Q-3-16 9-13Q19-7 19 0Q19 7 9 13Q-3 16-10 7H-16ZM0-7H6V7H0Z', bua: 'M-19-9H14L19 0L14 9H-19ZM9-2L-3-6L-1 0L-13-2L2 6L0 1Z', la: 'M20 0Q6-15-12-9Q-16-4-20-1V1Q-16 4-12 9Q6 15 20 0ZM12 0L-10 1V-1Z',
    trien: 'M-16-16H16V16H-16ZM-10-10V10H10V-10ZM-6-6H6V-2H-2V6H-6ZM2 2H6V6H2Z', tre: 'M20-2L15-6H6V-8H3V-6H-7V-8H-10V-6H-19V6H-10V8H-7V6H3V8H6V6H12Z', song: 'M-19 12Q-15-15 4-15Q19-13 19 2Q12-7 6-4Q1 3 10 12Z', bia: 'M-18-11H10Q19-9 19 0Q19 9 10 11H-18ZM-11-5V-2H9V-5ZM-11 2V5H5V2Z', roi: 'M-20 5Q-11-14 0-3Q8 7 14-5L20 0Q10 18-2 6Q-10-4-15 9Z', hac: 'M20-2L9-3Q4-15-11-18Q-4-8-4-3L-19 0L-4 3Q-4 8-11 18Q4 15 9 3L20 1Z',
  };
  // tướng: [biểu tượng, hoa văn, đạn có xoay tròn không]
  const KIEU = {
    luubi: ['kiem', 'thep'], quanvu: ['trang', 'thep'], truongphi: ['mau', 'thep'], trieuvan: ['thuong', 'gio'], gialuong: ['quat', 'tran'], macsieu: ['mong', 'dat'], hoangtrung: ['ten', 'set'], nguydien: ['dao', 'thep', 1], nguyetanh: ['rang', 'tran', 1], taothao: ['kiem', 'dat'], hahaudon: ['mat', 'lua'], truonglieu: ['tieu', 'gio', 1], dienvi: ['kich', 'thep', 1], huachu: ['da', 'dat', 1], tumay: ['an', 'doc', 1], quachgia: ['bang', 'bang'],
    tonsach: ['thuong', 'thep'], tonquyen: ['vuot', 'dat'], chudu: ['lua', 'lua'], lucton: ['lua', 'doc'], camninh: ['neo', 'nuoc'], thuonghuong: ['ten', 'la'], lubo: ['kich', 'set'], dieuthuyen: ['hoa', 'gio'], dongtrac: ['hu', 'doc', 1], vienthieu: ['ten', 'tran'], truonggiac: ['bua', 'set'], hoada: ['la', 'la'], tumaviem: ['trien', 'tran', 1], doduc: ['tre', 'la'], vuongtuan: ['song', 'nuoc'], duongho: ['bia', 'nuoc'], dangngai: ['da', 'thep', 1], chunghoi: ['kiem', 'doc'], vanuong: ['roi', 'lua'], nguyenco: ['hac', 'bang'],
    tonkien: ['co', 'thep'], thaisutu: ['kich', 'nuoc'], lamong: ['sach', 'thep'], tieukieu: ['xoay', 'gio', 1], manhhoach: ['khien', 'dat', 1], chucdung: ['phi', 'lua'], tatu: ['amduong', 'tran', 1], hoahung: ['bua2', 'thep', 1], truongcap: ['vuot', 'gio'], chanco: ['sao', 'nuoc'], giahu: ['matna', 'doc'], khuongduy: ['mau', 'gio'],
  };
  const P = {}, duongHinh = k => P[k] || (P[k] = new Path2D(HINH[k])), khung = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // hoa văn phủ trong vòng tròn bán kính 60, nét màu sáng của tướng
  const HOA = {
    lua(x) { for (let i = 0; i < 12; i++) { x.save(); x.rotate(i / 12 * TAU); x.beginPath(); x.moveTo(59, -14); x.quadraticCurveTo(44, -8, 30 + i % 2 * 8, 2); x.quadraticCurveTo(46, 4, 59, 14); x.fill(); x.restore(); } },
    thep(x) { x.lineWidth = 3; for (let i = -3; i < 4; i++) { const y = i * 16, w = Math.sqrt(3400 - y * y); x.beginPath(); x.moveTo(-w, y + 8); x.lineTo(w, y - 8); x.stroke(); } },
    gio(x) { x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i / 4 * TAU); x.beginPath(); for (let j = 0; j < 14; j++) { const r = 24 + j * 2.5, a = j * 0.13; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); x.restore(); } },
    set(x) { x.lineWidth = 4; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i / 6 * TAU); x.beginPath(); x.moveTo(26, 0); x.lineTo(36, 7); x.lineTo(42, -6); x.lineTo(59, 3); x.stroke(); x.restore(); } },
    bang(x) { x.lineWidth = 4; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i / 6 * TAU); x.beginPath(); x.moveTo(24, 0); x.lineTo(58, 0); for (const r of [36, 47]) for (const s of [-1, 1]) { x.moveTo(r, 0); x.lineTo(r + 8, 9 * s); } x.stroke(); x.restore(); } },
    doc(x) { for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 28 + (i * 7) % 27, q = 3 + i % 4 * 1.8; x.lineWidth = 2.5; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, q, 0, TAU); i % 3 ? x.stroke() : x.fill(); } },
    dat(x) { x.lineWidth = 4; for (let i = 0; i < 7; i++) { x.save(); x.rotate(i / 7 * TAU + i % 2 * 0.2); x.beginPath(); x.moveTo(24, 0); x.lineTo(34, 6); x.lineTo(43, -3); x.lineTo(58, 5); x.moveTo(43, -3); x.lineTo(52, -13); x.stroke(); x.restore(); } },
    nuoc(x) { x.lineWidth = 3.5; for (const r of [32, 44, 55]) { x.beginPath(); for (let a = 0; a <= TAU + 0.01; a += 0.1) { const q = r + Math.sin(a * 9 + r) * 3; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.stroke(); } },
    tran(x) { x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, 32, 0, TAU); x.stroke(); for (let i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * TAU); for (let j = 0; j < 3; j++) { const u = 37 + j * 7; if (i >> j & 1) x.fillRect(u, -12, 4, 24); else { x.fillRect(u, -12, 4, 10); x.fillRect(u, 2, 4, 10); } } x.restore(); } },
    la(x) { for (let i = 0; i < 9; i++) { x.save(); x.rotate(i / 9 * TAU); x.translate(43, 0); x.rotate(0.5); x.beginPath(); x.moveTo(-14, 0); x.quadraticCurveTo(0, -11, 15, 0); x.quadraticCurveTo(0, 11, -14, 0); x.fill(); x.restore(); } },
  };
  function bieu(lord, che) { // che 0: biểu tượng làm đạn, viền đen và quầng đỏ; 1: hoa văn kèm biểu tượng cho vùng tròn; 2: riêng biểu tượng cho vệt dài
    const k = lord + che; if (san[k]) return san[k]; const [h] = KIEU[lord] || KIEU.lubo, [m1, m2] = MAU['k_' + lord] || ['#d8203a', '#ffffff'], c = san[k] = khung(128, 128), x = c.getContext('2d'), p = duongHinh(h); x.translate(64, 64); x.lineJoin = x.lineCap = 'round';
    if (che === 0) { const d = x.createRadialGradient(0, 0, 8, 0, 0, 62); d.addColorStop(0, '#ff2a12e8'); d.addColorStop(0.6, '#ff2a1270'); d.addColorStop(1, '#ff2a1200'); x.fillStyle = d; x.fillRect(-64, -64, 128, 128); x.scale(2.25, 2.25); x.strokeStyle = '#1d0504'; x.lineWidth = 6; x.stroke(p); x.strokeStyle = '#ffffff'; x.lineWidth = 2.6; x.stroke(p); const q = x.createLinearGradient(-18, 0, 18, 0); q.addColorStop(0, m1); q.addColorStop(0.75, m2); x.fillStyle = q; x.fill(p, 'evenodd'); return c; }
    if (che === 1) { x.fillStyle = x.strokeStyle = m2; x.globalAlpha = 0.62; HOA[KIEU[lord][1]](x); x.globalAlpha = 1; }
    const s = che === 1 ? 1.05 : 2.2; x.scale(s, s); x.strokeStyle = '#1d0504'; x.lineWidth = che === 1 ? 5 : 3.6; x.stroke(p); x.fillStyle = m2; x.fill(p, 'evenodd'); return c;
  }
  const dan1 = (g, im, x, y, s, r) => { g.save(); g.translate(x, y); if (r) g.rotate(r); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); };
  function dan(g, C, s, lord) { // một viên đạn của trùm; đang treo thì nhấp nháy tại chỗ
    const a = s.a !== undefined ? s.a : Math.atan2(s.vy || 0, s.vx || 1), xoay = (KIEU[lord] || [])[2]; g.globalAlpha = 1;
    dan1(g, bieu(lord, 0), s.x, s.y, s.cho > 0 ? 46 + 5 * Math.sin((C.calm ? 0 : C.t) * 16) : 46, xoay ? (C.calm ? 0 : C.t * 9 + s.id) : a);
  }
  function duong(g, h, u) { // đường bao của vùng, u: phần đã đầy 0..1
    g.beginPath(); if (!h.kieu) return g.arc(h.x, h.y, Math.max(0, h.r * u), 0, TAU);
    if (h.kieu === 1) { const c = Math.cos(h.a), n = Math.sin(h.a), d = h.d * u, ex = h.x + c * d, ey = h.y + n * d; g.arc(h.x, h.y, h.r, h.a + Math.PI / 2, h.a - Math.PI / 2); g.arc(ex, ey, h.r, h.a - Math.PI / 2, h.a + Math.PI / 2); return g.closePath(); }
    if (h.kieu === 2) { const R = h.trong + (h.r - h.trong) * u; g.arc(h.x, h.y, R, 0, TAU); g.moveTo(h.x + h.trong, h.y); g.arc(h.x, h.y, h.trong, 0, TAU, true); return; }
    g.moveTo(h.x, h.y); g.arc(h.x, h.y, h.r * u, h.a - h.goc, h.a + h.goc); g.closePath();
  }
  function rai(g, h, im, co, f) { // rải biểu tượng dọc vùng
    if (h.kieu === 1) { const b = Math.max(34, h.r * 2.3), n = Math.max(1, Math.round(h.d / b)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * h.d; f(h.x + Math.cos(h.a) * u, h.y + Math.sin(h.a) * u, h.a); } }
    else if (h.kieu === 2) { const R = (h.r + h.trong) / 2, n = Math.max(6, Math.round(R * TAU / (co * 1.9))); for (let i = 0; i < n; i++) { const a = i / n * TAU; f(h.x + Math.cos(a) * R, h.y + Math.sin(a) * R, a); } }
    else if (!h.kieu) f(h.x, h.y, 0);
    else for (let j = 1; j < 4; j++) for (let i = 0; i < j; i++) { const a = h.a + (j > 1 ? (i / (j - 1) - 0.5) * h.goc * 1.25 : 0), R = h.r * (0.12 + j * 0.24); f(h.x + Math.cos(a) * R, h.y + Math.sin(a) * R, a); }
  }
  function nen(g, C, h, lord) { // phần nằm dưới chân quân
    const [m1, m2] = MAU['k_' + lord] || ['#d8203a', '#ffffff'], u = Math.min(1, 1 - Math.max(0, h.t / h.T));
    g.globalAlpha = 0.16 + 0.18 * u; g.fillStyle = '#7a0a04'; duong(g, h, 1); g.fill(); g.globalAlpha = 0.16 + 0.34 * u * u; /* còn lâu mới nổ thì mờ, để thấy chỗ nào nổ trước */ g.fillStyle = m1; g.fill(); g.globalAlpha = 0.3; duong(g, h, u); g.fillStyle = m1; g.fill();
    g.globalAlpha = 0.5 + 0.5 * u; if (!h.kieu) { const s = h.r * 2 * 128 / 124; dan1(g, bieu(lord, 1), h.x, h.y, s, C.calm ? 0 : Math.sin(h.x) * 3 + C.t * 0.5); }
    else { const co = h.kieu === 1 ? Math.min(46, h.r * 1.9) : 40, im = bieu(lord, 2); rai(g, h, im, co, (x, y, a) => dan1(g, im, x, y, co, a)); } g.globalAlpha = 1;
  }
  function vien(g, h, t, minh) { if (minh) { g.globalAlpha = 0.16 + 0.08 * Math.sin(t * 14); g.fillStyle = '#ff2a14'; duong(g, h, 1); g.fill(); } // mình đang đứng trong vùng: tô đỏ nhấp nháy đè lên hiệu ứng
    // viền báo nguy hiểm, vẽ đè lên mọi hiệu ứng, chỉ có nét
    const u = Math.min(1, 1 - Math.max(0, h.t / h.T)); g.globalAlpha = 1; g.lineJoin = 'round'; duong(g, h, 1); for (const [c, w] of [['#2a0403', 6.5], [u > 0.72 ? '#ffffff' : '#ffc83d', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    g.strokeStyle = '#ff4a30'; g.lineWidth = 4; g.beginPath();
    if (h.kieu === 1) { const c = Math.cos(h.a), n = Math.sin(h.a), q = h.r * 0.72; for (const s of [-1, 1]) { g.moveTo(h.x - n * q * s, h.y + c * q * s); g.lineTo(h.x - n * q * s + c * h.d * u, h.y + c * q * s + n * h.d * u); } } else if (h.kieu === 3) g.arc(h.x, h.y, Math.max(1, h.r * u), h.a - h.goc, h.a + h.goc); else if (h.kieu === 2) g.arc(h.x, h.y, h.trong + (h.r - h.trong) * u, 0, TAU);
    g.stroke();
  }
  function no(g, f, u) { // lóe lên đúng hình của vùng lúc nổ
    const lord = f.m.slice(2), [m1, m2] = MAU[f.m] || ['#d8203a', '#ffffff'], o = 1 - u; g.globalAlpha = 0.6 * o; g.fillStyle = m2; duong(g, f, 1); g.fill(); g.globalAlpha = o; g.strokeStyle = m1; g.lineWidth = 9 * o + 1; g.stroke(); const im = bieu(lord, 2), co = 34 + 34 * u; rai(g, f, im, 44, (x, y, a) => dan1(g, im, x, y, co, a)); g.globalAlpha = 1;
  }
  function lan(g, C, e, dai, lord) { // biểu tượng của trùm chạy dọc làn lao
    const a = Math.atan2(e.ay, e.ax), im = bieu(lord, 2), co = Math.min(44, e.r * 1.3); for (let i = 0; i < 3; i++) { const u = ((C.calm ? 0 : C.t * 260) + (i + 0.5) * dai / 3) % dai; g.globalAlpha = Math.min(1, u / 40) * (1 - u / dai * 0.6); dan1(g, im, e.x + Math.cos(a) * u, e.y + Math.sin(a) * u, co, a); } g.globalAlpha = 1;
  }
  function anh(lord, co) { return `<img alt="" width="${co}" height="${co}" src="${bieu(lord, 0).toDataURL()}">`; }
  window.TrumVe = { KIEU, dan, lan, nen, vien, no, anh, quen() { for (const k in san) delete san[k]; } };
})();
