const test = require('node:test');
const assert = require('node:assert/strict');
const { build, step, runHeadless, overlap, CFG, DENSITY_NAMES } = require('../src/adas/sim');
const SCENARIOS = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge'];
const outcome = S => [S.collisions, S.t, S.fcwTime, S.aebTime, S.blocked, S.minTTC, S.impactV];

test('density: bỏ qua hoặc "sparse" cho kết quả y hệt hành vi cũ (dataset v1 tái lập được)', () => {
  for (const scenario of SCENARIOS) for (const mode of ['off', 'base', 'vn']) for (const seed of [1, 2, 3, 17, 200]) {
    const legacy = outcome(runHeadless(scenario, mode, seed));
    assert.deepEqual(outcome(runHeadless(scenario, mode, seed, { density: 'sparse' })), legacy, `${scenario}-${mode}-${seed} sparse`);
    assert.deepEqual(outcome(runHeadless(scenario, mode, seed, { density: 0 })), legacy, `${scenario}-${mode}-${seed} level 0`);
  }
});
test('density: giá trị không hợp lệ bị từ chối', () => {
  for (const bad of ['crowded', 4, -1, 1.5]) assert.throws(() => build('cutin', 1, { density: bad }), RangeError);
});
test('density: số xe tăng dần theo mức và không đổi giữa các lần dựng cùng seed', () => {
  for (const scenario of SCENARIOS) for (const seed of [1, 5, 42]) {
    const counts = DENSITY_NAMES.map(density => build(scenario, seed, { density }).others.length);
    for (let i = 1; i < counts.length; i++) assert.ok(counts[i] > counts[i - 1], `${scenario}-${seed}: ${counts}`);
    assert.deepEqual(DENSITY_NAMES.map(density => build(scenario, seed, { density }).others.length), counts);
  }
});
test('density: xe nền không chồng lên ego tại t = 0 và không đặt sau/sát mũi ego trong làn', () => {
  for (const scenario of SCENARIOS) for (let seed = 1; seed <= 40; seed++) {
    const S = build(scenario, seed, { density: 'very_dense' });
    const base = build(scenario, seed).others.length;
    for (const o of S.others.slice(base)) {
      assert.ok(!overlap(S.ego, o, 0), `${scenario}-${seed} chồng ego`);
      if (Math.abs(o.x - S.ego.x) < 1.8) assert.ok(o.y >= 28 && o.v >= 13, `${scenario}-${seed} xe cùng làn`);
    }
  }
});
test('density: xe của kịch bản gốc giữ nguyên (xe nền chỉ được thêm vào cuối danh sách)', () => {
  for (const scenario of SCENARIOS) {
    const plain = build(scenario, 7), dense = build(scenario, 7, { density: 'dense' });
    plain.others.forEach((o, i) => { assert.equal(dense.others[i].x, o.x); assert.equal(dense.others[i].y, o.y); assert.equal(dense.others[i].v, o.v); });
  }
});
test('density: ngoài kịch bản blind (ego đổi làn), xe nền không bao giờ va chạm với ego', () => {
  for (const scenario of SCENARIOS.filter(s => s !== 'blind')) for (const mode of ['off', 'vn']) for (let seed = 1; seed <= 60; seed++) {
    const base = build(scenario, seed).others.length;
    const S = build(scenario, seed, { density: 'very_dense' });
    S.config = { base: { ...CFG.base }, vn: { ...CFG.vn } };
    while (!S.done) step(S, mode);
    assert.ok(!S.others.slice(base).some(o => o.hit), `${scenario}-${mode}-${seed}`);
  }
});
test('density: xe máy nền dao động trong khoảng [x0 - 0,5; x0 + 0,5] quanh vị trí đặt', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const S = build('weave', seed, { density: 'very_dense' });
    const base = build('weave', seed).others.length, start = S.others.slice(base).map(o => o.x);
    S.config = { base: { ...CFG.base }, vn: { ...CFG.vn } };
    let drift = 0;
    while (!S.done) { step(S, 'off'); S.others.slice(base).forEach((o, i) => { drift = Math.max(drift, Math.abs(o.x - start[i])); }); }
    assert.ok(drift <= 0.5 + 0.01,  // sai số tích phân Euler (dt = 1/60 s) cỡ vài mm
       `seed ${seed}: lệch ${drift}`);
  }
});
