// Thí nghiệm mật độ: off/base/vn x 4 mức mật độ x 7 kịch bản x N seed (ghép cặp theo seed).
// Chạy: node tools/density_experiment.js [seeds=200] [out=docs/reports/density-results.json]
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { runHeadless, CFG, DENSITY, DENSITY_NAMES } = require('../src/adas/sim');
const SCENARIOS = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge'];
const MODES = ['off', 'base', 'vn'];
const wilson = (k, n, z = 1.96) => {                 // khoảng tin cậy Wilson 95% cho tỷ lệ
  if (!n) return [0, 0];
  const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)];
};
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

function run(seeds) {
  const cells = [];
  for (const density of DENSITY_NAMES) for (const scenario of SCENARIOS) for (const mode of MODES) {
    let collisions = 0, fcw = 0, aeb = 0, impact = 0, actors = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      const S = runHeadless(scenario, mode, seed, { density });
      if (S.collisions) { collisions++; impact += S.impactV * 3.6; }
      fcw += S.fcwTime; aeb += S.aebTime; actors += S.others.length + 1;
    }
    const [lo, hi] = wilson(collisions, seeds);
    cells.push({ density, scenario, mode, episodes: seeds, collisions, collision_rate: collisions / seeds, ci95: [lo, hi],
      mean_impact_kmh: collisions ? impact / collisions : 0, mean_fcw_s: fcw / seeds, mean_aeb_s: aeb / seeds, mean_actors: actors / seeds });
  }
  // Tổng hợp qua 7 kịch bản (mỗi kịch bản trọng số bằng nhau)
  const summary = [];
  for (const density of DENSITY_NAMES) for (const mode of MODES) {
    const rows = cells.filter(c => c.density === density && c.mode === mode);
    const n = rows.reduce((s, r) => s + r.episodes, 0), k = rows.reduce((s, r) => s + r.collisions, 0);
    const passby = rows.find(r => r.scenario === 'passby');
    summary.push({ density, mode, episodes: n, collisions: k, collision_rate: k / n, ci95: wilson(k, n),
      mean_fcw_s: rows.reduce((s, r) => s + r.mean_fcw_s, 0) / rows.length,
      mean_aeb_s: rows.reduce((s, r) => s + r.mean_aeb_s, 0) / rows.length,
      passby_fcw_s: passby.mean_fcw_s, passby_aeb_s: passby.mean_aeb_s,
      mean_actors: rows.reduce((s, r) => s + r.mean_actors, 0) / rows.length });
  }
  return { cells, summary };
}

if (require.main === module) {
  const seeds = Number(process.argv[2] || 200);
  const out = path.resolve(process.argv[3] || 'docs/reports/density-results.json');
  const started = Date.now();
  const { cells, summary } = run(seeds);
  const report = {
    schema_version: 1, created_at: new Date().toISOString(), seeds: { first: 1, last: seeds }, scenarios: SCENARIOS, modes: MODES,
    densities: DENSITY, config: CFG, simulator_sha256: sha(path.join(__dirname, '../src/adas/sim.js')), runner_sha256: sha(__filename),
    runs: cells.length * seeds, runtime_s: (Date.now() - started) / 1000, summary, cells,
    interpretation: 'Ghép cặp theo seed; mô tả, không phải kiểm định. Mức mật độ là giả định (số xe nền thêm vào), chưa hiệu chỉnh theo số đo thực; ' +
      'xe nền không tương tác với nhau; "sparse" trùng dataset v1. FCW/AEB ở passby là chỉ báo can thiệp không mong muốn, không phải false-positive rate theo sự kiện.'
  };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
  console.log(`Đã chạy ${report.runs} lượt trong ${report.runtime_s.toFixed(1)} s -> ${path.relative(process.cwd(), out)}`);
  console.log('mật độ        mode  actors  va chạm%   [CI95]          FCW s   AEB s   passby AEB s');
  for (const r of summary) console.log(r.density.padEnd(11), r.mode.padEnd(5), r.mean_actors.toFixed(1).padStart(6), (r.collision_rate * 100).toFixed(1).padStart(8) + '%',
    `[${(r.ci95[0] * 100).toFixed(1)}, ${(r.ci95[1] * 100).toFixed(1)}]`.padEnd(15), r.mean_fcw_s.toFixed(2).padStart(6), r.mean_aeb_s.toFixed(2).padStart(7), r.passby_aeb_s.toFixed(3).padStart(9));
}
module.exports = { run };
