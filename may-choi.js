// Người chơi máy, dùng chung cho cham-game.js, test-sim.js (Node) và trình duyệt (mở index.html?may-choi hoặc ?may-choi=4 để xem nhanh gấp 4).
(function (root) {
  'use strict';
  const Sim = root.Sim;
  // cham: số bước (1/60 giây) mới đổi hướng một lần; run: độ lệch tay; bua: tỉ lệ chọn thẻ không suy nghĩ; tam: nhìn quân địch xa tới đâu
  const TRINH_DO = {
    moi: { ten: 'Mới chơi', cham: 26, run: 1.1, bua: 0.75, tam: 70 },
    thuong: { ten: 'Bình thường', cham: 14, run: 0.5, bua: 0.3, tam: 85 },
    gioi: { ten: 'Giỏi', cham: 6, run: 0, bua: 0, tam: 95 },
  };
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function lai(S, p, tam) { // hướng đi: tránh địch gần, ưu tiên nhặt rương rồi kinh nghiệm
    tam = tam || 95; let best = -1e9, bx = 0, by = 0, g = null, gd = 500; for (const q of S.gems) { const d = Math.hypot(q.x - p.x, q.y - p.y) - (q.box ? 300 : 0); if (d < gd) { gd = d; g = q; } }
    const bc = S.bc && !(g && g.box) && root.BienCo.diem(S).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (bc) g = Math.hypot(bc.x - p.x, bc.y - p.y) > 40 ? bc : null; // có biến cố thì tới làm, trừ khi rương đang gần
    const near = []; for (const e of S.enemies) { const boss = e.type === 'boss', R = boss ? tam * 2.1 : tam, dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < R) { const f = (R - d) * (boss ? 4 : 1) / 20 / d; near.push(dx * f, dy * f); } }
    for (const s of S.eshots) { const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < tam * 1.16) near.push(dx / d * 3, dy / d * 3); }
    for (const h of S.vung) if (h.cho <= 0) { if (Sim.cachVung(h, p.x, p.y) > tam * 0.35) continue; const c = (x, y) => Sim.cachVung(h, p.x + x, p.y + y), dx = c(-3, 0) - c(3, 0), dy = c(0, -3) - c(0, 3), d = Math.hypot(dx, dy) || 1; near.push(dx / d * 6, dy / d * 6); }
    let nx = 0, ny = 0; for (let i = 0; i < near.length; i += 2) { nx -= near[i]; ny -= near[i + 1]; }
    if (g) { const d = Math.hypot(g.x - p.x, g.y - p.y) || 1; nx += (g.x - p.x) / d * 3; ny += (g.y - p.y) / d * 3; }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), sc = nx * x + ny * y; if (sc > best) { best = sc; bx = x; by = y; } }
    return [bx, by];
  }
  function chon(S, p, r, only) { // thẻ hợp lý nhất; only: dồn cho một kỹ năng; r: số ngẫu nhiên 0..1 khi không có gì đáng chọn
    const C = p.choices, mine = Object.keys(p.weapons), need = mine.filter(k => !p.weapons[k].evo).map(k => Sim.EVOS[k].need);
    const f = [c => c.kind === 'tt', c => c.kind === 'evo', only && (c => c.k === only && c.kind === 'w'), only && (c => c.k === Sim.EVOS[only].need && c.from === 0), c => c.kind === 'w' && c.from > 0, c => c.kind === 'p' && c.from === 0 && need.includes(c.k), c => c.kind === 'w', c => c.kind === 'p' && c.from > 0].filter(Boolean);
    for (const t of f) { const i = C.findIndex(t); if (i >= 0) return i; } return (r * C.length) | 0;
  }
  function nguoi(trinhDo, seed, only) { // một người chơi: di(S, p, bước) đặt hướng, the(S, p) trả về số thứ tự thẻ
    const T = TRINH_DO[trinhDo], R = rng(seed * 7919 + 13);
    return {
      di(S, p, n) {
        if ((n + p.id * 3) % T.cham || p.dead) return; let [x, y] = lai(S, p, T.tam);
        if (T.run) { const a = Math.atan2(y, x) + (R() + R() - 1) * T.run; x = Math.cos(a); y = Math.sin(a); }
        const d = S.players.length > 1 && S.players.find(q => q.dead && !q.gone); if (d) { const a = Math.hypot(d.x - p.x, d.y - p.y); if (a > 50) { x = x * 0.6 + (d.x - p.x) / a; y = y * 0.6 + (d.y - p.y) / a; } }
        p.ix = x; p.iy = y;
      },
      the(S, p) { if (only) return chon(S, p, R(), only); return R() < T.bua ? (R() * p.choices.length) | 0 : chon(S, p, R()); },
    };
  }

  // Trong trình duyệt: bấm đúng các nút và phím như người chơi, kho vàng để riêng (xem SKEY trong view.js)
  function xem() {
    const G = root.__game, ai = nguoi('gioi', Date.now() % 1e6), giu = new Set(); let n = 0, cho = 0, nut = null;
    const phim = (k, on) => { if (on === giu.has(k)) return; on ? giu.add(k) : giu.delete(k); root.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })); };
    root.__may = { van: 0, thang: 0 };
    setInterval(() => {
      const S = G.S, man = G.screen; if (S.net) return;
      if (man === 'play') { nut = null; ai.di(S, S.p, 0); const { ix, iy } = S.p; phim('ArrowRight', ix > 0.38); phim('ArrowLeft', ix < -0.38); phim('ArrowDown', iy > 0.38); phim('ArrowUp', iy < -0.38); return; }
      for (const k of [...giu]) phim(k, false);
      if (nut !== man) { nut = man; cho = Date.now() + (man === 'end' ? 4000 : 900); if (man === 'end') { root.__may.van++; if (S.mode === 'win') root.__may.thang++; } return; }
      if (Date.now() < cho) return; nut = null; n++;
      const the = document.querySelectorAll('.card, .tn.mot button'); if (the.length) { if (S.p.choices.length) (the[ai.the(S, S.p)] || the[0]).click(); } else if (man === 'menu' || man === 'end') { const go = document.getElementById('go'); if (go) go.click(); }
    }, 60);
  }
  root.May = { TRINH_DO, rng, lai, chon, nguoi };
  if (typeof document !== 'undefined') { if (root.__game) xem(); else addEventListener('load', xem); }
})(typeof window !== 'undefined' ? window : globalThis);
