// Biến cố giữa trận (thử ở trận 4 Xích Bích từ 2026-12-27): luật và hình vẽ. Nạp TRƯỚC sim.js. Trận nào có trường `bienco` trong DIFFS thì mới có.
// Làm thì được thưởng, bỏ qua thì tự tan, KHÔNG có hình phạt nào: người dùng cho phép treo máy.
(function (root) {
  'use strict';
  const DT = 1 / 60, TAU = Math.PI * 2, LUC = [70, 128, 186], HAN = 38; // giây bắt đầu, và mỗi biến cố kéo dài tối đa bao lâu (xong trước khi trùm ra ở giây 240)
  const DAN = 95, GOI = 4, HO = 170, DUONG = 850, XE = 125; // bán kính đàn, giây đứng gọi gió, tầm hộ tống, quãng đường, tốc độ ngựa
  const TIN = {
    adau: { ten: 'Hộ tống A Đẩu', ngan: 'A Đẩu', mo: 'Hộ tống A Đẩu! Lại gần để ngựa chạy về cờ', xong: 'A Đẩu đã về trại an toàn!', lam: 'Đi cùng con ngựa chở A Đẩu tới lá cờ. Ngựa chỉ chạy khi bạn ở trong vòng xanh, và dọc đường có phục binh', thuong: 'một rương bạc và hồi 20% máu' },
    gio: { ten: 'Gọi gió đông', ngan: 'Đàn Thất Tinh', mo: 'Vào đàn Thất Tinh gọi gió đông!', xong: 'Gió đông nổi lên, lửa thiêu Xích Bích!', lam: 'Đứng trong đàn Thất Tinh đủ ' + GOI + ' giây, rời ra không mất phần đã gọi', thuong: 'lửa quét từ đông sang tây, thiêu sạch quân thường trên đường đi, quái tinh nhuệ mất nửa máu, kèm một đồng vàng lớn' },
    trong: { ten: 'Phá trống trận', ngan: 'Trống trận', mo: 'Phá trống trận! Hạ cả 3 trống', xong: 'Trống vỡ, quân địch rối loạn!', lam: 'Hạ ba người đánh trống đứng quanh chỗ bạn, họ không rời chỗ', thuong: 'một rương đồng, mọi quân thường choáng 1,5 giây rồi chậm một nửa trong 10 giây' },
  };
  const gan = (S, o, r) => S.live.filter(p => !p.dead && Math.hypot(p.x - o.x, p.y - o.y) < r);
  // những chỗ cần tới, để vẽ mũi tên, chấm bản đồ và cho người chơi máy
  function diem(S) {
    const b = S.bc; if (!b) return []; if (b.k === 'trong') return S.enemies.filter(e => e.bc && !e.dead);
    return [b.k === 'adau' && b.di && Math.hypot(S.p.x - b.x, S.p.y - b.y) < HO ? { x: b.x2, y: b.y2 } : b];
  }
  function tao({ spawn, drop, hurt, hoiDoi }) {
    function mo(S, k) {
      const p = S.live[S.rnd() * S.live.length | 0] || S.p, a = S.rnd() * TAU, b = S.bc = { k, x: p.x + Math.cos(a) * 330, y: p.y + Math.sin(a) * 330, t: HAN, n: 0, di: false };
      if (k === 'adau') { const c = a + (S.rnd() - 0.5) * 1.6; b.x0 = b.x; b.y0 = b.y; b.x2 = b.x + Math.cos(c) * DUONG; b.y2 = b.y + Math.sin(c) * DUONG; b.tuong = S.players.some(q => q.char === 'trieuvan') ? 'truongphi' : 'trieuvan'; }
      if (k === 'trong') for (let i = 0; i < 3; i++) { const e = spawn(S, 'trong', p.x + Math.cos(a + i * TAU / 3) * 330, p.y + Math.sin(a + i * TAU / 3) * 330, true); e.bc = 1; e.nx = e.x; e.ny = e.y; e.hp = e.maxHp *= 0.5; }
      S.events.push({ k: 'bcmo', m: k });
    }
    const thuong = (S, x, y, box) => { drop(S, { x, y, v: 0, box }); };
    function xong(S) {
      const b = S.bc; S.bc = null; S.bcXong.push(b.k); S.events.push({ k: 'bcxong', m: b.k, bx: b.x, by: b.y });
      if (b.k === 'adau') { thuong(S, b.x, b.y, 2); hoiDoi(S, 0.2); }
      else if (b.k === 'gio') { drop(S, { x: b.x, y: b.y + 30, v: 0, coin: 5 }); S.lua = { x: b.x, y: b.y, s: -820 }; }
      else { const p = S.live[0] || S.p; thuong(S, p.x + 60, p.y, 1); for (const e of S.enemies) if (e.type !== 'boss' && !e.dead) { e.stun = Math.max(e.stun, 1.5); e.slow = Math.max(e.slow, 11.5); e.slowBy = Math.max(e.slowBy, 0.5); } }
    }
    function buocLua(S) { // bức tường lửa đi từ đông sang tây; s là quãng đã đi tính từ đàn
      const L = S.lua; L.s += 520 * DT; const p = S.live[0] || S.p;
      for (const e of S.enemies) { if (e.dead || e.type === 'boss' || e.lua || Math.abs(e.y - L.y) > 620) continue; const u = L.x - e.x; if (u < L.s && u > L.s - 110) { e.lua = 1; hurt(S, p, e, e.maxHp * (e.tinh ? 0.5 : 1.01), e.x + 20, e.y, { quiet: true, dot: true }); } }
      if (L.s > 820) { S.lua = null; for (const e of S.enemies) e.lua = 0; }
    }
    return S => { // gọi mỗi bước
      if (!S.D.bienco) return; if (!S.bcHang) { const L = Object.keys(TIN); S.bcHang = []; S.bcXong = []; while (L.length) S.bcHang.push(L.splice(S.rnd() * L.length | 0, 1)[0]); }
      if (S.lua) buocLua(S); const b = S.bc;
      if (!b) { if (S.bcHang.length && S.t >= LUC[LUC.length - S.bcHang.length] && !S.boss) mo(S, S.bcHang.shift()); return; }
      if ((b.t -= DT) <= 0 || S.boss) { S.bc = null; for (const e of S.enemies) if (e.bc) e.dead = true; return; } // hết giờ: tự tan, không mất gì
      if (b.k === 'trong') { let n = 0; for (const e of S.enemies) if (e.bc && !e.dead) { n++; e.x = e.nx; e.y = e.ny; } b.n = 3 - n; if (!n) xong(S); return; }
      if (b.k === 'gio') { if (gan(S, b, DAN).length && (b.n += DT) >= GOI) xong(S); return; }
      b.chay = gan(S, b, HO).length > 0; if (!b.chay) return;
      if (!b.di) { b.di = true; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; spawn(S, i % 3 ? 'tot' : 'soi', b.x + Math.cos(a) * 400, b.y + Math.sin(a) * 400); } S.events.push({ k: 'bcphuc' }); }
      const dx = b.x2 - b.x, dy = b.y2 - b.y, d = Math.hypot(dx, dy); if (d < 12) return xong(S); b.x += dx / d * XE * DT; b.y += dy / d * XE * DT; b.n = 1 - d / DUONG;
    };
  }

  // ---- hình vẽ, chỉ dùng trong trình duyệt. Mọi thứ nằm dưới chân quân, không che quái ----
  const XANH = '#35e6c0', VANG = '#ffd257', TOI = '#1d0806';
  function chu(g, t, x, y, m) { g.font = '700 14px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = TOI; g.strokeText(t, x, y); g.fillStyle = m || '#fff2cf'; g.fillText(t, x, y); }
  function vong(g, x, y, r, m, u) { g.lineWidth = 6; g.strokeStyle = TOI + '99'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = m; g.setLineDash([14, 9]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.setLineDash([]); if (u > 0) { g.lineWidth = 6; g.strokeStyle = VANG; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, u) * TAU); g.stroke(); } }
  function co(g, x, y, h, m, t) { g.fillStyle = TOI; g.fillRect(x - 2.5, y - h - 2, 5, h + 4); g.fillStyle = '#b98b4a'; g.fillRect(x - 1.2, y - h, 2.4, h); const s = Math.sin(t * 5 + x) * 3; g.beginPath(); g.moveTo(x + 1, y - h); g.quadraticCurveTo(x + h * 0.25, y - h - 4 + s, x + h * 0.52, y - h + 5 + s); g.lineTo(x + h * 0.36, y - h * 0.8 + s); g.lineTo(x + h * 0.5, y - h * 0.6 + s); g.quadraticCurveTo(x + h * 0.25, y - h * 0.66 + s, x + 1, y - h * 0.62); g.closePath(); g.fillStyle = m; g.strokeStyle = TOI; g.lineWidth = 2; g.fill(); g.stroke(); }
  function ve(g, S, put, yen) { // yen: máy đặt giảm chuyển động
    const t = yen ? 0 : S.t, b = S.bc;
    if (S.lua) { // tường lửa: lưỡi lửa cao thấp xen nhau, mặt đất cháy sém phía sau
      const L = S.lua, x = L.x - L.s, G = g.createLinearGradient(x, 0, x + 260, 0); G.addColorStop(0, '#ff7a1ecc'); G.addColorStop(0.25, '#d8330f88'); G.addColorStop(1, '#3a120600'); g.fillStyle = G; g.fillRect(x, L.y - 620, 260, 1240);
      for (let i = 0; i < 50; i++) { const y = L.y - 612 + i * 25, h = 34 + 16 * Math.sin(i * 2.3 + t * 17), x1 = x + 12 * Math.sin(i * 1.7); for (const [k, m] of [[1, '#d8330f'], [0.68, '#ff8a1e'], [0.36, '#ffe27a']]) { g.fillStyle = m; g.beginPath(); g.moveTo(x1 - h * 0.6 * k, y - h * 0.75 * k); g.quadraticCurveTo(x1 + 17 * k, y - 7 * k, x1 + 15 * k, y + 7 * k); g.quadraticCurveTo(x1, y + 14 * k, x1 - 13 * k, y + 5 * k); g.quadraticCurveTo(x1 - 16 * k, y - 9 * k, x1 - h * 0.6 * k, y - h * 0.75 * k); g.fill(); } }
    }
    if (!b) return;
    if (b.k === 'gio') { // đàn đất hai bậc, bảy lá cờ, hương án ở giữa
      for (const [r, m, k] of [[62, '#5c4a30', 8], [44, '#8a6f45', 0]]) { g.fillStyle = TOI; g.beginPath(); g.ellipse(b.x, b.y + k + 3, r + 3, r * 0.6 + 3, 0, 0, TAU); g.fill(); g.fillStyle = m; g.beginPath(); g.ellipse(b.x, b.y + k - 3, r, r * 0.6, 0, 0, TAU); g.fill(); g.strokeStyle = '#c9b083'; g.lineWidth = 2; g.stroke(); }
      vong(g, b.x, b.y, DAN, XANH, b.n / GOI); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU - 1.2; co(g, b.x + Math.cos(a) * 54, b.y + Math.sin(a) * 33, 36, i < b.n / GOI * 7 ? '#ff8a1e' : '#2f7fb8', t); }
      g.fillStyle = TOI; g.fillRect(b.x - 15, b.y - 17, 30, 17); g.fillStyle = '#9c2a1c'; g.fillRect(b.x - 13, b.y - 15, 26, 13); g.fillStyle = VANG; g.fillRect(b.x - 13, b.y - 15, 26, 3);
    } else if (b.k === 'adau') {
      g.setLineDash([4, 14]); g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = '#ffe08a88'; g.beginPath(); g.moveTo(b.x, b.y + 14); g.lineTo(b.x2, b.y2 + 14); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
      vong(g, b.x2, b.y2, 34, VANG, 0); co(g, b.x2, b.y2 + 8, 74, '#1f8f5a', t); vong(g, b.x, b.y, HO, b.chay ? XANH : '#fff2cf', 0);
      const m = b.x2 > b.x ? 1 : -1, f = b.chay ? Math.floor(t * 10) % 4 : 1, nay = b.chay ? [0, 2, 3, 1][f] : 0; put(b.tuong, 1, 62, '', b.x - 3 * m, b.y - 15 - nay, m); put('n-dichlu', f, 70, '', b.x, b.y + 16 - nay, m);
      const x = b.x + 11 * m, y = b.y - 31 - nay; g.fillStyle = TOI; g.beginPath(); g.ellipse(x, y, 10, 8, 0.3 * m, 0, TAU); g.fill(); g.fillStyle = '#e0483a'; g.beginPath(); g.ellipse(x, y, 8, 6, 0.3 * m, 0, TAU); g.fill(); g.fillStyle = '#ffdcb8'; g.beginPath(); g.arc(x + 4 * m, y - 2, 4, 0, TAU); g.fill(); // A Đẩu quấn trong tã đỏ
    } else for (const e of diem(S)) vong(g, e.x, e.y + 10, 46, VANG, 0);
  }
  // mũi tên ở mép màn hình; o: { x, y: tâm màn hình trên bản đồ, w, h: nửa bề ngang và dọc, ne: tránh bản đồ nhỏ }
  function chiDuong(g, S, o) {
    if (!S.bc) return; const b = S.bc, han = Math.ceil(b.t) + ' giây', T = TIN[b.k]; // chữ vẽ sau quân địch để không bị che, và không tràn khỏi mép màn hình
    const nhan = (s, x, y) => { if (Math.abs(x - o.x) > o.w + 60) return; g.font = '700 14px "Segoe UI",sans-serif'; const w = g.measureText(s).width / 2 + 6; chu(g, s, Math.max(o.x - o.w + w, Math.min(o.x + o.w - w, x)), y); };
    if (b.k === 'gio') nhan('Đứng đây gọi gió, còn ' + han, b.x, b.y + DAN + 20); else if (b.k === 'adau') nhan((b.chay ? 'Đang về trại, còn ' : 'Lại gần để đi tiếp, còn ') + han, b.x, b.y + 44); else for (const e of diem(S)) nhan('Phá trống, còn ' + han, e.x, e.y + 72);
    let L = diem(S); if (S.bc.k === 'trong') L = L.slice().sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)).slice(0, 1); // chỉ trống gần nhất cho đỡ rối
    for (const m of L) {
      const dx = m.x - o.x, dy = m.y - o.y, k = Math.max(Math.abs(dx) / (o.w - 46), Math.abs(dy) / (o.h - 120)); if (Math.abs(dx) < o.w - 10 && Math.abs(dy) < o.h - 25 || !k) continue;
      const x = o.x + dx / k, y = o.ne(x, o.y + dy / k), a = Math.atan2(m.y - y, m.x - x); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(24, 0); g.lineTo(-10, -15); g.lineTo(-4, 0); g.lineTo(-10, 15); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = TOI; g.lineWidth = 6; g.stroke(); g.fillStyle = XANH; g.fill(); g.restore();
      g.save(); const c = m === S.bc || S.bc.k === 'trong' ? T.ngan : 'Cờ trại'; g.font = '700 14px "Segoe UI",sans-serif'; const s = c + ', ' + Math.ceil(S.bc.t) + ' giây', w = g.measureText(s).width / 2 + 6; chu(g, s, Math.max(o.x - o.w + w, Math.min(o.x + o.w - w, x)), y + 34, '#b8fff0'); g.restore();
    }
  }
  root.BienCo = { TIN, LUC, HAN, HO, DAN, GOI, tao, diem, ve, chiDuong };
})(typeof window !== 'undefined' ? window : globalThis);
