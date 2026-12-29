// Tự chơi, tự kiểm thử, tự đánh giá: node cham-game.js [--nhanh | --ky]  (thường ~1 phút; --nhanh ~20 giây, chỉ đủ dò lỗi; --ky gấp 3 số ván, dùng trước khi chỉnh cân bằng). Báo cáo: bao-cao/danh-gia.md
// Mã thoát 1 khi có LỖI; chuyện cân bằng chỉ ghi "CẦN XEM". Cùng mã nguồn thì luôn ra cùng con số (hạt giống cố định).
const { Worker, isMainThread, parentPort } = require('worker_threads'), os = require('os'), fs = require('fs'), path = require('path');
require('./sim.js'); require('./may-choi.js'); const { Sim, May } = globalThis, TD = May.TRINH_DO;
const CH = Object.keys(Sim.CHARS), W = Object.keys(Sim.WEAPONS), P = Object.keys(Sim.PASSIVES), GEAR = n => Object.fromEntries(Object.keys(Sim.SHOP).map(k => [k, Math.min(n, Sim.SHOP[k].cost.length)]));

// ---- luật phải luôn đúng ở mọi thời điểm ----
function soat(S) {
  const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, so = Number.isFinite;
  for (const p of S.players) {
    ok(so(p.x + p.y + p.hp + p.xp), 'số hỏng ở người chơi'); ok(p.hp <= p.maxHp + 0.01, 'máu vượt trần'); ok(p.dead || p.hp > 0, 'hết máu mà chưa ngã');
    ok(Sim.slots(p) <= Sim.oMax(p), 'quá số ô kỹ năng'); ok(Sim.slots(p) < Sim.oMax(p) || Object.keys(p.weapons).some(k => p.weapons[k].evo || p.passives[Sim.EVOS[k].need]), 'đầy ô mà không có cặp nào ghép được');
    for (const k in p.weapons) { const w = p.weapons[k]; ok(w.lv >= 1 && w.lv <= 6 && so(w.cd), 'cấp hoặc hồi chiêu của kỹ năng sai'); } for (const k in p.passives) ok(p.passives[k] >= 1 && p.passives[k] <= 5, 'cấp bổ trợ sai');
    ok(new Set(p.choices.map(c => c.kind + c.k)).size === p.choices.length, 'thẻ trùng nhau'); for (const c of p.choices) ok(c.kind === 'evo' || c.kind === 'tt' || c.kind === 'heal' || c.kind === 'tn' || c.lv > c.from, 'thẻ không cộng cấp');
  }
  ok(S.mode !== 'levelup' || S.players.some(p => p.choices.length), 'kẹt ở màn chọn thẻ'); ok(so(S.gold) && S.gold >= 0, 'vàng sai');
  ok(S.enemies.length < 900 && S.shots.length < 1500 && S.eshots.length < 1500 && S.gems.length < 1500, 'quá nhiều vật trên sân'); ok(S.enemies.every(e => so(e.x + e.y + e.hp)), 'số hỏng ở quân địch');
  return bad;
}
// ---- chơi một ván và ghi lại trải nghiệm ----
function van(o) { // { s: hạt giống, td: trình độ, d: trận, char, up, only, w: thay kỹ năng đầu, pas: bổ trợ cho sẵn, nhom, yen: đứng yên, pha: quấy phá }
  const list = o.nhom ? Array.from({ length: o.nhom }, (_, i) => ({ up: o.up, char: CH[(o.s * 5 + i * 7) % CH.length] })) : null, S = Sim.create(o.s, list ? { diff: o.d, players: list } : { diff: o.d, up: o.up, char: o.char }), R = May.rng(o.s + 99);
  if (o.w) S.p.weapons = { [o.w]: { lv: 1, cd: 0.6 } }; if (o.pas) S.p.passives = { [o.pas]: 3 }; if (o.pas === 'mau') { S.p.maxHp += 60; S.p.hp += 60; }
  const ai = S.players.map((p, i) => May.nguoi(o.td, o.s * 10 + i, o.only)), loi = new Set(), the = [], moc = [0]; let n = 0, thap = 0, trung = 0, yen = 0, yenMax = 0, evo = 0, can = 0, dong = 0;
  while ((S.mode === 'play' || S.mode === 'levelup') && S.t < 600 && !S.bosses) { // trận 5 vô hạn: hạ trùm đầu tiên tính là thắng
    if (S.players.some(p => p.choices.length)) {
      for (const m of soat(S)) loi.add(m); if (!S.players.some(p => p.choices.length)) break; if (the[the.length - 1] !== S.t) the.push(S.t); let i = 0;
      for (const p of S.players) if (p.choices.length) { if (o.pha && R() < 0.3) Sim.reroll(S, p.id); if (p.choices[0].kind === 'heal') can++; if (!Sim.choose(S, ai[p.id].the(S, p), p.id)) i++; } if (i) { loi.add('chọn thẻ bị từ chối'); break; } continue;
    }
    if (o.pha && n % 1800 === 1799 && S.live.length > 1) Sim.leave(S, S.live[0].id);
    if (!o.yen) for (const p of S.players) ai[p.id].di(S, p, n); n++; Sim.step(S);
    for (const e of S.events) { if (e.k === 'ouch') { trung++; yenMax = Math.max(yenMax, S.t - yen); yen = S.t; } else if (e.k === 'evolve') evo = evo || S.t; if (['level', 'box', 'wave', 'boss'].includes(e.k)) moc.push(S.t); } S.events.length = 0;
    if (S.p.hp < S.p.maxHp * 0.35) thap++; dong = Math.max(dong, S.enemies.length); if (n % 30 === 0) { const b = soat(S); for (const m of b) loi.add(m); if (b.some(m => m.startsWith('số hỏng'))) break; }
  }
  if (S.t >= 600) loi.add('ván kéo quá 10 phút không kết thúc'); moc.push(S.t); let lang = 0; for (let i = 1; i < moc.length; i++) lang = Math.max(lang, moc[i] - moc[i - 1]);
  const win = S.bosses > 0, p = S.p; let ai_ = ''; if (!win) { let b = 25; ai_ = 'tên bay'; for (const e of S.enemies) { const d = Math.hypot(e.x - p.x, e.y - p.y) - e.r - p.r; if (d < b) { b = d; ai_ = e.type; } } }
  const boss = S.boss ? 1 - Math.max(0, S.boss.hp) / S.boss.maxHp : 0;
  return { win, t: S.t, diem: win ? 1 : S.bossSpawned ? 0.5 + 0.4 * boss : 0.5 * S.t / 240, gold: Math.floor(S.gold), the, lang, thap: thap / n, trung, yen: Math.max(yenMax, S.t - yen), evo, can, dong, chet: ai_, boss: S.bossSpawned ? S.t - Sim.BOSS_TIME : 0, ruong: S.opened[1] + S.opened[2] + S.opened[3], cap: p.level, loi: [...loi], d: o.d };
}
// Chạy thẳng một mạch khỏi trùm trong 60 giây: trùm phải còn ở gần, nếu không thì ván có thể kéo dài mãi
function tronTrum() { const S = Sim.create(3); S.t = Sim.BOSS_TIME - 1; S.waves = []; S.firstBox = 1e9; S.p.weapons = {}; while (S.t < Sim.BOSS_TIME + 60) { S.p.hp = S.p.maxHp; S.p.inv = 1; S.p.next = 1e9; Sim.step(S, 1, 0); S.events.length = 0; } return Math.hypot(S.boss.x - S.p.x, S.boss.y - S.p.y); }
// ---- cả hành trình của một người: chơi, thua, mua đồ, chơi lại tới khi thắng trận 5 ----
function hanhTrinh(o) {
  const up = {}, L = [], thu = [0, 0, 0, 0, 0]; let gold = 0, d = 0; const uu = ['mau', 'luc', 'toc', 'ruong', 'vang', 'doi'];
  for (let i = 0; i < 40 && d < 5; i++) {
    const r = van({ s: o.s * 1000 + i, td: o.td, d, up, char: CH[(o.s * 11 + i * 3) % CH.length] }); L.push(r); thu[d]++; gold += r.gold; if (r.win) d++;
    for (;;) { let b = null, g = 1e9; for (const k of uu) { const c = Sim.SHOP[k].cost[up[k] || 0]; if (c && c < g) { g = c; b = k; } } if (!b || g > gold) break; gold -= g; up[b] = (up[b] || 0) + 1; } // mua món rẻ nhất
  }
  return { L, thu, d, phut: L.reduce((a, r) => a + r.t + r.the.length * 3 + 10, 0) / 60 }; // mỗi thẻ nghĩ 3 giây, mỗi ván 10 giây bấm nút
}
if (!isMainThread) { parentPort.on('message', o => { try { parentPort.postMessage({ i: o.i, r: o.f === 'ht' ? hanhTrinh(o) : van(o) }); } catch (e) { parentPort.postMessage({ i: o.i, r: null, e: e.stack.split('\n').slice(0, 3).join(' | ') }); } }); return; }

// ================= điều phối =================
const KY = process.argv.includes('--ky') ? 3 : process.argv.includes('--nhanh') ? 0.25 : 1, t0 = Date.now(), jobs = [], nhom = {}; try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* không đổi được mức ưu tiên thì thôi */ }
const giao = (ten, n, f) => { nhom[ten] = []; for (let s = 1; s <= Math.ceil(n * KY); s++) { nhom[ten].push(jobs.length); jobs.push(Object.assign({ i: jobs.length, s }, f(s))); } };
for (const td of ['gioi', 'thuong', 'moi']) giao('ht ' + td, 5, () => ({ f: 'ht', td }));
for (const k of [2, 3, 4]) giao('nhom ' + k, 6, () => ({ nhom: k, td: 'thuong', d: 1, up: GEAR(1) })); giao('quấy phá', 14, s => ({ nhom: 1 + s % 4, td: 'moi', d: s % 5, up: GEAR(5), pha: true }));
for (const c of CH) giao('tuong ' + c, 14, () => ({ char: c, td: 'thuong', d: 1, up: GEAR(1) }));
for (const k of W) giao('kn ' + k, 10, () => ({ char: 'tonquyen', w: k, only: k, td: 'thuong', d: 1, up: GEAR(1) })); // Tôn Quyền: buff không tăng sát thương nên so kỹ năng công bằng
for (const k of ['', ...P]) giao('bt ' + k, 12, () => ({ char: 'tonquyen', pas: k, td: 'thuong', d: 1, up: GEAR(1) }));
for (let d = 0; d < 5; d++) for (const g of [0, 5]) giao(`tran ${d} ${g}`, 12, s => ({ td: 'thuong', d, up: GEAR(g), char: CH[s * 5 % CH.length] }));
giao('đứng yên', CH.length, s => ({ yen: true, td: 'gioi', d: 0, char: CH[s % CH.length] })); giao('lặp a', 4, s => ({ s, td: 'thuong', d: 2, up: GEAR(3) })); giao('lặp b', 4, s => ({ s, td: 'thuong', d: 2, up: GEAR(3) }));

const res = [], loi = []; let next = 0, done = 0, treo = 0; const may = +process.env.LUONG || 4;
console.log(`Chạy ${jobs.length} việc trên ${may} luồng...`);
const luat = new Promise(r => require('child_process').execFile(process.execPath, [path.join(__dirname, 'test-sim.js'), '1', 'luat'], (e, out, err) => { if (e) loi.push('Luật chơi sai: ' + (/Error: SAI: (.*)/.exec(err) || [0, e.message])[1]); r(!e); }));
Promise.all(Array.from({ length: may }, () => new Promise(xong => {
  let w, cho, job; const tiep = () => { clearTimeout(cho); if (next >= jobs.length) { w.terminate(); return xong(); } job = jobs[next++]; w.postMessage(job); cho = setTimeout(() => hong('Ván bị treo quá 60 giây'), 60000); };
  const hong = m => { clearTimeout(cho); loi.push(m + ' ở ' + JSON.stringify(job)); w.removeAllListeners(); w.on('error', () => {}); w.terminate(); done++; if (++treo >= 5) next = jobs.length; if (next >= jobs.length) xong(); else moi(); }; // bỏ luồng treo, mở luồng khác làm tiếp
  const moi = () => { w = new Worker(__filename); w.on('message', m => { res[m.i] = m.r; if (m.e) loi.push('Game vỡ giữa ván: ' + m.e + ' ở ' + JSON.stringify(job)); if (++done % 200 === 0) console.log(`  ${done}/${jobs.length}`); tiep(); }); w.on('error', e => hong('Luồng hỏng: ' + e.message)); tiep(); }; moi();
}))).then(() => luat).then(baoCao);

function baoCao(luatOK) {
  const get = k => nhom[k].map(i => res[i]).filter(Boolean), tb = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, giua = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0, pt = x => Math.round(x * 100) + '%', thang = L => tb(L.map(r => +r.win));
  const all = res.filter(Boolean).flatMap(r => r.L || [r]), dem = {}; res.forEach((r, i) => { for (const g of r ? r.L || [r] : []) for (const m of g.loi) (dem[m] = dem[m] || []).push(i); });
  for (const m in dem) loi.push(`${m} (${dem[m].length} ván, thử lại bằng ${JSON.stringify(jobs[dem[m][0]])})`);
  const xa = tronTrum(); if (!(xa <= 1500)) loi.push(`Bỏ chạy được khỏi trùm: chạy thẳng 60 giây thì trùm bị bỏ xa ${Math.round(xa)} điểm ảnh, ván có thể không bao giờ kết thúc`);
  if (JSON.stringify(get('lặp a')) !== JSON.stringify(get('lặp b'))) loi.push('Cùng hạt giống mà ra kết quả khác nhau');
  // so từng mục với trung bình cả nhóm; chỉ kết luận khi lệch rõ hơn nhiễu (2,6 lần sai số) và lệch từ 6 điểm trở lên
  const xep = (pre, keys, ten) => { const A = keys.map(k => { const L = get(pre + k), x = L.map(r => r.diem * 100), m = tb(x); return { k, ten: ten(k), m, se: Math.sqrt(tb(x.map(v => (v - m) ** 2)) / Math.max(1, x.length - 1)), w: thang(L) }; }), M = tb(A.map(a => a.m)); for (const a of A) { const d = a.m - M; a.kl = Math.abs(d) >= 6 && Math.abs(d) > 2.6 * a.se ? (d > 0 ? 'mạnh' : 'yếu') : ''; } return A.sort((a, b) => b.m - a.m); };
  const tuong = xep('tuong ', CH, k => Sim.CHARS[k].name), kn = xep('kn ', W, k => Sim.WEAPONS[k].name), goc = tb(get('bt ').map(r => r.diem * 100)), bt = xep('bt ', P, k => Sim.PASSIVES[k].name);
  const HT = Object.fromEntries(Object.keys(TD).map(k => [k, get('ht ' + k)])), choi = HT.thuong.flatMap(h => h.L), dai = choi.filter(r => r.t > 60), thua = Object.values(HT).flatMap(H => H.flatMap(h => h.L)).filter(r => !r.win), khoang = dai.flatMap(r => r.the.slice(1).map((t, i) => t - r.the[i]).filter(x => x > 0));
  const xo = {}; for (const r of thua) { const b = Math.floor(r.t / 30) * 30; xo[b] = (xo[b] || 0) + 1; } const dinh = Object.entries(xo).sort((a, b) => b[1] - a[1])[0] || [0, 0], tran = (d, g) => thang(get(`tran ${d} ${g}`)), thuTB = d => tb(HT.thuong.map(h => h.thu[d]).filter(Boolean)), qua = td => HT[td].filter(h => h.d === 5).length;
  const vanDau = HT.moi.map(h => h.L[0].t), bossT = choi.filter(r => r.win).map(r => r.boss), f1 = x => x.toFixed(1), M = [];
  // Mốc "tốt" dưới đây là do người viết đặt ra, sửa thoải mái
  const cham = (nhom_, ten, gt, hien, a, b, y) => M.push({ nhom: nhom_, ten, gt, hien, ok: gt >= a && gt <= b, moc: b === Infinity ? 'từ ' + y(a) : a === -Infinity ? 'tối đa ' + y(b) : y(a) + ' đến ' + y(b) }), s = x => Math.round(x) + ' giây', l = x => f1(x) + ' ván', so = x => String(x);
  cham('Vào game', 'Người mới sống được bao lâu ở ván đầu', giua(vanDau), s(giua(vanDau)), 60, Infinity, s);
  cham('Vào game', 'Thẻ đầu tiên xuất hiện ở giây', giua(choi.map(r => r.the[0] || 99)), s(giua(choi.map(r => r.the[0] || 99))), -Infinity, 15, s);
  cham('Vào game', 'Đứng yên một chỗ vẫn thắng trận 1', thang(get('đứng yên')), pt(thang(get('đứng yên'))), -Infinity, 0.1, pt);
  cham('Nhịp chơi', 'Cách nhau giữa hai lần chọn thẻ (thường gặp)', giua(khoang), s(giua(khoang)), 4, 16, s);
  cham('Nhịp chơi', 'Quãng dài nhất không có gì mới', giua(dai.map(r => r.lang)), s(giua(dai.map(r => r.lang))), -Infinity, 35, s);
  cham('Nhịp chơi', 'Thời gian máu nguy hiểm (dưới 35%)', tb(dai.map(r => r.thap)), pt(tb(dai.map(r => r.thap))), 0.05, 0.4, pt);
  cham('Nhịp chơi', 'Lâu nhất không bị trúng đòn', giua(dai.map(r => r.yen)), s(giua(dai.map(r => r.yen))), -Infinity, 75, s);
  cham('Nhịp chơi', 'Đánh trùm mất', giua(bossT), s(giua(bossT)), 15, 100, s);
  cham('Nhịp chơi', 'Có tiến hóa đầu tiên ở giây (ván thắng)', giua(choi.filter(r => r.win).map(r => r.evo || 999)), s(giua(choi.filter(r => r.win).map(r => r.evo || 999))), 60, 220, s);
  cham('Nhịp chơi', 'Số lần thua dồn vào cùng nửa phút', dinh[1] / Math.max(1, thua.length), pt(dinh[1] / Math.max(1, thua.length)) + ` (giây ${dinh[0]} đến ${+dinh[0] + 30})`, -Infinity, 0.35, pt);
  for (let d = 0; d < 5; d++) cham('Độ khó', `Trận ${d + 1} ${Sim.DIFFS[d].name}: số ván để qua, người bình thường`, thuTB(d), thuTB(d) ? l(thuTB(d)) : 'không tới được', d ? 1.3 : 1, 7, l);
  cham('Độ khó', 'Người bình thường phá đảo trong 40 ván', qua('thuong') / HT.thuong.length, `${qua('thuong')}/${HT.thuong.length} người`, 0.75, Infinity, pt);
  cham('Độ khó', 'Người mới phá đảo trong 40 ván', qua('moi') / HT.moi.length, `${qua('moi')}/${HT.moi.length} người`, 0.3, Infinity, pt);
  cham('Độ khó', 'Mua đủ đồ giúp trận 5 dễ hơn', tran(4, 5) - tran(4, 0), `${pt(tran(4, 0))} lên ${pt(tran(4, 5))}`, 0.15, Infinity, pt);
  for (const [t, A] of [['tướng', tuong], ['kỹ năng', kn]]) cham('Cân bằng', `Số ${t} lệch hẳn so với phần còn lại`, A.filter(a => a.kl).length, `${A.filter(a => a.kl).length}/${A.length}`, -Infinity, Math.round(A.length * 0.15), so);
  for (const k of [2, 4]) cham('Chơi nhóm', `Nhóm ${k} người thắng trận 2`, thang(get('nhom ' + k)), pt(thang(get('nhom ' + k))), 0.35, 0.95, pt);

  const dir = path.join(__dirname, 'bao-cao'), cu = path.join(dir, `lan-truoc-${KY}.json`); fs.mkdirSync(dir, { recursive: true }); let truoc = {}; try { truoc = JSON.parse(fs.readFileSync(cu, 'utf8')); } catch (e) { /* lần đầu */ }
  const X = M.filter(m => !m.ok), bang = (h, R) => ['| ' + h.join(' | ') + ' |', '|' + h.map(() => '---').join('|') + '|', ...R.map(r => '| ' + r.join(' | ') + ' |')].join('\n'), giay = Math.round((Date.now() - t0) / 1000), LOAI = { tot: 'lính', ma: 'kỵ binh', xe: 'lực sĩ', cung: 'cung thủ', soi: 'sói', thuan: 'thuẫn binh', camtu: 'cảm tử quân', lien: 'nỏ liên châu', trong: 'lính trống', daosi: 'đạo sĩ', phao: 'xe bắn đá', voi: 'voi chiến', luoi: 'lính ném lưới', thichkhach: 'thích khách', hoanguu: 'hỏa ngưu', phuthuy: 'phù thủy', boss: 'trùm' };
  const cot = (A, them) => bang(['', 'Điểm', 'Thắng', 'Nhận xét', ...(them ? ['So với không có'] : [])], A.map(a => [a.ten, `${a.m.toFixed(0)} ± ${(2 * a.se).toFixed(0)}`, pt(a.w), a.kl, ...(them ? [(a.m - goc >= 0 ? '+' : '') + (a.m - goc).toFixed(0)] : [])]));
  const chet = {}; for (const r of thua) { const k = LOAI[r.chet] || r.chet; chet[k] = (chet[k] || 0) + 1; }
  const md = `# Máy tự chấm Tam Quốc Survivors\n\nMáy đã chơi ${all.length} ván trong ${giay} giây. **${loi.length ? loi.length + ' LỖI' : 'Không có lỗi'}**, ${M.length - X.length}/${M.length} mục đạt mốc, ${X.length} mục cần xem.\n
## Lỗi\n\n${loi.length ? loi.map(x => '- ' + x).join('\n') : `Không có. Luật chơi ${luatOK ? 'đúng' : 'SAI'}, không ván nào kẹt, vỡ hay ra số sai, kể cả khi người chơi rời phòng giữa trận.`}\n
## Cần xem\n\n${X.map(m => `- ${m.ten}: **${m.hien}** (mốc tốt: ${m.moc})`).join('\n') || 'Không có mục nào.'}\n${[...tuong.filter(a => a.kl).map(a => `- Tướng ${a.ten}: ${a.kl}`), ...kn.filter(a => a.kl).map(a => `- Kỹ năng ${a.ten}: ${a.kl}`)].join('\n')}\n
## Chấm từng mục\n\n${bang(['Nhóm', 'Mục', 'Kết quả', 'Lần trước', 'Mốc tốt', 'Kết luận'], M.map(m => [m.nhom, m.ten, m.hien, (truoc.M || {})[m.ten] || '', m.moc, m.ok ? 'đạt' : '**cần xem**']))}\n
## Hành trình phá đảo\n\nMỗi người bắt đầu tay trắng, thua thì dùng vàng mua món rẻ nhất rồi chơi lại, tối đa 40 ván.\n\n${bang(['Người chơi', 'Phá đảo', 'Số ván', 'Số giờ', 'Số ván cho từng trận 1 đến 5'], Object.keys(TD).map(k => [TD[k].ten, `${qua(k)}/${HT[k].length}`, giua(HT[k].map(h => h.L.length)), f1(giua(HT[k].map(h => h.phut)) / 60), [0, 1, 2, 3, 4].map(d => f1(tb(HT[k].map(h => h.thu[d])))).join(' / ')]))}\n
Tỉ lệ thắng của người bình thường:\n\n${bang(['', ...Sim.DIFFS.map((d, i) => `${i + 1}. ${d.name}`)], [['Không đồ', ...[0, 1, 2, 3, 4].map(d => pt(tran(d, 0)))], ['Đủ đồ', ...[0, 1, 2, 3, 4].map(d => pt(tran(d, 5)))]])}\n
Thua lúc nào (mọi trình độ):\n\n${bang(['', 'Số ván thua', 'Thường ngã ở giây', 'Ngã trong phút đầu', 'Ngã khi đã gặp trùm'], [0, 1, 2, 3, 4].map(d => { const L = thua.filter(x => x.d === d); return ['Trận ' + (d + 1), L.length, L.length ? Math.round(giua(L.map(x => x.t))) : '', L.length ? pt(L.filter(x => x.t < 60).length / L.length) : '', L.length ? pt(L.filter(x => x.boss).length / L.length) : '']; }))}\n
Thua vì: ${Object.entries(chet).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${pt(n / thua.length)}`).join(', ')}.\n
## Tướng\n\nĐiểm 0 đến 100: trụ tới lúc gặp trùm được 50, đánh trùm càng nhiều càng cao, thắng là 100. Đo ở trận 2, người bình thường.\n\n${cot(tuong)}\n
## Kỹ năng (dồn hết cho một kỹ năng)\n\n${cot(kn)}\n
## Thẻ bổ trợ (cho sẵn cấp 3)\n\n${cot(bt, true)}\n
## Giới hạn\n\n- Máy biết game có lỗi không, khó hay dễ, lệch ở đâu. Máy không biết game có vui không.\n- Trình độ người chơi máy là ước lượng, chưa so với người thật. Mốc tốt do người viết đặt, nằm trong \`cham-game.js\`.\n- Dấu ± là khoảng sai số. Máy né kiểu riêng, nên kết quả của thứ liên quan tới di chuyển (Chiến Mã, Yên Cương, tướng nhanh) kém tin cậy hơn thứ gây sát thương. Hai mục chênh nhau ít hơn khoảng này thì coi như ngang nhau.\n`;
  fs.writeFileSync(path.join(dir, 'danh-gia.md'), md); fs.writeFileSync(cu, JSON.stringify({ ky: KY, M: Object.fromEntries(M.map(m => [m.ten, m.hien])) }));
  console.log(md.split('\n## Chấm')[0] + `\nXong sau ${giay} giây. Báo cáo: ${path.join(dir, 'danh-gia.md')}`); process.exitCode = loi.length ? 1 : 0;
}
