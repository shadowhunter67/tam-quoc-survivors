// Chơi nhóm phía trình duyệt. Hai kiểu nối: WebSocket tới host.js (mạng LAN), hoặc nối thẳng WebRTC tới trình duyệt chủ phòng (GitHub Pages). Dựng lại trạng thái S giống sim.js để view.js vẽ như ván thường.
(function () {
  'use strict';
  const TYPES = ['tot', 'ma', 'xe', 'boss', 'cung'], HH = ['kim', 'moc', 'tho', 'thuy', 'hoa'], NAMES = ['ten', ...Object.keys(Sim.WEAPONS)], CHU = Object.keys(Sim.CHARS);
  let LAG = 0.055; // giây nội suy giữa hai gói tin, tự chỉnh ở nhip()
  const Net = window.Net = { on: false, ws: null, room: null, rooms: [], names: [], S: null, on_: {}, p2p: location.hostname.endsWith('.github.io') || new URLSearchParams(location.search).has('p2p'), code: '' }; // ?p2p: ép kiểu nối thẳng khi thử trên máy
  Net.can = Net.p2p ? !!window.RTCPeerConnection : location.protocol === 'http:';
  let sent = '', sentAt = 0, thu = null; // thu: đang tự nối lại { hello, code, den }
  const cat = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k) || ''; if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch (e) { /* trình duyệt chặn lưu: chỉ mất phần tải lại trang vẫn vào lại được */ } return ''; };
  const taoKhoa = () => { const k = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join(''); cat('tst-khoa', k); return k; };
  Net.khoa = cat('tst-khoa') || taoKhoa(); Net.dangDanh = () => cat('tst-dang'); // khóa riêng của tab này để phòng nhận ra khi nối lại; tst-dang: mã phòng đang đánh dở
  Net.send = o => { if (Net.ws && Net.ws.readyState === 1) Net.ws.send(JSON.stringify(o)); };
  Net.connect = hello => {
    if (Net.ws) { Net.send(hello); return; }
    const ws = Net.ws = new WebSocket('ws://' + location.host + '/ws');
    ws.onopen = () => Net.send(hello);
    ws.onmessage = e => { if (Net.ws === ws) take(e.data); };
    ws.onclose = () => drop(ws);
  };
  function drop(ws, dut) { // dut: đứt hẳn (chủ phòng đóng, hoặc đã mở ở tab khác), khỏi nối lại
    if (Net.ws !== ws) return; if (thu && !dut) return fail(''); const was = Net.on || !!thu, code = Net.code; thu = null; clear(); stopP2P(); Net.on_.lost(was, code, dut);
  }
  // tự nối lại: thử liên tục trong một phút, mỗi lần cách nhau 2 giây
  Net.noiLai = (hello, code) => { dong(); thu = { hello, code, den: performance.now() + 60000 }; lan(thu); };
  Net.conThu = () => thu ? Math.max(0, Math.ceil((thu.den - performance.now()) / 1000)) : 0;
  function lan(t) { if (thu !== t) return; if (Net.p2p) vao(t.hello, t.code); else Net.connect(t.hello); }
  Net.roi = () => { Net.send({ t: 'leave' }); Net.khoa = taoKhoa(); cat('tst-dang', ''); thu = null; dong(); }; // bấm rời trận: đổi khóa nên không vào lại trận đó được nữa
  function clear() { Net.ws = null; Net.room = null; Net.on = false; Net.code = ''; clearInterval(watch); }
  function dong() { const w = Net.ws; clear(); if (w) setTimeout(() => w.close(), 200); stopP2P(200); }
  Net.close = () => { thu = null; dong(); };
  function take(text) { // chủ phòng có thể là người lạ: gói tin thật không bao giờ có các ký tự này nên hễ thấy là bỏ, chặn chèn mã vào trang
    if (typeof text !== 'string') return; if (text[0] === 'B') { try { takeB(GoiTin.tuChu(text)); } catch (e) { console.warn('Gói tin hỏng', e); } return; } if (/[<>\\]/.test(text)) return; heard = performance.now();
    try { msg(JSON.parse(text)); } catch (e) { console.warn('Gói tin hỏng', e); }
  }

  function takeB(b) { heard = performance.now(); try { snap(GoiTin.mo(b)); } catch (e) { console.warn('Gói tin hỏng', e); } }
  // đường nhanh cho gói vị trí: kênh thứ hai trên cùng kết nối, không giữ thứ tự và không gửi lại gói rớt. Hai bên cùng mở sẵn với một số hiệu nên khỏi thương lượng; không mở được thì gói đi đường chắc chắn
  function kenhNhanh(c, nhan) { try { const k = c.peerConnection.createDataChannel('nhanh', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); k.binaryType = 'arraybuffer'; k.onerror = () => {}; if (nhan) k.onmessage = e => { if (e.data instanceof ArrayBuffer) nhan(e.data); }; return k; } catch (e) { return null; } }

  // ---- nối thẳng: chủ phòng chạy room.js ngay trong trình duyệt, người khác nối vào bằng mã phòng ----
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = 'tam-quoc-survivors-', MAX_GUEST = 11; let peer = null, hub = null, turn = 0, heard = 0, watch = 0, lib = null;
  // máy dò địa chỉ (stun) và máy trung chuyển (turn, dùng khi hai mạng không nối thẳng được). Hai máy turn có sẵn trong PeerJS đã ngừng (26/12/2026) nên khai lại ở đây; có tài khoản turn thì thêm { urls, username, credential } vào TRUNG_CHUYEN
  const TRUNG_CHUYEN = [], CAU_HINH = { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, ...TRUNG_CHUYEN], sdpSemantics: 'unified-plan' } };
  Net.cleanCode = t => String(t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const loadLib = () => lib = lib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'thu-vien/peerjs-1.5.5.min.js'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(); }; document.head.append(s); });
  function stopP2P(cho) { // cho: chờ bấy nhiêu mili giây cho tin cuối kịp đi
    turn++; clearInterval(watch); if (hub) { const L = [...hub.clients]; hub.end(); hub = null; for (const c of L) c.tx('{"t":"dong"}'); } if (peer) { const P = peer; peer = null; if (cho) setTimeout(() => P.destroy(), cho); else P.destroy(); }
  }
  function every(f) { // nhịp chạy trong Worker để trận không bị chậm khi chủ phòng chuyển sang tab khác
    let w; try { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000/60)'])); w = new Worker(u); URL.revokeObjectURL(u); w.onmessage = f; return () => w.terminate(); } catch (e) { const t = setInterval(f, 1000 / 60); return () => clearInterval(t); }
  }
  function fail(m, dut) { // dut: thử nữa cũng vô ích
    dong(); if (!thu) return Net.on_.err(m); const t = thu; if (!dut && performance.now() < t.den) return setTimeout(lan, 2000, t); thu = null; Net.on_.hetNoi(m, t.code, dut);
  }
  const WHY = { network: 'Không nối được máy chủ tìm phòng. Kiểm tra mạng rồi thử lại.', 'peer-unavailable': 'Không có phòng này. Xem lại mã, hoặc phòng đã đóng.', 'browser-incompatible': 'Trình duyệt này không hỗ trợ nối thẳng.' };
  Net.host = async (hello, diff, tries = 0) => {
    Net.close(); const my = turn; try { await loadLib(); } catch (e) { return my === turn && fail(WHY.network); } if (my !== turn) return;
    const code = Array.from(crypto.getRandomValues(new Uint32Array(6)), v => ABC[v % ABC.length]).join(''), P = peer = new Peer(PRE + code, CAU_HINH);
    const slow = setTimeout(() => { if (my === turn && !Net.ws) fail(WHY.network); }, 15000);
    P.on('open', () => {
      if (my !== turn || Net.ws) return; clearTimeout(slow); hub = Rooms({ every, maxQueue: 60000 }); const H = hub; Net.code = code;
      const ws = Net.ws = { readyState: 1, close() {} }, me = H.open({ chu: true, nhanh: { san: () => true, cho: () => 0, gui: b => queueMicrotask(() => { if (Net.ws === ws) takeB(b); }) }, tx: s => queueMicrotask(() => { if (Net.ws === ws) take(s); }), queued: () => 0, kill() {} });
      ws.send = s => queueMicrotask(() => { if (hub === H) H.say(me, s); }); Net.send(hello); Net.send({ t: 'new', diff });
    });
    P.on('connection', c => {
      const H = hub; if (!H || H.clients.size > MAX_GUEST) return c.close(); let u = null;
      c.on('open', () => { const k = kenhNhanh(c); u = H.open({ nhanh: k && { san: () => k.readyState === 'open' && !!u && u.nghe, cho: () => k.bufferedAmount, gui: b => { try { k.send(b); } catch (e) { /* kênh vừa đóng */ } } }, tx: s => { if (c.open) c.send(s); }, queued: () => c.dataChannel ? c.dataChannel.bufferedAmount : 0, kill: () => c.close() }); });
      c.on('data', d => { if (!u || typeof d !== 'string' || d.length > 2048 || hub !== H) return; H.say(u, d); if (u.name && !u.room && !u.tried) { u.tried = true; const R = [...H.rooms.keys()][0]; H.say(u, JSON.stringify({ t: 'join', id: R })); if (!u.room) setTimeout(() => c.close(), 1500); } });
      c.on('close', () => { if (u) H.shut(u); u = null; }); c.on('error', () => c.close());
    });
    const lai = setInterval(() => { if (peer !== P || P.destroyed) clearInterval(lai); else if (P.disconnected && Net.ws) P.reconnect(); }, 3000); // rớt máy chủ tìm phòng: trận vẫn chạy, chỉ nối lại để người mới và người bị rớt vào được
    P.on('error', e => { if (my !== turn || Net.ws) return; clearTimeout(slow); if (e.type === 'unavailable-id' && tries < 3) Net.host(hello, diff, tries + 1); else fail(WHY[e.type] || WHY.network); });
  };
  Net.join = (hello, code) => { thu = null; return vao(hello, code); };
  async function vao(hello, code) {
    dong(); const my = turn; try { await loadLib(); } catch (e) { return my === turn && fail(WHY.network); } if (my !== turn) return;
    const P = peer = new Peer(CAU_HINH); let in_ = false; const slow = setTimeout(() => { if (my === turn && !in_) fail((thu ? 'Hai máy chưa nối được với nhau, thường do mạng một bên chặn.' : 'Chưa vào được phòng ' + code + '. Xem lại mã phòng trước. Nếu mã đúng thì thường do mạng một bên chặn.') + ' Thử cho một bên đổi sang 4G hoặc wifi phát từ điện thoại, rồi bấm Vào phòng lại. Chủ phòng nhớ để mở trang trò chơi.'); }, thu ? 10000 : 20000);
    P.on('open', () => {
      if (my !== turn || in_ || Net.ws) return; const c = P.connect(PRE + code, { reliable: true, serialization: 'raw' }), ws = { readyState: 0, send: s => { if (c.open) c.send(s); }, close: () => c.close() };
      c.on('open', () => { if (my !== turn) return; in_ = true; clearTimeout(slow); ws.readyState = 1; Net.ws = ws; Net.code = code; const k = kenhNhanh(c, b => { if (Net.ws === ws) takeB(b); }); if (k) { const bao = () => { if (Net.ws === ws) Net.send({ t: 'nghe' }); }; if (k.readyState === 'open') setTimeout(bao); else k.onopen = bao; } Net.send(hello); clearInterval(watch); watch = setInterval(() => { if (Net.on && !document.hidden && performance.now() - heard > 12000) drop(ws); }, 1000); });
      c.on('data', d => { if (Net.ws === ws) take(d); }); c.on('close', () => { if (my === turn) drop(ws); });
    });
    P.on('error', e => { if (my !== turn || in_) return; clearTimeout(slow); fail(WHY[e.type] || WHY.network); });
  }
  addEventListener('pagehide', () => stopP2P()); // đóng trang thì báo ngay cho người còn lại

  function msg(m) {
    if (m.t === 'rooms') { if (Net.p2p) return; thu = null; Net.rooms = m.rooms; Net.room = null; Net.on_.lobby(); }
    else if (m.t === 'e') { if (Net.on && Array.isArray(m.ev)) Net.S.events.push(...m.ev); }
    else if (m.t === 'm') { if (Net.on && m.v === Net.S.van) doMac(Net.S.p, m.me); }
    else if (m.t === 'po') { const r = performance.now() - m.v; if (r >= 0 && r < 60000) Net.tre = Net.tre ? Net.tre + (r - Net.tre) * 0.35 : r; Net.pings = Array.isArray(m.L) ? m.L.map(v => Math.max(-1, Math.min(9999, Math.round(Number(v)) || 0))) : []; if (Net.S && Net.pings[Net.S.p.id] > 0) Net.pings[Net.S.p.id] = Math.max(1, Math.round(Net.tre)); }
    else if (m.t === 'room') { if (m.pb !== GoiTin.PB) return fail('Chủ phòng đang mở bản cũ của trò chơi. Nhờ chủ phòng tải lại trang rồi tạo phòng mới.', true); Net.room = m; if (!m.playing || !m.dang) { thu = null; Net.on_.lobby(); } }
    else if (m.t === 'dong') { if (hub === null) drop(Net.ws, 'dong'); }
    else if (m.t === 'thay') drop(Net.ws, 'thay');
    else if (m.t === 'lai') Net.on_.lai(m.name);
    else if (m.t === 'go') { Net.names = m.names; Net.chars = m.chars; Net.ngua = m.ngua || []; Net.diff = m.diff; }
    else if (m.t === 'you') { Net.tre = 0; Net.pings = []; Net.S = make(m.id, Net.names.length); docCS(m); Net.S.tu = Math.max(0, Number(m.tu) || 0); Net.S.daQN = !!m.dq; Net.S.van = m.van; Net.S.lan = 0; if (m.kt >= 0) { Net.S.kimT = +m.kt; Net.S.kimB = m.kb | 0; } Net.on = true; thu = null; sent = ''; cat('tst-dang', Net.code); Net.on_.go(Net.S, m.qn, m.lai); }
    else if (m.t === 'lv') { const S = Net.S; if (!S) return; S.lan = m.n | 0; doMac(S.p, m.w); S.p.level = m.level; S.p.choices = m.ch; S.p.box = m.box; S.p.rerolls = m.rr; Net.on_.cards(m); }
    else if (m.t === 'dung') { if (Net.on) Net.on_.dung(m); }
    else if (m.t === 'end') { if (!Net.on) return; Net.on = false; cat('tst-dang', ''); Net.on_.end(m); }
    else if (m.t === 'st') { if (Net.on) docCS(m); }
    else if (m.t === 'them') { const i = m.id | 0, S = Net.S; if (!Net.on || i < 0 || i > 9 || i > S.players.length || i === S.p.id) return; Net.names[i] = String(m.name); Net.chars[i] = m.char; Net.ngua[i] = m.ngua; S.players[i] = nguoi(i); S.players[i].moi = true; Net.on_.them(Net.names[i]); }
    else if (m.t === 'bye') Net.on_.bye(m.name, m.rot);
    else if (m.t === 'err') { if (Net.p2p && !Net.room) fail(m.m, true); else Net.on_.err(m.m); }
  }
  function docCS(m) { Net.S.p.pace = Math.max(0.5, Math.min(2.5, Number(m.pace) || 1)); { const p = Net.S.p, st = m.st || {}, B = p.B = Object.assign({}, p.B), so = (v, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(-1e4, Math.min(1e4, v)) : d; }; for (const k in st.B) if (/^[a-z]+$/.test(k) && !['name', 'side', 'buff', 'desc', 'w'].includes(k)) B[k] = so(st.B[k], 0); p.greed = so(st.greed, 1); p.loot = so(st.loot, 1); } }
  function doMac(p, m) { // đồ và điểm tiềm năng của mình
    p.weapons = m.w; p.passives = m.ps; p.o = Math.max(0, Math.min(99, m.o | 0)); p.power = Number(m.pw) || 1; p.revived = m.rv | 0; for (const k in Sim.CHISO) p.tn[k] = Math.max(0, Math.floor(Number(m.tn && m.tn[k])) || 0); p.tuChon = Object.hasOwn(Sim.CHISO, m.tc) ? m.tc : '';
  }
  const nguoi = i => { const p = { id: i, char: Sim.isChar(Net.chars[i]) ? Net.chars[i] : 'quanvu', ngua: Sim.isNgua(Net.ngua[i]) ? Net.ngua[i] : '', vot: 0, box: 0, x: 0, y: 0, r: 15, hp: 100, maxHp: 100, fx: 1, inv: 0, dead: false, gone: false, rev: 0, moving: false, pace: 1, level: 1, xp: 0, next: 7, weapons: {}, passives: {}, tn: { suc: 0, noi: 0, than: 0, sinh: 0 }, tuChon: '', power: 1, greed: 1, loot: 1, revived: 0, choices: [], rerolls: 0 }; p.B = Sim.CHARS[p.char]; return p; };
  function make(id, n) {
    const players = Array.from({ length: n }, (_, i) => nguoi(i));
    const S = { net: true, t: 0, mode: 'play', diff: Net.diff, players, p: players[id], enemies: [], shots: [], eshots: [], vung: [], gems: [], events: [], boss: null, bosses: 0, lord: Sim.DIFFS[Net.diff].lord, bossSpawned: false, kills: 0, gold: 0, spawnR: 0, M: { E: new Map(), S: new Map(), H: new Map(), G: new Map() }, fresh: true };
    for (const k of ['weapons', 'passives', 'choices', 'rerolls']) Object.defineProperty(S, k, { get: () => S.p[k] }); return S;
  }
  // cập nhật danh sách theo id: vật cũ trượt dần tới chỗ mới, vật mới hiện ngay
  function merge(S, key, rows, fill) {
    const old = S.M[key], now = new Map();
    for (const a of rows) { let o = old.get(a[0]); const isNew = !o; if (isNew) o = { id: a[0] }; fill(o, a); aim(o, isNew); now.set(a[0], o); }
    S.M[key] = now; return [...now.values()];
  }
  function aim(o, snapTo) { if (snapTo || Math.abs(o.tx_ - o.x) > 220 || Math.abs(o.ty_ - o.y) > 220) { o.x = o.tx_; o.y = o.ty_; } o.rem = LAG; }
  function snap(m) {
    const S = Net.S; if (!S || !Net.on || m.v !== S.van || (S.stt !== undefined && (m.q - S.stt & 65535) > 32767)) return; S.stt = m.q; nhip(); // gói của trận trước, hoặc tới trễ hơn gói đã nhận, thì bỏ
    S.mode = m.m; S.kills = m.k; S.bosses = m.bs; if (CHU[m.lo]) S.lord = CHU[m.lo]; S.gold = m.g; if (Math.abs(S.t - m.T) > 0.15) S.t = m.T;
    m.P.forEach((a, i) => {
      const p = S.players[i]; if (!p) return; if (!a) { p.gone = true; return; } p.gone = false;
      [p.tx_, p.ty_, p.hp, p.maxHp] = a; p.inv = a[6]; const nga = p.dead; p.dead = !!a[7]; p.rev = a[8]; p.chon = !!a[9]; p.kim = !!a[10];
      if (p !== S.p || S.fresh || p.dead) { p.fx = p === S.p && !S.fresh ? p.fx : a[4]; p.moving = !!a[5]; aim(p, S.fresh || p.moi); p.moi = false; } if (p === S.p) doi(S, S.fresh || p.dead || nga);
    });
    S.fresh = false; [S.p.level, S.p.xp, S.p.next] = m.L;
    S.enemies = merge(S, 'E', m.E, (e, a) => { e.type = TYPES[a[1]]; e.r = Sim.ENEMIES[e.type].r; e.tx_ = a[2]; e.ty_ = a[3]; const b = a[4]; e.st = b & 3; e.flash = b & 4 ? 0.1 : 0; e.stun = b & 8 ? 0.1 : 0; e.slow = b & 16; e.burn = b & 32; e.no = !!(b & 64); e.tang = b >> 7 & 7; e.hh = HH[(b >> 10) - 1] || ''; e.ax = a[5]; e.ay = a[6]; });
    S.shots = merge(S, 'S', m.S, (s, a) => {
      s.k = NAMES[a[1]]; [s.tx_, s.ty_, s.r] = a.slice(2, 5); s.evo = a[5] & 4 ? 2 : a[5] & 1; s.small = !!(a[5] & 2); s.o = a[6];
      s.life = a[7]; s.vx = a[8]; s.vy = a[9];
    });
    S.vung = m.V.map(([x, y, r, t, T, q, kieu, a, d, trong, goc]) => ({ x, y, r, t, T, q: q | 0, kieu: kieu | 0, a: a || 0, d: d || 0, trong: trong || 0, goc: goc || 0 }));
    S.eshots = merge(S, 'H', m.H, (s, a) => { if (s.tx_ !== undefined) { s.vx = a[1] - s.tx_; s.vy = a[2] - s.ty_; } s.tx_ = a[1]; s.ty_ = a[2]; s.r = 8; s.tr = a[3]; s.a = a[4]; });
    S.gems = merge(S, 'G', m.G, (g, a) => { g.tx_ = a[1]; g.ty_ = a[2]; g.nam = a[3] === -200; g.box = !g.nam && a[3] < -100 ? Math.min(3, -100 - a[3]) : 0; g.heal = a[3] === -1; g.coin = a[3] < -1 && !g.box && !g.nam ? -1 - a[3] : 0; g.v = Math.max(0, a[3]); });
    if (m.B) { S.bossSpawned = true; S.boss = { hp: m.B[0], maxHp: m.B[1], dead: false }; } else if (S.boss) S.boss.dead = true;
    for (const [x, y, v, crit] of m.hit) S.events.push({ k: 'hit', x, y, v, crit: !!crit }); for (const [x, y, t] of m.die) S.events.push({ k: 'die', x, y, type: TYPES[t] || 'tot' }); if (m.vo) S.events.push({ k: 'volley' }); if (m.gm) S.events.push({ k: 'gem', p: S.p.id });
    if (!m.c && m.n === S.lan) Net.on_.resume(); // so lượt phát thẻ: gói cũ đi đường nhanh không được đóng thẻ vừa phát
  }
  // độ trễ hiển thị tự chỉnh theo nhịp gói tin thật: mạng đều thì sát, mạng chập chờn thì nới ra cho khỏi giật
  let toi = 0, tb = 0.048, lech = 0.01; const nhip = () => { const t = performance.now(), d = (t - toi) / 1000; toi = t; if (d > 0.5) return; lech += (Math.abs(d - tb) - lech) * 0.08; tb += (d - tb) * 0.08; LAG = Math.max(0.05, Math.min(0.22, tb + lech * 1.6 + 0.006)); };
  // vị trí mình do máy mình đoán trước. Chủ phòng báo về thì so với chỗ mình đã đứng lúc đó (trước một vòng mạng), lệch bao nhiêu mới kéo bấy nhiêu
  function doi(S, lai) {
    const p = S.p, D = S.doan = S.doan || { L: [], cx: 0, cy: 0, ex: 0, ey: 0 }; if (lai) { D.L.length = 0; D.ex = D.ey = 0; return; }
    const luc = performance.now() - (Net.tre || 0) - 20; while (D.L.length > 1 && D.L[1][0] <= luc) D.L.shift(); const a = D.L[0]; if (!a) { D.ex = p.tx_ - p.x; D.ey = p.ty_ - p.y; return; } D.ex = p.tx_ - a[1] - D.cx; D.ey = p.ty_ - a[2] - D.cy;
  }
  Net.step = (dt, x, y) => { // mỗi khung hình: gửi phím, đoán trước vị trí mình, trượt các vật còn lại
    const S = Net.S, p = S.p, now = performance.now(), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const key = x.toFixed(2) + ',' + y.toFixed(2); if (key !== sent || now - sentAt > 500) { sent = key; sentAt = now; Net.send({ t: 'in', x: +x.toFixed(2), y: +y.toFixed(2) }); }
    if (now - (S.pi || 0) > 1500) { S.pi = now; Net.send({ t: 'pi', v: Math.round(now * 10) / 10, r: Net.tre || 0 }); }
    if (S.mode !== 'play') return; S.t += dt;
    if (!p.dead) {
      p.moving = l > 0.1; if (p.moving) { const v = Sim.speed(p) * dt; p.x += x * v; p.y += y * v; p.fx = x; }
      const D = S.doan; if (D && p.tx_ !== undefined) {
        const f = Math.hypot(D.ex, D.ey) > 150 ? 1 : Math.min(1, dt * 7), x_ = D.ex * f, y_ = D.ey * f; p.x += x_; p.y += y_; D.cx += x_; D.cy += y_; D.ex -= x_; D.ey -= y_; D.L.push([now, p.x - D.cx, p.y - D.cy]); if (D.L.length > 400) D.L.shift();
      }
    }
    const go = o => { const f = o.rem <= dt ? 1 : dt / o.rem; o.x += (o.tx_ - o.x) * f; o.y += (o.ty_ - o.y) * f; o.rem -= dt; };
    for (const q of S.players) if ((q !== p || p.dead) && q.tx_ !== undefined) go(q);
    for (const e of S.enemies) go(e); for (const s of S.shots) { go(s); if (s.life !== undefined) s.life -= dt; } for (const s of S.eshots) go(s); for (const h of S.vung) h.t = Math.max(0, h.t - dt); for (const m of S.gems) go(m);
  };
})();
