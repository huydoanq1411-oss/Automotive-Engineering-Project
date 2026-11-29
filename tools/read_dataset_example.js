const path=require('node:path');
const {verifyDataset,readEpisodes}=require('./dataset/reader');
const {windows,predict}=require('./dataset/trajectory');
(async()=>{
  const dir=path.resolve(process.argv[2]||'datasets/v1'), id=process.argv[3]||'cutin-9-off';
  const manifest=await verifyDataset(dir);
  for await(const episode of readEpisodes(dir)) {
    if(episode.metadata.episode_id!==id) continue;
    const sample=[...windows(episode,1,manifest.simulation_dt_s*manifest.sample_every_steps)].find(w=>!w.skipped);
    if(!sample) throw new Error('No complete 1s motorcycle window');
    console.log(JSON.stringify({episode:episode.metadata,origin_t_s:sample.origin_t_s,
      input:{actor_id:sample.actor.actor_id,x_m:sample.actor.x_m,y_m:sample.actor.y_m,vx_mps:sample.actor.vx_mps,vy_mps:sample.actor.vy_mps},
      target_future:sample.future.map(({dt,actor})=>({dt_s:dt,x_m:actor.x_m,y_m:actor.y_m})),
      prediction_constant_velocity:sample.future.map(({dt})=>({dt_s:dt,...predict(sample.actor,dt,'constant_velocity')}))},null,2));
    return;
  }
  throw new Error(`Episode not found: ${id}`);
})().catch(e=>{console.error(e.message);process.exitCode=1;});
