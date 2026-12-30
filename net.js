// Chơi nhóm phía trình duyệt. Hai kiểu nối: WebSocket tới host.js (mạng LAN), hoặc nối thẳng WebRTC tới trình duyệt chủ phòng (GitHub Pages). Dựng lại trạng thái S giống sim.js để view.js vẽ như ván thường.
(function () {
  'use strict';
  const TYPES = ['tot', 'ma', 'xe', 'boss', 'cung', 'soi', 'thuan', 'camtu', 'lien', 'trong', 'daosi', 'phao', 'voi', 'luoi', 'thichkhach', 'hoanguu', 'phuthuy'], HH = ['kim', 'moc', 'tho', 'thuy', 'hoa'], NAMES = ['ten', ...Object.keys(Sim.WEAPONS)], CHU = Object.keys(Sim.CHARS);
  const DT_ = matchMedia('(pointer: coarse)').matches; // điện thoại: xếp sau máy tính khi chọn người lên thay chủ phòng
  let LAG = 0.055; // giây nội suy giữa hai gói tin, tự chỉnh ở nhip()
  const Net = window.Net = { on: false, ws: null, room: null, rooms: [], names: [], S: null, on_: {}, p2p: location.hostname.endsWith('.github.io') || new URLSearchParams(location.search).has('p2p'), code: '' }; // ?p2p: ép kiểu nối thẳng khi thử trên máy
  Net.can = Net.p2p ? !!window.RTCPeerConnection : location.protocol === 'http:';
  let ke = null, mat = null; // ke: ai lên thay khi chủ phòng mất { L: [mã máy], toi: mã của mình nếu là một trong số đó, ten, luu: bản lưu trận }; mat: { ke, dong } của lần đứt gần nhất
  let sent = '', sentAt = 0, soIn = 0, chacAt = 0, chacKey = '', piCho = 0, treAt = 0, thu = null; // soIn: số thứ tự lệnh đi; piCho: từ lúc nào hỏi mà chủ phòng chưa trả lời (gói vị trí vẫn tới bằng đường nhanh nên heard không đủ để biết chiều gửi đi đã kẹt)
   // thu: đang tự nối lại { hello, code, den }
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
  function drop(ws, dut, em) { /* em: chủ phòng yếu chủ động chuyển trận sang máy khác, không báo gì cho người chơi */ // dut: đứt hẳn (chủ phòng đóng, hoặc đã mở ở tab khác), khỏi nối lại
    if (Net.ws !== ws) return; if (thu && !dut) return fail(''); const was = Net.on || !!thu && !thu.phong, phong = !was && !dut && Net.p2p && !hub && !!Net.room && { duoi: ws.duoi || '' }, code = Net.code, tiep = was && Net.p2p && dut !== 'thay' && ke && ke.L.length ? ke : null; mat = tiep && { ke: tiep, dong: dut === 'dong', em: !!em }; ke = null; thu = null; clear(); boSan(); if (Net.p2p && !hub && peer && peer.open) { san = peer; peer = null; } else if (em && sanChu) { san = sanChu; sanChu = null; } stopP2P(em ? 400 : 0); if (san) ws.close(); Net.on_.lost(was, code, tiep ? '' : dut, tiep && tiep.ten, phong, !!(tiep && em)); if (!thu) boSan();
  }
  // tự nối lại: thử liên tục trong một phút, mỗi lần cách nhau 2 giây. phong: đứt lúc ở phòng chờ (thường do chủ phòng hoặc mình chuyển sang ứng dụng khác, điện thoại ngắt mạng của trang) thì chờ ba phút
  const HAN = t => performance.now() + (t ? 180000 : 60000); Net.dangCho = () => !!(thu && thu.phong);
  Net.noiLai = (hello, code, phong) => { dong(); thu = { hello, code, phong, den: HAN(phong), tu: performance.now(), i: 0, ke: mat && mat.ke, dong: mat && mat.dong, em: mat && mat.em }; lan(thu); };
  Net.conThu = () => thu ? Math.max(0, Math.ceil((thu.den - performance.now()) / 1000)) : 0;
  function lan(t) { if (thu !== t) return; if (!Net.p2p) return Net.connect(t.hello); const K = t.ke; if (!K) return vao(t.hello, t.code, t.phong && t.i++ % 2 ? t.phong.duoi : '');
    if (t.em && cua && cua.d && cua.toi === K.toi) return lenChu(t); const v = K.toi ? K.L.indexOf(K.toi) : -1; if (v >= 0 && K.luu && (t.dong || t.chuMat) && performance.now() - t.tu > v * (t.dong ? 12000 : 18000)) { const kia = K.L.find(x => x !== K.toi); if (kia && !t.daDo && performance.now() - t.tu > (v ? 10000 : 14000)) { t.daDo = true; return vao(t.hello, t.code, '-' + kia); } return lenChu(t); } // chậm chân thì xem người kia đã lên thay chưa
    if (K.uu !== undefined && t.i % 2 === 0) { t.i++; return vao(t.hello, t.code, K.uu); } // tới lượt mình lên thay; người thứ hai chờ người thứ nhất 12 giây
    const kia = x => x === K.toi ? '' : '-' + x, a = kia(K.L[0]), b = kia(K.L[1] || K.L[0]); /* khỏi gọi chính mình */ vao(t.hello, t.code, (t.dong ? [a, a, a, a, b, a, a, b, a, ''] : ['', a, a, '', a, b, a, '', a, b])[t.i++ % 10]); }
  // san: máy mình còn giữ liên lạc với máy tìm phòng thì lần gọi kế dùng lại, khỏi xin mối mới (lúc đông có khi mất hơn 10 giây)
  let san = null, tim = 0; /* tim: máy tìm phòng mất bao lâu mới trả lời */ const boSan = () => { if (san) san.destroy(); san = null; };
  Net.quen = () => { cat('tst-dang', ''); cat('tst-ke', ''); };
  Net.roi = () => { Net.send({ t: 'leave' }); Net.khoa = taoKhoa(); cat('tst-dang', ''); thu = null; boSan(); dong(); }; // bấm rời trận: đổi khóa nên không vào lại trận đó được nữa
  function clear() { Net.ws = null; Net.room = null; Net.on = false; Net.code = ''; clearInterval(watch); }
  function dong() { const w = Net.ws; clear(); if (w) setTimeout(() => w.close(), 200); stopP2P(200); }
  Net.close = () => { thu = null; boSan(); dong(); };
  function luuKe() { cat('tst-ke', ke ? ke.L.join(',') : ''); }
  Net.vaoLai = (hello, code) => { const s = cat('tst-ke'), chu = s.startsWith(TRANG_CHU), L = (chu ? s.slice(4) : s).split(',').filter(x => /^[a-z0-9]{4,20}$/.test(x)); mat = L.length ? { ke: { L, toi: '', ten: '', luu: null }, dong: chu } : null; Net.noiLai(hello, code); mat = null; }; // tải lại trang giữa trận: biết sẵn mã các máy dự phòng nên tìm được trận dù chủ phòng đã đổi
  function take(text) { // chủ phòng có thể là người lạ: gói tin thật không bao giờ có các ký tự này nên hễ thấy là bỏ, chặn chèn mã vào trang
    if (typeof text !== 'string') return; if (text[0] === 'B') { try { takeB(GoiTin.tuChu(text)); } catch (e) { console.warn('Gói tin hỏng', e); } return; } if (/[<>\\]/.test(text)) return; heard = performance.now();
    try { msg(JSON.parse(text)); } catch (e) { console.warn('Gói tin hỏng', e); }
  }

  // ---- chủ phòng rời giữa trận ----
  const nenDuoc = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function', qua = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
  const TRANG_CHU = 'chu:'; let luuSo = 0, luuCuoi = null, hang = []; async function guiLuu(L, ds, d, xong) { /* xong(số bản): bản cuối trước khi chuyển trận, gửi liền một mạch */ // nén rồi cắt khúc 6 KB, nhỏ giọt cho khỏi chen gói vị trí. Đầu khúc: [số bản, khúc thứ, tổng số khúc, có nén]
    const H = hub; cat('tst-ke', ds.length ? TRANG_CHU + ds : ''); cat('tst-dang', ds.length ? Net.code : ''); if (xong) hang = []; else if (!L.length || hang.length > 40) return;
    let b = new TextEncoder().encode(JSON.stringify(d)); if (nenDuoc) b = await qua(b, new CompressionStream('deflate')); const n = Math.ceil(b.length / 6000), so = luuSo = luuSo + 1 & 255; if (xong) luuCuoi = { L: [b], nen: +nenDuoc, so }; if (n > 200 || hub !== H) return;
    for (let i = 0; i < n; i++) { const k = new Uint8Array(4 + Math.min(6000, b.length - i * 6000)); k.set([so, i, n, +nenDuoc]); k.set(b.subarray(i * 6000, (i + 1) * 6000), 4); for (const c of L) if (c.khuc) { if (xong) c.khuc(k.buffer); else hang.push([c, k.buffer]); } } if (xong) xong(so);
  }
  function nhoGiot(H) { hang = []; let n = 0; const het = every(() => { if (hub !== H) return het(); if (++n % 6 || !hang.length) return; const [c, b] = hang.shift(); if (c.queued() < 60000) c.khuc(b); }); }
  let gom = null; function nhanLuu(b) { const k = new Uint8Array(b); if (k.length < 5 || !ke) return; heard = performance.now(); if (!gom || gom.so !== k[0]) gom = { so: k[0], L: [], n: 0 }; if (!gom.L[k[1]]) { gom.L[k[1]] = k.subarray(4); gom.n++; } if (gom.n === k[2]) { ke.luu = { L: gom.L, nen: k[3], so: k[0] }; gom = null; } }
  const moLuu = async ({ L, nen }) => { let b = new Uint8Array(await new Blob(L).arrayBuffer()); if (nen) b = await qua(b, new DecompressionStream('deflate')); return JSON.parse(new TextDecoder().decode(b)); };
  async function lenChu(t) {
    let d = t.em && cua && cua.toi === t.ke.toi && cua.d; if (!d) try { d = await moLuu(t.ke.luu); } catch (e) { console.warn('Bản lưu trận hỏng', e); t.ke.toi = ''; return lan(t); }
    if (thu !== t) return; boSan(); dong(); const my = turn; try { await loadLib(); } catch (e) { return my === turn && fail(WHY.network); } if (my !== turn || thu !== t) return;
    const H = moHub(t.code); H.keCu = t.ke.L; try { H.phucHoi(d); } catch (e) { console.warn('Bản lưu trận hỏng', e); t.ke.toi = ''; dong(); return lan(t); } Net.hello = t.hello; Net.send(t.hello); dangKy('-' + t.ke.toi, my); dangKy('', my); if (!t.em) Net.on_.lenChu(); // mã phòng cũ vẫn dùng được khi máy tìm phòng nhả ra
  }
  function dangKy(duoi, my) { // mở cửa cho người khác nối vào bằng mã phòng + đuôi; mã đang bị giữ thì thử lại
    if (my !== turn || !hub) return; const c = cua && duoi === '-' + cua.toi && cua.P.open ? cua : null; if (!c) dongCua(); cua = null; const P = c ? c.P : new Peer(PRE + Net.code + duoi, CAU_HINH); phu.add(P); let mo = !!c; P.on('open', () => { mo = true; }); if (!c) P.on('connection', khach);
    const lai = setInterval(() => { if (my !== turn || P.destroyed) return clearInterval(lai); if (mo && P.disconnected) P.reconnect(); }, 3000); P.on('error', e => { if (my !== turn || mo && e.type !== 'unavailable-id') return; clearInterval(lai); phu.delete(P); P.destroy(); setTimeout(dangKy, 4000, duoi, my); });
  }
  // chuyển trận sang máy khỏe hơn. cua: cửa mở sẵn ở máy sắp nhận trận { toi, P, d: bản lưu đã mở }; sanChu: mối với máy tìm phòng mà chủ cũ giữ sẵn để sang ngay
  let cua = null, sanChu = null; function dongCua() { if (cua) cua.P.destroy(); cua = null; }
  function moCua(k) {
    dongCua(); if (!ke || !k || ke.toi !== k || !window.Peer) return Net.send({ t: 'san', ok: 0 }); const c = cua = { toi: k, P: new Peer(PRE + Net.code + '-' + k, CAU_HINH), d: null };
    c.P.on('open', () => { if (cua === c) Net.send({ t: 'san', ok: 1 }); }); c.P.on('connection', x => hub ? khach(x) : x.close()); c.P.on('error', () => { if (cua === c && !c.P.open) { dongCua(); Net.send({ t: 'san', ok: 0 }); } }); setTimeout(() => { if (cua === c) dongCua(); }, 45000);
  }
  async function chot(so) { const c = cua; let ok = 0; try { if (c && ke && ke.luu && ke.luu.so === so) { c.d = await moLuu(ke.luu); ok = +!!c.d.em; } } catch (e) { console.warn('Bản lưu trận hỏng', e); } if (!ok && c) c.d = null; Net.send({ t: 'chot', so, ok }); }
  const chuyenDi = H => ({
    chuan() { if (sanChu && !sanChu.destroyed && sanChu.open) return; if (sanChu) sanChu.destroy(); const P = sanChu = new Peer(maMay(), CAU_HINH); P.on('error', () => { if (!P.open) { P.destroy(); if (sanChu === P) sanChu = null; } }); }, san: () => !!(sanChu && sanChu.open),
    giao(c, L, ten) { if (hub !== H()) return; for (const x of new Set([c, ...hub.clients])) if (!x.chu) x.tx('{"t":"dong","em":1}'); ke = { L: L.slice(), toi: '', ten, luu: luuCuoi }; drop(Net.ws, 'dong', true); },
  });
  // đo sức máy một lần, chia nhỏ cho khỏi giật: mili giây cho một lượt tính cố định, lấy lượt nhanh nhất
  function doSuc(n = 0) {
    if (document.hidden || Net.on) return setTimeout(doSuc, 3000, n); const L = Array.from({ length: 260 }, (_, i) => ({ x: i * 37 % 911, y: i * 53 % 877, vx: 1, vy: 1, hp: 9 })), t = performance.now();
    for (let v = 0; v < 8; v++) for (const a of L) { let g = 1e9, o = null; for (const b of L) if (a !== b) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < g) { g = d; o = b; } } a.x += (o.x - a.x) * 0.01 + a.vx; a.y += (o.y - a.y) * 0.01 + a.vy; }
    const d = Math.max(0.1, performance.now() - t); doTot = Math.min(doTot, d); if (n < 9) setTimeout(doSuc, 70, n + 1); else Net.suc = Math.round(doTot * 100) / 100;
  }
  let doTot = 1e9, khung = 16, khungLuc = 0; if (Net.p2p) setTimeout(doSuc, 2000);
  const maMay = () => 'tqs-' + Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
  // hai nửa phòng lạc nhau (chủ phòng ngủ rồi dậy, mất mạng rồi có lại, hoặc máy lên thay chỉ tại mạng của nó hỏng): nửa đang thiếu người dò nửa kia,
  // bên ít người hơn (bằng nhau thì bên có đồng hồ trận chậm hơn) bỏ trận của mình, sang nhập với bên kia
  const the = H => { const R = [...H.rooms.values()][0]; return R && R.S && R.S.mode !== 'win' && R.S.mode !== 'dead' ? { t: 'the', n: R.members.length, T: Math.round(R.S.t) } : { t: 'the', n: 0, T: 0 }; };
  function canhChu(H) {
    let truoc = performance.now(), con = 0, luc = 0, thieu = 0, kin = 0, cam = 0; const nghe = new WeakSet(); const h = setInterval(() => {
      if (hub !== H) return clearInterval(h); const n = performance.now(), ngu = n - truoc > 5000; truoc = n; const R = [...H.rooms.values()][0]; if (!R || !R.S || R.cho || Net.p2p === false) return;
      if (ngu || R.vang.size > thieu) con = 10; thieu = R.vang.size; if (!ngu && !con && !thieu) return; if (n - luc < (con ? 2500 : 15000)) return;
      const cua = [peer, ...phu].filter(p => p && p.open), nha = new Set(cua.map(p => p.id)), P = cua[0]; if (!P) { if (++kin % 8 === 4) { const Q = new Peer(CAU_HINH); phu.add(Q); Q.on('error', () => { phu.delete(Q); Q.destroy(); }); } return; } kin = 0; if (con) con--; luc = n; if (!nghe.has(P)) { nghe.add(P); P.on('error', e => { if (e.type === 'peer-unavailable') cam = 0; }); } if (++cam > 5) { cam = 0; P.disconnect(); setTimeout(() => { if (hub === H && P.disconnected && !P.destroyed) P.reconnect(); }, 300); return; } /* gọi mãi không ai đáp lấy một lời: mối với máy tìm phòng đã chết mà không báo, nối lại */ // mã phòng đã bị máy lên thay giữ mất: mở một cửa tạm để đi tìm
      for (const d of new Set(['', ...(H.keCu || []).map(x => '-' + x), ...(R.keTung || []).map(x => '-' + x)])) { const id = PRE + Net.code + d; if (nha.has(id)) continue;
        const c = P.connect(id, { reliable: true, serialization: 'raw' }); if (!c) continue; setTimeout(() => c.close(), 10000); c.on('open', () => { cam = 0; c.send('{"t":"hoi"}'); });
        c.on('data', x => { let m; try { m = JSON.parse(x); } catch (e) { return; } if (!m || m.t !== 'the' || hub !== H) return; const ta = the(H); if (!(m.n > ta.n || (m.n === ta.n && m.n > 0 && m.T > ta.T + 1))) { if (m.n > 0 && d && !H.keCu && c.open) c.send(JSON.stringify({ t: 'sang', k: d.slice(1), n: ta.n, T: ta.T })); setTimeout(() => c.close(), 1000); return; } c.close(); ke = { L: [...new Set([d.slice(1), ...(H.keCu || []), ...(R.keL || [])])].filter(Boolean).slice(0, 2), uu: d, toi: '', ten: '', luu: null }; if (!ke.L.length) ke.L = ['0000']; drop(Net.ws); }); }
    }, 1000);
  }
  // máy lên thay giữ mất mã phòng nên chủ cũ không đăng ký lại được, chỉ chủ cũ tìm được sang đây. Chủ cũ hơn thì trả mã phòng rồi sang nhập với họ. k: mã máy lên thay, chỉ người trong phòng biết
  function nhuong(H, m) {
    const ta = the(H); if (hub !== H || !H.keCu || !H.keCu.includes(m.k) || !ta.n || !Number.isFinite(m.n) || !Number.isFinite(m.T) || m.n < ta.n || (m.n === ta.n && m.T < ta.T - 1)) return;
    ke = { L: ['0000'], uu: '', toi: '0000', ten: '', luu: null }; drop(Net.ws);
  }
  function takeB(b) { heard = performance.now(); try { snap(GoiTin.mo(b)); } catch (e) { console.warn('Gói tin hỏng', e); } }
  // đường nhanh cho gói vị trí: kênh thứ hai trên cùng kết nối, không giữ thứ tự và không gửi lại gói rớt. Hai bên cùng mở sẵn với một số hiệu nên khỏi thương lượng; không mở được thì gói đi đường chắc chắn
  function kenhNhanh(c, nhan, chu) { // nhan: gói vị trí (nhị phân), chu: lệnh đi của máy khách (chữ)
    try { const k = c.peerConnection.createDataChannel('nhanh', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }); k.binaryType = 'arraybuffer'; k.onerror = () => {}; k.onmessage = e => { if (e.data instanceof ArrayBuffer) { if (nhan) nhan(e.data); } else if (chu) chu(e.data); }; return k; } catch (e) { return null; } }

  // ---- nối thẳng: chủ phòng chạy room.js ngay trong trình duyệt, người khác nối vào bằng mã phòng ----
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = 'tam-quoc-survivors-', MAX_GUEST = 11; let phu = new Set(), peer = null, hub = null, turn = 0, heard = 0, watch = 0, lib = null;
  // máy dò địa chỉ (stun) và máy trung chuyển (turn, dùng khi hai mạng không nối thẳng được). Hai máy turn có sẵn trong PeerJS đã ngừng (26/12/2026) nên khai lại ở đây; có tài khoản turn thì thêm { urls, username, credential } vào TRUNG_CHUYEN
  const TRUNG_CHUYEN = [], CAU_HINH = { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, ...TRUNG_CHUYEN], sdpSemantics: 'unified-plan' } };
  Net.cleanCode = t => String(t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const loadLib = () => lib = lib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'thu-vien/peerjs-1.5.5.min.js'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(); }; document.head.append(s); });
  function stopP2P(cho) { // cho: chờ bấy nhiêu mili giây cho tin cuối kịp đi
    turn++; clearInterval(watch); if (hub) { const L = [...hub.clients]; hub.end(); hub = null; for (const c of L) c.tx('{"t":"dong"}'); } { const Q = phu; phu = new Set(); const f = () => Q.forEach(p => p.destroy()); if (cho) setTimeout(f, cho); else f(); } if (peer) { const P = peer; peer = null; if (cho) setTimeout(() => P.destroy(), cho); else P.destroy(); }
  }
  function every(f) { // nhịp chạy trong Worker để trận không bị chậm khi chủ phòng chuyển sang tab khác
    let w; try { const u = URL.createObjectURL(new Blob(['let b=0;onmessage=()=>{b=0};setInterval(()=>{if(!b){b=1;postMessage(0)}},1000/60)'])); w = new Worker(u); URL.revokeObjectURL(u); w.onmessage = () => { try { f(); } finally { w.postMessage(0); } }; /* làm xong nhịp này mới nhận nhịp sau: máy yếu mà để dồn hàng thì nghẽn cứng cả trang */ return () => w.terminate(); } catch (e) { const t = setInterval(f, 1000 / 60); return () => clearInterval(t); }
  }
  function fail(m, dut) { // dut: thử nữa cũng vô ích
    dong(); if (!thu) { boSan(); return Net.on_.err(m); } const t = thu; if (!dut && performance.now() < t.den) return setTimeout(lan, t.ke ? 800 : 2000, t); thu = null; boSan(); Net.on_.hetNoi(m, t.code, dut, t.phong);
  }
  const WHY = { network: 'Không nối được máy chủ tìm phòng. Kiểm tra mạng rồi thử lại.', 'peer-unavailable': 'Không có phòng này. Xem lại mã, hoặc phòng đã đóng.', 'browser-incompatible': 'Trình duyệt này không hỗ trợ nối thẳng.' };
  function moHub(code) { // phòng chạy trong trình duyệt này, mình là người chơi đầu tiên
    hub = Rooms({ every, maxQueue: 60000, luu: guiLuu, doi: chuyenDi(() => H) }); const H = hub; Net.code = code;
    const ws = Net.ws = { readyState: 1, close() {} }, me = H.open({ chu: true, nhanh: { san: () => true, cho: () => 0, gui: b => queueMicrotask(() => { if (Net.ws === ws) takeB(b); }) }, tx: s => queueMicrotask(() => { if (Net.ws === ws) take(s); }), queued: () => 0, kill() {} });
    ws.send = s => queueMicrotask(() => { if (hub === H) H.say(me, s); }); canhChu(H); nhoGiot(H); return H;
  }
  function khach(c) { // có máy nối vào phòng
    const H = hub; if (!H || H.clients.size > MAX_GUEST) return c.close(); let u = null;
    c.on('open', () => { const k = kenhNhanh(c, null, d => { if (u && u.name && hub === H && typeof d === 'string' && d.length < 200 && d.startsWith('{"t":"in"')) H.say(u, d); }); u = H.open({ ma: String(c.peer), nhanh: k && { san: () => k.readyState === 'open' && !!u && u.nghe, cho: () => k.bufferedAmount, gui: b => { try { k.send(b); } catch (e) { /* kênh vừa đóng */ } } }, tx: s => { if (c.open) c.send(s); }, khuc: b => { if (c.open) c.send(b); }, queued: () => c.dataChannel ? c.dataChannel.bufferedAmount : 0, kill: () => c.close() }); });
    c.on('data', d => { if (!u || typeof d !== 'string' || d.length > 2048 || hub !== H) return; if (d === '{"t":"hoi"}') { c.send(JSON.stringify(the(H))); return; } if (!u.name && d.startsWith('{"t":"sang"')) { let m = null; try { m = JSON.parse(d); } catch (e) { return; } return nhuong(H, m); } H.say(u, d); if (u.name && !u.room && !u.tried) { u.tried = true; const R = [...H.rooms.keys()][0]; H.say(u, JSON.stringify({ t: 'join', id: R })); if (!u.room) setTimeout(() => c.close(), 1500); } });
    c.on('close', () => { if (u) H.shut(u); u = null; }); c.on('error', () => c.close());
  }
  Net.host = async (hello, diff, tries = 0) => {
    Net.close(); const my = turn; try { await loadLib(); } catch (e) { return my === turn && fail(WHY.network); } if (my !== turn) return;
    const code = Array.from(crypto.getRandomValues(new Uint32Array(6)), v => ABC[v % ABC.length]).join(''), P = peer = new Peer(PRE + code, CAU_HINH);
    const slow = setTimeout(() => { if (my === turn && !Net.ws) fail(WHY.network); }, 15000);
    P.on('open', () => {
      if (my !== turn || Net.ws) return; clearTimeout(slow); moHub(code); Net.send(hello); Net.send({ t: 'new', diff });
    });
    P.on('connection', khach);
    const lai = setInterval(() => { if (peer !== P || P.destroyed) clearInterval(lai); else if (P.disconnected && Net.ws) P.reconnect(); }, 3000); // rớt máy chủ tìm phòng: trận vẫn chạy, chỉ nối lại để người mới và người bị rớt vào được
    P.on('error', e => { if (my !== turn || Net.ws) return; clearTimeout(slow); if (e.type === 'unavailable-id' && tries < 3) Net.host(hello, diff, tries + 1); else fail(WHY[e.type] || WHY.network); });
  };
  // thử nối trước tới máy dự phòng, báo chủ phòng biết: máy mà nhiều người không nối tới được thì không chọn làm máy lên thay
  let daThu = new Map(); function thuTruoc(L) {
    const P = peer, my = turn; if (!P || !P.open) return; for (const ma of L.slice(0, 2)) { if (typeof ma !== 'string' || !/^[\w-]{8,64}$/.test(ma) || daThu.has(ma)) continue; daThu.set(ma, 1); let xong = false;
      const c = P.connect(ma, { reliable: true, serialization: 'raw' }), bao = ok => { if (xong) return; xong = true; if (my === turn) Net.send({ t: 'toi', ma, ok }); if (c) c.close(); }; if (!c) continue; c.on('open', () => bao(1)); setTimeout(bao, 9000, 0); }
  }
  Net.join = (hello, code) => { thu = null; return vao(hello, code); };
  async function vao(hello, code, duoi = '', lanVao = 0) { // duoi: đuôi mã máy lên thay chủ phòng; lanVao: bấm vào phòng mà lời gọi bị rớt thì tự gọi lại, tối đa ba lần
    const cu = san; san = null; dong(); const my = turn; try { await loadLib(); } catch (e) { return my === turn && fail(WHY.network); } if (my !== turn) return cu && cu.destroy();
    const dungLai = cu && cu.open && !cu.destroyed; if (dungLai) cu.removeAllListeners(); else if (cu) cu.destroy(); const P = peer = dungLai ? cu : new Peer(maMay(), CAU_HINH), bd = performance.now(); if (!dungLai) tim = 0; let in_ = false, mo = false; /* tự đặt mã máy: bớt một lượt hỏi máy tìm phòng */ daThu = new Map(); P.on('connection', c => setTimeout(() => c.close(), 12000)); 
    // hết giờ một lần có thể chỉ do mạng chậm hay rớt tin: hai lần gọi chủ phòng đều im mới coi là chủ đã mất, kẻo hai máy cùng làm chủ
    let slow = 0; const hen = ms => { clearTimeout(slow); slow = setTimeout(quaGio, ms); }, quaGio = () => { if (my === turn && !in_ && !thu && lanVao < 2) return vao(hello, code, duoi, lanVao + 1); if (my === turn && !in_ && thu && mo && !duoi && (thu.im = (thu.im | 0) + 1) > 1) thu.chuMat = true; if (my === turn && !in_) fail((thu ? 'Hai máy chưa nối được với nhau, thường do mạng một bên chặn.' : 'Chưa vào được phòng ' + code + '. Xem lại mã phòng trước. Nếu mã đúng thì thường do mạng một bên chặn.') + ' Thử cho một bên đổi sang 4G hoặc wifi phát từ điện thoại, rồi bấm Vào phòng lại. Chủ phòng nhớ để mở trang trò chơi.'); }; hen(thu ? 12000 : 15000);
    const goi = () => {
      mo = true; if (my !== turn || in_ || Net.ws) return; tim = Math.max(tim, performance.now() - bd); hen(Math.min(20000, Math.max(!thu ? 8000 : !thu.ke ? 10000 : thu.im ? 3500 : 5000, 2500 + 5 * tim))); /* máy tìm phòng trả lời chậm bao nhiêu thì chờ thêm bấy nhiêu */ const c = P.connect(PRE + code + duoi, { reliable: true, serialization: 'raw' }), ws = { duoi, readyState: 0, send: s => { if (c.open) c.send(s); }, close: () => c.close() };
      c.on('open', () => { if (my !== turn) return; in_ = true; clearTimeout(slow); ws.readyState = 1; Net.ws = ws; Net.code = code; const k = ws.nhanh = kenhNhanh(c, b => { if (Net.ws === ws) takeB(b); }); piCho = 0; if (k) { const bao = () => { if (Net.ws === ws) Net.send({ t: 'nghe' }); }; if (k.readyState === 'open') setTimeout(bao); else k.onopen = bao; } Net.send(hello); clearInterval(watch); watch = setInterval(() => { if (!Net.on || document.hidden) return; const n = performance.now(); if (n - heard > 7000 || piCho && n - piCho > 9000) drop(ws); }, 1000); });
      c.on('data', d => { if (Net.ws === ws) d instanceof ArrayBuffer ? nhanLuu(d) : take(d); }); c.on('close', () => { if (my === turn) drop(ws); });
    };
    P.on('error', e => { if (my !== turn || in_) return; clearTimeout(slow); if (e.type === 'peer-unavailable') { if (thu && P.open) { san = P; peer = null; } } else if (!thu && lanVao < 2 && e.type !== 'browser-incompatible') return setTimeout(() => { if (my === turn) vao(hello, code, duoi, lanVao + 1); }, 1500); if (thu && !duoi && e.type === 'peer-unavailable' && (thu.im = (thu.im | 0) + 1) > 1) thu.chuMat = true; /* chủ phòng còn sống nhưng vừa rớt khỏi máy tìm phòng cũng báo thế này, vài giây sau là có lại */ fail(WHY[e.type] || WHY.network); });
    if (P.open) goi(); else P.on('open', goi);
  }
  // điện thoại chuyển sang ứng dụng khác thì trang bị đóng băng, đường nối có thể chết mà không báo. Mở lại trang thì kiểm tra ngay
  let anLuc = 0; document.addEventListener('visibilitychange', () => {
    const n = performance.now(); if (document.hidden) { anLuc = n; return; } const lau = n - anLuc; heard = Math.max(heard, n - 4000); piCho = 0; // cho 3 giây để gói tin dồn lại kịp tới, khỏi nối lại oan
    if (thu) thu.den = Math.max(thu.den, HAN(thu.phong)); else Net.on_.thuc(); if (!Net.p2p) return;
    if (hub) { if (lau > 8000) for (const P of [peer, ...phu]) if (P && P.open) { P.disconnect(); P.reconnect(); } return; } // chủ phòng: đăng ký lại mã phòng để người bị rớt vào được
    const ws = Net.ws; if (Net.on || !ws || !Net.room || lau < 3000) return; const h = heard; Net.on_.chao(); setTimeout(() => { if (Net.ws === ws && !Net.on && heard === h) drop(ws); }, 4000);
  });
  addEventListener('pagehide', () => { boSan(); dongCua(); if (sanChu) sanChu.destroy(); stopP2P(); }); // đóng trang thì báo ngay cho người còn lại

  function msg(m) {
    if (m.t === 'rooms') { if (Net.p2p) return; thu = null; Net.rooms = m.rooms; Net.room = null; Net.on_.lobby(); }
    else if (m.t === 'e') { if (Net.on && Array.isArray(m.ev)) Net.S.events.push(...m.ev); }
    else if (m.t === 'm') { if (Net.on && m.v === Net.S.van) doMac(Net.S.p, m.me); }
    else if (m.t === 'po') { piCho = 0; const r = performance.now() - m.v; if (r >= 0 && r < 60000) Net.tre = Net.tre ? Net.tre + (r - Net.tre) * 0.35 : r; Net.pings = Array.isArray(m.L) ? m.L.map(v => Math.max(-1, Math.min(9999, Math.round(Number(v)) || 0))) : []; if (Net.S && Net.pings[Net.S.p.id] > 0) Net.pings[Net.S.p.id] = Math.max(1, Math.round(Net.tre)); }
    else if (m.t === 'room') { if (m.pb !== GoiTin.PB) return fail('Chủ phòng đang mở bản cũ của trò chơi. Nhờ chủ phòng tải lại trang rồi tạo phòng mới.', true); Net.room = m; if (!m.playing || !m.dang) { const p = Net.dangCho(); thu = null; Net.on_.lobby(); if (p) Net.on_.chao(); } }
    else if (m.t === 'dong') { if (hub === null) drop(Net.ws, 'dong', !!m.em); }
    else if (m.t === 'em') { if (Net.on) { Net.dung = !!m.d; snapLuc = performance.now(); } }
    else if (m.t === 'san') { if (m.huy) dongCua(); else moCua(String(m.k)); }
    else if (m.t === 'chot') chot(m.so);
    else if (m.t === 'thay') drop(Net.ws, 'thay');
    else if (m.t === 'lai') Net.on_.lai(m.name);
    else if (m.t === 'go') { Net.names = m.names; Net.chars = m.chars; Net.ngua = m.ngua || []; Net.than = Array.isArray(m.than) ? m.than : []; Net.bo = Array.isArray(m.bo) ? m.bo : []; Net.diff = m.diff; }
    else if (m.t === 'you') { Net.tre = 0; Net.pings = []; const em = !!(thu && thu.em), cu = Net.S; Net.S = make(m.id, Net.names.length); if (em && cu) giuHinh(cu, Net.S); docCS(m); Net.S.tu = Math.max(0, Number(m.tu) || 0); Net.S.daQN = !!m.dq; Net.S.van = m.van; Net.S.lan = 0; Net.on = true; Net.dung = false; snapLuc = performance.now(); ke = em && !hub ? thu.ke : null; /* máy mới chưa kịp gửi bản lưu mà mất thì còn đường cũ */ thu = mat = null; sent = ''; cat('tst-dang', Net.code); Net.on_.go(Net.S, m.qn, m.lai, em); }
    else if (m.t === 'lv') { const S = Net.S; if (!S) return; S.lan = m.n | 0; doMac(S.p, m.w); S.p.level = m.level; S.p.choices = m.ch; S.p.box = m.box; S.p.rerolls = m.rr; Net.on_.cards(m); }
    else if (m.t === 'ke') { if (Net.on && Array.isArray(m.L)) ke = { L: m.L.map(String).filter(x => /^[a-z0-9]{4,20}$/.test(x)).slice(0, 2), toi: String(m.toi || ''), ten: String(m.ten || ''), luu: ke && m.toi ? ke.luu : null /* bản lưu cũ vẫn dùng được tới khi có bản mới */ }; luuKe(); if (ke && Net.on && Array.isArray(m.P)) thuTruoc(m.P); }
    else if (m.t === 'dung') { Net.dung = !!m.ai; snapLuc = performance.now(); if (Net.on) Net.on_.dung(m); }
    else if (m.t === 'end') { if (!Net.on) return; Net.on = false; ke = null; cat('tst-dang', ''); cat('tst-ke', ''); Net.on_.end(m); }
    else if (m.t === 'st') { if (Net.on) docCS(m); }
    else if (m.t === 'them') { const i = m.id | 0, S = Net.S; if (!Net.on || i < 0 || i > 9 || i > S.players.length || i === S.p.id) return; Net.names[i] = String(m.name); Net.chars[i] = m.char; Net.ngua[i] = m.ngua; (Net.than = Net.than || [])[i] = m.than; (Net.bo = Net.bo || [])[i] = m.bo; S.players[i] = nguoi(i); S.players[i].moi = true; Net.on_.them(Net.names[i]); }
    else if (m.t === 'than') { const q = Net.S && Net.S.players[m.id | 0]; if (Net.on && q && KyDuyen.isThan(m.k)) { q.than = m.k; if (Net.than) Net.than[q.id] = m.k; } }
    else if (m.t === 'bye') Net.on_.bye(m.name, m.rot);
    else if (m.t === 'err') { if (Net.p2p && !Net.room) fail(m.m, true); else Net.on_.err(m.m); }
  }
  function docCS(m) { Net.S.p.pace = Math.max(0.5, Math.min(2.5, Number(m.pace) || 1)); { const p = Net.S.p, st = m.st || {}, B = p.B = Object.assign({}, p.B), so = (v, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(-1e4, Math.min(1e4, v)) : d; }; for (const k in st.B) if (/^[a-z]+$/.test(k) && !['name', 'side', 'buff', 'desc', 'w'].includes(k)) B[k] = so(st.B[k], 0); p.greed = so(st.greed, 1); p.loot = so(st.loot, 1); } }
  function doMac(p, m) { // đồ và điểm tiềm năng của mình
    p.weapons = m.w; p.passives = m.ps; p.o = Math.max(0, Math.min(99, m.o | 0)); p.power = Number(m.pw) || 1; p.revived = m.rv | 0; for (const k in Sim.CHISO) p.tn[k] = Math.max(0, Math.floor(Number(m.tn && m.tn[k])) || 0); p.tuChon = Object.hasOwn(Sim.CHISO, m.tc) ? m.tc : '';
  }
  const nguoi = i => { const p = { id: i, char: Sim.isChar(Net.chars[i]) ? Net.chars[i] : 'quanvu', ngua: Sim.isNgua(Net.ngua[i]) ? Net.ngua[i] : '', than: KyDuyen.isThan(Net.than && Net.than[i]) ? Net.than[i] : '', bo: ((Net.bo && Net.bo[i]) | 0) & 1, m10: Math.min(4, ((Net.bo && Net.bo[i]) | 0) >> 1), /* gộp hai cờ vào một số */ vot: 0, box: 0, x: 0, y: 0, r: 15, hp: 100, maxHp: 100, fx: 1, inv: 0, dead: false, gone: false, rev: 0, moving: false, pace: 1, level: 1, xp: 0, next: 7, weapons: {}, passives: {}, tn: { suc: 0, noi: 0, than: 0, sinh: 0 }, tuChon: '', power: 1, greed: 1, loot: 1, revived: 0, choices: [], rerolls: 0 }; p.B = Sim.CHARS[p.char]; return p; };
  function giuHinh(cu, S) { for (const k of ['t', 'enemies', 'gems', 'vung', 'boss', 'bosses', 'lord', 'bossSpawned', 'kills', 'gold', 'spawnR', 'M']) S[k] = cu[k]; S.players.forEach((p, i) => { const q = cu.players[i]; if (q) for (const k of ['x', 'y', 'hp', 'maxHp', 'fx', 'dead', 'gone', 'level', 'xp', 'next', 'weapons', 'passives', 'o', 'tn', 'power']) p[k] = q[k]; }); } // đổi chủ phòng: giữ cảnh đang thấy cho khỏi chớp trống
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
    const S = Net.S; if (!S || !Net.on || m.v !== S.van || (S.stt !== undefined && (m.q - S.stt & 65535) > 32767)) return; S.stt = m.q; snapLuc = performance.now(); nhip(); // gói của trận trước, hoặc tới trễ hơn gói đã nhận, thì bỏ
    S.mode = m.m; S.kills = m.k; S.bosses = m.bs; if (CHU[m.lo]) S.lord = CHU[m.lo]; S.gold = m.g; if (Math.abs(S.t - m.T) > 0.15) S.t = m.T;
    m.P.forEach((a, i) => {
      const p = S.players[i]; if (!p) return; if (!a) { p.gone = true; return; } p.gone = false;
      [p.tx_, p.ty_, p.hp, p.maxHp] = a; p.inv = a[6]; const nga = p.dead; p.dead = !!a[7]; p.rev = a[8]; p.chon = !!a[9]; p.hm = !!a[10]; p.vuong = a[11] ? 0.1 : 0; /* đang vướng lưới */
      if (p !== S.p || S.fresh || p.dead) { p.fx = p === S.p && !S.fresh ? p.fx : a[4]; p.moving = !!a[5]; aim(p, S.fresh || p.moi); p.moi = false; } if (p === S.p) doi(S, S.fresh || p.dead || nga);
    });
    S.fresh = false; [S.p.level, S.p.xp, S.p.next] = m.L;
    S.enemies = merge(S, 'E', m.E, (e, a) => { e.type = TYPES[a[1]]; e.tinh = a[7] >= 0; e.r = Sim.ENEMIES[e.type].r * (e.tinh ? Sim.TO : 1); if (e.tinh) { e.hp = a[7]; e.maxHp = 100; } e.tx_ = a[2]; e.ty_ = a[3]; const b = a[4]; e.st = b & 3; e.flash = b & 4 ? 0.1 : 0; e.stun = b & 8 ? 0.1 : 0; e.slow = b & 16; e.burn = b & 32; e.no = !!(b & 64); e.tang = b >> 7 & 7; e.hh = HH[(b >> 10) - 1] || ''; e.ax = a[5]; e.ay = a[6]; });
    S.shots = merge(S, 'S', m.S, (s, a) => {
      s.k = NAMES[a[1]]; [s.tx_, s.ty_, s.r] = a.slice(2, 5); s.evo = a[5] & 4 ? 2 : a[5] & 1; s.small = !!(a[5] & 2); s.o = a[6];
      s.life = a[7]; s.vx = a[8]; s.vy = a[9];
    });
    S.vung = m.V.map(([x, y, r, t, T, q, kieu, a, d, trong, goc]) => ({ x, y, r, t, T, q: q | 0, kieu: kieu | 0, a: a || 0, d: d || 0, trong: trong || 0, goc: goc || 0 }));
    S.eshots = merge(S, 'H', m.H, (s, a) => { if (s.tx_ !== undefined) { s.vx = a[1] - s.tx_; s.vy = a[2] - s.ty_; } s.tx_ = a[1]; s.ty_ = a[2]; s.r = 8; s.tr = a[3]; s.a = a[4]; });
    S.gems = merge(S, 'G', m.G, (g, a) => { g.tx_ = a[1]; g.ty_ = a[2]; g.nam = a[3] === -200; g.box = !g.nam && a[3] < -100 ? Math.min(3, -100 - a[3]) : 0; g.heal = a[3] === -1; g.coin = a[3] < -1 && !g.box && !g.nam ? -1 - a[3] : 0; g.v = Math.max(0, a[3]); });
    if (m.B) { S.bossSpawned = true; S.boss = { hp: m.B[0], maxHp: m.B[1], dead: false }; } else if (S.boss) S.boss.dead = true;
    for (const [x, y, v, crit] of m.hit) S.events.push({ k: 'hit', x, y, v, crit: !!crit }); for (const [x, y, t] of m.die) S.events.push({ k: 'die', x, y, type: TYPES[t] || 'tot' }); if (m.vo) S.events.push({ k: 'volley' }); if (m.gm) S.events.push({ k: 'gem', p: S.p.id });
    if (!m.c || !Net.on_.thieuThe()) treAt = 0; else if (!treAt) treAt = snapLuc; else if (snapLuc - treAt > 1200) { treAt = snapLuc; Net.send({ t: 'xin' }); } // chủ phòng đang chờ mình chọn thẻ (tướng bị giữ chân) mà máy mình không có bảng thẻ: xin phát lại
    if (!m.c && m.n === S.lan) Net.on_.resume(); // so lượt phát thẻ: gói cũ đi đường nhanh không được đóng thẻ vừa phát
  }
  // độ trễ hiển thị tự chỉnh theo nhịp gói tin thật: mạng đều thì sát, mạng chập chờn thì nới ra cho khỏi giật
  let snapLuc = 0; const screenSang = () => !document.hidden && Net.S && Net.S.mode === 'play' && !Net.dung;
  let toi = 0, tb = 0.048, lech = 0.01; const nhip = () => { const t = performance.now(), d = (t - toi) / 1000; toi = t; if (d > 0.5) return; lech += (Math.abs(d - tb) - lech) * 0.08; tb += (d - tb) * 0.08; LAG = Math.max(0.05, Math.min(0.22, tb + lech * 1.6 + 0.006)); };
  // vị trí mình do máy mình đoán trước. Chủ phòng báo về thì so với chỗ mình đã đứng lúc đó (trước một vòng mạng), lệch bao nhiêu mới kéo bấy nhiêu
  function doi(S, lai) {
    const p = S.p, D = S.doan = S.doan || { L: [], cx: 0, cy: 0, ex: 0, ey: 0 }; if (lai) { D.L.length = 0; D.ex = D.ey = 0; return; }
    const luc = performance.now() - (Net.tre || 0) - 20; while (D.L.length > 1 && D.L[1][0] <= luc) D.L.shift(); const a = D.L[0]; if (!a) { D.ex = p.tx_ - p.x; D.ey = p.ty_ - p.y; return; } D.ex = p.tx_ - a[1] - D.cx; D.ey = p.ty_ - a[2] - D.cy;
  }
  Net.step = (dt, x, y) => { // mỗi khung hình: gửi phím, đoán trước vị trí mình, trượt các vật còn lại
    const S = Net.S, p = S.p, now = performance.now(), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const key = x.toFixed(2) + ',' + y.toFixed(2); const k = Net.ws && Net.ws.nhanh, nhanh = !!k && k.readyState === 'open' && k.bufferedAmount < 4000, doi_ = key !== sent, dung_ = doi_ && (l < 0.1 || sent === '0.00,0.00' || !sent); // lệnh đi: mỗi 33 ms là nhiều nhất, riêng bắt đầu đi và dừng lại thì gửi ngay
    if (dung_ || doi_ && now - sentAt > 33 || now - sentAt > (nhanh ? 100 : 500)) { // đường nhanh có thể rớt gói nên gửi lại đều; đường chắc chắn vẫn gửi kèm, thưa hơn, để gói rớt không làm tướng đứng yên mà cũng không dồn ứ
      sent = key; sentAt = now; const o = { t: 'in', x: +x.toFixed(2), y: +y.toFixed(2), s: soIn = soIn + 1 & 65535 }; if (nhanh) try { k.send(JSON.stringify(o)); } catch (e) { /* kênh vừa đóng */ }
      if (!nhanh || dung_ || key !== chacKey && now - chacAt > 150 || now - chacAt > 500) { chacAt = now; chacKey = key; Net.send(o); }
    }
    if (snapLuc && now - snapLuc > 2000 && screenSang() && !(now - S.baoCham < 4000)) { S.baoCham = now; Net.on_.cham(); } // màn hình đứng thì nói rõ vì sao
    if (now - (S.pi || 0) > 1500) { S.pi = now; if (Net.p2p && snapLuc && now - snapLuc > 3000 && heard > snapLuc + 1500 && screenSang()) { snapLuc = now; Net.send({ t: 'nghe', d: 0 }); } /* đường chính còn sống mà gói vị trí không tới: bỏ đường nhanh, đi chung đường chắc chắn */ piCho = piCho || now; Net.send({ t: 'pi', v: Math.round(now * 10) / 10, r: Net.tre || 0, d: +DT_, s: Net.suc || 0, k: Math.round(khung * 10) / 10 }); }
    { const d = now - khungLuc; khungLuc = now; if (d < 300) khung += (d - khung) * 0.03; } if (S.mode !== 'play' || Net.dung) return; S.t += dt;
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
