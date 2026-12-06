// Runs the seed-finding engine against every seed in data.js, on Limveld and the Great Hollow, with Depth of Night
// off and on, and with the Nightlord known or hidden (Depth of Night can hide it).
// Usage: node tools/test_engine.js   (from the repository root)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'nightreign-seed-finder');
global.window = {};
eval(fs.readFileSync(path.join(root, 'data.js'), 'utf8'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const m = html.match(/<script>\s*(?:\/\*.*?\*\/\s*)?(window\.NRF = [\s\S]*?)<\/script>/);
if (!m) { console.error('engine script not found in index.html'); process.exit(1); }
eval(m[1]);
const F = window.NRF, NR = window.NR;
const map = s => (s[2] === F.GH ? 'Great Hollow' : 'Limveld');

// The state a player would be in on seed s. `don` is Depth of Night; base Nightlords' DLC patterns only turn up there.
const start = (s, o) => ({ nl: o.hidden ? -1 : s[1], se: s[2], don: o.don || F.donOnly(s), spawn: o.spawn ? s[3] : -1, answers: [], skipped: [] });
function run(s, o) {
  const st = start(s, o);
  let qs = 0, skipped = 0;
  for (let guard = 0; guard < 30; guard++) {
    const c = F.filter(st);
    if (c.length === 1) return { ok: c[0] === s, qs };
    if (c.length === 0) return { ok: false, qs, why: 'empty' };
    const q = F.bestQuestion(c, st);
    if (!q) {
      // Seeds whose in-game map icons all match can't be told apart by questions: the page lists them with what
      // differs. That only happens on the Great Hollow, with the Nightlord hidden or the spawn unknown.
      const tie = !F.bestQuestion(c, { ...st, skipped: [] });
      if (tie && c.includes(s) && map(s) === 'Great Hollow' && (o.hidden || !o.spawn)) return { ok: true, qs, tie: c.length };
      if (!tie && o.skip && c.includes(s)) return { ok: true, qs, skippedOut: c.length };
      return { ok: false, qs, why: (tie ? 'tie between ' : 'stuck between ') + c.map(x => x[0]).join(', ') };
    }
    if (o.skip && skipped < 1) { st.skipped.push(q.key); skipped++; continue; }
    st.answers.push({ kind: q.kind, j: q.j, value: F.answerOf(s, q.kind, q.j) });
    qs++;
  }
  return { ok: false, why: 'loop' };
}

const RUNS = [
  ['spawn known', { spawn: true }],
  ['spawn unknown', {}],
  ['spawn known, first question skipped', { spawn: true, skip: true }],
  ['Depth of Night, spawn known', { spawn: true, don: true }],
  ['Depth of Night, Nightlord hidden, spawn known', { spawn: true, don: true, hidden: true }],
  ['Depth of Night, Nightlord hidden, spawn unknown', { don: true, hidden: true }],
];
let failures = 0;
for (const [label, o] of RUNS) {
  for (const where of ['Limveld', 'Great Hollow']) {
    const hist = {}, fail = [];
    for (const s of NR.seeds.filter(x => map(x) === where)) {
      const r = run(s, o);
      const k = !r.ok ? null : r.tie ? `tie of ${r.tie}` : r.skippedOut ? `left ${r.skippedOut} after the skip` : r.qs;
      if (!r.ok) fail.push([s[0], r.why]); else hist[k] = (hist[k] || 0) + 1;
    }
    failures += fail.length;
    console.log(`${label}, ${where}:`.padEnd(64), 'questions->seeds', JSON.stringify(hist), 'failures', fail.length, fail.slice(0, 5));
  }
}
// Which question kinds come first with the spawn known.
const kinds = {};
for (const s of NR.seeds) {
  const st = start(s, { spawn: true }), c = F.filter(st);
  if (c.length > 1) { const q = F.bestQuestion(c, st), k = `${map(s)} ${q.kind}: ${q.options.length} options`; kinds[k] = (kinds[k] || 0) + 1; }
}
console.log('first-question shapes (per seed):', kinds);
const bad = NR.seeds.filter(s => !F.filter(start(s, { spawn: true })).includes(s) || !F.filter(start(s, { spawn: true, don: true, hidden: true })).includes(s));
if (bad.length) { console.error('seeds missing from their own candidate list:', bad.map(s => s[0])); process.exit(1); }
// Depth of Night only adds patterns: with it off, none of the base Nightlords' DLC patterns may turn up.
const leaked = NR.seeds.filter(s => !F.donOnly(s) && F.filter({ nl: s[1], se: s[2], don: false, spawn: s[3], answers: [] }).some(F.donOnly));
if (leaked.length) { console.error('Depth of Night patterns showing with it off, for seeds:', leaked.map(s => s[0])); process.exit(1); }
if (failures) { console.error(`test_engine: ${failures} failure(s)`); process.exit(1); }
console.log(`test_engine: all ${NR.seeds.length} seeds found in every run`);
