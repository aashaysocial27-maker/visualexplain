// Shared by the browser preview, the exporter and the tests. No I/O here.
/** Finished size of a project: wide video, or a tall short. */
export const size = p => p.format === 'tall' ? [1080, 1920] : [1920, 1080];
export const W = 1920, H = 1080, LEAD = 0.6, TAIL = 0.7, PAUSE = 0.35;

/** Presenter moods: brow height, inner-brow lift, eye opening, smile, gaze, head tilt, blush. */
export const MOODS = {
  happy: { brow: 6, inner: 0, eye: .92, smile: 1, lookX: 0, lookY: 0, tilt: -.03, cheek: 1 },
  surprised: { brow: 26, inner: 4, eye: 1.28, smile: .05, lookX: 0, lookY: 0, tilt: 0, cheek: 0 },
  worried: { brow: 6, inner: 17, eye: .95, smile: -.8, lookX: -.25, lookY: .2, tilt: .07, cheek: 0 },
  thinking: { brow: 12, inner: -5, eye: .85, smile: .1, lookX: .75, lookY: -.7, tilt: .08, cheek: 0 },
  confident: { brow: 8, inner: -7, eye: .95, smile: .9, lookX: 0, lookY: 0, tilt: -.05, cheek: .6 },
};
export const THEMES = {
  coffee: { bg: '#ffffff', bg2: '#f3ece4', panel: '#fbf7f2', line: '#b9a696', text: '#2b1d14', mute: '#75614f', att: '#a8602a', ff: '#1d63a8', norm: '#7c6a3c', emb: '#12805c', out: '#c23b2a', deep: '#7a52c7', dark: '#ffffff' },
  petrol: { bg: '#0c1a1f', bg2: '#12272e', panel: '#17313a', line: '#48666f', text: '#f4efe4', mute: '#9fb4b8', att: '#ffb454', ff: '#86c5ff', norm: '#d9c9a3', emb: '#7fdcbc', out: '#ff8370', dark: '#0c1a1f' },
  aubergine: { bg: '#1b1424', bg2: '#271c34', panel: '#332544', line: '#6b5a80', text: '#f6eff8', mute: '#b8a8c6', att: '#ffc857', ff: '#8fb8ff', norm: '#d8c7e6', emb: '#8fe3b0', out: '#ff7f8e', dark: '#1b1424' },
  white: { bg: '#ffffff', bg2: '#f4f2fa', panel: '#eae6f5', line: '#b3aac8', text: '#1f1637', mute: '#665d7d', att: '#6a2bd9', ff: '#1f5fd0', norm: '#8a7fa8', emb: '#0c7a4d', out: '#c81e4a', dark: '#ffffff' },
  paper: { bg: '#f5f1e6', bg2: '#ebe5d4', panel: '#ffffff', line: '#a89f8a', text: '#22282c', mute: '#5f6668', att: '#c06a00', ff: '#1d63a8', norm: '#7c6a3c', emb: '#12805c', out: '#c23b2a', dark: '#ffffff' },
};
export const TRANSITIONS = ['fade', 'slide', 'zoom', 'cut'];

// ---- maths: every number shown on screen comes from here ----
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const matmul = (A, B) => A.map(r => B[0].map((_, j) => dot(r, B.map(b => b[j]))));
export const add = (A, B) => A.map((r, i) => r.map((x, j) => x + B[i][j]));
export const softmax = xs => { const m = Math.max(...xs), e = xs.map(x => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map(x => x / s); };
export const posEnc = (n, d) => Array.from({ length: n }, (_, p) => Array.from({ length: d }, (_, i) => { const a = p / 10000 ** (2 * Math.floor(i / 2) / d); return i % 2 ? Math.cos(a) : Math.sin(a); }));
export function attention(Q, K, V, row) {
  const scores = K.map(k => dot(Q[row], k)), scale = Math.sqrt(K[0].length), scaled = scores.map(s => s / scale), weights = softmax(scaled);
  return { scores, scale, scaled, weights, output: V[0].map((_, j) => dot(weights, V.map(v => v[j]))) };
}
/** Derived matrices for the worked example in project.data. */
export function derive(data) {
  if (!data?.E) return {};
  const P = posEnc(data.E.length, data.E[0].length), X = add(data.E, P);
  return { tokens: data.tokens, E: data.E, P, X, WQ: data.WQ, WK: data.WK, WV: data.WV, ...(data.WQ && { Q: matmul(X, data.WQ), K: matmul(X, data.WK), V: matmul(X, data.WV) }) };
}

/** Probabilities at a temperature; keep = only the k best stay in the draw (top-k). */
export function heat(logits, T, keep = logits.length) { const cut = [...logits].sort((a, b) => b - a)[Math.min(keep, logits.length) - 1]; return softmax(logits.map(x => x < cut ? -1e9 : x / T)); }
/** Guess, measure the error, correct part of it: n guesses that close in on target. */
export const improve = (start, target, rate, n) => { const L = [start]; while (L.length < n) L.push(L.at(-1) + rate * (target - L.at(-1))); return L; };
/** Share of real cases found, and share of alarms that were right. */
export const rates = (found, total, alarms) => ({ recall: found / total, precision: found / (found + alarms) });
export const sigmoid = x => 1 / (1 + Math.exp(-x));
/** Least-squares line through [x, y] points. */
export function lsq(pts) { const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n, b = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0); return x => my + b * (x - mx); }
/** Smooth curve that goes through every point exactly (learned by heart). */
export function through(pts) { const S = [...pts].sort((a, b) => a[0] - b[0]), m = S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }); return x => { let i = S.findIndex(p => p[0] >= x); i = Math.max(1, i < 0 ? S.length - 1 : i); const [a, b] = [S[i - 1], S[i]], h = b[0] - a[0], u = (x - a[0]) / h; return (2 * u ** 3 - 3 * u ** 2 + 1) * a[1] + (u ** 3 - 2 * u ** 2 + u) * h * m[i - 1] + (3 * u ** 2 - 2 * u ** 3) * b[1] + (u ** 3 - u ** 2) * h * m[i]; }; }
export const missBy = (f, pts) => pts.reduce((s, p) => s + Math.abs(f(p[0]) - p[1]), 0) / pts.length;

/** Least-squares weights [b0, b1, ...] for rows [x1, ..., y], solved directly (normal equations). */
export function ols(rows) { const X = rows.map(r => [1, ...r.slice(0, -1)]), n = X[0].length, A = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)), X.reduce((s, r, k) => s + r[i] * rows[k].at(-1), 0)]); for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let k = i; k <= n; k++) A[r][k] -= f * A[i][k]; } } return A.map((r, i) => r[n] / r[i]); }
/** Squared misses of a line [b0, b1] on [x, y] points. */
export const squares = (b, pts) => pts.reduce((s, [x, y]) => s + (y - b[0] - b[1] * x) ** 2, 0);
/** Lines a "squares" scene shows: the average, the best line, or given numbers; extra points count from the line marked extra on. */
export const squareLines = q => q.lines.map(l => { const pts = l.extra ? [...q.points, ...q.extra] : q.points; return { ...l, pts, b: l.fit === 'mean' ? [pts.reduce((s, p) => s + p[1], 0) / pts.length, 0] : l.fit === 'best' ? ols(pts) : l.b }; });
/** Fit on data.houses.train, then judge on houses the model has not seen. */
export function judge(H) { const b = ols(H.train), y = H.test.map(r => r.at(-1)), pred = H.test.map(r => b[0] + r.slice(0, -1).reduce((s, x, i) => s + x * b[i + 1], 0)), m = y.reduce((s, v) => s + v, 0) / y.length, sse = y.reduce((s, v, i) => s + (v - pred[i]) ** 2, 0), sst = y.reduce((s, v) => s + (v - m) ** 2, 0); return { b, y, pred, left: sse / sst, r2: 1 - sse / sst, rmse: Math.sqrt(sse / y.length) }; }
/** In a project with a cast and a presenter, lines without a speaker belong to the presenter. */
export const solo = (p, s) => !!p.presenter && !(p.cast && s.phrases.some(x => x.who));

/** Tokens the network must process to write `answer` tokens after a prompt, without and with a KV cache. */
export const work = (prompt, answer) => ({ without: answer * prompt + answer * (answer - 1) / 2, cached: prompt + answer - 1 });

// ---- spam filter: hand-written rules against learned weights. project.data.filter = {start, signs:[{id,label,spam,good}]} (percent of mails) ----
/** Index of the first rule whose words all occur in the text, or -1. Case-sensitive, like the code on screen. */
export const ruleHit = (rules, text) => rules.findIndex(r => r.all?.length && r.all.every(w => text.includes(w)));
/** Weight of a sign: log of how much more often it occurs in spam than in good mail, to one decimal. */
export const weight = g => Math.round(Math.log(g.spam / g.good) * 10) / 10;
/** Running total from the start value through the given signs, and the chance it stands for. */
export function weigh(F, ids) { const parts = [F.start, ...ids.map(i => weight(F.signs.find(g => g.id === i)))], run = []; let total = 0; for (const x of parts) run.push(total = Math.round((total + x) * 10) / 10); return { parts, run, total, chance: 1 / (1 + Math.exp(-total)) }; }

/** Quality of a yes/no model from its counts (tp = spam caught, fp = good mail lost, fn = spam missed, tn = good mail kept) and what its mistakes cost. */
export const quality = (r, cost = { fp: 0, fn: 0 }) => ({ accuracy: (r.tp + r.tn) / (r.tp + r.fp + r.fn + r.tn), caught: r.tp / (r.tp + r.fn), lost: r.fp, cost: r.fp * cost.fp + r.fn * cost.fn });

/** Two models fitted to d.known [[x, y]]: a least-squares line, and a natural cubic spline that touches every point. Errors are mean absolute errors on d.known and on d.fresh, which neither model has seen. */
export function fitTwo(d) {
  const P = [...d.known].sort((a, b) => a[0] - b[0]), n = P.length, X = P.map(p => p[0]), Y = P.map(p => p[1]), mx = X.reduce((a, b) => a + b) / n, my = Y.reduce((a, b) => a + b) / n, k = P.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / X.reduce((a, x) => a + (x - mx) ** 2, 0), line = x => my + k * (x - mx);
  const M = Array(n).fill(0), c = Array(n).fill(0), r = Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) { const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i], q = 2 * (h0 + h1) - h0 * c[i - 1]; c[i] = h1 / q; r[i] = (6 * ((Y[i + 1] - Y[i]) / h1 - (Y[i] - Y[i - 1]) / h0) - h0 * r[i - 1]) / q; }
  for (let i = n - 2; i > 0; i--) M[i] = r[i] - c[i] * M[i + 1];
  const curve = x => { let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], a = (X[i + 1] - x) / h, b = (x - X[i]) / h; return a * Y[i] + b * Y[i + 1] + ((a ** 3 - a) * M[i] + (b ** 3 - b) * M[i + 1]) * h * h / 6; };
  const err = (f, D) => D.reduce((s, [x, y]) => s + Math.abs(f(x) - y), 0) / D.length;
  return { line, curve, known: [err(line, P), err(curve, P)], fresh: [err(line, d.fresh), err(curve, d.fresh)] };
}

// ---- route maps: project.data.map = {start:'6:18', from, to, nodes:[{id,label,x,y}], roads:[{a,b,min,now?,toll?}]} ----
export const clock = (start, m) => { const [h, q] = start.split(':').map(Number), t = h * 60 + q + Math.round(m); return `${Math.floor(t / 60) % 24}:${String(t % 60).padStart(2, '0')}`; };
export const road = (M, a, b) => M.roads.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
/** Total minutes and toll of a path. now = use current traffic instead of the forecast. */
export function drive(M, path, now = false) { let minutes = 0, toll = 0; const stops = [0]; for (let i = 1; i < path.length; i++) { const r = road(M, path[i - 1], path[i]); minutes += now ? r.now ?? r.min : r.min; toll += r.toll || 0; stops.push(minutes); } return { minutes, toll, stops }; }
/** Fastest way from M.from to M.to, never using toll roads unless allowed. */
export function fastest(M, { tolls = false, now = false } = {}) {
  const at = { [M.from]: 0 }, prev = {}, done = new Set();
  for (;;) { const u = Object.keys(at).filter(k => !done.has(k)).sort((a, b) => at[a] - at[b])[0]; if (!u) break; done.add(u); for (const r of M.roads) if ((r.a === u || r.b === u) && (tolls || !r.toll)) { const v = r.a === u ? r.b : r.a, d = at[u] + (now ? r.now ?? r.min : r.min); if (!(v in at) || d < at[v]) { at[v] = d; prev[v] = u; } } }
  if (!(M.to in at)) return null; const path = [M.to]; while (path[0] !== M.from) path.unshift(prev[path[0]]); return { path, at, minutes: at[M.to] };
}

// ---- registry: what a storyboard is allowed to ask for ----
export const REGISTRY = {
  talk: { about: 'The presenter alone, talking to the viewer', cues: [], need: [] },
  title: { about: 'Opening card with attention arcs over a sentence', cues: ['arcs'], need: ['heading', 'words'] },
  diagram: { about: 'The screenshot and/or its rebuilt version with camera, highlights and flow', cues: ['morph'], need: ['mode'] },
  tokens: { about: 'Words become tokens, then vectors', cues: ['split', 'vectors', 'note'], need: [], data: ['E'] },
  positional: { about: 'Sine/cosine position values added to embeddings', cues: ['waves', 'values', 'add'], need: [], data: ['E'] },
  qkv: { about: 'Input times three weight matrices gives Q, K, V', cues: ['input', 'q', 'k', 'v'], need: [], data: ['E', 'WQ', 'WK', 'WV'] },
  attention: { about: 'Scores, scaling, softmax and weighted sum for one token', cues: ['query', 'scores', 'scale', 'softmax', 'sum'], need: ['row'], data: ['E', 'WQ', 'WK', 'WV'] },
  equation: { about: 'Equation built up part by part', cues: [], need: ['parts'] },
  heads: { about: 'Eight attention heads, then concatenation', cues: ['patterns', 'concat'], need: ['words'] },
  network: { about: 'Feed-forward network that widens then narrows', cues: ['input', 'expand', 'output'], need: ['sizes'] },
  stack: { about: '3D stack of identical layers with data rising through it', cues: ['build', 'pass', 'note'], need: ['count'] },
  mask: { about: 'Causal mask over attention scores', cues: ['grid', 'mask', 'softmax'], need: ['words', 'scores'] },
  bars: { about: 'Logits turned into probabilities', cues: ['logits', 'probs', 'pick'], need: ['words', 'logits'] },
  rings: { about: 'Nested circles: explain each one, or drop examples into them', cues: [], need: ['rings'] },
  compare: { about: 'Totals computed from a price per item as the volume grows', cues: ['note'], need: ['rows', 'counts', 'unit'] },
  routes: { about: 'Road map: remove forbidden roads, forecast traffic, run a real search, compare routes', cues: ['remove', 'forecast', 'explore', 'best'], need: [], data: ['map'] },
  pipeline: { about: 'Stages in a row; each hands its output to the next', cues: [], need: ['stages'] },
  extract: { about: 'Phrases in a sentence linked to fields, sources or checks', cues: [], need: ['sentence', 'fields'] },
  loop: { about: 'The generate loop: score, pick, add, repeat, with the text growing', cues: ['prompt', 'score', 'pick', 'add', 'repeat', 'cache'], need: ['start', 'words'] },
  lookup: { about: 'Text cut into tokens, then token IDs, then rows of the embedding table', cues: ['split', 'rare', 'ids', 'table', 'vectors'], need: [], data: ['vocab', 'text'] },
  space: { about: 'Words as points; similar words sit close together', cues: [], need: ['points', 'hub', 'links'] },
  order: { about: 'Two sentences with the same words, told apart by position', cues: ['same', 'position'], need: ['a', 'b'] },
  context: { about: 'One word drawing meaning from the words around it', cues: [], need: ['rows'] },
  temperature: { about: 'Probabilities recomputed as the temperature changes, with optional top-k cut', cues: ['cut'], need: ['words', 'logits', 'temps'] },
  cache: { about: 'Tokens processed per step without and with a KV cache', cues: ['without', 'with', 'scale'], need: ['prompt', 'answer', 'big'] },
  pay: { about: 'A phone payment pressed twice, with the account statement beside it', cues: ['first', 'hang', 'second', 'gone', 'want'], need: ['amount', 'payee'] },
  verdicts: { about: 'Who said what, each marked right, wrong or neutral', cues: [], need: ['rows'] },
  throws: { about: 'Learning by throwing: each ball lands closer to the target', cues: ['first', 'wrong', 'better', 'repeat'], need: ['start', 'target', 'rate'] },
  weigh: { about: 'Clues with weights add up to a chance, compared with a threshold', cues: ['sum', 'chance', 'threshold'], need: ['features', 'bias'] },
  descent: { about: 'A ball rolls down the error curve in fog, step by step', cues: ['ball', 'slope', 'roll', 'bottom'], need: ['start', 'best', 'rate'] },
  fit: { about: 'A simple line against a curve that learned the points by heart', cues: ['line', 'heart', 'fresh'], need: ['old', 'fresh'] },
  catch: { about: 'Every case as a dot: found, missed and false alarms, with rates', cues: ['rates'], need: ['total', 'rows'] },
  boundary: { about: 'One straight line against several lines that close in on a group', cues: ['line', 'four'], need: ['points', 'before', 'after'] },
  lanes: { about: 'Who handles what: streams of different volume into different handlers', cues: [], need: ['lanes'] },
  rules: { about: 'Hand-written code run line by line on example mails', cues: ['code'], need: ['rules', 'mails'] },
  signs: { about: 'How often each sign occurs in two groups, and the weight learned from that', cues: ['weights', 'start'], need: ['rows'], data: ['filter'] },
  tally: { about: 'Learned weights added up for one mail, then turned into a chance', cues: ['total', 'chance'], need: ['mail', 'rows'], data: ['filter'] },
  interview: { about: 'Two people from project.cast talking at a desk, with a card for the question or key points and an optional countdown', cues: [], need: ['items'] },
  scorecard: { about: 'Models compared by accuracy, share caught and cost of mistakes, all computed from counts', cues: ['caught', 'cost', 'best'], need: ['rows', 'costs'] },
  moment: { about: 'A person whose face changes with the story, and a message that is blocked or delivered', cues: ['message', 'table', 'cold', 'blocked', 'arrive', 'reply'], need: ['message', 'steps'] },
  versus: { about: 'Table with two columns, revealed row by row', cues: [], need: ['heads', 'rows'] },
  memorise: { about: 'Overfitting: a line and a curve through every known point, then new points and the computed errors of both', cues: ['dots', 'line', 'curve', 'fresh', 'verdict'], need: [], data: ['fit'] },
  squares: { about: 'Least squares: lines tried on a few points, with the squared misses drawn as squares and added up; optional outlier', cues: ['misses', 'squares', 'extra'], need: ['points', 'lines'] },
  addup: { about: 'A linear prediction added up part by part from the fitted weights', cues: ['total'], need: ['parts'], data: ['houses'] },
  unseen: { about: 'Predicted against actual on unseen data, with R squared and RMSE computed', cues: ['diagonal', 'average', 'model', 'r2', 'rmse'], need: [], data: ['houses'] },
  grid: { about: 'Table with several columns, revealed row by row; cells marked good, mid or bad; focus frames one column', cues: [], need: ['heads', 'rows'] },
  list: { about: 'Up to five points revealed one at a time', cues: [], need: ['items'] },
};
/** Everything inside params that starts on a narration phrase. */
export const timed = (q = {}) => [...['items', 'steps', 'drops', 'rows', 'counts', 'lanes', 'stages', 'fields', 'links', 'temps', 'mails', 'features', 'lines'].flatMap(k => q[k] || []), ...(q.parts || []).flatMap(x => [x, ...(x.frac || []).flat()])];
const ACTIONS = ['camera', 'highlight', 'clear', 'reveal', 'flow', 'note'];

const cueRe = /^([\w-]+?)(?:\+(\d+(?:\.\d+)?))?$/;
export function validate(p) {
  const errs = [], ids = new Set(), nodes = new Set((p.graph?.nodes || []).map(n => n.id)), edges = new Set((p.graph?.edges || []).map(e => e.id)), groups = new Set((p.graph?.groups || []).map(g => g.id));
  const e = m => errs.push(m);
  if (!p.scenes?.length) e('Project has no scenes');
  if (p.format && !['wide', 'tall'].includes(p.format)) e(`Unknown format "${p.format}"`);
  if (p.presenter && p.presenter !== 'labs') e('The presenter must be "labs"');
  if (p.format === 'tall') for (const s of p.scenes || []) if (!s.tall?.length && !(p.presenter && s.type === 'talk') || s.tall?.some(q => q.box?.length !== 4 || !(q.w > 0) || !(q.y >= 0))) e(`Scene ${s.id}: a tall video needs "tall" areas with box, y and w`);
  if (p.theme && !THEMES[p.theme]) e(`Unknown theme "${p.theme}"`);
  for (const x of p.graph?.edges || []) for (const k of ['from', 'to']) if (!nodes.has(x[k])) e(`Edge ${x.id}: ${k} "${x[k]}" is not a component`);
  for (const s of p.scenes || []) {
    const w = `Scene ${s.id}`;
    if (ids.has(s.id)) e(`${w}: duplicate id`); ids.add(s.id);
    const R = Object.hasOwn(REGISTRY, s.type) ? REGISTRY[s.type] : null;
    if (!R) { e(`${w}: unsupported animation "${s.type}"`); continue; }
    if (s.transition && !TRANSITIONS.includes(s.transition)) e(`${w}: unknown transition "${s.transition}"`);
    if (!s.phrases?.length) e(`${w}: no narration`);
    const ph = new Set((s.phrases || []).map(x => x.id));
    if (ph.size !== (s.phrases || []).length) e(`${w}: duplicate phrase id`);
    if (s.theme && !THEMES[s.theme]) e(`${w}: unknown theme "${s.theme}"`);
    if (p.presenter && p.cast && s.phrases?.some(x => x.who) && s.phrases.some(x => !x.who)) e(`${w}: the cast and the presenter cannot share a scene`);
    if (s.type === 'talk' && p.presenter && s.phrases?.length && !solo(p, s)) e(`${w}: "talk" is for the presenter, so its phrases must not have "who"`);
    if (s.type === 'squares') for (const l of s.params?.lines || []) if (!['mean', 'best'].includes(l.fit) && l.b?.length !== 2 || l.extra && !s.params.extra?.length) e(`${w}: line "${l.name}" needs fit or b, and extra points if it uses them`);
    if (s.side && !['left', 'right'].includes(s.side)) e(`${w}: side must be left or right`);
    if (s.type === 'talk' && !p.presenter) e(`${w}: "talk" needs a presenter`);
    for (const x of s.phrases || []) if (x.mood && !Object.hasOwn(MOODS, x.mood)) e(`${w}: unknown mood "${x.mood}"`);
    for (const x of s.phrases || []) if (!x.say?.trim()) e(`${w}: phrase ${x.id} is empty`); else if (x.speed !== undefined && !(x.speed >= .6 && x.speed <= 1.6)) e(`${w}: phrase ${x.id} speed must be 0.6 to 1.6`);
    const cue = (c, what) => { const m = cueRe.exec(c || ''); if (!m || !ph.has(m[1])) e(`${w}: ${what} points to missing phrase "${c}"`); };
    for (const k of R.need) if (s.params?.[k] === undefined) e(`${w}: missing parameter "${k}"`);
    for (const k of R.data || []) if (!p.data?.[k]) e(`${w}: project.data.${k} is required`);
    for (const [k, c] of Object.entries(s.cues || {})) { if (!R.cues.includes(k)) e(`${w}: unknown cue "${k}"`); cue(c, `cue ${k}`); }
    for (const it of timed(s.params)) { if (it.at) cue(it.at, 'item'); if (it.settle) cue(it.settle, 'item'); if (s.type === 'rings' && it.ring !== undefined && !(it.ring >= -1 && it.ring < s.params.rings?.length)) e(`${w}: ring ${it.ring} does not exist`); }
    if (s.type === 'routes' && p.data?.map) { const M = p.data.map, has = i => M.nodes?.some(n => n.id === i); if (!has(M.from) || !has(M.to) || M.roads.some(r => !has(r.a) || !has(r.b) || !(r.min > 0))) e(`${w}: the road map has a missing place or time`); else if (!fastest(M)) e(`${w}: no allowed route reaches the destination`); for (const r of s.params?.rows || []) if (!r.path || r.path.some((x, i) => i && !road(M, r.path[i - 1], x))) e(`${w}: route ${r.path} uses a road that does not exist`); }
    if (s.type === 'temperature' && s.params?.temps && (!s.params.temps.length || s.params.temps.some(x => !(x.T > 0)) || s.params.words?.length !== s.params.logits?.length)) e(`${w}: temperatures must be above 0, with one score per word`);
    if (s.type === 'signs' || s.type === 'tally') for (const r of s.params?.rows || []) if (r.id && !p.data?.filter?.signs?.some(g => g.id === r.id && g.spam > 0 && g.good > 0)) e(`${w}: sign "${r.id}" is missing or has a percentage of 0`);
    for (const x of s.phrases || []) if (x.who !== undefined && !p.cast?.[x.who]) e(`${w}: phrase ${x.id} is spoken by "${x.who}", who is not in the cast`);
    if (s.type === 'interview') { if (Object.keys(p.cast || {}).length !== 2) e(`${w}: project.cast needs two people`); if (s.params?.timer) { cue(s.params.timer.at, 'timer'); if (!(s.params.timer.secs > 0)) e(`${w}: timer needs secs`); } }
    if (s.type === 'scorecard') for (const r of s.params?.rows || []) if (!(r.tp + r.fn > 0) || [r.tp, r.fp, r.fn, r.tn].some(v => !(v >= 0))) e(`${w}: scorecard row "${r.name}" needs counts tp, fp, fn, tn`);
    if (s.type === 'memorise' && p.data?.fit) { const K = p.data.fit.known || [], F = p.data.fit.fresh || [], xs = K.map(q => q[0]); if (K.length < 4 || !F.length || new Set(xs).size !== K.length) e(`${w}: data.fit needs 4 or more known points with different x, and new points`); else if (F.some(q => q[0] < Math.min(...xs) || q[0] > Math.max(...xs))) e(`${w}: new points must lie between the known ones`); }
    if (s.type === 'grid') { const n = (s.params?.heads?.length || 1) - 1; for (const r of s.params?.rows || []) if (r.cells?.length !== n) e(`${w}: row "${r.label}" needs ${n} cells`); for (const f of s.params?.focus || []) { cue(f.at, 'focus'); if (!(f.col >= 1 && f.col <= n)) e(`${w}: focus column ${f.col} does not exist`); } }
    if (s.type === 'moment') for (const q of s.params?.steps || []) if (!(q.mood >= -1 && q.mood <= 1)) e(`${w}: mood must be -1 (sad) to 1 (happy)`);
    if (s.type === 'catch') for (const r of s.params?.rows || []) if (!(r.found <= s.params.total && r.found >= 0 && r.alarms >= 0)) e(`${w}: ${r.name} cannot find more than ${s.params.total}`);
    if (s.type === 'space') for (const i of [s.params?.hub, ...(s.params?.links || []).map(l => l.to)]) if (!s.params?.points?.some(q => q.t === i)) e(`${w}: "${i}" is not on the map`);
    if (s.type === 'lookup') for (const x of p.data?.text || []) if (!p.data.vocab?.some(v => v.t === x)) e(`${w}: token "${x}" is not in the vocabulary`);
    if (s.type === 'extract') for (const f of s.params?.fields || []) if (f.span && !s.params.sentence.includes(f.span)) e(`${w}: "${f.span}" is not in the sentence`);
    if (s.sheet) { const at = new Set([...nodes, ...(p.graph?.parts || []).map(q => q.id)]), all = [...(s.sheet.ids || []), ...(s.sheet.follow || []).flatMap(q => q.ids || [])]; if (!p.image) e(`${w}: sheet needs an image`); if (s.sheet.until) cue(s.sheet.until, 'sheet'); for (const q of s.sheet.follow || []) cue(q.at, 'sheet follow'); for (const i of all) if (!at.has(i)) e(`${w}: sheet points to missing part "${i}"`); }
    for (const a of s.actions || []) {
      if (!ACTIONS.includes(a.do)) e(`${w}: unknown action "${a.do}"`);
      cue(a.at, `action ${a.do}`);
      if (a.do === 'note' && !nodes.has(a.node)) e(`${w}: note on missing component "${a.node}"`);
      for (const i of a.ids || []) if (i !== 'all' && !nodes.has(i) && !edges.has(i) && !groups.has(i)) e(`${w}: ${a.do} targets missing component "${i}"`);
    }
  }
  return errs;
}
/** Components never highlighted, revealed or focused on by any scene. */
export function uncovered(p) {
  const used = new Set();
  for (const s of p.scenes) for (const i of s.sheet?.ids || []) used.add(i);
  for (const s of p.scenes) for (const a of s.actions || []) { (a.ids || []).forEach(i => used.add(i)); if (a.node) used.add(a.node); }
  return (p.graph?.nodes || []).filter(n => !used.has(n.id)).map(n => n.label);
}

/** Turn phrases + real audio lengths into exact times. timings: {sceneId:{phraseId:seconds}} */
export function compile(p, timings = {}) {
  let t0 = 0, estimated = 0;
  const scenes = p.scenes.map((s, i) => {
    let t = LEAD; const at = {};
    const phrases = s.phrases.map(x => {
      let d = timings[s.id]?.[x.id];
      if (!d) { d = Math.max(0.8, x.say.length / 15); estimated++; }
      const o = { ...x, start: t, end: t + d }; at[x.id] = t; t += d + (x.pause ?? PAUSE); return o;
    });
    const dur = Math.max(t - PAUSE + TAIL, s.minDuration || 0);
    const cue = c => { const m = cueRe.exec(c || ''); return m && at[m[1]] !== undefined ? at[m[1]] + (+m[2] || 0) : Infinity; };
    const o = { ...s, i, start: t0, dur, end: t0 + dur, phrases, cue }; t0 += dur; return o;
  });
  return { p, scenes, dur: t0, estimated, d: derive(p.data), mouth: timings._mouth };
}
export function captions(c) {
  const out = [];
  for (const s of c.scenes) for (const x of s.phrases) {
    const words = (x.text || x.say).split(/\s+/), chunks = [], full = words.join(' ').length, tall = c.p.format === 'tall', goal = full / Math.ceil(full / (tall ? 38 : 72)); let cur = '';
    for (const w of words) { if (cur && (cur.length + w.length / 2 > goal || cur.length + w.length > (tall ? 46 : 78))) { chunks.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
    if (cur) chunks.push(cur);
    const n = chunks.reduce((a, b) => a + b.length, 0); let t = s.start + x.start;
    for (const k of chunks) { const d = (x.end - x.start) * k.length / n; out.push({ start: t, end: t + d, text: k }); t += d; }
  }
  return out;
}
const ts = s => { const ms = Math.round(s * 1000); return [ms / 3600000, ms / 60000 % 60, ms / 1000 % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':') + ',' + String(ms % 1000).padStart(3, '0'); };
export const srt = c => captions(c).map((k, i) => `${i + 1}\n${ts(k.start)} --> ${ts(k.end)}\n${k.text}\n`).join('\n');
