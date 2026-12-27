// The whiteboard for the feed ranking lesson. Dark ink: things. Blue: the system and what people chose. Red: what hurts.
import { magnet, card, art, DARK, BLUE } from '../../engine/board/props.js';
const A = [300, 290, 1480, 840], A2 = [1950, 290, 1480, 840], B = [3600, 290, 1480, 840], C = [300, 1700, 1480, 840], D = [1950, 1700, 1480, 840];
/** Weighted parts of a post and their sum, from the numbers in project.json. */
export const value = (f, name) => { const w = Object.values(f.weights), part = f.posts[name].map((p, i) => p * w[i]); return { part, sum: part.reduce((a, b) => a + b, 0) }; };
export default function make(W, c, { fit, at }) {
  const tl = new W.Timeline(), K = new W.Pen('black', W.INK.black), U = new W.Pen('blue', W.INK.blue), R = new W.Pen('red', W.INK.red), pens = [K, U, R];
  const { line, poly, circle, rect, arc, arrow, dashed } = W, T = (s, x, y, h, o = {}) => W.text(s, x, y, { h, ...o }), mid = { align: 'center' }, right = { align: 'right' }, cam = [], objs = [], S = Object.fromEntries(c.scenes.map(s => [s.id, s])), F = c.p.data.feed;
  const put = (pen, shapes, t, d) => tl.draw(pen, shapes, t, { by: t + d }), hold = (t0, t1, k) => cam.push([t0, ...k], [t1, ...k]);

  // ---- 1. the funnel: hiring first, then posts
  let t = at('fun', 'p1', 'funnel'); put(K, T('a funnel?', 480, 450, 105), t, 1.1); t = at('fun', 'p1', 'Think'); put(U, [line(420, 560, 1720, 735, { w: 11 }), line(420, 1040, 1720, 865, { w: 11 })], t, 1.4);
  const crowd = (n, x0, w, seed) => { const R1 = W.mulberry(seed), out = []; for (let i = 0; i < n; i++) { const rows = n < 6 ? 1 : n < 9 ? 2 : 5, per = n / rows, x = x0 + (i % per + .5 + (rows > 1 ? (R1() - .5) * .35 : 0)) * w / per, y = 800 + (Math.floor(i / per) - (rows - 1) / 2) * 68 + (rows > 1 ? (R1() - .5) * 14 : 0); out.push(circle(x, y - 13, 9, { w: 5, jitter: .2 }), arc(x, y + 20, 15, -Math.PI, 0, { w: 5 })); } return out; };
  t = at('fun', 'p2'); put(K, crowd(30, 450, 370, 5), t, 1.7); put(U, T('5,000', 430, 1120, 62), t + .1, .7); put(U, T('CVs, 10 s each', 700, 1120, 40), at('fun', 'p2', 'you spend'), 1.4);
  t = at('fun', 'p3'); put(K, crowd(8, 1010, 190, 9), t, .9); put(U, [T('20', 1070, 1030, 62), T('calls', 1200, 1030, 40)], t + .3, .9); t = at('fun', 'p3', 'you only'); put(K, crowd(5, 1450, 250, 3), t, .8); put(U, [T('5', 1440, 965, 62), T('interviews', 1520, 965, 40)], t + .2, 1.1);
  const G = [2300, 2620, 2940, 3190], names = ['index', 'small model', 'big model', 'rules'], top = x => 560 + (x - 1980) * .09, low = x => 960 - (x - 1980) * .09;
  t = at('fun', 'p4'); put(U, [line(1780, 740, 1980, top(1980), { w: 11 }), line(1980, top(1980), 3420, top(3420), { w: 11 }), line(1980, low(1980), 3420, low(3420), { w: 11 })], t - .25, 1.6); t = at('fun', 'p4', 'a hundred'); put(K, T('100 M', 2136, 785, 56, mid), t, .9);
  const gate = i => [line(G[i], top(G[i]), G[i], low(G[i]), { w: 9 }), T(names[i], G[i], top(G[i]) - 40 - (i % 2 ? 60 : 0), 38, mid)], ms = i => T(F.ms[i] + ' ms', G[i], low(G[i]) + 75, 44, mid);
  t = at('fun', 'p5'); put(U, gate(0), t, .9); put(K, T('1,500', 2460, 785, 62, mid), at('fun', 'p5', 'fifteen'), .8); t = at('fun', 'p5', 'A small'); put(U, gate(1), t, 1); put(K, T('300', 2780, 785, 62, mid), at('fun', 'p5', 'three'), .7);
  t = at('fun', 'p6'); put(U, gate(2), t, 1); put(K, T('300 ✓', 3066, 780, 50, mid), at('fun', 'p6', 'carefully'), .8); t = at('fun', 'p6', 'And the'); put(U, gate(3), t, .8); put(K, T('20', 3310, 790, 72, mid), at('fun', 'p6', 'the last'), .7);
  t = at('fun', 'p7'); put(K, [0, 1, 2, 3].map(ms), t, 1); t = at('fun', 'p7', 'A hundred'); put(K, T(`= ${F.ms.reduce((a, b) => a + b)} ms`, 2560, 1120, 84), t, 1.2); put(U, T('limit: 200 ms', 2010, 1115, 46), at('fun', 'p7', 'Our limit'), 1); put(U, arc(2805, 1085, 305, -2.3, 4.3, { ry: 66, w: 9 }), at('fun', 'p7', 'so we'), .7);
  t = at('fun', 'p4'); hold(S.fun.start - 1, t - .5, fit(...A)); hold(t + 1.1, S.fun.end, fit(...A2));

  // ---- 2. two towers
  const X = v => 4480 + v * 560, Y = v => 1050 - v * 640, left = fit(3600, 330, 1335, 758), tower = (x, y) => [...rect(x, y, 110, 170, { w: 9 }), ...[1, 2, 3].map(i => line(x + 18, y + i * 42, x + 92, y + i * 42, { w: 6 }))];
  t = at('tow', 'p1'); put(K, T('two towers?', 3630, 410, 82), t, 1.4);
  t = at('tow', 'p2'); put(K, [circle(3710, 560, 36, { w: 9 }), arc(3710, 690, 66, -Math.PI, 0, { w: 9 }), T('person', 3710, 755, 40, mid)], t - .1, 1.1); put(U, [arrow(3800, 630, 3875, 630, { w: 8, head: 24 }), tower(3895, 540), arrow(4020, 630, 4095, 630, { w: 8, head: 24 })], t + 1.05, 1.1); put(U, T('0.9, 0.3', 4115, 650, 56), at('tow', 'p2', 'list'), .9);
  t = at('tow', 'p2', 'A second'); put(K, [rect(3650, 850, 120, 120, { w: 9 }), line(3660, 955, 3700, 905, { w: 7 }), line(3700, 905, 3760, 960, { w: 7 }), circle(3738, 885, 11, { w: 6 }), T('post', 3710, 1025, 40, mid)], t - .1, 1.1); put(U, [arrow(3800, 910, 3875, 910, { w: 8, head: 24 }), tower(3895, 820), arrow(4020, 910, 4095, 910, { w: 8, head: 24 })], t + 1.05, 1.1); put(U, T('0.8, 0.2', 4115, 930, 56), t + 2.2, .8);
  t = at('tow', 'p3'); put(K, [arrow(4480, 1050, 5070, 1050, { w: 9, bow: .002 }), arrow(4480, 1050, 4480, 380, { w: 9, bow: .002 }), T('cats', 4960, 1112, 42), T('travel', 4500, 395, 42)], t + .2, 1.6);
  objs.push(magnet(tl, X(.9), Y(.3), at('tow', 'p3', 'This user') + .5, 24, BLUE)); put(U, T('user', X(.9) - 45, Y(.3) + 75, 42), at('tow', 'p3', 'cats a lot'), .7);
  const posts = [[.73, .24], [.78, .42], [.95, .45], [.15, .86], [.3, .7], [.5, .92], [.12, .2], [.35, .3], [.55, .62]]; t = at('tow', 'p4'); posts.forEach(([x, y], i) => objs.push(magnet(tl, X(x), Y(y), t + .3 + i * .17, 14, DARK))); put(U, dashed(Array.from({ length: 41 }, (_, i) => [X(.87) + Math.cos(i * Math.PI / 20) * 135, Y(.32) + Math.sin(i * Math.PI / 20) * 150]), { w: 7, dash: 26, gap: 18 }), at('tow', 'p4', 'Close'), 1.1); put(U, T('fits', X(.87), Y(.32) - 172, 54, mid), at('tow', 'p4', 'this post'), .8); put(K, T('beach', X(.18), Y(.86) + 14, 36), t + 2, .5);
  t = at('tow', 'p5', 'before'); put(K, T('map ready before', 3660, 1105, 40), t, 1.2); put(U, T('10 ms', 4225, 1108, 54), at('tow', 'p5', 'ten'), .9);
  hold(S.tow.start - 1, at('tow', 'p3') - .4, left); hold(at('tow', 'p3') + .7, S.tow.end, fit(...B));

  // ---- 3. chances × weights = value
  const v1 = value(F, 'wedding'), v2 = value(F, 'furious'), Q = [1920, 2030, 2140, 2250], act = Object.keys(F.weights), sign = (v, d = 2) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(d), M = [900, 1375], o = 350, face = (x, y, happy) => [circle(x, y, 40, { w: 8 }), line(x - 15, y - 12, x - 15, y - 4, { w: 8 }), line(x + 15, y - 12, x + 15, y - 4, { w: 8 }), happy ? arc(x, y + 2, 20, .4, 2.7, { w: 7 }) : arc(x, y + 30, 18, -2.7, -.4, { w: 7 }), ...(happy ? [] : [line(x - 26, y - 28, x - 7, y - 18, { w: 7 }), line(x + 26, y - 28, x + 7, y - 18, { w: 7 })])];
  t = at('sum', 'p1', 'one post') - .4; put(K, [face(M[0] + 40, 1770, 1), T('wedding', M[0] + 95, 1790, 52)], t, 1.4);
  const cell = (col, i, v, t0, d = .7) => { put(K, T(v.p[i].toFixed(i === 3 && !col ? 3 : 2), M[col], Q[i], 42), t0, d * .5); put(v.part[i] < 0 ? R : K, T(sign(v.part[i]), M[col] + o, Q[i], 50, right), t0 + d * .5, d * .6); }, w1 = { p: F.posts.wedding, ...v1 }, w2 = { p: F.posts.furious, ...v2 }, row = (i, t0) => { put(K, T(act[i], 330, Q[i], 50), t0, .5); put(F.weights[act[i]] < 0 ? R : U, T('× ' + String(F.weights[act[i]]).replace('-', '−'), 686, Q[i], 44), t0 + .55, .5); };
  row(0, at('sum', 'p2')); cell(0, 0, w1, at('sum', 'p2', 'a like'), 1); row(1, at('sum', 'p2', 'And a nine')); cell(0, 1, w1, at('sum', 'p2', 'a comment') - .1, 1); put(U, arc(M[0] + o - 82, Q[1] - 24, 98, -2.3, 4.3, { ry: 48, w: 8 }), at('sum', 'p2', 'biggest'), .6);
  row(2, at('sum', 'p3')); cell(0, 2, w1, at('sum', 'p3', 'a share') - .35, .7); row(3, at('sum', 'p3', 'and take')); cell(0, 3, w1, at('sum', 'p3', 'a hide'), 1); t = at('sum', 'p3', 'The value'); put(K, [line(330, 2300, 1240, 2297, { w: 9 }), T('value', 330, 2420, 60)], t, .8); put(U, T(v1.sum.toFixed(2), M[0] + o, 2425, 96, right), t + .85, 1);
  t = at('sum', 'p4'); put(K, [face(M[1] + 40, 1770, 0), T('furious', M[1] + 95, 1790, 52)], t + .2, 1.3); [0, 1, 2].forEach((i, n) => cell(1, i, w2, at('sum', 'p4', 'It gets') + n * .85, .75));
  t = at('sum', 'p5', 'three'); cell(1, 3, w2, t + .4, 1.2); t = at('sum', 'p5', 'The value'); put(K, line(M[1] - 40, 2297, M[1] + 350, 2300, { w: 9 }), t - .3, .3); put(R, [T(sign(v2.sum), M[1] + o, 2425, 96, right), arc(M[1] + 190, 2378, 205, -2.3, 4.3, { ry: 78, w: 9 })], t + .1, 1.7);
  t = at('sum', 'p6', 'And people'); put(U, [rect(672, 1855, 182, 420, { w: 9 }), T('people choose', 500, 2505, 48)], t, 1.7); put(U, arrow(735, 2455, 755, 2290, { w: 8, head: 26 }), t + 1.75, .4);
  hold(S.sum.start - 1, S.sum.end, fit(...C));

  // ---- 4. mix: photo cards that slide, then the whole board
  const slot = i => 2090 + i * 290, cy = 1960; t = at('mix', 'p1') - .4; put(K, [[0, 1, 2, 3, 4].map(i => T(String(i + 1), slot(i), 1925, 50, mid))], t, .9); put(K, T('by value only', 1980, 1800, 66), at('mix', 'p1', 'best posts') - .4, 1.3);
  const land = ['Cat,', 'cat, cat, cat, w', 'cat, cat, w', 'cat, w', 'wedding'].map(s => at('mix', 'p1', s) + .15), go = at('mix', 'p3', 'Two cats'), wed = at('mix', 'p3', 'The wedding') + .9, last = at('mix', 'p3', 'cooking') + .1;
  objs.push(card(tl, [[land[0], slot(0), cy]], art.cat(0), 'cat'), card(tl, [[land[1], slot(1), cy], [wed - .3, slot(4), cy]], art.cat(1), 'cat', { slide: 1 }), card(tl, [[land[2], slot(2), cy]], art.cat(2), 'cat', { off: go }), card(tl, [[land[3], slot(3), cy]], art.cat(3), 'cat', { off: go + .2 }), card(tl, [[land[4], slot(4), cy], [wed, slot(1), cy]], art.wedding, 'wedding', { slide: 1 }), card(tl, [[last, slot(2), cy]], art.cooking, 'cooking'), card(tl, [[at('mix', 'p3', 'new person') + .1, slot(3), cy]], art.fresh, 'new!'));
  put(R, [T('boring?', slot(3), 2320, 62, mid)], at('mix', 'p2', 'Boring'), 1.1);
  const wipe = (x, y, w, t0, d) => tl.erase(Array.from({ length: 41 }, (_, i) => [x + w * (i % 21) / 20 * 1, y + (i > 20 ? 45 : 0)]).map(([a, b], i) => i > 20 ? [2 * x + w - a, b] : [a, b]), t0, d, { width: 110, strength: .99 });
  wipe(slot(3) - 150, 2280, 300, at('mix', 'p3') + .1, .6); wipe(1985, 1755, 640, at('mix', 'p3') + .55, .7); put(U, T('with rules', 1980, 1800, 66), go + .3, 1);
  t = at('mix', 'p4', 'But people'); put(U, [line(1975, 2262, 3370, 2262, { w: 9 }), line(1975, 2262, 1975, 2232, { w: 9 }), line(3370, 2262, 3370, 2232, { w: 9 })], t - .7, .65); put(U, T('judged as a whole', 2670, 2380, 60, mid), t, 1.7);
  t = at('mix', 'p5'); put(K, T('fetch many', 3650, 1930, 170), at('mix', 'p5', 'Fetch') - .5, 1); put(K, T('check few', 3650, 2190, 170), at('mix', 'p5', 'Check') + .1, 1); put(K, T('then mix', 3650, 2450, 170), at('mix', 'p5', 'Then') + .45, .9); put(U, line(3660, 2510, 4750, 2500, { w: 20 }), at('mix', 'p5', 'Then') + 1.4, .4);
  hold(S.mix.start - 1, t - .5, fit(...D)); hold(t + .8, c.dur, fit(290, 290, 4800, 2270));
  tl.end();
  const old = (s, x, y, h, a) => W.text(s, x, y, { h, alpha: a, color: '#8d949e' });
  return { tl, cam: new W.Camera(cam), size: [5480, 2900], objs, pens, ghosts: [...old('top 20', 900, 1420, 140, .06), ...old('click', 4100, 1420, 130, .05), circle(2700, 1420, 110, { w: 10, alpha: .05, color: '#7f93b8' })] };
}
