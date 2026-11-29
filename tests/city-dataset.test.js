const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {generate,SCENARIOS}=require('../tools/export_city_dataset');

test('City dataset exports the shared episode and actor-frame schema',()=>{
  const out=fs.mkdtempSync(path.join(__dirname,'../.city-dataset-'));
  fs.rmSync(out,{recursive:true});
  try{
    const manifest=generate(out,2,.2,6);
    assert.equal(manifest.episodes,2*SCENARIOS.length);assert.equal(manifest.dataset,'vn-city-adas-synthetic');
    assert.equal(manifest.spawned_incident_episodes,manifest.episodes);
    assert.deepEqual(manifest.scenarios,SCENARIOS.map(name=>`city_${name}`));
    const rows=fs.readFileSync(path.join(out,'episodes.csv'),'utf8').trim().split(/\r?\n/);
    assert.equal(rows.length,1+2*SCENARIOS.length);assert.match(rows[0],/episode_id,scenario,mode,seed,split/);
    const frame=JSON.parse(fs.readFileSync(path.join(out,'trajectories.jsonl'),'utf8').trim().split(/\r?\n/)[0]);
    assert.equal(frame.actors[0].actor_id,'ego');assert.deepEqual(frame.bsw,[false,false]);
    for(const actor of frame.actors)for(const key of ['x_m','y_m','vx_mps','vy_mps','width_m','length_m'])assert.ok(Number.isFinite(actor[key]));
  }finally{fs.rmSync(out,{recursive:true,force:true});}
});
