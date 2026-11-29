const assert = require('node:assert/strict');
const { build, step, runHeadless, adas, CFG } = require('../src/adas/sim.js');
const expected = {
  lead_brake: [200, 0, 0], cutin: [200, 157, 1],
  weave: [178, 45, 14], passby: [0, 0, 0], blind: [200, 200, 0]
};
for (const [name, counts] of Object.entries(expected)) {
  ['off', 'base', 'vn'].forEach((mode, index) => {
    let count = 0;
    for (let seed = 1; seed <= 200; seed++) count += Number(runHeadless(name, mode, seed).collisions > 0);
    assert.equal(count, counts[index], `${name}/${mode}`);
  });
}
const original = JSON.stringify(CFG);
runHeadless('cutin', 'vn', 12, {}, { mMoto: 0.8 });
assert.equal(JSON.stringify(CFG), original);
assert.equal(build('cutin', 1, { egoKmh: 36 }).ego.v, 10);
assert.equal(build('cutin', 1, { egoKmh: 50 }).ego.v, build('cutin', 1).ego.v);
const driver = build('lead_brake', 1, { reactionTime: 1 });
while (driver.dangerSince === null) step(driver, 'off');
while (driver.t - driver.dangerSince < 0.95) {
  assert.equal(driver.ego.a, 0);
  step(driver, 'off');
}
while (driver.t - driver.dangerSince < 1.4) step(driver, 'off');
assert.equal(driver.ego.a, -6);
console.log('PASS: 3.000 lần chạy hồi quy; cấu hình độc lập; tốc độ; thời điểm phản ứng tài xế.');
const noisyOpts = { sensorDelay: 0.2, sensorNoise: 0.15 };
const metrics = s => [s.collisions, s.fcwTime, s.aebTime, s.impactV, s.ego.x, s.ego.y];
assert.deepEqual(metrics(runHeadless('weave', 'vn', 42, noisyOpts)), metrics(runHeadless('weave', 'vn', 42, noisyOpts)));
const delayed = build('cutin', 2, { sensorDelay: 0.2 });
const initialY = delayed.others[0].y;
for (let i = 0; i < 6; i++) step(delayed, 'vn');
assert.equal(delayed.sensorView[0].y, initialY);
assert.notEqual(delayed.others[0].y, initialY);
const noisy = build('cutin', 1, { sensorNoise: 0.15 });
const actual = [noisy.others[0].x, noisy.others[0].y];
adas(noisy, 'vn');
assert.deepEqual([noisy.others[0].x, noisy.others[0].y], actual);
console.log('PASS: cảm biến có độ trễ; nhiễu lặp lại theo seed và không sửa vị trí thật.');
for (const name of ['squeeze', 'oncoming_edge']) {
  let off = 0, vn = 0;
  for (let seed = 1; seed <= 200; seed++) {
    off += Number(runHeadless(name, 'off', seed).collisions > 0);
    vn += Number(runHeadless(name, 'vn', seed).collisions > 0);
  }
  assert.ok(off > vn, `${name}: vn phải ít va chạm hơn off`);
  console.log(`PASS: ${name}: off ${off}/200, vn ${vn}/200.`);
}
const oncoming = build('oncoming_edge', 1);
const startY = oncoming.others[0].y;
step(oncoming, 'off');
assert.ok(oncoming.others[0].y < startY);
console.log('PASS: xe ngược chiều di chuyển theo vận tốc âm.');
