const test = require('node:test');
const assert = require('node:assert/strict');
const { build, step, overlap } = require('../src/adas/sim');

for (const scenario of ['lead_brake', 'blind', 'oncoming_edge']) {
  test(`Demo ${scenario}: xe nền giữ khoảng cách và không chồng nhau`, () => {
    for (let seed = 2; seed <= 62; seed += 3) {
      const s = build(scenario, seed, { demoContext: true });
      s.T = 20;
      const cars = s.others.filter(o => o.type === 'car' && o.x === 2);
      assert.equal(cars.length, 2);
      const initialGap = cars[1].y - cars[0].y;
      assert.ok(initialGap - (cars[0].l + cars[1].l) / 2 >= 8);
      while (!s.done) {
        step(s, 'off');
        assert.equal(overlap(cars[0], cars[1]), false);
        assert.ok(Math.abs(cars[1].y - cars[0].y - initialGap) < 1e-8);
      }
    }
  });
}
