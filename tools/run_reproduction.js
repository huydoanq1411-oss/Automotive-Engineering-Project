const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawn}=require('node:child_process');
const {sha256}=require('./dataset/reader');
function compareValues(expected,actual,tolerance=1e-9,where='$'){
  if(typeof expected==='number'&&typeof actual==='number'){
    if(!Number.isFinite(actual)||Math.abs(expected-actual)>tolerance*Math.max(1,Math.abs(expected)))throw new Error(`Numeric difference: ${where}`);return;
  }
  if(expected===null||typeof expected!=='object'){if(expected!==actual)throw new Error(`Difference: ${where}`);return;}
  if(!actual||typeof actual!=='object'||Array.isArray(expected)!==Array.isArray(actual))throw new Error(`Type difference: ${where}`);
  const keys=Object.keys(expected);if(keys.length!==Object.keys(actual).length)throw new Error(`Shape difference: ${where}`);
  for(const key of keys){if(!Object.hasOwn(actual,key))throw new Error(`Missing ${where}.${key}`);compareValues(expected[key],actual[key],tolerance,`${where}.${key}`);}
}
async function verifyInventory(root){
  const file=path.join(root,'review-inventory.json');
  if(!fs.existsSync(file))return {status:'not_present_in_workspace',note:'Working-tree dry run; packaged run must contain inventory'};
  const inventory=JSON.parse(fs.readFileSync(file,'utf8'));
  for(const [name,digest]of Object.entries(inventory.files)){
    const target=path.resolve(root,name);if(!target.startsWith(root+path.sep))throw new Error('Inventory path escaped package');
    if(await sha256(target)!==digest)throw new Error(`Inventory mismatch: ${name}`);
  }
  return {status:'passed',files:Object.keys(inventory.files).length,sha256:await sha256(file)};
}
async function execute(root,out,name,args){
  const log=path.join(out,`${name}.log`),fd=fs.openSync(log,'wx'),start=Date.now();
  const result=await new Promise(resolve=>{
    const child=spawn(process.execPath,args,{cwd:root,stdio:['ignore',fd,fd],windowsHide:true});let settled=false;
    child.on('error',e=>{if(!settled){settled=true;resolve({exit_code:null,error:e.message});}});
    child.on('close',code=>{if(!settled){settled=true;resolve({exit_code:code});}});
  });fs.closeSync(fd);
  return {name,args,...result,duration_s:(Date.now()-start)/1000,log:path.basename(log),log_sha256:await sha256(log)};
}
async function reproduce(out){
  const root=path.resolve(__dirname,'..');out=path.resolve(out);
  if(fs.existsSync(out))throw new Error('Result directory exists; choose a new path');
  const inventory=await verifyInventory(root);fs.mkdirSync(out,{recursive:true});
  const jobs=[
    ['tests',['--test',...['sim','method-comparison','dataset','dataset-quality','dataset-scale','trajectory','reproduction'].map(n=>`tests/${n}.test.js`)]],
    ['regression',['tools/regression_test.js']],
    ['quality',['tools/assess_dataset_quality.js','datasets/v1',path.join(out,'quality.json')]],
    ['trajectory',['tools/benchmark_trajectory.js','datasets/v1',path.join(out,'trajectory.json')]],
    ['holdout',['tools/validate_holdout.js',path.join(out,'holdout.json')]],
    ['methods',['tools/compare_methods.js',path.join(out,'methods.json')]]];
  const steps=[];
  for(const [name,args]of jobs){console.log(`Running ${name}...`);steps.push(await execute(root,out,name,args));}
  const comparisons=[];
  const definitions=[['quality','dataset-quality.json',['status','counts','integrity','distributions','measurements','groups','duplicates','coverage']],
    ['trajectory','trajectory-benchmark.json',['protocol','episodes','summaries','coverage','rows']],
    ['holdout','holdout-results.json',['seeds','options','config','rows','paired','limits']],
    ['methods','method-comparison.json',['protocol','config','reference_config','total_runs','paired_initial_state_checks','rows','comparisons','records','limits']]];
  for(const [name,reference,fields]of definitions){
    try{
      const expected=JSON.parse(fs.readFileSync(path.join(root,'docs/reports',reference),'utf8'));
      const actual=JSON.parse(fs.readFileSync(path.join(out,`${name}.json`),'utf8'));
      for(const field of fields)compareValues(expected[field],actual[field],1e-9,field);
      comparisons.push({name,status:'matched',fields,numeric_relative_tolerance:1e-9,reference_sha256:await sha256(path.join(root,'docs/reports',reference)),actual_sha256:await sha256(path.join(out,`${name}.json`))});
    }catch(e){comparisons.push({name,status:'different_or_missing',error:e.message});}
  }
  const inventoryAfter=await verifyInventory(root);
  const report={machine_status:steps.every(s=>s.exit_code===0)&&comparisons.every(c=>c.status==='matched')?'passed':'failed',
    identity_status:'not_verified_external; human reviewer confirmation required',started_for:'reproduction only, not legal release approval',
    completed_at:new Date().toISOString(),environment:{node:process.version,platform:process.platform,arch:process.arch,logical_cpus:os.cpus().length,system_memory_gib:os.totalmem()/2**30},
    inventory,inventory_after:inventoryAfter,runner_sha256:await sha256(__filename),steps,comparisons,
    notes:['Working-tree execution is an internal dry run, not third-party evidence.','Report source hashes can differ from historical references; matching compares declared semantic fields, never rewrites historical provenance.','Metadata and reference hashes are preserved separately; numeric match does not prove external independence.','Python auditor is an optional separate step in the reviewer guide.']};
  fs.writeFileSync(path.join(out,'run.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(`Machine result: ${report.machine_status}; human confirmation is still required.`);return report;
}
if(require.main===module)reproduce(process.argv[2]||'.local-artifacts/reproduction').then(r=>{if(r.machine_status!=='passed')process.exitCode=1;}).catch(e=>{console.error(e.stack);process.exitCode=1;});
module.exports={compareValues,verifyInventory,reproduce};
