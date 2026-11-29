const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {quality,stats,add,finish,duplicateSummary}=require('../tools/assess_dataset_quality');
function fixture(dir,{duplicate=false,missing=false}={}){
  const header='episode_id,scenario,mode,seed,split,duration_s,collision,min_ttc_s,fcw_s,aeb_s\n',csv=[],frames=[];
  for(let seed=1;seed<=10;seed++){
    const split=seed%10<7?'train':seed%10<9?'validation':'test',id=`case-${seed}-off`,x=duplicate?0:seed;
    csv.push(`${id},case,off,${seed},${split},0.1,0,,${missing?'':'0'},0`);
    for(const t_s of [0,0.1])frames.push({episode_id:id,split,t_s,collision:false,fcw:false,aeb_level:0,bsw:[false,false],ttc_s:null,
      actors:[{actor_id:'ego',type:'car',x_m:x,y_m:t_s,vx_mps:0,vy_mps:1,acceleration_longitudinal_mps2:0,width_m:1,length_m:1},
        {actor_id:'other',type:'moto',x_m:x+3,y_m:t_s,vx_mps:0,vy_mps:1,acceleration_longitudinal_mps2:0,width_m:1,length_m:1}]});
  }
  fs.writeFileSync(path.join(dir,'episodes.csv'),header+csv.join('\n')+'\n');
  fs.writeFileSync(path.join(dir,'trajectories.jsonl'),frames.map(f=>JSON.stringify(f)).join('\n')+'\n');
  const files=Object.fromEntries(['episodes.csv','trajectories.jsonl'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,name))).digest('hex')]));
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({dataset:'fixture',version:'1',episodes:10,frames:20,seeds:{first:1,last:10},scenarios:['case'],modes:['off'],simulation_dt_s:0.1,sample_every_steps:1,options:{},files}));
}
async function withFixture(options,check){
  const dir=fs.mkdtempSync(path.resolve(__dirname,'../.quality-test-'));
  try{fixture(dir,options);await check(await quality(dir,path.join(dir,'quality.json')));}
  finally{assert.ok(dir.startsWith(path.resolve(__dirname,'..')+path.sep));fs.rmSync(dir,{recursive:true,force:true});}
}
test('quality statistics distinguish absent data and expected TTC null sentinel',async()=>{
  const s=stats();assert.equal(finish(s).mean,null);add(s,2);add(s,6);assert.deepEqual(finish(s),{count:2,min:2,max:6,mean:4});
  await withFixture({},r=>{assert.equal(r.status,'passed');assert.equal(r.counts.frames,20);assert.deepEqual(r.distributions.split,{train:7,validation:2,test:1});assert.equal(r.integrity.ttc_null_expected_sentinel,20);assert.equal(r.duplicates.initial_states.unique_signatures,10);});
});
test('quality detects cross-split state duplication even though metadata seeds differ',async()=>{
  await withFixture({duplicate:true},r=>{assert.equal(r.status,'failed');assert.equal(r.duplicates.initial_states.cross_split_groups,1);assert.ok(r.integrity.schema_or_consistency_issues.exact_state_or_trajectory_duplicate_across_splits);});
});
test('quality flags missing required numeric fields instead of converting blank to zero',async()=>{
  await withFixture({missing:true},r=>{assert.equal(r.status,'failed');assert.equal(r.integrity.schema_or_consistency_issues.invalid_activation_duration,10);});
});
