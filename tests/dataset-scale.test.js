const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {verifyDataset}=require('../tools/dataset/reader');
test('scale worker measures a fresh export and verifies its retained artifacts',async()=>{
  const root=fs.mkdtempSync(path.resolve(__dirname,'../.scale-test-'));
  try{
    const out=path.join(root,'data');
    const child=spawnSync(process.execPath,[path.resolve(__dirname,'../tools/benchmark_dataset_scale.js'),'--worker',out,'2'],{encoding:'utf8',windowsHide:true});
    assert.equal(child.status,0,child.stderr);
    const row=JSON.parse(child.stdout),manifest=await verifyDataset(out);
    assert.equal(row.episodes,42);assert.equal(row.frames,manifest.frames);assert.equal(row.integrity,'passed');
    assert.ok(row.generation_s>0);assert.ok(row.peak_process_rss_mib>0);
    assert.equal(row.bytes,['episodes.csv','trajectories.jsonl','manifest.json'].reduce((sum,f)=>sum+fs.statSync(path.join(out,f)).size,0));
    assert.deepEqual(row.files,manifest.files);assert.ok(fs.existsSync(path.join(out,'performance.json')));
  }finally{assert.ok(root.startsWith(path.resolve(__dirname,'..')+path.sep));fs.rmSync(root,{recursive:true,force:true});}
});
