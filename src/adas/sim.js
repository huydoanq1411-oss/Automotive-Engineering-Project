// sim.js - lõi mô phỏng ADAS, không phụ thuộc DOM (chạy được trên trình duyệt và Node)
const DT = 1 / 60;
const ROAD = { w: 8, lanes: [2, 6] };          // đường 2 làn, mỗi làn 4 m; ego ở làn phải (x = 6)

function rng(seed) {                            // bộ random có seed để lặp lại kết quả
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mk(type, x, y, v) {
  const car = type === 'car';
  return { type, x, y, v, vx: 0, a: 0, w: car ? 1.8 : 0.7, l: car ? 4.5 : 1.9, ai: null, conf: 0 };
}

function overlap(a, b, m) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + (m || 0) && Math.abs(a.y - b.y) < (a.l + b.l) / 2;
}

// Thời điểm va chạm đầu tiên nếu mọi vật giữ nguyên vận tốc (dọc và ngang)
function predictTTC(e, o, opt) {
  for (let t = 0; t <= opt.horizon; t += 0.05) {
    const pe = { x: e.x + e.vx * t, y: e.y + e.v * t, w: e.w, l: e.l };
    const po = { x: o.x + (opt.useLat ? o.vx : 0) * t, y: o.y + o.v * t, w: o.w, l: o.l };
    if (overlap(pe, po, opt.margin)) return t;
  }
  return Infinity;
}

// Hai bộ thông số: base = giả định ADAS "chuẩn" thiết kế cho xe ô tô trong làn,
// vn = bản tối ưu cho giao thông có nhiều xe máy
const CFG = {
  base: { useLat: false, mCar: 0.1,  mMoto: 0.1, motoScale: 1.0, fcw: 2.4, aeb1: 1.5, aeb2: 1.0, confCar: 0.1, confMoto: 0.4, bswMinW: 1.2, bswPredict: 0 },
  vn:   { useLat: true,  mCar: 0.1,  mMoto: 0.5, motoScale: 1.3, fcw: 2.4, aeb1: 1.5, aeb2: 1.0, confCar: 0.1, confMoto: 0.1, bswMinW: 0,   bswPredict: 1.0 }
};

function sensorObjects(S) {
  const { sensorDelay, sensorNoise } = S.options;
  if (!sensorDelay && !sensorNoise) return S.others;
  // Một mẫu cảm biến mỗi bước, giữ nguyên khi đọc lại cùng thời điểm.
  if (S.sensorTime === S.t) return S.sensorView;
  const target = S.t - sensorDelay;
  while (S.history.length > 1 && S.history[1].t <= target + 1e-9) S.history.shift();
  const frame = sensorDelay ? S.history[0].objects : S.others;
  const gaussian = () => Math.sqrt(-2 * Math.log(Math.max(S.noiseRng(), Number.MIN_VALUE))) *
    Math.cos(2 * Math.PI * S.noiseRng());
  S.sensorView = frame.map((o, i) => ({
    ...o, conf: S.others[i].conf,
    x: o.x + (sensorNoise ? sensorNoise * gaussian() : 0),
    y: o.y + (sensorNoise ? sensorNoise * gaussian() : 0)
  }));
  S.sensorTime = S.t;
  return S.sensorView;
}

function snapshot(S) {
  return { t: S.t, objects: S.others.map(({ type, x, y, v, vx, w, l }) => ({ type, x, y, v, vx, w, l })) };
}

function adas(S, mode) {
  const e = S.ego;
  const out = { fcw: false, aeb: 0, bsw: [false, false], ttc: Infinity, areq: 0 };
  if (mode === 'off') return out;
  const c = S.config?.[mode] || CFG[mode];
  const observed = sensorObjects(S);
  for (const [index, o] of observed.entries()) {
    // ---- FCW / AEB: chỉ xét vật phía trước ----
    let ttc = Infinity;
    if (o.y > e.y) {
      ttc = predictTTC(e, o, { horizon: 4, useLat: c.useLat, margin: o.type === 'moto' ? c.mMoto : c.mCar });
    }
    o.conf = ttc < Infinity ? o.conf + DT : 0;                 // thời gian xác nhận mục tiêu
    S.others[index].conf = o.conf;
    const scale = o.type === 'moto' ? c.motoScale : 1;           // xe máy khó đoán: báo sớm hơn (nhân hệ số)
    if (o.conf >= (o.type === 'moto' ? c.confMoto : c.confCar)) out.ttc = Math.min(out.ttc, ttc / scale);
    // ---- giảm tốc cần thiết để dừng kịp (bổ sung cho TTC, bắt được trường hợp xe trước phanh gấp) ----
    const vrel = e.v - o.v, gap = o.y - e.y - (e.l + o.l) / 2;
    if (o.y > e.y && vrel > 0 && Math.abs(o.x - e.x) < (e.w + o.w) / 2 + (o.type === 'moto' ? c.mMoto : c.mCar) && o.conf >= 0.1) {
      out.areq = Math.max(out.areq, vrel * vrel / (2 * Math.max(gap, 0.1)));
    }
    // ---- BSW: vùng điểm mù hai bên, kéo dài ra sau xe ----
    if (o.w < c.bswMinW) continue;                             // base bỏ qua vật nhỏ
    for (let k = 0; k < 2; k++) {
      const dir = k === 0 ? -1 : 1;
      for (const tp of [0, c.bswPredict]) {
        const dx = (o.x + o.vx * tp - e.x) * dir;
        const dy = (o.y + o.v * tp) - (e.y + e.v * tp);
        if (dx > e.w / 2 + 0.1 && dx < e.w / 2 + 3.5 && dy > -(e.l / 2 + 6) && dy < 1.0) out.bsw[k] = true;
      }
    }
  }
  if (out.ttc < c.fcw || out.areq > 2.5) out.fcw = true;
  if (out.ttc < c.aeb2 || out.areq > 5.5) out.aeb = 2; else if (out.ttc < c.aeb1 || out.areq > 3.5) out.aeb = 1;
  // giữ phanh tối thiểu 1 s sau khi kích hoạt (tránh nhả phanh giữa chừng)
  if (out.aeb > 0) { S.hold.level = Math.max(S.hold.level, out.aeb); S.hold.until = S.t + 1.0; }
  else if (S.t < S.hold.until) out.aeb = S.hold.level;
  else S.hold.level = 0;
  return out;
}

function step(S, mode, controller = adas) {
  const e = S.ego;
  S.t += DT;
  if (S.driver) S.driver(S, mode);                              // mô hình tài xế của kịch bản
  S.adas = controller(S, mode);
  let driverCmd = 0;
  if (S.options.reactionTime !== null) {
    const danger = S.dangerSince === null && S.others.some(o => o.y > e.y &&
      predictTTC(e, o, { horizon: 2.4, useLat: true, margin: 0 }) < 2.4);
    // Ghi nhận nguy cơ đầu tiên; tài xế giữ phanh đến khi dừng.
    if (danger && S.dangerSince === null) S.dangerSince = S.t;
    if (S.dangerSince !== null && S.t - S.dangerSince + 1e-9 >= S.options.reactionTime) driverCmd = -6;
  }
  // lực phanh: tăng dần theo giới hạn jerk (hệ thống phanh cần thời gian lên áp)
  const aebCmd = S.adas.aeb === 2 ? -8 : S.adas.aeb === 1 ? -4 : 0;
  const manualCmd = driverCmd < 0 ? Math.min(driverCmd, S.manual || 0) : (S.manual || 0);
  const cmd = aebCmd < 0 ? Math.min(aebCmd, manualCmd) : manualCmd;
  if (cmd < e.a) e.a = Math.max(cmd, e.a - 20 * DT); else e.a = Math.min(cmd, e.a + 30 * DT);
  e.vx = Math.max(-1.8, Math.min(1.8, (e.xT - e.x) * 1.5));     // đổi làn mượt
  for (const o of [e, ...S.others]) {
    if (o.ai) o.ai(S.t, o);
    // Chỉ vật được đánh dấu ngược chiều mới dùng vận tốc âm.
    o.v = o.oncoming ? Math.min(0, o.v + o.a * DT) : Math.max(0, o.v + o.a * DT);
    o.y += o.v * DT;
    o.x += o.vx * DT;
  }
  if (S.options.sensorDelay > 0) {
    S.history.push(snapshot(S));
    // Giới hạn bộ đệm cả khi ADAS tắt.
    while (S.history.length > 2 && S.history[1].t <= S.t - S.options.sensorDelay) S.history.shift();
  }
  // thống kê
  S.minTTC = Math.min(S.minTTC, S.adas.ttc);
  if (S.adas.fcw) S.fcwTime += DT;
  if (S.adas.aeb > 0) S.aebTime += DT;
  for (const o of S.others) {
    if (!o.hit && overlap(e, o, 0)) { o.hit = true; S.collisions++; S.impactV = Math.max(S.impactV, e.v - o.v); }
  }
  if (S.collisions > 0 || S.t >= S.T) S.done = true;
}

// ---------- Kịch bản ----------
// Mật độ giao thông nền: số phương tiện thêm vào quanh ego, ngoài các xe của kịch bản.
// 'sparse' (0) giữ nguyên dataset v1; các mức cao hơn là GIẢ ĐỊNH, chưa hiệu chỉnh theo số đo thực tế.
const DENSITY = {
  sparse:     { level: 0, extra: 0,  motoShare: 0.8 },
  medium:     { level: 1, extra: 4,  motoShare: 0.8 },
  dense:      { level: 2, extra: 8,  motoShare: 0.8 },
  very_dense: { level: 3, extra: 14, motoShare: 0.8 }
};
const DENSITY_NAMES = Object.keys(DENSITY);
function resolveDensity(value) {
  if (value === null || value === undefined) return null;          // không dùng lớp mật độ (hành vi cũ)
  const name = typeof value === 'number' ? DENSITY_NAMES[value] : value;
  if (!DENSITY[name]) throw new RangeError(`density phải là null hoặc một trong: ${DENSITY_NAMES.join(', ')} (hoặc 0..3)`);
  return DENSITY[name];
}

// Thêm xe nền bằng bộ random RIÊNG (seed ^ hằng số) để không làm đổi chuỗi random của kịch bản gốc.
// Quy tắc đặt xe: không chồng lên xe nào tại t = 0; trong làn ego chỉ đặt xe ở xa phía trước, tốc độ gần bằng ego,
// nên xe nền không tạo xung đột bắt buộc: khác biệt giữa các mức mật độ đến từ độ "rối" (xe làn bên dập dờn,
// vùng điểm mù, nhiều mục tiêu để lọc), không phải từ xe chậm chắn đường. Xe nền không tương tác với nhau.
function addDensityTraffic(S, seed, d) {
  if (!d || d.extra === 0) return;
  const R = rng((seed ^ 0xD3A51) | 0), u = (a, b) => a + (b - a) * R();
  const ego = S.ego;
  let placed = 0, attempts = 0;
  while (placed < d.extra && attempts < d.extra * 60) {
    attempts++;
    const moto = R() < d.motoShare;
    const x = u(1.2, 7.0), y = u(-12, 70);
    const inLane = Math.abs(x - ego.x) < 1.8;                          // hành lang làn của ego
    if (inLane && y < 28) continue;                                    // không đặt xe sau/sát mũi ego trong làn
    // Xe cùng làn chỉ ở xa phía trước và chạy gần bằng tốc độ ego (dòng xe, không tạo xung đột bắt buộc);
    // xe làn bên có thể chậm hơn, xe phía sau chậm hơn ego nên không vượt/đâm vào ego.
    const v = inLane ? u(13.0, 14.5) : y < 0 ? u(8, 13) : u(8, 14);
    const o = mk(moto ? 'moto' : 'car', x, y, v);
    if ([ego, ...S.others].some(other => overlap(o, other, 0.4) ||
        (Math.abs(o.x - other.x) < (o.w + other.w) / 2 + 0.4 && Math.abs(o.y - other.y) < (o.l + other.l) / 2 + 2))) continue;
    if (moto) {                                                        // xe máy dập dờn nhẹ trong làn
      // x(t) = x0 + dir * A * sin(om * t): dao động nằm trong [x0 - A, x0 + A], không trôi khỏi vị trí đặt.
      const A = u(0, 0.5), om = u(0.8, 1.6), dir = R() < 0.5 ? -1 : 1;
      o.ai = (t, self) => { self.vx = dir * A * om * Math.cos(om * t); };
    }
    S.others.push(o);
    placed++;
  }
  S.densityPlaced = placed;
}

function build(name, seed, opts = {}) {
  const options = { egoKmh: 50, reactionTime: null, sensorDelay: 0, sensorNoise: 0, density: null, ...opts };
  for (const key of ['egoKmh', 'sensorDelay', 'sensorNoise']) {
    if (!Number.isFinite(options[key]) || options[key] < 0) throw new RangeError(`${key} phải là số không âm`);
  }
  if (options.reactionTime !== null && (!Number.isFinite(options.reactionTime) || options.reactionTime < 0)) {
    throw new RangeError('reactionTime phải là null hoặc số không âm');
  }
  const densityLevel = resolveDensity(options.density);
  const R = rng(seed), u = (a, b) => a + (b - a) * R();
  const context = options.demoContext ? Math.abs(seed) % 3 : 0; // 0: vắng, 1: vừa, 2: đông
  // Giữ giá trị làm tròn cũ tại mặc định để bảo toàn hồi quy.
  const ego = mk('car', 6, 0, options.egoKmh === 50 ? 13.9 : options.egoKmh / 3.6);
  ego.xT = 6;
  const S = { t: 0, T: 12, ego, others: [], hold: { level: 0, until: 0 }, adas: { fcw: false, aeb: 0, bsw: [false, false], ttc: Infinity },
              collisions: 0, impactV: 0, minTTC: Infinity, fcwTime: 0, aebTime: 0, blocked: 0, lastTry: 0, manual: 0, done: false, driver: null, name };
  // Demo-only background traffic forms a convoy with a two-second gap.
  // A shared speed prevents independently sampled cars from driving into each other.
  const addBackgroundCars = (minY, maxY, minV, maxV, oncoming = false) => {
    if (!context) return;
    const firstY = u(minY, maxY), speed = u(minV, maxV);
    const spacing = 4.5 + Math.max(8, speed * 2);
    for (let i = 0; i < context; i++) {
      const car = mk('car', 2, firstY + i * spacing, oncoming ? -speed : speed);
      if (oncoming) car.oncoming = true;
      S.others.push(car);
    }
  };
  if (name === 'lead_brake') {                                  // xe phía trước phanh gấp
    const L = mk('car', 6, u(28, 36), 13.9);
    L.ai = (t, o) => { o.a = (t > 2 && t < 5) ? -6 : 0; };
    S.others.push(L);
    addBackgroundCars(42, 58, 9, 12);
  } else if (name === 'cutin') {                                // xe máy cắt ngang đầu từ làn trái
    const M = mk('moto', 2.4, u(16, 24), u(6, 8));
    const t0 = u(0.3, 1.0);
    M.ai = (t, o) => { o.vx = (t > t0 && o.x < 6) ? 1.6 : 0; };
    S.others.push(M);
    for (let i = 0; i < context; i++) S.others.push(mk('moto', u(1.5, 2.5), u(42, 60), u(8, 11)));
  } else if (name === 'weave') {                                // đám xe máy luồn lách phía trước
    for (let i = 0; i < 5 + context * 2; i++) {
      const M = mk('moto', u(2.5, 5.5), u(18, 55), u(8, 12));
      const A = u(1.0, 1.7), om = u(0.8, 1.6), ph = u(0, 6.28);
      M.ai = (t, o) => { o.vx = A * om * Math.cos(om * t + ph); };
      S.others.push(M);
    }
  } else if (name === 'passby') {                               // xe máy chạy dập dờn ở làn bên cạnh, KHÔNG có nguy hiểm thật
    for (let i = 1; i <= 4 + context * 2; i++) {
      const M = mk('moto', u(1.8, 2.4), u(10, 60), u(9, 12));
      const A = u(0.5, 0.9), om = u(0.8, 1.4), ph = u(0, 6.28), x0 = M.x;
      M.ai = (t, o) => { o.vx = A * om * Math.cos(om * t + ph); };
      S.others.push(M);
    }
  } else if (name === 'blind') {                                // đổi làn trái khi xe máy ở điểm mù
    const M = mk('moto', 2, u(-7, -5), u(14.6, 15.4));
    S.others.push(M);
    addBackgroundCars(18, 30, 10, 12);
    S.driver = (S, mode) => {
      const e = S.ego;
      if (S.t > 1 && S.t - S.lastTry >= 1 && e.xT === 6) {     // tài xế thử đổi làn mỗi 1 s
        S.lastTry = S.t;
        if (mode !== 'off' && S.adas.bsw[0]) S.blocked++; else e.xT = 2;
      }
    };
  }
  else if (name === 'squeeze') {                               // xe máy chui giữa xe ego và một ô tô khác
    const convoyY = u(18, 22);
    S.others.push(mk('car', 2, convoyY, 8));
    const M = mk('moto', 4, u(-12, -10), u(15.5, 16.2));
    const t0 = u(0.8, 1.2);
    M.ai = (t, o) => { o.vx = t > t0 && o.x < 4.9 ? 0.1 : 0; };
    S.others.push(M);
  } else if (name === 'oncoming_edge') {                       // xe ngược chiều lấn vào rồi trở lại mép đường
    const M = mk('moto', 7.7, u(55, 65), -7);
    M.oncoming = true;
    M.ai = (t, o) => { o.vx = t > 1.2 && t < 2 ? -1.1 : t > 2.6 && o.x < 7.7 ? 1.1 : 0; };
    S.others.push(M);
    addBackgroundCars(42, 60, 5, 7, true);
  }
  addDensityTraffic(S, seed, densityLevel);
  S.options = options;
  S.dangerSince = null;
  S.noiseRng = rng(seed ^ 0x51F15E);
  S.history = options.sensorDelay > 0 ? [snapshot(S)] : [];
  S.sensorTime = -1;
  return S;
}

function runHeadless(name, mode, seed, opts = {}, cfgOverride = {}) {
  if (!['off', 'base', 'vn'].includes(mode)) throw new RangeError(`Chế độ không hợp lệ: ${mode}`);
  const S = build(name, seed, opts);
  S.config = { base: { ...CFG.base }, vn: { ...CFG.vn } };
  if (mode !== 'off') Object.assign(S.config[mode], cfgOverride);
  while (!S.done) step(S, mode);
  return S;
}

if (typeof module !== 'undefined') module.exports = { build, step, runHeadless, adas, ROAD, DT, CFG, rng, overlap, predictTTC, mk, sensorObjects, DENSITY, DENSITY_NAMES };
