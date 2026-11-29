const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const C = require('../src/city/city-core');

const SCENARIOS = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge'];

const hash = file => {
  const digest = crypto.createHash('sha256');
  const buffer = Buffer.alloc(1024 * 1024);
  const fd = fs.openSync(file, 'r');
  try {
    let count;
    while ((count = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) digest.update(buffer.subarray(0, count));
  } finally { fs.closeSync(fd); }
  return digest.digest('hex');
};
const splitFor = seed => seed % 10 < 7 ? 'train' : seed % 10 < 9 ? 'validation' : 'test';
const finite = value => Number.isFinite(value) ? value : null;

function actorFrame(ego, actor, id) {
  const rx = actor.x - ego.x, rz = actor.z - ego.z;
  const vx = (actor.dx || 0) * (actor.v || 0), vz = (actor.dz || 0) * (actor.v || 0);
  return {
    actor_id: id, type: actor.kind === 'motorcycle' ? 'moto' : 'car',
    x_m: rx * ego.dz - rz * ego.dx, y_m: rx * ego.dx + rz * ego.dz,
    vx_mps: vx * ego.dz - vz * ego.dx, vy_mps: vx * ego.dx + vz * ego.dz,
    acceleration_longitudinal_mps2: actor.a || 0,
    width_m: actor.width || 1.9, length_m: actor.length || 4.2
  };
}

function generate(out, seeds = 10, duration = 20, sampleEvery = 6) {
  if (!Number.isSafeInteger(seeds) || seeds < 1) throw new RangeError('seeds phải là số nguyên dương');
  if (!(duration > 0) || !Number.isSafeInteger(sampleEvery) || sampleEvery < 1) throw new RangeError('duration/sampleEvery không hợp lệ');
  fs.mkdirSync(out, { recursive: false });
  const episodesFile = path.join(out, 'episodes.csv'), framesFile = path.join(out, 'trajectories.jsonl');
  const episodeFd = fs.openSync(episodesFile, 'wx'), frameFd = fs.openSync(framesFile, 'wx');
  const map = C.createMap(), pairs = [];
  for (let a = 0; a < map.nodes.length; a++) for (let b = 0; b < map.nodes.length; b++) {
    if (a !== b && C.route(map, a, b).length >= 3) pairs.push([a, b]);
  }
  let frames = 0, collisions = 0, spawnedEpisodes = 0;
  fs.writeSync(episodeFd, 'episode_id,scenario,mode,seed,split,duration_s,collision,impact_longitudinal_kmh,min_ttc_s,fcw_s,aeb_s,blocked_lane_changes\n');
  try {
    for (const [scenarioIndex, scenario] of SCENARIOS.entries()) for (let seed = 1; seed <= seeds; seed++) {
      const id = `city_${scenario}-${seed}-off`, split = splitFor(seed);
      let world = null, spawned = false;
      // Đổi tuyến có kiểm soát nếu đoạn đầu không đủ thẳng để sinh tình huống từ xa.
      for (let attempt = 0; attempt < pairs.length && !spawned; attempt++) {
        const [start, destination] = pairs[(seed * 7919 + scenarioIndex * 101 + attempt) % pairs.length];
        world = C.createWorld({ start, destination });
        C.setADASMode(world, 'off');
        world.randomTraffic.seed = seed * 1009 + scenarioIndex;
        for (let warmup = 0; warmup < 300 && !spawned && !world.ego.arrived; warmup++) {
          C.step(world);
          spawned = C.spawnIncident(world, scenario, true);
        }
      }
      if (!spawned) throw new Error(`Không thể sinh tình huống City ${scenario}, seed ${seed}`);
      spawnedEpisodes++;
      let tick = 0, fcwTime = 0, aebTime = 0, minTTC = Infinity, blocked = 0;
      let wasBlocked = false, egoCollision = false, impact = 0;
      const record = () => {
        const ego = world.ego;
        const near = world.traffic.filter(actor => !actor.waitingSpawn)
          .sort((a, b) => Math.hypot(a.x - ego.x, a.z - ego.z) - Math.hypot(b.x - ego.x, b.z - ego.z)).slice(0, 12);
        const egoActor = { actor_id: 'ego', type: 'car', x_m: 0, y_m: 0, vx_mps: 0, vy_mps: ego.v,
          acceleration_longitudinal_mps2: ego.a || 0, width_m: ego.width, length_m: ego.length };
        const frame = { episode_id: id, split, t_s: world.t, collision: egoCollision, fcw: world.adas.fcw,
          aeb_level: world.adas.aeb, bsw: [world.adas.blindLeft, world.adas.blindRight], ttc_s: finite(world.adas.ttc),
          actors: [egoActor, ...near.map(actor => actorFrame(ego, actor, actor.id))] };
        fs.writeSync(frameFd, JSON.stringify(frame) + '\n'); frames++;
      };
      record();
      const endAt = world.t + duration;
      while (world.t < endAt && !world.ego.arrived && !egoCollision) {
        C.step(world); tick++;
        fcwTime += Number(world.adas.fcw) / 60; aebTime += Number(world.adas.aeb > 0) / 60;
        minTTC = Math.min(minTTC, world.adas.ttc);
        if (world.laneChangeBlocked && !wasBlocked) blocked++;
        wasBlocked = world.laneChangeBlocked;
        if (world.collisionEvents.some(event => event.a === 'ego' || event.b === 'ego')) {
          egoCollision = true; impact = Math.abs(world.ego.v) * 3.6; collisions++;
        }
        if (tick % sampleEvery === 0 || egoCollision || world.ego.arrived) record();
      }
      fs.writeSync(episodeFd, [id, `city_${scenario}`, 'off', seed, split, world.t, Number(egoCollision), impact,
        finite(minTTC) ?? '', fcwTime, aebTime, blocked].join(',') + '\n');
      console.log(`City ${scenario} ${seed}/${seeds}: ${egoCollision ? 'va chạm' : 'an toàn'}`);
    }
  } finally { fs.closeSync(episodeFd); fs.closeSync(frameFd); }
  const manifest = {
    dataset: 'vn-city-adas-synthetic', version: '2.0.0', generated_at: new Date().toISOString(),
    generator_sha256: hash(__filename), city_core_sha256: hash(path.join(__dirname, '../src/city/city-core.js')),
    seeds: { first: 1, last: seeds }, scenarios: SCENARIOS.map(name => `city_${name}`), modes: ['off'],
    options: { duration_s: duration, nearby_actors: 12, incident_distance: '24-36 m where route geometry permits' },
    simulation_dt_s: 1 / 60, sample_every_steps: sampleEvery,
    split_rule: 'seed % 10: 0..6 train, 7..8 validation, 9 test; every City scenario uses every seed',
    episodes: seeds * SCENARIOS.length, frames, collision_episodes: collisions, spawned_incident_episodes: spawnedEpisodes,
    coordinate_frame: 'ego-centric: x lateral, y longitudinal; actor positions and velocities transformed at each frame',
    files: { 'episodes.csv': hash(episodesFile), 'trajectories.jsonl': hash(framesFile) },
    limitations: 'Synthetic City state; nearest 12 road vehicles only; no camera data; labels are ego collisions in simulation.'
  };
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  return manifest;
}

if (require.main === module) {
  const [out = 'datasets/city-v2', seeds = '10', duration = '20', every = '6'] = process.argv.slice(2);
  const result = generate(path.resolve(out), Number(seeds), Number(duration), Number(every));
  console.log(`Đã xuất ${result.episodes} lượt City, ${result.frames} frame, ${result.collision_episodes} lượt va chạm.`);
}
module.exports = { generate, splitFor, actorFrame, SCENARIOS };
