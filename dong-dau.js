// Đóng dấu phiên bản vào index.html để trình duyệt không dùng lẫn file cũ. Chạy "node dong-dau.js" trước mỗi lần đẩy lên; test-sim.js luat báo lỗi nếu quên.
const fs = require('fs'), path = require('path'), F = n => path.join(__dirname, n);
const html = fs.readFileSync(F('index.html'), 'utf8').replace(/\r\n/g, '\n'), goc = html.replace(/\?v=[\w.-]+/g, '');
const h = require('crypto').createHash('sha1').update(goc); for (const n of [...goc.matchAll(/<script src="([\w./-]+)"/g)].map(m => m[1])) h.update(fs.readFileSync(F(n), 'utf8').replace(/\r\n/g, '\n')); for (const n of ['sprites.png', ...fs.readdirSync(F('anh')).filter(n => !n.endsWith('.js')).sort().map(n => 'anh/' + n)]) h.update(fs.readFileSync(F(n)));
const ma = h.digest('hex').slice(0, 6), dung = (/\?v=[\d.]+-(\w+)"/.exec(html) || [])[1] === ma;
module.exports = { dung };
if (require.main === module && !dung) { const d = new Date(), v = `${d.getDate()}.${d.getMonth() + 1}-${ma}`; fs.writeFileSync(F('index.html'), goc.replace(/<script src="([\w./-]+)"/g, `<script src="$1?v=${v}"`)); console.log('Đã đóng dấu', v); }
