const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawn}=require('node:child_process');
const {performance}=require('node:perf_hooks');
const {generate}=require('./export_dataset');
const {verifyDataset,sha256}=require('./dataset/reader');
async function worker(out,seeds) {
  const start=performance.now(), cpuStart=process.cpuUsage();
  const manifest=generate(out,seeds,6);
  const generation_s=(performance.now()-start)/1000;
  const verifyStart=performance.now(); await verifyDataset(out);
  const cpu=process.cpuUsage(cpuStart), bytes=['episodes.csv','trajectories.jsonl','manifest.json'].reduce((sum,name)=>sum+fs.statSync(path.join(out,name)).size,0);
  const result={seeds,episodes:manifest.episodes,frames:manifest.frames,bytes,generation_s,verification_s:(performance.now()-verifyStart)/1000,
    cpu_s:(cpu.user+cpu.system)/1e6,peak_process_rss_mib:process.resourceUsage().maxRSS/1024,
    episodes_per_s:manifest.episodes/generation_s,frames_per_s:manifest.frames/generation_s,
    files:manifest.files,manifest_sha256:await sha256(path.join(out,'manifest.json')),integrity:'passed'};
  fs.writeFileSync(path.join(out,'performance.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  process.stdout.write(JSON.stringify(result));
}
function runChild(out,seeds) {
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[__filename,'--worker',out,String(seeds)],{stdio:['ignore','pipe','pipe'],windowsHide:true});
    let stdout='',stderr='';child.stdout.on('data',s=>stdout+=s);child.stderr.on('data',s=>stderr+=s);
    child.on('error',reject);child.on('close',code=>{if(code!==0)return reject(new Error(stderr||`Worker exit ${code}`));try{resolve(JSON.parse(stdout));}catch(e){reject(e);}});
  });
}
async function main() {
  if(process.argv[2]==='--worker') return worker(path.resolve(process.argv[3]),Number(process.argv[4]));
  const out=path.resolve(process.argv[2]||'docs/reports/dataset-scale.json'), folder=path.resolve(process.argv[3]||'.local-artifacts/dataset-scale');
  if(fs.existsSync(out)||fs.existsSync(folder))throw new Error('Output report/folder exists; choose new paths');
  const disk=fs.statfsSync(process.cwd());if(disk.bavail*disk.bsize<4e9)throw new Error('Need at least 4 GB free for retained scale artifacts');
  fs.mkdirSync(folder,{recursive:true});const rows=[];
  for(const seeds of [200,500,1000]) {
    const target=path.join(folder,`seeds-${seeds}`);
    const row=await runChild(target,seeds);row.artifact_dir=path.relative(process.cwd(),target).replaceAll('\\','/');rows.push(row);
    console.log(`${seeds} seeds: ${row.episodes} episodes, ${row.generation_s.toFixed(2)}s, ${(row.bytes/1e6).toFixed(1)} MB, peak RSS ${row.peak_process_rss_mib.toFixed(1)} MiB`);
  }
  const first=rows[0], reference=JSON.parse(fs.readFileSync('datasets/v1/manifest.json','utf8'));
  const report={protocol:{seeds:[200,500,1000],replicates_per_size:1,execution:'fresh child process per size, sequential, no concurrency',sample_every_steps:6,
      timing:'generate() including JSONL/CSV/manifest writes and hashes; integrity reread timed separately',memory:'OS-reported peak RSS of worker through generation + integrity verification, MiB; excludes parent',
      scope:'same 7 scenario families, same modes/options; more seeds increase sample count, not scenario diversity; filesystem cache and other activity uncontrolled'},
    environment:{node:process.version,platform:process.platform,arch:process.arch,cpu_model:os.cpus()[0]?.model,logical_cpus:os.cpus().length,system_memory_gib:os.totalmem()/2**30},
    runner_sha256:await sha256(__filename),exporter_sha256:await sha256(require.resolve('./export_dataset')),simulator_sha256:await sha256(require.resolve('../src/adas/sim')),
    regenerated_200_matches_v1_data:Object.keys(reference.files).every(name=>reference.files[name]===first.files[name]),
    rows:rows.map(row=>({...row,size_vs_200:row.bytes/first.bytes,time_vs_200:row.generation_s/first.generation_s,rss_vs_200:row.peak_process_rss_mib/first.peak_process_rss_mib})),
    limits:['One measurement per size; no confidence interval or production capacity guarantee.','Single machine, sequential generator; no distributed scaling tested.','Complete generated datasets retained in local artifacts; original v1 unchanged.']};
  fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(`Report: ${out}`);
}
if(require.main===module)main().catch(e=>{console.error(e.stack);process.exitCode=1;});
module.exports={worker};
