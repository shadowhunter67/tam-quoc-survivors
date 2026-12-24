// Vẽ, âm thanh, điều khiển. Không chứa luật chơi: luật nằm ở sim.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tile = null, dirty = true, W, H, Z, dpr, S = Sim.create(1), screen = 'menu', fx = [], nums = [], shake = 0, camX = 0, camY = 0, acc = 0, last = 0;

  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
    Z = Math.max(0.55, Math.min(1.6, Math.min(W / 620, H / 620))); cache = {}; tile = null; dirty = true; setSpawnR();
  }
  function setSpawnR() { S.spawnR = Math.min(900, Math.hypot(W, H) / 2 / Z + 50); }

  // ---- sprite: thu nhỏ sẵn đúng cỡ màn hình rồi dán lại, nên đông quân vẫn nhẹ ----
  const SP = window.SPRITES, atlas = new Image(); let cache = {};
  const ART = { tot: ['tot-den', 54, 7], ma: ['ma-den', 64, 11], xe: ['xe-den', 58, 11], boss: ['tuong-den', 165, 5] }; // tên ảnh, chiều cao, khung/giây
  const ICON = { si: 0, tuong: 1, tot: 2, binhphap: 3, trong: 4, luong: 5, heal: 6, mau: 0, toc: 2, vang: [1, 3], luc: [1, 1], doi: [1, 2], coin: [1, 0] }, WART = { xe: 'xe-do', phao: 'dan-phao', ma: 'ma-do' };
  const TEAM = [['#ff5a47', 0], ['#5aa9ff', 215], ['#6fe07a', 110], ['#d58bff', 285]]; // màu vòng tên, độ xoay màu áo
  function sprite(name, f, hgt, look) {
    const px = Math.max(8, Math.round(hgt * Z * dpr)), k = name + f + '|' + px + look; if (cache[k]) return cache[k];
    const m = SP[name], q = px / m.h, pad = 4, c = document.createElement('canvas'); c.width = Math.ceil(m.w * q) + pad * 2; c.height = px + pad * 2;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const blit = (dx, dy) => x.drawImage(atlas, m.x + f * m.w, m.y, m.w, m.h, pad + dx, pad + dy, m.w * q, px);
    if (look && look[0] !== 'p') { // 'p1'..'p3' = áo đồng đội; 'flash' = trắng toàn thân, 'gold' = viền vàng cho quân tiến hóa
      const o = look === 'gold' ? 3 : 0; for (let i = 0; i < (o ? 8 : 1); i++) blit(Math.cos(i * 0.785) * o, Math.sin(i * 0.785) * o);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = look === 'gold' ? '#ffd84a' : '#fff'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over';
    }
    if (look !== 'flash') { if (look[0] === 'p') x.filter = 'hue-rotate(' + TEAM[+look[1]][1] + 'deg)'; blit(0, 0); x.filter = 'none'; }
    c.ax = pad + m.ax * q; c.pad = pad; return cache[k] = c;
  }
  // (x, y) là điểm chân chạm đất; face = 1 nhìn phải, -1 nhìn trái
  function put(name, f, hgt, look, x, y, face, tilt) {
    const c = sprite(name, f, hgt, look), u = 1 / (Z * dpr); g.save(); g.translate(x, y); if (tilt) g.rotate(tilt); g.scale(face < 0 ? -u : u, u); g.drawImage(c, -c.ax, -(c.height - c.pad)); g.restore();
  }
  function mid(name, f, size, look, x, y) { const c = sprite(name, f, size, look), u = 1 / (Z * dpr); g.drawImage(c, x - c.width * u / 2, y - c.height * u / 2, c.width * u, c.height * u); }
  function shadow(x, y, r) { g.fillStyle = '#1b2f1a55'; g.beginPath(); g.ellipse(x, y, r, r * 0.35, 0, 0, 7); g.fill(); }

  let grass = null;
  function makeGrass() { // ô cỏ 96 điểm ảnh, lặp liền mạch
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); let s = 7; const R = n => (s = (s * 16807) % 2147483647) % n;
    x.fillStyle = '#7d9f5c'; x.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 46; i++) { x.fillStyle = i % 2 ? '#87a966' : '#749654'; x.fillRect(R(90), R(94), 3 + R(4), 1 + R(2)); }
    for (let i = 0; i < 16; i++) { const a = 2 + R(90), b = 2 + R(90); x.fillStyle = '#5f8145'; x.fillRect(a, b, 1, 2); x.fillRect(a + 2, b, 1, 2); x.fillRect(a + 1, b + 1, 1, 2); }
    for (let i = 0; i < 4; i++) { x.fillStyle = ['#f4ecc2', '#e9b7a0'][i % 2]; x.fillRect(4 + R(88), 4 + R(88), 2, 2); }
    grass = g.createPattern(c, 'repeat');
  }
  const C = 72, BW = 8 * C, BH = 10 * C; // một bàn cờ
  function makeTile() { // vẽ sẵn cả bàn (cỏ, đường kẻ, cung, sông) đúng cỡ màn hình, mỗi khung chỉ dán lại vài lần
    tile = document.createElement('canvas'); tile.width = Math.round(BW * Z * dpr); tile.height = Math.round(BH * Z * dpr);
    const x = tile.getContext('2d', { alpha: false }); x.scale(tile.width / BW, tile.height / BH);
    x.save(); x.scale(3, 3); x.imageSmoothingEnabled = false; x.fillStyle = grass; x.fillRect(0, 0, BW / 3, BH / 3); x.restore();
    x.strokeStyle = '#d9cf9a70'; x.lineWidth = 4; x.beginPath();
    for (let y = 0; y <= BH; y += C) { x.moveTo(0, y); x.lineTo(BW, y); }
    for (let i = 0; i <= BW; i += C) { x.moveTo(i, 0); x.lineTo(i, 4 * C); x.moveTo(i, 5 * C); x.lineTo(i, BH); }
    for (const y of [0, 7 * C]) { x.moveTo(3 * C, y); x.lineTo(5 * C, y + 2 * C); x.moveTo(5 * C, y); x.lineTo(3 * C, y + 2 * C); }
    x.stroke();
    x.fillStyle = '#b9a873'; x.fillRect(0, 4 * C - 3, BW, C + 6); x.fillStyle = '#4c93ad'; x.fillRect(0, 4 * C + 3, BW, C - 6);
  }
  function board() { // chiến trường là bàn cờ lặp vô tận
    if (!tile) makeTile();
    const hw = W / 2 / Z + 20, hh = H / 2 / Z + 20, fl = calm ? 0 : S.t * 14, o = 0.5 / Z;
    for (let j = Math.floor((camY - hh) / BH); j <= Math.floor((camY + hh) / BH); j++) {
      for (let i = Math.floor((camX - hw) / BW); i <= Math.floor((camX + hw) / BW); i++) g.drawImage(tile, i * BW, j * BH, BW + o, BH + o);
      const y = j * BH + 4 * C; g.fillStyle = '#8cc5d3';
      for (let i = Math.floor((camX - hw - fl) / 54); i * 54 + fl < camX + hw; i++) g.fillRect(i * 54 + fl, y + 12 + ((i * 37) % 48 + 48) % 48, 18, 3);
    }
  }
  function draw() {
    const p = S.p; camX = p.x; camY = p.y; const sh = calm ? 0 : shake;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#7d9f5c'; g.fillRect(0, 0, W, H);
    g.translate(W / 2 + (Math.random() - 0.5) * sh, H / 2 + (Math.random() - 0.5) * sh); g.scale(Z, Z); g.translate(-camX, -camY);
    board();
    const vx = W / 2 / Z + 60, vy = H / 2 / Z + 60, vis = o => Math.abs(o.x - camX) < vx && Math.abs(o.y - camY) < vy;
    for (const m of S.gems) if (vis(m)) {
      const r = m.heal ? 8 : m.v >= 5 ? 7 : m.v >= 2 ? 6 : 4.5; g.fillStyle = m.v >= 5 ? '#ffd23f' : m.v >= 2 ? '#d79bff' : '#6fe0ff';
      if (m.heal) mid('bieu-tuong', 8, 32, '', m.x, m.y); else if (m.coin) mid('bieu-tuong-2', 0, 22 + m.coin * 2, '', m.x, m.y);
      else { g.beginPath(); g.moveTo(m.x, m.y - r); g.lineTo(m.x + r, m.y); g.lineTo(m.x, m.y + r); g.lineTo(m.x - r, m.y); g.closePath(); g.strokeStyle = '#1d2b3a'; g.lineWidth = 3; g.stroke(); g.fill(); }
    }
    for (const e of S.enemies) if (e.st === 1 && e.ax != null && (e.type === 'xe' || e.type === 'boss')) { // báo trước cú lao
      g.strokeStyle = '#ff5a4766'; g.lineWidth = e.r * 2; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + e.ax * 330, e.y + e.ay * 330); g.stroke();
    }
    for (const s of S.shots) if (s.k === 'phao' && s.u >= 0) { g.strokeStyle = s.screen ? '#ffd257' : '#f3e7c9aa'; g.lineWidth = 2; g.beginPath(); g.arc(s.tx, s.ty, s.r * Math.min(1, s.u), 0, 7); g.stroke(); }
    const seen = S.enemies.filter(vis).sort((a, b) => a.y - b.y); // xa vẽ trước, gần vẽ sau
    for (const e of seen) {
      const hop = e.type === 'ma' && e.st ? Math.sin(Math.max(0, e.tm) / 0.35 * Math.PI) * 12 : 0;
      const [name, h, fps] = ART[e.type], stop = e.stun > 0 || (e.type === 'ma' ? !e.st : e.st === 1), feet = e.y + e.r * 0.85;
      const tg = S.players.length > 1 ? S.players.reduce((a, q) => !q.dead && !q.gone && (a.dead || a.gone || Math.hypot(q.x - e.x, q.y - e.y) < Math.hypot(a.x - e.x, a.y - e.y)) ? q : a) : p;
      if (Math.abs(tg.x - e.x) > 6) e.face = tg.x > e.x ? 1 : -1;
      shadow(e.x, feet, e.r * 1.15); put(name, stop ? 1 : Math.floor(S.t * fps + e.id * 0.7) % 4, h, e.flash > 0 ? 'flash' : '', e.x, feet - hop, e.face || 1);
      if (e.stun > 0) { g.fillStyle = '#ffd257'; for (let i = 0; i < 3; i++) { const a = S.t * 7 + i * 2.1; g.fillRect(e.x + Math.cos(a) * e.r * 0.8 - 2.5, e.y + e.r - ART[e.type][1] - 4 + Math.sin(a) * 4, 5, 5); } }
    }
    const team = S.players.length > 1;
    function drawHero(q) {
      if (q.gone) return; if (Math.abs(q.fx) > 0.2) q.face = q.fx > 0 ? 1 : -1; const col = TEAM[q.id][0], look = q.id ? 'p' + q.id : '';
      if (q.dead) { // ngã: nằm nghiêng, vòng tròn đầy dần khi có người cứu
        if (!team) return; g.globalAlpha = 0.6; put('tuong-do', 1, 62, look, q.x + 24, q.y + 16, 1, -1.5); g.globalAlpha = 1;
        g.lineWidth = 5; g.strokeStyle = '#0d292599'; g.beginPath(); g.arc(q.x, q.y, 75, 0, 7); g.stroke(); g.strokeStyle = col; g.beginPath(); g.arc(q.x, q.y, 75, -1.57, -1.57 + q.rev * 6.283); g.stroke();
      } else {
        shadow(q.x, q.y + 13, 17); if (team) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, q.y + 13, 20, 8, 0, 0, 7); g.stroke(); }
        g.globalAlpha = q.inv > 0 && S.mode === 'play' && Math.floor(q.inv * 16) % 2 ? 0.55 : 1;
        put('tuong-do', q.moving && S.mode === 'play' ? Math.floor(S.t * 9 + q.id) % 4 : 1, 62, look, q.x, q.y + 13, q.face || 1); g.globalAlpha = 1;
        g.fillStyle = '#0d2925'; g.fillRect(q.x - 24, q.y + 20, 48, 7); g.fillStyle = q.hp / q.maxHp < 0.3 ? '#ff5a47' : '#8df0b4'; g.fillRect(q.x - 23, q.y + 21, 46 * q.hp / q.maxHp, 5);
      }
      if (team) label(q.dead ? Net.names[q.id] + ' cần cứu!' : Net.names[q.id], q.x, q.y + 42, col);
    }
    function label(t, x, y, col) { g.font = '700 13px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#0d2925'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
    for (const s of S.shots) {
      const tl = s.k === 'xe' ? Math.atan(s.vy / (Math.abs(s.vx) < 1 ? 1 : s.vx)) : 0; // nghiêng theo hướng lao
      if (s.k === 'xe') { g.strokeStyle = s.evo ? '#ffd25755' : '#ff8a6b55'; g.lineWidth = s.r * 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12); g.stroke(); g.lineCap = 'butt'; put('xe-do', Math.floor(s.life * 16) % 4, s.r * (s.evo ? 1.6 : 2.1), s.evo ? 'gold' : '', s.x - Math.sin(tl) * s.r * 0.9, s.y + Math.cos(tl) * s.r * 0.9, s.vx < 0 ? -1 : 1, tl); }
      else if (s.u >= 0 && s.k === 'ma') { shadow(s.x, s.y + 14, 18); put('ma-do', Math.min(3, Math.floor(s.u * 4)), s.evo ? 74 : 62, s.evo ? 'gold' : '', s.x, s.y + 14 - s.z, s.tx >= s.sx ? 1 : -1); }
      else if (s.u >= 0) { shadow(s.x, s.y, s.small ? 8 : 13); mid('dan-phao', Math.floor(S.t * 12) % 4, s.small ? 26 : s.evo ? 50 : 40, s.evo ? 'gold' : '', s.x, s.y - s.z); }
    }
    if (screen !== 'menu' && screen !== 'net') { for (const q of S.players) if (q !== p) drawHero(q); drawHero(p); } // mình luôn vẽ sau cùng để không lạc mất mình giữa đám đông
    for (const s of S.eshots) { g.fillStyle = '#ffd257'; g.beginPath(); g.arc(s.x, s.y, s.r + 2, 0, 7); g.fill(); g.fillStyle = '#c2281d'; g.beginPath(); g.arc(s.x, s.y, s.r - 2, 0, 7); g.fill(); }
    for (const f of fx) {
      const u = f.t / f.T;
      if (f.k === 'ghost') { g.globalAlpha = 1 - u; put(ART[f.type][0], 0, ART[f.type][1], 'flash', f.x, f.y - u * 16, f.face); }
      else if (f.k === 'ring') { g.globalAlpha = 1 - u; g.strokeStyle = f.c; g.lineWidth = 7 * (1 - u) + 1; g.beginPath(); g.arc(f.x, f.y, f.r * (0.4 + 0.6 * Math.sqrt(u)), 0, 7); g.stroke(); g.globalAlpha = (1 - u) * 0.3; g.fillStyle = f.c; g.fill(); }
      else { g.globalAlpha = 1 - u; g.fillStyle = f.c; g.fillRect(f.x - 2.5, f.y - 2.5, 5, 5); }
    }
    g.textAlign = 'center';
    for (const n of nums) { g.globalAlpha = Math.min(1, 2 - n.t / 0.3); g.font = `800 ${n.crit ? 20 : 14}px "Segoe UI",sans-serif`; g.lineWidth = 3; g.strokeStyle = '#0d2925'; g.strokeText(n.v, n.x, n.y - n.t * 40); g.fillStyle = n.crit ? '#ffd257' : '#fff'; g.fillText(n.v, n.x, n.y - n.t * 40); }
    g.globalAlpha = 1;
    if (team) for (const q of S.players) { // mũi tên ở mép màn hình chỉ chỗ đồng đội
      if (q === p || q.gone) continue; const dx = q.x - camX, dy = q.y - camY, k = Math.max(Math.abs(dx) / (W / 2 / Z - 40), Math.abs(dy) / (H / 2 / Z - 70)); if (k <= 1) continue;
      const x = camX + dx / k, y = camY + dy / k, a = Math.atan2(dy, dx); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = TEAM[q.id][0]; g.strokeStyle = '#0d2925'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 0); g.lineTo(-9, -11); g.lineTo(-9, 11); g.closePath(); g.stroke(); g.fill(); g.restore(); label(Net.names[q.id] + (q.dead ? ' cần cứu!' : ''), x, y + 28, TEAM[q.id][0]);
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
  const ring = (x, y, r, c) => fx.push({ k: 'ring', x, y, r, c, t: 0, T: 0.35 });
  function drain() {
    for (const e of S.events) { const other = e.p !== undefined && e.p !== S.p.id; if (other && !['down', 'revive', 'coin'].includes(e.k)) continue; // tiếng và rung chỉ cho việc của mình
    switch (e.k) {
      case 'hit': if (nums.length < 90) nums.push({ x: e.x + Math.random() * 14 - 7, y: e.y, v: e.v, crit: e.crit, t: 0 }); tone('hit', 0.04, 420, 180, 0.06, 0.05); break;
      case 'die': tone('die', 0.05, 900, 300, 0.07, 0.06, 'square'); fx.push({ k: 'ghost', type: e.type, x: e.x, y: e.y + 12, face: S.p.x > e.x ? 1 : -1, t: 0, T: 0.25 }); for (let i = 0; i < 6 && fx.length < 350; i++) { const a = Math.random() * 7, v = 60 + Math.random() * 130; fx.push({ k: 'p', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? '#f3e7c9' : '#b89a62', t: 0, T: 0.4 }); } break;
      case 'boom': ring(e.x, e.y, e.r, e.screen ? '#ffd257' : '#ff8a6b'); shake = Math.max(shake, e.screen ? 9 : 5); tone('boom', 0.05, 150, 38, 0.32, 0.28); break;
      case 'stomp': ring(e.x, e.y, e.r, '#f3e7c9'); tone('stomp', 0.05, 240, 90, 0.1, 0.13); break;
      case 'xe': tone('xe', 0, 170, 420, 0.2, 0.08, 'sawtooth'); break;
      case 'phao': tone('phao', 0, 320, 120, 0.14, 0.12); break;
      case 'gem': tone('gem', 0.03, 1100, 1500, 0.06, 0.04, 'sine'); break;
      case 'down': if (S.players.length > 1) { banner(other ? Net.names[e.p] + ' đã ngã, đứng cạnh để cứu!' : 'Bạn đã ngã, chờ đồng đội cứu!'); arp('dn', [330, 247]); } break;
      case 'revive': banner((other ? Net.names[e.p] : 'Bạn') + ' đã đứng dậy!'); ring(e.x, e.y, 90, '#8df0b4'); arp('rv', [523, 784]); break;
      case 'coin': nums.push({ x: e.x, y: e.y, v: '+' + e.v + ' vàng', crit: true, t: 0 }); tone('coin', 0.03, 1300, 1900, 0.12, 0.07, 'square'); break;
      case 'heal': tone('heal', 0, 500, 1000, 0.25, 0.12, 'sine'); break;
      case 'ouch': shake = 12; tone('ouch', 0, 210, 60, 0.22, 0.22, 'sawtooth'); break;
      case 'volley': tone('vol', 0, 700, 200, 0.3, 0.1, 'square'); break;
      case 'wave': banner('Quân đen vây thành!'); arp('w', [220, 220, 330]); break;
      case 'boss': banner('Tướng đen xuất trận!'); shake = 16; arp('b', [165, 156, 147, 110]); break;
      case 'level': arp('l', [523, 659, 784, 1047]); if (S.mode === 'levelup') showCards(); break;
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
  function ico(k, size, evo) { // hình minh hoạ cắt từ sprites.png
    const isW = !!WART[k], two = Array.isArray(ICON[k]), m = SP[isW ? WART[k] : two ? 'bieu-tuong-2' : 'bieu-tuong'], q = size / Math.max(m.w, m.h), f = isW ? 0 : two ? ICON[k][1] : ICON[k];
    return `<span class="ic ${evo ? 'evo' : ''}" style="width:${size}px;height:${size}px"><i style="width:${m.w * q}px;height:${m.h * q}px;background-size:${atlas.naturalWidth * q}px;background-position:${-(m.x + f * m.w) * q}px ${-m.y * q}px"></i></span>`;
  }
  const chip = (k, lv, evo) => `<div class="chip">${ico(k, 48, evo)}${lv}</div>`;
  function overlay(html) { $('box').innerHTML = html; $('ov').classList.add('on'); joy = null; }
  function closeOv() { $('ov').classList.remove('on'); }
  // ---- kho lưu giữa các ván ----
  const SKEY = 'tst-save';
  const save = (() => { // đọc và lọc lại, phòng dữ liệu hỏng
    let r = {}; try { r = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { r = {}; }
    const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0)), up = {}; for (const k in Sim.SHOP) up[k] = int(r.up && r.up[k], Sim.SHOP[k].cost.length);
    const s = { gold: int(r.gold, 1e9), up, open: int(r.open, 4), won: int(r.won, 5), diff: 0, start: 'xe' }; s.diff = int(r.diff, s.open); if (canStart(r.start, up)) s.start = r.start; return s;
  })();
  function store() { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) { /* trình duyệt chặn lưu: vẫn chơi được, chỉ không giữ lại */ } }
  function canStart(k, up) { return k === 'xe' || (k === 'phao' && up.khoiphao > 0) || (k === 'ma' && up.khoima > 0); }
  function bank(win) { // cộng vàng đúng một lần mỗi ván
    if (S.banked) return S.banked; const got = Math.floor(S.gold); save.gold += got; const d = S.diff, first = win && d === save.open && d < 4;
    if (win) { if (d <= save.open) save.won = Math.max(save.won, d + 1); if (first) { save.open = d + 1; save.diff = d + 1; } } store(); return S.banked = { got, first };
  }
  const money = n => `<span class="money">${ico('coin', 30)}${n.toLocaleString('vi-VN')}</span>`;
  const PIECES = { xe: 'Xe', phao: 'Pháo', ma: 'Mã' };
  function showMenu() {
    screen = 'menu';
    overlay(`<canvas id="duel" width="460" height="230"></canvas><h1>Tướng Sinh Tồn</h1><p>Chỉ cần di chuyển, các quân của bạn tự ra đòn. Trụ đến phút thứ 4 rồi hạ Tướng đen.<br>Máy tính: phím mũi tên hoặc WASD. Điện thoại: chạm và kéo.</p>
      <div class="lab">Mức khó</div><div class="opts" id="diffs">${Sim.DIFFS.map((d, i) => `<button class="opt" data-i="${i}" aria-pressed="${i === save.diff}" ${i > save.open ? 'disabled' : ''}><b>${i + 1}. ${d.name}</b><small>${i > save.open ? 'Thắng mức ' + i + ' để mở' : (i < save.won ? 'Đã thắng · ' : '') + 'Vàng x' + String(d.gold).replace('.', ',')}</small></button>`).join('')}</div>
      <div class="lab">Quân khởi đầu</div><div class="opts three" id="starts">${Object.keys(PIECES).map(k => `<button class="opt" data-k="${k}" aria-pressed="${k === save.start}" ${canStart(k, save.up) ? '' : 'disabled'}>${ico(k, 44)}<b>${PIECES[k]}</b>${canStart(k, save.up) ? '' : '<small>Mua ở cửa hàng</small>'}</button>`).join('')}</div>
      <div class="row"><button class="go" id="go">Vào trận</button>${Net.can ? '<button class="alt" id="party">Chơi nhóm</button>' : ''}<button class="alt" id="shop">Cửa hàng ${money(save.gold)}</button></div>`);
    if (Net.can) $('party').onclick = openNet;
    dirty = true; $('go').onclick = start; $('shop').onclick = showShop; $('go').focus({ preventScroll: true });
    const sel = (id, f) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { f(b); store(); $(id).querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); });
    sel('diffs', b => save.diff = +b.dataset.i); sel('starts', b => save.start = b.dataset.k);
  }
  function showShop(focusKey) {
    screen = 'shop';
    overlay(`<h2>Cửa hàng</h2><p>Bạn có ${money(save.gold)}. Mua một lần, dùng cho mọi ván sau.</p><div class="shop">${Object.entries(Sim.SHOP).map(([k, d]) => {
      const lv = save.up[k], max = d.cost.length, c = d.cost[lv], full = lv >= max;
      return `<div class="item">${ico(k === 'khoiphao' ? 'phao' : k === 'khoima' ? 'ma' : k, 56)}<div><b>${d.name}</b><span>${d.desc}</span><span class="pips" aria-label="Cấp ${lv} trên ${max}">${d.cost.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span></div><button class="buy" data-k="${k}" ${full || save.gold < c ? 'disabled' : ''}>${full ? 'Đã đủ' : ico('coin', 22) + c}</button></div>`;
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
    Net.close(); S = Sim.create(null, { diff: save.diff, up: save.up, start: save.start }); setSpawnR(); fx = []; nums = []; shake = 0; acc = 0; gearKey = ''; screen = 'play'; closeOv(); if (document.activeElement) document.activeElement.blur();
  }
  // ---- chơi nhóm ----
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); let note = '';
  const myName = () => { try { return localStorage.getItem('tst-name') || ''; } catch (e) { return ''; } };
  const hello = () => ({ t: 'hi', name: myName() || 'Người chơi', up: save.up, start: save.start, view: Math.ceil(Math.max(W, H) / 2 / Z) });
  function openNet() { note = ''; if (Net.p2p) { Net.S = null; return lobby(); } screen = 'net'; Net.S = null; overlay('<h2>Chơi nhóm</h2><p>Đang nối tới máy chủ...</p>'); Net.connect(hello()); }
  function leaveNet() { if (Net.p2p) { const in_ = Net.room || Net.code || joining; joining = false; Net.close(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); return in_ ? lobby() : showMenu(); } if (Net.room) Net.send({ t: 'leave' }); else { Net.close(); showMenu(); } }
  function lobby() {
    if (Net.on || screen === 'end') return; screen = 'net'; dirty = true; const R = Net.room, was = document.activeElement && ['nm', 'ma'].includes(document.activeElement.id);
    if (was) return setTimeout(lobby, 700); // đang gõ tên thì đừng vẽ lại
    const boss = R && R.you === 0; if (Net.p2p && !R) return doors(); joining = false;
    overlay('<h2>Chơi nhóm</h2>' + (note ? `<p class="got">${esc(note)}</p>` : '') + (R && Net.code ? `<p class="ma">Mã phòng <b>${esc(Net.code)}</b><button class="alt" id="chep">Chép link mời</button></p>` : '') + (R
      ? `<div class="mem">${[0, 1, 2, 3].map(i => R.members[i] !== undefined ? `<div class="who" style="border-color:${TEAM[i][0]}"><i style="background:${TEAM[i][0]}"></i>${esc(R.members[i])}${i === R.you ? ' (bạn)' : ''}${i === 0 ? '<small>Chủ phòng</small>' : ''}</div>` : '<div class="who empty">Còn trống</div>').join('')}</div>
        <div class="lab">Mức khó</div><div class="opts" id="diffs">${Sim.DIFFS.map((d, i) => `<button class="opt" data-i="${i}" aria-pressed="${i === R.diff}" ${!boss || i > save.open ? 'disabled' : ''}><b>${i + 1}. ${d.name}</b></button>`).join('')}</div>
        <p style="margin-top:14px">Kinh nghiệm và vàng chia chung. Ai ngã, đồng đội đứng cạnh 3 giây là cứu được.</p>
        <div class="row">${boss ? '<button class="go" id="go">Bắt đầu</button>' : '<b>Chờ chủ phòng bắt đầu...</b>'}<button class="alt" id="out">Rời phòng</button></div>`
      : `<p><label>Tên của bạn <input id="nm" maxlength="16" value="${esc(myName())}" placeholder="Người chơi"></label></p>
        <div class="rooms">${Net.rooms.map(r => `<button class="alt" data-id="${Number(r.id)}" ${r.playing || r.n >= 4 ? 'disabled' : ''}>Phòng của ${esc(r.name)} · ${Number(r.n)}/4 · Mức ${Number(r.diff) + 1}${r.playing ? ' · đang đánh' : ''}</button>`).join('') || '<p>Chưa có phòng nào. Hãy tạo phòng rồi gọi bạn bè vào.</p>'}</div>
        <div class="row"><button class="go" id="go">Tạo phòng</button><button class="alt" id="out">Trang chính</button></div>`));
    note = ''; $('out').onclick = leaveNet; if (R && Net.code) $('chep').onclick = async () => { const u = invite(); try { await navigator.clipboard.writeText(u); $('chep').textContent = 'Đã chép'; } catch (e) { prompt('Chép link này gửi cho bạn bè:', u); } };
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
    cards: m => { S.mode = 'levelup'; if (S.p.choices.length) { const k = JSON.stringify(m.ch) + m.level; if (screen !== 'cards' || lvKey !== k) { lvKey = k; arp('l', [523, 659, 784, 1047]); showCards(); } } else { if (screen !== 'wait') { screen = 'wait'; overlay('<h2>Đã chọn</h2><p id="wt"></p>'); } $('wt').textContent = 'Đang chờ: ' + m.wait.join(', ') + ' (tối đa ' + m.left + ' giây)'; } },
    resume: () => { if (screen === 'cards' || screen === 'wait') { closeOv(); screen = 'play'; lvKey = ''; } },
    end: m => { S.gold = m.gold; S.bossGold = m.bossGold; S.kills = m.kills; S.p.level = m.level; S.t = m.time; S.bossSpawned = m.boss; S.mode = m.win ? 'win' : 'dead'; const s = S; setTimeout(() => { if (S === s) showEnd(m.win); }, 900); },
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
    overlay('<h2>Lên cấp ' + S.p.level + '. Chọn một</h2><div class="cards">' + S.choices.map((c, i) => {
      const d = c.kind === 'evo' ? Sim.EVOS[c.k] : c.kind === 'w' ? Sim.WEAPONS[c.k] : c.kind === 'p' ? Sim.PASSIVES[c.k] : { name: 'Nghỉ chân', desc: 'Hồi 30 máu' };
      return `<button class="card ${c.kind === 'evo' ? 'cevo' : ''}" data-i="${i}">${ico(c.k, 84, c.kind === 'evo')}<b>${d.name}</b><small>${c.kind === 'evo' ? 'TIẾN HÓA' : c.lv === 1 ? 'Mới' : c.lv ? 'Lên cấp ' + c.lv : 'Dùng ngay'}</small><span>${c.kind === 'w' ? d.desc[c.lv - 1] : d.desc}</span>${hint(c) ? '<em>' + hint(c) + '</em>' : ''}</button>`;
    }).join('') + '</div><p style="margin-top:16px">Bấm phím 1, 2, 3 hoặc chạm vào thẻ</p>' + (S.rerolls > 0 ? `<button class="alt" id="re">${ico('doi', 30)} Đổi thẻ (còn ${S.rerolls}, phím R)</button>` : ''));
    if (S.rerolls > 0) $('re').onclick = reroll;
    $('box').querySelectorAll('.card').forEach(b => b.onclick = () => pick(+b.dataset.i));
  }
  function reroll() { if (screen !== 'cards' || performance.now() - cardsAt < 250 || S.rerolls <= 0) return; if (S.net) Net.send({ t: 're' }); else if (Sim.reroll(S)) drain(); }
  function pick(i) { if (performance.now() - cardsAt < 250 || !S.choices[i]) return;
    if (S.net) { Net.send({ t: 'pick', i }); S.p.choices = []; screen = 'wait'; overlay('<h2>Đã chọn</h2><p id="wt">Đang chờ đồng đội...</p>'); return; }
    closeOv(); screen = 'play'; Sim.choose(S, i); drain(); }
  function showEnd(win) {
    const b = bank(win); screen = 'end'; let best = 0; try { best = +localStorage.getItem('tst-best') || 0; if (S.kills > best) localStorage.setItem('tst-best', S.kills); } catch (e) { /* trình duyệt chặn lưu */ }
    overlay(`<h1>${win ? 'Chiếu hết!' : 'Tướng đã ngã'}</h1><p>${win ? 'Bạn đã hạ Tướng đen.' : S.bossSpawned ? 'Tướng đen vẫn còn đứng đó.' : 'Còn ' + fmt(Sim.BOSS_TIME - S.t) + ' nữa là gặp Tướng đen.'}</p><p>Thời gian ${fmt(S.t)}, cấp ${S.p.level}, hạ ${S.kills} quân${best && S.kills > best ? ' (kỷ lục mới)' : best ? '. Kỷ lục: ' + best : ''}.</p><p class="got">Nhận ${money(b.got)}${win ? ' (có ' + S.bossGold + ' thưởng hạ trùm)' : ''}, tổng ${money(save.gold)}</p>${b.first ? `<p class="got">Đã mở mức ${S.diff + 2}: ${Sim.DIFFS[S.diff + 1].name}!</p>` : ''}<div class="row"><button class="go" id="go">${b.first ? 'Đánh mức ' + (S.diff + 2) : 'Chơi ván mới'}</button><button class="alt" id="shop">Cửa hàng</button><button class="alt" id="home">Trang chính</button></div>`);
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
    if (screen === 'cards' && /^(Digit|Numpad)[123]$/.test(e.code)) pick(+e.code.slice(-1) - 1);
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
  function duel(now) { // hai Tướng bước đi ở màn hình mở đầu
    const c = $('duel'); if (!c) return; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const one = (n, f, px, fl) => { const m = SP[n], k = 2; x.save(); x.translate(px, 226); x.scale(fl * k, k); x.drawImage(atlas, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.h, m.w, m.h); x.restore(); };
    const f = calm ? 1 : Math.floor(now / 170) % 4; if (c.dataset.f === '' + f) return; c.dataset.f = f; x.clearRect(0, 0, 460, 230); one('tuong-do', f, 105, 1); one('tuong-den', f, 345, -1);
  }
  atlas.onload = () => { makeGrass(); addEventListener('resize', resize); resize(); showMenu(); if (Net.p2p && Net.can && hashCode_()) openNet(); requestAnimationFrame(frame); };
  atlas.onerror = () => { $('ov').classList.add('on'); $('box').textContent = 'Không tải được sprites.png. File này phải nằm cạnh index.html.'; };
  atlas.src = 'sprites.png';
  window.__game = { get S() { return S; }, get screen() { return screen; }, draw }; // để kiểm thử
})();
