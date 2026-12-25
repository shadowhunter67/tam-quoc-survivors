// Máy tự chơi để dò lỗi và đo cân bằng: node test-sim.js [số ván] [kiểu] [trận 1-5] [cấp mọi món cửa hàng 0-5] [mã tướng]
// Kiểu: luat (kiểm tra luật), ngau-nhien (thẻ bừa), khon (chọn thẻ có chủ đích), dung-yen, tuong (từng tướng một, thêm "i/n" ở tham số 6 để chia việc),
//       evo-<mã kỹ năng> (dồn cho một bản tiến hóa), nhom2, nhom3, nhom4
require('./sim.js'); require('./may-choi.js'); const { Sim, May } = globalThis; const N = +process.argv[2] || 20, kind = process.argv[3] || 'ngau-nhien', DF = (+process.argv[4] || 1) - 1, UP = +process.argv[5] || 0, CH = process.argv[6];
const up = {}; for (const k in Sim.SHOP) up[k] = Math.min(UP, Sim.SHOP[k].cost.length);
const bot = (S, p) => May.lai(S, p), pick = (S, p = S.p) => { const r = S.rnd(); return kind === 'ngau-nhien' || kind === 'dung-yen' ? (r * p.choices.length) | 0 : May.chon(S, p, r, kind.startsWith('evo-') ? kind.slice(4) : null); };
const md = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
function play(seed, opt) { // chơi trọn một ván, trả về S
  const S = Sim.create(seed, opt), K = S.players.length; let n = 0; S.box0 = 0; S.lvUp = 0; S.worst = 0;
  while ((S.mode === 'play' || S.mode === 'levelup') && S.t < 480 && !S.bosses) {
    if (S.mode === 'levelup') { for (const p of S.players) if (p.choices.length) { if (S.mode === 'levelup') Sim.choose(S, pick(S, p), p.id); } continue; }
    if (n++ % 6 === 0) for (const p of S.players) {
      if (p.dead) continue; let [x, y] = kind === 'dung-yen' ? [0, 0] : bot(S, p); const d = K > 1 && S.players.find(q => q.dead);
      if (d) { const a = Math.hypot(d.x - p.x, d.y - p.y); if (a > 50) { x = x * 0.6 + (d.x - p.x) / a; y = y * 0.6 + (d.y - p.y) / a; } } p.ix = x; p.iy = y;
    }
    const t0 = performance.now(); Sim.step(S); S.worst = Math.max(S.worst, performance.now() - t0); S.events.length = 0;
    if (S.players.some(p => !Number.isFinite(p.x + p.y + p.hp)) || S.enemies.some(e => !Number.isFinite(e.x + e.y + e.hp))) throw Error('NaN');
  }
  return S;
}
function report(label, L) { console.log(`${label} | thắng ${L.filter(S => S.bosses).length}/${L.length} | giây ${md(L.map(S => S.t)).toFixed(0)} | cấp ${md(L.map(S => S.p.level))} | hạ ${md(L.map(S => S.kills))} | vàng ${Math.round(L.reduce((a, S) => a + S.gold, 0) / L.length)} | rương đ/b/v ${[1, 2, 3].map(b => (L.reduce((a, S) => a + S.opened[b], 0) / L.length).toFixed(1)).join('/')} | tiến hóa ${(L.reduce((a, S) => a + S.players.reduce((q, p) => q + Object.values(p.weapons).filter(w => w.evo).length, 0), 0) / L.length).toFixed(1)} | bước lâu nhất ${Math.max(...L.map(S => S.worst)).toFixed(1)}ms`); }
function assert(c, m) { if (!c) throw Error('SAI: ' + m); }
const seeds = Array.from({ length: N }, (_, i) => i + 1);

if (kind === 'tuong') { const [i, n] = (process.argv[7] || '0/1').split('/').map(Number); Object.keys(Sim.CHARS).filter((_, j) => j % n === i).forEach(c => report(c.padEnd(11), seeds.map(s => play(s, { diff: DF, up, char: c })))); }
else if (kind.startsWith('nhom')) { const K = +kind.slice(4), all = Object.keys(Sim.CHARS); report(`${kind} trận ${DF + 1} đồ ${UP}`, seeds.map(s => play(s, { diff: DF, players: Array.from({ length: K }, (_, i) => ({ up, char: all[(s * 5 + i * 7) % all.length] })) }))); }
else if (kind === 'luat') {
  const W = Object.keys(Sim.WEAPONS), P = Object.keys(Sim.PASSIVES), evo = S => S.choices.filter(c => c.kind === 'evo');
  for (const k of W) { const d = Sim.WEAPONS[k]; for (const f of ['dmg', 'cd', 'n', 'r', 'desc']) assert(d[f].length === 6, k + '.' + f + ' đủ 6 cấp'); assert(Sim.EVOS[k] && P.includes(Sim.EVOS[k].need), k + ' thiếu tiến hóa'); }
  for (const c in Sim.CHARS) assert(W.includes(Sim.CHARS[c].w) && Sim.SIDES[Sim.CHARS[c].side], c + ' sai kỹ năng hoặc phe'); assert(new Set(Object.values(Sim.CHARS).map(c => c.w)).size === Object.keys(Sim.CHARS).length, 'mỗi tướng một kỹ năng riêng'); { const S = Sim.create(2, { char: 'lubo' }), moi = new Set(); for (let i = 0; i < 900; i++) { S.p.xp = S.p.next; S.lvAt = -99; Sim.step(S, 0, 0); for (const c of S.choices) if (c.kind === 'w') moi.add(c.k); Sim.choose(S, 0); S.p.weapons = { k_lubo: { lv: 1, cd: 9 } }; S.p.passives = {}; S.mode = 'play'; } assert(moi.size === W.length, 'phải nhặt được tuyệt kỹ của mọi tướng ' + moi.size); S.p.weapons.k_quanvu = { lv: 1, cd: 9 }; assert(Math.abs(Sim.stat(S.p, 'k_quanvu').dmg / Sim.WEAPONS.k_quanvu.dmg[0] - Sim.MUON) < 1e-9 && Sim.stat(S.p, 'k_lubo').dmg === Sim.WEAPONS.k_lubo.dmg[0], 'mượn tuyệt kỹ thì yếu hơn'); } for (const k of P) { const n = W.filter(w => Sim.EVOS[w].need === k).length; assert(n >= 3 && n <= 4, k + ' ghép với ' + n + ' tuyệt kỹ'); } for (const d of Sim.DIFFS) assert(Sim.CHARS[d.lord], 'trùm ' + d.lord);
  const lvl = S => { S.lvAt = -99; S.p.xp = S.p.next; Sim.step(S, 0, 0); assert(S.mode === 'levelup', 'phải lên cấp'); };
  for (const k of W) { // mỗi kỹ năng: gây được sát thương ở mọi cấp, và tiến hóa đúng điều kiện
    const mk = (lv, need) => { const S = Sim.create(7); S.p.weapons = { [k]: { lv, cd: 9 } }; S.p.passives = need ? { [Sim.EVOS[k].need]: 1 } : {}; lvl(S); return S; };
    assert(!evo(mk(5, true)).length, k + ' cấp 5 chưa được tiến hóa'); assert(!evo(mk(6, false)).length, k + ' thiếu trợ lực'); const S = mk(6, true); assert(evo(S).length === 1 && S.choices[0].kind === 'evo' && S.choices.length === 3, k + ' phải có thẻ tiến hóa ở đầu');
    Sim.choose(S, 0); assert(S.p.weapons[k].evo, k + ' đã tiến hóa'); lvl(S); assert(!evo(S).length && !S.choices.some(c => c.kind === 'w' && c.k === k), k + ' không mời lại');
    for (const lv of [1, 6, 'evo']) {
      const T = Sim.create(3); T.p.weapons = { [k]: { lv: lv === 'evo' ? 6 : lv, evo: lv === 'evo', cd: 0 } }; T.p.next = 1e9; T.p.hp = T.p.maxHp = 1e6; T.t = 90; T.waves = []; if (lv === 'evo') for (const x of [60, -90]) { const e = Sim.spawn(T, 'tot', x, 40); e.hp = 1e6; } let stun = false, slow = false;
      for (let i = 0; i < 60 * 14; i++) { Sim.step(T, 0, 0); if (T.mode === 'levelup') Sim.choose(T, 0); T.events.length = 0; stun = stun || T.enemies.some(e => e.stun > 0); slow = slow || T.enemies.some(e => e.slow > 0); }
      assert(T.kills > 0, `${k} cấp ${lv} phải hạ được quân`); if (lv === 'evo' && ['k_truongphi', 'k_huachu', 'k_tumaviem'].includes(k)) assert(stun, k + ' phải làm choáng'); if (lv === 'evo' && k === 'k_dieuthuyen') assert(slow, k + ' phải làm chậm');
    }
  }
  for (const b of [1, 2, 3]) { // rương cộng đúng số cấp, không vượt trần
    const S = Sim.create(5, { char: 'quanvu' }); S.p.weapons = { k_quanvu: { lv: 1, cd: 9 } }; S.gems.push({ id: 1, x: 0, y: 0, v: 0, pull: 0, box: b }); Sim.step(S, 0, 0); assert(S.mode === 'levelup' && S.p.box === b && S.p.level === 1, 'nhặt rương phải mở thẻ, không tính lên cấp');
    for (const c of S.choices) assert(c.lv - c.from === b, `rương ${b} phải cộng ${b} cấp`); const c = S.choices[0]; Sim.choose(S, 0); assert((c.kind === 'w' ? S.p.weapons[c.k].lv : S.p.passives[c.k]) === c.lv && S.mode === 'play', 'cộng cấp');
    const T = Sim.create(5); for (const k of W.slice(0, 6)) T.p.weapons[k] = { lv: 5, cd: 9 }; T.boxes.push(3); Sim.step(T, 0, 0); assert(T.choices.every(c => c.kind !== 'w' || c.lv <= 6), 'không vượt cấp 6'); assert(T.choices.every(c => c.kind !== 'w' || c.from > 0), 'đủ 6 kỹ năng thì không mời thêm');
  }
  { const S = Sim.create(9, { players: [{ char: 'quanvu' }, { char: 'gialuong' }] }); S.boxes.push(2); Sim.step(S); assert(S.players[0].choices.length === 3 && S.players[1].choices.length === 4, 'cả đội cùng mở rương, Gia Cát Lượng 4 thẻ'); Sim.choose(S, 0, 0); assert(S.mode === 'levelup', 'chờ đồng đội'); Sim.choose(S, 0, 1); assert(S.mode === 'play', 'đủ người thì đi tiếp'); }
  { // buff từng tướng
    const T = (c, f, o) => { const S = Sim.create(4, Object.assign({ char: c }, o)); S.waves = []; S.p.next = 1e9; S.firstBox = 1e9; f(S); return S; }, foe = (S, x) => { const e = Sim.spawn(S, 'tot', x, 0); e.hp = 1e5; return e; }, run = (S, s) => { for (let i = 0; i < s * 60; i++) Sim.step(S, 0, 0); };
    T('hoada', S => { S.p.hp = 1; S.p.weapons = {}; foe(S, 5); run(S, 0.1); assert(!S.p.dead && S.p.hp > 40 && S.p.revived, 'Hoa Đà đứng dậy'); });
    T('truongphi', S => { S.p.weapons = {}; const e = foe(S, 5); run(S, 0.1); assert(e.stun > 0, 'Trương Phi làm choáng'); }); T('hahaudon', S => { S.p.weapons = {}; const e = foe(S, 5); run(S, 0.1); assert(e.hp < 1e5 - 40, 'Hạ Hầu Đôn phản đòn'); });
    T('huachu', S => { assert(S.p.maxHp === 150, 'Hứa Chử +50 máu'); }); T('chudu', S => { S.p.weapons = { k_quanvu: { lv: 1, cd: 0 } }; const e = foe(S, 150); run(S, 1); assert(e.burn > 0, 'Chu Du đốt cháy'); });
    T('truonggiac', S => { S.p.weapons = {}; const e = foe(S, 200); e.sp = 0; run(S, 0.2); assert(e.hp < 1e5, 'Trương Giác gọi sét'); }); T('vienthieu', S => { S.p.weapons = {}; run(S, 0.1); assert(S.shots.length === 8, 'Viên Thiệu bắn 8 tên'); }); T('tonquyen', S => assert(S.p.rerolls === 3, 'Tôn Quyền 3 lần đổi thẻ'));
    T('nguyetanh', S => { S.p.weapons = { k_quanvu: { lv: 5, cd: 9 } }; S.p.passives = { [Sim.EVOS.k_quanvu.need]: 1 }; S.p.next = 1; lvl(S); assert(evo(S).length === 1, 'Hoàng Nguyệt Anh tiến hóa từ cấp 5'); }); T('macsieu', S => assert(Sim.speed(S.p) > 190, 'Mã Siêu nhanh hơn'));
    let up = 0; for (let i = 0; i < 40; i++) { const S = Sim.create(i, { char: 'quachgia' }); S.gems.push({ id: 1, x: 0, y: 0, v: 0, pull: 0, box: 1 }); Sim.step(S, 0, 0); up += S.p.box === 2; } assert(up > 8 && up < 30, 'Quách Gia nâng bậc rương ' + up);
  }
  { const gop = Sim.create(4, { char: 'quanvu' }), need = Sim.EVOS.k_quanvu.need; gop.p.weapons = { k_quanvu: { lv: 6, cd: 9 } }; gop.p.passives = { [need]: 1 }; assert(Sim.slots(gop.p) === 2, 'hai thẻ là hai ô'); lvl(gop); Sim.choose(gop, 0); assert(gop.p.weapons.k_quanvu.evo && Sim.slots(gop.p) === 1 && gop.p.passives[need] === 1, 'ghép xong còn một ô, bổ trợ vẫn còn tác dụng');
    let day = 0, ghep = 0; for (let s = 0; s < 150; s++) { const S = Sim.create(s, { char: Object.keys(Sim.CHARS)[s % Object.keys(Sim.CHARS).length] }); for (let i = 0; i < 90; i++) { S.p.next = 1; lvl(S); for (const c of S.choices) assert(c.kind === 'evo' || c.kind === 'heal' || c.from || Sim.slots(S.p) < Sim.MAX_O, 'đầy ô thì không mời thẻ mới'); assert(S.choices.every(c => c.kind !== 'p' || !Sim.merged(S.p, c.k)), 'bổ trợ đã ghép thì không mời nâng cấp nữa'); Sim.choose(S, (S.rnd() * S.choices.length) | 0); if (S.mode === 'levelup') Sim.choose(S, 0); assert(Sim.slots(S.p) <= Sim.MAX_O, 'quá số ô'); day += Sim.slots(S.p) === Sim.MAX_O; } const n = Object.values(S.p.weapons).filter(w => w.evo).length; assert(n, 'chọn bừa vẫn phải ghép được ít nhất một lần'); ghep += n; } assert(day > 0 && ghep > 300, 'ghép trung bình phải trên 2: ' + ghep / 150); }
  assert(Object.keys(Sim.CHARS).every(c => Sim.TRUM[c] && Sim.TRUM[c].length === 4 && Sim.TRUM[c].every(k => Sim.CHIEU[k])) && new Set(Object.values(Sim.TRUM).map(String)).size === Object.keys(Sim.CHARS).length, 'tướng nào làm trùm cũng có bộ chiêu riêng');
  for (const c in Sim.CHARS) { // mỗi tướng làm trùm: ra đủ chiêu, có báo trước, nổi giận đúng một lần, hạ được
    const S = Sim.create(3, { diff: 0 }); S.D = Object.assign({}, S.D); S.lord = c; S.t = Sim.BOSS_TIME; S.waves = []; S.firstBox = 1e9; S.p.weapons = {}; let gian = 0, dau = 0, vat = 0; const pat = new Set();
    for (let i = 0; i < 60 * 32; i++) { S.p.hp = S.p.maxHp; S.p.next = 1e9; if (i === 700) S.boss.hp = S.boss.maxHp * 0.4; Sim.step(S, Math.cos(i / 90), Math.sin(i / 90)); if (S.mode === 'levelup') Sim.choose(S, 0); for (const h of S.vung) assert(h.T >= 0.7 && Number.isFinite(h.x + h.y + h.r + h.dmg), c + ': vùng đánh phải báo trước'); vat += S.vung.length + S.eshots.length; for (const e of S.events) { gian += e.k === 'gian'; dau += e.k === 'ouch'; } if (S.boss.pat !== undefined) pat.add(S.boss.pat); S.events.length = 0; if (S.enemies.length > 60) S.enemies = S.enemies.filter(e => e.type === 'boss'); }
    assert(vat > 0 && gian === 1 && pat.size === 4 && dau > 0, c + ' làm trùm thiếu chiêu ' + [vat, gian, pat.size, dau]);
    S.p.weapons = { [S.p.B.w]: { lv: 6, cd: 0 } }; for (let i = 0; i < 900 && !S.bosses; i++) { S.boss.cd = 99; S.boss.hp = Math.min(1, S.boss.hp); S.p.hp = S.p.maxHp; S.p.x = S.boss.x + 60; S.p.y = S.boss.y; Sim.step(S, 0, 0); if (S.mode === 'levelup') Sim.choose(S, 0); } assert(S.bosses === 1 && !S.vung.length, c + ' phải hạ được, vùng đánh phải tắt');
  }
  { const S = Sim.create(5, { diff: 4 }); S.t = Sim.BOSS_TIME; S.waves = []; S.p.weapons = {}; const chay = n => { for (let i = 0; i < n; i++) { S.p.hp = S.p.maxHp; S.p.inv = 1; S.p.next = 1e9; Sim.step(S, 0, 0); if (S.mode === 'levelup') Sim.choose(S, 0); } }; let mau = 0; const gap = new Set();
    for (let v = 1; v <= 3; v++) { chay(60 * 80); const b = S.boss; assert(b && !b.dead && b.maxHp > mau, 'trùm sau phải ra và mạnh hơn trùm trước'); mau = b.maxHp; gap.add(S.lord); b.x = S.p.x + 60; b.y = S.p.y; b.hp = 1; S.p.weapons = { k_huachu: { lv: 6, cd: 0 } }; for (let i = 0; i < 600 && !b.dead; i++) { b.hp = 1; b.x = S.p.x + 60; b.y = S.p.y; chay(1); } S.p.weapons = {}; assert(b.dead && S.bosses === v && S.mode === 'play', 'trận 5 hạ trùm xong phải đánh tiếp'); } assert(gap.size === 3, 'trùm phải đổi người'); }
  { const S = Sim.create(6, { diff: 4 }); for (let i = 0; i < 400; i++) { S.p.next = 1; S.p.xp = 1; S.lvAt = -99; Sim.step(S, 0, 0); while (S.mode === 'levelup') { const day = Sim.slots(S.p) >= Sim.MAX_O && !S.p.mo; if (day) assert(S.choices.every(c => c.kind === 'evo' || c.from), 'trận 5 chưa nâng hết thì vẫn giới hạn 6 ô'); Sim.choose(S, 0); assert(S.p.mo || Sim.slots(S.p) <= Sim.MAX_O, 'trận 5 quá 6 ô khi chưa mở'); } S.p.hp = S.p.maxHp; } assert(Sim.slots(S.p) > Sim.MAX_O && S.p.power > 1.5, 'trận 5 nâng hết 6 ô thì mở giới hạn, đầy hết thì tự mạnh thêm'); }
  { const S = Sim.create(6); S.p.xp = 1e6; Sim.step(S, 0, 0); assert(S.mode === 'levelup', 'lên cấp'); Sim.choose(S, 0); Sim.step(S, 0, 0); assert(S.mode === 'play', 'hai lần lên cấp phải cách nhau vài giây'); }
  assert(require('./dong-dau.js').dung, 'quên chạy node dong-dau.js');
  console.log('luat: OK');
} else report(`${kind}${CH ? ' ' + CH : ''} trận ${DF + 1} đồ ${UP}`, seeds.map(s => play(s, { diff: DF, up, char: CH || (kind.startsWith('evo-') ? Object.keys(Sim.CHARS).find(c => Sim.CHARS[c].w === kind.slice(4)) : Object.keys(Sim.CHARS)[s % Object.keys(Sim.CHARS).length]) })));
