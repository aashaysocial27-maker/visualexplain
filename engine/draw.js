import { W, H, THEMES, captions, softmax, attention, clock, road, drive, fastest, heat, work } from './core.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out = x => 1 - (1 - cl(x)) ** 3, io = x => (x = cl(x), x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), mix = (a, b, k) => a + (b - a) * k;
export const FONTS = { VHead: 'head', VBody: 'body', VBodyB: 'bodyb', VMono: 'mono', VMath: 'math', VMathR: 'mathr' };
export async function loadFonts() { await Promise.all(Object.entries(FONTS).map(async ([n, f]) => document.fonts.add(await new FontFace(n, `url(/assets/fonts/${f}.woff2)`).load()))); }
const num = (x, d = 2) => (Math.abs(x) < .5 / 10 ** d ? 0 : x).toFixed(d).replace('-', '\u2212');

class Pen {
  constructor(g, c) { this.g = g; this.c = c; }
  a(alpha, fn) { if (alpha <= .003) return; const g = this.g, o = g.globalAlpha; g.globalAlpha = o * Math.min(1, alpha); fn(); g.globalAlpha = o; }
  text(s, x, y, { size = 32, font = 'VBody', color = this.c.text, align = 'left', max } = {}) {
    const g = this.g; g.font = `${size}px ${font}, sans-serif`; if (max) { const w = g.measureText(s).width; if (w > max) g.font = `${size * max / w}px ${font}, sans-serif`; }
    g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); return g.measureText(s).width;
  }
  measure(s, size, font = 'VBody') { this.g.font = `${size}px ${font}, sans-serif`; return this.g.measureText(s).width; }
  wrap(s, x, y, w, o = {}) { const size = o.size || 32, L = []; let cur = ''; for (const k of s.split(' ')) { const n = cur ? cur + ' ' + k : k; if (cur && this.measure(n, size, o.font) > w) { L.push(cur); cur = k; } else cur = n; } L.push(cur); L.forEach((l, i) => this.text(l, x, y + i * size * 1.35, o)); return L.length * size * 1.35; }
  box(x, y, w, h, { r = 10, fill, stroke, lw = 3, dash } = {}) { const g = this.g; g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, h / 2)); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); } }
  line(P, k = 1, { color = this.c.line, lw = 4, arrow = false, dash } = {}) {
    if (k <= 0) return; const g = this.g, L = segs(P), T = L.at(-1).to * cl(k); g.beginPath(); g.moveTo(...P[0]); let end = P[0], ang = 0;
    for (const s of L) { if (T <= s.from) break; const q = cl((T - s.from) / (s.to - s.from)); end = [mix(s.a[0], s.b[0], q), mix(s.a[1], s.b[1], q)]; ang = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); g.lineTo(...end); }
    g.strokeStyle = color; g.lineWidth = lw; g.lineJoin = 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
    if (arrow) { const z = lw * 3.2; g.save(); g.translate(...end); g.rotate(ang); g.beginPath(); g.moveTo(z * .35, 0); g.lineTo(-z, -z * .62); g.lineTo(-z, z * .62); g.closePath(); g.fillStyle = color; g.fill(); g.restore(); }
  }
  dot(x, y, r, color) { const g = this.g; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill(); }
  /** Matrix of numbers. k(i,j) gives reveal per cell. */
  mat(M, x, y, { cw = 104, ch = 56, color = this.c.emb, k = () => 1, rows, title, hot = () => 0, d = 2, size = 27 } = {}) {
    const mx = Math.max(1e-6, ...M.flat().map(Math.abs));
    if (title) this.a(k(0, 0), () => this.text(title, x + M[0].length * cw / 2, y - 30, { size: 30, font: 'VBodyB', color, align: 'center' }));
    M.forEach((r, i) => { if (rows) this.a(k(i, 0), () => this.text(rows[i], x - 18, y + ch * (i + .5), { size: 30, font: 'VBodyB', align: 'right' })); r.forEach((v, j) => this.a(k(i, j), () => {
      this.box(x + j * cw + 3, y + i * ch + 3, cw - 6, ch - 6, { r: 7, fill: this.c.panel }); this.a(.08 + .3 * Math.abs(v) / mx, () => this.box(x + j * cw + 3, y + i * ch + 3, cw - 6, ch - 6, { r: 7, fill: color }));
      if (hot(i, j)) this.a(hot(i, j), () => this.box(x + j * cw + 3, y + i * ch + 3, cw - 6, ch - 6, { r: 7, stroke: color, lw: 3 }));
      this.text(num(v, d), x + (j + .5) * cw, y + (i + .5) * ch + 1, { size, font: 'VMono', align: 'center' });
    })); });
  }
}
const segs = P => { let d = 0; return P.slice(1).map((b, i) => { const a = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = { a, b, from: d, to: d + l }; d += l; return s; }); };
const along = (P, k) => { const L = segs(P), T = L.at(-1).to * k, s = L.find(s => T <= s.to) || L.at(-1), q = (T - s.from) / (s.to - s.from || 1); return [mix(s.a[0], s.b[0], q), mix(s.a[1], s.b[1], q)]; };

/** Side text that changes with the narration. */
const steps = (P, s, t, x, y0, w) => (s.params.steps || s.params.temps || []).forEach((q, i, A) => { const e = A[i + 1] ? s.cue(A[i + 1].at) : Infinity, a = out((t - s.cue(q.at)) / .5) * (1 - out((t - e) / .25)); P.a(a, () => { const y = y0 + P.wrap(q.title || '', x, y0, w, { size: 50, font: 'VHead', color: P.c[q.c] || P.c.text }) + 14; P.wrap(q.text || '', x, y, w, { size: 34 }); }); });
/** Row of token tiles; a leading space is drawn as a dot. Returns tile centres. */
function chips(P, L, x, y, { size = 44, color = P.c.emb, k = () => 1, center, gap = 14, hot } = {}) {
  const show = L.map(w => w.replace(/^ /, '\u00b7')), ws = show.map(w => P.measure(w, size, 'VBodyB') + 44), T = ws.reduce((a, b) => a + b + gap, -gap); if (center) x -= T / 2; const h = size * 1.75;
  return show.map((w, i) => { const X = x; x += ws[i] + gap; P.a(k(i), () => { const q = typeof color === 'function' ? color(i) : color; P.box(X, y - h / 2, ws[i], h, { r: 12, fill: P.c.panel }); P.a(hot?.(i) ? .35 : .13, () => P.box(X, y - h / 2, ws[i], h, { r: 12, fill: q })); P.box(X, y - h / 2, ws[i], h, { r: 12, stroke: q }); P.text(w, X + ws[i] / 2, y + 2, { size, font: 'VBodyB', align: 'center' }); }); return X + ws[i] / 2; });
}

// ---------- diagram ----------
const KIND = { attention: 'att', feedforward: 'ff', norm: 'norm', embedding: 'emb', output: 'out', io: 'mute', data: 'emb', service: 'ff', model: 'att', store: 'norm' };
function edgePath(e, N) {
  const a = N[e.from], b = N[e.to], ca = [a.x + a.w / 2, a.y + a.h / 2], cb = [b.x + b.w / 2, b.y + b.h / 2];
  if (e.via) return e.via;
  if (Math.abs(ca[0] - cb[0]) < Math.min(a.w, b.w) / 2 && (a.y >= b.y + b.h || b.y >= a.y + a.h)) { const x = a.w < b.w ? ca[0] : cb[0]; return cb[1] < ca[1] ? [[x, a.y], [x, b.y + b.h + 5]] : [[x, a.y + a.h], [x, b.y - 5]]; }
  const r = cb[0] > ca[0], x1 = r ? a.x + a.w : a.x, x2 = r ? b.x - 5 : b.x + b.w + 5, m = (x1 + x2) / 2; return Math.abs(ca[1] - cb[1]) < 3 ? [[x1, ca[1]], [x2, cb[1]]] : [[x1, ca[1]], [m, ca[1]], [m, cb[1]], [x2, cb[1]]];
}
function bounds(ids, G) {
  const all = !ids?.length || ids.includes('all'), B = all ? [{ x: 0, y: 0, w: G.width, h: G.height }] : [...G.nodes, ...(G.groups || [])].filter(n => ids.includes(n.id));
  const max = 2.1 * Math.max(1, 1600 / G.width); if (!B.length) return { x: 0, y: 0, w: G.width, h: G.height, max };
  const x = Math.min(...B.map(b => b.x)), y = Math.min(...B.map(b => b.y)), pad = all ? 0 : 46;
  return { max, x: x - pad, y: y - pad, w: Math.max(...B.map(b => b.x + b.w)) - x + 2 * pad, h: Math.max(...B.map(b => b.y + b.h)) - y + 2 * pad };
}
const fit = r => ({ cx: r.x + r.w / 2, cy: r.y + r.h / 2, z: Math.min(1760 / r.w, 800 / r.h, r.max || 2.1) });
const lastFocus = s => (s.actions || []).filter(a => a.do === 'camera').map(a => a.ids).at(-1);
function camera(s, c, t, G) {
  const prev = c.scenes[s.i - 1]; let v = fit(bounds(s.transition === 'cut' && prev?.type === 'diagram' ? lastFocus(prev) : null, G));
  for (const a of (s.actions || []).filter(a => a.do === 'camera').sort((a, b) => s.cue(a.at) - s.cue(b.at))) { const n = fit(bounds(a.ids, G)); n.cx -= (a.shift || 0) / n.z; const k = io((t - s.cue(a.at)) / 1.3); v = { cx: mix(v.cx, n.cx, k), cy: mix(v.cy, n.cy, k), z: Math.exp(mix(Math.log(v.z), Math.log(n.z), k)) }; }
  return v;
}
function diagram(P, s, t, c, img) {
  const g = P.g, C = P.c, G = c.p.graph, N = Object.fromEntries(G.nodes.map(n => [n.id, n])), acts = (s.actions || []).map(a => ({ ...a, t: s.cue(a.at) })).sort((a, b) => a.t - b.t);
  const v = camera(s, c, t, G), morph = s.params.mode === 'rebuilt' ? 1 : s.params.mode === 'source' ? 0 : io((t - s.cue(s.cues?.morph)) / 1.4);
  const foc = acts.filter(a => (a.do === 'highlight' || a.do === 'clear') && a.t <= t); let hi = {}, dim = 0;
  if (foc.length) { const cur = foc.at(-1), pr = foc.at(-2), k = out((t - cur.t) / .5); const is = a => a?.do === 'highlight'; dim = mix(is(pr) ? 1 : 0, is(cur) ? 1 : 0, k); for (const i of pr?.ids || []) hi[i] = 1 - k; for (const i of cur.ids || []) hi[i] = Math.max(hi[i] || 0, k); }
  const rev = id => { const a = acts.find(a => a.do === 'reveal' && (a.ids.includes(id) || a.ids.includes('all'))); return a ? out((t - a.t - (a.ids.includes('all') ? G.nodes.findIndex(n => n.id === id) : a.ids.indexOf(id)) * .09) / .6) : 1; };
  g.save(); g.translate(W / 2, 505); g.scale(v.z, v.z); g.translate(-v.cx, -v.cy);
  if (img && morph < 1) P.a(1 - morph, () => {
    g.save(); g.beginPath(); g.roundRect(0, 0, G.width, G.height, 14); g.clip(); g.drawImage(img, 0, 0, G.width, G.height); g.restore();
    if (dim > 0) { P.a(dim * .62, () => { const m = new OffscreenCanvas(G.width, G.height), q = m.getContext('2d'); q.fillStyle = '#0b1114'; q.fillRect(0, 0, G.width, G.height); q.globalCompositeOperation = 'destination-out'; for (const n of [...G.nodes, ...(G.groups || [])]) if (hi[n.id]) { q.globalAlpha = hi[n.id]; q.beginPath(); q.roundRect(n.x - 8, n.y - 8, n.w + 16, n.h + 16, n.shape === 'circle' ? n.w : 12); q.fill(); } g.drawImage(m, 0, 0); });
      for (const n of [...G.nodes, ...(G.groups || [])]) if (hi[n.id]) P.a(hi[n.id], () => P.box(n.x - 8, n.y - 8, n.w + 16, n.h + 16, { r: n.shape === 'circle' ? 9999 : 12, stroke: '#f08a00', lw: 5, dash: [18, 10] })); }
  });
  if (morph > 0) P.a(morph, () => {
    for (const q of G.groups || []) { const k = (hi[q.id] ? 1 : mix(1, .35, dim)) * rev(q.id); P.a(k, () => { P.a(.5, () => P.box(q.x, q.y, q.w, q.h, { r: 20, fill: C.bg2 })); P.box(q.x, q.y, q.w, q.h, { r: 20, stroke: hi[q.id] ? C.text : C.line, lw: 2.5 }); P.text(q.label, q.x + 16, q.y + 19, { size: 19, font: 'VBodyB', color: C.mute }); }); }
    for (const e of G.edges) { const k = Math.min(rev(e.from), rev(e.to)) * rev(e.id), P2 = edgePath(e, N), F = acts.filter(a => a.do === 'flow' && a.t <= t && (a.ids.includes(e.id) || a.ids.includes('all'))).at(-1), stop = F ? acts.find(a => a.t > F.t && (a.do === 'highlight' || a.do === 'clear'))?.t ?? Infinity : 0, on = F ? out((t - F.t) / .5) * (1 - out((t - stop) / .4)) : 0, col = C[KIND[N[e.to].kind]] || C.text;
      P.a(Math.max(mix(1, .25, dim), on, hi[e.id] || 0), () => { P.line(P2, k, { color: C.line, lw: 3.5, arrow: true, dash: e.dashed ? [9, 7] : null }); const h = Math.max(on, hi[e.id] || 0); if (h) P.a(h, () => P.line(P2, k, { color: col, lw: 4.5, arrow: true }));
        if (on && k > .98) { const len = segs(P2).at(-1).to, n = Math.max(1, Math.round(len / 70)); for (let i = 0; i < n; i++) { const q = ((t * 105 / len) + i / n) % 1, [x, y] = along(P2, q); P.a(on * Math.min(1, q * 8, (1 - q) * 8), () => { P.a(.3, () => P.dot(x, y, 10, col)); P.dot(x, y, 5.5, C.text); }); } } }); }
    for (const n of G.nodes) { const k = rev(n.id), h = hi[n.id] || 0, col = C[KIND[n.kind]] || C.text; P.a(k * Math.max(mix(1, .22, dim), h), () => {
      g.save(); g.translate(n.x + n.w / 2, n.y + n.h / 2); const z = (.9 + .1 * k) * (1 + .03 * h); g.scale(z, z); g.translate(-n.w / 2, -n.h / 2);
      if (h) P.a(h * .3, () => P.box(-9, -9, n.w + 18, n.h + 18, { r: 16, fill: col }));
      if (n.kind === 'io') P.box(0, 0, n.w, n.h, { r: n.h, fill: C.bg2, stroke: C.line, lw: 2 }); else { P.box(0, 0, n.w, n.h, { r: 11, fill: C.panel }); P.a(.13 + .2 * h, () => P.box(0, 0, n.w, n.h, { r: 11, fill: col })); P.box(0, 0, n.w, n.h, { r: 11, stroke: col, lw: 2.5 }); }
      P.text(n.label, n.w / 2, n.h / 2 + 1, { size: n.size || 22, font: 'VBodyB', align: 'center', max: n.w - 14 }); g.restore(); }); }
  });
  g.restore();
  P.a(morph, () => { for (const [y0, y1] of [[850, 945], [135, 95]]) { const q = g.createLinearGradient(0, y0, 0, y1), bg = s.background || C.bg; q.addColorStop(0, bg + '00'); q.addColorStop(1, bg); g.fillStyle = q; if (y1 > y0) g.fillRect(0, y0, W, H - y0); else g.fillRect(0, 0, W, y0); } });
  for (const a of acts.filter(a => a.do === 'note' && a.t <= t)) { const end = acts.find(b => b.t > a.t && (b.do === 'note' || b.do === 'camera'))?.t ?? Infinity, k = out((t - a.t - .4) / .5) * (1 - out((t - end) / .3)); P.a(k, () => {
    const n = N[a.node], right = a.side !== 'left', nx = W / 2 + ((right ? n.x + n.w : n.x) - v.cx) * v.z, ny = 505 + (n.y + n.h / 2 - v.cy) * v.z, w = 460, x = right ? cl(nx + 70, 60, W - w - 60) : cl(nx - 70 - w, 60, W - w - 60), lines = a.text.split('\n'), h = lines.length * 40 + 40, y = cl(ny - h / 2, 140, 890 - h);
    P.line([[nx + (right ? 8 : -8), ny], [right ? x : x + w, y + h / 2]], 1, { color: C.text, lw: 2 }); P.box(x, y, w, h, { r: 12, fill: C.bg2, stroke: C.text, lw: 2 }); lines.forEach((l, i) => P.text(l, x + 24, y + 40 + i * 40, { size: i ? 27 : 29, font: i ? 'VBody' : 'VBodyB', color: i ? C.mute : C.text, max: w - 48 })); }); }
}

// ---------- equation layout ----------
function eq(P, parts, size, draw, X, Y, col) {
  let x = X; const f = r => r ? 'VMathR' : 'VMath';
  for (const p of parts) { const c = col(p), pd = size * (p.pad ?? .06); x += pd;
    if (p.frac) { const a = eq(P, p.frac[0], size * .8, 0, 0, 0, col), b = eq(P, p.frac[1], size * .8, 0, 0, 0, col), w = Math.max(a, b) + size * .2; if (draw) { eq(P, p.frac[0], size * .8, 1, x + (w - a) / 2, Y - size * .58, q => q.at ? col(q) : c); eq(P, p.frac[1], size * .8, 1, x + (w - b) / 2, Y + size * .62, q => c); P.line([[x, Y], [x + w, Y]], 1, { color: c, lw: 4 }); } x += w; }
    else if (p.sqrt) { const w = eq(P, p.sqrt, size, 0, 0, 0, col), k = size; if (draw) { P.line([[x, Y + k * .1], [x + k * .15, Y + k * .02], [x + k * .3, Y + k * .42], [x + k * .48, Y - k * .52], [x + k * .55 + w, Y - k * .52]], 1, { color: c, lw: Math.max(3, k * .045) }); eq(P, p.sqrt, size, 1, x + k * .5, Y, () => c); } x += w + k * .58; }
    else { const w = P.measure(p.t, size, f(p.r)); if (draw) P.text(p.t, x, Y, { size, font: f(p.r), color: c }); x += w; for (const [s, dy] of [[p.sup, -.36], [p.sub, .3]]) if (s) { const q = P.measure(s, size * .6, f(p.r)); if (draw) P.text(s, x + 3, Y + dy * size, { size: size * .6, font: f(p.r), color: c }); if (!(p.sup && p.sub && s === p.sup)) x += q + 4; } }
    x += pd; }
  return x - X;
}

// ---------- scenes ----------
const S = {
  diagram,
  title(P, s, t, c) {
    const { heading, kicker, words } = s.params, C = P.c, k = out(t / .9);
    P.a(k, () => { P.text(kicker || '', 150, 235, { size: 36, color: C.att, font: 'VBodyB' }); });
    heading.split('\n').forEach((l, i) => P.a(out((t - .15 - i * .15) / .8), () => P.text(l, 146, 345 + i * 130 + 30 * (1 - out((t - .15 - i * .15) / .8)), { size: 128, font: 'VHead' })));
    const y = 850, sz = 46, gap = s.params.gap ?? 60, ws = words.map(w => P.measure(w, sz, 'VBodyB')); let x = 150; const cx = ws.map(w => { const m = x + w / 2; x += w + gap; return m; }), scale = Math.min(1, 1620 / (x - gap - 150));
    const g = P.g; g.save(); g.translate(150, y); g.scale(scale, scale); g.translate(-150, -y);
    const t0 = s.cue(s.cues?.arcs), hub = s.params.hub ?? words.length - 1, wt = softmax(words.map((_, i) => i === hub ? -.5 : (s.params.weights?.[i] ?? 1 / (1 + Math.abs(hub - i)))));
    words.forEach((w, i) => { if (i !== hub) { const q = io((t - t0 - i * .12) / 1); if (q > 0) P.a(.35 + wt[i] * 1.6, () => { const a = cx[hub], b = cx[i], h = Math.min(210, 50 + Math.abs(a - b) * .24), pts = Array.from({ length: 41 }, (_, j) => { const u = j / 40; return [mix(a, b, u), y - 42 - h * 4 * u * (1 - u) * .75]; }); P.line(pts, q, { color: C.att, lw: 2 + wt[i] * 26 }); }); } P.a(out((t - .5 - i * .06) / .5), () => P.text(w, cx[i], y, { size: sz, font: 'VBodyB', align: 'center', color: i === hub && t > t0 ? C.att : C.text })); });
    g.restore();
  },
  tokens(P, s, t, c, _, at) {
    const C = P.c, { tokens, E } = c.d, n = tokens.length, y0 = 330, gap = 170;
    P.a(out(t / .6), () => P.text(tokens.join(' '), W / 2, 210, { size: 64, font: 'VBodyB', align: 'center' }));
    tokens.forEach((w, i) => { const y = y0 + i * gap, a = out((t - at('split') - i * .2) / .6), b = t - at('vectors') - i * .35; P.a(a, () => { P.box(230, y, 230, 92, { r: 14, fill: C.panel, stroke: C.emb }); P.text(w, 345, y + 47, { size: 44, font: 'VBodyB', align: 'center' }); P.text(`token ${i + 1}`, 345, y + 118, { size: 25, color: C.mute, align: 'center' }); }); P.line([[480, y + 46], [690, y + 46]], out(b / .5), { arrow: true, color: C.emb });
      P.mat([E[i]], 720, y, { cw: 170, ch: 92, size: 38, k: (_, j) => out((b - .3 - j * .1) / .4) }); });
    P.a(out((t - at('note')) / .6), () => { P.wrap(s.params.note1 || '', 1460, 440, 380, { size: 34, font: 'VBodyB', color: C.emb }); P.wrap(s.params.note2 || '', 1460, 550, 380, { size: 29, color: C.mute }); });
  },
  positional(P, s, t, c, _, at) {
    const C = P.c, { tokens, E, P: PE, X } = c.d, d = E[0].length, cols = [C.att, C.emb, C.ff, C.out], k = t - at('waves'), x0 = 330, w = 1260, y0 = 270, pm = 8;
    P.a(out((t - .2) / .6) * (1 - out((k + .3) / .3)), () => { P.text(tokens.join('  '), W / 2, 400, { size: 72, font: 'VBodyB', align: 'center' }); P.text('looks the same to attention as', W / 2, 500, { size: 34, color: C.mute, align: 'center' }); P.text([...tokens].reverse().join('  '), W / 2, 600, { size: 72, font: 'VBodyB', align: 'center', color: C.att }); });
    P.a(out(k / .5), () => { P.line([[x0, y0], [x0 + w, y0]], 1, { lw: 2 }); [['+1', -80], ['\u22121', 80]].forEach(([l, y]) => P.text(l, x0 - 20, y0 + y, { size: 25, align: 'right', color: C.mute, font: 'VMono' })); P.text('position', x0 + w + 20, y0, { size: 26, color: C.mute }); });
    for (let j = 0; j < d; j++) { const pts = Array.from({ length: 161 }, (_, q) => { const p = q / 160 * pm, a = p / 10000 ** (2 * Math.floor(j / 2) / d); return [x0 + q / 160 * w, y0 - 80 * (j % 2 ? Math.cos(a) : Math.sin(a))]; }); P.a(k > 0 ? 1 : 0, () => P.line(pts, io((k - j * .2) / 1.6), { color: cols[j % 4], lw: 4 })); }
    const v = t - at('values'); tokens.forEach((w2, i) => P.a(out((v - i * .2) / .4), () => { const x = x0 + i / pm * w; P.line([[x, y0 - 95], [x, y0 + 95]], 1, { color: C.text, lw: 2, dash: [7, 6] }); P.text(String(i), x, y0 + 120, { size: 26, font: 'VMono', align: 'center' }); PE[i].forEach((q, j) => P.dot(x, y0 - 80 * q, 8, cols[j % 4])); }));
    const y = 560, cw = 100, ch = 76, a = t - at('add'); P.mat(E, 190, y, { cw, ch, rows: tokens, title: 'Embedding', k: () => out(v / .5) }); P.a(out(v / .5), () => P.text('+', 640, y + 114, { size: 60, align: 'center' }));
    P.mat(PE, 690, y, { cw, ch, title: 'Position', color: C.att, k: i => out((v - .3 - i * .2) / .5) }); P.a(out(a / .4), () => P.text('=', 1140, y + 114, { size: 60, align: 'center' })); P.mat(X, 1190, y, { cw: 118, ch, title: 'What the encoder receives', color: C.text, k: (i, j) => out((a - i * .2 - j * .08) / .4) });
  },
  qkv(P, s, t, c, _, at) {
    const C = P.c, D = c.d; P.mat(D.X, 210, 420, { cw: 105, ch: 72, rows: D.tokens, title: 'Input X', color: C.text, k: () => out((t - at('input')) / .5) });
    [['q', 'Q', 'Query', 'what am I looking for?', C.att], ['k', 'K', 'Key', 'what do I offer?', C.ff], ['v', 'V', 'Value', 'what do I pass on?', C.emb]].forEach(([cue, L, name, ask, col], i) => { const k = t - at(cue), y = 165 + i * 250; P.line([[650, 528], [720, 528], [720, y + 92], [790, y + 92]], out(k / .6), { color: col, arrow: true });
      P.mat(D['W' + L], 810, y, { cw: 92, ch: 46, size: 24, d: 1, color: col, k: () => out((k - .3) / .5) }); P.a(out((k - .3) / .5), () => P.text(`weights W${L}`, 902, y + 206, { size: 25, color: C.mute, align: 'center' })); P.a(out((k - .7) / .4), () => P.text('=', 1050, y + 92, { size: 52, align: 'center' })); P.mat(D[L], 1100, y + 8, { cw: 110, ch: 56, color: col, k: (a, b) => out((k - .8 - a * .15 - b * .08) / .4) });
      P.a(out((k - 1) / .5), () => { P.text(name, 1370, y + 66, { size: 44, font: 'VHead', color: col }); P.text(ask, 1370, y + 118, { size: 30, color: C.mute }); }); });
  },
  attention(P, s, t, c, _, at) {
    const C = P.c, D = c.d, r = s.params.row, A = attention(D.Q, D.K, D.V, r), n = D.tokens.length, y0 = 375, rh = 118, Y = i => y0 + i * rh, K = (q, i) => out((t - at(q) - i * .22) / .45);
    P.a(K('query', 0), () => { P.text(`Query from "${D.tokens[r]}"`, 150, 190, { size: 38, font: 'VBodyB', color: C.att }); P.mat([D.Q[r]], 560, 160, { cw: 130, ch: 62, color: C.att, size: 31 }); });
    const cols = [['scores', 'Key', 390], ['scores', 'q \u00b7 k', 640], ['scale', `\u00f7 \u221a${D.K[0].length}`, 830], ['softmax', 'Softmax weight', 1130], ['sum', 'Value', 1560]]; cols.forEach(([q, l, x]) => P.a(K(q, 0), () => P.text(l, x, y0 - 50, { size: 30, color: C.mute, align: 'center' }))); 
    D.tokens.forEach((w, i) => { const y = Y(i), best = A.weights[i] === Math.max(...A.weights); P.a(K('query', i), () => { P.text(w, 250, y + 40, { size: 38, font: 'VBodyB', align: 'right' }); P.line([[150, y + 98], [1740, y + 98]], 1, { lw: 1.5 }); });
      P.mat([D.K[i]], 285, y + 9, { cw: 105, ch: 62, color: C.ff, k: () => K('scores', i) }); P.a(K('scores', i), () => P.text(num(A.scores[i]), 640, y + 40, { size: 36, font: 'VMono', align: 'center' })); P.a(K('scale', i), () => P.text(num(A.scaled[i]), 830, y + 40, { size: 36, font: 'VMono', align: 'center' }));
      const q = K('softmax', i); P.a(q, () => { P.box(960, y + 16, 260, 48, { r: 8, fill: C.bg2 }); P.box(960, y + 16, Math.max(8, 260 * A.weights[i] * q), 48, { r: 8, fill: best ? C.att : C.norm }); P.text((A.weights[i] * 100).toFixed(1) + '%', 1240, y + 41, { size: 34, font: 'VMono', color: best ? C.att : C.text }); });
      P.a(K('sum', i), () => { P.text('\u00d7', 1420, y + 40, { size: 40, align: 'center' }); P.mat([D.V[i]], 1455, y + 9, { cw: 105, ch: 62, color: C.emb }); }); });
    P.a(K('sum', n + 1), () => { const y = Y(n) + 30; P.text(`New vector for "${D.tokens[r]}" = weighted sum of the values`, 1410, y + 40, { size: 36, align: 'right' }); P.mat([A.output], 1450, y + 6, { cw: 110, ch: 68, size: 31, color: C.att, hot: () => 1 }); });
  },
  equation(P, s, t, c) {
    const C = P.c, { parts, size = 104, foot } = s.params, L = parts.flatMap(p => [...(p.frac ? p.frac.flat() : []), p]).filter(p => p.at).sort((a, b) => s.cue(a.at) - s.cue(b.at)), act = L.filter(p => s.cue(p.at) <= t).at(-1), col = p => p === act || p.keep ? C[p.c] || C.text : p.at && s.cue(p.at) < t ? C[p.c] || C.text : C.text, w = eq(P, parts, size, 0, 0, 0, col), z = Math.min(size, size * 1640 / w), w2 = w * z / size;
    P.a(out(t / .8), () => eq(P, parts, z, 1, (W - w2) / 2, 370, col));
    L.forEach((p, i) => P.a(out((t - s.cue(p.at)) / .5) * (p === act ? 1 : .55), () => { const cw = 1640 / L.length, x = 140 + cw * i; P.box(x + 6, 590, 6, 200, { r: 3, fill: C[p.c] }); P.text(p.name, x + 32, 615, { size: 34, font: 'VBodyB', color: C[p.c], max: cw - 40 }); P.wrap(p.why, x + 32, 668, cw - 60, { size: 29, color: C.text }); }));
    if (foot) P.a(out((t - .8) / .6), () => P.text(foot, W / 2, 850, { size: 27, color: C.mute, align: 'center' }));
  },
  heads(P, s, t, c, _, at) {
    const C = P.c, ws = s.params.words, n = ws.length, cell = 38, rules = [(i, j) => j === i - 1, (i, j) => j === i, (i, j) => j === i + 1, (i, j) => j === 0, (i, j) => Math.abs(i - j) === 2, (i, j) => j === n - 1, (i, j) => j === 1, (i, j) => Math.abs(i - j) === 1], cs = [C.att, C.ff, C.emb, C.out], cat = out((t - at('concat')) / .8);
    rules.forEach((r, h) => { const x = 175 + (h % 4) * 420, y = 165 + Math.floor(h / 4) * 325, k = out((t - .2 - h * .1) / .5), q = t - at('patterns') - h * .12; P.a(k, () => { P.text(`Head ${h + 1}`, x + n * cell / 2, y - 8, { size: 28, font: 'VBodyB', align: 'center', color: cs[h % 4] }); for (let i = 0; i < n; i++) { const p = softmax(ws.map((_, j) => r(i, j) ? 2.2 : 0)); for (let j = 0; j < n; j++) { P.box(x + j * cell + 1.5, y + 18 + i * cell + 1.5, cell - 3, cell - 3, { r: 5, fill: C.panel }); P.a(out((q - i * .06) / .5) * p[j] * 1.25, () => P.box(x + j * cell + 1.5, y + 18 + i * cell + 1.5, cell - 3, cell - 3, { r: 5, fill: cs[h % 4] })); } } if (h % 4 === 0) ws.forEach((w, i) => P.text(w, x - 12, y + 18 + (i + .5) * cell, { size: 23, align: 'right', color: C.mute })); }); });
    P.a(cat, () => { for (let h = 0; h < 8; h++) { const x = 420 + h * 90, a = out((t - at('concat') - h * .1) / .5); P.a(a, () => { P.box(x + 2, 822 - 30 * (1 - a), 86, 54, { r: 6, fill: cs[h % 4] }); P.text('64', x + 45, 850 - 30 * (1 - a), { size: 27, font: 'VMono', align: 'center', color: C.dark }); }); } P.text('8 \u00d7 64 = 512 numbers per token', 1175, 850, { size: 34, font: 'VBodyB' }); });
  },
  network(P, s, t, c, _, at) {
    const C = P.c, Z = s.params.sizes, ns = s.params.nodes || [6, 13, 6], xs = [400, 960, 1520], ys = ns.map((n, l) => Array.from({ length: n }, (_, i) => 490 + (i - (n - 1) / 2) * (l === 1 ? 52 : 86))), q = ['input', 'expand', 'output'].map(k => t - at(k));
    for (let l = 0; l < 2; l++) ys[l].forEach((a, i) => ys[l + 1].forEach((b, j) => { const k = out((q[l + 1] - i * .04) / .7); P.a(k * .22, () => P.line([[xs[l], a], [mix(xs[l], xs[l + 1], k), mix(a, b, k)]], 1, { color: C.ff, lw: 1.5 })); if ((i * 5 + j * 3) % 7 === 0 && q[l + 1] > .7) { const u = (t * .7 + (i * 3 + j) * .17) % 1; P.a(Math.sin(u * Math.PI), () => P.dot(mix(xs[l], xs[l + 1], u), mix(a, b, u), 5, C.text)); } }));
    ys.forEach((Y, l) => Y.forEach((y, i) => { const k = out((q[l] - i * .04) / .5), off = l === 1 && (i * 7) % 3 === 0 && q[1] > 1.2; P.a(k * (off ? .3 : 1), () => { P.dot(xs[l], y, l === 1 ? 19 : 26, C.panel); P.g.lineWidth = 3; P.g.strokeStyle = C.ff; P.g.stroke(); P.a(off ? 0 : .3 + .35 * Math.sin(i * 2.1 + l + t) ** 2, () => P.dot(xs[l], y, l === 1 ? 19 : 26, C.ff)); }); }));
    (s.params.labels || ['Input', 'Expand + ReLU', 'Project back']).forEach((l, i) => P.a(out(q[i] / .5), () => { P.text(l, xs[i], i === 1 ? 130 : 205, { size: 31, font: 'VBodyB', align: 'center', color: C.ff }); P.text(s.params.notes?.[i] ?? `${Z[i].toLocaleString('en-US')} numbers`, xs[i], i === 1 ? 850 : 765, { size: 30, font: 'VMono', align: 'center' }); }));
  },
  stack(P, s, t, c, _, at) {
    const C = P.c, n = s.params.count, g = P.g, a = .62 + Math.sin(t * .25) * .16, pr = (x, y, z) => { const X = x * Math.cos(a) - z * Math.sin(a), Zz = x * Math.sin(a) + z * Math.cos(a), k = 1400 / (1400 + Zz); return [700 + X * k, 775 - y * k - Zz * .32 * k]; }, sx = 300, sz = 190, gap = 96, b = t - at('build'), ps = t - at('pass'), poly = (q, fill, st) => { g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = fill; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = 2.5; g.stroke(); } };
    const lvl = ps > 0 ? (ps * .95) % (n + 1.2) - .5 : -9;
    const beam = (y0, y1) => { for (let i = 0; i < 3; i++) P.line([pr((i - 1) * 120, y0, 0), pr((i - 1) * 120, y1, 0)], 1, { color: C.att, lw: 7 }); };
    if (ps > 0) P.a(.9, () => beam(-70, cl(lvl, -.7, 0) * gap));
    for (let i = 0; i < n; i++) { const k = out((b - i * .22) / .6), y = i * gap + 60 * (1 - k), hit = Math.exp(-((lvl - i) ** 2) * 5), th = 40; P.a(k, () => { const Q = h => [pr(-sx, y + h, -sz), pr(sx, y + h, -sz), pr(sx, y + h, sz), pr(-sx, y + h, sz)], lo = Q(0), up = Q(th), F = [0, 1, 2, 3].map(j => [lo[j], lo[(j + 1) % 4], up[(j + 1) % 4], up[j]]).sort((p, q) => Math.max(p[0][1], p[1][1]) - Math.max(q[0][1], q[1][1])).slice(-2); F.forEach(f => { poly(f, C.bg2, C.line); P.a(.25 + .5 * hit, () => poly(f, C.att)); }); poly(up, C.panel, hit > .3 ? C.att : C.line); P.a(.12 + .55 * hit, () => poly(up, C.att)); P.text(`Layer ${i + 1}`, Math.max(...up.map(p => p[0])) + 26, (up[1][1] + up[2][1]) / 2 + 14, { size: 27, color: hit > .3 ? C.text : C.mute, font: 'VBodyB' }); }); if (ps > 0 && lvl > i + .2) P.a(.9, () => beam(y + th, mix(y + th, y + gap, cl((lvl - i - .2) / .6)))); }
    P.a(out((t - at('note')) / .6), () => { P.text(s.params.noteTitle || '', 1290, 400, { size: 44, font: 'VHead', color: C.att }); P.wrap(s.params.note || '', 1290, 470, 470, { size: 32, color: C.text }); });
  },
  mask(P, s, t, c, _, at) {
    const C = P.c, { words, scores } = s.params, n = words.length, cw = 170, ch = 118, x0 = 560, y0 = 250, m = t - at('mask'), q = out((t - at('softmax')) / .7), prob = scores.map((r, i) => softmax(r.map((v, j) => j > i ? -Infinity : v)));
    words.forEach((w, i) => P.a(out((t - at('grid') - i * .1) / .5), () => { P.text(w, x0 - 26, y0 + (i + .5) * ch, { size: 36, font: 'VBodyB', align: 'right' }); P.text(w, x0 + (i + .5) * cw, y0 - 34, { size: 32, align: 'center', color: C.mute }); }));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) P.a(out((t - at('grid') - (i + j) * .08) / .5), () => { const x = x0 + j * cw + 5, y = y0 + i * ch + 5, k = j > i ? out((m - (i + j) * .08) / .5) : 0; P.box(x, y, cw - 10, ch - 10, { r: 10, fill: C.panel }); if (j <= i) P.a(q * prob[i][j] * .8, () => P.box(x, y, cw - 10, ch - 10, { r: 10, fill: C.att })); if (k) P.a(k, () => { P.box(x, y, cw - 10, ch - 10, { r: 10, fill: C.bg2, stroke: C.out, lw: 2, dash: [8, 6] }); });
      const X = x + cw / 2 - 5, Yy = y + ch / 2 - 4; P.a((1 - k) * (1 - q), () => P.text(num(scores[i][j], 1), X, Yy, { size: 34, font: 'VMono', align: 'center' })); P.a(k * (1 - q), () => P.text('\u2212\u221e', X, Yy, { size: 38, font: 'VMathR', align: 'center', color: C.out })); P.a(q, () => P.text(j > i ? '0%' : Math.round(prob[i][j] * 100) + '%', X, Yy, { size: 34, font: 'VMono', align: 'center', color: j > i ? C.mute : C.text })); });
    P.a(out((t - at('grid')) / .5), () => { P.text('Each row looks at the words in the columns', x0 + n * cw / 2, y0 + n * ch + 48, { size: 28, color: C.mute, align: 'center' }); }); P.a(out(m / .5), () => P.wrap('Future words are blocked', 1310, 330, 380, { size: 40, font: 'VHead', color: C.out })); P.a(q, () => P.wrap('After softmax, every row still adds up to 100%', 1310, 560, 400, { size: 34 }));
  },
  bars(P, s, t, c, _, at) {
    const C = P.c, { words, logits } = s.params, pr = softmax(logits), mx = Math.max(...logits.map(Math.abs)), best = pr.indexOf(Math.max(...pr)), pk = out((t - at('pick')) / .5); P.a(out((t - at('logits')) / .5), () => P.text(s.params.heads?.[0] || 'Logits (raw scores)', 420, 175, { size: 34, font: 'VBodyB', color: C.mute })); P.a(out((t - at('probs')) / .5), () => P.text(s.params.heads?.[1] || 'Softmax probabilities', 1090, 175, { size: 34, font: 'VBodyB', color: C.out }));
    words.forEach((w, i) => { const y = 235 + i * (620 / words.length), h = 74, a = out((t - at('logits') - i * .1) / .6), b = out((t - at('probs') - i * .1) / .8), hot = i === best ? pk : 0; P.a(a * (pk ? mix(1, i === best ? 1 : .4, pk) : 1), () => { if (hot) P.a(hot * .16, () => P.box(130, y - 14, 1660, h + 28, { r: 16, fill: C.out })); P.text(w, 370, y + h / 2, { size: 44, font: 'VBodyB', align: 'right' }); P.box(420, y, 400 * Math.abs(logits[i]) / mx * a + 4, h, { r: 9, fill: C.norm }); P.text(num(logits[i], 1), 440 + 400 * Math.abs(logits[i]) / mx * a, y + h / 2, { size: 34, font: 'VMono' }); P.a(b, () => { P.box(1090, y, 480 * pr[i] * b + 4, h, { r: 9, fill: C.out }); P.text((pr[i] * 100 * b).toFixed(1) + '%', 1112 + 480 * pr[i] * b, y + h / 2, { size: 36, font: 'VMono' }); }); }); });
  },
  rings(P, s, t) {
    const C = P.c, { rings, steps = [], drops = [], built } = s.params, n = rings.length, cols = [C.att, C.out, '#b79af0', C.emb, C.text, C.ff], X = 545, bot = 890, R = rings.map((_, i) => 368 * (1 - i * .74 / Math.max(1, n - 1))), Y = R.map((r, i) => bot - r - i * 4), st = steps.map(q => ({ ...q, t: s.cue(q.at) })), cur = st.filter(q => q.t <= t).at(-1), prev = st[st.indexOf(cur) - 1], k = cur ? out((t - cur.t) / .6) : 0, lit = (q, i) => !q || q.ring === -1 || q.ring === undefined || q.ring === i ? 0 : 1;
    rings.forEach((r, i) => { const b = built ? -Infinity : (st.find(q => q.ring === i)?.t ?? 0), a = out((t - b) / .7), z = .85 + .15 * a, rr = R[i] * z, y = Y[i] + R[i] - rr, dim = mix(lit(prev, i), lit(cur, i), k) * .6; P.a(a, () => { P.dot(X, y, rr, C.bg); P.dot(X, y, rr - 4, cols[i % 6]); P.a(dim, () => P.dot(X, y, rr - 3, C.bg)); const last = i === n - 1, ty = last ? y : y - rr + (R[i] - R[i + 1]) + 2; P.text(r, X, ty, { size: 34, font: 'VBodyB', align: 'center', color: dim > .3 ? C.text : C.dark, max: last ? rr * 1.6 : 330 }); }); });
    st.forEach((q, i) => { const e = st[i + 1]?.t ?? Infinity, a = out((t - q.t - .15) / .5) * (1 - out((t - e) / .25)); P.a(a, () => { const col = q.ring >= 0 ? cols[q.ring % 6] : C.text, x = 1040; let y = 300 + 24 * (1 - out((t - q.t - .15) / .6)); if (q.over) P.text(q.over, x, y - 62, { size: 30, font: 'VBodyB', color: C.mute }); y += P.wrap(q.title, x, y, 760, { size: 62, font: 'VHead', color: col }) + 14; y += P.wrap(q.text || '', x, y, 740, { size: 38 }) + 34; if (q.eg) { P.box(x, y - 24, 6, 104, { r: 3, fill: col }); P.wrap(q.eg, x + 30, y, 700, { size: 33, color: C.mute }); } }); });
    drops.forEach((q, i) => { const a = out((t - s.cue(q.at)) / .5), f = io((t - s.cue(q.settle)) / .8), y = 205 + i * (660 / drops.length), x = 1090, i2 = q.ring + 1, last = q.ring === n - 1, ang = -.62, rm = last ? R[q.ring] * .62 : (R[q.ring] + R[i2]) / 2, cy = last ? Y[q.ring] : (Y[q.ring] + Y[i2]) / 2, px = X + rm * Math.cos(ang), py = cy + rm * Math.sin(ang), col = cols[q.ring % 6]; P.a(a, () => { P.box(x, y, 730, 100, { r: 14, fill: C.panel, stroke: f > .9 ? col : C.line }); P.text(q.label, x + 28, y + 51, { size: 38, font: 'VBodyB', max: 370 }); P.a(1 - f, () => P.text('?', x + 690, y + 51, { size: 46, font: 'VHead', color: C.mute, align: 'right' })); P.a(f, () => P.text(rings[q.ring], x + 700, y + 51, { size: 32, font: 'VBodyB', color: col, align: 'right', max: 290 })); }); if (f > 0) { P.line([[x, y + 50], [px, py]], f, { color: C.bg, lw: 9 }); P.line([[x, y + 50], [px, py]], f, { color: C.text, lw: 3 }); P.a(out((f - .8) * 5), () => { P.dot(px, py, 15, C.bg); P.dot(px, py, 9, C.text); }); } });
  },
  compare(P, s, t, c, _, at) {
    const C = P.c, { rows, counts, unit, note } = s.params, cs = [C.ff, C.emb, C.att, C.out], top = Math.max(...rows.map(r => r.rate)) * Math.max(...counts.map(q => q.n)); let n = counts[0].n; for (const q of counts.slice(1)) n = Math.exp(mix(Math.log(n), Math.log(q.n), io((t - s.cue(q.at)) / 2.2)));
    const live = counts.slice(1).some(q => { const k = (t - s.cue(q.at)) / 2.2; return k > 0 && k < 1; }), shown = live ? Math.round(+n.toPrecision(2)) : Math.round(n); P.a(out((t - s.cue(counts[0].at)) / .5), () => { const w = P.text(shown.toLocaleString('en-US'), 150, 210, { size: 84, font: 'VHead' }); P.text(unit, 150 + w + 28, 220, { size: 38, color: C.mute }); });
    rows.forEach((r, i) => { const a = out((t - s.cue(r.at)) / .6), y = 330 + i * (430 / rows.length), v = r.rate * n, col = cs[(i + 4 - rows.length) % 4]; P.a(a, () => { P.text(r.label, 150, y + 40, { size: 40, font: 'VBodyB' }); P.box(500, y, 960, 80, { r: 10, fill: C.bg2 }); P.box(500, y, Math.max(6, 960 * v / top * a), 80, { r: 10, fill: col }); P.text(v < .995 ? 'under $1' : '$' + Math.round(v).toLocaleString('en-US'), 1500, y + 42, { size: 48, font: 'VHead', color: col }); }); });
    P.a(out((t - at('note')) / .6), () => P.text(note || '', 150, 820, { size: 36, color: C.text }));
  },
  routes(P, s, t, c, _, at) {
    const C = P.c, M = c.p.data.map, q = s.params, st = q.start || [], on = k => st.includes(k) ? 1 : out((t - at(k)) / .7), rem = on('remove'), fc = on('forecast'), N = Object.fromEntries(M.nodes.map(n => [n.id, { ...n, X: 170 + n.x * 880, Y: 260 + n.y * 480 }])), F = fastest(M), rows = (q.rows || []).map(r => ({ ...r, t: s.cue(r.at) })), act = rows.filter(r => r.t <= t).at(-1), inP = (p, r) => p?.some((x, i) => i && road(M, p[i - 1], x) === r), ex = t - at('explore'), now = cl(ex / (q.seconds || 6)) * F.minutes, best = on('best'), RC = [C.emb, C.ff, C.out, C.att];
    M.roads.forEach(r => { const a = N[r.a], b = N[r.b], L = [[a.X, a.Y], [b.X, b.Y]], bad = r.now && fc, sel = act && inP(act.path, r), col = r.toll ? C.att : bad ? C.out : C.line, gone = r.toll ? rem * (sel ? 0 : 1) : 0, g2 = act || best > .5 ? .6 : 1; P.a(out((t - .2) / .6) * (1 - .8 * gone) * (sel ? 1 : g2), () => P.line(L, 1, { color: r.toll ? col : bad > .5 ? C.out : C.line, lw: r.toll ? 6 : 6 + 3 * (bad || 0), dash: r.toll ? [16, 12] : null }));
      if (ex > 0 && !act && !r.toll) for (const [u, v] of [[r.a, r.b], [r.b, r.a]]) if (F.at[u] < now && F.at[u] < F.at[v]) { const k = cl((now - F.at[u]) / r.min); P.line([[N[u].X, N[u].Y], [mix(N[u].X, N[v].X, k), mix(N[u].Y, N[v].Y, k)]], 1, { color: C.ff, lw: 11 }); if (k < 1) P.dot(mix(N[u].X, N[v].X, k), mix(N[u].Y, N[v].Y, k), 13, C.text); }
      if (inP(F.path, r) && !act) P.a(best, () => P.line(L, 1, { color: C.emb, lw: 15 })); if (sel) P.a(out((t - act.t) / .5), () => P.line(L, 1, { color: RC[rows.indexOf(act) % 4], lw: 15 }));
      const mx = (a.X + b.X) / 2 + (r.dx || 0), my = (a.Y + b.Y) / 2 + (r.dy || 0), lab = r.toll ? `${r.name || 'toll road'} ${r.min} min, toll ${M.currency || ''}${r.toll}` : r.now ? null : `${r.min} min`; const tag = (s2, cc) => { const w = P.measure(s2, 30, 'VBodyB'); P.box(mx - w / 2 - 14, my - 24, w + 28, 48, { r: 10, fill: C.bg }); P.text(s2, mx, my + 1, { size: 30, font: 'VBodyB', color: cc, align: 'center' }); };
      P.a(out((t - .5) / .6), () => { if (lab) P.a(1 - .65 * gone, () => tag(lab, r.toll ? C.att : C.text)); else { P.a(1 - fc, () => tag(`${r.now} min now`, C.text)); P.a(fc, () => tag(`${r.min} min at ${clock(M.start, F.at[r.a])}`, C.out)); } });
      if (gone > .02) P.a(gone, () => { const x = a.X + (b.X - a.X) * .82, y = a.Y + (b.Y - a.Y) * .82; P.dot(x, y, 30, C.bg); for (const d of [-1, 1]) P.line([[x - 15, y - 15 * d], [x + 15, y + 15 * d]], 1, { color: C.out, lw: 8 }); }); });
    if (best && !act) { const u = Math.max(0, (t - at('best') - .6) / 4) % 1.25 * F.minutes, S2 = drive(M, F.path).stops, i = S2.findIndex(x => x > u); if (i > 0) { const a = N[F.path[i - 1]], b = N[F.path[i]], k = (u - S2[i - 1]) / (S2[i] - S2[i - 1]); P.dot(mix(a.X, b.X, k), mix(a.Y, b.Y, k), 21, C.bg); P.dot(mix(a.X, b.X, k), mix(a.Y, b.Y, k), 15, C.text); } }
    M.nodes.forEach((n, i) => { const p = N[n.id], hit = ex > 0 && now >= F.at[n.id] - .01 && !act, end = n.id === M.from || n.id === M.to, col = hit ? C.ff : end ? C.emb : C.line; P.a(out((t - i * .06) / .5), () => { P.dot(p.X, p.Y, 40, C.bg); P.box(p.X - 38, p.Y - 38, 76, 76, { r: 38, fill: C.panel, stroke: col, lw: 5 }); P.text(n.id, p.X, p.Y + 1, { size: 34, font: 'VHead', align: 'center' }); const up = n.y < .3; P.text(n.label, p.X, p.Y + (up ? -64 : 64), { size: 31, font: 'VBodyB', align: 'center' }); if (hit) P.text(clock(M.start, F.at[n.id]), p.X, p.Y + (up ? -104 : 104), { size: 29, font: 'VMono', color: C.ff, align: 'center' }); }); });
    if (st.includes('clock') || ex > 0 && !rows.length) P.a(out(ex / .4), () => { P.text(clock(M.start, now), 1230, 660, { size: 110, font: 'VHead', color: C.ff }); P.text('time on the search clock', 1234, 745, { size: 30, color: C.mute }); });
    (q.steps || []).map((x, i, A) => { const a0 = s.cue(x.at), e = A[i + 1] ? s.cue(A[i + 1].at) : Infinity, a = out((t - a0) / .5) * (1 - out((t - e) / .25)); P.a(a, () => { let y = 270; y += P.wrap(x.title, 1230, y, 590, { size: 52, font: 'VHead', color: C[x.c] || C.text }) + 14; P.wrap(x.text || '', 1230, y, 570, { size: 34 }); }); });
    rows.forEach((r, i) => { const h = 610 / rows.length, y = 200 + i * h, d = drive(M, r.path), n = drive(M, r.path, true), col = RC[i % 4]; P.a(out((t - r.t) / .5) * (r === act ? 1 : .62), () => { P.box(1190, y, 620, h - 18, { r: 14, fill: C.panel, stroke: r === act ? col : C.line, lw: r === act ? 4 : 2 }); P.text(r.label || r.path.slice(1, -1).map(x => N[x].label).join(' \u2192 '), 1218, y + 38, { size: 32, font: 'VBodyB', max: 330 }); P.text(r.tag || '', 1218, y + 88, { size: 28, color: C.mute, max: 330 }); P.text(`${d.minutes} min`, 1785, y + 42, { size: 46, font: 'VHead', color: col, align: 'right' }); P.text(d.toll ? `toll ${M.currency || ''}${d.toll}` : n.minutes !== d.minutes ? `${n.minutes} with traffic now` : 'no toll', 1785, y + 92, { size: 27, color: C.mute, align: 'right' }); }); });
  },
  pipeline(P, s, t) {
    const C = P.c, S = s.params.stages, n = S.length, gap = 34, w = (1720 - (n - 1) * gap) / n, y = 180, h = 150, T = S.map(x => s.cue(x.at)), cur = T.findLastIndex(x => x <= t);
    S.forEach((x, i) => { const col = C[x.c] || C.ff, k = out((t - T[i]) / .5), X = 100 + i * (w + gap); P.a(out((t - .1 - i * .07) / .5) * (i === cur ? 1 : k ? .75 : .4), () => { P.box(X, y, w, h, { r: 14, fill: C.panel }); P.a(k * (i === cur ? .3 : .1), () => P.box(X, y, w, h, { r: 14, fill: col })); P.box(X, y, w, h, { r: 14, stroke: k ? col : C.line, lw: i === cur ? 5 : 2.5 }); P.text(x.who, X + w / 2, y + 55, { size: 34, font: 'VBodyB', align: 'center', color: k ? col : C.text, max: w - 20 }); P.text(x.does, X + w / 2, y + 102, { size: 27, align: 'center', max: w - 20 }); }); if (i) P.line([[X - gap + 3, y + h / 2], [X - 7, y + h / 2]], out((t - T[i] + .2) / .3), { color: C.text, lw: 4, arrow: true }); });
    S.forEach((x, i) => { const e = T[i + 1] ?? Infinity, a = out((t - T[i] - .25) / .5) * (1 - out((t - e) / .2)), col = C[x.c] || C.ff, X = 100 + i * (w + gap) + w / 2; P.a(a, () => { P.line([[X, y + h + 6], [X, 408]], 1, { color: col, lw: 3 }); P.box(100, 408, 1720, 460, { r: 20, fill: C.bg2, stroke: col, lw: 3 }); P.text(x.title, 150, 480, { size: 54, font: 'VHead', color: col, max: 1600 }); P.wrap(x.why || '', 150, 570, 640, { size: 36 }); const L = x.out || []; if (L.length) { P.box(870, 540, 900, 280, { r: 14, fill: C.bg }); L.forEach((l, j) => P.a(out((t - T[i] - .5 - j * .25) / .4), () => P.text(l, 910, 680 + (j - (L.length - 1) / 2) * 58, { size: 34, font: 'VMono', max: 820 }))); } }); });
  },
  extract(P, s, t) {
    const C = P.c, { sentence, fields, heads } = s.params, size = 48, ws = []; let x = 0, l = 0, pos = 0; for (const w of sentence.split(' ')) { const d = P.measure(w, size, 'VBodyB'); if (x && x + d > 1600) { x = 0; l++; } ws.push({ w, x, l, d, a: pos, b: pos + w.length }); x += d + P.measure(' ', size, 'VBodyB'); pos += w.length + 1; }
    const lh = 76, y0 = 205, top = y0 + l * lh + (heads ? 130 : 95), rh = Math.min(118, (880 - top) / fields.length);
    fields.forEach(f => { if (!f.span) return; const i = sentence.indexOf(f.span), k = out((t - s.cue(f.at)) / .5), H = ws.filter(w => w.b > i && w.a < i + f.span.length); for (const n of new Set(H.map(w => w.l))) { const r = H.filter(w => w.l === n), X = 160 + r[0].x, e = r.at(-1); P.a(k * .32, () => P.box(X - 8, y0 + n * lh - 33, (160 + e.x + e.d - X + 16) * k, 66, { r: 10, fill: C[f.c] || C.ff })); } });
    ws.forEach(w => P.a(out((t - .1 - w.a * .008) / .4), () => P.text(w.w, 160 + w.x, y0 + w.l * lh, { size, font: 'VBodyB' }))); heads?.forEach((q, i) => P.a(out((t - s.cue(fields[0].at)) / .5), () => P.text(q, [160, 620, 1330][i], top - 38, { size: 27, color: C.mute })));
    fields.forEach((f, i) => { const k = out((t - s.cue(f.at) - .25) / .5), y = top + i * rh, m = y + (rh - 14) / 2, col = C[f.c] || C.ff; P.a(k, () => { P.box(130, y, 1660, rh - 14, { r: 12, fill: C.panel }); P.box(130, y, 8, rh - 14, { r: 4, fill: col }); P.text(f.key, 160, m + 1, { size: 36, font: 'VBodyB', color: col, max: 420 }); P.text(f.value, 620, m + 1, { size: 34, max: 680 }); P.text(f.tag || '', 1330, m + 1, { size: 32, color: C.mute, max: 430 }); }); });
  },
  loop(P, s, t, c, _, at) {
    const C = P.c, q = s.params, all = [...q.start, ...q.words], n = q.words.length, lap = q.lap || 4.4, T = ['prompt', 'score', 'pick', 'add'].map(at), rp = t - at('repeat'), turn = Math.min(rp / lap, n - 1), B = [[330, 400, 'att', 'Text so far', q.notes?.[0] ?? 'the prompt, as tokens'], [1110, 400, 'ff', 'Transformer', q.notes?.[1] ?? 'scores every possible next token'], [1110, 700, 'out', 'Temperature', q.notes?.[2] ?? 'one token is picked'], [330, 700, 'emb', 'Add it', q.notes?.[3] ?? 'and go round again']], w = 480, h = 150;
    const shown = i => i < q.start.length ? out((t - T[0] - i * .12) / .4) : i === q.start.length ? out((t - T[3]) / .5) : out((rp - (i - q.start.length - .12) * lap) / .4);
    chips(P, all, 960, 235, { center: true, size: q.size || 46, k: shown, color: i => i < q.start.length ? C.att : C.emb });
    const pth = [[570, 475], [1350, 475], [1350, 775], [570, 775], [570, 475]], live = rp > 0 && turn < n - 1 ? turn % 1 : -1, cur = live >= 0 ? Math.floor(live * 4) : rp > 0 ? -1 : T.findLastIndex(x => x <= t);
    const A = [[[815, 475], [1100, 475]], [[1350, 555], [1350, 692]], [[1105, 775], [820, 775]], [[570, 695], [570, 558]]]; A.forEach((l, i) => P.line(l, out((t - (i < 3 ? T[i + 1] - .4 : T[3] + 1)) / .5), { color: C.text, lw: 6, arrow: true }));
    if (live >= 0) { const p = along(pth, live); P.dot(...p, 19, C.bg); P.dot(...p, 13, C.text); }
    B.forEach(([x, y, cc, a, b], i) => { const hot = i === cur; P.a(out((t - T[i]) / .5), () => P.box(x, y, w, h, { r: 18, fill: C.panel })); P.a(out((t - T[i]) / .5) * (cur >= 0 && !hot ? .72 : 1), () => { P.a(hot ? .28 : .1, () => P.box(x, y, w, h, { r: 18, fill: C[cc] })); P.box(x, y, w, h, { r: 18, stroke: C[cc], lw: hot ? 6 : 3 }); P.text(a, x + w / 2, y + 55, { size: 46, font: 'VHead', color: C[cc], align: 'center' }); P.text(b, x + w / 2, y + 107, { size: 28, align: 'center', max: w - 30 }); }); });
    P.a(out((t - at('cache')) / .6), () => { P.box(835, 560, 250, 130, { r: 16, fill: C.bg2, stroke: C.norm, lw: 4, dash: [12, 8] }); P.text('KV cache', 960, 605, { size: 38, font: 'VHead', color: C.norm, align: 'center' }); P.text('keeps finished work', 960, 650, { size: 25, align: 'center' }); });
  },
  lookup(P, s, t, c, _, at) {
    const C = P.c, D = c.p.data, st = s.params.start || [], on = (k, d = 0, l = .5) => st.includes(k) ? 1 : out((t - at(k) - d) / l), V = [...D.vocab].sort((a, b) => a.id - b.id), sp = on('split'), y = 340, xs = [];
    P.a(out(t / .5) * (1 - .55 * sp), () => P.text(D.text.join(''), 960, 205, { size: 62, font: 'VBodyB', align: 'center' }));
    xs.push(...chips(P, D.text, 960, y, { center: true, gap: 60, size: 50, k: i => on('split', i * .25) }));
    const ra = on('rare') * (st.includes('ids') ? 0 : 1); P.a(ra, () => { P.text(s.params.rareText || 'A rare word is split into parts', 960, 520, { size: 34, color: C.mute, align: 'center' }); P.text(s.params.rare.join(''), 610, 635, { size: 60, font: 'VBodyB', align: 'center' }); P.line([[790, 635], [900, 635]], 1, { color: C.text, arrow: true }); chips(P, s.params.rare, 950, 635, { size: 50, color: C.out, k: i => on('rare', .5 + i * .3), gap: 22 }); });
    P.a(ra * on('rare', 2.2), () => P.text('\u00b7 marks a space: it belongs to the token', 960, 780, { size: 30, color: C.mute, align: 'center' }));
    const x0 = 430, rh = 76, ty = 545, cw = 150, now = D.text.findLastIndex((_, i) => t > at('vectors') + i * 1.5), rowOf = w => V.findIndex(v => v.t === w);
    D.text.forEach((w, i) => P.a(on('ids', i * .35), () => { P.text(String(V[rowOf(w)].id), xs[i], y + 80, { size: 42, font: 'VMono', color: C.att, align: 'center' }); }));
    P.a(on('table'), () => { P.text('Embedding table: one row per token ID', x0, ty - 48, { size: 28, color: C.mute }); V.forEach((v, r) => { const Y = ty + r * (rh + 10), i = D.text.indexOf(v.t), hit = i >= 0 ? out((t - at('vectors') - i * 1.5) / .5) : 0; P.a(now >= 0 && !hit ? .45 : 1, () => { P.box(x0 - 20, Y - rh / 2 + 10, 1170, rh, { r: 12, fill: C.panel }); if (hit) { P.a(hit * (i === now ? .3 : .12), () => P.box(x0 - 20, Y - rh / 2 + 10, 1170, rh, { r: 12, fill: C.emb })); P.a(hit, () => P.box(x0 - 20, Y - rh / 2 + 10, 1170, rh, { r: 12, stroke: C.emb, lw: i === now ? 5 : 2.5 })); } P.text(String(v.id), x0 + 110, Y + 11, { size: 36, font: 'VMono', color: C.att, align: 'right' }); P.text(v.t.replace(/^ /, '\u00b7'), x0 + 150, Y + 11, { size: 34, font: 'VBodyB', max: 200 }); v.v.forEach((n, j) => P.text(num(n), x0 + 480 + j * cw, Y + 11, { size: 36, font: 'VMono', align: 'center', color: hit ? C.text : C.mute })); P.text('\u2026', x0 + 490 + v.v.length * cw, Y + 8, { size: 36, color: C.mute }); }); }); });
  },
  space(P, s, t) {
    const C = P.c, q = s.params, X = p => 130 + p.x * 1000, Y = p => 190 + p.y * 650, N = Object.fromEntries(q.points.map(p => [p.t, p])), H0 = N[q.hub];
    P.a(out(t / .6), () => { P.box(90, 140, 1080, 740, { r: 20, fill: C.bg2 }); P.a(.35, () => { for (let i = 1; i < 6; i++) { P.line([[90 + i * 180, 150], [90 + i * 180, 870]], 1, { lw: 1.5 }); if (i < 5) P.line([[100, 140 + i * 148], [1160, 140 + i * 148]], 1, { lw: 1.5 }); } }); });
    q.links.forEach(l => { const p = N[l.to], k = io((t - s.cue(l.at)) / .8), col = C[l.c] || C.emb; P.line([[X(H0), Y(H0)], [X(p), Y(p)]], k, { color: col, lw: 6, dash: l.far ? [14, 12] : null }); });
    q.points.forEach((p, i) => { const hub = p.t === q.hub, L = q.links.find(l => l.to === p.t), lit = hub || L && t > s.cue(L.at), col = hub ? C.att : lit ? C[L.c] || C.emb : C.norm; P.a(out((t - .3 - i * .1) / .5), () => { P.dot(X(p), Y(p), hub ? 20 : 14, C.bg); P.dot(X(p), Y(p), hub ? 17 : 11, col); const w = P.measure(p.t, 36, 'VBodyB'), up = p.up ? -44 : 44; P.a(.85, () => P.box(X(p) - w / 2 - 10, Y(p) + up - 24, w + 20, 48, { r: 9, fill: C.bg2 })); P.text(p.t, X(p), Y(p) + up + 1, { size: 36, font: 'VBodyB', align: 'center', color: lit ? col : C.text }); }); });
    steps(P, s, t, 1240, 290, 580);
  },
  order(P, s, t, c, _, at) {
    const C = P.c, { a, b } = s.params, cs = [C.att, C.ff, C.emb], w = 330, ps = t - at('position'), sm = out((t - at('same')) / .5);
    [a, b].forEach((L, r) => L.forEach((x, i) => { const X = 445 + i * (w + 20), y = 210 + r * 330, col = cs[a.indexOf(x) % 3]; P.a(out((t - .2 - r * .8 - i * .15) / .5), () => { P.box(X, y, w, 130, { r: 16, fill: C.panel }); P.a(.08 + .22 * sm, () => P.box(X, y, w, 130, { r: 16, fill: col })); P.box(X, y, w, 130, { r: 16, stroke: sm > .3 ? col : C.line, lw: 4 }); P.text(x, X + w / 2, y + 67, { size: 58, font: 'VBodyB', align: 'center' }); }); P.a(out((ps - r * .5 - i * .2) / .4), () => { P.box(X + 65, y + 150, w - 130, 58, { r: 29, fill: C.bg2, stroke: C.text, lw: 3 }); P.text(`+ position ${i + 1}`, X + w / 2, y + 180, { size: 29, font: 'VBodyB', align: 'center' }); }); }));
    P.a(sm * (1 - out(ps / .4)), () => P.text('The same three vectors', 960, 440, { size: 38, color: C.mute, align: 'center' })); P.a(out((ps - 1.4) / .5), () => P.text('Now the two sentences are different', 960, 830, { size: 40, font: 'VBodyB', align: 'center' }));
  },
  context(P, s, t) {
    const C = P.c, R = s.params.rows; R.forEach((r, n) => { const k = t - s.cue(r.at), y = 380 + n * 330, col = C[r.c] || C.att, sz = 58, gap = 34, ws = r.words.map(w => P.measure(w, sz, 'VBodyB')); let x = 150; const cx = ws.map(w => { const m = x + w / 2; x += w + gap; return m; }), wt = softmax(r.weights.map((v, i) => i === r.hub ? -99 : v));
      r.words.forEach((w, i) => { if (i !== r.hub) P.a(.25 + wt[i] * 1.1, () => { const a = cx[r.hub], b = cx[i], h = 50 + Math.abs(a - b) * .2, pts = Array.from({ length: 41 }, (_, j) => { const u = j / 40; return [mix(a, b, u), y - 46 - h * 4 * u * (1 - u) * .7]; }); P.line(pts, io((k - .8 - i * .1) / 1), { color: col, lw: 2 + wt[i] * 20 }); }); P.a(out((k - i * .06) / .5), () => P.text(w, cx[i], y, { size: sz, font: 'VBodyB', align: 'center', color: i === r.hub || wt[i] > .5 && k > 1.4 ? col : C.text })); });
      P.a(out((k - 1.9) / .5), () => { P.line([[1130, y], [1220, y]], 1, { color: col, arrow: true, lw: 5 }); P.box(1250, y - 65, 560, 130, { r: 16, fill: C.panel, stroke: col }); P.text(r.title, 1530, y - 20, { size: 40, font: 'VHead', color: col, align: 'center', max: 520 }); P.text(r.text, 1530, y + 28, { size: 28, align: 'center', max: 520 }); }); });
  },
  temperature(P, s, t, c, _, at) {
    const C = P.c, q = s.params, Z = q.temps, n = q.words.length; let lt = Math.log(Z[0].T); for (const z of Z.slice(1)) lt = mix(lt, Math.log(z.T), io((t - s.cue(z.at)) / 1.4)); const T = Math.exp(lt), ck = io((t - at('cut')) / .8), p0 = heat(q.logits, T), p1 = heat(q.logits, T, q.topK || n), pr = p0.map((x, i) => mix(x, p1[i], ck)), rh = 640 / n, best = pr.indexOf(Math.max(...pr));
    P.a(out((t - .2) / .5), () => P.text(q.head || 'Chance of being picked', 400, 175, { size: 30, color: C.mute }));
    q.words.forEach((w, i) => { const y = 215 + i * rh, h = Math.min(84, rh - 26), gone = p1[i] < 1e-9 ? ck : 0; P.a(out((t - .2 - i * .1) / .5) * (1 - .65 * gone), () => { P.text(w, 365, y + h / 2, { size: 46, font: 'VBodyB', align: 'right' }); P.box(400, y, 560, h, { r: 10, fill: C.bg2 }); if (pr[i] > 5e-4) P.box(400, y, Math.max(6, 560 * pr[i]), h, { r: 10, fill: i === best ? C.out : C.ff }); P.text(gone > .5 ? 'cut' : pr[i] < 5e-4 ? '<0.1%' : (pr[i] * 100).toFixed(1) + '%', 985, y + h / 2, { size: 38, font: 'VMono' }); }); });
    const x = 1240, W2 = 560, y = 330, lo = Math.log(.2), hi = Math.log(2), X = x + W2 * cl((lt - lo) / (hi - lo)); P.a(out((t - .5) / .5), () => { P.text('Temperature', x, 200, { size: 34, font: 'VBodyB', color: C.mute }); P.text(T.toFixed(1), x + W2, 200, { size: 76, font: 'VHead', color: C.out, align: 'right' }); P.box(x, y - 7, W2, 14, { r: 7, fill: C.bg2 }); P.box(x, y - 7, X - x + 4, 14, { r: 7, fill: C.out }); P.dot(X, y, 24, C.bg); P.dot(X, y, 19, C.out); P.text('safe', x, y + 52, { size: 28, color: C.mute }); P.text('adventurous', x + W2, y + 52, { size: 28, color: C.mute, align: 'right' }); });
    steps(P, s, t, x, 510, 570);
  },
  cache(P, s, t, c, _, at) {
    const C = P.c, q = s.params, np = q.prompt.length, n = q.answer.length, toks = [...q.prompt, ...q.answer], cw = 92, rh = 58, F = x => x.toLocaleString('en-US'), sum = work(np, n);
    [['without', 'Without a cache', 110, C.out], ['with', 'With the KV cache', 1040, C.emb]].forEach(([k, title, x, col], g) => { const a = t - at(k), end = .6 + n * .75; P.a(out(a / .5), () => { P.text(title, x, 175, { size: 44, font: 'VHead', color: col }); P.text('each row is one step', x, 224, { size: 27, color: C.mute }); });
      for (let r = 0; r < n; r++) for (let j = 0; j < np + r; j++) { const fresh = !g || !r || j === np + r - 1; P.a(out((a - .6 - r * .75 - (fresh ? j * .05 : 0)) / .3), () => { const X = x + j * (cw + 6), Y = 262 + r * (rh + 8); if (fresh) { P.box(X, Y, cw, rh, { r: 8, fill: C.panel }); P.a(.35, () => P.box(X, Y, cw, rh, { r: 8, fill: col })); } else P.a(.6, () => P.box(X, Y, cw, rh, { r: 8, stroke: C.norm, lw: 2, dash: [6, 5] })); P.a(fresh ? 1 : .5, () => P.text(toks[j].trim(), X + cw / 2, Y + rh / 2 + 1, { size: 25, font: 'VBodyB', align: 'center', max: cw - 10 })); }); }
      P.a(out((a - end) / .5), () => P.text(`${g ? sum.cached : sum.without} tokens processed`, x, 262 + n * (rh + 8) + 38, { size: 40, font: 'VBodyB', color: col })); });
    P.a(out((t - at('with') - 2.2) / .5), () => P.text('dashed = saved, not processed again', 1040 + 740, 224, { size: 25, color: C.mute, align: 'right' }));
    const b = t - at('scale'), big = work(...q.big); P.a(out(b / .5), () => { P.box(110, 690, 1700, 190, { r: 18, fill: C.bg2 }); P.text(`${F(q.big[0])}-token prompt, ${F(q.big[1])}-token answer`, 150, 732, { size: 30, color: C.mute }); [[big.without, C.out], [big.cached, C.emb]].forEach(([v, col], i) => { const y = 760 + i * 54, k = io((b - .5 - i * .6) / 1); P.box(150, y, Math.max(6, 1200 * v / big.without * k), 40, { r: 8, fill: col }); P.text(F(Math.round(v * k)), i ? 180 : 150 + 1200 * k + 24, y + 21, { size: 38, font: 'VMono', color: col }); }); });
  },
  lanes(P, s, t) {
    const C = P.c, L = s.params.lanes, cs = [C.ff, C.emb, C.out, C.att], h = 690 / L.length; L.forEach((q, i) => { const l = t - s.cue(q.at), a = out(l / .6), y = 170 + i * h, m = y + h / 2 - 12, col = cs[i % 4]; P.a(a, () => { P.text(q.n.toLocaleString('en-US'), 130, m - 22, { size: 60, font: 'VHead', color: col, max: 360 }); P.text(q.what, 130, m + 38, { size: 32, color: C.mute, max: 370 }); P.box(1010, m - 62, 270, 124, { r: 16, fill: C.panel, stroke: col }); P.text(q.who, 1145, m + 1, { size: 36, font: 'VBodyB', align: 'center', max: 240 }); P.wrap(q.does, 1330, m - (P.measure(q.does, 34) > 440 ? 22 : 0), 450, { size: 34 }); });
      const N = Math.max(2, Math.round((Math.log10(q.n) - 1.6) ** 2 * 5)); for (let j = 0; j < N; j++) { const u = (l * .28 + j / N + .13 * Math.sin(j * 7.3)) % 1, yy = m + Math.sin(j * 12.99) * 46; if (l > u / .28 * .2) P.a(a * Math.min(1, u * 8, (1 - u) * 8), () => P.dot(530 + u * 470, mix(yy, m, u * u), 7, col)); } });
  },
  list(P, s, t) {
    const C = P.c, it = s.params.items, n = it.length, rh = Math.min(200, 700 / n), y0 = 520 - rh * n / 2, cs = [C.att, C.ff, C.emb, C.out, C.norm]; it.forEach((q, i) => { const k = out((t - s.cue(q.at)) / .6), y = y0 + i * rh; P.a(k, () => { P.text(q.big, 660 - 30 * (1 - k), y + rh / 2, { size: 58, font: 'VHead', color: cs[i % 5], align: 'right', max: 520 }); P.box(700, y + 22, 4, rh - 44, { r: 2, fill: C.line }); P.wrap(q.text, 745, y + rh / 2 - (P.measure(q.text, 34) > 1000 ? 23 : 0), 1010, { size: 34 }); }); });
  },
};

/** Draw time t (seconds) of a compiled project. Same call for preview and export. */
export function drawFrame(g, c, t, img) {
  const C = THEMES[c.p.theme] || THEMES.petrol, P = new Pen(g, C); t = cl(t, 0, c.dur - 1e-4); const s = c.scenes.find(s => t < s.end) || c.scenes.at(-1), l = t - s.start;
  g.save(); g.globalAlpha = 1; g.fillStyle = s.background || C.bg; g.fillRect(0, 0, W, H);
  const next = c.scenes[s.i + 1], tr = s.transition || 'fade', ntr = next?.transition || 'fade', a = tr === 'cut' ? 1 : out(l / .5), b = next && ntr === 'cut' ? 0 : io((l - s.dur + .4) / .4), at = k => s.cue(s.cues?.[k]);
  g.save(); if (tr === 'slide') g.translate(90 * (1 - a), 0); if (tr === 'zoom') { g.translate(W / 2, H / 2); const z = .93 + .07 * a; g.scale(z, z); g.translate(-W / 2, -H / 2); }
  P.a(a * (1 - b), () => S[s.type](P, s, l, c, img, at)); g.restore();
  if (s.type !== 'title') { const same = c.scenes[s.i - 1]?.title === s.title; P.a(same ? 1 : a, () => { const w = P.measure(s.title, 32, 'VBodyB'); P.a(.85, () => P.box(56, 40, w + 48, 60, { r: 12, fill: s.background || C.bg })); P.text(s.title, 80, 71, { size: 32, font: 'VBodyB', color: C.text }); }); }
  if (s.params?.credit) P.a(a * (1 - b), () => P.text(s.params.credit, W - 80, 71, { size: 25, color: C.mute, align: 'right' }));
  const cp = c.p.captions || {}; if (cp.on !== false) { const k = (c._cap ||= captions(c)).find(k => t >= k.start && t < k.end); if (k) caption(P, k.text, cp, c.p.terms || []); }
  g.fillStyle = C.line; g.fillRect(0, H - 5, W, 5); g.fillStyle = C.att; g.fillRect(0, H - 5, W * t / c.dur, 5); g.restore();
}
function caption(P, text, cp, terms) {
  const size = cp.size || 38, y = cp.position === 'top' ? 60 : 985, T = terms.map(x => x.toLowerCase()), ws = text.split(' '), low = ws.map(w => w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '')), hot = ws.map(() => false); for (const k of T) { const q = k.split(' '); for (let i = 0; i + q.length <= ws.length; i++) if (q.every((x, j) => low[i + j] === x || low[i + j] === x + 's')) q.forEach((_, j) => hot[i + j] = true); }
  const sp = P.measure(' ', size, 'VBody'), wd = ws.map((w, i) => P.measure(w, size, hot[i] ? 'VBodyB' : 'VBody')), tot = wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let x = (W - tot) / 2; P.a(.82, () => P.box(x - 28, y - size * .85, tot + 56, size * 1.7, { r: 12, fill: P.c.bg2 })); ws.forEach((w, i) => { P.text(w, x, y + 2, { size, font: hot[i] ? 'VBodyB' : 'VBody', color: hot[i] ? P.c.att : P.c.text }); x += wd[i] + sp; });
}
