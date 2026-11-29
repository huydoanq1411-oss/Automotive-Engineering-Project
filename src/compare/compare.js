const scenarioControl = document.getElementById('scenario');
const speedControl = document.getElementById('speed');
const pauseControl = document.getElementById('pause');
const modes = ['base', 'vn'];
let states, seed = 1, paused = false, accumulator = 0, previousTime = null;
const params = new URLSearchParams(location.search);
if ([...scenarioControl.options].some(o => o.value === params.get('scenario'))) scenarioControl.value = params.get('scenario');
const requestedSeed = Number(params.get('seed'));
if (Number.isSafeInteger(requestedSeed) && requestedSeed >= 1) seed = requestedSeed;

function render() {
  modes.forEach(mode => {
    const state = states[mode];
    drawSimulation(document.getElementById(`${mode}-canvas`), state);
    document.getElementById(`${mode}-hud`).textContent = simulationHUD(state);
    const result = document.getElementById(`${mode}-result`);
    const text = state.done ? (state.collisions ? 'VA CHẠM' : 'AN TOÀN') : (paused ? 'TẠM DỪNG' : 'ĐANG CHẠY');
    if (result.textContent !== text) result.textContent = text;
    result.className = `result ${state.done ? (state.collisions ? 'collision' : 'safe') : ''}`;
  });
  pauseControl.disabled = modes.every(mode => states[mode].done);
}
function resetComparison() {
  states = Object.fromEntries(modes.map(mode => [mode, build(scenarioControl.value, seed, { demoContext: true })]));
  paused = false; accumulator = 0; previousTime = null;
  pauseControl.textContent = 'Tạm dừng'; pauseControl.setAttribute('aria-pressed', 'false');
  document.getElementById('seed').textContent = `Seed ${seed}`;
  render();
}
document.getElementById('restart').onclick = () => { seed++; resetComparison(); };
scenarioControl.onchange = resetComparison;
pauseControl.onclick = () => {
  paused = !paused;
  pauseControl.textContent = paused ? 'Tiếp tục' : 'Tạm dừng';
  pauseControl.setAttribute('aria-pressed', String(paused));
  previousTime = null;
  render();
};
document.addEventListener('visibilitychange', () => { previousTime = null; });
function frame(now) {
  if (previousTime !== null && !paused && !document.hidden) {
    accumulator += Math.min((now - previousTime) / 1000, 0.25) * Number(speedControl.value);
    // Bước vật lý cố định; tốc độ phát chỉ đổi số bước, không đổi DT.
    while (accumulator >= DT) {
      for (const mode of modes) if (!states[mode].done) step(states[mode], mode);
      accumulator -= DT;
    }
  }
  previousTime = now;
  render();
  requestAnimationFrame(frame);
}
resetComparison();
requestAnimationFrame(frame);
