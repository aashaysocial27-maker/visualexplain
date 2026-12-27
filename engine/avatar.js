// The "AI Builder Labs" presenter: one cartoon character, drawn in code. Moods change the face; the arms stay at the sides.
import { MOODS } from './core.js';
const mix = (a, b, k) => a + (b - a) * k, SKIN = '#bd8560', SHADE = '#a06c4b', HAIR = '#231c1a', FRAME = '#17171c', COFFEE = '#6f4e37', DARK = '#543824', LIP = '#8f4a45';
export const blend = (a, b, k) => Object.fromEntries(Object.keys(MOODS.happy).map(q => [q, mix(MOODS[a][q], MOODS[b][q], k)]));
/** Head centre at x, y. `face` comes from blend(); `mouth` and `blink` run from 0 to 1; `t` drives breathing and small movements. */
export function avatar(g, { x, y, s, face: E, mouth: m = 0, blink = 0, t = 0 }) {
  const fill = (c, f) => { g.beginPath(); f(); g.fillStyle = c; g.fill(); }, line = (c, w, f) => { g.beginPath(); f(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }, el = (a, b, c, d) => g.ellipse(a, b, c, d, 0, 0, 7), poly = (...p) => p.forEach(q => g.lineTo(...q));
  const br = Math.sin(t * 1.9) * 2.5;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
  // body, coffee hoodie
  g.save(); g.translate(0, 150); g.scale(.8, .86); g.translate(0, -150);
  for (const q of [-1, 1]) line(DARK, 66, () => { g.moveTo(q * 140, 238 + br); g.quadraticCurveTo(q * 184, 330, q * (178 + Math.sin(t * 1.5 + q) * 5.4), 520); });
  fill(SHADE, () => g.roundRect(-34, 92, 68, 90, 20));
  fill(COFFEE, () => { g.moveTo(-52, 150 + br); g.bezierCurveTo(-120, 166 + br, -168, 176 + br, -176, 262); g.lineTo(-160, 560); g.lineTo(160, 560); g.lineTo(176, 262); g.bezierCurveTo(168, 176 + br, 120, 166 + br, 52, 150 + br); g.quadraticCurveTo(0, 196 + br, -52, 150 + br); g.closePath(); });
  line(DARK, 30, () => { g.moveTo(-74, 150 + br); g.quadraticCurveTo(-30, 216 + br, 0, 218 + br); g.quadraticCurveTo(30, 216 + br, 74, 150 + br); });
  line('#eef3ee', 6, () => { g.moveTo(-24, 222); g.lineTo(-27, 278 + br); g.moveTo(24, 222); g.lineTo(27, 272 + br); });
  fill(DARK, () => { poly([-80, 410], [80, 410], [108, 500], [-108, 500]); g.closePath(); });
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '50px VHead'; const w1 = g.measureText('AI ').width, w = w1 + g.measureText('Builder').width; g.fillStyle = '#ffc857'; g.fillText('AI ', -w / 2, 322); g.fillStyle = '#fff'; g.fillText('Builder', w1 - w / 2, 322); g.textAlign = 'center'; g.font = '44px VHead'; g.fillText('Labs', 0, 372);
  g.restore();
  // head
  g.translate(0, 110); g.rotate(E.tilt + Math.sin(t * 1.3) * .02); g.translate(0, -110 + br * .6 - m * 3); g.scale(.96, 1); g.translate(0, 110); g.scale(1.03, .88); g.translate(0, -110);
  for (const q of [-1, 1]) { fill(SHADE, () => el(q * 98, 4, 18, 27)); fill(SKIN, () => el(q * 96, 3, 12, 19)); }
  fill(SKIN, () => { g.moveTo(-97, -40); g.bezierCurveTo(-104, -150, 104, -150, 97, -40); g.bezierCurveTo(100, 60, 72, 136, 0, 138); g.bezierCurveTo(-72, 136, -100, 60, -97, -40); });
  fill(SKIN, () => el(0, -52, 95, 88));
  fill(HAIR, () => { g.moveTo(-98, -2); g.bezierCurveTo(-124, -92, -92, -172, 2, -172); g.bezierCurveTo(94, -172, 124, -92, 98, -2); poly([88, -42], [76, -90], [60, -78], [38, -108], [17, -80], [-8, -110], [-30, -80], [-48, -106], [-68, -76], [-80, -90], [-89, -40]); g.closePath(); });
  fill(HAIR, () => { poly([-62, -150], [-58, -184], [-30, -164], [-14, -196], [10, -168], [36, -190], [44, -160], [72, -166], [70, -134]); g.closePath(); });
  if (E.cheek > .05) { const a = g.globalAlpha; g.globalAlpha = a * .28 * E.cheek; for (const q of [-1, 1]) fill('#d9544a', () => el(q * 66, 30, 17, 10)); g.globalAlpha = a; }
  for (const q of [-1, 1]) {
    const cx = q * 42, open = E.eye * (1 - blink);
    if (open >= .25) { g.save(); fill('#fff', () => el(cx, -14, 21, 19 * open)); g.clip(); fill('#2a1a12', () => el(cx + E.lookX * 9, -14 + E.lookY * 7, 10, 10.5)); fill('#fff', () => el(cx + E.lookX * 9 + 3.5, -18 + E.lookY * 7, 3.2, 3.2)); g.restore(); }
    else line(HAIR, 4.5, () => { g.moveTo(cx - 18, -13); g.quadraticCurveTo(cx, -7, cx + 18, -13); });
    line(HAIR, 7.5, () => { g.moveTo(cx - q * 20, -56 - E.brow - E.inner * .95); g.quadraticCurveTo(cx + q * 4, -65 - E.brow, cx + q * 25, -54 - E.brow + E.inner * .35); });
    line(FRAME, 7, () => g.roundRect(cx - 34, -41, 68, 54, 13)); line(FRAME, 7, () => { g.moveTo(q * 76, -24); g.lineTo(q * 96, -20); });
  }
  line(FRAME, 7, () => { g.moveTo(-8, -22); g.quadraticCurveTo(0, -28, 8, -22); }); line(SHADE, 5, () => { g.moveTo(-3, 2); g.quadraticCurveTo(-16, 30, -4, 31); g.quadraticCurveTo(4, 34, 12, 28); });
  const W = mix(30, 21, m) + E.smile * 8, c = 66, u = E.smile * 11, lip = () => { g.moveTo(-W, c - u * .5); g.quadraticCurveTo(0, c - 6 + u * .3, W, c - u * .5); };
  if (m > .1) { g.save(); fill('#4c141b', () => { lip(); g.quadraticCurveTo(W * .8, c + 10 + m * 24, 0, c + 10 + m * 25 + u * .3); g.quadraticCurveTo(-W * .8, c + 10 + m * 24, -W, c - u * .5); g.closePath(); }); g.clip(); fill('#fff', () => g.rect(-W, c - 16, W * 2, 19)); fill('#dc6a72', () => el(0, c + 14 + m * 24, 17, 10)); g.restore(); line(LIP, 4, lip); }
  else line(LIP, 6, () => { g.moveTo(-W, c - u * .6); g.quadraticCurveTo(0, c + u * 1.2, W, c - u * .6); });
  g.restore();
}
