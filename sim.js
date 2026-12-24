// Luật chơi thuần: không đụng DOM, chạy được cả trong trình duyệt lẫn Node (xem test-sim.js).
(function (root) {
  'use strict';
  const DT = 1 / 60, CELL = 48, MAX_ENEMIES = 500, BOSS_TIME = 240;
  // Tám nước đi của quân Mã (hình chữ L)
  const L_MOVES = [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];

  const WEAPONS = {
    xe: { name: 'Xe', max: 6, dmg: [16, 20, 24, 28, 34, 42], cd: [1.5, 1.4, 1.3, 1.2, 1.1, 1], dirs: [1, 2, 2, 4, 4, 4], r: [24, 24, 30, 30, 34, 40],
      desc: ['Lao thẳng vào quân địch gần nhất, xuyên mọi quân cản đường', 'Lao thêm về phía sau', 'Thân xe to hơn, mạnh hơn', 'Lao bốn hướng cùng lúc', 'Mạnh hơn, hồi nhanh hơn', 'Thân xe rất to, sát thương tối đa'] },
    phao: { name: 'Pháo', max: 6, dmg: [36, 44, 50, 58, 64, 74], cd: [1.9, 1.8, 1.7, 1.6, 1.5, 1.4], n: [1, 1, 2, 2, 3, 3], r: [62, 72, 72, 84, 84, 100],
      desc: ['Nã vào quân địch gần nhất, nổ lan. Có quân làm ngòi ở giữa thì sát thương tăng 60%', 'Vụ nổ rộng hơn', 'Bắn hai phát mỗi lượt', 'Nổ rộng hơn, hồi nhanh hơn', 'Bắn ba phát mỗi lượt', 'Vụ nổ khổng lồ'] },
    ma: { name: 'Mã', max: 6, dmg: [22, 26, 30, 36, 42, 52], cd: [2.6, 2.5, 2.4, 2.2, 2, 1.8], hops: [3, 4, 5, 6, 7, 8], r: [46, 46, 52, 52, 58, 66],
      desc: ['Nhảy chữ L vào chỗ đông địch, giẫm nát nơi đáp xuống', 'Nhảy bốn bước', 'Nhảy năm bước, giẫm rộng hơn', 'Nhảy sáu bước', 'Nhảy bảy bước, mạnh hơn', 'Nhảy tám bước, sát thương tối đa'] },
  };
  // Tiến hóa: quân đạt cấp tối đa + có nâng cấp phụ `need` thì thẻ tiến hóa chắc chắn hiện ở lần lên cấp kế tiếp
  const EVOS = {
    xe: { name: 'Song Xe', need: 'trong', dmg: 42, cd: 1.05, r: 38, desc: 'Hai xe sóng đôi lao đủ bốn hướng rồi quay về, quét địch hai lượt' },
    phao: { name: 'Pháo Liên Hoàn', need: 'binhphap', dmg: 74, cd: 1.35, n: 3, r: 100, desc: 'Mỗi vụ nổ bắn tiếp hai phát pháo nhỏ sang quân địch gần đó' },
    ma: { name: 'Mã Ngọa Tào', need: 'tot', dmg: 54, cd: 1.8, hops: 8, r: 70, desc: 'Hai ngựa cùng nhảy, quân bị giẫm choáng 0,7 giây (trừ Tướng đen)' },
  };
  const PASSIVES = {
    si: { name: 'Sĩ', max: 5, desc: 'Máu tối đa +20 và hồi ngay 20 máu' },
    tuong: { name: 'Tượng', max: 5, desc: 'Giảm 1,5 sát thương mỗi lần trúng đòn' },
    tot: { name: 'Tốt', max: 5, desc: 'Tốc độ di chuyển +8%' },
    binhphap: { name: 'Binh pháp', max: 5, desc: 'Sát thương mọi quân +12%' },
    trong: { name: 'Trống trận', max: 5, desc: 'Các quân ra đòn nhanh hơn 8%' },
    luong: { name: 'Quân lương', max: 5, desc: 'Tầm hút kinh nghiệm +35%' },
  };
  const ENEMIES = {
    tot: { hp: 14, sp: 62, dmg: 6, r: 15, xp: 1 },
    ma: { hp: 24, sp: 0, dmg: 8, r: 16, xp: 2 },
    xe: { hp: 90, sp: 48, dmg: 14, r: 20, xp: 5 },
    boss: { hp: 7500, sp: 72, dmg: 20, r: 44, xp: 0 },
  };

  // Năm mức khó: nhân máu, số lượng, sát thương địch, máu trùm và vàng. Thắng mức này mở mức kế.
  const DIFFS = [
    { name: 'Tập trận', hp: 1, n: 1, dmg: 1, boss: 1, gold: 1 },
    { name: 'Giao tranh', hp: 1.35, n: 1.2, dmg: 1.2, boss: 1.4, gold: 1.5 },
    { name: 'Khổ chiến', hp: 1.75, n: 1.4, dmg: 1.4, boss: 1.9, gold: 2.2 },
    { name: 'Tử chiến', hp: 2.2, n: 1.6, dmg: 1.65, boss: 2.5, gold: 3 },
    { name: 'Tuyệt địa', hp: 2.5, n: 1.7, dmg: 1.8, boss: 3.2, gold: 4 },
  ];
  // Cửa hàng: mua bằng vàng, giữ mãi giữa các ván. cost[i] = giá lên cấp i+1
  const SHOP = {
    mau: { name: 'Luyện thể', desc: 'Máu ban đầu +10', cost: [40, 80, 140, 220, 320] },
    luc: { name: 'Rèn binh khí', desc: 'Sát thương +5%', cost: [50, 100, 170, 260, 380] },
    toc: { name: 'Ngựa tốt', desc: 'Tốc độ di chuyển +3%', cost: [30, 60, 110, 180, 260] },
    vang: { name: 'Hậu cần', desc: 'Vàng nhận được +10%', cost: [40, 90, 150, 240, 340] },
    doi: { name: 'Đổi quân lệnh', desc: 'Mỗi ván thêm 1 lần đổi thẻ lên cấp', cost: [80, 200, 400] },
    khoiphao: { name: 'Khởi binh: Pháo', desc: 'Được chọn bắt đầu ván bằng Pháo', cost: [150] },
    khoima: { name: 'Khởi binh: Mã', desc: 'Được chọn bắt đầu ván bằng Mã', cost: [150] },
  };
  const COIN = { tot: 1, ma: 2, xe: 4 };

  function mulberry(a) {
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const xpNeed = lv => Math.round(4 + lv * 3 + lv * lv * 0.35);

  // opt: { diff: 0..4, up: { mau: 2, ... }, start: 'xe' | 'phao' | 'ma' }; chơi nhóm: { diff, players: [{ up, start }, ...] }
  // Kinh nghiệm, cấp và vàng dùng chung cả đội (cấp lưu ở players[0]); máu, quân, thẻ thì mỗi người một bộ.
  function hero(o, i, n) {
    const up = o.up || {}, u = k => up[k] || 0, hp = 100 + 10 * u('mau');
    return { id: i, x: n > 1 ? Math.cos(i / n * 6.283) * 45 : 0, y: n > 1 ? Math.sin(i / n * 6.283) * 45 : 0, r: 15, hp, maxHp: hp, fx: 1, fy: 0, inv: 0, level: 1, xp: 0, next: 0, moving: false, ix: 0, iy: 0, dead: false, gone: false, rev: 0,
      power: 1 + 0.05 * u('luc'), pace: 1 + 0.03 * u('toc'), greed: 1 + 0.1 * u('vang'), rerolls: u('doi'), weapons: { [o.start || 'xe']: { lv: 1, cd: 0.6 } }, passives: {}, choices: [] };
  }
  function create(seed, opt) {
    const o = opt || {}, list = o.players || [o], n = list.length, players = list.map((q, i) => hero(q, i, n));
    const S = {
      diff: o.diff || 0, D: DIFFS[o.diff || 0], crowd: 1 + 0.6 * (n - 1), tough: 1 + 0.3 * (n - 1), bossMul: 1 + 1.1 * (n - 1), gold: 0,
      rnd: mulberry(seed == null ? (Math.random() * 1e9) | 0 : seed), t: 0, mode: 'play', nextId: 1, sid: 1, spawnAcc: 0, waves: [60, 120, 180], bossSpawned: false, boss: null, kills: 0, spawnR: 640,
      players, live: players, p: players[0], enemies: [], shots: [], eshots: [], gems: [], events: [], grid: new Map(),
    };
    for (const k of ['weapons', 'passives', 'choices', 'rerolls']) Object.defineProperty(S, k, { get: () => S.p[k], set: v => { S.p[k] = v; } }); // lối tắt cho chế độ một người
    S.p.next = need(S, 1); return S;
  }
  const need = (S, lv) => Math.round(xpNeed(lv) * S.crowd);
  const pas = (p, k) => p.passives[k] || 0;
  const dmgMul = p => (1 + 0.12 * pas(p, 'binhphap')) * p.power;
  function gain(S, v, p) { const g = v * S.D.gold * (p || S.p).greed; S.gold += g; return Math.round(g); }
  function nearest(S, x, y) { const L = S.live; let b = L[0]; if (L.length > 1) { let bd = 1e18; for (const p of L) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; b = p; } } } return b || S.p; }
  const drop = (S, o) => { o.id = S.sid++; o.pull = 0; S.gems.push(o); };
  const shoot = (S, p, o) => { o.id = S.sid++; o.p = p; return o; };

  // ---- lưới ô để tìm va chạm nhanh ----
  const key = (cx, cy) => (cx + 32768) * 65536 + (cy + 32768);
  function rebuild(S) {
    const g = S.grid; g.clear();
    for (const e of S.enemies) {
      if (e.dead) continue;
      const k = key(Math.floor(e.x / CELL), Math.floor(e.y / CELL)); const a = g.get(k);
      if (a) a.push(e); else g.set(k, [e]);
    }
  }
  function query(S, x, y, r, fn) {
    const R = r + 48; // cộng bán kính lớn nhất (trùm 44) vì ô lưới chỉ ghi tâm quân
    for (let cx = Math.floor((x - R) / CELL); cx <= Math.floor((x + R) / CELL); cx++)
      for (let cy = Math.floor((y - R) / CELL); cy <= Math.floor((y + R) / CELL); cy++) {
        const a = S.grid.get(key(cx, cy)); if (!a) continue;
        for (const e of a) if (!e.dead) { const d = Math.hypot(e.x - x, e.y - y); if (d < r + e.r) fn(e, d); }
      }
  }

  function spawn(S, type, x, y) {
    if (x == null) { const q = S.live.length > 1 ? S.live[(S.rnd() * S.live.length) | 0] : S.live[0] || S.p, a = S.rnd() * Math.PI * 2; x = q.x + Math.cos(a) * S.spawnR; y = q.y + Math.sin(a) * S.spawnR; }
    const d = ENEMIES[type], hp = type === 'boss' ? d.hp * S.D.boss * S.bossMul : d.hp * S.D.hp * S.tough * (1 + S.t / 60 * 0.4);
    const e = { id: S.nextId++, type, x, y, r: d.r, hp, maxHp: hp, sp: d.sp * (0.9 + S.rnd() * 0.2), dmg: d.dmg * S.D.dmg, vx: 0, vy: 0, kx: 0, ky: 0, st: 0, tm: S.rnd() * 0.5 + 0.2, cd: 1, flash: 0, stun: 0, dead: false };
    S.enemies.push(e); return e;
  }

  function hurt(S, p, e, dmg, sx, sy, crit) {
    if (e.dead) return;
    dmg = dmg * dmgMul(p) * (0.9 + S.rnd() * 0.2);
    e.hp -= dmg; e.flash = 0.1;
    if (e.type !== 'boss') { const d = Math.hypot(e.x - sx, e.y - sy) || 1, f = e.type === 'xe' ? 90 : 200; e.kx += (e.x - sx) / d * f; e.ky += (e.y - sy) / d * f; }
    S.events.push({ k: 'hit', x: e.x, y: e.y - e.r, v: Math.round(dmg), crit: !!crit });
    if (e.hp > 0) return;
    e.dead = true; S.kills++; S.events.push({ k: 'die', x: e.x, y: e.y, type: e.type });
    if (e.type === 'boss') { S.mode = 'win'; for (const m of S.gems) if (m.coin) gain(S, m.coin); S.bossGold = gain(S, 100); S.events.push({ k: 'win' }); return; }
    if (S.rnd() < 0.05 / S.crowd) drop(S, { x: e.x + 12, y: e.y + 6, v: 0, coin: COIN[e.type] });
    if (S.rnd() < 0.02) drop(S, { x: e.x, y: e.y, v: 0, heal: 20 });
    else if (S.gems.length < 350) drop(S, { x: e.x, y: e.y, v: ENEMIES[e.type].xp });
    else { const m = S.gems[(S.rnd() * S.gems.length) | 0]; if (m.heal || m.coin) S.p.xp += ENEMIES[e.type].xp; else m.v += ENEMIES[e.type].xp; } // không gộp vào bình máu/đồng vàng, vì sẽ mất kinh nghiệm
  }
  function hitPlayer(S, p, dmg) {
    if (p.inv > 0 || p.dead) return;
    p.hp -= Math.max(1, dmg - 1.5 * pas(p, 'tuong')); p.inv = 0.5; S.events.push({ k: 'ouch', p: p.id, x: p.x, y: p.y });
    if (p.hp <= 0) { p.hp = 0; p.dead = true; p.rev = 0; p.moving = false; S.events.push({ k: 'down', p: p.id }); checkOver(S); }
  }

  function checkOver(S) { if (S.mode !== 'win' && S.mode !== 'dead' && S.players.every(q => q.dead || q.gone)) { S.mode = 'dead'; S.events.push({ k: 'dead' }); } }

  // ---- vũ khí ----
  function fire(S, p, k, w) {
    const i = w.lv - 1, evo = !!w.evo, d = WEAPONS[k], E = EVOS[k];
    const dmg = evo ? E.dmg : d.dmg[i], r = evo ? E.r : d.r[i];
    if (k === 'xe') {
      // nhắm quân địch gần nhất theo mọi góc; các hướng thêm xoay theo góc đó (sau lưng, rồi hai bên)
      let near = null, nd = 560; for (const e of S.enemies) { if (e.dead) continue; const q = Math.hypot(e.x - p.x, e.y - p.y) - e.r; if (q < nd) { nd = q; near = e; } }
      if (!near) return false;
      const a0 = Math.atan2(near.y - p.y, near.x - p.x);
      [0, Math.PI, Math.PI / 2, -Math.PI / 2].slice(0, d.dirs[i]).forEach(t => {
        const x = Math.cos(a0 + t), y = Math.sin(a0 + t);
        for (const o of evo ? [-36, 36] : [0]) S.shots.push(shoot(S, p, { k, evo, back: evo, x: p.x - y * o, y: p.y + x * o, vx: x * 620, vy: y * 620, life: 0.75, r, dmg, seen: new Set() }));
      });
      S.events.push({ k: 'xe', p: p.id }); return true;
    }
    if (k === 'phao') {
      const c = S.enemies.filter(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 460); if (!c.length) return false;
      const far = c.filter(e => Math.hypot(e.x - p.x, e.y - p.y) > 120), pool = far.length ? far : c;
      for (let n = 0; n < (evo ? E.n : d.n[i]); n++) {
        const e = n ? pool[(S.rnd() * pool.length) | 0] : c.reduce((a, o) => Math.hypot(o.x - p.x, o.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? o : a), dx = e.x - p.x, dy = e.y - p.y, len = Math.hypot(dx, dy) || 1;
        // "ngòi": có quân nằm giữa đường bắn, đúng luật Pháo
        const screen = c.some(o => { if (o === e) return false; const u = ((o.x - p.x) * dx + (o.y - p.y) * dy) / len; return u > 20 && u < len - 40 && Math.abs((o.x - p.x) * dy - (o.y - p.y) * dx) / len < 26; });
        S.shots.push(shoot(S, p, { k, evo, x: p.x, y: p.y, sx: p.x, sy: p.y, tx: e.x, ty: e.y, z: 0, u: -n * 0.15, r, dmg: dmg * (screen ? 1.6 : 1), screen }));
      }
      S.events.push({ k: 'phao', p: p.id }); return true;
    }
    if (!S.enemies.some(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 420)) return false;
    for (let n = 0; n < (evo ? 2 : 1); n++) { const s = shoot(S, p, { k, evo, x: p.x, y: p.y, z: 0, u: 0, hops: evo ? E.hops : d.hops[i], r, dmg }); aimHorse(S, s); S.shots.push(s); }
    return true;
  }
  function aimHorse(S, s) {
    let best = -1e9, near = null, nd = 1e9;
    for (const e of S.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < nd) { nd = d; near = e; } }
    let bx = s.x, by = s.y;
    for (const [a, b] of L_MOVES) {
      const x = s.x + a * CELL, y = s.y + b * CELL; let n = 0; query(S, x, y, s.r, () => n++);
      const score = n * 100 - (near ? Math.hypot(near.x - x, near.y - y) * 0.2 : 0) + S.rnd()
        - (S.shots.some(o => o !== s && o.k === 'ma' && Math.hypot(o.tx - x, o.ty - y) < 50) ? 300 : 0); // hai ngựa không giẫm trùng chỗ
      if (score > best) { best = score; bx = x; by = y; }
    }
    s.sx = s.x; s.sy = s.y; s.tx = bx; s.ty = by; s.u = 0;
  }
  function stepShots(S) {
    const add = [];
    for (const s of S.shots) {
      if (s.k === 'xe') {
        s.x += s.vx * DT; s.y += s.vy * DT; s.life -= DT;
        if (s.life <= 0) { if (s.back) { s.back = false; s.vx = -s.vx; s.vy = -s.vy; s.life = 0.75; s.seen.clear(); } else s.done = true; }
        query(S, s.x, s.y, s.r, e => { if (!s.seen.has(e.id)) { s.seen.add(e.id); hurt(S, s.p, e, s.dmg, s.x - s.vx * 0.05, s.y - s.vy * 0.05); } });
      } else {
        const T = s.k === 'phao' ? 0.55 : 0.24; s.u += DT / T; const u = Math.max(0, Math.min(1, s.u));
        s.x = s.sx + (s.tx - s.sx) * u; s.y = s.sy + (s.ty - s.sy) * u; s.z = Math.sin(u * Math.PI) * (s.k === 'phao' ? 110 : 34);
        if (s.u < 1) continue;
        S.events.push({ k: s.k === 'phao' ? 'boom' : 'stomp', x: s.x, y: s.y, r: s.r, screen: s.screen });
        const near = [];
        query(S, s.x, s.y, s.r, e => { hurt(S, s.p, e, s.dmg, s.x, s.y, s.screen); if (s.k === 'ma' && s.evo && e.type !== 'boss') e.stun = 0.7; });
        if (s.k === 'phao' && s.evo) { // nổ dây chuyền, phát nhỏ không nổ tiếp
          query(S, s.x, s.y, 230, e => near.push(e));
          for (let n = 0; n < 2 && near.length; n++) { const e = near.splice((S.rnd() * near.length) | 0, 1)[0]; add.push(shoot(S, s.p, { k: 'phao', small: true, x: s.x, y: s.y, sx: s.x, sy: s.y, tx: e.x, ty: e.y, z: 0, u: 0, r: 60, dmg: s.dmg * 0.45 })); }
        }
        if (s.k === 'ma' && --s.hops > 0) aimHorse(S, s); else s.done = true;
      }
    }
    S.shots = S.shots.filter(s => !s.done).concat(add);
  }

  // ---- quân địch ----
  function stepEnemy(S, e) {
    const p = nearest(S, e.x, e.y), dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.flash -= DT;
    if (e.stun > 0) { e.stun -= DT; e.x += e.kx * DT; e.y += e.ky * DT; e.kx *= 0.86; e.ky *= 0.86; return; } // choáng: đứng im, không gây sát thương
    e.tm -= DT; e.cd -= DT;
    if (e.type === 'tot') { e.vx = dx / d * e.sp; e.vy = dy / d * e.sp; }
    else if (e.type === 'ma') { // nhảy chữ L rồi nghỉ
      if (e.tm <= 0) {
        if (e.st) { e.st = 0; e.tm = 0.45; e.vx = e.vy = 0; }
        else {
          let b = 1e9; for (const [a, c] of L_MOVES) { const q = Math.hypot(dx - a * 36, dy - c * 36); if (q < b) { b = q; e.vx = a * 36 / 0.35; e.vy = c * 36 / 0.35; } }
          e.st = 1; e.tm = 0.35;
        }
      }
    } else if (e.type === 'xe') { // thẳng hàng thì dừng ngắm rồi lao
      if (e.st === 0) {
        e.vx = dx / d * e.sp; e.vy = dy / d * e.sp;
        if (e.cd <= 0 && d < 380 && (Math.abs(dx) < 20 || Math.abs(dy) < 20)) { e.st = 1; e.tm = 0.6; e.vx = e.vy = 0; const h = Math.abs(dx) > Math.abs(dy); e.ax = h ? Math.sign(dx) : 0; e.ay = h ? 0 : Math.sign(dy); }
      } else if (e.tm <= 0) {
        if (e.st === 1) { e.st = 2; e.tm = 0.8; e.vx = e.ax * 420; e.vy = e.ay * 420; } else { e.st = 0; e.cd = 2.5; }
      }
    } else { // trùm: tỏa đạn, gọi quân, lao thẳng
      const rage = e.hp < e.maxHp / 2;
      if (e.st === 0) {
        const sp = rage ? e.sp * 1.3 : e.sp; e.vx = dx / d * sp; e.vy = dy / d * sp;
        if (e.cd <= 0) {
          e.pat = ((e.pat || 0) + 1) % 3; e.cd = rage ? 2 : 2.8;
          if (e.pat === 1) { const n = rage ? 20 : 14, o = S.rnd() * 6.28; for (let i = 0; i < n; i++) { const a = o + i / n * Math.PI * 2; S.eshots.push({ id: S.sid++, x: e.x, y: e.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 8, life: 5 }); } S.events.push({ k: 'volley' }); }
          else if (e.pat === 2) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; spawn(S, 'tot', e.x + Math.cos(a) * 80, e.y + Math.sin(a) * 80); } }
          else { e.st = 1; e.tm = 0.75; e.vx = e.vy = 0; e.ax = dx / d; e.ay = dy / d; }
        }
      } else if (e.tm <= 0) { if (e.st === 1) { e.st = 2; e.tm = 0.7; e.vx = e.ax * 460; e.vy = e.ay * 460; } else e.st = 0; }
    }
    e.x += (e.vx + e.kx) * DT; e.y += (e.vy + e.ky) * DT; e.kx *= 0.86; e.ky *= 0.86;
    if (d > S.spawnR * 1.7 && e.type !== 'boss') { const a = S.rnd() * Math.PI * 2; e.x = p.x + Math.cos(a) * S.spawnR; e.y = p.y + Math.sin(a) * S.spawnR; }
    if (d < e.r + p.r - 3) hitPlayer(S, p, e.dmg);
  }
  function separate(S) {
    for (const e of S.enemies) {
      if (e.dead || e.type === 'boss' || e.st === 2) continue;
      const cx = Math.floor(e.x / CELL), cy = Math.floor(e.y / CELL);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const a = S.grid.get(key(cx + i, cy + j)); if (!a) continue;
        for (const o of a) {
          if (o.id <= e.id || o.dead || o.type === 'boss') continue;
          const dx = o.x - e.x, dy = o.y - e.y, m = e.r + o.r, d2 = dx * dx + dy * dy;
          if (d2 < m * m && d2 > 0.01) { const d = Math.sqrt(d2), f = (m - d) * 0.2 / d; e.x -= dx * f; e.y -= dy * f; o.x += dx * f; o.y += dy * f; }
        }
      }
    }
  }
  function director(S) {
    const m = S.t / 60;
    S.spawnAcc += DT * (S.bossSpawned ? 2.5 : 1.3 + m * 2.4) * S.D.n * S.crowd;
    while (S.spawnAcc >= 1) {
      S.spawnAcc--; if (S.enemies.length >= MAX_ENEMIES) continue;
      const r = S.rnd(); spawn(S, S.t > 110 && r < 0.10 ? 'xe' : S.t > 50 && r < 0.34 ? 'ma' : 'tot');
    }
    if (S.waves.length && S.t >= S.waves[0]) { // vòng vây
      S.waves.shift(); const n = Math.round((26 + m * 8) * Math.sqrt(S.D.n)); // vòng vây tăng chậm hơn, không thì mức 5 chết ngay phút đầu
      const k = S.live.length > 1 ? 0.7 : 1; // nhiều người: mỗi người một vòng vây nhỏ hơn
      for (const q of S.live) for (let i = 0; i < n * k; i++) { const a = i / (n * k) * Math.PI * 2; spawn(S, 'tot', q.x + Math.cos(a) * 430, q.y + Math.sin(a) * 430); }
      S.events.push({ k: 'wave' });
    }
    if (!S.bossSpawned && S.t >= BOSS_TIME) { S.bossSpawned = true; S.boss = spawn(S, 'boss'); S.boss.cd = 3; S.events.push({ k: 'boss' }); }
  }

  // ---- lên cấp ----
  const canEvolve = (p, k) => { const w = p.weapons[k]; return !!w && !w.evo && w.lv >= WEAPONS[k].max && pas(p, EVOS[k].need) > 0; };
  function offer(S, p) {
    const pool = [];
    for (const k in WEAPONS) { const lv = p.weapons[k] ? p.weapons[k].lv : 0; if (lv < WEAPONS[k].max) pool.push({ kind: 'w', k, lv: lv + 1, w: lv ? 1.6 : 3 }); }
    for (const k in PASSIVES) { const lv = pas(p, k); if (lv < PASSIVES[k].max) pool.push({ kind: 'p', k, lv: lv + 1, w: 1 }); }
    const out = [];
    for (const k in EVOS) if (canEvolve(p, k)) out.push({ kind: 'evo', k, lv: 0 });
    while (out.length < 3 && pool.length) {
      let r = S.rnd() * pool.reduce((a, c) => a + c.w, 0), i = 0; while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
      out.push(pool.splice(i, 1)[0]);
    }
    if (!out.length) out.push({ kind: 'heal', k: 'heal', lv: 0 });
    p.choices = out; S.mode = 'levelup'; S.events.push({ k: 'level', p: p.id });
  }
  function reroll(S, pid) { const p = S.players[pid || 0]; if (S.mode !== 'levelup' || !p.choices.length || p.rerolls <= 0) return false; p.rerolls--; offer(S, p); return true; }
  function choose(S, i, pid) {
    const p = S.players[pid || 0], c = p.choices[i]; if (S.mode !== 'levelup' || !c) return false;
    if (c.kind === 'w') { if (p.weapons[c.k]) p.weapons[c.k].lv++; else p.weapons[c.k] = { lv: 1, cd: 0.3 }; }
    else if (c.kind === 'evo') { const w = p.weapons[c.k]; w.evo = true; w.cd = 0.3; S.events.push({ k: 'evolve', p: p.id, w: c.k }); }
    else if (c.kind === 'p') { p.passives[c.k] = pas(p, c.k) + 1; if (c.k === 'si') { p.maxHp += 20; if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + 20); } }
    else if (!p.dead) p.hp = Math.min(p.maxHp, p.hp + 30);
    p.choices = []; p.inv = Math.max(p.inv, 0.6); resume(S); return true;
  }
  function resume(S) { if (S.mode === 'levelup' && S.players.every(q => !q.choices.length)) { S.mode = 'play'; checkLevel(S); } } // cả đội chọn xong mới chạy tiếp
  function checkLevel(S) { const p = S.p; if (S.mode === 'play' && p.xp >= p.next) { p.xp -= p.next; p.level++; p.next = need(S, p.level); for (const q of S.players) if (!q.gone) offer(S, q); } }
  function leave(S, pid) { const p = S.players[pid]; if (!p || p.gone) return; p.gone = true; p.choices = []; S.live = S.live.filter(q => q !== p); checkOver(S); resume(S); }

  // một người: step(S, ix, iy). Chơi nhóm: đặt ix, iy cho từng players[i] rồi gọi step(S)
  function step(S, ix, iy) {
    if (S.mode !== 'play') return;
    if (ix !== undefined) { S.p.ix = ix; S.p.iy = iy; }
    S.t += DT; const live = S.live = S.players.filter(p => !p.dead && !p.gone);
    for (const p of live) {
      const l = Math.hypot(p.ix, p.iy); p.inv -= DT; p.moving = l > 0.1;
      if (p.moving) { const n = Math.max(1, l), sp = speed(p); p.x += p.ix / n * sp * DT; p.y += p.iy / n * sp * DT; p.fx = p.ix / l; p.fy = p.iy / l; }
      p.hp = Math.min(p.maxHp, p.hp + 0.35 * DT); // tự hồi rất chậm
    }
    director(S); rebuild(S);
    for (const e of S.enemies) if (!e.dead) stepEnemy(S, e);
    separate(S); rebuild(S);
    for (const p of live) for (const k in p.weapons) { const w = p.weapons[k]; w.cd -= DT; if (w.cd <= 0) w.cd = fire(S, p, k, w) ? (w.evo ? EVOS[k].cd : WEAPONS[k].cd[w.lv - 1]) * Math.pow(0.92, pas(p, 'trong')) : 0.2; }
    stepShots(S);
    for (const s of S.eshots) { s.x += s.vx * DT; s.y += s.vy * DT; s.life -= DT; for (const p of live) if (s.life > 0 && Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.r - 3) { hitPlayer(S, p, 12 * S.D.dmg); s.life = 0; } }
    S.eshots = S.eshots.filter(s => s.life > 0);
    for (const g of S.gems) {
      const p = nearest(S, g.x, g.y), dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1;
      if (d < 75 * (1 + 0.35 * pas(p, 'luong'))) g.pull = Math.max(g.pull, 180);
      if (g.pull) { g.pull += 900 * DT; const m = Math.min(d, g.pull * DT); g.x += dx / d * m; g.y += dy / d * m; }
      if (d < 18) { g.done = true; if (g.heal) p.hp = Math.min(p.maxHp, p.hp + g.heal); else if (g.coin) { const v = gain(S, g.coin, p); S.events.push({ k: 'coin', p: p.id, x: p.x, y: p.y - 50, v }); } else S.p.xp += g.v; if (!g.coin) S.events.push({ k: g.heal ? 'heal' : 'gem', p: p.id }); }
    }
    S.gems = S.gems.filter(g => !g.done); S.enemies = S.enemies.filter(e => !e.dead);
    for (const p of S.players) if (p.dead && !p.gone) { // đồng đội đứng cạnh 3 giây thì được cứu dậy
      p.rev = Math.max(0, p.rev + (S.players.some(q => !q.dead && !q.gone && Math.hypot(q.x - p.x, q.y - p.y) < 75) ? DT / 3 : -DT / 6));
      if (p.rev >= 1) { p.dead = false; p.rev = 0; p.hp = p.maxHp / 2; p.inv = 2; S.events.push({ k: 'revive', p: p.id, x: p.x, y: p.y }); }
    }
    checkLevel(S);
  }
  const speed = p => 165 * p.pace * (1 + 0.08 * pas(p, 'tot'));
  root.Sim = { DT, CELL, BOSS_TIME, WEAPONS, EVOS, PASSIVES, ENEMIES, DIFFS, SHOP, create, step, choose, reroll, leave, speed, spawn };
})(typeof window !== 'undefined' ? window : globalThis);
