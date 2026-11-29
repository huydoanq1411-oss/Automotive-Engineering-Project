const { runHeadless } = require('../src/adas/sim.js');
const scenarios = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge'];
const sensor = process.argv.includes('--sensor');
console.log('base là giả định minh họa, không phải kết quả đo trên sản phẩm của hãng xe nào.');
for (const reactionTime of sensor ? [null] : [null, 1, 1.5]) {
  const opts = { reactionTime, sensorDelay: sensor ? 0.2 : 0, sensorNoise: sensor ? 0.15 : 0 };
  console.log(JSON.stringify(opts));
  for (const name of scenarios) {
    for (const mode of ['off', 'base', 'vn']) {
      let collisions = 0, fcw = 0, aeb = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const state = runHeadless(name, mode, seed, opts);
        collisions += Number(state.collisions > 0);
        fcw += state.fcwTime;
        aeb += state.aebTime;
      }
      console.log(`${name.padEnd(11)} ${mode.padEnd(4)} ${(collisions / 2).toFixed(1)}% | FCW ${(fcw / 200).toFixed(3)} s | AEB ${(aeb / 200).toFixed(3)} s`);
    }
  }
}
console.log('Chỉ thời gian cảnh báo trong passby được dùng làm chỉ số báo nhầm.');
