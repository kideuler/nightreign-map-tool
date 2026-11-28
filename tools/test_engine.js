// Runs the seed-finding engine against every seed in data.js.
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
function run(s, spawnKnown, skipFirst) {
  const st = { nl: s[1], se: s[2], spawn: spawnKnown ? s[3] : -1, answers: [], skipped: [] };
  let qs = 0, skipped = 0;
  for (let guard = 0; guard < 30; guard++) {
    const c = F.filter(st);
    if (c.length === 1) return { ok: c[0] === s, qs };
    if (c.length === 0) return { ok: false, qs, why: 'empty' };
    const q = F.bestQuestion(c, st);
    if (!q) return { ok: false, qs, why: 'stuck ' + c.length };
    if (skipFirst && skipped < 1) { st.skipped.push(q.key); skipped++; continue; }
    st.answers.push({ kind: q.kind, j: q.j, value: F.answerOf(s, q.kind, q.j) });
    qs++;
  }
  return { ok: false, why: 'loop' };
}
for (const [label, sk, skip] of [['spawn known', true, false], ['spawn unknown', false, false], ['spawn known, first question skipped', true, true]]) {
  const hist = {}; let fail = [];
  for (const s of NR.seeds) { const r = run(s, sk, skip); if (!r.ok) fail.push([s[0], r.why]); else hist[r.qs] = (hist[r.qs] || 0) + 1; }
  console.log(label.padEnd(38), 'questions->seeds', JSON.stringify(hist), 'failures', fail.length, fail.slice(0, 5));
}
// which question kinds get used with spawn known
const kinds = {}; for (const s of NR.seeds) { const st = { nl: s[1], se: s[2], spawn: s[3], answers: [], skipped: [] }; const c = F.filter(st); if (c.length > 1) { const q = F.bestQuestion(c, st); kinds[q.kind + ':' + q.options.length + ' options'] = (kinds[q.kind + ':' + q.options.length + ' options'] || 0) + 1; } }
console.log('first-question shapes (per seed):', kinds);
const bad = NR.seeds.filter(s => { const st = { nl: s[1], se: s[2], spawn: s[3], answers: [], skipped: [] }; return !F.filter(st).includes(s); });
if (bad.length) { console.error('seeds missing from their own candidate list:', bad.map(s => s[0])); process.exit(1); }
