const test=require('node:test');
const assert=require('node:assert/strict');
const {build,step,runHeadless,adas,rng,CFG}=require('../src/adas/sim');
const {ttc1d,ttc2d,blindSpot,makeController}=require('../tools/methods/ttc-reference');
const {run,paired}=require('../tools/compare_methods');
const car=(x,y,v,vx=0)=>({type:'car',x,y,v,vx,w:2,l:4});
test('reference TTC matches hand calculations and handles separating/tangent paths',()=>{
  const e=car(0,0,10),o=car(0,20,5);
  assert.equal(ttc1d(e,o),3.2);assert.equal(ttc2d(e,o),3.2);
  assert.equal(ttc1d(e,car(0,20,15)),Infinity);
  assert.equal(ttc2d(e,car(0,20,15)),Infinity);
  assert.ok(Math.abs(ttc2d(e,car(0,20,-5))-16/15)<1e-12);
  assert.equal(ttc2d(e,car(2.1,3,10)),Infinity);
  assert.equal(ttc2d(e,car(0,40,5)),Infinity);
});
test('2D reference detects lateral entry that current-corridor 1D TTC excludes',()=>{
  const e=car(0,0,10),o=car(4,3,10,-1);
  assert.equal(ttc1d(e,o),Infinity);assert.ok(Math.abs(ttc2d(e,o)-1.9)<1e-12);
});
test('reference policies share BSW with vn and threshold DRAC with common brake wrapper',()=>{
  const s=build('blind',20001);assert.deepEqual(blindSpot(s.ego,s.others),adas(s,'vn').bsw);
  const state=build('lead_brake',1);state.ego=Object.assign(car(0,0,10),{a:0,xT:0});state.others=[Object.assign(car(0,8,0),{conf:1,a:0})];
  const before=JSON.stringify(CFG);const out=makeController('ttc1d_drac')(state);
  assert.equal(out.aeb,2);assert.equal(out.areq,12.5);assert.equal(JSON.stringify(CFG),before);
});
test('comparison runner reproduces native off/base/vn, including delayed noisy sensing',()=>{
  const names=['lead_brake','cutin','weave','passby','blind','squeeze','oncoming_edge'];
  const metrics=s=>[s.t,s.collisions,s.fcwTime,s.aebTime,s.ego.x,s.ego.y,s.blocked];
  for(const name of names)for(const mode of ['off','base','vn'])for(const opts of [{},{sensorDelay:0.2,sensorNoise:0.15}]){
    assert.deepEqual(metrics(run(name,mode,20001,opts)),metrics(runHeadless(name,mode,20001,opts)));
  }
  const signatures=['off','base','vn','ttc1d_drac','ttc2d_drac'].map(m=>run('cutin',m,20001,{}).initial_sha256);
  assert.equal(new Set(signatures).size,1);
});
test('paired statistics preserve signs and matched collision counts',()=>{
  const a=[{collision:1},{collision:1}],b=[{collision:0},{collision:0}];
  const positive=paired(a,b,rng(1),100);assert.equal(positive.collision_reduction_vs_vn,1);assert.deepEqual(positive.bootstrap_95,[1,1]);
  const negative=paired(b,a,rng(1),100);assert.equal(negative.collision_reduction_vs_vn,-1);assert.equal(negative.vn_only_collision,2);
});
