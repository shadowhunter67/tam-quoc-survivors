// Giữ dữ liệu bằng tài khoản Google (Firebase). Không đăng nhập thì file này không tải gì và không gửi gì, trò chơi vẫn lưu trên máy như trước.
// Bản trên mạng: luu/{uid} = { v: chuỗi bản lưu, rev: số lần ghi, luc }. Luật truy cập ở firestore.rules. Cấu hình dưới đây công khai được, dữ liệu do luật bảo vệ.
(function () {
  'use strict';
  const CAU_HINH = { apiKey: 'AIzaSyCrsT9Nz0-YLlOihmr2MDhhFSMZXTr0xqI', authDomain: 'tam-quoc-survivors.firebaseapp.com', projectId: 'tam-quoc-survivors', storageBucket: 'tam-quoc-survivors.firebasestorage.app', messagingSenderId: '720920651048', appId: '1:720920651048:web:9a42dc3f6ac02d752c5c1d' };
  const GOC = 'https://www.gstatic.com/firebasejs/12.9.0/firebase-', KHOA = 'tst-mang', CU = 'tst-save-cu';
  const LOI = { 'auth/popup-blocked': 'Trình duyệt chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi bấm lại.', 'auth/network-request-failed': 'Không có mạng. Kiểm tra lại mạng rồi bấm lại.', 'auth/unauthorized-domain': 'Địa chỉ trang này chưa được phép đăng nhập. Hãy mở trò chơi ở trang chính thức.', 'permission-denied': 'Máy chủ không cho ghi bản lưu. Thử lại sau, dữ liệu trên máy này vẫn còn nguyên.', 'resource-exhausted': 'Hôm nay máy chủ đã hết lượt lưu miễn phí. Dữ liệu trên máy này vẫn còn, mai sẽ tự lưu tiếp.' };
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), nho = s => { try { return JSON.parse(s) || {}; } catch (e) { return {}; } };
  const PHU = ['char', 'diff', 'cuoi', 'dungThan', 'biet', 'mac', 'san'], chinh = v => { const o = nho(v), s = Object.assign({}, o.s); for (const k of PHU) delete s[k]; return JSON.stringify([s, o.b | 0]); }; // phần đáng giữ: khác nhau mỗi lựa chọn tướng thì không cần hỏi
  const trong = v => { const o = nho(v), s = o.s || {}; return !o.b && !s.gold && !s.beat && !s.xa && !(s.ngua || []).length && !Object.keys(s.kho || {}).length && !Object.values(s.up || {}).some(Boolean); };

  // giờ thay đổi gần nhất của bản lưu trên máy: { t: lúc nào (0 là không rõ, lưu từ trước 28/12/2026), c: dấu của phần đáng giữ }. Chỉ đổi tướng, đổi đồ đang mặc thì không tính, kẻo bản cũ trông như mới
  const GIO = 'tst-luc', dau = v => { const s = JSON.stringify(nho(chinh(v))[0] || {}); let h = 5381; for (let i = 0; i < s.length; i++) h = h * 33 + s.charCodeAt(i) >>> 0; return h.toString(36); }, docGio = () => { try { return JSON.parse(localStorage.getItem(GIO)); } catch (e) { return null; } }, ghiGio = (t, c) => { try { localStorage.setItem(GIO, JSON.stringify({ t, c })); } catch (e) { /* trình duyệt chặn lưu */ } };
  const cachDay = t => { const p = Math.round((Date.now() - t) / 6e4); return p < 1 ? 'vừa xong' : p < 60 ? p + ' phút trước' : p < 1440 ? Math.floor(p / 60) + ' giờ trước' : Math.floor(p / 1440) + ' ngày trước'; }, hai = n => String(n).padStart(2, '0'), ngayGio = t => { const d = new Date(t); return `${hai(d.getHours())}:${hai(d.getMinutes())} ngày ${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const lucMang = d => d.luc && d.luc.toMillis ? d.luc.toMillis() : 0;

  // H = { doc(): chuỗi bản lưu trên máy, nhan(chuỗi): dùng bản này, ranh(): đang ở trang chính, overlay(html), ve(): về trang chính, tom(chuỗi): tóm tắt để so }
  window.TaiKhoan = H => {
    let F = null, dangTai = null, hen = 0, ban = null, chon = null, tin = '', loi = '', xem = false, lanCuoi = -1e9, cho = false, henLai = 0, hong = 0; // cho: đang trong trận nên chưa so được, về trang chính sẽ so
    const mang = () => { try { return JSON.parse(localStorage.getItem(KHOA)); } catch (e) { return null; } }, ghiMang = m => { try { if (m) localStorage.setItem(KHOA, JSON.stringify(m)); else localStorage.removeItem(KHOA); } catch (e) { /* trình duyệt chặn lưu */ } };
    const cat = v => { try { localStorage.setItem(CU, v); } catch (e) { /* hết chỗ */ } }; // bản vừa bị thay, giữ lại phòng khi cần cứu
    const thongBao = e => { console.warn('Tài khoản', e); return LOI[e.code] || 'Chưa làm được, thử lại sau. Dữ liệu trên máy này vẫn còn nguyên.' + (e.code ? ' (' + e.code + ')' : ''); };
    function tai() { // tải thư viện một lần, hỏng mạng thì lần sau tải lại
      return dangTai = dangTai || (async () => {
        const [A, U, D] = await Promise.all(['app', 'auth', 'firestore-lite'].map(n => import(GOC + n + '.js'))), app = A.initializeApp(CAU_HINH);
        const auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence], popupRedirectResolver: U.browserPopupRedirectResolver }); auth.languageCode = 'vi'; await auth.authStateReady();
        return F = { U, D, auth, db: D.getFirestore(app) };
      })().catch(e => { dangTai = null; throw Object.assign(new Error('tải thư viện'), { code: 'auth/network-request-failed', cause: e }); });
    }
    const o = () => F.D.doc(F.db, 'luu', F.auth.currentUser.uid);
    async function ghi(rev) {
      const v = H.doc(), m = mang(); if (!m) return; m.dang = v; ghiMang(m);
      await F.D.setDoc(o(), { v, rev, luc: F.D.serverTimestamp() }); Object.assign(m, { rev, goc: v, dang: '', luc: Date.now() }); ghiMang(m); if (H.doc() !== v) doi();
    }
    function nhan(d) { const m = mang(); if (!m) return; cat(H.doc()); H.nhan(d.v); ghiGio(lucMang(d), dau(H.doc())); Object.assign(m, { rev: d.rev, goc: H.doc(), dang: '', luc: Date.now() }); ghiMang(m); tin = 'Đã lấy bản lưu trên mạng về máy này.'; }
    async function khop(lai) { // so bản trên máy với bản trên mạng rồi đưa lên, lấy về, hoặc hỏi
      cho = false; const s = await F.D.getDoc(o()), m = mang(); if (!m) return; const d = s.exists() ? s.data() : null, v = H.doc();
      if (!d) { if (m.rev) { ghiMang(null); await F.U.signOut(F.auth); tin = 'Bản lưu trên mạng không còn. Máy này đã đăng xuất, dữ liệu trên máy vẫn còn.'; return; } return ghi(1); }
      if (m.dang && d.rev === m.rev + 1 && d.v === m.dang) { Object.assign(m, { rev: d.rev, goc: d.v, dang: '' }); ghiMang(m); } // lần ghi trước đã tới nơi mà mất tin trả lời
      if (m.rev === d.rev) { if (v === m.goc) return; try { await ghi(d.rev + 1); } catch (e) { if (e.code === 'permission-denied' && !lai) return khop(true); throw e; } return; } // máy khác vừa ghi xen vào thì so lại một lần
      if (!H.ranh()) { cho = true; return; } // đang trong trận: về trang chính mới so tiếp
      if (trong(v) || chinh(v) === chinh(d.v) || (m.rev && chinh(v) === chinh(m.goc))) return nhan(d);
      if (trong(d.v)) { m.rev = d.rev; m.goc = d.v; ghiMang(m); return ghi(d.rev + 1); }
      chon = d;
    }
    function chay(f) { // mỗi lúc một việc; hỏng thì tự thử lại sau 10 giây, 20 giây... tới 5 phút
      if (ban) return ban; loi = ''; clearTimeout(henLai); ban = (async () => { try { await tai(); if (F.auth.currentUser) await (f || khop)(); else if (mang()) { ghiMang(null); tin = 'Phiên đăng nhập đã hết. Đăng nhập lại để lưu tiếp.'; } hong = 0; } catch (e) { loi = thongBao(e); if (mang()) { if (/network|unavailable/.test(e.code)) loi = 'Chưa lưu được vì mạng trục trặc. Trò chơi sẽ tự lưu lại, dữ liệu trên máy này vẫn còn nguyên.'; henLai = setTimeout(() => { if (mang() && !chon) chay(); }, Math.min(3e5, 1e4 * 2 ** hong++)); } } finally { ban = null; lanCuoi = performance.now(); veLai(); } })(); veLai(); return ban;
    }
    function doi() { { const c = dau(H.doc()), g = docGio(); if (!g || g.c !== c) ghiGio(Date.now(), c); } if (!mang()) return; clearTimeout(hen); hen = setTimeout(() => { if (!mang() || chon) return; if (ban) return doi(); if (H.doc() !== mang().goc) chay(); }, 4000); } // bản lưu trên máy vừa đổi
    function veLai() { if (chon && H.ranh() && !xem) xem = true; if (xem) mo(); H.nut(); }
    async function vao() { // trả về câu báo lỗi nếu chưa đăng nhập được
      loi = tin = ''; if (!F) return ''; const G = new F.U.GoogleAuthProvider(); G.setCustomParameters({ prompt: 'select_account' });
      try { const { user } = await F.U.signInWithPopup(F.auth, G), m = mang(); if (!m || m.uid !== user.uid) ghiMang({ uid: user.uid, ten: user.displayName || user.email || '', thu: user.email || '', rev: 0, goc: '', dang: '', luc: 0 }); await chay(); }
      catch (e) { if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(e.code)) loi = thongBao(e); veLai(); }
      return loi;
    }
    const ra = () => chay(async () => { if (!chon && H.doc() !== mang().goc) await khop(); if (chon) return; ghiMang(null); await F.U.signOut(F.auth); tin = 'Đã đăng xuất. Vàng và đồ vẫn còn trên máy này.'; });
    const chonBan = mangVe => chay(async () => { const d = chon; if (!d) return; chon = null; if (mangVe) return nhan(d); cat(d.v); const m = mang(); m.rev = d.rev; m.goc = d.v; ghiMang(m); await ghi(d.rev + 1); tin = 'Đã dùng bản trên máy này và lưu lên mạng.'; });
    function mo() {
      xem = true; const m = mang(), nutG = '<button class="go" id="tkVao" ' + (F && !ban ? '' : 'disabled') + '>' + (F ? 'Giữ bằng Google' : 'Đang chuẩn bị...') + '</button>', $ = i => document.getElementById(i), trongApp = /FBAN|FBAV|FB_IAB|Zalo|Instagram|; wv\)/i.test(navigator.userAgent);
      const p = (t, c) => t ? `<p class="${c}">${esc(t)}</p>` : ''; let h;
      const tM = m && chon ? lucMang(chon) : 0, tL = m && chon ? (docGio() || {}).t || 0 : 0, gio = (t, kia, ko) => `<span class="gio">${t ? `Lưu lúc <b>${ngayGio(t)}</b><em>${cachDay(t)}${kia && t > kia ? ', mới hơn' : ''}</em>` : ko}</span>`;
      if (m && chon) h = `<h2>Chọn bản lưu để dùng tiếp</h2><p>Máy này và trên mạng có hai bản khác nhau. Bản bạn không chọn sẽ bị thay.</p>${p(loi, 'got')}<div class="tk2"><div class="tkb"><b>Trên mạng</b>${gio(tM, tL, 'Không rõ giờ lưu')}${H.tom(chon.v)}<button class="go" id="tkM">Dùng bản trên mạng</button></div><div class="tkb"><b>Trên máy này</b>${gio(tL, tM, m.luc ? `Không rõ giờ lưu<em>Khớp với mạng lần cuối: ${ngayGio(m.luc)}</em>` : 'Không rõ giờ lưu')}${H.tom(H.doc())}<button class="go" id="tkL">Dùng bản máy này</button></div></div>`;
      else if (m) h = `<h2>Tài khoản</h2><div class="tkb"><b>${esc(m.ten)}</b>${m.thu && m.thu !== m.ten ? `<span>${esc(m.thu)}</span>` : ''}<span>${ban ? 'Đang lưu...' : m.luc ? 'Lưu lên mạng lần cuối: ' + new Date(m.luc).toLocaleString('vi-VN') : 'Chưa lưu lên mạng lần nào'}</span></div>${p(loi, 'got')}${p(tin, 'tkt')}<p>Vàng, trang bị và tiến độ tự lưu lên mạng, bạn không cần bấm gì. Sang máy khác, bấm Giữ bằng Google và chọn đúng tài khoản này là có đủ.</p><div class="row"><button class="alt" id="tkRa" ${ban ? 'disabled' : ''}>Đăng xuất</button><button class="alt" id="tkVe">Quay lại</button></div>`;
      else h = `<h2>Giữ dữ liệu bằng Google</h2>${p(loi, 'got')}${p(tin, 'tkt')}<p>Dữ liệu đang chỉ nằm trong trình duyệt của máy này. Đăng nhập một lần để vàng, trang bị và tiến độ được lưu trên mạng, đổi máy vẫn còn. Không cần tạo mật khẩu.</p>${trongApp ? '<p class="got">Bạn đang mở trong ứng dụng khác nên Google có thể không cho đăng nhập. Hãy mở trang này bằng Chrome hoặc Safari.</p>' : ''}<div class="row">${nutG}</div><p class="phu tkv">Trò chơi lưu bản lưu, tên và email Google của bạn trên máy chủ Firebase của Google để nhận ra tài khoản.</p>`;
      H.overlay(h + (m ? '' : '<div class="row"><button class="alt" id="tkVe">Quay lại</button></div>'));
      const g = (i, f) => { if ($(i)) $(i).onclick = f; }; g('tkVao', vao); g('tkRa', ra); g('tkM', () => chonBan(true)); g('tkL', () => chonBan(false)); g('tkVe', () => { xem = false; tin = loi = ''; H.ve(); });
      if (!F && !loi) tai().then(() => { if (xem) mo(); }, e => { loi = thongBao(e); if (xem) mo(); });
    }
    const kiem = () => { if (mang() && !chon && !ban && H.ranh() && (cho || performance.now() - lanCuoi > 30000)) chay(); }; // mở trang, quay lại tab hoặc về trang chính: xem máy khác có bản mới không
    addEventListener('focus', () => { if (mang() && !H.ranh()) cho = true; kiem(); }); addEventListener('online', () => { lanCuoi = -1e9; kiem(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && F && mang() && !chon && !ban && H.doc() !== mang().goc) { clearTimeout(hen); chay(); } });
    return { tai, vao, mo: () => { if (!hong) loi = ''; mo(); if (mang() && !chon && !ban && H.doc() !== mang().goc) chay(); }, doi, kiem, vaoTrang: () => { { const c = dau(H.doc()), g = docGio(); if (!g || g.c !== c) ghiGio(g ? g.t : 0, c); } /* mở trang chính: bản mới có thể thêm trường vào bản lưu, đó không phải người chơi vừa chơi */ xem = false; if (chon) veLai(); else kiem(); }, get co() { return !!mang(); }, get xong() { return !!mang() && !chon && !cho && !ban; }, get coDo() { return !trong(H.doc()); }, get dangXem() { return xem; } };
  };
})();
