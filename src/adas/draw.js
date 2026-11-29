// Bộ vẽ dùng chung; chỉ đọc state, không thay đổi logic mô phỏng.
function drawSimulation(canvas, S) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const PX = 16, X0 = (W - ROAD.w * PX) / 2, EGO_SY = H * 0.78;
  const sx = x => X0 + x * PX, sy = y => EGO_SY - (y - S.ego.y) * PX;
  const now = typeof performance === 'undefined' ? 0 : performance.now();
  const pulse = (Math.sin(now / 180) + 1) / 2;
  const roundedRect = (x, y, width, height, radius) => {
    const r = Math.min(radius, width / 2, height / 2);
    g.beginPath();
    g.roundRect(x, y, width, height, r);
  };
  const motorcycle = (o, color) => {
    const width = o.w * PX, height = o.l * PX;
    const x = sx(o.x), y = sy(o.y + o.l / 2);
    const wheelRadius = Math.max(3, width * .19);
    const vibration = Math.sin(now / 90 + o.y) * .35;
    g.save();
    g.translate(vibration, 0);
    g.fillStyle = 'rgba(0, 0, 0, .45)';
    g.beginPath();
    g.ellipse(x + 1, y + height + 3, width * .72, Math.max(2, height * .1), 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#11161a';
    for (const wheelY of [y + wheelRadius, y + height - wheelRadius]) {
      g.beginPath();
      g.arc(x, wheelY, wheelRadius, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#8b9ba0';
      g.lineWidth = 1;
      g.stroke();
    }
    g.strokeStyle = color;
    g.lineWidth = Math.max(2, width * .18);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y + wheelRadius);
    g.lineTo(x, y + height - wheelRadius);
    g.stroke();
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y + height * .52, width * .42, height * .2, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1d252b';
    g.beginPath();
    g.arc(x, y + height * .28, Math.max(3, width * .3), 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f8d36b';
    g.beginPath();
    g.arc(x, y + height * .1, Math.max(2, width * .13), 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#c5d2d2';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x - width * .35, y + height * .2);
    g.lineTo(x + width * .35, y + height * .2);
    g.stroke();
    g.restore();
  };
  const vehicle = (o, color, isEgo = false) => {
    if (o.type === 'moto') {
      motorcycle(o, color);
      return;
    }
    const width = o.w * PX, height = o.l * PX;
    const x = sx(o.x - o.w / 2), y = sy(o.y + o.l / 2);
    const vibration = isEgo && !S.done ? Math.sin(now / 90) * .45 : 0;
    const body = g.createLinearGradient(x, y, x + width, y + height);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(.12, color);
    body.addColorStop(.55, color);
    body.addColorStop(1, '#111820');

    g.save();
    g.translate(vibration, 0);
    g.fillStyle = 'rgba(0, 0, 0, .42)';
    g.beginPath();
    g.ellipse(x + width / 2 + 2, y + height + 4, width * .62, Math.max(3, height * .12), 0, 0, Math.PI * 2);
    g.fill();

    roundedRect(x, y, width, height, Math.max(3, PX * .18));
    g.fillStyle = body;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 1;
    g.stroke();

    const glass = g.createLinearGradient(x, y + height * .18, x, y + height * .48);
    glass.addColorStop(0, 'rgba(183, 232, 239, .9)');
    glass.addColorStop(1, 'rgba(29, 63, 76, .96)');
    roundedRect(x + width * .17, y + height * .16, width * .66, height * .29, Math.max(2, PX * .1));
    g.fillStyle = glass;
    g.fill();
    g.strokeStyle = 'rgba(225,255,255,.5)';
    g.stroke();

    g.fillStyle = 'rgba(255,255,255,.28)';
    g.fillRect(x + width * .12, y + height * .08, width * .18, Math.max(2, height * .05));
    g.fillStyle = isEgo && S.adas.aeb ? `rgba(255, ${90 + pulse * 80}, 50, .95)` : '#ff5f57';
    g.fillRect(x + width * .14, y + height * .84, width * .2, Math.max(2, height * .06));
    g.fillRect(x + width * .66, y + height * .84, width * .2, Math.max(2, height * .06));
    g.fillStyle = '#101519';
    g.fillRect(x - 2, y + height * .24, Math.max(3, width * .1), height * .2);
    g.fillRect(x + width - 1, y + height * .24, Math.max(3, width * .1), height * .2);
    g.restore();
  };
  g.clearRect(0, 0, W, H);
  const roadGradient = g.createLinearGradient(0, 0, W, 0);
  roadGradient.addColorStop(0, '#30363d'); roadGradient.addColorStop(.5, '#626a73'); roadGradient.addColorStop(1, '#30363d');
  g.fillStyle = '#20282d'; g.fillRect(0, 0, W, H);
  g.fillStyle = roadGradient; g.fillRect(X0, 0, ROAD.w * PX, H);
  g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(X0 + 5, 0, 3, H); g.fillRect(X0 + ROAD.w * PX - 8, 0, 3, H);
  g.strokeStyle = 'rgba(245,245,235,.82)'; g.lineWidth = 2; g.setLineDash([18, 18]); g.lineDashOffset = -((S.ego.y * PX) % 36);
  g.beginPath(); g.moveTo(sx(4), 0); g.lineTo(sx(4), H); g.stroke(); g.setLineDash([]);
  const e = S.ego;
  for (let k = 0; k < 2; k++) {
    const dir = k === 0 ? -1 : 1;
    const x1 = e.x + dir * (e.w / 2 + 0.1), x2 = e.x + dir * (e.w / 2 + 3.5);
    g.fillStyle = S.adas.bsw[k] ? 'rgba(255,60,60,0.45)' : 'rgba(255,255,255,0.08)';
    g.fillRect(sx(Math.min(x1, x2)), sy(e.y + 1), 3.4 * PX, (e.l / 2 + 7) * PX);
  }
  // Xe gần camera được vẽ sau để các sprite không đè sai lớp khi áp sát nhau.
  const visibleVehicles = [...S.others, e].sort((a, b) => a.y - b.y);
  for (const o of visibleVehicles) {
    vehicle(o, o === e ? (S.adas.aeb ? '#d8443c' : '#20b878') : (o.type === 'moto' ? '#e88b18' : '#287bc2'), o === e);
    if (o !== e && overlap(o, e)) {
      const ox = sx(o.x), oy = sy(o.y);
      g.strokeStyle = `rgba(255, 72, 66, ${.65 + pulse * .35})`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(ox, oy, Math.max(o.w, o.l) * PX * .65, 0, Math.PI * 2);
      g.stroke();
    }
  }
  g.font = 'bold 18px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
  if (S.adas.fcw) { g.fillStyle = '#ffeb3b'; g.fillText('CẢNH BÁO VA CHẠM', W / 2, 32); }
  if (S.adas.aeb) { g.fillStyle = '#ffb3b3'; g.fillText('AEB ĐANG PHANH', W / 2, 58); }
  if (S.collisions) {
    g.fillStyle = `rgba(255, 245, 235, ${.72 + pulse * .28})`;
    g.fillText('ĐÃ VA CHẠM', W / 2, 84);
  }
  g.textAlign = 'start';
}

function simulationHUD(S) {
  const e = S.ego, a = S.adas;
  return `t = ${S.t.toFixed(1)} s | v = ${(e.v * 3.6).toFixed(1)} km/h | a = ${e.a.toFixed(1)} m/s²\n` +
    `TTC hiện tại: ${Number.isFinite(a.ttc) ? a.ttc.toFixed(2) + ' s' : '—'} | FCW: ${a.fcw ? 'BẬT' : 'tắt'} | AEB: ${a.aeb}\n` +
    `BSW trái / phải: ${a.bsw[0] ? 'CÓ' : '—'} / ${a.bsw[1] ? 'CÓ' : '—'} | Chặn đổi làn: ${S.blocked}\n` +
    `Va chạm: ${S.collisions}`;
}
