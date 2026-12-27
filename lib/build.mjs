import fs from 'node:fs/promises'; import { existsSync } from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn, execFile } from 'node:child_process'; import { promisify } from 'node:util'; import { createRequire } from 'node:module';
import { compile, validate, uncovered, srt, size, THEMES } from '../engine/core.js';
export const ROOT = path.resolve(import.meta.dirname, '..'), PROJECTS = path.join(ROOT, 'projects'), dir = (id, ...p) => path.join(PROJECTS, id, ...p);
const run = promisify(execFile), PY = path.join(ROOT, '.venv/bin/python');
export const load = async id => JSON.parse(await fs.readFile(dir(id, 'project.json'), 'utf8'));
export async function save(id, p) { const f = dir(id, 'project.json'); if (existsSync(f)) { await fs.mkdir(dir(id, 'history'), { recursive: true }); await fs.copyFile(f, dir(id, 'history', `${Date.now()}.json`)); const old = (await fs.readdir(dir(id, 'history'))).sort().slice(0, -50); for (const o of old) await fs.rm(dir(id, 'history', o)); } await fs.writeFile(f + '.tmp', JSON.stringify(p, null, 1)); await fs.rename(f + '.tmp', f); }
/** Speaker of a line: project.cast[phrase.who], else the narrator. */
const voiceOf = (p, x) => ({ voice: p.cast?.[x.who]?.voice ?? p.voice, speed: x.speed ?? p.cast?.[x.who]?.speed ?? p.speed });
export const voiceKey = (p, x) => crypto.createHash('sha1').update(JSON.stringify([x.say, voiceOf(p, x).voice, voiceOf(p, x).speed, 1])).digest('hex').slice(0, 20);
const index = async id => { try { return JSON.parse(await fs.readFile(dir(id, 'audio', 'index.json'), 'utf8')); } catch { return {}; } };
/** Real audio length per phrase; phrases with no recording are absent. */
export async function timings(id, p) { const ix = await index(id); return Object.fromEntries(p.scenes.map(s => [s.id, Object.fromEntries(s.phrases.map(x => [x.id, ix[voiceKey(p, x)]]).filter(x => x[1]))]).concat(p.presenter && await mixFresh(id, p) ? [['_mouth', await fs.readFile(dir(id, 'audio', 'mouth.json'), 'utf8').then(JSON.parse, () => undefined)]] : [])); }
function py(cmd, req, line) { return new Promise((ok, no) => { const c = spawn(PY, [path.join(ROOT, 'voice/voice.py'), cmd]); let buf = '', err = ''; c.on('error', no); c.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { line?.(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); } }); c.stderr.on('data', d => err += d); c.on('close', k => k ? no(new Error(`Voice step failed: ${err.trim().split('\n').at(-1)}`)) : ok()); c.stdin.on('error', () => {}); c.stdin.end(JSON.stringify(req)); }); }
/** What the markers, eraser and magnets do on a whiteboard project, so the mixer can give each one its sound. */
async function boardSounds(id, p, c) { const W = await import('../engine/board/wb.js'), { sounds, fit, clock } = await import('../engine/board/index.js'); W.setFont('tech', JSON.parse(await fs.readFile(path.join(ROOT, 'assets/fonts/EMSTech.json'), 'utf8'))); return sounds(c, (await import(dir(id, p.board))).default(W, c, { fit, at: clock(c) })); }
/** Record only phrases that changed, then mix one soundtrack. */
export async function buildVoice(id, onProgress = () => {}) {
  const p = await load(id), errs = validate(p); if (errs.length) throw new Error(errs.join('\n'));
  await fs.mkdir(dir(id, 'audio'), { recursive: true }); const ix = await index(id), jobs = new Map();
  for (const s of p.scenes) for (const x of s.phrases) { const k = voiceKey(p, x), out = dir(id, 'audio', k + '.wav'); if (!ix[k] || !existsSync(out)) jobs.set(k, { key: k, say: x.say, ...voiceOf(p, x), out }); }
  let n = 0; if (jobs.size) await py('speak', { jobs: [...jobs.values()] }, r => { ix[r.key] = r.seconds; onProgress(++n / jobs.size * .9); });
  await fs.writeFile(dir(id, 'audio', 'index.json'), JSON.stringify(ix));
  const c = compile(p, await timings(id, p)), board = p.board ? await boardSounds(id, p, c) : undefined; await py('mix', { board, dur: c.dur, music: p.music || {}, out: dir(id, 'audio', 'mix.tmp'), mouth: dir(id, 'audio', 'mouth.json'), clips: c.scenes.flatMap(s => s.phrases.map(x => ({ file: dir(id, 'audio', voiceKey(p, x) + '.wav'), start: s.start + x.start }))) });
  await fs.rename(dir(id, 'audio', 'mix.tmp'), dir(id, 'audio', 'mix.wav')); await fs.writeFile(dir(id, 'audio', 'mix.sig'), mixSig(p)); await fs.writeFile(dir(id, 'captions.srt'), srt(c)); onProgress(1); return { recorded: jobs.size, seconds: c.dur };
}
const browser = () => { const { chromium } = createRequire(import.meta.url)('playwright'); return chromium.launch(); };
async function openPage(b, base, id, scale, theme = '') { const pg = await b.newPage({ viewport: { width: 800, height: 450 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.goto(`${base}/web/render.html?id=${id}&scale=${scale}&theme=${theme}`); await pg.waitForFunction(() => window.ready || window.failed, null, { timeout: 30000 }); const f = await pg.evaluate(() => window.failed); if (f || errs.length) throw new Error(f || errs[0]); return pg; }
export async function stills(base, id, times, outDir, scale = .5, theme) { const b = await browser(); try { const pg = await openPage(b, base, id, scale, theme); await fs.mkdir(outDir, { recursive: true }); for (const [n, t] of times) await fs.writeFile(path.join(outDir, n + '.jpg'), Buffer.from(await pg.evaluate(t => window.grab(t), t), 'base64')); } finally { await b.close(); } }
export async function exportVideo(base, id, { fps = 30, draft = false, workers = 4, theme } = {}, onProgress = () => {}) {
  if (theme && !Object.hasOwn(THEMES, theme)) throw new Error(`Unknown theme "${theme}"`);
  await buildVoice(id); const p = await load(id), c = compile(p, await timings(id, p)); if (c.estimated) throw new Error(`${c.estimated} phrases have no recorded voice`);
  const total = Math.round(c.dur * fps), scale = draft ? .5 : 1, tmp = dir(id, 'out', `tmp-${Date.now()}`), stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'), name = `${id}-${theme ? theme + '-' : ''}${draft ? 'draft-' : ''}${fps}fps-${stamp}.mp4`, out = dir(id, 'out', name); await fs.mkdir(tmp, { recursive: true });
  const b = await browser(); let done = 0;
  try {
    const crew = Math.min(workers, Math.max(1, Math.ceil(total / 60))), n = crew === 1 ? 1 : crew * 6, parts = Array.from({ length: n }, (_, i) => [Math.floor(total * i / n), Math.floor(total * (i + 1) / n)]);
    let nextPart = 0; // short parts, so a slow scene does not leave the other workers waiting
    await Promise.all(Array.from({ length: crew }, async () => { const pg = await openPage(b, base, id, scale, theme); while (nextPart < n) { const i = nextPart++, [a, z] = parts[i];
      const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', fps, '-i', '-', '-c:v', 'libx264', '-preset', draft ? 'ultrafast' : 'fast', '-crf', draft ? 26 : 18, '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-color_range', 'tv', path.join(tmp, `${i}.mp4`)].map(String)); let err = ''; ff.stderr.on('data', d => err += d); ff.stdin.on('error', () => {}); const end = new Promise((ok, no) => { ff.on('error', no); ff.on('close', k => k ? no(new Error('ffmpeg: ' + err)) : ok()); }); end.catch(() => {});
      for (let f = a; f < z; f++) { const buf = Buffer.from(await pg.evaluate(t => window.grab(t), f / fps), 'base64'); if (!ff.stdin.write(buf)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), end]); onProgress(++done / total * .97); }
      ff.stdin.end(); await end;
    } }));
    await fs.writeFile(path.join(tmp, 'list.txt'), parts.map((_, i) => `file '${i}.mp4'`).join('\n'));
    await run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-i', path.join(tmp, 'list.txt'), '-i', dir(id, 'audio', 'mix.wav'), '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', String(total / fps), out]);
  } finally { await b.close(); await fs.rm(tmp, { recursive: true, force: true }); }
  const info = JSON.parse((await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,duration', '-of', 'json', out])).stdout).streams, v = info.find(s => s.width), a = info.find(s => !s.width);
  if (v?.codec_name !== 'h264' || v.width !== size(p)[0] * scale || v.height !== size(p)[1] * scale || +v.nb_frames !== total || !a || Math.abs(a.duration - total / fps) > .15) throw new Error('Finished file failed its checks: ' + JSON.stringify(info));
  onProgress(1); return { name, frames: total, seconds: total / fps };
}
/** Identifies the soundtrack a project needs, so the editor knows when it is out of date. */
export const mixSig = p => crypto.createHash('sha1').update(JSON.stringify([p.music, p.scenes.map(s => [s.minDuration, s.phrases.map(x => [voiceKey(p, x), x.pause])])])).digest('hex');
export const mixFresh = async (id, p) => { try { return await fs.readFile(dir(id, 'audio', 'mix.sig'), 'utf8') === mixSig(p) && existsSync(dir(id, 'audio', 'mix.wav')); } catch { return false; } };
export async function report(id) { const p = await load(id), errors = validate(p); if (errors.length) return { errors, warnings: [] }; const c = compile(p, await timings(id, p)), u = uncovered(p), warnings = []; if (u.length) warnings.push(`Never explained: ${u.join(', ')}`); if (c.estimated) warnings.push(`${c.estimated} phrases need a new recording`); return { errors, warnings }; }
