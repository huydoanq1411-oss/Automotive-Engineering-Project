const EPS = 1e-6;
function predict(actor, dt, model) {
  if (!['constant_velocity','stationary'].includes(model)) throw new Error('Unknown baseline');
  return { x:actor.x_m + (model === 'constant_velocity' ? actor.vx_mps * dt : 0), y:actor.y_m + (model === 'constant_velocity' ? actor.vy_mps * dt : 0) };
}
function score(actor, future, model) {
  if (!future.length) throw new Error('Empty target');
  const errors = future.map(({dt, actor:truth}) => { const p=predict(actor,dt,model); return Math.hypot(p.x-truth.x_m,p.y-truth.y_m); });
  return {ade_m:errors.reduce((a,b)=>a+b,0)/errors.length, fde_m:errors.at(-1)};
}
function* windows(episode, horizon, sampleDt = 0.1, stride = 0.5) {
  if (![horizon,sampleDt,stride].every(v=>Number.isFinite(v)&&v>0) || Math.abs(horizon/sampleDt-Math.round(horizon/sampleDt))>EPS) throw new Error('Horizon must be a positive multiple of sampleDt');
  let nextOrigin = episode.frames[0]?.t_s || 0;
  for (let i=0;i<episode.frames.length;i++) {
    const origin=episode.frames[i];
    if (origin.t_s+EPS<nextOrigin) continue;
    nextOrigin=origin.t_s+stride;
    const steps=Math.round(horizon/sampleDt);
    for (const actor of origin.actors.filter(a=>a.type==='moto')) {
      const future=[];
      let reason=null;
      for(let k=1;k<=steps;k++) {
        const frame=episode.frames[i+k];
        if(!frame || Math.abs(frame.t_s-origin.t_s-k*sampleDt)>EPS) { reason='incomplete_or_irregular_future'; break; }
        const target=frame.actors.find(a=>a.actor_id===actor.actor_id);
        if(!target) { reason='missing_actor'; break; }
        future.push({dt:frame.t_s-origin.t_s,actor:target});
      }
      yield {origin_t_s:origin.t_s, actor, future:reason?[]:future, skipped:reason};
    }
  }
}
module.exports={predict,score,windows};
