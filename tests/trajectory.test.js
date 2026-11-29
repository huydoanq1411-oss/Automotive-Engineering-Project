const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {predict,score,windows}=require('../tools/dataset/trajectory');
const {verifyDataset,readEpisodes}=require('../tools/dataset/reader');
const {benchmark}=require('../tools/benchmark_trajectory');
function episode() {
  return {metadata:{episode_id:'case-9-off',seed:9,split:'test',scenario:'case',mode:'off'},
    frames:Array.from({length:11},(_,i)=>({episode_id:'case-9-off',split:'test',t_s:i/10,
      actors:[{actor_id:'m',type:'moto',x_m:i/10,y_m:0,vx_mps:1,vy_mps:0}]}))};
}
test('forecast metrics: Euclidean ADE/FDE agree with hand-calculated errors',()=>{
  const actor={x_m:0,y_m:0,vx_mps:1,vy_mps:2};
  assert.deepEqual(predict(actor,2,'constant_velocity'),{x:2,y:4});
  const targets=[{dt:1,actor:{x_m:1,y_m:2}},{dt:2,actor:{x_m:3,y_m:4}}];
  assert.deepEqual(score(actor,targets,'constant_velocity'),{ade_m:0.5,fde_m:1});
  const stationary=score(actor,targets,'stationary');
  assert.equal(stationary.ade_m,(Math.sqrt(5)+5)/2);assert.equal(stationary.fde_m,5);
  assert.throws(()=>score(actor,[],'stationary'));
});
test('windows: no extrapolation past episode or interpolation across irregular terminal frame',()=>{
  const e=episode();
  const w=[...windows(e,1)];
  assert.equal(w.filter(x=>!x.skipped).length,1);assert.equal(w[0].future.length,10);
  assert.equal(w[1].skipped,'incomplete_or_irregular_future');
  assert.deepEqual(score(w[0].actor,w[0].future,'constant_velocity'),{ade_m:0,fde_m:0});
  e.frames.at(-1).t_s=0.95;
  assert.equal([...windows(e,1)][0].skipped,'incomplete_or_irregular_future');
  assert.throws(()=>[...windows(e,0.55)]);
});
test('windows: actor mismatch is excluded; car-only episodes have no motorcycle samples',()=>{
  const e=episode(); e.frames[5].actors[0].actor_id='different';
  assert.equal([...windows(e,1)][0].skipped,'missing_actor');
  for(const f of e.frames) f.actors[0].type='car';
  assert.equal([...windows(e,1)].length,0);
});
test('reader and benchmark: synthetic ground truth, split validation, checksums and output protection',async()=>{
  const root=fs.mkdtempSync(path.resolve(__dirname,'../.trajectory-test-'));
  try {
    const e=episode();
    fs.writeFileSync(path.join(root,'episodes.csv'),'episode_id,scenario,mode,seed,split\ncase-9-off,case,off,9,test\n');
    fs.writeFileSync(path.join(root,'trajectories.jsonl'),e.frames.map(f=>JSON.stringify(f)).join('\n')+'\n');
    const files=Object.fromEntries(['episodes.csv','trajectories.jsonl'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex')]));
    fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({dataset:'fixture',version:'1',episodes:1,simulation_dt_s:0.1,sample_every_steps:1,files}));
    await verifyDataset(root);
    const loaded=[];for await(const x of readEpisodes(root)) loaded.push(x);
    assert.equal(loaded.length,1);assert.equal(loaded[0].metadata.split,'test');
    const out=path.join(root,'report.json'),r=await benchmark(root,out);
    const result=r.summaries.find(x=>x.split==='test'&&x.horizon_s===1&&x.model==='constant_velocity');
    assert.equal(result.windows,1);assert.equal(result.ade_m,0);assert.equal(result.fde_m,0);
    assert.equal(r.summaries.find(x=>x.split==='train').ade_m,null);
    await assert.rejects(benchmark(root,out),/Output exists/);
    fs.appendFileSync(path.join(root,'episodes.csv'),'tamper');
    await assert.rejects(verifyDataset(root),/hash mismatch/);
    fs.writeFileSync(path.join(root,'episodes.csv'),'episode_id,scenario,mode,seed,split\ncase-9-off,case,off,9,train\n');
    await assert.rejects(async()=>{for await(const x of readEpisodes(root)) void x;},/split mismatch/);
  } finally { assert.ok(root.startsWith(path.resolve(__dirname,'..')+path.sep)); fs.rmSync(root,{recursive:true,force:true}); }
});
