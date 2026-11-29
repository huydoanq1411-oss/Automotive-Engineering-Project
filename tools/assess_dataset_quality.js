const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {verifyDataset,readEpisodes,sha256}=require('./dataset/reader');
function stats(){return {count:0,min:Infinity,max:-Infinity,sum:0};}
function add(s,v){s.count++;s.min=Math.min(s.min,v);s.max=Math.max(s.max,v);s.sum+=v;}
function finish(s){return {count:s.count,min:s.count?s.min:null,max:s.count?s.max:null,mean:s.count?s.sum/s.count:null};}
function register(map,key,meta){
  if(!map.has(key))map.set(key,{episodes:0,seeds:new Set(),splits:new Set(),examples:[]});
  const group=map.get(key);group.episodes++;group.seeds.add(meta.seed);group.splits.add(meta.split);if(group.examples.length<3)group.examples.push(meta.episode_id);
}
function duplicateSummary(map){
  const groups=[...map.values()], repeated=groups.filter(g=>g.episodes>1), crossSeed=repeated.filter(g=>g.seeds.size>1), crossSplit=repeated.filter(g=>g.splits.size>1);
  return {unique_signatures:groups.length,repeated_groups:repeated.length,duplicate_episodes_beyond_first:repeated.reduce((s,g)=>s+g.episodes-1,0),
    repeated_groups_across_distinct_seeds:crossSeed.length,cross_split_groups:crossSplit.length,
    cross_split_examples:crossSplit.slice(0,5).map(g=>({episodes:g.episodes,seeds:[...g.seeds],splits:[...g.splits],examples:g.examples}))};
}
async function quality(dir,out){
  if(fs.existsSync(out))throw new Error('Report exists; choose a new output path');
  const manifest=await verifyDataset(dir), dt=manifest.simulation_dt_s*manifest.sample_every_steps;
  const distributions={split:{},scenario:{},mode:{},actor_type_frames:{},initial_actor_count:{},speed_2d_kmh_bins:{}};
  const measurements=Object.fromEntries(['episode_duration_s','initial_ego_speed_kmh','initial_moto_speed_kmh','actor_x_m','actor_y_m','actor_vx_mps','actor_vy_mps','actor_speed_2d_kmh'].map(k=>[k,stats()]));
  const byGroup=new Map(), initial=new Map(), trajectories=new Map(), uniqueTuples=new Set();
  const issues={}, examples=[];let episodes=0,frames=0,actorFrames=0,collisionEpisodes=0,ttcNull=0,minTtcBlank=0,shortTail=0;
  const issue=(code,context)=>{issues[code]=(issues[code]||0)+1;if(examples.length<10)examples.push({code,...context});};
  const increment=(obj,key)=>obj[key]=(obj[key]||0)+1;
  for await(const e of readEpisodes(dir)){
    episodes++;const m=e.metadata,first=e.frames[0],last=e.frames.at(-1),context={episode_id:m.episode_id};
    for(const key of ['split','scenario','mode'])increment(distributions[key],m[key]);
    const tuple=JSON.stringify([m.scenario,m.seed,m.mode]);if(uniqueTuples.has(tuple))issue('duplicate_scenario_seed_mode',context);uniqueTuples.add(tuple);
    if(!manifest.scenarios.includes(m.scenario)||!manifest.modes.includes(m.mode)||m.seed<manifest.seeds.first||m.seed>manifest.seeds.last)issue('metadata_outside_manifest',context);
    if(first.t_s!==0)issue('nonzero_start',context);
    const duration=Number(m.duration_s);if(m.duration_s===''||m.duration_s===undefined||!Number.isFinite(duration)||duration<0)issue('invalid_duration',context);else add(measurements.episode_duration_s,duration);
    if(Math.abs(last.t_s-duration)>1e-8)issue('terminal_time_mismatch',context);
    if(!['0','1'].includes(m.collision)||last.collision!==(m.collision==='1'))issue('terminal_collision_mismatch',context);
    const collision=Number(m.collision==='1');collisionEpisodes+=collision;
    for(const key of ['fcw_s','aeb_s'])if(m[key]===''||m[key]===undefined||!Number.isFinite(Number(m[key]))||Number(m[key])<0||Number(m[key])>duration+1e-8)issue('invalid_activation_duration',{...context,field:key});
    if(m.min_ttc_s==='')minTtcBlank++;else if(!Number.isFinite(Number(m.min_ttc_s))||Number(m.min_ttc_s)<0)issue('invalid_min_ttc',context);
    const groupKey=JSON.stringify([m.split,m.scenario,m.mode]);if(!byGroup.has(groupKey))byGroup.set(groupKey,{split:m.split,scenario:m.scenario,mode:m.mode,episodes:0,collisions:0,fcw_s:0,aeb_s:0});
    const group=byGroup.get(groupKey);group.episodes++;group.collisions+=collision;group.fcw_s+=Number(m.fcw_s);group.aeb_s+=Number(m.aeb_s);
    const canonical=frame=>frame.actors.map(a=>[a.actor_id,a.type,a.x_m,a.y_m,a.vx_mps,a.vy_mps,a.width_m,a.length_m]);
    register(initial,crypto.createHash('sha256').update(JSON.stringify([m.scenario,canonical(first)])).digest('hex'),m);
    increment(distributions.initial_actor_count,String(first.actors.length));
    for(const a of first.actors){if(a.actor_id==='ego')add(measurements.initial_ego_speed_kmh,Math.hypot(a.vx_mps,a.vy_mps)*3.6);if(a.type==='moto')add(measurements.initial_moto_speed_kmh,Math.hypot(a.vx_mps,a.vy_mps)*3.6);}
    const trajectoryHash=crypto.createHash('sha256').update(m.scenario+'\n'),ids=first.actors.map(a=>a.actor_id).join('|');
    for(let i=0;i<e.frames.length;i++){
      const f=e.frames[i];frames++;actorFrames+=f.actors.length;
      trajectoryHash.update(JSON.stringify([f.t_s,canonical(f)])+'\n');
      if(f.actors.map(a=>a.actor_id).join('|')!==ids)issue('actor_identity_changed',context);
      if(i>0){const delta=f.t_s-e.frames[i-1].t_s;if(i===e.frames.length-1&&delta<dt-1e-6)shortTail++;else if(Math.abs(delta-dt)>1e-6)issue('irregular_sampling',context);}
      if(i<e.frames.length-1&&f.collision)issue('frames_after_collision',context);
      for(const field of ['collision','fcw'])if(typeof f[field]!=='boolean')issue('missing_or_invalid_boolean',{...context,field});
      if(![0,1,2].includes(f.aeb_level))issue('invalid_aeb',context);
      if(!Array.isArray(f.bsw)||f.bsw.length!==2||f.bsw.some(x=>typeof x!=='boolean'))issue('invalid_bsw',context);
      if(f.ttc_s===null)ttcNull++;else if(!Number.isFinite(f.ttc_s)||f.ttc_s<0)issue('invalid_ttc',context);
      for(const a of f.actors){
        increment(distributions.actor_type_frames,a.type); if(!['car','moto'].includes(a.type))issue('unknown_actor_type',context);
        for(const field of ['acceleration_longitudinal_mps2','width_m','length_m'])if(!Number.isFinite(a[field]))issue('missing_or_nonfinite_actor_field',{...context,field});
        if(a.width_m<=0||a.length_m<=0)issue('invalid_actor_dimensions',context);
        for(const [field,target]of [['x_m','actor_x_m'],['y_m','actor_y_m'],['vx_mps','actor_vx_mps'],['vy_mps','actor_vy_mps']])add(measurements[target],a[field]);
        const speed=Math.hypot(a.vx_mps,a.vy_mps)*3.6;add(measurements.actor_speed_2d_kmh,speed);
        const bin=speed===0?'0':speed<10?'(0,10)':speed<30?'[10,30)':speed<50?'[30,50)':speed<70?'[50,70)':'[70,+inf)';increment(distributions.speed_2d_kmh_bins,bin);
      }
      const ego=f.actors.find(a=>a.actor_id==='ego');if(!ego)issue('missing_ego',context);
      else {const overlap=f.actors.some(a=>a!==ego&&Math.abs(a.x_m-ego.x_m)<(a.width_m+ego.width_m)/2&&Math.abs(a.y_m-ego.y_m)<(a.length_m+ego.length_m)/2);if(overlap!==f.collision)issue('geometry_collision_disagrees',context);}
    }
    register(trajectories,trajectoryHash.digest('hex'),m);
  }
  if(episodes!==manifest.episodes||frames!==manifest.frames)issue('manifest_count_mismatch',{});
  const expected=(manifest.seeds.last-manifest.seeds.first+1)*manifest.scenarios.length*manifest.modes.length;if(uniqueTuples.size!==expected)issue('incomplete_factorial_grid',{});
  const initialSummary=duplicateSummary(initial),trajectorySummary=duplicateSummary(trajectories);
  const warnings=[];
  if(initialSummary.cross_split_groups||trajectorySummary.cross_split_groups)issue('exact_state_or_trajectory_duplicate_across_splits',{});
  if(initialSummary.cross_split_groups||trajectorySummary.cross_split_groups)warnings.push('Exact signature duplicates across splits detected; inspect examples before ML use.');
  warnings.push('Repeated initial states across controller modes are expected paired experiments, not independent samples.');
  warnings.push('Single fixed ego starting speed and 7 scenario families; seed growth alone does not add unseen behavior families.');
  warnings.push('Actor-frame summaries weight long episodes and many-actor scenarios more; termination at collisions truncates future labels.');
  const report={status:Object.keys(issues).length?'failed':'passed',dataset:manifest.dataset,version:manifest.version,source_hashes:{manifest:await sha256(path.join(dir,'manifest.json')),files:manifest.files,quality_runner:await sha256(__filename),reader:await sha256(require.resolve('./dataset/reader'))},
    counts:{episodes,frames,actor_frames:actorFrames,collision_episodes:collisionEpisodes,no_collision_episodes:episodes-collisionEpisodes,expected_scenario_seed_mode_combinations:expected},
    integrity:{file_hashes:'passed',schema_or_consistency_issues:issues,issue_examples:examples,ttc_null_expected_sentinel:ttcNull,min_ttc_blank_expected_sentinel:minTtcBlank,short_final_sampling_intervals_expected:shortTail},
    distributions,measurements:Object.fromEntries(Object.entries(measurements).map(([k,v])=>[k,finish(v)])),
    groups:[...byGroup.values()].map(g=>({...g,collision_rate:g.collisions/g.episodes,fcw_mean_s:g.fcw_s/g.episodes,aeb_mean_s:g.aeb_s/g.episodes})),
    duplicates:{definition:'SHA-256 of numeric actor states in stable order, scoped to scenario; initial signature ignores mode/split/seed, trajectory signature includes times and actor states but excludes alerts. Exact duplicates only, not near-duplicates.',initial_states:initialSummary,physical_trajectories:trajectorySummary},
    coverage:{scenario_families:manifest.scenarios,controller_modes:manifest.modes,options:manifest.options,missing_domains:['pedestrians','weather variation','real sensor observations','real-world geographic calibration','unseen scenario families'],cross_split_seed_rule:'seed mod 10; checked by reader'},warnings,
    limits:'Technical integrity/diversity description, not certification of real-world realism, novelty, release rights or external validation.'};
  fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({status:report.status,counts:report.counts,issues,duplicates:report.duplicates,measurements:report.measurements},null,2));return report;
}
if(require.main===module)quality(path.resolve(process.argv[2]||'datasets/v1'),path.resolve(process.argv[3]||'docs/reports/dataset-quality.json')).then(r=>{if(r.status!=='passed')process.exitCode=1;}).catch(e=>{console.error(e.stack);process.exitCode=1;});
module.exports={quality,stats,add,finish,duplicateSummary};
