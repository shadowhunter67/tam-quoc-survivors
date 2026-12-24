// Vẽ, âm thanh, điều khiển. Không chứa luật chơi: luật nằm ở sim.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tile = null, dirty = true, W, H, Z, dpr, S = Sim.create(1), screen = 'menu', fx = [], nums = [], shake = 0, tab = '', tileOf = -1, camX = 0, camY = 0, acc = 0, last = 0;

  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
    Z = Math.max(0.55, Math.min(1.6, Math.min(W / 620, H / 620))); cache = {}; tile = null; dirty = true; setSpawnR();
  }
  function setSpawnR() { S.spawnR = Math.min(900, Math.hypot(W, H) / 2 / Z + 50); }

  // ---- sprite: thu nhỏ sẵn đúng cỡ màn hình rồi dán lại, nên đông quân vẫn nhẹ ----
  const SP = window.SPRITES, atlas = new Image(); let cache = {};
  const ART = { tot: ['d-tot', 56, 7], ma: ['d-ma', 74, 11], xe: ['d-xe', 84, 5], cung: ['d-cung', 56, 6], boss: ['', 150, 5] }; // tên ảnh, chiều cao, khung/giây; trùm lấy ảnh tướng theo trận
  const art = t => t === 'boss' ? [Sim.DIFFS[S.diff].lord, 150, 5] : ART[t], A = 'bieu-tuong', B2 = 'bieu-tuong-2', IC = 'icon';
  // mã kỹ năng / trợ lực / món cửa hàng -> [bảng biểu tượng, ô]
  const ICON = { thuong: [IC, 0], phao: [IC, 1], ngua: [IC, 2], dao: [IC, 3], no: [IC, 4], hoa: [IC, 5], set: [IC, 6], bang: [IC, 7], batquai: [IC, 8], phi: [IC, 9], thet: [IC, 10], doc: [IC, 11], gio: [IC, 12], khien: [IC, 13],
    mau: [A, 0], giap: [A, 1], chienma: [A, 2], binhphap: [IC, 19], trong: [A, 4], luong: [A, 5], baokich: [IC, 15], tam: [IC, 14], thuoc: [IC, 17], vanmay: [IC, 24], yencuong: [IC, 16], heal: [A, 6], luc: [B2, 1], toc: [A, 2], vang: [B2, 3], doi: [B2, 2], ruong: [IC, 20], coin: [B2, 0], box1: [IC, 20], box2: [IC, 21], box3: [IC, 22] };
  const TEAM = ['#ff5a47', '#5aa9ff', '#6fe07a', '#d58bff']; // màu vòng chân và tên từng người
  function sprite(name, f, hgt, look) {
    const px = Math.max(8, Math.round(hgt * Z * dpr)), k = name + f + '|' + px + look; if (cache[k]) return cache[k];
    const m = SP[name], cw = m.c || 99, fx0 = m.x + f % cw * m.w, fy0 = m.y + Math.floor(f / cw) * m.h, q = px / m.h, pad = 4, c = document.createElement('canvas'); c.width = Math.ceil(m.w * q) + pad * 2; c.height = px + pad * 2;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const blit = (dx, dy) => x.drawImage(atlas, fx0, fy0, m.w, m.h, pad + dx, pad + dy, m.w * q, px);
    if (look === 'gold' || look === 'ghost') { // 'ghost' = trắng toàn thân, 'flash' = sáng lên khi trúng đòn, 'gold' = viền vàng cho kỹ năng tiến hóa
      const o = look === 'gold' ? 3 : 0; for (let i = 0; i < (o ? 8 : 1); i++) blit(Math.cos(i * 0.785) * o, Math.sin(i * 0.785) * o);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = look === 'gold' ? '#ffd84a' : '#fff'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over';
    }
    if (look !== 'ghost') blit(0, 0); if (look === 'ice' || look === 'flash') { x.globalCompositeOperation = 'source-atop'; x.fillStyle = look === 'ice' ? '#6fc4ff80' : '#ffffff70'; x.fillRect(0, 0, c.width, c.height); }
    c.ax = pad + m.ax * q; c.pad = pad; return cache[k] = c;
  }
  // (x, y) là điểm chân chạm đất; face = 1 nhìn phải, -1 nhìn trái
  function put(name, f, hgt, look, x, y, face, tilt) {
    const c = sprite(name, f, hgt, look), u = 1 / (Z * dpr); g.save(); g.translate(x, y); if (tilt) g.rotate(tilt); g.scale(face < 0 ? -u : u, u); g.drawImage(c, -c.ax, -(c.height - c.pad)); g.restore();
  }
  function mid(name, f, size, look, x, y, rot) { const c = sprite(name, f, size, look), u = 1 / (Z * dpr), w = c.width * u, h = c.height * u; if (!rot) return g.drawImage(c, x - w / 2, y - h / 2, w, h); g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); }
  function shadow(x, y, r) { g.fillStyle = '#1b2f1a55'; g.beginPath(); g.ellipse(x, y, r, r * 0.35, 0, 0, 7); g.fill(); }

  // ---- chiến trường: ô 192 điểm ảnh phóng 3 lần, lặp liền mạch, mỗi trận một bảng màu ----
  // [cỏ, sáng, tối, bụi cỏ, đất, đất tối, hoa, có sông]
  const LAND = [['#7d9f5c', '#87a966', '#749654', '#5f8145', '#a89768', '#97865a', '#f4ecc2', 0], ['#98a162', '#a3ac6d', '#8d9658', '#6f7a42', '#bba673', '#a89260', '#e9b7a0', 0], ['#b7a56c', '#c2b079', '#ab9961', '#8a7c46', '#c9b98a', '#a28f5c', '#efe3b0', 0], ['#6f9468', '#7a9f73', '#668a5f', '#4c7049', '#9a9068', '#887e58', '#ffb08a', 1], ['#8f8a5c', '#9a9567', '#847f52', '#6b5c38', '#a08258', '#8d7049', '#e0803c', 0]], T = 576;
  function makeTile() {
    const L = LAND[S.diff], c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d'); let s = 7 + S.diff * 31; const R = n => (s = (s * 16807) % 2147483647) % n;
    const dot = (a, b, w, h) => { for (const i of [0, -192]) for (const j of [0, -192]) x.fillRect(a + i, b + j, w, h); }; // vẽ tràn mép để ô lặp không lộ đường nối
    x.fillStyle = L[0]; x.fillRect(0, 0, 192, 192); for (let i = 0; i < 190; i++) { x.fillStyle = L[1 + i % 2]; dot(R(192), R(192), 3 + R(5), 1 + R(2)); }
    for (let k = 0; k < 5; k++) { const a = R(192), b = R(192), w = 12 + R(16); for (let i = -w; i <= w; i++) { const h = Math.round(Math.sqrt(w * w - i * i) * 0.55 + R(3)); x.fillStyle = L[4]; dot((a + i + 192) % 192, (b - h + 192) % 192, 1, h * 2); } for (let i = 0; i < 14; i++) { x.fillStyle = L[5]; dot((a - w / 2 + R(w) + 192) % 192, (b - 5 + R(10) + 192) % 192, 2 + R(3), 1); } }
    for (let i = 0; i < 46; i++) { const a = R(192), b = R(192); x.fillStyle = L[3]; dot(a, b, 1, 2); dot(a + 2, b, 1, 2); dot(a + 1, b + 1, 1, 2); }
    for (let i = 0; i < 12; i++) { x.fillStyle = L[6]; dot(R(192), R(192), 2, 2); }
    for (let i = 0; i < 7; i++) { const a = R(192), b = R(192); x.fillStyle = '#5d6460'; dot(a, b + 1, 5, 3); x.fillStyle = '#8b928c'; dot(a + 1, b, 3, 2); }
    for (let i = 0; i < 3; i++) { const a = R(192), b = R(192); x.fillStyle = '#5b3d25'; for (let k = 0; k < 12; k++) dot(a + k, b + (k >> 1), 2, 1); x.fillStyle = '#c9d0cf'; dot(a + 12, b + 6, 3, 2); } // giáo gãy
    if (L[7]) { x.fillStyle = L[4]; x.fillRect(0, 60, 192, 32); x.fillStyle = '#3f86a6'; x.fillRect(0, 63, 192, 26); }
    tile = document.createElement('canvas'); tile.width = tile.height = Math.round(T * Z * dpr); const y = tile.getContext('2d', { alpha: false }); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, tile.width, tile.height); tileOf = S.diff;
  }
  function board() {
    if (!tile || tileOf !== S.diff) makeTile();
    const hw = W / 2 / Z + 20, hh = H / 2 / Z + 20, fl = calm ? 0 : S.t * 14, o = 0.5 / Z;
    for (let j = Math.floor((camY - hh) / T); j <= Math.floor((camY + hh) / T); j++) {
      for (let i = Math.floor((camX - hw) / T); i <= Math.floor((camX + hw) / T); i++) g.drawImage(tile, i * T, j * T, T + o, T + o);
      if (!LAND[S.diff][7]) continue; const y = j * T + 189; g.fillStyle = '#8cc5d3';
      for (let i = Math.floor((camX - hw - fl) / 54); i * 54 + fl < camX + hw; i++) g.fillRect(i * 54 + fl, y + 10 + ((i * 37) % 56 + 56) % 56, 18, 3);
    }
  }
  function draw() {
    const p = S.p; camX = p.x; camY = p.y; const sh = calm ? 0 : shake;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = LAND[S.diff][0]; g.fillRect(0, 0, W, H);
    g.translate(W / 2 + (Math.random() - 0.5) * sh, H / 2 + (Math.random() - 0.5) * sh); g.scale(Z, Z); g.translate(-camX, -camY);
    board();
    const vx = W / 2 / Z + 60, vy = H / 2 / Z + 60, vis = o => Math.abs(o.x - camX) < vx && Math.abs(o.y - camY) < vy;
    for (const m of S.gems) if (vis(m)) {
      const r = m.heal ? 8 : m.v >= 5 ? 7 : m.v >= 2 ? 6 : 4.5; g.fillStyle = m.v >= 5 ? '#ffd23f' : m.v >= 2 ? '#d79bff' : '#6fe0ff';
      if (m.box) { const u = S.t * 3 + m.id; g.globalAlpha = 0.45 + 0.2 * Math.sin(u); g.fillStyle = BOXC[m.box]; g.beginPath(); g.arc(m.x, m.y, 27, 0, 7); g.fill(); g.globalAlpha = 1; mid('icon', 19 + m.box, 42 + m.box * 3, '', m.x, m.y - 4 - Math.abs(Math.sin(u)) * 5); }
      else if (m.heal) mid('bieu-tuong', 8, 32, '', m.x, m.y); else if (m.coin) mid('bieu-tuong-2', 0, 22 + m.coin * 2, '', m.x, m.y);
      else { g.beginPath(); g.moveTo(m.x, m.y - r); g.lineTo(m.x + r, m.y); g.lineTo(m.x, m.y + r); g.lineTo(m.x - r, m.y); g.closePath(); g.strokeStyle = '#1d2b3a'; g.lineWidth = 3; g.stroke(); g.fill(); }
    }
    for (const e of S.enemies) if (e.st === 1 && e.ax != null && (e.type === 'xe' || e.type === 'boss')) { // báo trước cú lao
      g.strokeStyle = '#ff5a4766'; g.lineWidth = e.r * 2; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + e.ax * 330, e.y + e.ay * 330); g.stroke();
    }
    const pulse = Math.sin(S.t * 9);
    for (const s of S.shots) { // lớp nằm dưới chân: điểm rơi của đá, đám lửa
      if (s.k === 'phao' && s.u >= 0) { g.strokeStyle = '#f3e7c9aa'; g.lineWidth = 2; g.beginPath(); g.arc(s.tx, s.ty, s.r * Math.min(1, s.u), 0, 7); g.stroke(); }
      else if (s.k === 'hoa' && vis(s)) {
        g.globalAlpha = Math.min(1, s.life * 2) * 0.45; g.fillStyle = s.evo ? '#ff3d14' : '#ff7a1f'; g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * 0.8, 0, 0, 7); g.fill(); g.fillStyle = '#ffd257'; g.beginPath(); g.ellipse(s.x, s.y, s.r * (0.55 + 0.05 * pulse), s.r * 0.42, 0, 0, 7); g.fill(); g.globalAlpha = Math.min(1, s.life * 2);
        const n = s.evo ? 9 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4 + s.id, d = s.r * (0.25 + 0.6 * ((i * 0.37 + s.id * 0.13) % 1)); mid('icon', 5, 26 + 8 * Math.sin(S.t * 11 + i * 1.7), '', s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8 - 8); } g.globalAlpha = 1;
      }
    }
    for (const q of S.players) if (!q.dead && !q.gone && q.weapons.doc) { const r = Sim.stat(q, 'doc').r, evo = q.weapons.doc.evo; g.globalAlpha = 0.26 + 0.05 * pulse; g.fillStyle = evo ? '#a04fd0' : '#58c24a'; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); g.globalAlpha = 0.55; for (let i = 0; i < 7; i++) { const a = S.t * 0.7 + i * 0.9; mid('icon', 11, 30, '', q.x + Math.cos(a) * r * 0.78, q.y + Math.sin(a) * r * 0.78); } g.globalAlpha = 1; }
    const seen = S.enemies.filter(vis).sort((a, b) => a.y - b.y); // xa vẽ trước, gần vẽ sau
    for (const e of seen) {
      const hop = e.type === 'ma' && e.st ? Math.abs(Math.sin(S.t * 14 + e.id)) * 5 : 0;
      const [name, h, fps] = art(e.type), stop = e.stun > 0 || (e.type === 'ma' ? !e.st : e.st === 1), feet = e.y + e.r * 0.85;
      const tg = S.players.length > 1 ? S.players.reduce((a, q) => !q.dead && !q.gone && (a.dead || a.gone || Math.hypot(q.x - e.x, q.y - e.y) < Math.hypot(a.x - e.x, a.y - e.y)) ? q : a) : p;
      if (Math.abs(tg.x - e.x) > 6) e.face = tg.x > e.x ? 1 : -1;
      shadow(e.x, feet, e.r * 1.15); put(name, stop ? 1 : Math.floor(S.t * fps + e.id * 0.7) % 4, h, e.flash > 0 ? 'flash' : e.slow > 0 && !(e.slowBy < 0.5) ? 'ice' : '', e.x, feet - hop, e.face || 1); if (e.burn > 0) mid('icon', 5, 22 + 4 * pulse, '', e.x, feet - h * 0.35);
      if (e.stun > 0) { g.fillStyle = '#ffd257'; for (let i = 0; i < 3; i++) { const a = S.t * 7 + i * 2.1; g.fillRect(e.x + Math.cos(a) * e.r * 0.8 - 2.5, e.y + e.r - h - 4 + Math.sin(a) * 4, 5, 5); } }
    }
    for (const q of S.players) if (!q.dead && !q.gone && q.weapons.doc) { const r = Sim.stat(q, 'doc').r, c = q.weapons.doc.evo ? '#c98bf0' : '#8df07a'; g.globalAlpha = 0.16; g.fillStyle = c; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); g.globalAlpha = 0.75; g.strokeStyle = c; g.lineWidth = 3; g.setLineDash([14, 10]); g.lineDashOffset = -S.t * 30; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } // viền sương độc nổi trên quân để luôn thấy tầm
    const team = S.players.length > 1;
    function drawHero(q) {
      if (q.gone) return; if (Math.abs(q.fx) > 0.2) q.face = q.fx > 0 ? 1 : -1; const col = TEAM[q.id];
      if (q.dead) { // ngã: nằm nghiêng, vòng tròn đầy dần khi có người cứu
        if (!team) return; g.globalAlpha = 0.6; put(q.char, 1, 66, '', q.x + 24, q.y + 16, 1, -1.5); g.globalAlpha = 1;
        g.lineWidth = 5; g.strokeStyle = '#0d292599'; g.beginPath(); g.arc(q.x, q.y, 75, 0, 7); g.stroke(); g.strokeStyle = col; g.beginPath(); g.arc(q.x, q.y, 75, -1.57, -1.57 + q.rev * 6.283); g.stroke();
      } else {
        shadow(q.x, q.y + 13, 17); if (team) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, q.y + 13, 20, 8, 0, 0, 7); g.stroke(); }
        g.globalAlpha = q.inv > 0 && S.mode === 'play' && Math.floor(q.inv * 16) % 2 ? 0.55 : 1;
        put(q.char, q.moving && S.mode === 'play' ? Math.floor(S.t * 9 + q.id) % 4 : 1, 66, '', q.x, q.y + 13, q.face || 1); g.globalAlpha = 1;
        if (q.shield) { g.strokeStyle = '#ffe08acc'; g.lineWidth = 3; g.fillStyle = '#ffe08a22'; g.beginPath(); g.ellipse(q.x, q.y - 16, 32, 40 + pulse, 0, 0, 7); g.fill(); g.stroke(); }
        if (q.weapons.batquai) { const s = Sim.stat(q, 'batquai'), evo = q.weapons.batquai.evo; for (let i = 0; i < s.n; i++) { const a = Sim.orbit(S.t, i, s.n); mid('icon', 8, 40, evo ? 'gold' : '', q.x + Math.cos(a) * s.r, q.y + Math.sin(a) * s.r, S.t * 5); } }
        g.fillStyle = '#0d2925'; g.fillRect(q.x - 24, q.y + 20, 48, 7); g.fillStyle = q.hp / q.maxHp < 0.3 ? '#ff5a47' : '#8df0b4'; g.fillRect(q.x - 23, q.y + 21, 46 * q.hp / q.maxHp, 5);
      }
      if (team) label(q.dead ? Net.names[q.id] + ' cần cứu!' : Net.names[q.id], q.x, q.y + 42, col);
    }
    function label(t, x, y, col) { g.font = '700 13px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#0d2925'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
    for (const s of S.shots) {
      if (!vis(s) || s.k === 'hoa') continue; const a = Math.atan2(s.vy, s.vx), dx = Math.cos(a), dy = Math.sin(a);
      if (s.k === 'thuong') { // mũi thương vàng kéo vệt sáng
        const L = s.r * 2.2; g.lineCap = 'round'; g.strokeStyle = s.evo ? '#ffd25770' : '#cfe8ff70'; g.lineWidth = s.r * 0.9; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - dx * L * 1.6, s.y - dy * L * 1.6); g.stroke();
        g.strokeStyle = '#3a1f14'; g.lineWidth = 7; g.beginPath(); g.moveTo(s.x - dx * L, s.y - dy * L); g.lineTo(s.x, s.y); g.stroke(); g.strokeStyle = '#b8402c'; g.lineWidth = 3.5; g.stroke(); g.lineCap = 'butt';
        g.save(); g.translate(s.x, s.y); g.rotate(a); g.fillStyle = s.evo ? '#ffd84a' : '#eef4f6'; g.strokeStyle = '#1d2b3a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(s.r * 1.1, 0); g.lineTo(0, -s.r * 0.36); g.lineTo(-s.r * 0.25, 0); g.lineTo(0, s.r * 0.36); g.closePath(); g.stroke(); g.fill(); g.restore();
      } else if (s.k === 'no') { g.strokeStyle = '#1d2b3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(s.x - dx * 20, s.y - dy * 20); g.lineTo(s.x + dx * 6, s.y + dy * 6); g.stroke(); g.strokeStyle = s.evo ? '#ffd84a' : '#f4e3b8'; g.lineWidth = 2.5; g.stroke(); }
      else if (s.k === 'phi') mid('icon', 9, s.r * 2.1, s.evo ? 'gold' : '', s.x, s.y, S.t * 17);
      else if (s.k === 'gio') { g.globalAlpha = Math.min(1, s.life * 2) * 0.9; shadow(s.x, s.y + s.r * 0.7, s.r * 0.8); mid('icon', 12, s.r * 2.5, s.evo ? 'gold' : '', s.x + Math.sin(S.t * 13 + s.id) * 5, s.y - s.r * 0.4, Math.sin(S.t * 9 + s.id) * 0.16 || 0.01); g.globalAlpha = 1; }
      else if (s.u >= 0 && s.k === 'ngua') { shadow(s.x, s.y + 14, 18); put('ma-do', Math.min(3, Math.floor(s.u * 4)), s.evo ? 78 : 64, s.evo ? 'gold' : '', s.x, s.y + 14 - s.z, s.tx >= s.sx ? 1 : -1); }
      else if (s.u >= 0) { shadow(s.x, s.y, s.small ? 8 : 13); mid('dan-phao', Math.floor(S.t * 12) % 4, s.small ? 26 : s.evo ? 50 : 40, s.evo ? 'gold' : '', s.x, s.y - s.z); }
    }
    if (screen !== 'menu' && screen !== 'net') { for (const q of S.players) if (q !== p) drawHero(q); drawHero(p); } // mình luôn vẽ sau cùng để không lạc mất mình giữa đám đông
    for (const s of S.eshots) { g.fillStyle = '#ffd257'; g.beginPath(); g.arc(s.x, s.y, s.r + 2, 0, 7); g.fill(); g.fillStyle = '#c2281d'; g.beginPath(); g.arc(s.x, s.y, s.r - 2, 0, 7); g.fill(); }
    for (const f of fx) {
      const u = f.t / f.T;
      if (f.k === 'ghost') { g.globalAlpha = 1 - u; put(art(f.type)[0], 0, art(f.type)[1], 'ghost', f.x, f.y - u * 16, f.face); }
      else if (f.k === 'ring') { g.globalAlpha = 1 - u; g.strokeStyle = f.c; g.lineWidth = 7 * (1 - u) + 1; g.beginPath(); g.arc(f.x, f.y, f.r * (0.4 + 0.6 * Math.sqrt(u)), 0, 7); g.stroke(); g.globalAlpha = (1 - u) * 0.3; g.fillStyle = f.c; g.fill(); }
      else if (f.k === 'slash') { // vệt đao hình lưỡi liềm quét theo góc
        const a0 = f.a - f.w, a1 = a0 + f.w * 2 * Math.min(1, u * 2.2); g.globalAlpha = (1 - u) * 0.85; g.fillStyle = f.evo ? '#ffd84a' : '#d8f5dc'; g.beginPath(); g.arc(f.x, f.y, f.r, a0, a1); g.arc(f.x + Math.cos(f.a) * f.r * 0.14, f.y + Math.sin(f.a) * f.r * 0.14, f.r * 0.66, a1, a0, true); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, f.r, a0, a1); g.stroke();
      } else if (f.k === 'roar') { g.strokeStyle = f.evo ? '#ffd257' : '#fff2cf'; for (let i = 0; i < 4; i++) { const q = u * 1.3 - i * 0.13; if (q <= 0 || q > 1) continue; g.globalAlpha = (1 - q) * 0.9; g.lineWidth = 9 * (1 - q) + 2; g.beginPath(); g.arc(f.x, f.y, f.r * q, f.a - f.w, f.a + f.w); g.stroke(); } }
      else if (f.k === 'bolt') { g.globalAlpha = 1 - u; for (const [w, c] of [[9, '#7fb7ff'], [3.5, '#fffbe0']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(f.x2, f.y2); for (let i = 1; i < 7; i++) g.lineTo(f.x2 + (f.x - f.x2) * i / 7 + f.z[i], f.y2 + (f.y - f.y2) * i / 7 + f.z[7 - i]); g.lineTo(f.x, f.y); g.stroke(); } }
      else { g.globalAlpha = 1 - u; g.fillStyle = f.c; g.fillRect(f.x - 2.5, f.y - 2.5, 5, 5); }
    }
    g.textAlign = 'center';
    for (const n of nums) { g.globalAlpha = Math.min(1, 2 - n.t / 0.3); g.font = `800 ${n.crit ? 20 : 14}px "Segoe UI",sans-serif`; g.lineWidth = 3; g.strokeStyle = '#0d2925'; g.strokeText(n.v, n.x, n.y - n.t * 40); g.fillStyle = n.crit ? '#ffd257' : '#fff'; g.fillText(n.v, n.x, n.y - n.t * 40); }
    g.globalAlpha = 1;
    if (screen !== 'menu' && screen !== 'net') for (const m of S.gems) if (m.box) { // rương ngoài màn hình: biểu tượng ở mép chỉ đường
      const dx = m.x - camX, dy = m.y - camY, k = Math.max(Math.abs(dx) / (W / 2 / Z - 34), Math.abs(dy) / (H / 2 / Z - 60)); if (k <= 1 || Math.hypot(dx, dy) > 2200) continue; const x = camX + dx / k, y = camY + dy / k, a = Math.atan2(dy, dx);
      g.fillStyle = BOXC[m.box]; g.beginPath(); g.moveTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); g.lineTo(x + Math.cos(a + 0.6) * 20, y + Math.sin(a + 0.6) * 20); g.lineTo(x + Math.cos(a - 0.6) * 20, y + Math.sin(a - 0.6) * 20); g.fill(); mid('icon', 19 + m.box, 30, '', x, y);
    }
    if (team) for (const q of S.players) { // mũi tên ở mép màn hình chỉ chỗ đồng đội
      if (q === p || q.gone) continue; const dx = q.x - camX, dy = q.y - camY, k = Math.max(Math.abs(dx) / (W / 2 / Z - 40), Math.abs(dy) / (H / 2 / Z - 70)); if (k <= 1) continue;
      const x = camX + dx / k, y = camY + dy / k, a = Math.atan2(dy, dx); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = TEAM[q.id]; g.strokeStyle = '#0d2925'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 0); g.lineTo(-9, -11); g.lineTo(-9, 11); g.closePath(); g.stroke(); g.fill(); g.restore(); label(Net.names[q.id] + (q.dead ? ' cần cứu!' : ''), x, y + 28, TEAM[q.id]);
    }
    if (joy) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.strokeStyle = '#f3e7c988'; g.lineWidth = 3; g.beginPath(); g.arc(joy.x, joy.y, 52, 0, 7); g.stroke(); g.fillStyle = '#f3e7c9aa'; g.beginPath(); g.arc(joy.x + joy.dx * 52, joy.y + joy.dy * 52, 22, 0, 7); g.fill(); }
  }

  // ---- âm thanh tổng hợp, không cần file ----
  let ac = null, muted = false; const lastSnd = {};
  function tone(name, gap, f0, f1, dur, vol, type) {
    if (!ac || muted) return; const t = ac.currentTime; if (t - (lastSnd[name] || -9) < gap) return; lastSnd[name] = t;
    const o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const arp = (n, fs) => fs.forEach((f, i) => setTimeout(() => tone(n + i, 0, f, f, 0.28, 0.12), i * 90));

  function banner(t) { const b = $('ban'); b.textContent = t; b.style.opacity = 1; clearTimeout(banner.t); banner.t = setTimeout(() => b.style.opacity = 0, 2200); }
  const BOXC = ['', '#d08a4e', '#dfe8ee', '#ffd23f'], NOVA = ['#8fd8ff', '#ff6a4a', '#ffd257', '#fff2cf', '#ffe08a'];
  const ring = (x, y, r, c) => fx.push({ k: 'ring', x, y, r, c, t: 0, T: 0.35 });
  function drain() {
    for (const e of S.events) { const other = e.p !== undefined && e.p !== S.p.id; if (other && !['down', 'revive', 'coin'].includes(e.k)) continue; // tiếng và rung chỉ cho việc của mình
    switch (e.k) {
      case 'hit': if (nums.length < 90) nums.push({ x: e.x + Math.random() * 14 - 7, y: e.y, v: e.v, crit: e.crit, t: 0 }); tone('hit', 0.04, 420, 180, 0.06, 0.05); break;
      case 'die': tone('die', 0.05, 900, 300, 0.07, 0.06, 'square'); fx.push({ k: 'ghost', type: e.type, x: e.x, y: e.y + 12, face: S.p.x > e.x ? 1 : -1, t: 0, T: 0.25 }); for (let i = 0; i < 6 && fx.length < 350; i++) { const a = Math.random() * 7, v = 60 + Math.random() * 130; fx.push({ k: 'p', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? '#f3e7c9' : '#b89a62', t: 0, T: 0.4 }); } break;
      case 'boom': ring(e.x, e.y, e.r, '#ff8a6b'); shake = Math.max(shake, 5); tone('boom', 0.05, 150, 38, 0.32, 0.28); break;
      case 'stomp': ring(e.x, e.y, e.r, '#f3e7c9'); tone('stomp', 0.05, 240, 90, 0.1, 0.13); break;
      case 'throw': tone('thr', 0.08, 170, 420, 0.18, 0.07, 'sawtooth'); break;
      case 'bow': tone('bow', 0.08, 900, 260, 0.07, 0.05, 'square'); break;
      case 'fire': tone('fire', 0.1, 120, 320, 0.35, 0.08, 'sawtooth'); break;
      case 'wind': tone('wind', 0.1, 260, 700, 0.5, 0.05, 'sine'); break;
      case 'shield': tone('shd', 0, 660, 990, 0.2, 0.08, 'sine'); break;
      case 'slash': fx.push({ k: 'slash', x: e.x, y: e.y, a: e.a, w: e.w, r: e.r, evo: e.evo, t: 0, T: 0.26 }); tone('sl', 0.06, 800, 200, 0.12, 0.08, 'sawtooth'); break;
      case 'roar': fx.push({ k: 'roar', x: e.x, y: e.y, a: e.a, w: e.w, r: e.r, evo: e.evo, t: 0, T: 0.5 }); shake = Math.max(shake, 4); tone('ro', 0.1, 130, 60, 0.4, 0.2, 'sawtooth'); break;
      case 'nova': ring(e.x, e.y, e.r, NOVA[e.c] || '#fff'); tone('nv' + e.c, 0.1, e.c ? 300 : 1200, e.c ? 90 : 500, 0.3, 0.1, e.c ? 'triangle' : 'sine'); break;
      case 'bolt': if (fx.length < 350) fx.push({ k: 'bolt', x: e.x, y: e.y, x2: e.x2, y2: e.y2, z: Array.from({ length: 8 }, () => Math.random() * 26 - 13), t: 0, T: 0.22 }); tone('bo', 0.05, 1500, 80, 0.2, 0.12, 'sawtooth'); break;
      case 'dodge': nums.push({ x: e.x, y: e.y, v: 'Né!', crit: true, t: 0 }); tone('dg', 0, 600, 1200, 0.1, 0.07, 'sine'); break;
      case 'box': ring(e.x, e.y, 120, BOXC[e.b]); arp('bx', [523, 659, 784, 1047].slice(0, e.b + 1)); break;
      case 'boxhint': banner('Có rương báu ở gần, nhặt để lấy thẻ sớm!'); break;
      case 'phao': tone('phao', 0, 320, 120, 0.14, 0.12); break;
      case 'gem': tone('gem', 0.03, 1100, 1500, 0.06, 0.04, 'sine'); break;
      case 'down': if (S.players.length > 1) { banner(other ? Net.names[e.p] + ' đã ngã, đứng cạnh để cứu!' : 'Bạn đã ngã, chờ đồng đội cứu!'); arp('dn', [330, 247]); } break;
      case 'revive': banner((other ? Net.names[e.p] : 'Bạn') + ' đã đứng dậy!'); ring(e.x, e.y, 90, '#8df0b4'); arp('rv', [523, 784]); break;
      case 'coin': nums.push({ x: e.x, y: e.y, v: '+' + e.v + ' vàng', crit: true, t: 0 }); tone('coin', 0.03, 1300, 1900, 0.12, 0.07, 'square'); break;
      case 'heal': tone('heal', 0, 500, 1000, 0.25, 0.12, 'sine'); break;
      case 'ouch': shake = 12; tone('ouch', 0, 210, 60, 0.22, 0.22, 'sawtooth'); break;
      case 'volley': tone('vol', 0, 700, 200, 0.3, 0.1, 'square'); break;
      case 'wave': banner('Quân địch bao vây!'); arp('w', [220, 220, 330]); break;
      case 'boss': banner(Sim.CHARS[Sim.DIFFS[S.diff].lord].name + ' xuất trận!'); shake = 16; arp('b', [165, 156, 147, 110]); break;
      case 'level': if (!S.p.box) arp('l', [523, 659, 784, 1047]); if (S.mode === 'levelup') showCards(); break;
      case 'evolve': banner(Sim.EVOS[e.w].name + '!'); shake = 14; ring(S.p.x, S.p.y, 260, '#ffd257'); arp('e', [392, 523, 659, 784, 1047, 1319]); break;
      case 'win': arp('v', [523, 659, 784, 1047, 1319]); if (!S.net) setTimeout(() => showEnd(true), 900); break;
      case 'dead': arp('d', [330, 262, 196, 147]); if (!S.net) setTimeout(() => showEnd(false), 900); break;
    } }
    S.events.length = 0;
  }

  // ---- giao diện ----
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  let gearKey = ''; const last_ = {}; const set = (k, val, fn) => { if (last_[k] !== val) { last_[k] = val; fn(val); } };
  const xpBar = document.querySelector('#xp i'), bossBar = document.querySelector('#bossbar i');
  function hud() {
    set('vis', screen === 'menu' ? 'hidden' : 'visible', x => $('hud').style.visibility = x);
    set('xp', Math.min(100, Math.round(S.p.xp / S.p.next * 100)), x => xpBar.style.width = x + '%');
    set('lv', 'Cấp ' + S.p.level, x => $('lv').textContent = x); set('t', fmt(S.t), x => $('time').textContent = x); set('k', 'Vàng ' + Math.floor(S.gold) + '   Hạ ' + S.kills, x => $('right').textContent = x);
    const b = S.boss; set('bb', b && !b.dead ? 'block' : 'none', x => $('bossbar').style.display = x); if (b) set('bh', Math.max(0, Math.round(b.hp / b.maxHp * 200) / 2), x => bossBar.style.width = x + '%');
    const k = JSON.stringify([Object.entries(S.weapons).map(([a, w]) => a + w.lv + !!w.evo), S.passives]);
    if (k !== gearKey) { gearKey = k; $('gear').innerHTML = Object.entries(S.weapons).map(([a, w]) => chip(a, w.evo ? '★' : w.lv, w.evo)).join('') + Object.entries(S.passives).map(([a, l]) => chip(a, l)).join(''); }
  }
  function ico(k, size, evo) { // hình minh hoạ cắt từ sprites.png: tướng (khung đứng) hoặc biểu tượng
    const [name, f] = ICON[k] || (Sim.isChar(k) ? [k, 1] : [IC, 19]), m = SP[name], cw = m.c || 99, q = size / Math.max(m.w, m.h);
    return `<span class="ic ${evo ? 'evo' : ''}" style="width:${size}px;height:${size}px"><i style="width:${m.w * q}px;height:${m.h * q}px;background-size:${atlas.naturalWidth * q}px;background-position:${-(m.x + f % cw * m.w) * q}px ${-(m.y + Math.floor(f / cw) * m.h) * q}px"></i></span>`;
  }
  const chip = (k, lv, evo) => `<div class="chip">${ico(k, 38, evo)}${lv}</div>`;
  function overlay(html) { $('box').innerHTML = html; $('ov').classList.add('on'); $('ov').scrollTop = 0; joy = null; }
  function closeOv() { $('ov').classList.remove('on'); }
  // ---- kho lưu giữa các ván ----
  const SKEY = 'tst-save';
  const save = (() => { // đọc và lọc lại, phòng dữ liệu hỏng
    let r = {}; try { r = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { r = {}; }
    const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0)), up = {}; for (const k in Sim.SHOP) up[k] = int(r.up && r.up[k], Sim.SHOP[k].cost.length);
    const s = { gold: int(r.gold, 1e9), up, open: int(r.open, 4), won: int(r.won, 5), diff: 0, char: Sim.isChar(r.char) ? r.char : 'quanvu' }; s.diff = int(r.diff, s.open);
    for (const k of ['khoiphao', 'khoima']) if (r.up && r.up[k]) s.gold += 150; // món của bản cờ tướng cũ không còn: trả lại vàng
    return s;
  })();
  function store() { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) { /* trình duyệt chặn lưu: vẫn chơi được, chỉ không giữ lại */ } }
  function bank(win) { // cộng vàng đúng một lần mỗi ván
    if (S.banked) return S.banked; const got = Math.floor(S.gold); save.gold += got; const d = S.diff, first = win && d === save.open && d < 4;
    if (win) { if (d <= save.open) save.won = Math.max(save.won, d + 1); if (first) { save.open = d + 1; save.diff = d + 1; } } store(); return S.banked = { got, first };
  }
  const money = n => `<span class="money">${ico('coin', 30)}${n.toLocaleString('vi-VN')}</span>`;
  // bảng chọn tướng, dùng chung cho màn hình chính và phòng chơi nhóm
  function picker() {
    const c = Sim.CHARS[save.char], side = tab || c.side; return `<div class="opts four" id="sides">${Object.entries(Sim.SIDES).map(([k, n]) => `<button class="opt" data-s="${k}" aria-pressed="${k === side}"><b>${n}</b></button>`).join('')}</div>
      <div class="chars">${Object.keys(Sim.CHARS).filter(k => Sim.CHARS[k].side === side).map(k => `<button class="opt" data-c="${k}" aria-pressed="${k === save.char}">${ico(k, 58)}<small>${Sim.CHARS[k].name}</small></button>`).join('')}</div>
      <div class="bio">${ico(save.char, 92)}<div><b>${c.name}</b><span><em>${c.buff}:</em> ${c.desc}</span><span class="sk">${ico(c.w, 28)} Khởi đầu: ${Sim.WEAPONS[c.w].name}</span></div></div>`;
  }
  function bindPicker(el, done) {
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { tab = b.dataset.s; el.innerHTML = picker(); bindPicker(el, done); });
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { save.char = b.dataset.c; store(); el.innerHTML = picker(); bindPicker(el, done); done(); });
  }
  function showMenu() {
    screen = 'menu';
    overlay(`<canvas id="duel" width="460" height="230"></canvas><h1 class="home">Tam Quốc Survivors</h1><p>Chỉ cần di chuyển, kỹ năng tự ra đòn. Nhặt rương để lấy thẻ sớm, trụ đến phút thứ 4 rồi hạ chủ tướng địch.<br>Máy tính: phím mũi tên hoặc WASD. Điện thoại: chạm và kéo.</p>
      <div class="lab">Chọn tướng</div><div id="pk">${picker()}</div>
      <div class="lab">Trận đánh</div><div class="opts" id="diffs">${Sim.DIFFS.map((d, i) => `<button class="opt" data-i="${i}" aria-pressed="${i === save.diff}" ${i > save.open ? 'disabled' : ''}><b>${i + 1}. ${d.name}</b><small>${i > save.open ? 'Thắng trận ' + i + ' để mở' : (i < save.won ? 'Đã thắng · ' : '') + 'Vàng x' + String(d.gold).replace('.', ',')}</small></button>`).join('')}</div>
      <div class="row stick"><button class="go" id="go">Vào trận</button>${Net.can ? '<button class="alt" id="party">Chơi nhóm</button>' : ''}<button class="alt" id="shop">Cửa hàng ${money(save.gold)}</button></div>`);
    if (Net.can) $('party').onclick = openNet;
    dirty = true; $('go').onclick = start; $('shop').onclick = showShop; $('go').focus({ preventScroll: true });
    const sel = (id, f) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { f(b); store(); $(id).querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); });
    sel('diffs', b => save.diff = +b.dataset.i); bindPicker($('pk'), () => {});
  }
  function showShop(focusKey) {
    screen = 'shop';
    overlay(`<h2>Cửa hàng</h2><p>Bạn có ${money(save.gold)}. Mua một lần, dùng cho mọi ván sau.</p><div class="shop">${Object.entries(Sim.SHOP).map(([k, d]) => {
      const lv = save.up[k], max = d.cost.length, c = d.cost[lv], full = lv >= max;
      return `<div class="item">${ico(k, 56)}<div><b>${d.name}</b><span>${d.desc}</span><span class="pips" aria-label="Cấp ${lv} trên ${max}">${d.cost.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span></div><button class="buy" data-k="${k}" ${full || save.gold < c ? 'disabled' : ''}>${full ? 'Đã đủ' : ico('coin', 22) + c}</button></div>`;
    }).join('')}</div><button class="go" id="go">Quay lại</button>`);
    $('go').onclick = showMenu;
    $('box').querySelectorAll('.buy').forEach(b => b.onclick = () => buy(b.dataset.k));
    const f = typeof focusKey === 'string' && $('box').querySelector(`.buy[data-k="${focusKey}"]:not(:disabled)`); (f || $('go')).focus({ preventScroll: true });
  }
  function buy(k) {
    const lv = save.up[k], c = Sim.SHOP[k].cost[lv]; if (c == null || save.gold < c) return;
    save.gold -= c; save.up[k]++; store(); tone('buy', 0, 700, 1400, 0.2, 0.12, 'square'); const y = $('ov').scrollTop; showShop(k); $('ov').scrollTop = y;
  }
  function start() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; }
    Net.close(); S = Sim.create(null, { diff: save.diff, up: save.up, char: save.char }); setSpawnR(); fx = []; nums = []; shake = 0; acc = 0; gearKey = ''; screen = 'play'; closeOv(); if (document.activeElement) document.activeElement.blur();
  }
  // ---- chơi nhóm ----
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); let note = '';
  const myName = () => { try { return localStorage.getItem('tst-name') || ''; } catch (e) { return ''; } };
  const hello = () => ({ t: 'hi', name: myName() || 'Người chơi', up: save.up, char: save.char, view: Math.ceil(Math.max(W, H) / 2 / Z) });
  function openNet() { note = ''; if (Net.p2p) { Net.S = null; return lobby(); } screen = 'net'; Net.S = null; overlay('<h2>Chơi nhóm</h2><p>Đang nối tới máy chủ...</p>'); Net.connect(hello()); }
  function leaveNet() { if (Net.p2p) { const in_ = Net.room || Net.code || joining; joining = false; Net.close(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); return in_ ? lobby() : showMenu(); } if (Net.room) Net.send({ t: 'leave' }); else { Net.close(); showMenu(); } }
  function lobby() {
    if (Net.on || screen === 'end') return; screen = 'net'; dirty = true; const R = Net.room, was = document.activeElement && ['nm', 'ma'].includes(document.activeElement.id);
    if (was) return setTimeout(lobby, 700); // đang gõ tên thì đừng vẽ lại
    const boss = R && R.you === 0; if (Net.p2p && !R) return doors(); joining = false;
    overlay('<h2>Chơi nhóm</h2>' + (note ? `<p class="got">${esc(note)}</p>` : '') + (R && Net.code ? `<p class="ma">Mã phòng <b>${esc(Net.code)}</b><button class="alt" id="chep">Chép link mời</button></p>` : '') + (R
      ? `<div class="mem">${[0, 1, 2, 3].map(i => R.members[i] !== undefined ? `<div class="who" style="border-color:${TEAM[i]}"><i style="background:${TEAM[i]}"></i>${ico(R.chars[i], 44)}<span>${esc(R.members[i])}${i === R.you ? ' (bạn)' : ''}<br><small>${Sim.isChar(R.chars[i]) ? Sim.CHARS[R.chars[i]].name : ''}</small></span>${i === 0 ? '<small>Chủ phòng</small>' : ''}</div>` : '<div class="who empty">Còn trống</div>').join('')}</div>
        <div class="lab">Tướng của bạn</div><div id="pk">${picker()}</div>
        <div class="lab">Trận đánh</div><div class="opts" id="diffs">${Sim.DIFFS.map((d, i) => `<button class="opt" data-i="${i}" aria-pressed="${i === R.diff}" ${!boss || i > save.open ? 'disabled' : ''}><b>${i + 1}. ${d.name}</b></button>`).join('')}</div>
        <p style="margin-top:14px">Kinh nghiệm và vàng chia chung. Ai ngã, đồng đội đứng cạnh 3 giây là cứu được.</p>
        <div class="row">${boss ? '<button class="go" id="go">Bắt đầu</button>' : '<b>Chờ chủ phòng bắt đầu...</b>'}<button class="alt" id="out">Rời phòng</button></div>`
      : `<p><label>Tên của bạn <input id="nm" maxlength="16" value="${esc(myName())}" placeholder="Người chơi"></label></p>
        <div class="rooms">${Net.rooms.map(r => `<button class="alt" data-id="${Number(r.id)}" ${r.playing || r.n >= 4 ? 'disabled' : ''}>Phòng của ${esc(r.name)} · ${Number(r.n)}/4 · ${(Sim.DIFFS[r.diff] || Sim.DIFFS[0]).name}${r.playing ? ' · đang đánh' : ''}</button>`).join('') || '<p>Chưa có phòng nào. Hãy tạo phòng rồi gọi bạn bè vào.</p>'}</div>
        <div class="row"><button class="go" id="go">Tạo phòng</button><button class="alt" id="out">Trang chính</button></div>`));
    note = ''; $('out').onclick = leaveNet; if (R && Net.code) $('chep').onclick = async () => { const u = invite(); try { await navigator.clipboard.writeText(u); $('chep').textContent = 'Đã chép'; } catch (e) { prompt('Chép link này gửi cho bạn bè:', u); } };
    if (R) bindPicker($('pk'), () => Net.send(hello()));
    if (!R) { $('nm').onchange = () => { try { localStorage.setItem('tst-name', $('nm').value.trim()); } catch (e) { /* không lưu được tên */ } Net.send(hello()); }; $('go').onclick = () => Net.send({ t: 'new', diff: save.diff }); $('box').querySelectorAll('[data-id]').forEach(b => b.onclick = () => Net.send({ t: 'join', id: +b.dataset.id })); }
    else if (boss) { $('go').onclick = () => Net.send({ t: 'start' }); $('diffs').querySelectorAll('button').forEach(b => b.onclick = () => Net.send({ t: 'diff', d: +b.dataset.i })); }
  }
  // sảnh của kiểu nối thẳng: tạo phòng lấy mã, hoặc nhập mã / mở link mời để vào
  let joining = false; const invite = () => location.origin + location.pathname + location.search + '#phong=' + Net.code, hashCode_ = () => Net.cleanCode((/^#phong=(\w+)$/.exec(location.hash) || [])[1] || '');
  function doors() {
    const code = hashCode_(); overlay(`<h2>Chơi nhóm</h2>${note ? `<p class="got">${esc(note)}</p>` : ''}<p><label>Tên của bạn <input id="nm" maxlength="16" value="${esc(myName())}" placeholder="Người chơi"></label></p>
      <p><label>Mã phòng <input id="ma" maxlength="8" size="8" value="${esc(code)}" autocomplete="off" autocapitalize="characters" placeholder="6 ký tự"></label></p>
      <div class="row"><button class="${code ? 'go' : 'alt'}" id="vao">Vào phòng</button><button class="${code ? 'alt' : 'go'}" id="go">Tạo phòng mới</button><button class="alt" id="out">Trang chính</button></div>
      <p style="margin-top:18px">Các máy nối thẳng với nhau nên có thể thấy địa chỉ mạng của nhau, chỉ chơi với người bạn biết. Người tạo phòng thoát thì cả đội dừng.</p>`); note = '';
    const keep = () => { try { localStorage.setItem('tst-name', $('nm').value.trim()); } catch (e) { /* không lưu được tên */ } }, wait = t => { document.activeElement.blur(); joining = true; overlay(`<h2>Chơi nhóm</h2><p>${t}</p><button class="alt" id="out">Hủy</button>`); $('out').onclick = leaveNet; };
    const enter = () => { const c = Net.cleanCode($('ma').value); if (c.length !== 6) { note = 'Mã phòng có 6 ký tự.'; $('ma').blur(); return lobby(); } keep(); history.replaceState(null, '', '#phong=' + c); wait('Đang vào phòng ' + esc(c) + '...'); Net.join(hello(), c); };
    $('nm').onchange = keep; $('vao').onclick = enter; $('ma').onkeydown = e => { if (e.key === 'Enter') enter(); }; $('out').onclick = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); showMenu(); };
    $('go').onclick = () => { keep(); wait('Đang tạo phòng...'); Net.host(hello(), save.diff); };
  }
  if (Net.p2p) addEventListener('hashchange', () => { if (hashCode_() && !Net.ws && (screen === 'menu' || screen === 'net')) openNet(); });
  Object.assign(Net.on_, {
    lobby, err: m => { note = m; joining = false; if (screen === 'net') lobby(); }, bye: n => { banner(n + ' đã rời trận'); },
    lost: was => { if (was) bank(false); if (screen === 'net' || was || screen === 'wait') { overlay('<h2>Mất kết nối</h2><p>' + (Net.p2p ? 'Chủ phòng đã rời' : 'Máy chủ đã tắt') + ' hoặc mạng bị ngắt.' + (was ? ' Vàng nhặt được đã cộng vào kho.' : '') + '</p><button class="go" id="go">Trang chính</button>'); screen = 'end'; $('go').onclick = showMenu; } },
    go: s => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; } S = s; fx = []; nums = []; shake = 0; gearKey = ''; screen = 'play'; closeOv(); if (document.activeElement) document.activeElement.blur(); banner('Vào trận!'); },
    cards: m => { S.mode = 'levelup'; if (S.p.choices.length) { const k = JSON.stringify(m.ch) + m.level; if (screen !== 'cards' || lvKey !== k) { lvKey = k; if (!m.box) arp('l', [523, 659, 784, 1047]); showCards(); } } else { if (screen !== 'wait') { screen = 'wait'; overlay('<h2>Đã chọn</h2><p id="wt"></p>'); } $('wt').textContent = 'Đang chờ: ' + m.wait.join(', ') + ' (tối đa ' + m.left + ' giây)'; } },
    resume: () => { if (screen === 'cards' || screen === 'wait') { closeOv(); screen = 'play'; lvKey = ''; } },
    end: m => { S.gold = m.gold; S.bossGold = m.bossGold; S.kills = m.kills; S.p.level = m.level; S.t = m.time; S.bossSpawned = m.boss; S.opened = m.opened; S.mode = m.win ? 'win' : 'dead'; const s = S; setTimeout(() => { if (S === s) showEnd(m.win); }, 900); },
  });
  let lvKey = '';
  let cardsAt = 0;
  // gợi ý công thức ghép ngay trên thẻ
  function hint(c) {
    if (c.kind === 'w') return S.weapons[c.k] && S.weapons[c.k].evo ? '' : 'Cấp 6 + ' + Sim.PASSIVES[Sim.EVOS[c.k].need].name + ' = ' + Sim.EVOS[c.k].name;
    if (c.kind === 'p') for (const k in Sim.EVOS) if (Sim.EVOS[k].need === c.k && !(S.weapons[k] && S.weapons[k].evo)) return Sim.WEAPONS[k].name + ' cấp 6 + ' + Sim.PASSIVES[c.k].name + ' = ' + Sim.EVOS[k].name;
    return '';
  }
  function showCards() {
    screen = 'cards'; cardsAt = performance.now();
    const bx = S.p.box | 0; overlay((bx ? `<div class="chest b${bx}">${ico('box' + bx, 92)}</div><h2>${Sim.BOXES[bx].name}! Mỗi thẻ cộng ${bx > 1 ? 'tới ' : ''}${Sim.BOXES[bx].add} cấp</h2>` : '<h2>Lên cấp ' + S.p.level + '. Chọn một</h2>') + `<div class="cards ${S.choices.length > 3 ? 'c4' : ''}">` + S.choices.map((c, i) => {
      const d = c.kind === 'evo' ? Sim.EVOS[c.k] : c.kind === 'w' ? Sim.WEAPONS[c.k] : c.kind === 'p' ? Sim.PASSIVES[c.k] : { name: 'Nghỉ chân', desc: 'Hồi 30 máu' };
      return `<button class="card ${c.kind === 'evo' ? 'cevo' : ''}" data-i="${i}">${ico(c.k, 84, c.kind === 'evo')}<b>${d.name}</b><small>${c.kind === 'evo' ? 'TIẾN HÓA' : !c.lv ? 'Dùng ngay' : c.from ? 'Cấp ' + c.from + ' lên ' + c.lv : c.lv > 1 ? 'Mới, cấp ' + c.lv : 'Mới'}</small><span>${c.kind === 'w' ? d.desc[c.from ? c.lv - 1 : 0] : d.desc + (c.kind === 'p' && c.lv - c.from > 1 && c.k !== 'mau' ? ' mỗi cấp' : '')}</span>${hint(c) ? '<em>' + hint(c) + '</em>' : ''}</button>`;
    }).join('') + '</div><p style="margin-top:16px">Bấm phím 1 đến ' + S.choices.length + ' hoặc chạm vào thẻ</p>' + (S.rerolls > 0 ? `<button class="alt" id="re">${ico('doi', 30)} Đổi thẻ (còn ${S.rerolls}, phím R)</button>` : ''));
    if (S.rerolls > 0) $('re').onclick = reroll;
    $('box').querySelectorAll('.card').forEach(b => b.onclick = () => pick(+b.dataset.i));
  }
  function reroll() { if (screen !== 'cards' || performance.now() - cardsAt < 250 || S.rerolls <= 0) return; if (S.net) Net.send({ t: 're' }); else if (Sim.reroll(S)) drain(); }
  function pick(i) { if (performance.now() - cardsAt < 250 || !S.choices[i]) return;
    if (S.net) { Net.send({ t: 'pick', i }); S.p.choices = []; screen = 'wait'; overlay('<h2>Đã chọn</h2><p id="wt">Đang chờ đồng đội...</p>'); return; }
    closeOv(); screen = 'play'; Sim.choose(S, i); drain(); }
  function showEnd(win) {
    const b = bank(win), lord = Sim.CHARS[Sim.DIFFS[S.diff].lord].name, op = S.opened || []; screen = 'end'; let best = 0; try { best = +localStorage.getItem('tst-best') || 0; if (S.kills > best) localStorage.setItem('tst-best', S.kills); } catch (e) { /* trình duyệt chặn lưu */ }
    overlay(`<h1>${win ? 'Đại thắng!' : 'Tướng đã ngã'}</h1><p>${win ? 'Bạn đã hạ ' + lord + '.' : S.bossSpawned ? lord + ' vẫn còn đứng đó.' : 'Còn ' + fmt(Sim.BOSS_TIME - S.t) + ' nữa là gặp ' + lord + '.'}</p><p>Thời gian ${fmt(S.t)}, cấp ${S.p.level}, hạ ${S.kills} quân, mở ${(op[1] | 0) + (op[2] | 0) + (op[3] | 0)} rương${best && S.kills > best ? ' (kỷ lục mới)' : best ? '. Kỷ lục: ' + best : ''}.</p><p class="got">Nhận ${money(b.got)}${win ? ' (có ' + S.bossGold + ' thưởng hạ trùm)' : ''}, tổng ${money(save.gold)}</p>${b.first ? `<p class="got">Đã mở trận ${S.diff + 2}: ${Sim.DIFFS[S.diff + 1].name}!</p>` : ''}<div class="row"><button class="go" id="go">${b.first ? 'Đánh trận ' + (S.diff + 2) : 'Chơi ván mới'}</button><button class="alt" id="shop">Cửa hàng</button><button class="alt" id="home">Trang chính</button></div>`);
    $('go').onclick = start; $('shop').onclick = showShop; $('home').onclick = () => { Net.close(); showMenu(); }; $('go').focus();
    if (S.net) { $('go').textContent = 'Về phòng'; $('go').onclick = () => { screen = 'net'; if (Net.ws) { Net.send(hello()); lobby(); } else showMenu(); }; $('shop').hidden = true; }
  }
  function pause() {
    if (S.net && (screen === 'play' || screen === 'netpause')) { // chơi nhóm không dừng được trận
      if (screen === 'netpause') { closeOv(); screen = 'play'; return; }
      screen = 'netpause'; overlay('<h2>Trận vẫn đang chạy</h2><p>Chơi nhóm không tạm dừng được. ' + (Net.p2p && Net.room && Net.room.you === 0 ? 'Bạn là chủ phòng, rời trận thì cả đội phải dừng. ' : '') + 'Rời trận vẫn giữ số vàng của đội lúc này.</p><div class="row"><button class="go" id="go">Đánh tiếp</button><button class="alt" id="quit">Rời trận</button></div>'); $('go').onclick = pause; $('quit').onclick = () => { bank(false); Net.close(); showMenu(); }; $('go').focus(); return;
    }
    if (screen === 'pause') { closeOv(); screen = 'play'; return; } if (screen !== 'play' || S.mode !== 'play') return;
    screen = 'pause'; overlay('<h2>Đang dừng</h2><p>Bỏ trận vẫn giữ số vàng đã nhặt.</p><div class="row"><button class="go" id="go">Chơi tiếp</button><button class="alt" id="quit">Bỏ trận</button></div>'); $('quit').onclick = () => { bank(false); showMenu(); }; $('go').onclick = pause; $('go').focus();
  }
  // ---- nhạc nền: nhac/menu.mp3, tran.mp3, trum.mp3; thiếu file nào thì im lặng bài đó ----
  const tracks = {}; let touched = false;
  for (const n of ['menu', 'tran', 'trum']) { const a = tracks[n] = new Audio(); a.loop = true; a.preload = 'none'; a.volume = 0; a.onerror = () => { a.bad = true; }; a.src = 'nhac/' + n + '.mp3'; }
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { touched = true; }); // trình duyệt chỉ cho phát sau khi người dùng bấm
  function music(dt) {
    if (!touched) return; const fight = ['play', 'cards', 'pause', 'netpause', 'wait'].includes(screen), want = fight ? (S.boss && !S.boss.dead && !tracks.trum.bad ? 'trum' : 'tran') : 'menu';
    for (const n in tracks) { const a = tracks[n]; if (a.bad) continue; const goal = n === want && !muted && !document.hidden ? (screen === 'play' || !fight ? 0.4 : 0.18) : 0;
      if (goal && a.paused && !a.wait) { a.wait = true; if (a.volume === 0 && n !== 'menu') a.currentTime = 0; a.play().catch(() => {}).finally(() => { a.wait = false; }); }
      a.volume = Math.max(0, Math.min(1, goal > a.volume ? Math.min(goal, a.volume + dt * 0.6) : Math.max(goal, a.volume - dt * 0.6))); if (!goal && a.volume === 0 && !a.paused) a.pause(); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) for (const n in tracks) tracks[n].pause(); });
  function mute() { muted = !muted; $('mute').textContent = muted ? 'Bật tiếng' : 'Tắt tiếng'; $('mute').blur(); }

  // ---- điều khiển ----
  const keys = new Set(); let joy = null;
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (/^(Arrow|Space)/.test(e.code) && screen === 'play') e.preventDefault(); keys.add(e.code);
    if (e.repeat) return;
    if (screen === 'cards' && /^(Digit|Numpad)[1-4]$/.test(e.code)) pick(+e.code.slice(-1) - 1);
    if (screen === 'cards' && e.code === 'KeyR') reroll();
    if (e.code === 'Escape' && screen === 'shop') return showMenu();
    if (e.code === 'Escape' && screen === 'net') return leaveNet();
    if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code === 'KeyM') mute();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); joy = null; if (screen === 'play' && !S.net) pause(); });
  cv.addEventListener('pointerdown', e => { if (screen === 'play') { joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', e => { if (!joy || joy.id !== e.pointerId) return; const x = (e.clientX - joy.x) / 52, y = (e.clientY - joy.y) / 52, l = Math.max(1, Math.hypot(x, y)); joy.dx = x / l; joy.dy = y / l; });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (joy && joy.id === e.pointerId) joy = null; });
  $('pause').onclick = pause; $('mute').onclick = mute;
  const K = (...c) => c.some(x => keys.has(x)) ? 1 : 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    const live = screen === 'play' || (S.net && Net.on && (screen === 'netpause' || screen === 'wait'));
    if (live) {
      if (screen === 'play') acc += dt; const x = joy ? joy.dx : K('ArrowRight', 'KeyD') - K('ArrowLeft', 'KeyA'), y = joy ? joy.dy : K('ArrowDown', 'KeyS') - K('ArrowUp', 'KeyW');
      if (S.net) { acc = 0; if (Net.on) { Net.step(dt, screen === 'play' ? x : 0, screen === 'play' ? y : 0); drain(); } }
      while (acc >= Sim.DT && screen === 'play') { acc -= Sim.DT; Sim.step(S, x, y); drain(); }
      for (const f of fx) { f.t += dt; if (f.vx) { f.x += f.vx * dt; f.y += f.vy * dt; } } for (const n of nums) n.t += dt;
      fx = fx.filter(f => f.t < f.T); nums = nums.filter(n => n.t < 0.6); shake *= Math.pow(0.002, dt); if (shake < 0.3) shake = 0;
    }
    if (live) dirty = true;
    if (dirty) { draw(); hud(); dirty = live; }
    music(dt);
    if (screen === 'menu') duel(now); requestAnimationFrame(frame);
  }
  function duel(now) { // tướng đang chọn gặp trùm của trận đang chọn
    const c = $('duel'); if (!c) return; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const one = (n, f, px, fl) => { const m = SP[n], k = 2; x.save(); x.translate(px, 226); x.scale(fl * k, k); x.drawImage(atlas, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.h, m.w, m.h); x.restore(); };
    const f = calm ? 1 : Math.floor(now / 170) % 4; if (c.dataset.f === f + save.char + save.diff) return; c.dataset.f = f + save.char + save.diff; x.clearRect(0, 0, 460, 230); one(save.char, f, 105, 1); one(Sim.DIFFS[save.diff].lord, f, 355, -1);
  }
  atlas.onload = () => { addEventListener('resize', resize); resize(); showMenu(); if (Net.p2p && Net.can && hashCode_()) openNet(); requestAnimationFrame(frame); };
  atlas.onerror = () => { $('ov').classList.add('on'); $('box').textContent = 'Không tải được sprites.png. File này phải nằm cạnh index.html.'; };
  atlas.src = 'sprites.png';
  window.__game = { get S() { return S; }, get screen() { return screen; }, draw }; // để kiểm thử
})();
