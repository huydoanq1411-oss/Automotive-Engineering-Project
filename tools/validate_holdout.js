const fs = require('node:fs');
const crypto = require('node:crypto');
const { runHeadless, CFG, rng } = require('../src/adas/sim');
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const protocolPath = require.resolve('../docs/validation-protocol.json');
const p = JSON.parse(fs.readFileSync(protocolPath, 'utf8').replace(/^\uFEFF/, ''));
const out = process.argv[2] || 'docs/reports/holdout-results.json';
if (fs.existsSync(out)) throw new Error('Từ chối ghi đè báo cáo');
const random = rng(p.bootstrap_seed), rows = [], paired = [];
for (const [condition, opts] of Object.entries(p.conditions)) for (const scenario of p.scenarios) {
  const results = {};
  for (const mode of p.modes) {
    results[mode] = [];
    for (let seed = p.seed_first; seed <= p.seed_last; seed++) {
      const s = runHeadless(scenario, mode, seed, opts);
      results[mode].push({ seed, collision: Number(s.collisions > 0), fcw_s: s.fcwTime, aeb_s: s.aebTime });
    }
    const runs = results[mode], n = runs.length;
    rows.push({ condition, scenario, mode, runs: n, collisions: runs.reduce((sum, r) => sum + r.collision, 0),
      fcw_mean_s: runs.reduce((sum, r) => sum + r.fcw_s, 0) / n, aeb_mean_s: runs.reduce((sum, r) => sum + r.aeb_s, 0) / n });
  }
  const differences = results.base.map((r, i) => r.collision - results.vn[i].collision);
  const n = differences.length, samples = [];
  for (let b = 0; b < p.bootstrap_replicates; b++) {
    let sum = 0; for (let i = 0; i < n; i++) sum += differences[Math.floor(random() * n)];
    samples.push(sum / n);
  }
  samples.sort((a, b) => a - b);
  paired.push({ condition, scenario, reduction_base_minus_vn: differences.reduce((a, b) => a + b, 0) / n,
    bootstrap_95: [samples[Math.floor(0.025 * (samples.length - 1))], samples[Math.ceil(0.975 * (samples.length - 1))]],
    base_only_collision: differences.filter(d => d === 1).length, vn_only_collision: differences.filter(d => d === -1).length,
    per_seed: results });
}
const report = { protocol: p, protocol_sha256: digest(protocolPath), simulator_sha256: digest(require.resolve('../src/adas/sim')),
  runner_sha256: digest(__filename), config: CFG, rows, paired, total_runs: rows.reduce((a, r) => a + r.runs, 0),
  limits: ['Same simulator and scenario families as development.', 'Internal holdout, not external validation.',
    'Pointwise intervals without multiple-comparison correction.', 'Nuisance activation assessed only through passby duration.',
    'Controller frozen for this run; no claim seeds were never used before outside available records.'] };
fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(`Holdout: ${report.total_runs} lượt, ${paired.length} so sánh ghép cặp.`);
