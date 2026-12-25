// Đóng dấu phiên bản vào index.html và wiki.html để trình duyệt không dùng lẫn file cũ. Chạy "node dong-dau.js" trước mỗi lần đẩy lên; test-sim.js luat báo lỗi nếu quên.
const fs = require('fs'), path = require('path'), F = n => path.join(__dirname, n), doc = n => fs.readFileSync(F(n), 'utf8').replace(/\r\n/g, '\n');
const TRANG = ['index.html', 'wiki.html'].map(n => { const html = doc(n); return { n, html, goc: html.replace(/\?v=[\w.-]+/g, '') }; });
const h = require('crypto').createHash('sha1'); for (const t of TRANG) h.update(t.goc); for (const n of new Set(TRANG.flatMap(t => [...t.goc.matchAll(/<script src="([\w./-]+)"/g)].map(m => m[1])))) h.update(doc(n)); for (const n of ['sprites.png', ...fs.readdirSync(F('anh')).filter(n => !n.endsWith('.js')).sort().map(n => 'anh/' + n)]) h.update(fs.readFileSync(F(n)));
const ma = h.digest('hex').slice(0, 6), dung = TRANG.every(t => (/\?v=[\d.]+-(\w+)"/.exec(t.html) || [])[1] === ma);
module.exports = { dung };
if (require.main === module && !dung) { const d = new Date(), v = `${d.getDate()}.${d.getMonth() + 1}-${ma}`; for (const t of TRANG) fs.writeFileSync(F(t.n), t.goc.replace(/<script src="([\w./-]+)"/g, `<script src="$1?v=${v}"`)); console.log('Đã đóng dấu', v); }
