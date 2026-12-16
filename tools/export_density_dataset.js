// Xuất dataset mật độ: mỗi lượt có thêm cột density (sparse/medium/dense/very_dense).
// Mặc định chỉ mode 'off' (đủ cho huấn luyện dự báo va chạm ngoại tuyến, tiết kiệm dung lượng).
// Chạy: node tools/export_density_dataset.js datasets/density-v1 [seeds=200] [sampleEvery=6] [modes=off]
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { build, step, DT, CFG, DENSITY, DENSITY_NAMES } = require('../src/adas/sim');
const SCENARIOS = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge'];
const hash = file => {
  const digest = crypto.createHash('sha256'), buffer = Buffer.alloc(1024 * 1024), fd = fs.openSync(file, 'r');
  try { let count; while ((count = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) digest.update(buffer.subarray(0, count)); }
  finally { fs.closeSync(fd); }
  return digest.digest('hex');
};
const splitFor = seed => seed % 10 < 7 ? 'train' : seed % 10 < 9 ? 'validation' : 'test';   // cùng quy tắc với v1
const finite = value => Number.isFinite(value) ? value : null;

function generate(out, seeds = 200, sampleEvery = 6, modes = ['off']) {
  if (!Number.isSafeInteger(seeds) || seeds < 1) throw new RangeError('seeds phải là số nguyên dương');
  if (!Number.isSafeInteger(sampleEvery) || sampleEvery < 1) throw new RangeError('sampleEvery phải là số nguyên dương');
  for (const m of modes) if (!['off', 'base', 'vn'].includes(m)) throw new RangeError(`mode không hợp lệ: ${m}`);
  fs.mkdirSync(out, { recursive: false });                                  // từ chối ghi đè
  const episodesFile = path.join(out, 'episodes.csv'), framesFile = path.join(out, 'trajectories.jsonl');
  const episodeFd = fs.openSync(episodesFile, 'wx'), frameFd = fs.openSync(framesFile, 'wx');
  let frames = 0, episodes = 0;
  fs.writeSync(episodeFd, 'episode_id,scenario,mode,seed,split,density,actors,duration_s,collision,impact_longitudinal_kmh,min_ttc_s,fcw_s,aeb_s,blocked_lane_changes\n');
  try {
    // Mỗi seed ở mọi mức mật độ dùng chung split; lượt ghép cặp theo (kịch bản, seed).
    for (const density of DENSITY_NAMES) for (const scenario of SCENARIOS) for (let seed = 1; seed <= seeds; seed++) for (const mode of modes) {
      const id = `${scenario}-${density}-${seed}-${mode}`, split = splitFor(seed);
      const state = build(scenario, seed, { density });
      state.config = { base: { ...CFG.base }, vn: { ...CFG.vn } };
      const actors = state.others.length + 1;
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
      fs.writeSync(episodeFd, [id, scenario, mode, seed, split, density, actors, state.t, Number(state.collisions > 0), state.impactV * 3.6,
        finite(state.minTTC) ?? '', state.fcwTime, state.aebTime, state.blocked].join(',') + '\n');
      episodes++;
    }
  } finally { fs.closeSync(episodeFd); fs.closeSync(frameFd); }
  const manifest = {
    dataset: 'vn-adas-synthetic-density', version: '1.0.0', generated_at: new Date().toISOString(),
    generator_sha256: hash(__filename), simulator_sha256: hash(path.join(__dirname, '../src/adas/sim.js')),
    seeds: { first: 1, last: seeds }, scenarios: SCENARIOS, modes, densities: DENSITY,
    options: { egoKmh: 50, reactionTime: null, sensorDelay: 0, sensorNoise: 0, demoContext: false, density: 'theo cột density' },
    config: CFG, simulation_dt_s: DT, sample_every_steps: sampleEvery,
    split_rule: 'seed % 10: 0..6 train, 7..8 validation, 9 test; mọi kịch bản/mức mật độ/mode của một seed cùng split',
    episodes, frames, files: { 'episodes.csv': hash(episodesFile), 'trajectories.jsonl': hash(framesFile) },
    rights: 'Chưa xác lập giấy phép phát hành; cần chủ sở hữu xác nhận trước khi công bố.',
    limitations: 'Synthetic ground truth; mức mật độ là giả định (số xe nền thêm vào), chưa hiệu chỉnh theo số đo thực; xe nền không tương tác với nhau; ' +
      'không có xe chậm chắn đường trong làn ego; không có ảnh camera; nhãn phụ thuộc bộ điều khiển mô phỏng.'
  };
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  return manifest;
}
if (require.main === module) {
  const [out = 'datasets/density-v1', seeds = '200', every = '6', modes = 'off'] = process.argv.slice(2);
  const m = generate(path.resolve(out), Number(seeds), Number(every), modes.split(','));
  console.log(`Đã xuất ${m.episodes} lượt, ${m.frames} frame vào ${out}`);
}
module.exports = { generate, splitFor };
