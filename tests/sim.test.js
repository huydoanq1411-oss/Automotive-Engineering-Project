const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { rng, overlap, predictTTC, mk, build, step, adas, runHeadless, CFG } = require('../src/adas/sim');
const opt = { horizon: 4, useLat: true, margin: 0 };

test('rng: cùng seed lặp lại, khác seed khác dãy', () => {
  const sequence = seed => { const r = rng(seed); return Array.from({ length: 30 }, r); };
  assert.deepEqual(sequence(1), sequence(1));
  assert.notDeepEqual(sequence(1), sequence(2));
  assert.ok(sequence(1).every(x => x >= 0 && x < 1));
});
test('overlap và TTC: đứng yên chồng lên nhau', () => {
  const a = mk('car', 6, 0, 0), b = mk('car', 6, 0, 0);
  assert.ok(overlap(a, b));
  assert.equal(predictTTC(a, b, opt), 0);
});
test('TTC: cùng vận tốc, không va chạm', () => {
  assert.equal(predictTTC(mk('car', 6, 0, 10), mk('car', 6, 20, 10), opt), Infinity);
});
test('TTC: khoảng hở chia vận tốc tương đối', () => {
  const a = mk('car', 6, 0, 0), b = mk('car', 6, 24.5, -10);
  assert.ok(Math.abs(predictTTC(a, b, opt) - 2) <= 0.1);
  assert.ok(!overlap(a, b));
});
for (const [distance, collision] of [[40, false], [8, true]]) {
  test(`AEB: vật đứng yên tại ${distance} m, va chạm=${collision}`, () => {
    const s = build('lead_brake', 1);
    s.others = [mk('car', 6, distance, 0)];
    while (!s.done) step(s, 'vn');
    assert.equal(s.collisions > 0, collision);
    if (!collision) {
      assert.equal(s.ego.v, 0);
      assert.ok(s.ego.y + s.ego.l / 2 < distance - s.others[0].l / 2);
    }
  });
}
for (const [x, y, expected] of [[2, -4, [true, false]], [9, -4, [false, true]], [2, -30, [false, false]]]) {
  test(`BSW: vị trí (${x}, ${y})`, () => {
    const s = build('blind', 1);
    s.others = [mk('car', x, y, s.ego.v)];
    assert.deepEqual(adas(s, 'vn').bsw, expected);
  });
}
test('BSW: base bỏ qua xe máy, vn nhận biết', () => {
  for (const [mode, detected] of [['base', false], ['vn', true]]) {
    const s = build('blind', 1);
    assert.equal(adas(s, mode).bsw[0], detected);
  }
});
test('cutin seed 1: kết quả đã ghi nhận trước giai đoạn 2', () => {
  assert.equal(runHeadless('cutin', 'base', 1).collisions, 1);
  assert.equal(runHeadless('cutin', 'vn', 1).collisions, 0);
});
test('Ghi đè cấu hình không làm thay đổi CFG toàn cục', () => {
  const before = JSON.stringify(CFG);
  runHeadless('cutin', 'vn', 1, {}, { mMoto: 0.8 });
  assert.equal(JSON.stringify(CFG), before);
});
test('Nhiễu có seed, bộ đệm giữ vị trí cũ', () => {
  const opts = { sensorDelay: 0.2, sensorNoise: 0.15 };
  const metrics = s => [s.collisions, s.ego.y, s.fcwTime, s.aebTime];
  assert.deepEqual(metrics(runHeadless('weave', 'vn', 42, opts)), metrics(runHeadless('weave', 'vn', 42, opts)));
  const s = build('cutin', 1, { sensorDelay: 0.2 });
  const y = s.others[0].y;
  for (let i = 0; i < 6; i++) step(s, 'vn');
  assert.equal(s.sensorView[0].y, y);
  assert.notEqual(s.others[0].y, y);
});
// So sánh cả tỷ lệ, tốc độ va chạm và thời gian cảnh báo với mốc trước khi sửa.
const baseline = fs.readFileSync(path.join(__dirname, '../docs/reports/baseline_summary.md'), 'utf8')
  .split('## Không phản ứng')[1].split('## Phản ứng')[0];
for (const line of baseline.split('\n').filter(x => /^\| (lead_brake|cutin|weave|passby|blind) \|/.test(x))) {
  const [name, mode, n, rate, impact, fcw, aeb] = line.split('|').slice(1, -1).map(x => x.trim());
  test(`Hồi quy baseline_summary: ${name}/${mode}, ${n} seed`, () => {
    let count = 0, speed = 0, fcwSum = 0, aebSum = 0;
    for (let seed = 1; seed <= Number(n); seed++) {
      const s = runHeadless(name, mode, seed);
      if (s.collisions) { count++; speed += s.impactV * 3.6; }
      fcwSum += s.fcwTime; aebSum += s.aebTime;
    }
    assert.equal((100 * count / n).toFixed(1), rate);
    assert.equal(count ? (speed / count).toFixed(3) : '—', impact);
    assert.equal((fcwSum / n).toFixed(3), fcw);
    assert.equal((aebSum / n).toFixed(3), aeb);
  });
}
