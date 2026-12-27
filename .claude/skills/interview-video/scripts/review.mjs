// After recording the voice: chapter times, countdown check and contact sheets. Usage: node review.mjs <id> <outdir>
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { serve } from '../../../../server.mjs'; import { stills, load, timings } from '../../../../lib/build.mjs'; import { compile } from '../../../../engine/core.js';
const [id, out] = process.argv.slice(2); if (!id || !out) { console.error('Usage: node review.mjs <project id> <outdir>'); process.exit(1); }
const p = await load(id), c = compile(p, await timings(id, p)), mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, shots = [];
if (c.estimated) { console.error(`${c.estimated} phrases have no recording yet. Run: node cli.mjs voice ${id}`); process.exit(1); }
console.log(`Length ${mmss(c.dur)}`);
for (const s of c.scenes) {
  console.log(`${mmss(s.start)}  box ${String(s.sheet?.n ?? '-').padEnd(2)}  ${s.title}  [${s.id}]`);
  const n = String(s.i).padStart(2, '0') + '-' + s.id, q = s.phrases, T = s.params?.timer;
  if (s.sheet?.until) shots.push([n + '-1', s.start + s.cue(s.sheet.until) - 1]);
  if (q.length > 2) shots.push([n + '-2', s.start + q[q.length >> 1].end - .2]);
  shots.push([n + '-3', s.start + q.at(-1).end - .2]);
  if (T) { const a = s.cue(T.at), k = q.findLastIndex(x => x.start <= a), x = q[k], stop = q[k + 1]?.start ?? s.dur, best = (x.end - x.start + .7).toFixed(1); shots.push([n + '-4', s.start + a + 1.5]); if (a < x.end) console.log(`   COUNTDOWN starts while the question is still spoken; use "${x.id}+${best}"`); else if (a + T.secs > stop) console.log(`   COUNTDOWN is cut off; use "${x.id}+${best}" and a pause of at least ${(T.secs + .8).toFixed(1)}`); }
}
fs.rmSync(path.join(out, 'stills'), { recursive: true, force: true }); const { s: srv, base } = await serve(0); try { await stills(base, id, shots, path.join(out, 'stills')); } finally { srv.close(); srv.closeAllConnections(); }
const files = fs.readdirSync(path.join(out, 'stills')).sort(), per = 12; for (const f of fs.readdirSync(out)) if (/^sheet-\d+\.jpg$/.test(f)) fs.rmSync(path.join(out, f));
for (let i = 0; i * per < files.length; i++) { const list = path.join(out, 'list.txt'), f = path.join(out, `sheet-${i + 1}.jpg`), part = files.slice(i * per, (i + 1) * per); fs.writeFileSync(list, part.map(x => `file '${path.resolve(out, 'stills', x)}'\nduration 1`).join('\n')); const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', `fps=1,scale=640:-2,tile=3x${Math.ceil(part.length / 3)}:padding=6`, '-frames:v', '1', f], { encoding: 'utf8' }); if (r.status) { console.error(r.stderr); process.exit(1); } fs.rmSync(list); console.log(`${f}: ${part.map(x => x.replace('.jpg', '')).join(', ')}`); }
