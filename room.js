// Phòng chơi nhóm: giữ trận đấu, nhận phím từng người, gửi trạng thái về. Dùng chung cho host.js (máy chủ LAN) và net.js (trình duyệt của chủ phòng, nối thẳng WebRTC).
// Rooms({every, maxQueue}): every(fn) chạy fn khoảng 60 lần/giây và trả về hàm dừng; maxQueue là số byte còn chờ gửi mà quá thì bỏ bớt khung.
// open({tx, queued, kill}) trả về một người chơi c; say(c, chuỗi JSON) khi nhận tin; quit(c)/shut(c) khi rời phòng/mất kết nối.
(function () {
'use strict';
// luu(danh sách máy, dữ liệu): chỉ kiểu nối thẳng, gửi bản lưu trận cho hai máy sẽ lên thay khi chủ phòng mất
// doi { chuan, san, giao }: chỉ kiểu nối thẳng, chủ phòng yếu thì chuyển trận sang máy khỏe hơn (xem xetChu)
globalThis.Rooms = function ({ every, maxQueue = 262144, luu = null, doi = null }) {
if (!globalThis.GoiTin && typeof require === 'function') require('./goi-tin.js');
const Sim = globalThis.Sim, GoiTin = globalThis.GoiTin, MAX_P = 10, MAX_ROOMS = 8, NAMES = ['ten', ...Object.keys(Sim.WEAPONS)], TYPES = ['tot', 'ma', 'xe', 'boss', 'cung', 'soi', 'thuan', 'camtu', 'lien', 'trong', 'daosi', 'phao', 'voi', 'luoi', 'thichkhach', 'hoanguu', 'phuthuy'], HH = ['kim', 'moc', 'tho', 'thuy', 'hoa'];
const rooms = new Map(), clients = new Set(); let nextRoom = 1;
const stop = R => { if (R.timer) R.timer(); R.timer = null; };
const send = (c, o) => { c.tx(JSON.stringify(o)); };
const all = (R, o) => R.members.forEach(c => send(c, o));
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
const cleanName = v => (typeof v === 'string' ? [...v.replace(/[\p{C}<>\\"]/gu, '').trim()].slice(0, 16).join('') : '') || 'Người chơi';
function sendRooms(only) {
  const o = { t: 'rooms', rooms: [...rooms.values()].map(R => ({ id: R.id, name: R.members[0].name, n: R.members.length, diff: R.diff, playing: !!R.S })) };
  for (const c of only ? [only] : clients) if (!c.room) send(c, o);
}
const truong = R => R.members.find(m => m.khoa && m.khoa === R.truong) || R.members[0]; // người tạo phòng: vẫn có quyền bắt đầu dù trận đã chuyển sang máy khác tính
function sendRoom(R) { R.members.forEach((c, i) => send(c, { t: 'room', pb: GoiTin.PB, id: R.id, diff: R.diff, playing: !!R.S, dang: +(c.pid != null), san: truong(R).san || [], tr: R.members.indexOf(truong(R)), you: i, members: R.members.map(m => m.name), chars: R.members.map(m => m.char), dh: R.members.map(m => m.dh || ''), bo: R.members.map(m => +(m === c && Sim.boRieng(globalThis.TrangBi.doc(m.tb), m.char) > 3)) /* tạo hình bộ riêng: chỉ báo cho chính người mặc */ })); }
// rot: mất kết nối chứ không bấm rời. Đang đánh thì giữ chỗ tới hết trận: R.vang có khóa riêng của máy đó -> người trong trận
function quit(c, rot) {
  const R = c.room; if (!R) return; c.room = null; R.members = R.members.filter(m => m !== c);
  if (R.S && c.pid != null) {
    const p = R.S.players[c.pid], giu = rot && c.khoa && R.members.length > 0; if (giu) R.vang.set(c.khoa, { pid: c.pid, ev: c.ev.filter(e => e.k === 'bossdie') });
    if (giu && !p.dead && R.S.players.every(q => q === p || q.dead || q.gone)) { R.treo = { pid: c.pid, den: performance.now() + 60000 }; R.dung = R.boi = c.name; baoDung(R); } // người cuối cùng còn đứng mà rớt mạng: cả trận chờ tối đa một phút
    else Sim.leave(R.S, c.pid, giu);
    all(R, { t: 'bye', name: c.name, rot: +!!giu });
  }
  if (!R.members.length) { stop(R); rooms.delete(R.id); } else sendRoom(R);
  sendRooms();
}
function thaTreo(R) { const pid = R.treo.pid; R.treo = null; R.dung = ''; Sim.leave(R.S, pid, true); baoDung(R); } // hết giờ chờ, hoặc có người bấm chơi tiếp
function vaoTran(R, c, lai) { c.keGui = ''; R.giuLuc = -1e9; R.giuMoc = ''; // gửi mọi thứ một máy cần để hiện trận
  const L = R.S.players, p = L[c.pid]; send(c, { t: 'go', diff: R.diff, names: R.names, chars: L.map(q => q.char), ngua: L.map(q => q.ngua), than: L.map(q => q.than), bo: L.map(q => (q === p ? q.bo : 0) + 2 * q.m10) });
  c.gear = ''; c.lan = 0; send(c, { t: 'you', van: R.van, id: c.pid, lai: +!!lai, tu: z2(p.vaoLuc || 0), qn: lai ? [] : c.qn, dq: +!!(p.daQN = p.daQN || (!lai && c.qn.length > 0)), ...chiSo(p) });
}
const chiSo = p => ({ pace: p.pace, st: { B: Object.fromEntries(Object.entries(p.B).filter(([, v]) => typeof v === 'number' && v)), greed: p.greed, loot: p.loot } });
function noiLai(c) { // máy vừa nối tới mang khóa của một người trong phòng thì cho về đúng chỗ cũ
  for (const R of rooms.values()) {
    const i = R.members.findIndex(m => m.khoa === c.khoa && !m.chu), cu = R.members[i], v = R.vang.get(c.khoa);
    if (cu) { R.members[i] = c; c.room = R; c.pid = cu.pid; c.ev = cu.ev || []; cu.room = null; cu.pid = null; send(cu, { t: 'thay' }); setTimeout(cu.kill, 300); if (R.S && c.pid != null) { const p = R.S.players[c.pid]; p.ix = p.iy = 0; } } // đường truyền cũ chưa kịp báo đứt
    else if (v && R.S) { const treo = R.treo && R.treo.pid === v.pid, kip = R.cho && R.cho.delete(v.pid); if (treo) { R.treo = null; R.dung = ''; } else if (!kip && !Sim.back(R.S, v.pid)) continue; R.vang.delete(c.khoa); R.members.push(c); c.room = R; c.pid = v.pid; c.ev = v.ev; if (treo) baoDung(R); }
    else continue;
    sendRoom(R); if (R.S && c.pid != null) { vaoTran(R, c, true); flush(R); if (R.S.players[c.pid].choices.length) { R.han[c.pid] = performance.now() + pickS(R, c.pid) * 1000; deal(R, c.pid); } if (R.dung) baoDung(R); if (!cu && !(R.cho && R.em)) all(R, { t: 'lai', name: c.name }); } sendRooms(); return true;
  }
  return false;
}
function begin(R) {
  R.S = Sim.create(null, { hoi: true, diff: R.diff, players: R.members.map(c => ({ up: c.up, char: c.char, ngua: c.ngua, than: c.than, tb: c.tb, qn: c.qn })), san: truong(R).san });
  R.S.spawnR = Math.max(...R.members.map(c => c.view)); R.members.forEach((c, i) => { c.pid = i; c.ev = []; });
  R.van = (R.van || 0) + 1 & 255; R.names = R.members.map(c => c.name); R.vang.clear(); R.treo = null; R.members.forEach(c => { vaoTran(R, c); c.qn = []; }); // quân nhu dùng một trận là hết;
  R.doiLan = 0; R.batLuc = performance.now(); R.doiLuc = -1e9; R.nhuong = null; R.cham = 0; R.last = performance.now(); R.acc = 0; R.tick = 0; R.han = []; R.dung = ''; stop(R); R.timer = every(() => loop(R)); sendRooms();
}
// ---- chủ phòng rời giữa trận: máy kế nhiệm dựng lại trận từ bản lưu gần nhất, mọi người tự nối sang ----
const duLieu = (R, em) => ({ em, truong: R.truong || '', lanDoi: (R.doiLan | 0) + em, diff: R.diff, van: R.van, names: R.names, dung: R.treo || R.cho ? '' : R.dung, chu: R.members[0].pid, M: [...R.members.filter(c => c.pid != null && c.khoa).map(c => [c.khoa, c.pid]), ...[...R.vang].map(([k, v]) => [k, v.pid])], S: Sim.dongTran(R.S) });
function giu(R, now) { // báo cho cả phòng ai sẽ lên thay, và gửi bản lưu cho hai máy đứng đầu. Ưu tiên máy đang mở trang, máy tính, máy khỏe, mạng nhanh
  R.giuLuc = now; const lan = R.giuLan = (R.giuLan | 0) + 1; const nhanh = Math.min(...R.members.map(c => c.suc || 1e9)), diem = c => (R.nhuong && R.nhuong.c === c ? -1e5 : 0) + (c.suc ? Math.min(80, 25 * (c.suc / nhanh - 1)) : 40) + (now - (c.luc || 0) > 4000 ? 1000 : 0) + (c.dt ? 100 : 0) + 60 * (c.kho ? c.kho.size : 0) + Math.min(90, (c.tre || 0) / 5) - (c.keId && c.keId === (R.keL || [])[0] ? 25 : 0), L = R.members.filter(c => !c.chu && c.pid != null && c.khoa).map((c, i) => [diem(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 2).map(a => a[2]);
  for (const c of L) c.keId = c.keId || Array.from({ length: 10 }, () => (Math.random() * 36 | 0).toString(36)).join(''); R.keL = L.map(c => c.keId); R.keTung = [...new Set([...R.keL, ...(R.keTung || [])])].slice(0, 6); /* mọi máy từng được chọn: lỡ tách đôi thì biết đường đi tìm */
  for (const c of R.members) if (!c.chu && c.pid != null) { const s = JSON.stringify({ t: 'ke', L: R.keL, toi: L.includes(c) ? c.keId : '', P: L.filter(x => x !== c).map(x => x.ma || ''), ten: L[0] ? L[0].name : '' }); if (s !== c.keGui) { c.keGui = s; c.tx(s); } }
  const moc = R.S.t + '|' + R.keL + '|' + R.members.length; if (moc === R.giuMoc) return; R.giuMoc = moc; // đang tạm dừng, không có gì mới
  luu(lan % 2 ? L : L.slice(0, 1), L.map(c => c.keId), duLieu(R, 0));
}
// ---- chủ phòng yếu: lặng lẽ chuyển trận sang máy khỏe hơn. Máy mới mở sẵn cửa, nhận và mở được bản lưu mới nhất rồi cả phòng mới sang; hỏng ở bước nào thì thôi, đánh tiếp như cũ ----
const YEU = 11, DOI_MAX = 2; // YEU: thời gian bài đo sức (mili giây, càng nhỏ càng khỏe) mà quá thì coi là máy yếu; máy bàn i7-14700 đo được khoảng 5
const nhanDuoc = (R, c, now) => !c.chu && c.pid != null && c.suc > 0 && R.keL && R.keL.includes(c.keId) && now - (c.luc || 0) < 1000 && now - (c.doLuc || 0) < 4000 && c.khung < 22 && c.tre > 0 && c.tre < 150 && !(c.hong > now) && !(c.kho && c.kho.size)
  && R.members.every(g => g === c || g.chu || c.den && c.den.has(g)); // mọi máy khác đều đã thử nối tới được
function chonChu(R, now, cham) { // cham: máy chủ đang chạy không kịp
  const H = R.members[0], hop = c => cham ? c.suc < 1.2 * H.suc /* điểm sức đo trước trận, máy nóng lên thì chậm dần: tin nhịp đang chạy hơn */ : H.suc > 1.8 * c.suc && (H.dt || H.suc > YEU) && (H.dt || !c.dt) || H.dt && !c.dt && H.suc > 1.25 * c.suc;
  return R.members.filter(c => nhanDuoc(R, c, now) && hop(c)).sort((a, b) => a.suc - b.suc)[0];
}
function huyDoi(R, now) { const N = R.nhuong; R.nhuong = null; N.c.hong = now + 60000; if (N.c.room === R) send(N.c, { t: 'san', huy: 1 }); if (N.buoc === 2) { all(R, { t: 'em' }); for (const i in R.han) if (R.han[i]) R.han[i] += now - N.luc; } }
function xetChu(R, now) { // trả về true khi trận đang đứng chờ chuyển
  const N = R.nhuong, H = R.members[0]; if (!H || !H.chu) return false;
  if (N) {
    const c = N.c; if (c.room !== R || now > N.den) { huyDoi(R, now); return false; } if (N.buoc === 2) return true;
    if (!N.roi || !doi.san() || now - R.giuLuc < 1000 || R.keL[0] !== c.keId || !R.members.every(m => m.pid != null) || now < N.cho && R.S.players.some(p => !p.gone && p.choices.length)) return false; // đợi lúc không ai đang chọn thẻ, nhưng không đợi mãi
    flush(R); for (const m of R.members) snap(R, m); all(R, { t: 'em', d: 1 }); N.buoc = 2; N.luc = now; N.den = now + 2000; const L = R.keL.map(k => R.members.find(m => m.keId === k)).filter(Boolean);
    luu(L, R.keL, duLieu(R, 1), so => { if (R.nhuong !== N) return; N.so = so; send(c, { t: 'chot', so }); }); return true;
  }
  const d = now - (R.xetLuc || 0); if (d < 1000) return false; const goi = (R.goi | 0) * 1000 / d; R.goi = 0; R.xetLuc = now; if (d > 2000) return false;
  R.cham = Math.max(0, (R.cham | 0) + (goi < 14 || now - (H.doLuc || 0) < 4000 && H.khung > 30 ? 1 : -1)); // gói vị trí gửi không kịp nhịp, hoặc máy chủ vẽ dưới 33 khung mỗi giây
  if (R.members.length < 2 || !(H.suc > 0) || (R.doiLan | 0) >= DOI_MAX || now - R.batLuc < 4000 || now - R.doiLuc < 60000) return false;
  const c = chonChu(R, now, R.cham >= 10); if (!c) return false; R.nhuong = { c, buoc: 1, roi: false, cho: now + 10000, den: now + 25000 }; doi.chuan(); send(c, { t: 'san', k: c.keId }); return false;
}
function phucHoi(d) { // dựng lại phòng; người vào lại bằng khóa riêng của mình như khi rớt mạng
  const S = Sim.moTran(d.S), now = performance.now(), q = S.players[d.chu], R = { id: nextRoom++, members: [], diff: S.diff, S, vang: new Map(d.M.filter(a => S.players[a[1]]).map(([k, pid]) => [k, { pid, ev: [] }])), treo: null, van: (d.van | 0) + 1 & 255, names: S.players.map((p, i) => cleanName(d.names[i])), han: [], dung: 'Đổi chủ phòng', boi: '', dungSau: typeof d.dung === 'string' ? cleanName(d.dung || ' ') : '', choDen: now + (d.em ? 5000 : 12000), em: !!d.em, truong: String(d.truong || ''), doiLan: d.lanDoi | 0, batLuc: now, doiLuc: now, last: now, acc: 0, tick: 0 };
  if (!d.dung) R.dungSau = ''; for (const p of S.players) { p.ix = p.iy = 0; } R.cho = new Set([...R.vang.values()].map(v => v.pid).filter(i => (d.em || i !== d.chu) && !S.players[i].gone));
  if (!d.em && q && !q.gone) { if (q.dead || S.players.some(p => p !== q && !p.dead && !p.gone)) Sim.leave(S, d.chu, true); else R.treo = { pid: d.chu, den: now + 60000 }; } // chủ cũ là người cuối còn đứng thì chờ như khi rớt mạng
  rooms.set(R.id, R); R.timer = every(() => loop(R)); return R;
}
function hetCho(R) { // đủ người đã nối lại, hoặc chờ quá 12 giây: chạy tiếp
  for (const i of R.cho) { Sim.leave(R.S, i, true); all(R, { t: 'bye', name: R.names[i], rot: 1 }); } R.cho = null; R.dung = R.treo ? R.names[R.treo.pid] : R.dungSau; R.boi = ''; for (const p of R.S.players) p.inv = Math.max(p.inv, 2); baoDung(R);
}
function loop(R) {
  const S = R.S, now = performance.now();
  if (R.cho && (!R.cho.size || now > R.choDen)) hetCho(R); if (luu && !R.cho && S.mode !== 'win' && S.mode !== 'dead' && now - (R.giuLuc || -1e9) > 3000) giu(R, now);
  for (const c of R.members) if (c.pid != null && !c.chu && now - (c.luc || 0) > 2500) { const p = S.players[c.pid]; p.ix = p.iy = 0; } // máy khách im tiếng (chuyển ứng dụng, mạng nghẽn): đứng lại, đừng chạy mãi theo phím cuối
  if (R.treo && now > R.treo.den) thaTreo(R);
  if (R.dung) { for (const i in R.han) if (R.han[i]) R.han[i] += now - R.last; R.last = now; if (now - R.bao > 2000) baoDung(R); return; } // đang tạm dừng: vẫn báo đều để máy khách biết còn nối
  if (doi && S.mode === 'play' && xetChu(R, now)) { R.last = now; return; }
  R.acc = Math.min(0.1, R.acc + (now - R.last) / 1000); R.last = now;
  while (R.acc >= Sim.DT) { R.acc -= Sim.DT; Sim.step(S); }
  flush(R);
  for (const p of S.players) if (!p.choices.length) R.han[p.id] = 0; else if (R.han[p.id] && now > R.han[p.id]) { R.han[p.id] = 0; Sim.choose(S, 0, p.id); flush(R); } // chọn thẻ quá lâu thì tự chọn
  const over = S.mode === 'win' || S.mode === 'dead';
  if (over || now - (R.sent || 0) >= 48) { R.sent = now; R.goi = (R.goi | 0) + 1; R.members.forEach(c => { if (c.pid != null && c.queued() < maxQueue) snap(R, c); }); }
  if (over) {
    stop(R); R.members.forEach(c => { if (c.pid == null) return; const p = S.players[c.pid]; send(c, { t: 'end', win: S.mode === 'win', gold: Math.floor(S.gold - (p.goldTru || 0)), bossGold: (S.bossGold || 0) - (p.bossTru || 0), bosses: S.bosses, lord: S.lord, kills: S.kills, level: S.p.level, time: S.t, diff: S.diff, boss: S.bossSpawned, opened: S.opened, ds: S.players.map((q, i) => [R.names[i], q.char, ...Sim.tkDay(q.tk)]), ct: Sim.tkDay(p.tk) }); }); // vào giữa trận thì chỉ tính vàng từ lúc vào
    R.S = null; R.vang.clear(); R.members.forEach(c => { c.pid = null; }); sendRoom(R); sendRooms();
  }
}
function baoDung(R) { R.bao = performance.now(); all(R, { t: 'dung', ai: R.dung, boi: R.boi, mat: +!!R.treo, doi: +!!R.cho, em: +!!(R.cho && R.em) }); }
function flush(R) { // chuyển sự kiện vào hàng chờ từng người; thẻ lên cấp gửi ngay
  const S = R.S; if (!S.events.length) return; const chon = new Set();
  for (const e of S.events) { if (e.k === 'level') { chon.add(e.p); continue; } for (const k in e) if (typeof e[k] === 'number') e[k] = z2(e[k]); for (const c of R.members) if (c.pid != null && (c.ev.length < 90 || !NHO[e.k])) c.ev.push(e); if (e.k === 'bossdie') for (const v of R.vang.values()) v.ev.push(e); }
  S.events.length = 0; for (const i of chon) { R.han[i] = performance.now() + pickS(R, i) * 1000; deal(R, i); }
}
function deal(R, pid) { // phát thẻ cho một người
  const S = R.S, p = S.players[pid];
  R.members.forEach(c => { if (c.pid === pid) send(c, { t: 'lv', n: c.lan = c.lan + 1 & 255, level: S.p.level, ch: p.choices.map(({ kind, k, from, lv }) => ({ kind, k, from, lv })), box: p.box, rr: p.rerolls, w: gear(p), left: pickS(R, pid) }); });
}
const gear = p => ({ w: Object.fromEntries(Object.entries(p.weapons).map(([k, w]) => [k, { lv: w.lv, evo: !!w.evo, tt: !!w.tt }])), ps: p.passives, o: p.o, tn: p.tn, tc: p.tuChon, pw: z2(p.power), rv: p.revived });
const pickS = (R, i) => R.S.players[i].choices.some(c => c.kind === 'tn') ? 6 : R.members.length > 4 ? 12 : 20; // chỉ còn cộng điểm thì chờ ngắn, để người treo máy không đứng yên lâu; còn lại là giây chờ chọn thẻ; nhóm đông chờ ngắn hơn vì dễ có người chậm
const z = Math.round, z2 = v => Math.round(v * 100) / 100;
const NHO = { hit: 1, die: 1, gem: 1, volley: 1 }, CHU = Object.keys(Sim.CHARS); // sự kiện chỉ để nhìn và nghe: đi cùng gói vị trí, rớt cũng không sao
function snap(R, c) { // vị trí đi đường nhanh, không chờ gói rớt; sự kiện quan trọng và đồ của mình đi đường chắc chắn, chỉ gửi khi có đổi
  const S = R.S, me = S.players[c.pid], far = c.view + 120, near = o => o.k === 'hinhno' || Math.abs(o.x - me.x) < far && Math.abs(o.y - me.y) < far;
  const ev = c.ev.filter(e => !NHO[e.k] && (e.x === undefined || near(e))), do_ = JSON.stringify(gear(me)); if (ev.length) send(c, { t: 'e', ev }); if (do_ !== c.gear) { c.gear = do_; c.tx('{"t":"m","v":' + R.van + ',"me":' + do_ + '}'); }
  c.ev = c.ev.filter(e => NHO[e.k]); const nhanh = c.nhanh && c.nhanh.san(); if (nhanh ? c.nhanh.cho() > 24000 : c.queued() > maxQueue / 4) return; // máy nào nhận không kịp thì bỏ bớt khung
  const B = S.boss && !S.boss.dead ? S.boss : null, hit = c.ev.filter(e => e.k === 'hit' && near(e)).sort((a, b) => b.crit - a.crit).slice(0, 14), die = c.ev.filter(e => e.k === 'die' && near(e)).slice(0, 24);
  const goi = GoiTin.dong({ v: R.van, q: c.stt = (c.stt || 0) + 1 & 65535, n: c.lan & 255, x: z(me.x), y: z(me.y), T: S.t, m: S.mode, k: S.kills, g: z(S.gold - (me.goldTru || 0)), L: [S.p.level, S.p.xp, S.p.next], c: +!!me.choices.length, B: B && [z(B.hp), z(B.maxHp)], bs: S.bosses, lo: CHU.indexOf(S.lord),
    vo: c.ev.some(e => e.k === 'volley'), gm: c.ev.some(e => e.k === 'gem' && e.p === c.pid), hit: hit.map(e => [e.x, e.y, e.v, +!!e.crit]), die: die.map(e => [e.x, e.y, TYPES.indexOf(e.type)]),
    P: S.players.map(p => p.gone ? 0 : [z(p.x), z(p.y), z(p.hp), p.maxHp, p.fx < 0 ? -1 : 1, +p.moving, Math.max(0, p.inv), +p.dead, p.rev, +!!p.choices.length, +!!p.hm, +(p.vuong > 0)]),
    // 1024 trở lên: hành vừa dính. Cờ: 0-3 trạng thái, 4 vừa trúng đòn, 8 choáng, 16 băng, 32 cháy, 64 ngã xuống vẫn nổ; số cuối là phần trăm máu của quái tinh nhuệ; hướng lao chỉ gửi khi đang lấy đà
    E: S.enemies.filter(e => e.type === 'boss' || near(e)).map(e => [e.id, TYPES.indexOf(e.type), e.x, e.y, e.st + 4 * (e.flash > 0) + 8 * (e.stun > 0) + 16 * (e.slow > 0 && e.slowBy >= 0.5) + 32 * (e.burn > 0) + 64 * !!e.no + 128 * (e.burn > 0 ? e.tang || 1 : 0) + 1024 * (HH.indexOf(e.hh) + 1), e.ax, e.ay, e.tinh ? Math.ceil(e.hp / e.maxHp * 100) : -1]),
    S: S.shots.filter(near).map(s => [s.id, NAMES.indexOf(s.k), s.x, s.y, s.r, +!!s.evo + 2 * !!s.small + 4 * (s.evo > 1), s.p.id, s.life, s.vx, s.vy]),
    V: S.vung.filter(h => h.cho <= 0 && (h.kieu || near(h))).map(h => [h.x, h.y, h.r, h.t, h.T, h.q | 0, h.kieu | 0, h.a || 0, h.d || 0, h.trong || 0, h.goc || 0]),
    H: S.eshots.filter(near).map(s => s.tr ? [s.id, s.x, s.y, 1, Math.atan2(s.vy, s.vx)] : [s.id, s.x, s.y]), G: S.gems.filter(m => m.box || near(m)).map(m => [m.id, m.x, m.y, m.nam ? -200 : m.box ? -100 - m.box : m.heal ? -1 : m.coin ? -1 - m.coin : m.v]) });
  if (nhanh) c.nhanh.gui(goi); else c.tx(GoiTin.chu(goi));
  c.ev = [];
}

const ACT = {
  hi(c, m) { if (m.pb !== GoiTin.PB) return send(c, { t: 'err', m: 'Trang của bạn là bản cũ. Tải lại trang rồi vào phòng lại nhé.' }); c.name = cleanName(m.name); c.dh = typeof m.dh === 'string' ? [...m.dh.replace(/[\p{C}<>\\"&]/gu, '').trim()].slice(0, 24).join('') : ''; c.char = Sim.isChar(m.char) ? m.char : 'quanvu'; c.ngua = Sim.isNgua(m.ngua) ? m.ngua : ''; c.than = globalThis.KyDuyen.isThan(m.than) ? m.than : ''; c.tb = globalThis.TrangBi.doc(m.tb).map(([x, lv]) => x.ma + '+' + lv); c.san = Sim.locSan(m.san); c.qn = Sim.locQN(m.qn); c.view = Math.max(300, int(m.view, 1000)); c.up = {}; for (const k in Sim.SHOP) c.up[k] = int(m.up && m.up[k], Sim.SHOP[k].cost.length); if (c.room) return sendRoom(c.room);
    if (typeof m.khoa === 'string' && /^[a-z0-9]{16,32}$/.test(m.khoa)) { c.khoa = m.khoa; if (noiLai(c)) return; } sendRooms(c); },
  new(c, m) { if (c.room) return; if (rooms.size >= MAX_ROOMS) return send(c, { t: 'err', m: 'Đã hết chỗ mở phòng, hãy vào phòng có sẵn.' }); const R = { id: nextRoom++, members: [c], diff: 4, truong: c.khoa, S: null, /* chơi nhóm luôn là trận 5 */ vang: new Map(), treo: null }; rooms.set(R.id, R); c.room = R; sendRoom(R); sendRooms(); },
  join(c, m) { if (c.room) return; const R = rooms.get(m.id); if (!R || R.members.length >= MAX_P) { send(c, { t: 'err', m: !R ? 'Phòng này đã đóng.' : 'Phòng đã đủ 10 người.' }); return sendRooms(c); } R.members.push(c); c.room = R; sendRoom(R); sendRooms(); },
  pi(c, m) { if (!Number.isFinite(m.v)) return; c.tre = int(m.r, 9999); c.dt = !!m.d; if (Number.isFinite(m.s) && m.s > 0) { c.suc = m.s; c.khung = Number(m.k) || 0; c.doLuc = performance.now(); } /* sức máy, mili giây mỗi khung hình */ const R = c.room; send(c, { t: 'po', v: m.v, L: R && R.S ? R.S.players.map((p, i) => { const q = R.members.find(x => x.pid === i); return q ? q.chu ? 0 : q.tre || -1 : -1; }) : [] }); }, // đo độ trễ mạng
  nghe(c, m) { c.nghe = m.d !== 0; }, toi(c, m) { const R = c.room, x = R && R.members.find(q => q.ma && q.ma === m.ma); if (!x || x === c) return; x.kho = x.kho || new Set(); x.den = x.den || new Set(); if (m.ok) { x.kho.delete(c); x.den.add(c); } else { x.kho.add(c); x.den.delete(c); } }, /* toi: thử nối trước tới máy dự phòng được hay không, nhiều người không nối được thì chọn máy khác */ // máy khách báo đường nhanh đã mở
  san(c, m) { const N = c.room && c.room.nhuong; if (N && N.c === c) { if (m.ok) N.roi = true; else N.den = 0; } }, chot(c, m) { const N = c.room && c.room.nhuong; if (N && N.c === c && N.buoc === 2 && m.so === N.so) { if (m.ok) doi.giao(c, c.room.keL, c.name); else N.den = 0; } }, // máy sắp nhận trận báo đã mở cửa, đã mở được bản lưu
  leave(c) { quit(c); sendRooms(c); },
  vao(c) { // vào thẳng trận đang đánh
    const R = c.room; if (!R || !R.S || c.pid != null) return; const id = Sim.them(R.S, { up: c.up, char: c.char, ngua: c.ngua, than: c.than, tb: c.tb, qn: c.qn }); if (id < 0) return send(c, { t: 'err', m: 'Trận này hết chỗ rồi, chờ trận sau nhé.' });
    for (const [k, v] of R.vang) if (v.pid === id) R.vang.delete(k); const p = R.S.players[id]; c.pid = id; c.ev = []; R.names[id] = c.name; R.S.spawnR = Math.max(R.S.spawnR, c.view); sendRoom(R); vaoTran(R, c); c.qn = [];
    for (const m of R.members) if (m !== c && m.pid != null) { send(m, { t: 'them', id, name: c.name, char: p.char, ngua: p.ngua, than: p.than, bo: 2 * p.m10 }); send(m, { t: 'st', ...chiSo(R.S.players[m.pid]) }); }
    flush(R); if (p.choices.length) { R.han[id] = performance.now() + pickS(R, id) * 1000; deal(R, id); } else R.han[id] = 0; if (R.dung) baoDung(R);
  },
  start(c) { const R = c.room; if (R && !R.S && (R.members[0] === c || truong(R) === c)) begin(R); },
  than(c, m) { const R = c.room; if (!globalThis.KyDuyen.isThan(m.k)) return; c.than = m.k; if (!R || !R.S || c.pid == null || R.S.players[c.pid].than === m.k) return; R.S.players[c.pid].than = m.k; for (const x of R.members) if (x !== c && x.pid != null) send(x, { t: 'than', id: c.pid, k: m.k }); }, // vừa nhận thần thú giữa trận: cả đội thấy ngay
  in(c, m) { const R = c.room, f = v => Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0; if (R && R.S && c.pid != null) { if (Number.isInteger(m.s)) { if (c.soIn !== undefined && (m.s - c.soIn & 65535) > 32767) return; c.soIn = m.s; } /* lệnh cũ tới trễ */ const p = R.S.players[c.pid]; p.ix = f(m.x); p.iy = f(m.y); } },
  xin(c) { const R = c.room, n = performance.now(); if (R && R.S && c.pid != null && R.S.players[c.pid].choices.length && !(n - c.xinLuc < 1000)) { c.xinLuc = n; deal(R, c.pid); } }, // máy khách không thấy bảng thẻ
  pick(c, m) { const R = c.room; if (R && R.S && c.pid != null && !(R.nhuong && R.nhuong.buoc === 2) && Sim.choose(R.S, int(m.i, 3), c.pid, m.a)) { flush(R); } },
  dung(c, m) { const R = c.room; if (!R || !R.S || c.pid == null || !!R.dung === !!m.d) return; if (R.cho) { R.choDen = 0; return; } if (R.treo) return thaTreo(R); R.dung = m.d ? c.name : ''; R.boi = c.name; baoDung(R); }, // ai trong trận cũng dừng và cho chạy tiếp được
  re(c) { const R = c.room; if (R && R.S && c.pid != null && !(R.nhuong && R.nhuong.buoc === 2) && Sim.reroll(R.S, c.pid)) flush(R); },
};
function open(c) { c.name = ''; c.budget = 0; clients.add(c); return c; }
function shut(c) { quit(c, true); clients.delete(c); }
function say(c, d) {
  if (++c.budget > 400 && (c.budget > 4000 || !d.startsWith('{"t":"in"'))) return c.kill(); // quá 400 tin mỗi giây là bất thường. Riêng lệnh đi có thể dồn cả đống sau khi mạng nghẽn rồi thông: đừng đuổi oan
  let m; try { m = JSON.parse(d); } catch (e) { return; }
  if (!m || typeof m !== 'object' || !Object.hasOwn(ACT, m.t) || (!c.name && !['hi', 'nghe'].includes(m.t))) return; c.luc = performance.now();
  ACT[m.t](c, m);
}
const beat = setInterval(() => clients.forEach(c => { c.budget = 0; }), 1000);
return { rooms, clients, open, shut, say, phucHoi, end() { clearInterval(beat); rooms.forEach(stop); rooms.clear(); clients.clear(); } };
};
})();
