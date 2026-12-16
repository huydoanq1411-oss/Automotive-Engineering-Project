const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'docs/bao-cao-agent');
const report = JSON.parse(fs.readFileSync(path.join(root, 'train_model', 'training_report.json'), 'utf8'));
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const t = (x, y, value, cls, anchor = 'start') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(value)}</text>`;
const pct = value => `${(value * 100).toFixed(1)}%`;
const model = id => {
  const item = report.models.find(x => x.id === id);
  return { item, test: item.rows.find(x => x.split === 'test' && x.scenario === 'all') };
};
const ttc = model('ttc'), logistic = model('logistic'), forest = model('forest');

function card(x, title, data, accent, glow, subtitle) {
  const e = data.item.events;
  const rows = [
    ['Precision', pct(data.test.precision), 'Phát hiện', e.detected],
    ['Recall', pct(data.test.recall), 'Bỏ sót', e.missed],
    ['F1', pct(data.test.f1), 'Báo nhầm', `${e.false_alarm_episodes}/${e.safe_episodes}`],
    ['AP', pct(data.test.ap), 'Ngưỡng', data.item.threshold.toFixed(2)],
  ];
  const rowSvg = rows.map((r, i) => {
    const y = 407 + i * 45;
    return `${t(x+24,y,r[0],'metricLabel')}${t(x+148,y,r[1],'metricValue')}${t(x+252,y,r[2],'metricLabel')}${t(x+410,y,r[3],'metricValue')}`;
  }).join('\n');
  const bars = [data.test.precision, data.test.recall, data.test.f1, data.test.ap].map((v, i) => {
    const bx = x + 28 + i * 112;
    return `<rect x="${bx}" y="300" width="76" height="62" rx="8" fill="#08151f"/><rect x="${bx}" y="${362-v*62}" width="76" height="${v*62}" rx="8" fill="${accent}" opacity=".78"/>${t(bx+38,289,['P','R','F1','AP'][i],'barLabel','middle')}`;
  }).join('\n');
  return `<g>
    <rect x="${x}" y="142" width="480" height="450" rx="17" fill="#0d2232" stroke="${accent}" stroke-opacity=".25"/>
    <rect x="${x}" y="142" width="480" height="72" rx="17" fill="${glow}"/><rect x="${x}" y="197" width="480" height="17" fill="${glow}"/>
    ${t(x+22,187,title,'cardTitle')}${t(x+456,184,subtitle,'cardSub','end')}
    ${t(x+24,249,'Hiệu năng trên tập test','section')}
    ${bars}${rowSvg}
  </g>`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
<defs>
  <radialGradient id="bg" cx="48%" cy="42%" r="78%"><stop stop-color="#06345a"/><stop offset=".55" stop-color="#031c34"/><stop offset="1" stop-color="#06121f"/></radialGradient>
  <linearGradient id="ttcHead"><stop stop-color="#006877"/><stop offset="1" stop-color="#083948"/></linearGradient>
  <linearGradient id="lrHead"><stop stop-color="#5a5314"/><stop offset="1" stop-color="#33391c"/></linearGradient>
  <linearGradient id="rfHead"><stop stop-color="#552331"/><stop offset="1" stop-color="#34212e"/></linearGradient>
</defs>
<style>
  .title{font:800 48px Arial,sans-serif;fill:#f7fbff}.sub{font:400 20px Arial,sans-serif;fill:#9fc1d7}
  .cardTitle{font:800 30px Arial,sans-serif;fill:#fff}.cardSub{font:700 15px Arial,sans-serif;fill:#c9d9e3}
  .section{font:700 18px Arial,sans-serif;fill:#9fc1d7}.barLabel{font:700 15px Arial,sans-serif;fill:#9fc1d7}
  .metricLabel{font:500 18px Arial,sans-serif;fill:#d6e3ec}.metricValue{font:800 20px Arial,sans-serif;fill:#fff}
  .boxTitle{font:800 25px Arial,sans-serif;fill:#55c7ff}.boxText{font:600 20px Arial,sans-serif;fill:#eef7fb}
  .source{font:400 17px Arial,sans-serif;fill:#a7c0d0}
</style>
<rect width="1600" height="900" fill="url(#bg)"/>
${t(38,66,'KẾT QUẢ VÀ SO SÁNH MÔ HÌNH ML','title')}
${t(40,103,'Đánh giá trên tập test • Dataset tổng hợp từ simulator','sub')}
${card(38,'TTC',ttc,'#19dfd0','url(#ttcHead)','Tham chiếu')}
${card(560,'Logistic Regression',logistic,'#ffd33d','url(#lrHead)','ML tuyến tính')}
${card(1082,'Random Forest',forest,'#ff596f','url(#rfHead)','ML cây')}
<rect x="38" y="625" width="742" height="196" rx="16" fill="#07355d" opacity=".9"/>
${t(62,667,'DIỄN GIẢI','boxTitle')}
${t(62,708,'Random Forest có AP cao nhất (${pct(forest.test.ap)}), cho thấy khả năng','boxText')}
${t(62,741,'xếp hạng nguy cơ tốt, và F1 cao nhất tại ngưỡng đã chọn.','boxText')}
${t(62,774,'TTC có Recall cao hơn: ML chưa vượt trội toàn diện.','boxText')}
<rect x="820" y="625" width="742" height="196" rx="16" fill="#07355d" opacity=".9"/>
${t(844,667,'GIỚI HẠN','boxTitle')}
${t(844,708,'Train và test cùng simulator, cùng họ kịch bản.','boxText')}
${t(844,741,'Cần đánh giá ngoài miền và trên dữ liệu giao thông thực.','boxText')}
${t(844,774,'Mô hình ML hiện chưa trực tiếp phát lệnh phanh.','boxText')}
${t(40,866,'Nguồn: Artifact của đồ án • train_model/training_report.json','source')}
</svg>`;

const out = path.join(dir, 'ML_TRAIN_COMPARISON.svg');
fs.writeFileSync(out, svg, 'utf8');
console.log(out);
