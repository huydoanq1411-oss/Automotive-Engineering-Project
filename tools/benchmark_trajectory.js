const fs=require('node:fs');
const path=require('node:path');
const {sha256,verifyDataset,readEpisodes}=require('./dataset/reader');
const {windows,score}=require('./dataset/trajectory');
async function benchmark(dir, out) {
  if(fs.existsSync(out)) throw new Error('Output exists; choose a new report path');
  const manifest=await verifyDataset(dir), sampleDt=manifest.simulation_dt_s*manifest.sample_every_steps;
  const groups=new Map(), coverage=new Map(); let episodes=0;
  for await(const episode of readEpisodes(dir)) {
    episodes++;
    for(const horizon of [0.5,1]) for(const window of windows(episode,horizon,sampleDt,0.5)) {
      const {split,scenario,mode}=episode.metadata;
      const key=JSON.stringify([split,scenario,mode,horizon]);
      if(!coverage.has(key)) coverage.set(key,{split,scenario,mode,horizon_s:horizon,candidates:0,evaluated:0,skipped:0});
      const count=coverage.get(key); count.candidates++;
      if(window.skipped) {count.skipped++;continue;} count.evaluated++;
      for(const model of ['stationary','constant_velocity']) {
        const groupKey=JSON.stringify([split,scenario,mode,horizon,model]);
        if(!groups.has(groupKey)) groups.set(groupKey,{split,scenario,mode,horizon_s:horizon,model,windows:0,ade_sum:0,fde_sum:0});
        const group=groups.get(groupKey), result=score(window.actor,window.future,model);
        group.windows++; group.ade_sum+=result.ade_m; group.fde_sum+=result.fde_m;
      }
    }
  }
  const rows=[...groups.values()].map(({ade_sum,fde_sum,...r})=>({...r,ade_m:ade_sum/r.windows,fde_m:fde_sum/r.windows}));
  const summaries=[];
  for(const split of ['train','validation','test']) for(const horizon of [0.5,1]) for(const model of ['stationary','constant_velocity']) {
    const selected=rows.filter(r=>r.split===split&&r.horizon_s===horizon&&r.model===model), n=selected.reduce((a,r)=>a+r.windows,0);
    summaries.push({split,horizon_s:horizon,model,windows:n,ade_m:n?selected.reduce((a,r)=>a+r.ade_m*r.windows,0)/n:null,fde_m:n?selected.reduce((a,r)=>a+r.fde_m*r.windows,0)/n:null});
  }
  if(episodes!==manifest.episodes) throw new Error('Episode count mismatch');
  const report={task:'motorcycle trajectory forecasting',dataset:manifest.dataset,version:manifest.version,episodes,
    source_hashes:{manifest:await sha256(path.join(dir,'manifest.json')),trajectories:manifest.files['trajectories.jsonl'],episodes:manifest.files['episodes.csv'],runner:await sha256(__filename),reader:await sha256(require.resolve('./dataset/reader')),metrics:await sha256(require.resolve('./dataset/trajectory'))},
    protocol:{horizons_s:[0.5,1],origin_stride_s:0.5,sample_dt_s:sampleDt,actors:'moto only; all controller modes, reported separately',inputs:'origin x,y,vx,vy only; no future labels, alerts or terminal metadata',training:'none; fixed physics baselines, no tuning on test',metrics:'Euclidean errors in metres; ADE mean over future samples; FDE at horizon; micro mean over actor-windows',censoring:'Skip missing/irregular future, no extrapolation or windows crossing episode boundaries',limitations:'Overlapping windows are correlated; long episodes/multi-actor scenarios weigh more; collision termination induces survivorship bias; synthetic ground truth, no real-world claim'},
    summaries,coverage:[...coverage.values()],rows};
  fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.table(summaries); console.log(`Report: ${out}`);
  return report;
}
if(require.main===module) benchmark(path.resolve(process.argv[2]||'datasets/v1'),path.resolve(process.argv[3]||'docs/reports/trajectory-benchmark.json')).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={benchmark};
