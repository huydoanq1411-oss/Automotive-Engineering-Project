const test = require('node:test');
const assert = require('node:assert/strict');
const { build, step } = require('../src/adas/sim');
const { adasIndicators } = require('../src/adas/hud');

const state = (adas = {}, extra = {}) => ({
  ego: { xT: 6 }, blocked: 0,
  adas: { fcw: false, aeb: 0, bsw: [false, false], ttc: Infinity, ...adas }, ...extra
});
const run = (scenario, mode, seed = 1) => {
  const S = build(scenario, seed), seen = {};
  while (!S.done) {
    step(S, mode);
    for (const [key, { label }] of Object.entries(adasIndicators(S, mode))) (seen[key] ??= new Set()).add(label);
  }
  return seen;
};

test('HUD ADAS: trạng thái bình thường', () => {
  const r = adasIndicators(state(), 'vn');
  assert.ok(Object.values(r).every(x => x.level === 'normal'));
  assert.equal(r.blindLeft.label, 'An toàn');
  assert.equal(r.ttc.label, '—');
});

test('HUD ADAS: cảnh báo, hai mức phanh và TTC', () => {
  const warn = adasIndicators(state({ fcw: true, ttc: 2.04 }), 'vn');
  assert.deepEqual(warn.fcw, { level: 'warning', label: 'Cảnh báo' });
  assert.deepEqual(warn.ttc, { level: 'warning', label: '2.0 giây' });
  assert.deepEqual(adasIndicators(state({ fcw: true, aeb: 1 }), 'vn').aeb, { level: 'intervention', label: 'Đang phanh' });
  assert.deepEqual(adasIndicators(state({ fcw: true, aeb: 2 }), 'vn').aeb, { level: 'intervention', label: 'Phanh gấp' });
});

test('HUD ADAS: đúng bên điểm mù và trạng thái chặn đổi làn', () => {
  const right = adasIndicators(state({ bsw: [false, true] }), 'vn');
  assert.equal(right.blindLeft.level, 'normal');
  assert.deepEqual(right.blindRight, { level: 'warning', label: 'Có xe' });
  const blocked = adasIndicators(state({ bsw: [true, false] }, { blocked: 1 }), 'vn');
  assert.deepEqual(blocked.blindLeft, { level: 'intervention', label: 'Chặn đổi làn' });
});

test('HUD ADAS: tắt ADAS thì mọi chức năng báo tắt', () => {
  const r = adasIndicators(state(), 'off');
  assert.ok(['fcw', 'aeb', 'blindLeft', 'blindRight'].every(k => r[k].label === 'Tắt'));
});

test('HUD ADAS: kịch bản thật kích hoạt cảnh báo', () => {
  const cutin = run('cutin', 'vn');
  assert.ok(cutin.fcw.has('Cảnh báo') || cutin.fcw.has('Nguy hiểm'));
  assert.ok(cutin.aeb.has('Đang phanh') || cutin.aeb.has('Phanh gấp'));
  assert.ok(run('blind', 'vn').blindLeft.has('Chặn đổi làn'));
});
