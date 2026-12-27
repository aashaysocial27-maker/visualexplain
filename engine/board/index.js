// Whiteboard scenes: a project names a module in `board`, and scenes with board:true are drawn by it on one marker board.
import * as W from './wb.js'; import { captions } from '../core.js'; import { presenter } from '../draw.js';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), io = k => (k = cl(k), k * k * (3 - 2 * k)), PAPER = '#f5f1e6';
/** Camera key that fits a board area into the part of the frame left free by the presenter and the subtitles. */
export const fit = (x, y, w, h) => { const z = Math.min(1480 / w, 840 / h); return [x + w / 2 + 160 / z, y + h / 2 + 65 / z, z]; };
/** Time a piece of a phrase is said, estimated from its place in the sentence. */
export const clock = c => (scene, phrase, words = '') => { const s = c.scenes.find(s => s.id === scene), x = s.phrases.find(x => x.id === phrase), i = x.say.indexOf(words); if (i < 0) throw new Error(`"${words}" is not in ${scene}/${phrase}`); return s.start + x.start + (x.end - x.start) * i / x.say.length; };
export const onBoard = (c, t) => { const s = c.scenes.find(s => t < s.end) || c.scenes.at(-1); return s.board ? s : null; };
/** Sounds for the mixer: only what happens while the board is on screen. */
export const sounds = (c, F) => F.tl.ev.filter(e => onBoard(c, e.t)).map(e => ({ ...e, z: F.cam.at(e.t).z }));
export async function openBoard(c, make) {
  await Promise.all([W.loadFont('tech', '/assets/fonts/EMSTech.json'), new FontFace('VHand', 'url(/assets/fonts/ArchitectsDaughter-Regular.ttf)').load().then(f => document.fonts.add(f))]);
  const F = make(W, c, { fit, at: clock(c) }), B = new W.Board(F.tl, { W: F.size[0], H: F.size[1], ghosts: F.ghosts }), cv = new OffscreenCanvas(1920, 1080), x = cv.getContext('2d'), sum = new OffscreenCanvas(1920, 1080), sx = sum.getContext('2d');
  for (const e of F.tl.erasers) B.objs.push({ draw: (g, t, k) => W.drawEraser(g, e, t, k) });
  B.objs.push(...F.objs, ...F.pens.map(p => ({ draw: (g, t, k) => W.drawMarker(g, p, W.penPose(p, t, F.cam), k, t) })));
  // A board that is not changing is drawn once and kept: same camera, no pen, eraser or prop in motion, same marks finished.
  let kept = ''; const state = t => {
    if (F.pens.some(p => W.penPose(p, t, F.cam)) || F.tl.erasers.some(e => t > e.t0 - .5 && t < e.t1 + .5) || F.objs.some(o => !o.moves || o.moves.some(([a, b]) => t >= a - .05 && t <= b + .05))) return '';
    const k = F.cam.at(t), q = F.cam.at(t + 1 / 60), p = F.cam.at(t - 1 / 60); if ([q, p].some(v => v.x !== k.x || v.y !== k.y || v.z !== k.z)) return '';
    return [k.x, k.y, k.z, F.tl.strokes.filter(s => s.t1 <= t).length, F.tl.erasers.filter(e => e.t1 <= t).length, ...F.objs.map(o => o.moves.filter(m => m[1] <= t).length)].join();
  };
  const shot = t => { const s = state(t); if (s && s === kept) return sum; kept = s; // average sub-frames while the camera moves fast
    const a = F.cam.at(t - 1 / 60), b = F.cam.at(t + 1 / 60), far = Math.max(...[[0, 0], [1920, 1080]].map(([u, v]) => { const p = [a.x + (u - 960) / a.z, a.y + (v - 540) / a.z]; return Math.hypot(960 + (p[0] - b.x) * b.z - u, 540 + (p[1] - b.y) * b.z - v); })), n = far < 14 ? 1 : Math.min(30, Math.ceil(far / 4));
    for (let i = 0; i < n; i++) { B.render(x, t + (n > 1 ? (i / (n - 1) - .5) / 60 : 0), F.cam); sx.globalAlpha = 1 / (i + 1); sx.drawImage(cv, 0, 0); } return sum;
  };
  const caps = captions(c);
  return (g, t) => {
    const s = onBoard(c, t), prev = c.scenes[s.i - 1], next = c.scenes[s.i + 1], In = prev?.board ? 1 : io((t - s.start) / .55), Out = next?.board ? 0 : io((t - s.end + .45) / .45), dx = 2100 * (1 - In) - 2100 * Out;
    g.fillStyle = PAPER; g.fillRect(0, 0, 1920, 1080);
    const im = shot(t); if (dx) { g.save(); g.shadowColor = 'rgba(50,40,30,.35)'; g.shadowBlur = 40; g.fillStyle = '#b9bec6'; g.fillRect(dx - 22, -20, 1964, 1120); g.restore(); } g.drawImage(im, dx, 0);
    presenter(g, c, s, t);
    const k = c.p.captions?.on !== false && caps.find(k => t >= k.start && t < k.end);
    if (k) { g.save(); g.font = '41px VHand'; g.textBaseline = 'middle'; const ws = k.text.split(' '), L = ['']; const half = k.text.length > 46 ? k.text.length / 2 : 99; for (const w of ws) { if (L.length < 2 && L[0].length + w.length / 2 > half) L.push(''); L[L.length - 1] += (L.at(-1) ? ' ' : '') + w; }
      const bw = Math.max(...L.map(l => g.measureText(l).width)) + 110, bh = 30 + 50 * L.length, y0 = 1052 - bh, x0 = 800 - bw / 2; g.fillStyle = 'rgba(253,252,248,.93)'; g.shadowColor = 'rgba(40,40,50,.22)'; g.shadowBlur = 14; g.shadowOffsetY = 3; g.beginPath(); g.roundRect(x0, y0, bw, bh, 18); g.fill(); g.shadowColor = 'transparent';
      g.strokeStyle = W.INK.blue; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 + 24, y0 + bh / 2 + 3); g.lineTo(x0 + 48, y0 + bh / 2 - 3); g.stroke(); g.fillStyle = '#23262c'; L.forEach((l, i) => g.fillText(l, x0 + 72, y0 + 42 + 50 * i)); g.restore(); }
    g.fillStyle = '#b9a696'; g.fillRect(0, 1075, 1920, 5); g.fillStyle = '#a8602a'; g.fillRect(0, 1075, 1920 * t / c.dur, 5);
  };
}
