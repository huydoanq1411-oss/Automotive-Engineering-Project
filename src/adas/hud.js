// Thanh cảnh báo ADAS cho trang một lượt chạy; chỉ đọc state, không thay đổi mô phỏng.
function adasIndicators(S, mode) {
  if (mode === 'off') {
    const off = { level: 'normal', label: 'Tắt' };
    return { fcw: off, aeb: off, blindLeft: off, blindRight: off, ttc: { level: 'normal', label: '—' } };
  }
  const a = S.adas, normal = { level: 'normal', label: 'Bình thường' };
  // Tài xế kịch bản chỉ thử đổi sang trái; xT còn ở làn phải nghĩa là lần thử đã bị chặn.
  const leftBlocked = S.blocked > 0 && S.ego.xT === 6;
  const blind = (active, blocked) => !active ? { level: 'normal', label: 'An toàn' }
    : blocked ? { level: 'intervention', label: 'Chặn đổi làn' } : { level: 'warning', label: 'Có xe' };
  return {
    fcw: !a.fcw ? normal : a.aeb ? { level: 'intervention', label: 'Nguy hiểm' } : { level: 'warning', label: 'Cảnh báo' },
    // Trong sim.js cả hai mức AEB đều phanh thật: mức 1 là 4 m/s², mức 2 là 8 m/s².
    aeb: a.aeb ? { level: 'intervention', label: a.aeb === 2 ? 'Phanh gấp' : 'Đang phanh' } : normal,
    blindLeft: blind(a.bsw[0], leftBlocked),
    blindRight: blind(a.bsw[1], false),
    ttc: { level: !a.fcw || !Number.isFinite(a.ttc) ? 'normal' : a.aeb ? 'intervention' : 'warning',
      label: Number.isFinite(a.ttc) ? `${a.ttc.toFixed(1)} giây` : '—' }
  };
}

function updateAdasHUD(root, S, mode) {
  root.dataset.disabled = String(mode === 'off');
  for (const [key, { level, label }] of Object.entries(adasIndicators(S, mode))) {
    const badge = root.querySelector(`[data-indicator="${key}"]`), value = badge.querySelector('strong');
    if (badge.dataset.level !== level) badge.dataset.level = level;
    if (value.textContent !== label) value.textContent = label;
  }
}

if (typeof module !== 'undefined') module.exports = { adasIndicators };
