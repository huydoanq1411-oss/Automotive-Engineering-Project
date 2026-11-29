const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/city/city-core');
function run(kind,mode){
  const w=C.createWorld();C.setADASMode(w,mode);C.adasScenario(w,kind);
  let fcw=false,aeb=false,blind=false,blocked=false;
  for(let i=0;i<360;i++){C.step(w);fcw||=w.adas.fcw;aeb||=w.adas.aeb>0;blind||=w.adas.blindLeft||w.adas.blindRight;blocked||=w.laneChangeBlocked;}
  return {w,fcw,aeb,blind,blocked};
}
test('ADAS off suppresses warnings and automatic braking, and switching on restores sensing',()=>{
  const off=run('lead_brake','off'),on=run('lead_brake','vn');
  assert.equal(off.fcw||off.aeb||off.blind,false);assert.ok(off.w.collisionCount>0);
  assert.ok(on.fcw&&on.aeb);assert.equal(on.w.collisionCount,0);
  C.setADASMode(off.w,'vn');assert.equal(off.w.adasMode,'vn');
  assert.equal(C.setADASMode(off.w,'invalid'),false);
});
test('Baseline ignores motorcycles while VN predicts cut-in and weaving hazards',()=>{
  for(const kind of ['cutin','weave']){
    assert.equal(run(kind,'base').fcw,false);
    const vn=run(kind,'vn');assert.ok(vn.fcw&&vn.aeb);assert.equal(vn.w.collisionCount,0);
  }
});
test('Adjacent motorcycle does not trigger a false FCW or AEB',()=>{
  const r=run('passby','vn');assert.equal(r.fcw||r.aeb,false);assert.equal(r.w.collisionCount,0);
});
test('BSW blocks a lane change toward an occupied blind spot',()=>{
  assert.ok(run('blind','vn').blocked);assert.equal(run('blind','off').blocked,false);
});
test('Squeezing and oncoming motorcycles activate assistance',()=>{
  assert.ok(run('squeeze','vn').aeb);const r=run('oncoming_edge','vn');assert.ok(r.fcw&&r.aeb);
});
test('Restarting a scenario preserves ADAS mode and clears the prior collision count',()=>{
  const {w}=run('lead_brake','off');C.adasScenario(w,'cutin');
  assert.equal(w.adasMode,'off');assert.equal(w.collisionCount,0);assert.equal(w.demo.kind,'cutin');
  C.scenario(w,'red');assert.equal(w.demo,null);
});
