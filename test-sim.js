// Máy tự chơi để dò lỗi và đo cân bằng: node test-sim.js [số ván] [kiểu] [mức khó 1-5] [cấp mọi món cửa hàng 0-5] [quân khởi đầu xe|phao|ma]
// Kiểu: ngau-nhien, dung-yen, evo-xe, evo-phao, evo-ma (dồn thẻ cho một bản tiến hóa), luat (kiểm tra luật tiến hóa)
require('./sim.js'); const { Sim } = globalThis; const N = +process.argv[2] || 20, kind = process.argv[3] || 'ngau-nhien', DF = (+process.argv[4] || 1) - 1, UP = +process.argv[5] || 0;
const up = {}; for (const k in Sim.SHOP) up[k] = Math.min(UP, Sim.SHOP[k].cost.length);
function bot(S) { // tránh địch gần, ưu tiên đi nhặt kinh nghiệm
  const p = S.p; let best = -1e9, bx = 0, by = 0;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); let sc = 0;
    for (const e of S.enemies) { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy); const R = e.type === 'boss' ? 200 : 95; if (d < R) sc -= (dx * x + dy * y) / d * (R - d) * (e.type === 'boss' ? 4 : 1) / 20; }
    for (const s of S.eshots) { const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy); if (d < 110) sc -= (dx * x + dy * y) / d * 3; }
    let g = null, gd = 500; for (const q of S.gems) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < gd) { gd = d; g = q; } }
    if (g) sc += ((g.x - p.x) * x + (g.y - p.y) * y) / (gd || 1) * 3;
    if (sc > best) { best = sc; bx = x; by = y; }
  }
  return [bx, by];
}
function pick(S) {
  const C = S.choices, r = (S.rnd() * C.length) | 0; if (!kind.startsWith('evo-')) return r;
  const k = kind.slice(4), need = Sim.EVOS[k].need, f = [c => c.kind === 'evo', c => c.kind === 'w' && c.k === k, c => c.k === need && c.lv === 1, c => c.kind === 'w'];
  for (const t of f) { const i = C.findIndex(t); if (i >= 0) return i; } return r;
}
if (kind.startsWith('nhom')) { // nhom2, nhom3, nhom4: đội máy cùng chơi, có cứu nhau
  const K = +kind[4]; let win = 0, rv = 0, dn = 0, gold = 0, worst = 0; const ts = [], lv = [];
  for (let s = 1; s <= N; s++) {
    const S = Sim.create(s, { diff: DF, players: Array.from({ length: K }, (_, i) => ({ up, start: ['xe', 'phao', 'ma', 'xe'][i] })) }); let n = 0;
    while ((S.mode === 'play' || S.mode === 'levelup') && S.t < 480) {
      if (S.mode === 'levelup') { for (const p of S.players) if (p.choices.length) { const i = [c => c.kind === 'evo', c => c.kind === 'w' && p.weapons[c.k]].map(f => p.choices.findIndex(f)).find(i => i >= 0); Sim.choose(S, i === undefined ? 0 : i, p.id); } continue; }
      if (n++ % 6 === 0) for (const p of S.players) { if (p.dead) continue; const d = S.players.find(q => q.dead), V = Object.create(S, { p: { value: p } }), b = bot(V); let [x, y] = b; if (d) { const a = Math.hypot(d.x - p.x, d.y - p.y); if (a > 50) { x = x * 0.6 + (d.x - p.x) / a; y = y * 0.6 + (d.y - p.y) / a; } } p.ix = x; p.iy = y; }
      const t0 = performance.now(); Sim.step(S); worst = Math.max(worst, performance.now() - t0); for (const e of S.events) { if (e.k === 'revive') rv++; if (e.k === 'down') dn++; } S.events.length = 0;
      if (S.players.some(p => !Number.isFinite(p.x + p.y + p.hp))) throw Error('NaN');
    }
    if (S.mode === 'win') win++; ts.push(S.t); lv.push(S.p.level); gold += S.gold;
  }
  const md = a => a.sort((x, y) => x - y)[a.length >> 1].toFixed(0); console.log(`${kind} mức ${DF + 1} đồ ${UP} | thắng ${win}/${N} | giây ${md(ts)} | cấp ${md(lv)} | vàng ${Math.round(gold / N)} | ngã ${dn} cứu ${rv} | bước lâu nhất ${worst.toFixed(1)}ms`); process.exit(0);
}
function assert(c, m) { if (!c) throw Error('SAI: ' + m); }
if (kind === 'luat') {
  for (const k in Sim.EVOS) {
    const mk = (lv, need) => { const S = Sim.create(7); S.weapons = { [k]: { lv, cd: 9 } }; S.passives = need ? { [Sim.EVOS[k].need]: 1 } : {}; S.p.xp = S.p.next; Sim.step(S, 0, 0); assert(S.mode === 'levelup', 'phải lên cấp'); return S; };
    const evo = S => S.choices.filter(c => c.kind === 'evo');
    assert(!evo(mk(5, true)).length, k + ' cấp 5 chưa được tiến hóa'); assert(!evo(mk(6, false)).length, k + ' thiếu nâng cấp phụ');
    const S = mk(6, true); assert(evo(S).length === 1 && S.choices[0].kind === 'evo' && S.choices.length === 3, k + ' phải có thẻ tiến hóa ở vị trí đầu');
    Sim.choose(S, 0); assert(S.weapons[k].evo, k + ' đã tiến hóa');
    S.p.xp = S.p.next; Sim.step(S, 0, 0); assert(!evo(S).length, k + ' không mời lần hai'); Sim.choose(S, 0);
    S.p.next = 1e9; S.p.hp = S.p.maxHp = 1e6; S.t = 150; let stun = false, small = false, back = false;
    for (let i = 0; i < 60 * 25; i++) { Sim.step(S, 0, 0); stun = stun || S.enemies.some(e => e.stun > 0); small = small || S.shots.some(s => s.small); back = back || S.shots.some(s => s.k === 'xe' && s.evo && !s.back); }
    assert(k !== 'ma' || stun, 'Mã phải làm choáng'); assert(k !== 'phao' || small, 'Pháo phải nổ dây chuyền'); assert(k !== 'xe' || back, 'Xe phải quay về');
  }
  // cửa hàng, vàng, mức khó
  const A = Sim.create(1), B = Sim.create(1, { diff: 4, up: { mau: 5, luc: 5, toc: 5, vang: 5, doi: 2 }, start: 'ma' });
  assert(A.p.hp === 100 && A.rerolls === 0 && A.weapons.xe && A.gold === 0, 'ván mặc định không có nâng cấp');
  assert(B.p.hp === 150 && B.p.maxHp === 150 && B.rerolls === 2 && B.weapons.ma && !B.weapons.xe, 'nâng cấp vào đúng ván mới');
  const ea = Sim.spawn(A, 'tot', 300, 0), eb = Sim.spawn(B, 'tot', 300, 0); assert(Math.abs(eb.hp / ea.hp - Sim.DIFFS[4].hp) < 1e-9 && Math.abs(eb.dmg / ea.dmg - Sim.DIFFS[4].dmg) < 1e-9, 'mức 5 nhân máu và sát thương');
  Sim.step(A, 1, 0); Sim.step(B, 1, 0); assert(Math.abs(B.p.x / A.p.x - 1.15) < 1e-9, 'tốc độ +15%');
  assert(!Sim.reroll(B), 'không đổi thẻ ngoài lúc lên cấp'); B.p.xp = B.p.next; Sim.step(B, 0, 0); assert(Sim.reroll(B) && Sim.reroll(B) && !Sim.reroll(B) && B.choices.length === 3 && B.mode === 'levelup', 'đổi thẻ đúng số lần');
  A.gems.push({ x: A.p.x, y: A.p.y, v: 0, coin: 4, pull: 0 }); const xp = A.p.xp; Sim.step(A, 0, 0); assert(A.gold === 4 && A.p.xp === xp, 'nhặt vàng'); Sim.choose(B, 0); B.gems.push({ x: B.p.x, y: B.p.y, v: 0, coin: 4, pull: 0 }); B.p.xp = 0; Sim.step(B, 0, 0); assert(Math.abs(B.gold - 24) < 1e-9, 'vàng x4 mức 5, +50% hậu cần');
  console.log('luat: OK'); process.exit(0);
}
let win = 0, kills = 0, gold = 0, peak = 0, worst = 0; const ts = [], lv = [], evoT = [], bossT = [], end = [];
for (let s = 1; s <= N; s++) {
  const S = Sim.create(s, { diff: DF, up, start: process.argv[6] || 'xe' }); let mv = [0, 0], n = 0, ev = 0;
  while ((S.mode === 'play' || S.mode === 'levelup') && S.t < 480) {
    if (S.mode === 'levelup') { if (!Sim.choose(S, pick(S))) throw Error('choose'); if (!ev && Object.values(S.weapons).some(w => w.evo)) { ev = S.t; evoT.push(ev); } continue; }
    if (kind !== 'dung-yen' && n++ % 6 === 0) mv = bot(S);
    const t0 = performance.now(); Sim.step(S, mv[0], mv[1]); worst = Math.max(worst, performance.now() - t0);
    S.events.length = 0; peak = Math.max(peak, S.enemies.length);
    if (![S.p.x, S.p.y, S.p.hp].every(Number.isFinite) || S.enemies.some(e => !Number.isFinite(e.x + e.y + e.hp))) throw Error('NaN ván ' + s);
  }
  if (S.mode === 'win') { win++; bossT.push(S.t - Sim.BOSS_TIME); } ts.push(S.t); lv.push(S.p.level); kills += S.kills; gold += S.gold;
}
const med = a => a.length ? +a.slice().sort((x, y) => x - y)[a.length >> 1].toFixed(0) : '-';
console.log(`${kind.padEnd(11)} mức ${DF + 1} đồ ${UP} | vàng ${Math.round(gold / N)} | thắng ${win}/${N} | giây ${med(ts)} | cấp ${med(lv)} | hạ ${Math.round(kills / N)} | tiến hóa ${evoT.length}/${N} lúc giây ${med(evoT)} | hạ trùm sau ${med(bossT)}s | đông nhất ${peak} | bước lâu nhất ${worst.toFixed(1)}ms`);
