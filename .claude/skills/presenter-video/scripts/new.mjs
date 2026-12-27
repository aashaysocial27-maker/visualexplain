// node new.mjs <id> tall|wide "<title>"   or   node new.mjs <id> --from <existing project>
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), [id, how, what] = process.argv.slice(2), at = (...p) => path.join(root, 'projects', ...p), stop = m => { console.error(m); process.exit(1); };
if (!/^[a-z0-9-]+$/.test(id || '') || !['tall', 'wide', '--from'].includes(how) || !what) stop('Usage: new.mjs <id> tall|wide "<title>"  or  new.mjs <id> --from <project>');
if (fs.existsSync(at(id))) stop(`projects/${id} already exists; choose another id`);
let p;
if (how === '--from') {
  if (!/^[a-z0-9-]+$/.test(what) || !fs.existsSync(at(what, 'project.json'))) stop(`projects/${what} does not exist`);
  p = JSON.parse(fs.readFileSync(at(what, 'project.json'), 'utf8')); p.from = what; p.title = 'Presenter: ' + p.title.replace(/^(Short|Presenter): /, '');
  for (const s of p.scenes) { delete s.background; for (const x of s.phrases) x.pause = Math.max(x.pause ?? 0, .7); }
} else p = { version: 1, title: what, terms: [], data: {}, scenes: [], ...(how === 'tall' && { format: 'tall' }) };
const tall = p.format === 'tall';
if (!tall) for (const s of p.scenes) if (!['title', 'talk', 'bars'].includes(s.type) && !(s.type === 'rings' && !s.params?.drops?.length)) s.room = true; // keep the corner free for the presenter
Object.assign(p, { id, theme: 'coffee', presenter: 'labs', voice: 'xm_teen', speed: tall ? .92 : .89, captions: { ...p.captions, on: true }, music: { on: true, volume: tall ? .04 : .05 } });
fs.mkdirSync(at(id)); if (p.image) fs.copyFileSync(at(what, p.image), at(id, p.image));
fs.writeFileSync(at(id, 'project.json'), JSON.stringify(p, null, 1) + '\n');
console.log(`Created projects/${id}/project.json (${tall ? 'tall' : 'wide'}, ${p.scenes.length} scenes). Next: ${p.scenes.length ? tall ? 'add moods and talk scenes, fit the chart areas around the presenter' : 'add moods and talk scenes, then look at the stills' : 'write the scenes'}.`);
