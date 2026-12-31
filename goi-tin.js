// Gói vị trí gửi từ chủ phòng tới từng máy (room.js đóng, net.js mở): dạng số, gọn bằng khoảng một phần tư dạng chữ. Gửi được qua đường không chờ gói rớt, nên mỗi gói tự đủ nghĩa.
// Đổi cấu trúc gói thì tăng PB: hai máy khác PB sẽ được báo tải lại trang.
(function () {
  'use strict';
  const PB = 14, MODE = ['play', 'levelup', 'win', 'dead', 'guc'];
  let B = new Uint8Array(65536), D = new DataView(B.buffer), n = 0, bx = 0, by = 0, id0 = 0; // bx, by: vị trí người nhận, mọi thứ ở gần ghi theo khoảng cách tới đây
  const cho = k => { if (n + k > B.length) { const c = new Uint8Array(B.length * 2); c.set(B); B = c; D = new DataView(B.buffer); } };
  const u8 = v => { cho(1); B[n++] = v; }, u16 = v => { cho(2); D.setUint16(n, Math.max(0, Math.min(65535, Math.round(v)))); n += 2; }, i16 = v => { cho(2); D.setInt16(n, Math.max(-32768, Math.min(32767, Math.round(v)))); n += 2; };
  const i32 = v => { cho(4); D.setInt32(n, Math.max(-2147483648, Math.min(2147483647, Math.round(v)))); n += 4; }, f32 = v => { cho(4); D.setFloat32(n, v); n += 4; };
  const vu = v => { cho(5); v = Math.max(0, Math.min(4294967295, Math.round(v) || 0)); while (v > 127) { B[n++] = v % 128 + 128; v = Math.floor(v / 128); } B[n++] = v; }; // số nhỏ một byte, số lớn dài dần
  const vi = v => { v = Math.round(v) || 0; vu(v < 0 ? -v * 2 - 1 : v * 2); };
  const id = v => { vi(v - id0); id0 = v; }; // danh sách xếp theo số hiệu tăng dần nên ghi khoảng cách
  const pos = (x, y) => { // ba byte khi cách dưới 2047 điểm ảnh, xa hơn thì mười một byte
    const a = Math.round(x) - bx + 2048, b = Math.round(y) - by + 2048; cho(11); if (a >= 0 && b >= 0 && a < 4095 && b < 4095) { B[n++] = a >> 4; B[n++] = (a & 15) << 4 | b >> 8; B[n++] = b & 255; } else { B[n++] = 255; B[n++] = 255; B[n++] = 255; i32(x); i32(y); }
  };
  const ds = (L, f) => { vu(L.length); id0 = 0; for (const a of L) f(a); };

  function dong(m) {
    n = 0; u8(m.v); u16(m.q); u8(m.n); u8(MODE.indexOf(m.m) | (m.c ? 8 : 0) | (m.B ? 16 : 0) | (m.vo ? 32 : 0) | (m.gm ? 64 : 0)); f32(m.T); vu(m.k); i32(m.g); vu(m.L[0]); f32(m.L[1]); f32(m.L[2]); vu(m.bs); vu(m.lo + 1); if (m.B) { f32(m.B[0]); f32(m.B[1]); } bx = m.x; by = m.y; i32(bx); i32(by);
    ds(m.P, a => { if (!a) return u8(255); u8(+(a[4] > 0) | a[5] << 1 | a[7] << 2 | a[9] << 3 | a[10] << 4 | a[11] << 5); i32(a[0]); i32(a[1]); f32(a[2]); f32(a[3]); u16(a[6] * 100); u16(a[8] * 100); });
    ds(m.E, a => { id(a[0]); u8(a[1] | (a[7] >= 0 ? 32 : 0)); if (a[7] >= 0) u8(a[7]); u16(a[4] & 8191); pos(a[2], a[3]); if ((a[4] & 3) === 1) { cho(2); D.setInt8(n++, Math.round((a[5] || 0) * 100)); D.setInt8(n++, Math.round((a[6] || 0) * 100)); } });
    ds(m.S, a => { id(a[0]); vu(a[1]); pos(a[2], a[3]); vu(a[4]); u8(a[5] | a[6] << 4); u16(a[7] * 100); i16(a[8]); i16(a[9]); });
    ds(m.V, a => { pos(a[0], a[1]); vu(a[2]); u16(a[3] * 100); u16(a[4] * 100); vu(a[5]); vu(a[6] || 0); if (a[6]) { f32(a[7]); vi(a[8]); vi(a[9]); f32(a[10]); } });
    ds(m.H, a => { id(a[0]); pos(a[1], a[2]); if (a[3]) { u8(1); f32(a[4]); } else u8(0); });
    ds(m.G, a => { id(a[0]); pos(a[1], a[2]); vi(a[3]); });
    ds(m.hit, a => { pos(a[0], a[1]); vu(a[2] * 2 + a[3]); }); ds(m.die, a => { pos(a[0], a[1]); u8(a[2]); });
    return B.slice(0, n);
  }

  function mo(b) { // gói cụt hoặc hỏng thì ném lỗi, net.js bỏ qua gói đó
    const A = b instanceof Uint8Array ? b : new Uint8Array(b), d = new DataView(A.buffer, A.byteOffset, A.byteLength); let i = 0, X = 0, Y = 0, k = 0;
    const r8 = () => d.getUint8(i++), r16 = () => (i += 2, d.getUint16(i - 2)), s16 = () => (i += 2, d.getInt16(i - 2)), s8 = () => d.getInt8(i++), r32 = () => (i += 4, d.getInt32(i - 4)), rf = () => { i += 4; const v = d.getFloat32(i - 4); if (!Number.isFinite(v)) throw new Error('số hỏng'); return v; };
    const rv = () => { let v = 0, h = 1, c; do { c = r8(); v += (c & 127) * h; h *= 128; } while (c > 127 && h < 1e12); return v; }, rs = () => { const v = rv(); return v % 2 ? -(v + 1) / 2 : v / 2; }, ri = () => k += rs();
    const rp = () => { const a = r8(), c = r8(), e = r8(); return a === 255 && c === 255 && e === 255 ? [r32(), r32()] : [(a << 4 | c >> 4) - 2048 + X, ((c & 15) << 8 | e) - 2048 + Y]; };
    const rd = f => { const c = rv(), L = []; if (c > 20000) throw new Error('gói hỏng'); k = 0; for (let j = 0; j < c; j++) L.push(f()); return L; };
    const m = { t: 's', v: r8(), q: r16(), n: r8() }, c = r8(); m.m = MODE[c & 7]; m.c = c >> 3 & 1; m.vo = c >> 5 & 1; m.gm = c >> 6 & 1; m.T = rf(); m.k = rv(); m.g = r32(); m.L = [rv(), rf(), rf()]; m.bs = rv(); m.lo = rv() - 1; m.B = c & 16 ? [rf(), rf()] : null; X = m.x = r32(); Y = m.y = r32(); if (!m.m) throw new Error('gói hỏng');
    m.P = rd(() => { const f = r8(); if (f === 255) return 0; const a = [r32(), r32(), rf(), rf()]; return [...a, f & 1 ? 1 : -1, f >> 1 & 1, r16() / 100, f >> 2 & 1, r16() / 100, f >> 3 & 1, f >> 4 & 1, f >> 5 & 1]; });
    m.E = rd(() => { const i0 = ri(), l = r8(), mau = l & 32 ? r8() : -1, c = r16(), a = [i0, l & 31, ...rp(), c & 8191]; if ((c & 3) === 1) a.push(s8() / 100, s8() / 100); else if (mau >= 0) a.push(0, 0); if (mau >= 0) a.push(mau); return a; });
    m.S = rd(() => { const a = [ri(), rv(), ...rp(), rv()], f = r8(); a.push(f & 15, f >> 4, r16() / 100, s16(), s16()); return a; });
    m.V = rd(() => { const a = [...rp(), rv(), r16() / 100, r16() / 100, rv(), rv()]; if (a[6]) a.push(rf(), rs(), rs(), rf()); return a; });
    m.H = rd(() => { const a = [ri(), ...rp()]; if (r8()) a.push(1, rf()); return a; });
    m.G = rd(() => [ri(), ...rp(), rs()]);
    m.hit = rd(() => { const p = rp(), v = rv(); p.push(Math.floor(v / 2), v % 2); return p; }); m.die = rd(() => [...rp(), r8()]);
    return m;
  }
  // đường dự phòng: chưa có đường nhanh, hoặc qua WebSocket của host.js, thì gửi dạng chữ trên đường chắc chắn
  const chu = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return 'B' + btoa(s); }, tuChu = s => Uint8Array.from(atob(s.slice(1)), c => c.charCodeAt(0));
  globalThis.GoiTin = { PB, dong, mo, chu, tuChu };
})();
