// The whiteboard for the linear regression lesson. Dark ink: things. Blue: the model. Red: error, and nothing else.
import { ols, squares, judge } from '../../engine/core.js';
export default function make(W, c, { fit, at }) {
  const tl = new W.Timeline(), K = new W.Pen('black', W.INK.black), B = new W.Pen('blue', W.INK.blue), R = new W.Pen('red', W.INK.red), R2 = new W.Pen('red', W.INK.red, { park: [2250, 700] });
  const { line, poly, circle, rect, arc, arrow, dashed, hatch } = W, T = (s, x, y, h, o = {}) => W.text(s, x, y, { h, ...o }), box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cam = [], look = (t0, t1, from, to) => cam.push([t0, ...from], [t1, ...to]), objs = [];
  const S = Object.fromEntries(c.scenes.map(s => [s.id, s]));

  // ---- 1. a weighted sum: taxi, then one house
  const taxi = fit(400, 300, 1480, 840), house = fit(1930, 520, 1000, 567), sum = fit(2210, 290, 1480, 840), total = fit(2640, 560, 1060, 600);
  let t = at('t1', 'p1', 'A weighted'); tl.draw(K, T('a weighted sum?', 480, 480, 105), t, { by: t + 1.5 }); tl.draw(B, line(490, 535, 1610, 524, { w: 11 }), t + 1.6, { by: t + 2.05 });
  t = at('t1', 'p2'); const G = 990;
  tl.draw(K, [poly([[480, 950], [470, 880], [540, 865], [600, 790], [745, 790], [800, 865], [860, 885], [860, 950], [480, 950]], { w: 10 }), line(672, 795, 672, 865, { w: 8 }), line(560, 865, 790, 865, { w: 8 }), ...rect(630, 752, 90, 36, { w: 7, over: 2 }), circle(560, 955, 34, { w: 10 }), circle(780, 955, 34, { w: 10 })], t + .1, { by: t + 1.35 });
  tl.draw(B, T('start', 490, 700, 62), at('t1', 'p2', 'starting'), { by: at('t1', 'p2', ', and') });
  t = at('t1', 'p2', 'and then'); tl.draw(K, line(870, G, 1860, G, { w: 9 }), t, { by: t + .6 });
  tl.draw(B, [1010, 1220, 1430, 1640].map(x => T('+', x, 950, 74)), t + .35, { by: t + 1.1 }); tl.draw(B, T('a bit more per km', 960, 820, 56), t + 1.15, { by: at('t1', 'p3') - .55 });
  t = at('t1', 'p3'); tl.draw(K, [line(1860, G, 2640, G, { w: 9 }), line(2270, G, 2270, 770, { w: 10 }), poly([[2235, 800], [2430, 610], [2625, 800]], { w: 11 }), line(2590, 770, 2590, G, { w: 10 }), poly([[2400, G], [2400, 890], [2460, 890], [2460, G]], { w: 8 })], t - .45, { by: t + 1.3 });
  tl.draw(K, [[2300, 850], [2500, 850], [2400, 720]].map(([x, y]) => rect(x, y, 56, 56, { w: 7, over: 3 })), t + 1.35, { by: t + 2.2 });
  cam.push([S.t1.start, ...taxi], [t - .5, ...taxi], [t + .9, ...house], [S.sum.start - .3, ...house], [S.sum.start + .8, ...sum]);
  const b = judge(c.p.data.houses).b, part = [b[0], b[1] * 1500, b[2] * 3], Y = [500, 620, 740], bar = 3560, base = 1060; let top = base;
  const stack = (i, t0) => { const h = part[i] * 2; top -= h; tl.draw(i ? B : K, [...rect(bar, top, 110, h, { w: 8, over: 2 }), hatch(box(bar, top, 110, h), { spacing: 24, w: 5 })], t0, { by: t0 + 1 }); }, num = i => T(String(Math.round(part[i])), 3500, Y[i], 62, { align: 'right' });
  t = at('sum', 'p1', 'starts'); tl.draw(K, T('start', 2740, Y[0], 50), t, { by: t + .6 }); tl.draw(K, num(0), at('sum', 'p1', 'fifty'), { by: at('sum', 'p1', 'fifty') + .55 }); stack(0, at('sum', 'p1', 'lakhs'));
  t = at('sum', 'p1', 'One lakh'); tl.draw(K, T('1 lakh = 100,000 rupees', 2740, 1100, 36), t + .35, { by: t + 2.1 });
  t = at('sum', 'p2', 'Fifteen'); const a1 = T('1500 sq.ft × ', 2740, Y[1], 50); tl.draw(K, a1, t, { by: t + 1.5 }); tl.draw(B, T(b[1].toFixed(3), 2740 + a1.width, Y[1], 50), at('sum', 'p2', 'small'), { by: at('sum', 'p2', 'adds') });
  t = at('sum', 'p2', 'a hundred'); tl.draw(K, num(1), t, { by: t + .8 }); stack(1, t + .5);
  t = at('sum', 'p3'); const a2 = T('3 bedrooms × ', 2740, Y[2], 50); tl.draw(K, a2, t, { by: t + 1 }); tl.draw(B, T(b[2].toFixed(1), 2740 + a2.width, Y[2], 50), at('sum', 'p3', 'fifteen'), { by: at('sum', 'p3', 'each') });
  t = at('sum', 'p3', 'forty'); tl.draw(K, num(2), t, { by: t + .6 }); stack(2, t + .3);
  t = at('sum', 'p4'); tl.draw(K, line(2740, 790, 3510, 786, { w: 10 }), t, { by: t + .45 }); t = at('sum', 'p4', 'two'); tl.draw(K, T('276 lakhs', 2850, 925, 92), t, { by: t + 1.3 }); tl.draw(K, arc(3140, 880, 380, -2.3, 4.3, { ry: 92, w: 10 }), t + 1.45, { by: t + 2.1 });
  cam.push([at('sum', 'p4') + .3, ...sum], [at('sum', 'p4', 'two') + .9, ...total], [at('sum', 'p5') - .3, ...total], [at('sum', 'p5') + .9, ...sum], [S.sum.end, ...sum]);
  t = at('sum', 'p5', 'the model'); const wx = [a1, a2].map(a => 2740 + a.width); tl.draw(B, [165, 125].map((n, i) => line(wx[i], Y[i + 1] + 22, wx[i] + n, Y[i + 1] + 18, { w: 8 })), t, { by: t + .8 });
  t = at('sum', 'p5', 'from'); tl.draw(K, [0, 1, 2, 3, 4, 5].map(i => { const x = 2770 + i * 118; return poly([[x, 390], [x, 350], [x - 12, 352], [x + 32, 312], [x + 76, 352], [x + 64, 350], [x + 64, 390], [x, 390]], { w: 7, jitter: .5 }); }), t - .1, { by: t + 1 }); tl.draw(B, [arrow(wx[0] + 80, 410, wx[0] + 80, 550, { w: 9 }), T('learned', wx[0] - 170, 480, 44)], t + .8, { by: t + 1.75 });

  // ---- 2. squared errors
  const pts = S.sq.params.points, bad = S.outlier.params.extra[0], X = v => 4440 + (v - 500) * .37, V = v => 1080 - v * 1.2, best = ols(pts), after = ols([...pts, bad]), chart = fit(4300, 290, 1480, 840), plot = fit(4330, 330, 1360, 805);
  const fitLine = (m, o) => line(X(600), V(m[0] + m[1] * 600), X(3050), V(m[0] + m[1] * 3050), { w: 11, bow: .003, jitter: .6, ...o });
  const sq = (m, [x, y]) => { const u = X(x), v0 = V(m[0] + m[1] * x), v1 = V(y), h = Math.abs(v1 - v0), l = x > 2700 ? u - h : u; return [...rect(l, Math.min(v0, v1), h, h, { w: 6, over: 1, jitter: .5 }), ...(h > 16 ? [hatch(box(l, Math.min(v0, v1), h, h), { spacing: 20, w: 5, alpha: .5 })] : [])]; };
  const all = (m, t0, t1) => { tl.draw(R, pts.slice(0, 4).map(p => sq(m, p)), t0, { by: t1 }); tl.draw(R2, pts.slice(4).map(p => sq(m, p)), t0, { by: t1 }); };
  const rub = (x, y, w, h, n) => { const p = [], go = (a, b) => { for (let i = 0; i <= 20; i++) p.push([a[0] + (b[0] - a[0]) * i / 20, a[1] + (b[1] - a[1]) * i / 20]); }; for (let i = 0; i < n; i++) { const v = y + h * i / (n - 1), r = [[x, v], [x + w, v]]; if (i % 2) r.reverse(); if (i) go(p.at(-1), r[0]); go(...r); } return p; }; // level sweeps, so no corner is missed
  const wipe = (t0, d) => tl.erase(rub(4535, 575, 850, 375, 4), t0, d, { width: 160, strength: .96 }), score = (i, name, m, t0) => { const y = 440 + i * 210; tl.draw(K, T(name, 5500, y, 38), t0, { by: t0 + .5 }); tl.draw(R, T(Math.round(squares(m, pts)).toLocaleString('en'), 5500, y + 85, 60), t0 + .55, { by: t0 + 1.25 }); };
  t = S.sq.start + .3; tl.draw(K, [arrow(4440, 1080, 5450, 1080, { w: 9, bow: .002 }), arrow(4440, 1080, 4440, 350, { w: 9, bow: .002 }), T('price (lakhs)', 4460, 322, 32), T('area (sq.ft)', 5210, 1125, 32), ...[1000, 2000].flatMap(v => [line(X(v), 1072, X(v), 1092, { w: 6 }), T(String(v), X(v), 1125, 30, { align: 'center' })]), ...[200, 400].flatMap(v => [line(4430, V(v), 4450, V(v), { w: 6 }), T(String(v), 4422, V(v) + 12, 30, { align: 'right' })])], t, { by: t + 1.75 });
  t = at('sq', 'p1'); tl.draw(R, T('squared errors', 4530, 480, 84), t + .1, { by: t + 1.9 });
  const land = pts.map((_, i) => at('sq', 'p1', 'Here') + .1 + i * .19), magnet = (x, y, t0, r, col) => { tl.cue(t0, 'magnet', { big: r > 18 ? 1 : 0 }); objs.push({ moves: [[t0 - .3, t0]], draw(g, t, k) { const u = Math.min(1, Math.max(0, (t - t0 + .28) / .28)); if (!u) return; const lift = 1 - u * u, [sx, sy] = W.toScreen(k, x, y), q = r * k.z * (1 + lift * .5); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(1, u * 3); g.filter = `blur(${(4 + lift * 14) * k.z}px)`; g.fillStyle = 'rgba(40,40,50,.38)'; g.beginPath(); g.arc(sx + (5 + lift * 50) * k.z, sy + (7 + lift * 70) * k.z, q, 0, 7); g.fill(); g.filter = 'none'; const y1 = sy - lift * 60 * k.z, G = g.createRadialGradient(sx - q * .35, y1 - q * .4, q * .1, sx, y1, q); G.addColorStop(0, col[0]); G.addColorStop(.5, col[1]); G.addColorStop(1, col[2]); g.fillStyle = G; g.beginPath(); g.arc(sx, y1, q, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(sx - q * .35, y1 - q * .42, q * .3, q * .16, -.6, 0, 7); g.fill(); } }); };
  pts.forEach((p, i) => magnet(X(p[0]), V(p[1]), land[i], 15, ['#7a818c', '#30353e', '#14171c']));
  const m1 = [pts.reduce((s, p) => s + p[1], 0) / pts.length, 0], m2 = S.sq.params.lines[1].b;
  t = at('sq', 'p2', 'a flat'); tl.draw(B, fitLine(m1), t, { by: t + .8 });
  t = at('sq', 'p3', 'show'); tl.draw(R, pts.map(p => line(X(p[0]), V(m1[0]), X(p[0]), V(p[1]), { w: 9, bow: 0 })), t, { by: t + 2 });
  t = at('sq', 'p4', 'into'); all(m1, t, at('sq', 'p4') + 3.1); score(0, 'flat guess', m1, at('sq', 'p4') + 2.9);
  t = at('sq', 'p5'); wipe(t - .3, .85); tl.draw(B, fitLine(m2), t + .6, { by: t + 1.15 }); all(m2, t + 1.2, t + 2.4); score(1, 'tilted', m2, t + 2.05);
  t = at('sq', 'p6'); wipe(t - .1, .8); tl.draw(B, fitLine(best), t + .75, { by: t + 1.3 }); all(best, t + 1.35, t + 2.3); score(2, 'best line', best, t + 1.9); t = at('sq', 'p6', 'least squares'); tl.draw(R2, arc(5600, 925, 135, -2.3, 4.3, { ry: 56, w: 9 }), t - .1, { by: t + .6 });
  t = at('sq', 'p7', 'It can'); tl.draw(B, T('solved in one step', 4800, 1015, 48), t, { by: t + 1.6 });
  cam.push([S.sq.start - 1, ...chart], [at('sq', 'p1', 'Here') - .4, ...chart], [at('sq', 'p2'), ...plot], [at('sq', 'p4') + 1.8, ...plot], [at('sq', 'p4') + 2.9, ...chart], [S.sq.end, ...chart]);

  // ---- 3. R² and RMSE on 40 new houses
  const J = judge(c.p.data.houses), k = 1.85, U = v => 450 + (v - 80) * k, Q = v => 2430 - (v - 80) * k, dots = fit(300, 1700, 1480, 840), bars = fit(1860, 1700, 1480, 840);
  t = S.r2.start + .3; tl.draw(K, [arrow(450, 2430, 1210, 2430, { w: 9, bow: .002 }), arrow(450, 2430, 450, 1720, { w: 9, bow: .002 }), T('actual price', 900, 2485, 34), T('predicted', 470, 1745, 34)], t, { by: t + 1.1 });
  t = at('r2', 'p1', 'Each'); tl.draw(B, J.y.map((y, i) => circle(U(y), Q(J.pred[i]), 5, { w: 9, jitter: 0 })), t - .5, { by: t + 1.7 }); tl.draw(K, [T('40 houses it', 1260, 1880, 52), T('has never seen', 1260, 1955, 52)], t + .5, { by: t + 2.3 });
  t = at('r2', 'p2', 'dashed') - .5; tl.draw(K, dashed([[U(95), Q(95)], [U(455), Q(455)]], { w: 7, dash: 34, gap: 22, smooth: 0 }), t, { by: t + 1 }); tl.draw(K, T('on line = perfect', 1260, 2120, 40), t + 1.1, { by: t + 2.2 });
  t = at('r2', 'p2', 'The red'); tl.draw(R, J.y.map((y, i) => line(U(y), Q(J.pred[i]), U(y), Q(y), { w: 6, bow: 0, jitter: .3 })), t - .35, { by: t + 1.15 }); tl.draw(R2, T('red = the miss', 1260, 2200, 40), t + .1, { by: t + 1 });
  const H = 560, by = 2410; t = at('r2', 'p3', 'you always'); tl.draw(R, rect(1930, by - H, 180, H, { w: 9, over: 3 }), t, { by: t + .8 }); tl.draw(K, T('just the average', 2020, by + 55, 34, { align: 'center' }), t + .2, { by: t + 1.4 }); tl.draw(R, hatch(box(1930, by - H, 180, H), { spacing: 30, w: 7 }), t + .9, { by: at('r2', 'p3', 'one hundred') }); t = at('r2', 'p3', 'one hundred'); tl.draw(R, T('100%', 2020, by - H - 30, 62, { align: 'center' }), t, { by: t + .8 });
  t = at('r2', 'p4'); tl.draw(K, T('our model', 2410, by + 55, 34, { align: 'center' }), t, { by: t + .7 }); t = at('r2', 'p4', 'eight'); const h2 = H * J.left; tl.draw(R, [...rect(2320, by - h2, 180, h2, { w: 9, over: 3 }), hatch(box(2320, by - h2, 180, h2), { spacing: 20, w: 7 }), T('8%', 2410, by - h2 - 25, 62, { align: 'center' })], t, { by: t + 1.1 });
  t = at('r2', 'p4', 'The other'); tl.draw(K, dashed([[2320, by - h2 - 100], [2320, by - H], [2500, by - H], [2500, by - h2 - 100]], { w: 6, dash: 26, gap: 20, smooth: 0 }), t - .1, { by: t + .8 }); tl.draw(K, T('92% gone', 2550, 2130, 56), t + .85, { by: t + 1.7 });
  t = at('r2', 'p5'); tl.draw(B, T('R² = 0.92', 2620, 1845, 98), t, { by: t + 1.1 }); t = at('r2', 'p5', 'One'); tl.draw(K, T('1 = perfect', 2625, 1930, 44), t, { by: t + .9 }); t = at('r2', 'p5', 'Zero'); tl.draw(K, T('0 = just the average', 2625, 2000, 44), t, { by: t + 1.5 });
  t = at('r2', 'p6'); tl.draw(R, T('RMSE = 23', 2620, 2300, 92), t + .1, { by: t + 1.4 }); t = at('r2', 'p6', 'a typical'); tl.draw(K, T('lakhs, a typical miss', 2625, 2390, 44), t, { by: t + 1.5 });
  cam.push([S.r2.start - 1, ...dots], [at('r2', 'p3') - .5, ...dots], [at('r2', 'p3') + .7, ...bars], [S.r2.end, ...bars]);

  // ---- 4. back to the second drawing: one wrong point
  t = S.r2.end + 3; tl.erase(rub(4545, 445, 1200, 540, 5), t, 2, { width: 180, strength: .975 }); tl.draw(B, fitLine(best), t + 3, { by: t + 4 });
  t = at('outlier', 'p1', 'Here'); tl.draw(B, [T('100 sq.ft more', 5470, 430, 34), T('+' + (best[1] * 100).toFixed(1), 5480, 530, 76), T('lakhs', 5490, 590, 38)], t, { by: t + 1.7 });
  const bx = X(bad[0]), bv = V(bad[1]); t = at('outlier', 'p2', 'A small'); magnet(bx, bv, t + .35, 23, ['#f49a90', '#c8413a', '#7c1f1a']); tl.draw(R, T('typing mistake', bx + 45, bv - 28, 44), t + .75, { by: t + 1.9 });
  t = at('outlier', 'p3'); tl.erase([[X(630), V(best[0] + best[1] * 630)], [X(1800), V(best[0] + best[1] * 1800)], [X(3090), V(best[0] + best[1] * 3090)]], t - .25, .7, { width: 64, strength: .8 }); tl.draw(B, fitLine(after), t + .6, { by: t + 1.9 });
  t = at('outlier', 'p4', 'A big'); tl.draw(R, sq(after, bad), t, { by: t + 1.7 });
  t = at('outlier', 'p5'); tl.draw(B, [T('now only', 5490, 730, 38), T('+' + (after[1] * 100).toFixed(1), 5480, 835, 76), T('lakhs', 5490, 895, 38)], t + .2, { by: t + 1.7 }); tl.draw(K, line(5475, 512, 5700, 490, { w: 10 }), t + 1.9, { by: t + 2.3 });
  t = at('outlier', 'p6'); tl.draw(K, [T('plot your', 3850, 2010, 210), T('data first', 3850, 2330, 210)], t + .1, { by: t + 2.35 }); tl.draw(B, line(3860, 2400, 5330, 2385, { w: 22 }), t + 2.4, { by: t + 2.85 });
  const whole = fit(380, 270, 5480, 2290);
  cam.push([S.outlier.start - 1, ...chart], [at('outlier', 'p5', 'All because') + .9, ...chart], [at('outlier', 'p6') + .7, ...whole], [c.dur, ...whole]);
  tl.end();
  const old = (s, x, y, h, a) => W.text(s, x, y, { h, alpha: a, color: '#8d949e' });
  const ghosts = [...old('y = a + bx', 1050, 1420, 150, .06), ...old('mean', 5000, 1380, 130, .06), circle(3500, 1420, 120, { w: 10, alpha: .05, color: '#7f93b8' })];
  return { tl, cam: new W.Camera(cam), size: [6250, 2900], objs, ghosts, pens: [K, B, R, R2] };
}
