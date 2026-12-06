// Runs the route planner (window.NRR in index.html) on every Limveld seed (it doesn't plan the Great Hollow yet)
// with a few loadouts and checks each plan:
// day 1 opens by clearing the spawn up to Lv 2, every stop fits before the Night's Tide covers it, meets its level
// requirement (personal boss levels included), has a Stonesword Key when it's an evergaol, no place is visited twice,
// and each day reaches its night boss circle by 14:00. It also counts how often bosses marked Avoid are still fought.
// Usage: node tools/test_route.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, '..', 'nightreign-seed-finder');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir, 'data.js'), 'utf8'), ctx);
for (const name of ['NRF', 'NRR']) {
  const m = new RegExp(`<script>\\s*(?:/\\*[\\s\\S]*?\\*/\\s*)?(window\\.${name} = [\\s\\S]*?)</script>`).exec(html);
  if (!m) { console.error(`test_route: couldn't find window.${name} in index.html`); process.exit(1); }
  vm.runInContext(m[1], ctx);
}
const { NR, NRR } = ctx.window;
const GH = NR.vocab.se.indexOf('Great Hollow');
const SEEDS = NR.seeds.filter(s => s[2] !== GH);
if (NR.seeds.filter(s => s[2] === GH).some(s => NRR.nodes(s).length)) { console.error('test_route: the planner routes a Great Hollow seed'); process.exit(1); }
const R = NRR.RELIC;
const LOADOUTS = [
  { label: 'Wylder trio, no relics', lo: { nf: 'Wylder', party: 3, risk: 0, relics: [] } },
  { label: 'Recluse solo, safe, key + rise relics', lo: { nf: 'Recluse', party: 1, risk: 1, relics: [R.key, R.rise] } },
  { label: 'Ironeye trio, bold, key + evergaol + runes', lo: { nf: 'Ironeye', party: 3, risk: -1, relics: [R.key, R.gaol, R.runesUp, R.disc] } },
  {
    label: 'Duchess duo, boss settings',
    lo: {
      nf: 'Duchess', party: 2, risk: 0, relics: [R.key],
      bosses: { 'Erdtree Avatar': { lv: -2 }, 'Bell Bearing Hunter': { avoid: true }, 'Ancient Hero of Zamor': { avoid: true }, Runebear: { lv: 2 } },
    },
  },
];
const SPEED = 8, STOP = 4, TD = 840;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

let failures = 0;
const fail = (msg) => { if (failures++ < 25) console.error('  FAIL ' + msg); };
for (const { label, lo } of LOADOUTS) {
  const stats = { stops: [0, 0], lvl1: [], lvl2: [], gaols: 0, ms: [], avoidOn: 0, avoidHit: 0 };
  for (const s of SEEDS) {
    const { meta, input } = NRR.prepare(s, lo);
    const t0 = process.hrtime.bigint();
    const res = NRR.solve(input);
    stats.ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
    const seen = new Set();
    const tag = `seed ${String(s[0]).padStart(3, '0')} (${label})`;
    let keys = input.keys.length;
    if (!input.open || res.open.t !== input.open.t || res.open.lvl !== 2) fail(`${tag}: day 1 doesn't open by clearing the spawn to Lv 2`);
    stats.avoidOn += meta.filter(n => n.avoid).length;
    res.days.forEach((d, i) => {
      let pos = i === 0 ? input.start : input.circles[0], t = i === 0 ? input.open.t : 0;
      stats.stops[i] += d.stops.length;
      for (const st of d.stops) {
        const n = meta[st.j];
        if (seen.has(st.j)) fail(`${tag}: ${n.title} visited twice`);
        seen.add(st.j);
        const arrive = t + dist(pos, [n.x, n.y]) / SPEED + STOP;
        if (Math.abs(arrive - st.arrive) > 1) fail(`${tag}: day ${i + 1} ${n.title} arrival ${st.arrive}s, expected ${Math.round(arrive)}s`);
        const need = i === 0 ? n.lvl1 : n.lvl;
        if (st.lvl < need) fail(`${tag}: day ${i + 1} ${n.title} at level ${st.lvl}, needs ${need}`);
        if (n.avoid) stats.avoidHit++;
        if (n.needKey) { if (keys < 1) fail(`${tag}: ${n.title} without a Stonesword Key`); keys--; stats.gaols++; }
        if (n.key) keys = Math.min(2, keys + 1);
        if (st.buy) keys = Math.min(2, keys + 1);
        t = st.finish; pos = [n.x, n.y];
      }
      const end = t + dist(pos, input.circles[i]) / SPEED;
      if (end > TD + 1) fail(`${tag}: day ${i + 1} reaches the night boss at ${Math.round(end)}s, after 14:00`);
      (i === 0 ? stats.lvl1 : stats.lvl2).push(d.lvl);
    });
  }
  const n = SEEDS.length, avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  const ms = stats.ms.sort((a, b) => a - b);
  console.log(`${label}: stops/day ${(stats.stops[0] / n).toFixed(1)} + ${(stats.stops[1] / n).toFixed(1)}, ` +
    `level at Night 1 ${avg(stats.lvl1)} (${Math.min(...stats.lvl1)}–${Math.max(...stats.lvl1)}), ` +
    `Night 2 ${avg(stats.lvl2)} (${Math.min(...stats.lvl2)}–${Math.max(...stats.lvl2)}), evergaols ${(stats.gaols / n).toFixed(2)}/run, ` +
    `plan time median ${ms[n >> 1].toFixed(0)} ms, max ${ms[n - 1].toFixed(0)} ms` +
    (stats.avoidOn ? `, Avoid bosses fought ${stats.avoidHit} of ${stats.avoidOn} on the maps` : ''));
}
if (failures) { console.error(`test_route: ${failures} problem(s)`); process.exit(1); }
console.log(`test_route: all plans valid for ${SEEDS.length} Limveld seeds`);
