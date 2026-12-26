// Phòng chơi nhóm: giữ trận đấu, nhận phím từng người, gửi trạng thái về. Dùng chung cho host.js (máy chủ LAN) và net.js (trình duyệt của chủ phòng, nối thẳng WebRTC).
// Rooms({every, maxQueue}): every(fn) chạy fn khoảng 60 lần/giây và trả về hàm dừng; maxQueue là số byte còn chờ gửi mà quá thì bỏ bớt khung.
// open({tx, queued, kill}) trả về một người chơi c; say(c, chuỗi JSON) khi nhận tin; quit(c)/shut(c) khi rời phòng/mất kết nối.
(function () {
'use strict';
globalThis.Rooms = function ({ every, maxQueue = 262144 }) {
const Sim = globalThis.Sim, MAX_P = 10, MAX_ROOMS = 8, NAMES = ['ten', ...Object.keys(Sim.WEAPONS)], TYPES = ['tot', 'ma', 'xe', 'boss', 'cung'];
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
function sendRoom(R) { R.members.forEach((c, i) => send(c, { t: 'room', id: R.id, diff: R.diff, playing: !!R.S, san: R.members[0].san || [], you: i, members: R.members.map(m => m.name), chars: R.members.map(m => m.char) })); }
function quit(c) {
  const R = c.room; if (!R) return; c.room = null; R.members = R.members.filter(m => m !== c);
  if (R.S && c.pid != null) { Sim.leave(R.S, c.pid); all(R, { t: 'bye', name: c.name }); }
  if (!R.members.length) { stop(R); rooms.delete(R.id); } else sendRoom(R);
  sendRooms();
}
function begin(R) {
  R.S = Sim.create(null, { diff: R.diff, players: R.members.map(c => ({ up: c.up, char: c.char, ngua: c.ngua, tb: c.tb, qn: c.qn })), san: R.members[0].san });
  R.S.spawnR = Math.max(...R.members.map(c => c.view)); R.members.forEach((c, i) => { c.pid = i; c.ev = []; });
  R.names = R.members.map(c => c.name); all(R, { t: 'go', diff: R.diff, names: R.names, chars: R.members.map(c => c.char), ngua: R.members.map(c => c.ngua) }); R.members.forEach((c, i) => send(c, { t: 'you', id: i, pace: R.S.players[i].pace, qn: c.qn, st: { B: Object.fromEntries(Object.entries(R.S.players[i].B).filter(([, v]) => typeof v === 'number' && v)), greed: R.S.players[i].greed, loot: R.S.players[i].loot } })); R.members.forEach(c => { c.qn = []; }); // quân nhu dùng một trận là hết;
  R.last = performance.now(); R.acc = 0; R.tick = 0; R.han = []; R.dung = ''; stop(R); R.timer = every(() => loop(R)); sendRooms();
}
function loop(R) {
  const S = R.S, now = performance.now();
  if (R.dung) { for (const i in R.han) if (R.han[i]) R.han[i] += now - R.last; R.last = now; if (now - R.bao > 2000) baoDung(R); return; } // đang tạm dừng: vẫn báo đều để máy khách biết còn nối
  R.acc = Math.min(0.1, R.acc + (now - R.last) / 1000); R.last = now;
  while (R.acc >= Sim.DT) { R.acc -= Sim.DT; Sim.step(S); }
  flush(R);
  for (const p of S.players) if (!p.choices.length) R.han[p.id] = 0; else if (R.han[p.id] && now > R.han[p.id]) { R.han[p.id] = 0; Sim.choose(S, 0, p.id); flush(R); } // chọn thẻ quá lâu thì tự chọn
  const over = S.mode === 'win' || S.mode === 'dead';
  if (over || now - (R.sent || 0) >= (R.members.length > 4 ? 80 : 48)) { R.sent = now; R.members.forEach(c => { if (c.queued() < maxQueue) snap(R, c); }); } // máy nào nhận không kịp thì bỏ bớt khung
  if (over) {
    stop(R); all(R, { t: 'end', win: S.mode === 'win', gold: Math.floor(S.gold), bossGold: S.bossGold || 0, bosses: S.bosses, lord: S.lord, kills: S.kills, level: S.p.level, time: S.t, diff: S.diff, boss: S.bossSpawned, opened: S.opened });
    R.S = null; R.members.forEach(c => { c.pid = null; }); sendRoom(R); sendRooms();
  }
}
function baoDung(R) { R.bao = performance.now(); all(R, { t: 'dung', ai: R.dung, boi: R.boi }); }
function flush(R) { // chuyển sự kiện vào hàng chờ từng người; thẻ lên cấp gửi ngay
  const S = R.S; if (!S.events.length) return; const chon = new Set();
  for (const e of S.events) { if (e.k === 'level') { chon.add(e.p); continue; } for (const k in e) if (typeof e[k] === 'number') e[k] = z2(e[k]); for (const c of R.members) if (c.ev.length < 90 || !['hit', 'die'].includes(e.k)) c.ev.push(e); }
  S.events.length = 0; for (const i of chon) { R.han[i] = performance.now() + pickS(R) * 1000; deal(R, i); }
}
function deal(R, pid) { // phát thẻ cho một người
  const S = R.S, p = S.players[pid];
  R.members.forEach(c => { if (c.pid === pid) send(c, { t: 'lv', level: S.p.level, ch: p.choices.map(({ kind, k, from, lv }) => ({ kind, k, from, lv })), box: p.box, rr: p.rerolls, w: gear(p), left: pickS(R) }); });
}
const gear = p => ({ w: Object.fromEntries(Object.entries(p.weapons).map(([k, w]) => [k, { lv: w.lv, evo: !!w.evo, tt: !!w.tt }])), ps: p.passives, o: p.o, tn: p.tn, tc: p.tuChon, pw: z2(p.power), rv: p.revived });
const pickS = R => R.members.length > 4 ? 12 : 20; // giây chờ chọn thẻ; nhóm đông chờ ngắn hơn vì dễ có người chậm
const z = Math.round, z2 = v => Math.round(v * 100) / 100;
function snap(R, c) {
  const S = R.S, me = S.players[c.pid], far = c.view + 120, near = o => o.k === 'hinhno' || Math.abs(o.x - me.x) < far && Math.abs(o.y - me.y) < far;
  const B = S.boss && !S.boss.dead ? S.boss : null;
  send(c, { t: 's', T: z2(S.t), m: S.mode, k: S.kills, g: z(S.gold), L: [S.p.level, S.p.xp, S.p.next], me: gear(me), c: +!!me.choices.length, B: B && [z(B.hp), z(B.maxHp)], bs: S.bosses, lo: S.lord, ev: c.ev.filter(e => e.x === undefined || near(e)),
    P: S.players.map(p => p.gone ? 0 : [z(p.x), z(p.y), z(p.hp), p.maxHp, p.fx < 0 ? -1 : 1, +p.moving, z2(Math.max(0, p.inv)), +p.dead, z2(p.rev), +!!p.choices.length, +p.kim]),
    // cờ: 0-3 trạng thái, 4 vừa trúng đòn, 8 choáng, 16 băng, 32 cháy, 64 tử sĩ; hướng lao chỉ gửi khi đang lấy đà
    E: S.enemies.filter(near).map(e => { const a = [e.id, TYPES.indexOf(e.type), z(e.x), z(e.y), e.st + 4 * (e.flash > 0) + 8 * (e.stun > 0) + 16 * (e.slow > 0 && e.slowBy >= 0.5) + 32 * (e.burn > 0) + 64 * !!e.no + 128 * (e.burn > 0 ? e.tang || 1 : 0)]; if (e.st === 1 && e.ax) a.push(z2(e.ax), z2(e.ay)); return a; }),
    S: S.shots.filter(near).map(s => [s.id, NAMES.indexOf(s.k), z(s.x), z(s.y), z(s.r), +!!s.evo + 2 * !!s.small + 4 * (s.evo > 1), s.p.id, z2(s.life), z(s.vx), z(s.vy)]),
    V: S.vung.filter(h => h.cho <= 0 && (h.kieu || near(h))).map(h => h.kieu ? [z(h.x), z(h.y), z(h.r), z2(h.t), z2(h.T), 0, h.kieu, z2(h.a || 0), z(h.d || 0), z(h.trong || 0), z2(h.goc || 0)] : [z(h.x), z(h.y), z(h.r), z2(h.t), z2(h.T), h.q | 0]),
    H: S.eshots.filter(near).map(s => s.tr ? [s.id, z(s.x), z(s.y), 1, z2(Math.atan2(s.vy, s.vx))] : [s.id, z(s.x), z(s.y)]), G: S.gems.filter(m => m.box || near(m)).map(m => [m.id, z(m.x), z(m.y), m.nam ? -200 : m.box ? -100 - m.box : m.heal ? -1 : m.coin ? -1 - m.coin : m.v]) });
  c.ev = [];
}

const ACT = {
  hi(c, m) { c.name = cleanName(m.name); c.char = Sim.isChar(m.char) ? m.char : 'quanvu'; c.ngua = Sim.isNgua(m.ngua) ? m.ngua : ''; c.tb = globalThis.TrangBi.doc(m.tb).map(([x, lv]) => x.ma + '+' + lv); c.san = Sim.locSan(m.san); c.qn = Sim.locQN(m.qn); c.view = Math.max(300, int(m.view, 1000)); c.up = {}; for (const k in Sim.SHOP) c.up[k] = int(m.up && m.up[k], Sim.SHOP[k].cost.length); if (c.room) sendRoom(c.room); else sendRooms(c); },
  new(c, m) { if (c.room) return; if (rooms.size >= MAX_ROOMS) return send(c, { t: 'err', m: 'Đã hết chỗ mở phòng, hãy vào phòng có sẵn.' }); const R = { id: nextRoom++, members: [c], diff: int(m.diff, 4), S: null }; rooms.set(R.id, R); c.room = R; sendRoom(R); sendRooms(); },
  join(c, m) { if (c.room) return; const R = rooms.get(m.id); if (!R || R.S || R.members.length >= MAX_P) { send(c, { t: 'err', m: !R ? 'Phòng này đã đóng.' : R.S ? 'Phòng đang đánh, chờ hết trận nhé.' : 'Phòng đã đủ 10 người.' }); return sendRooms(c); } R.members.push(c); c.room = R; sendRoom(R); sendRooms(); },
  leave(c) { quit(c); sendRooms(c); },
  diff(c, m) { const R = c.room; if (R && !R.S && R.members[0] === c) { R.diff = int(m.d, 4); sendRoom(R); sendRooms(); } },
  start(c) { const R = c.room; if (R && !R.S && R.members[0] === c) begin(R); },
  in(c, m) { const R = c.room, f = v => Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0; if (R && R.S && c.pid != null) { const p = R.S.players[c.pid]; p.ix = f(m.x); p.iy = f(m.y); } },
  pick(c, m) { const R = c.room; if (R && R.S && c.pid != null && Sim.choose(R.S, int(m.i, 3), c.pid, m.a)) { flush(R); } },
  dung(c, m) { const R = c.room; if (!R || !R.S || c.pid == null || !!R.dung === !!m.d) return; R.dung = m.d ? c.name : ''; R.boi = c.name; baoDung(R); }, // ai trong trận cũng dừng và cho chạy tiếp được
  re(c) { const R = c.room; if (R && R.S && c.pid != null && Sim.reroll(R.S, c.pid)) flush(R); },
};
function open(c) { c.name = ''; c.budget = 0; clients.add(c); return c; }
function shut(c) { quit(c); clients.delete(c); }
function say(c, d) {
  if (++c.budget > 400) return c.kill(); // quá 400 tin mỗi giây là bất thường
  let m; try { m = JSON.parse(d); } catch (e) { return; }
  if (!m || typeof m !== 'object' || !Object.hasOwn(ACT, m.t) || (!c.name && m.t !== 'hi')) return;
  ACT[m.t](c, m);
}
const beat = setInterval(() => clients.forEach(c => { c.budget = 0; }), 1000);
return { rooms, clients, open, shut, say, end() { clearInterval(beat); rooms.forEach(stop); rooms.clear(); clients.clear(); } };
};
})();
