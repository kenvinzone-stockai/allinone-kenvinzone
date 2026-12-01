/* =====================================================================
   KENVINZONE · HÌNH MINH HỌA BỘ CHỈ BÁO TRÊN TRANG CHỦ
   AURORA Standard · AURORA Pro · BABYBUMP · ULTIMATE
   Mỗi <figure class="kzs-fig" data-show="..."> được vẽ bằng SVG theo đúng
   giao diện mặc định của từng chỉ báo. Tự đổi Dark / Light và VI / EN.
   ===================================================================== */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let W = 640, H = 300; const PADL = 8, PADR = 92, PADT = 20, PADB = 18;
  const L = (vi, en) => (document.documentElement.lang === 'en' ? en : vi);

  /* ---------- dữ liệu nến cố định ---------- */
  function rng(seed) { let s = seed >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; }; }
  function build(start, segs, seed, mods) {
    const r = rng(seed); let p = start; const c = [];
    segs.forEach(([n, tgt, vol]) => {
      const step = (tgt - p) / n;
      for (let i = 0; i < n; i++) { const o = p, cl = p + step + (r() - 0.5) * vol * 2; c.push({ o, c: cl, h: Math.max(o, cl) + r() * vol * 0.8, l: Math.min(o, cl) - r() * vol * 0.8 }); p = cl; }
    });
    Object.entries(mods || {}).forEach(([i, m]) => { const k = +i; c[k] = Object.assign({}, c[k], m); c[k].h = Math.max(c[k].h, c[k].o, c[k].c); c[k].l = Math.min(c[k].l, c[k].o, c[k].c); if (c[k + 1] && m.c !== undefined) c[k + 1].o = m.c; });
    return c;
  }
  function trail(c, len, mult) {
    const line = [], dir = []; let atr = 0, up = 0, dn = 0, d = 1;
    c.forEach((b, i) => {
      const tr = i ? Math.max(b.h - b.l, Math.abs(b.h - c[i - 1].c), Math.abs(b.l - c[i - 1].c)) : b.h - b.l;
      atr = i ? (atr * (len - 1) + tr) / len : tr;
      const mid = (b.h + b.l) / 2; let u = mid - mult * atr, w = mid + mult * atr;
      if (i) { if (c[i - 1].c > up) u = Math.max(u, up); if (c[i - 1].c < dn) w = Math.min(w, dn); }
      if (i) { if (d === -1 && b.c > dn) d = 1; else if (d === 1 && b.c < up) d = -1; }
      up = u; dn = w; line.push(d === 1 ? up : dn); dir.push(d);
    });
    return { line, dir };
  }
  const baseline = (c, n) => c.map((b, i) => { const s = c.slice(Math.max(0, i - n + 1), i + 1); return (Math.max(...s.map((x) => x.h)) + Math.min(...s.map((x) => x.l))) / 2; });

  function analyse(sc) {
    const c = sc.candles, t1 = trail(c, 14, sc.m1 || 4.6), t2 = sc.dual ? trail(c, 6, sc.m2 || 1.8) : null;
    const storm = c.map((b, i) => { if (!t2 || i < 8) return false; const top = Math.max(t1.line[i], t2.line[i]), bot = Math.min(t1.line[i], t2.line[i]); return t1.dir[i] !== t2.dir[i] || (b.c < top && b.c > bot); });
    const flips = []; for (let i = 5; i < c.length; i++) if (t1.dir[i] !== t1.dir[i - 1]) flips.push(i);
    const f2 = []; if (t2) for (let i = 5; i < c.length; i++) if (t2.dir[i] !== t2.dir[i - 1]) f2.push(i);
    return { c, t1, t2, storm, flips, f2, base: baseline(c, 20) };
  }

  /* ---------- SVG ---------- */
  function el(tag, a, p) { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] !== undefined && a[k] !== null) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function txt(p, x, y, s, a) { const t = el('text', Object.assign({ x, y }, a), p); t.textContent = s; return t; }
  const tw = (s) => [...s].reduce((w, ch) => w + (ch.codePointAt(0) > 0x2000 ? 11 : 6.4), 0);
  const V = { up: 'var(--s-up)', dn: 'var(--s-dn)', t2up: 'var(--s-t2up)', t2dn: 'var(--s-t2dn)', storm: 'var(--s-storm)', win: 'var(--s-win)', loss: 'var(--s-loss)', ink: 'var(--text)', gold: 'var(--gold)' };

  function render(fig, sc, size) {
    W = size ? size[0] : 640; H = size ? size[1] : 300;
    const d = analyse(sc), c = d.c, n = c.length, W0 = 10;
    const marks = sc.marks(d).filter(Boolean);
    let lo = Infinity, hi = -Infinity; const take = (v) => { if (v != null && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
    c.forEach((b) => { take(b.h); take(b.l); });
    for (let i = W0; i < n; i++) { take(d.t1.line[i]); if (d.t2) take(d.t2.line[i]); }
    marks.forEach((m) => ['entry', 'sl', 'tp1', 'tp2', 'top', 'bot', 'y'].forEach((k) => take(m[k])));
    const pad = (hi - lo) * 0.12; lo -= pad * 1.5; hi += pad * 2.2;
    const cw = (W - PADL - PADR) / n, X = (i) => PADL + cw * (i + 0.5), Y = (v) => PADT + (hi - v) / (hi - lo) * (H - PADT - PADB);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': fig.getAttribute('aria-label') || '' });
    el('rect', { width: W, height: H, rx: 12, class: 's-bg' }, svg);
    for (let g = 1; g < 5; g++) el('line', { x1: PADL, x2: W - PADR + 30, y1: PADT + g * (H - PADT - PADB) / 5, y2: PADT + g * (H - PADT - PADB) / 5, class: 's-grid' }, svg);
    const G = { bg: el('g', {}, svg), cloud: el('g', {}, svg), zone: el('g', {}, svg), plan: el('g', {}, svg), lines: el('g', {}, svg), candles: el('g', {}, svg), marks: el('g', {}, svg) };

    // vùng bão (BABYBUMP / ULTIMATE)
    if (sc.dual) {
      let s0 = -1;
      for (let i = 0; i <= n; i++) {
        const on = i < n && d.storm[i];
        if (on && s0 < 0) s0 = i;
        if (!on && s0 >= 0) { el('rect', { x: X(s0) - cw / 2, y: PADT - 8, width: (i - s0) * cw, height: H - PADT - PADB + 14, class: 's-storm' }, G.bg); if (i - s0 >= 4) badge(G.marks, X(s0) + 3, PADT + 3, '⛈ NO TRADE', 'gray', 'start'); s0 = -1; }
      }
    }
    marks.filter((m) => m.t === 'hi').forEach((m) => el('rect', { x: X(m.i) - cw * 0.7, y: PADT - 8, width: cw * 1.4, height: H - PADT - PADB + 14, class: m.dir > 0 ? 's-strip-up' : 's-strip-dn' }, G.bg));

    // mây
    for (let i = W0 + 1; i < n; i++) {
      if (sc.dual) {
        if (d.t1.dir[i] !== d.t1.dir[i - 1] || d.t2.dir[i] !== d.t2.dir[i - 1]) continue;
        const col = d.storm[i] ? V.storm : d.t1.dir[i] > 0 ? V.up : V.dn;
        el('polygon', { points: `${X(i - 1)},${Y(d.t1.line[i - 1])} ${X(i)},${Y(d.t1.line[i])} ${X(i)},${Y(d.t2.line[i])} ${X(i - 1)},${Y(d.t2.line[i - 1])}`, fill: col, opacity: d.storm[i] ? 0.3 : 0.18 }, G.cloud);
      } else {
        if (d.t1.dir[i] !== d.t1.dir[i - 1]) continue;
        el('polygon', { points: `${X(i - 1)},${Y(d.base[i - 1])} ${X(i)},${Y(d.base[i])} ${X(i)},${Y(d.t1.line[i])} ${X(i - 1)},${Y(d.t1.line[i - 1])}`, fill: d.base[i] > d.t1.line[i] ? 'var(--s-cup)' : 'var(--s-cdn)', opacity: 0.16 }, G.cloud);
      }
    }
    // đường Trailing
    const drawLine = (tr, cls, cu, cd) => {
      for (const s of [1, -1]) {
        let p = '';
        for (let i = W0; i < n; i++) { if (tr.dir[i] !== s) continue; const st = i === W0 || tr.dir[i - 1] !== s; p += (st ? 'M' : 'L') + X(i).toFixed(1) + ',' + Y(tr.line[i]).toFixed(1); if (i + 1 < n && tr.dir[i + 1] === s) p += 'L' + X(i + 1).toFixed(1) + ',' + Y(tr.line[i]).toFixed(1); }
        if (!p) continue;
        if (cls === 's-trail') el('path', { d: p, class: 's-glow', stroke: s > 0 ? cu : cd }, G.lines);
        el('path', { d: p, class: cls, stroke: s > 0 ? cu : cd }, G.lines);
      }
    };
    if (d.t2) drawLine(d.t2, 's-guard', V.t2up, V.t2dn);
    drawLine(d.t1, 's-trail', V.up, V.dn);
    if (!sc.dual) {
      let last = -9;
      for (let i = W0 + 2; i < n; i++) {
        const mv = d.t1.dir[i] === d.t1.dir[i - 1] && (d.t1.dir[i] > 0 ? d.t1.line[i] > d.t1.line[i - 1] + 1e-9 : d.t1.line[i] < d.t1.line[i - 1] - 1e-9);
        if (mv && i - last >= 3) { const x = X(i), y = Y(d.t1.line[i]); el('path', { d: `M${x},${y - 3.4}L${x + 3.4},${y}L${x},${y + 3.4}L${x - 3.4},${y}Z`, fill: d.t1.dir[i] > 0 ? V.up : V.dn }, G.lines); last = i; }
      }
      d.flips.forEach((i) => { if (i > W0) el('circle', { cx: X(i), cy: Y(d.t1.line[i]), r: 4, fill: d.t1.dir[i] > 0 ? V.up : V.dn, stroke: 'var(--s-panel)', 'stroke-width': 1.2 }, G.lines); });
    }
    // nến
    const hiBars = new Set(marks.filter((m) => m.t === 'hi' && sc.yellow !== false).map((m) => m.i));
    c.forEach((b, i) => {
      const up = b.c >= b.o, x = X(i), col = hiBars.has(i) ? 'var(--s-entry)' : up ? 'var(--s-cu)' : 'var(--s-cd)';
      const g = el('g', { opacity: sc.dual && d.storm[i] && !hiBars.has(i) ? 0.5 : 1 }, G.candles);
      el('line', { x1: x, x2: x, y1: Y(b.h), y2: Y(b.l), stroke: col, 'stroke-width': 1.1 }, g);
      const y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c));
      el('rect', { x: x - cw * 0.32, y: y1, width: cw * 0.64, height: Math.max(1.2, y2 - y1), fill: col, rx: 1 }, g);
    });
    // cột giá bên phải
    const tags = [];
    { const i = n - 1, u = d.t1.dir[i] > 0; tags.push({ y: Y(d.t1.line[i]), s: sc.dual ? 'T-SL1' : (u ? '🛡 T-SL ▲' : '🛡 T-SL ▼'), col: u ? V.up : V.dn }); }
    if (d.t2) { const i = n - 1, u = d.t2.dir[i] > 0; tags.push({ y: Y(d.t2.line[i]), s: 'T-SL2', col: u ? V.t2up : V.t2dn }); }

    marks.forEach((m) => {
      if (m.i !== undefined && (m.i < 0 || m.i >= n)) return;
      if (m.t === 'label') { const b = c[m.i], up = m.side !== 'dn'; sigLabel(G.marks, X(m.i), up ? Y(b.l) + 7 : Y(b.h) - 7, m.text, m.kind || (up ? 'buy' : 'sell'), up, m.strong); }
      else if (m.t === 'tag') badge(G.marks, X(m.i), Y(m.y), m.text, m.kind || 'win', m.anchor || 'middle');
      else if (m.t === 'block') { const b = c[m.i], top = Y(b.l) + 6; el('rect', { x: X(m.i) - 9, y: top, width: 18, height: 16, rx: 4, class: 's-badge s-gray' }, G.marks); txt(G.marks, X(m.i), top + 12, '⛔', { 'text-anchor': 'middle', 'font-size': 10 }); }
      else if (m.t === 'x') { const x = X(m.i), y = Y(m.y); el('path', { d: `M${x - 6},${y - 6}L${x + 6},${y + 6}M${x + 6},${y - 6}L${x - 6},${y + 6}`, stroke: m.kind === 'loss' ? V.loss : V.win, 'stroke-width': 2.8, 'stroke-linecap': 'round' }, G.marks); }
      else if (m.t === 'zone') { el('rect', { x: X(m.i0) - cw / 2, y: Y(m.top), width: X(m.i1) - X(m.i0) + cw, height: Math.max(2, Y(m.bot) - Y(m.top)), fill: m.color || V.up, 'fill-opacity': 0.22, stroke: m.color || V.up, 'stroke-width': 1.3, 'stroke-dasharray': '4 3', rx: 3 }, G.zone); }
      else if (m.t === 'plan') {
        const x0 = X(m.i) - cw / 2, x1 = X(n - 1) + cw / 2, z = (a, b2, cls) => el('rect', { x: x0, y: Math.min(Y(a), Y(b2)), width: x1 - x0, height: Math.abs(Y(a) - Y(b2)), class: cls }, G.plan);
        z(m.entry, m.sl, 's-risk'); z(m.entry, m.tp2, 's-reward');
        [[m.sl, V.loss, m.lsl || '🛑 F-SL'], [m.entry, V.ink, '▶ Entry'], [m.tp1, V.win, m.ltp1 || '🎯 TP1', 1], [m.tp2, V.win, m.ltp2 || '🎯 TP2']].forEach(([v, col, s, dash]) => {
          el('line', { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: col, 'stroke-dasharray': dash ? '5 4' : null, 'stroke-width': 1.2 }, G.plan);
          tags.push({ y: Y(v), s, col, plan: true });
        });
      } else if (m.t === 'text') txt(G.marks, X(m.i), Y(m.y), m.text, { class: 's-small s-halo', fill: m.color || 'var(--muted)', 'text-anchor': m.anchor || 'middle' });
      else if (m.t === 'ring') el('circle', { cx: X(m.i), cy: Y(m.y), r: m.r || 10, fill: 'none', stroke: m.color || V.gold, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, G.marks);
    });
    // dàn nhãn cột giá
    tags.sort((a, b) => a.y - b.y);
    for (let k = 1; k < tags.length; k++) if (tags[k].y - tags[k - 1].y < 18) tags[k].y = tags[k - 1].y + 18;
    for (let k = tags.length - 1; k >= 0; k--) { const lim = H - 10 - (tags.length - 1 - k) * 18; if (tags[k].y > lim) tags[k].y = lim; if (k < tags.length - 1 && tags[k + 1].y - tags[k].y < 18) tags[k].y = tags[k + 1].y - 18; }
    const tx = W - PADR + 5, wd = PADR - 9;
    tags.forEach((t) => {
      if (t.plan) { el('rect', { x: tx, y: t.y - 8.5, width: wd, height: 17, rx: 4, fill: 'var(--s-panel)', stroke: t.col, 'stroke-width': 1 }, G.marks); txt(G.marks, tx + 5, t.y + 4, t.s, { class: 's-small', fill: t.col }); }
      else { el('rect', { x: tx, y: t.y - 8.5, width: wd, height: 17, rx: 4, fill: t.col, opacity: 0.95 }, G.marks); txt(G.marks, tx + wd / 2, t.y + 4, t.s, { class: 's-tag-t', 'text-anchor': 'middle' }); }
    });
    fig.innerHTML = ''; fig.appendChild(svg);
    return svg;
  }
  function badge(g, x, y, s, kind, anchor) {
    const w = tw(s) + 12, x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    el('rect', { x: x0, y: y - 8.5, width: w, height: 17, rx: 4, class: 's-badge s-' + kind }, g);
    txt(g, x0 + w / 2, y + 4, s, { class: 's-badge-t s-bt-' + kind, 'text-anchor': 'middle' });
  }
  function sigLabel(g, x, y, lines, kind, up, strong) {
    const arr = Array.isArray(lines) ? lines : [lines], w = Math.max(...arr.map(tw)) + 14, h = arr.length * 13 + 7;
    const top = up ? y + 6 : y - 6 - h, cls = 's-lbl s-' + kind + (strong ? ' s-strong' : '');
    el('path', { d: up ? `M${x},${y} L${x - 5},${y + 6} L${x + 5},${y + 6} Z` : `M${x},${y} L${x - 5},${y - 6} L${x + 5},${y - 6} Z`, class: cls + ' s-arrow' }, g);
    el('rect', { x: x - w / 2, y: top, width: w, height: h, rx: 4, class: cls }, g);
    arr.forEach((s, k) => txt(g, x, top + 13.5 + k * 13, s, { class: 's-lbl-t', 'text-anchor': 'middle' }));
  }

  /* ---------- kịch bản ---------- */
  const firstFlip = (d, dir, from) => d.flips.find((i) => i >= (from || 0) && d.t1.dir[i] === dir) ?? -1;
  const after = (d, from, fn) => { for (let i = from + 1; i < d.c.length; i++) if (fn(d.c[i], i)) return i; return -1; };
  const clear = (d, from, dir) => { for (let i = Math.max(from, 8); i < d.c.length; i++) if (!d.storm[i] && d.t1.dir[i] === dir && d.t2.dir[i] === dir) return i; return -1; };
  const S = {};

  // AURORA Standard: 1st BREAK → TP1 → TP2
  S.standard = {
    candles: build(120, [[22, 104, 1.1], [8, 101, 1.0], [6, 106, 0.9], [22, 128, 1.0]], 31),
    marks: (d) => {
      const e = firstFlip(d, 1, 14), en = d.c[e].c, sl = d.t1.line[e], r = en - sl;
      const p = { t: 'plan', i: e, entry: en, sl, tp1: en + r, tp2: en + 2 * r };
      const t1 = after(d, e, (b) => b.h >= p.tp1), t2 = after(d, e, (b) => b.h >= p.tp2);
      return [{ t: 'hi', i: e, dir: 1 }, { t: 'label', i: e, text: ['⚡ 1st BREAK', 'BUY A · 84'], strong: true }, p,
        t1 > 0 ? { t: 'tag', i: t1, y: p.tp1 + r * 0.45, text: '✓ TP1' } : null,
        t2 > 0 ? { t: 'tag', i: t2, y: en + r * 0.35, text: '✓ +1.5R · TP2', anchor: 'end' } : null];
    },
  };
  // AURORA Pro: 1st BREAK → SMC RETEST vào vùng FVG
  S.pro = {
    m1: 6.5,
    candles: build(103, [[12, 97, 0.8], [3, 104.6, 0.3], [9, 108, 0.9], [7, 101.4, 0.7], [14, 112, 0.9]], 72,
      { 12: { o: 96.8, c: 97.4, h: 97.8, l: 96.4 }, 13: { o: 97.4, c: 102.4, h: 102.6, l: 97.2 }, 14: { o: 102.4, c: 104.8, h: 105.2, l: 100.4 }, 31: { o: 100.6, c: 102.2, h: 102.4, l: 99.6 } }),
    marks: (d) => {
      const top = d.c[14].l, bot = d.c[12].h, r = 31, en = d.c[r].c, sl = bot - 0.35, rr = en - sl, b = firstFlip(d, 1, 8);
      return [{ t: 'zone', i0: 13, i1: r, top, bot }, b > 0 ? { t: 'hi', i: b, dir: 1 } : null, b > 0 ? { t: 'label', i: b, text: ['💎 1st BREAK', 'BUY A · 81'], strong: true } : null,
        { t: 'label', i: r, text: ['🔁 SMC RETEST', 'BUY B · 72 · Q61'] }, { t: 'plan', i: r, entry: en, sl, tp1: en + rr, tp2: en + 2 * rr },
        { t: 'text', i: 22, y: bot - 0.9, text: 'FVG', color: 'var(--s-up)' }];
    },
  };
  // BABYBUMP: vùng bão khóa tín hiệu → nhồi lệnh Setup 1-4 khi trời quang
  S.babybump = {
    dual: true, yellow: false,
    candles: build(100, [[8, 100.6, 1.5], [14, 99.4, 1.6], [12, 104, 1.0], [5, 101.6, 0.8], [10, 108, 0.9], [5, 105.6, 0.8], [10, 112, 0.9]], 101),
    marks: (d) => {
      const out = []; let last = -9;
      for (let i = 10; i < d.c.length - 3; i++) if (d.storm[i] && d.storm[i - 1] && i - last >= 7) { out.push({ t: 'block', i }); last = i; }
      const a = clear(d, 18, 1), s1 = d.f2.find((i) => i > a + 2 && d.t2.dir[i] < 0);
      const b = clear(d, (s1 || 34) + 1, 1), s2 = d.f2.find((i) => i > b + 2 && d.t2.dir[i] < 0);
      const c3 = clear(d, (s2 || 46) + 1, 1);
      out.push({ t: 'hi', i: a, dir: 1 }, { t: 'label', i: a, text: ['B1', '68'] });
      if (s1) out.push({ t: 'x', i: s1, y: d.c[s1].c });
      if (b > 0) out.push({ t: 'hi', i: b, dir: 1 }, { t: 'label', i: b, text: ['B2·3', '71'] });
      if (s2) out.push({ t: 'x', i: s2, y: d.c[s2].c });
      if (c3 > 0) out.push({ t: 'hi', i: c3, dir: 1 }, { t: 'label', i: c3, text: ['BUY', '79'] });
      return out;
    },
  };
  // ULTIMATE: bão → 1st BREAK (AURORA) + BabyBump nhồi lệnh, TP1 chốt 60%
  S.ultimate = {
    dual: true,
    candles: build(100, [[14, 101, 1.2], [10, 100, 1.2], [12, 107, 0.9], [5, 105.4, 0.8], [14, 114, 0.9]], 141),
    marks: (d) => {
      const out = []; let last = -9;
      for (let i = 10; i < 24; i++) if (d.storm[i] && i - last >= 7) { out.push({ t: 'block', i }); last = i; }
      const e = clear(d, 22, 1); if (e < 0) return out;
      const en = d.c[e].c, sl = d.t1.line[e], r = en - sl, p = { t: 'plan', i: e, entry: en, sl, tp1: en + r, tp2: en + 2 * r, ltp1: '1R · 60%', ltp2: '2R' };
      const t1 = after(d, e, (b) => b.h >= p.tp1);
      const bb = clear(d, e + 8, 1);
      out.push({ t: 'hi', i: e, dir: 1 }, { t: 'label', i: e, text: ['⚡ 1st BREAK', 'BUY A · 83'], strong: true }, p);
      if (t1 > 0) out.push({ t: 'tag', i: t1, y: p.tp1 + r * 0.45, text: L('TP1 · chốt 60%', 'TP1 · 60% off') });
      if (bb > 0 && bb !== t1) out.push({ t: 'label', i: bb, text: ['B1', '72'] });
      return out;
    },
  };


  // AURORA: 1st BREAK SELL
  S.sell = {
    candles: build(100, [[20, 112, 1.0], [6, 113, 0.9], [22, 96, 1.1], [8, 99, 1.0]], 53),
    marks: (d) => {
      const e = firstFlip(d, -1, 16), en = d.c[e].c, sl = d.t1.line[e], r = sl - en;
      const p = { t: 'plan', i: e, entry: en, sl, tp1: en - r, tp2: en - 2 * r }, t1 = after(d, e, (b) => b.l <= p.tp1);
      return [{ t: 'hi', i: e, dir: -1 }, { t: 'label', i: e, side: 'dn', text: ['⚡ 1st BREAK', 'SELL B · 74'], kind: 'sell' }, p, t1 > 0 ? { t: 'tag', i: t1, y: p.tp1 - r * 0.45, text: '✓ TP1' } : null];
    },
  };
  // AURORA: SUNNY sau nhịp điều chỉnh
  S.sunny = {
    m1: 5.5,
    candles: build(100, [[16, 110, 0.9], [8, 106.6, 0.8], [3, 107, 0.6], [16, 116, 0.9]], 61),
    marks: (d) => {
      let k = -1; for (let i = 27; i < d.c.length; i++) if (d.t1.dir[i] === 1 && d.c[i].c > d.c[i - 1].h) { k = i; break; }
      const en = d.c[k].c, sl = d.t1.line[k], r = en - sl;
      return [{ t: 'label', i: k, text: ['☀ SUNNY', 'BUY · 72'] }, { t: 'plan', i: k, entry: en, sl, tp1: en + r, tp2: en + 2 * r }, { t: 'text', i: 22, y: d.c[22].h + 2.4, text: L('nhịp điều chỉnh', 'pullback'), color: 'var(--gold)' }];
    },
  };
  // AURORA: Pullback Entry cho nến Break dài
  S.pullback = {
    candles: build(110, [[20, 100, 1.0], [6, 101, 0.8], [1, 108.5, 0.4], [5, 104.6, 0.9], [14, 113, 1.0]], 91, { 26: { o: 101, c: 108.6, h: 109, l: 100.8 } }),
    marks: (d) => {
      const i = 26, b = d.c[i], lim = b.h - 0.5 * (b.h - b.l), f = after(d, i, (x) => x.l <= lim), sl = d.t1.line[i], r = lim - sl;
      const out = [{ t: 'hi', i, dir: 1 }, { t: 'label', i, text: ['⚡ 1st BREAK', 'BUY · 78', '⏳ LIMIT 50%'] }];
      if (f > 0) out.push({ t: 'ring', i: f, y: lim }, { t: 'plan', i: f, entry: lim, sl, tp1: lim + r, tp2: lim + 2 * r });
      return out;
    },
  };
  // AURORA Pro: SMC SWEEP + MSS
  S.sweep = {
    m1: 4.2,
    candles: build(100, [[16, 110, 1.0], [8, 105.2, 0.9], [4, 106.4, 0.8], [3, 104.8, 0.8], [6, 108.6, 0.6], [10, 114, 0.9]], 81, { 30: { l: 102.4 } }),
    marks: (d) => {
      const ph = Math.max(...d.c.slice(24, 30).map((b) => b.h));
      let m = -1; for (let i = 31; i < d.c.length; i++) if (d.c[i].c > ph) { m = i; break; }
      const sl = d.c[30].l - 0.3, en = d.c[m].c, r = en - sl;
      return [{ t: 'ring', i: 30, y: d.c[30].l + 0.3 }, { t: 'text', i: 28, y: d.c[30].l + 0.2, text: L('quét đáy', 'sweep'), color: 'var(--gold)', anchor: 'end' },
        { t: 'label', i: m, text: ['💧 SMC SWEEP', 'BUY · 66 · Q58'] }, { t: 'plan', i: m, entry: en, sl, tp1: en + r, tp2: en + 2 * r }];
    },
  };

  /* ---------- xuất SVG độc lập (data URI) cho băng chuyền "Giao diện thực tế" ---------- */
  const PAL = {
    aurora: '--s-up:#34B8D4;--s-dn:#C2185B;--s-cup:#36B4FD;--s-cdn:#D300FD;--s-entry:#FFEB3B;--s-strip-up:#00E5FF;--s-strip-dn:#FF1744;--s-cu:#26A69A;--s-cd:#EF5350;',
    bb: '--s-up:#00E676;--s-dn:#FF1744;--s-t2up:#FFD54F;--s-t2dn:#FF8A65;--s-storm:#8A93A6;--s-entry:#00E676;--s-strip-up:#00E676;--s-strip-dn:#FF1744;--s-cu:#00E676;--s-cd:#FF1744;',
    ult: '--s-up:#34B8D4;--s-dn:#C2185B;--s-t2up:#34B8D4;--s-t2dn:#C2185B;--s-storm:#8A93A6;--s-entry:#FFEB3B;--s-strip-up:#00E5FF;--s-strip-dn:#FF1744;--s-cu:#26A69A;--s-cd:#EF5350;',
  };
  const PAL_OF = { standard: 'aurora', pro: 'aurora', sell: 'aurora', sunny: 'aurora', pullback: 'aurora', sweep: 'aurora', babybump: 'bb', ultimate: 'ult' };
  const SVG_CSS = 'svg{--s-panel:#050B16;--s-win:#00E676;--s-loss:#FF1744;--text:#F0F6FF;--muted:#7E93B4;--gold:#F3BE62;--hairline:#15233D;--font-mono:"JetBrains Mono",ui-monospace,Consolas,monospace;font-family:"Be Vietnam Pro",system-ui,sans-serif}' +
    '.s-bg{fill:var(--s-panel)}.s-grid{stroke:var(--hairline);stroke-width:1;opacity:.6}.s-trail{fill:none;stroke-width:2.3;stroke-linejoin:round}.s-glow{fill:none;stroke-width:7;opacity:.15}.s-guard{fill:none;stroke-width:1.4;stroke-dasharray:2 3}' +
    '.s-storm{fill:var(--s-storm);opacity:.14}.s-strip-up{fill:var(--s-strip-up);opacity:.13}.s-strip-dn{fill:var(--s-strip-dn);opacity:.13}.s-risk{fill:var(--s-loss);opacity:.12}.s-reward{fill:var(--s-win);opacity:.09}' +
    '.s-small{font:600 10px var(--font-mono)}.s-halo{paint-order:stroke;stroke:var(--s-panel);stroke-width:3px}.s-tag-t{font:700 9.5px var(--font-mono);fill:#fff}.s-badge-t{font:700 10px var(--font-mono)}' +
    '.s-win{fill:var(--s-win);fill-opacity:.85;stroke:var(--s-win)}.s-bt-win{fill:#0B0E14}.s-gray{fill:#787B86;fill-opacity:.5;stroke:#9AA0AE}.s-bt-gray{fill:#fff}' +
    '.s-lbl{fill:var(--s-up);fill-opacity:.12;stroke:var(--s-up);stroke-width:1.2}.s-lbl.s-sell{fill:var(--s-dn);stroke:var(--s-dn)}.s-lbl.s-strong{fill-opacity:.3}.s-lbl.s-arrow{fill-opacity:.6;stroke:none}' +
    '.s-lbl-t{font:800 10px var(--font-mono);fill:var(--text);paint-order:stroke;stroke:var(--s-panel);stroke-width:3px}';
  function standalone(name, w, h) {
    const sc = S[name]; if (!sc) return null;
    const svg = render(document.createElement('div'), sc, [w, h]);
    svg.setAttribute('xmlns', NS); svg.setAttribute('width', w); svg.setAttribute('height', h);
    svg.setAttribute('style', PAL[PAL_OF[name] || 'aurora']);
    const st = document.createElementNS(NS, 'style'); st.textContent = SVG_CSS; svg.insertBefore(st, svg.firstChild);
    return new XMLSerializer().serializeToString(svg);
  }
  window.KZShow = { standalone, names: Object.keys(S) };

  /* ---------- vẽ khi cuộn tới, vẽ lại khi đổi ngôn ngữ ---------- */
  const figs = [...document.querySelectorAll('.kzs-fig[data-show]')];
  const draw = (f) => { const sc = S[f.dataset.show]; if (!sc) return; try { render(f, sc); f.dataset.done = '1'; } catch (e) { console.error('kz-showcase', f.dataset.show, e.message); } };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { draw(e.target); io.unobserve(e.target); } }), { rootMargin: '400px' });
    figs.forEach((f) => io.observe(f));
  } else figs.forEach(draw);
  document.addEventListener('kz:lang', () => figs.forEach((f) => { if (f.dataset.done) draw(f); }));
})();
