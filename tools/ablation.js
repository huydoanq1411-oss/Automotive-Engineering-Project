const fs = require('node:fs');
const crypto = require('node:crypto');
const { runHeadless, CFG } = require('../src/adas/sim');
const scenarios = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge'];
const variants = {
  off: { mode: 'off', override: {} }, base: { mode: 'base', override: {} }, vn: { mode: 'vn', override: {} },
  vn_without_lateral: { mode: 'vn', override: { useLat: CFG.base.useLat } },
  vn_without_moto_buffer: { mode: 'vn', override: { mMoto: CFG.base.mMoto, motoScale: CFG.base.motoScale } },
  vn_without_fast_confirmation: { mode: 'vn', override: { confMoto: CFG.base.confMoto } },
  vn_without_moto_bsw: { mode: 'vn', override: { bswMinW: CFG.base.bswMinW, bswPredict: CFG.base.bswPredict } }
};
const seeds = Number(process.argv[3] || 200);
if (!Number.isSafeInteger(seeds) || seeds < 1) throw new RangeError('Số seed phải là số nguyên dương');
const rows = [];
for (const scenario of scenarios) for (const [variant, { mode, override }] of Object.entries(variants)) {
  let collisions = 0, fcw = 0, aeb = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const state = runHeadless(scenario, mode, seed, {}, override);
    collisions += Number(state.collisions > 0); fcw += state.fcwTime; aeb += state.aebTime;
  }
  rows.push({ scenario, variant, runs: seeds, collisions, collision_rate: collisions / seeds, fcw_mean_s: fcw / seeds, aeb_mean_s: aeb / seeds });
}
const report = { simulator_sha256: crypto.createHash('sha256').update(fs.readFileSync(require.resolve('../src/adas/sim'))).digest('hex'),
  seeds: { first: 1, last: seeds }, options: { reactionTime: null, sensorDelay: 0, sensorNoise: 0 }, config: CFG, variants, rows,
  interpretation: 'Paired seeds; descriptive results only. FCW/AEB in passby are nuisance activation proxies, not event-level false-positive rates. Ablations may interact; no real-world validation.' };
fs.writeFileSync(process.argv[2] || 'docs/reports/ablation-results.json', JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(`Đã xuất ${rows.length} nhóm, ${rows.length * seeds} lượt ablation.`);
