'use strict';
const $ = id => document.getElementById(id);
const names = {forest:'Random Forest',logistic:'Logistic Regression',ttc:'TTC 2D'};
const scenarios = {lead_brake:'Xe trước phanh gấp',cutin:'Xe máy cắt ngang',weave:'Xe máy luồn lách',passby:'Xe đi ngang an toàn',blind:'Điểm mù',squeeze:'Xe máy chui khe',oncoming_edge:'Ngược chiều lấn làn'};
const pct = n => n == null ? '—' : `${(n*100).toFixed(1)}%`;
const num = n => n.toLocaleString('vi-VN');
function plot(el, series, width, maxX, caption) {
  const left=48, top=18, h=175, w=width-65;
  const x=n=>left+n/maxX*w, y=n=>top+(1-n)*h;
  el.innerHTML = [0,.5,1].map(v=>`<line x1="${left}" x2="${width-17}" y1="${y(v)}" y2="${y(v)}" stroke="#364344"/><text x="6" y="${y(v)+4}">${v}</text>`).join('')+
    series.map(s=>`<polyline points="${s.points.map(p=>`${x(p[0])},${y(p[1])}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2" ${s.dash?'stroke-dasharray="6 4"':''}/>`).join('')+
    `<text x="${left}" y="220">0</text><text x="${width-70}" y="220">${maxX.toFixed(1)}</text><text x="${width/2-30}" y="238">${caption}</text>`;
}
async function start(){
  const response=await fetch('assets/ml/report.json');
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  const data=await response.json();
  $('status').textContent=`Đã huấn luyện · ${new Date(data.created_at).toLocaleString('vi-VN')} · scikit-learn ${data.sklearn}`;
  for(const scenario of Object.keys(scenarios))$('scenario').add(new Option(scenarios[scenario],scenario));
  data.traces.forEach((t,i)=>$('trace').add(new Option(`${scenarios[t.scenario]} · ${t.episode}`,i)));
  $('splits').innerHTML=Object.entries(data.splits).map(([s,r])=>`<tr><td>${s}</td><td>${num(r.episodes)}</td><td>${num(r.samples)}</td><td>${num(r.positives)}</td></tr>`).join('');
  $('protocol').textContent=`Chân trời ${data.horizon_s} giây; lấy mẫu mỗi ${data.sample_interval_s} giây. ${num(data.excluded_censored)} cửa sổ bị loại vì thiếu thời gian theo dõi. Tất cả biến thể cùng seed thuộc cùng tập. Chọn ngưỡng theo F1 trên validation.`;
  $('provenance').textContent=JSON.stringify({dataset:data.dataset_hashes,source_sha256:data.source_sha256,model_sha256:data.model_sha256},null,2);
  const importance=data.models.find(m=>m.id==='forest').importance.slice(0,8);
  $('importance').innerHTML=importance.map(r=>`<div class="bar"><span>${r.feature}</span><div class="track"><i style="width:${r.value/importance[0].value*100}%"></i></div><span>${pct(r.value)}</span></div>`).join('');
  function render(){
    const model=data.models.find(m=>m.id===$('model').value);
    const find=m=>m.rows.find(r=>r.split===$('split').value&&r.scenario===$('scenario').value);
    const row=find(model);
    $('metrics').innerHTML=[['Precision',pct(row.precision)],['Recall',pct(row.recall)],['F1',pct(row.f1)],['Average Precision',pct(row.ap)]].map(([label,value])=>`<div class="metric"><span>${label}</span><strong>${value}</strong></div>`).join('');
    $('counts').textContent=`${num(row.n)} mẫu · ${num(row.positives)} nhãn dương · ngưỡng ${model.threshold.toFixed(2)}`;
    $('metric-note').hidden=row.positives!==0;
    $('matrix').innerHTML=[['Đúng · không va chạm',row.tn],['Báo nhầm',row.fp],['Bỏ sót',row.fn],['Đúng · có va chạm',row.tp]].map(([label,n])=>`<div>${label}<b>${num(n)}</b></div>`).join('');
    $('comparison').innerHTML=data.models.map(m=>{const r=find(m);return `<tr><td>${names[m.id]}</td><td>${pct(r.precision)}</td><td>${pct(r.recall)}</td><td>${pct(r.f1)}</td><td>${pct(r.ap)}</td></tr>`;}).join('');
    plot($('pr'),[{points:model.pr.map(p=>[p.recall,p.precision]),color:'#8bd4c3'}],600,1,'Recall');
    const e=model.events;
    $('events').textContent=`Toàn bộ kịch bản: phát hiện ${e.detected} lượt va chạm, bỏ sót ${e.missed}. Cảnh báo trước trung bình ${e.mean_lead_s==null?'—':e.mean_lead_s.toFixed(2)+' giây'}. Có cảnh báo ở ${e.false_alarm_episodes}/${e.safe_episodes} lượt an toàn.`;
    const trace=data.traces[Number($('trace').value)];
    plot($('timeline'),[{points:trace.points.map(p=>[p.t,p.label]),color:'#a9babb',dash:true},{points:trace.points.map(p=>[p.t,p[model.id]]),color:'#8bd4c3'},{points:[[0,model.threshold],[trace.points.at(-1).t,model.threshold]],color:'#f5c76b',dash:true}],1000,trace.points.at(-1).t||1,'Thời gian (s)');
    $('trace-caption').textContent=`${trace.episode} · xanh: điểm nguy cơ ${names[model.id]} · xám nét đứt: nhãn thực tế · vàng: ngưỡng cảnh báo. Chỉ hiển thị cửa sổ đủ nhãn, không phải điều khiển trực tiếp.`;
  }
  ['model','split','scenario','trace'].forEach(id=>$(id).addEventListener('change',render));
  render();$('report').hidden=false;
}
start().catch(error=>{$('status').textContent=`Không tải được báo cáo (${error.message}). Chạy huấn luyện rồi tải lại trang. Kiểm tra hướng dẫn trong README.`;});
