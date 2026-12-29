// Host mạng nội bộ: node host.js [cổng]. Phục vụ file game và chạy các trận chơi nhóm (luật ở sim.js + room.js chạy tại đây, máy người chơi chỉ hiển thị).
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { WebSocketServer } = require('ws');
require('./sim.js'); require('./room.js'); // tạo globalThis.Sim, globalThis.Rooms
const PORT = +process.argv[2] || 7801, MAX_CONN = 60;
const JS = 'text/javascript; charset=utf-8', MP3 = 'audio/mpeg';
const ANH = ['menu', ...[1, 2, 3, 4, 5].map(i => 'dat-' + i), ...[1, 2, 3, 4, 5, 6].map(i => 'tran-' + i)].map(n => ['anh/' + n + '.webp', 'image/webp']), CHU = ['latin', 'latin-ext', 'vietnamese'].map(n => ['thu-vien/dela-' + n + '.woff2', 'font/woff2']);
const FILES = { ...Object.fromEntries([...ANH, ...CHU]), 'anh/quan.png': 'image/png', 'anh/vat.png': 'image/png', 'index.html': 'text/html; charset=utf-8', 'wiki.html': 'text/html; charset=utf-8', 'wiki.js': JS, 'sim.js': JS, 'tuyet-ky.js': JS, 'ky-duyen.js': JS, 'trum.js': JS, 'bien-co.js': JS, 'trum-ve.js': JS, 'trang-bi.js': JS, 'ma-qua.js': JS, 'room.js': JS, 'net.js': JS, 'goi-tin.js': JS, 'tai-khoan.js': JS, 'xep-hang.js': JS, 'hai-phe.js': JS, 'view.js': JS, 'hieu-ung.js': JS, 'may-choi.js': JS, 'sprites.js': JS, 'canh.js': JS, 'anh/anh.js': JS, 'sprites.png': 'image/png', 'nhac/menu.ogg': 'audio/ogg', 'nhac/tran.ogg': 'audio/ogg', 'nhac/trum.ogg': 'audio/ogg', 'nhac/menu.mp3': MP3, 'nhac/tran.mp3': MP3, 'nhac/trum.mp3': MP3 }; // ngoài danh sách này đều 404

const srv = http.createServer((q, r) => {
  const n = q.url.split('?')[0].slice(1) || 'index.html';
  if (!Object.hasOwn(FILES, n) || !['GET', 'HEAD'].includes(q.method)) { r.writeHead(404); return r.end('Khong co trang nay'); }
  fs.readFile(path.join(__dirname, n), (e, d) => {
    if (e) { r.writeHead(404); return r.end(); }
    const h = { 'Content-Type': FILES[n], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' }, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''); let code = 200;
    if (m) { const a = +m[1], b = Math.min(m[2] ? +m[2] : d.length - 1, d.length - 1); if (a > b) { r.writeHead(416, { 'Content-Range': `bytes */${d.length}` }); return r.end(); } h['Content-Range'] = `bytes ${a}-${b}/${d.length}`; d = d.subarray(a, b + 1); code = 206; }
    h['Content-Length'] = d.length; r.writeHead(code, h); r.end(q.method === 'HEAD' ? undefined : d);
  });
});

// ---- phòng: luật nằm ở room.js, đây chỉ là đường truyền WebSocket ----
const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 });
const hub = Rooms({ every: f => { const t = setInterval(f, 1000 / 60); return () => clearInterval(t); } });
wss.on('connection', w => {
  const c = hub.open({ tx: s => { if (w.readyState === 1) w.send(s); }, queued: () => w.bufferedAmount, kill: () => w.terminate() });
  w.isAlive = true; w.on('pong', () => { w.isAlive = true; }); w.on('error', () => {}); w.on('close', () => hub.shut(c)); w.on('message', d => hub.say(c, d));
});
srv.on('upgrade', (q, sock, head) => { // chỉ nhận trang do chính host này phục vụ
  sock.on('error', () => {}); let ok = false; try { ok = new URL(q.headers.origin).host === q.headers.host; } catch (e) { ok = false; }
  if (!ok || q.url !== '/ws' || wss.clients.size >= MAX_CONN) { sock.write('HTTP/1.1 403 Forbidden\r\n\r\n'); return sock.destroy(); }
  wss.handleUpgrade(q, sock, head, w => wss.emit('connection', w, q));
});
setInterval(() => wss.clients.forEach(c => { if (!c.isAlive) return c.terminate(); c.isAlive = false; c.ping(); }), 5000);
srv.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Cong ${PORT} dang co chuong trinh khac dung.` : e.message); process.exit(1); });
srv.listen(PORT, '0.0.0.0', () => { console.log('PID', process.pid); for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:${PORT}`); });

// ---- tên dễ nhớ trong mạng: http://survivors.local (mDNS, chỉ trả lời đúng tên này, chỉ khi chạy cổng 80) ----
if (PORT === 80) {
  const NAME = Buffer.from('\x09survivors\x05local\x00', 'latin1'), GROUP = '224.0.0.251', u = require('dgram').createSocket({ type: 'udp4', reuseAddr: true });
  const n4 = a => a.split('.').reduce((s, x) => s * 256 + +x, 0) >>> 0, nets = () => Object.values(os.networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal);
  const ask = d => { // có câu hỏi loại A (hoặc ANY) đúng tên không
    if (d.length < 12 || d[2] & 0x80) return false; let o = 12;
    for (let q = d.readUInt16BE(4); q > 0 && o < d.length; q--) {
      const s = o; while (o < d.length && d[o] && d[o] < 64) o += d[o] + 1; o += d[o] >= 192 ? 2 : 1; if (o + 4 > d.length) return false;
      const type = d.readUInt16BE(o); if ((type === 1 || type === 255) && d.toString('latin1', s, o).toLowerCase() === NAME.toString('latin1')) return d.subarray(s, o + 4); o += 4;
    } return false;
  };
  u.on('message', (d, from) => {
    const q = ask(d), me = q && nets().find(a => (n4(a.address) & n4(a.netmask)) === (n4(from.address) & n4(a.netmask))); if (!me) return; // chỉ máy cùng mạng
    const old = from.port !== 5353, h = Buffer.alloc(12), t = Buffer.alloc(14); // old: máy hỏi kiểu DNS thường, phải nhắc lại câu hỏi
    if (old) { d.copy(h, 0, 0, 2); h.writeUInt16BE(1, 4); } h.writeUInt16BE(0x8400, 2); h.writeUInt16BE(1, 6);
    t.writeUInt16BE(1, 0); t.writeUInt16BE(old ? 1 : 0x8001, 2); t.writeUInt32BE(old ? 10 : 120, 4); t.writeUInt16BE(4, 8); t.writeUInt32BE(n4(me.address), 10);
    const r = Buffer.concat(old ? [h, q, NAME, t] : [h, NAME, t]); u.send(r, from.port, from.address, () => {}); if (!old) u.send(r, 5353, GROUP, () => {});
  });
  u.on('error', e => { console.error('Khong bat duoc ten survivors.local:', e.message); try { u.close(); } catch (x) {} }); // lỗi phần này thì game vẫn chạy
  u.bind(5353, () => { for (const a of nets()) try { u.addMembership(GROUP, a.address); } catch (e) {} u.setMulticastTTL(255); console.log('http://survivors.local'); });
}
