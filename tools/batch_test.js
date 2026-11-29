const { runHeadless } = require('../src/adas/sim.js');
const scns = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge'];
console.log('base là giả định minh họa, không phải kết quả đo trên sản phẩm của hãng xe nào.');
const modes = ['off', 'base', 'vn'];
const N = 200;
for (const s of scns) {
  for (const m of modes) {
    let col = 0, fcw = 0, imp = 0, aeb = 0;
    for (let i = 1; i <= N; i++) {
      const S = runHeadless(s, m, i);
      if (S.collisions) { col++; imp += S.impactV * 3.6; }
      fcw += S.fcwTime; aeb += S.aebTime;
    }
    console.log(s.padEnd(11), m.padEnd(5), 'va chạm', String((col / N * 100).toFixed(1)).padStart(5) + '%', ' v_va_cham TB', (col ? imp / col : 0).toFixed(1), 'km/h', ' FCW TB', (fcw / N).toFixed(2), 's', ' AEB TB', (aeb / N).toFixed(2), 's');
  }
}
