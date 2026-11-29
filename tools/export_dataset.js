const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { build, step, DT, CFG } = require('../src/adas/sim');
const SCENARIOS = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge'];
const MODES = ['off', 'base', 'vn'];
// Hash in bounded chunks: do not allocate the entire multi-GB trajectory file.
const hash = file => {
  const digest = crypto.createHash('sha256'), buffer = Buffer.alloc(1024 * 1024);
  const fd = fs.openSync(file, 'r');
  try { let count; while ((count = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) digest.update(buffer.subarray(0, count)); }
  finally { fs.closeSync(fd); }
  return digest.digest('hex');
};
const splitFor = seed => seed % 10 < 7 ? 'train' : seed % 10 < 9 ? 'validation' : 'test';
const finite = value => Number.isFinite(value) ? value : null;
function generate(out, seeds = 200, sampleEvery = 6) {
  if (!Number.isSafeInteger(seeds) || seeds < 1 || seeds > 2147483647) throw new RangeError('seeds phải là số nguyên 1..2147483647');
  if (!Number.isSafeInteger(sampleEvery) || sampleEvery < 1) throw new RangeError('sampleEvery phải là số nguyên dương');
  fs.mkdirSync(out, { recursive: false }); // Từ chối ghi đè dataset đã tồn tại.
  const episodesFile = path.join(out, 'episodes.csv');
  const framesFile = path.join(out, 'trajectories.jsonl');
  const episodeFd = fs.openSync(episodesFile, 'wx');
  const frameFd = fs.openSync(framesFile, 'wx');
  let frames = 0;
  fs.writeSync(episodeFd, 'episode_id,scenario,mode,seed,split,duration_s,collision,impact_longitudinal_kmh,min_ttc_s,fcw_s,aeb_s,blocked_lane_changes\n');
  try {
    for (const scenario of SCENARIOS) for (let seed = 1; seed <= seeds; seed++) for (const mode of MODES) {
      const id = `${scenario}-${seed}-${mode}`, split = splitFor(seed);
      const state = build(scenario, seed);
      state.config = { base: { ...CFG.base }, vn: { ...CFG.vn } };
      const record = () => {
        const actor = (o, actorId) => ({ actor_id: actorId, type: o.type, x_m: o.x, y_m: o.y, vx_mps: o.vx, vy_mps: o.v, acceleration_longitudinal_mps2: o.a, width_m: o.w, length_m: o.l });
        fs.writeSync(frameFd, JSON.stringify({ episode_id: id, split, t_s: state.t, collision: state.collisions > 0,
          fcw: state.adas.fcw, aeb_level: state.adas.aeb, bsw: state.adas.bsw, ttc_s: finite(state.adas.ttc),
          actors: [actor(state.ego, 'ego'), ...state.others.map((o, i) => actor(o, `other-${i}`))] }) + '\n');
        frames++;
      };
      record();
      let tick = 0;
      while (!state.done) { step(state, mode); tick++; if (tick % sampleEvery === 0 || state.done) record(); }
      fs.writeSync(episodeFd, [id, scenario, mode, seed, split, state.t, Number(state.collisions > 0), state.impactV * 3.6,
        finite(state.minTTC) ?? '', state.fcwTime, state.aebTime, state.blocked].join(',') + '\n');
    }
  } finally { fs.closeSync(episodeFd); fs.closeSync(frameFd); }
  const manifest = {
    dataset: 'vn-adas-synthetic', version: '1.0.0', generated_at: new Date().toISOString(),
    generator_sha256: hash(__filename), simulator_sha256: hash(path.join(__dirname, '../src/adas/sim.js')),
    seeds: { first: 1, last: seeds }, scenarios: SCENARIOS, modes: MODES,
    options: { egoKmh: 50, reactionTime: null, sensorDelay: 0, sensorNoise: 0, demoContext: false },
    config: CFG, simulation_dt_s: DT, sample_every_steps: sampleEvery,
    split_rule: 'seed % 10: 0..6 train, 7..8 validation, 9 test; all scenarios/modes of a seed share a split',
    episodes: seeds * SCENARIOS.length * MODES.length, frames,
    files: { 'episodes.csv': hash(episodesFile), 'trajectories.jsonl': hash(framesFile) },
    rights: 'Chưa xác lập giấy phép phát hành; cần chủ sở hữu xác nhận trước khi công bố.',
    limitations: 'Synthetic ground truth; no camera images; labels depend on simulated controller; splits do not prove real-world or unseen-scenario generalization.'
  };
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  return manifest;
}
if (require.main === module) {
  const [out = 'datasets/v1', seeds = '200', every = '6'] = process.argv.slice(2);
  const manifest = generate(path.resolve(out), Number(seeds), Number(every));
  console.log(`Đã xuất ${manifest.episodes} lượt, ${manifest.frames} frame vào ${out}`);
}
module.exports = { generate, splitFor };
