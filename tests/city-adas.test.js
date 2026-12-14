const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../src/city/city-adas');
const C=require('../src/city/city-core');
function fixture(){
  return {limit:7,ego:{x:0,z:0,dx:0,dz:1,v:10,length:4.2,kind:'sedan'},traffic:[],obstacle:null};
}
test('ADAS: clear road does not report fabricated TTC or blind spots',()=>{
  const a=A.evaluate(fixture());assert.equal(a.ttc,Infinity);assert.equal(a.fcw,false);assert.equal(a.accTarget,7);assert.equal(a.blindLeft||a.blindRight,false);
});
test('ADAS: closing vehicle gives TTC and ACC slows to preserve headway',()=>{
  const w=fixture();w.traffic=[{x:0,z:18,dx:0,dz:1,v:2,length:4.2,kind:'sedan'}];
  const a=A.evaluate(w);assert.ok(a.ttc>1&&a.ttc<2);assert.ok(a.fcw);assert.ok(a.accTarget>0&&a.accTarget<w.limit);assert.ok(a.headway>1);
});
test('ADAS: a moving lead vehicle keeps a crawl target instead of stopping the ego',()=>{
  const w=fixture();w.ego.v=5;w.traffic=[{x:0,z:9,dx:0,dz:1,v:1.5,length:4.2,kind:'sedan'}];
  const a=A.evaluate(w);assert.ok(a.accTarget>=1&&a.accTarget<=1.5);assert.ok(Number.isFinite(a.gap));
});
test('ADAS: a distant stopped vehicle is sensed without slowing ACC too early',()=>{
  const w=fixture();w.ego.v=7;w.traffic=[{x:0,z:24,dx:0,dz:1,v:0,length:4.2,kind:'sedan'}];
  const far=A.evaluate(w);assert.equal(far.accTarget,w.limit);assert.ok(Number.isFinite(far.gap));
  w.traffic[0].z=17;
  assert.ok(A.evaluate(w).accTarget<w.limit);
});

test('ADAS: following target approaches the standstill gap instead of stopping far away',()=>{
  const w=fixture();w.ego.v=7;w.traffic=[{x:0,z:14,dx:0,dz:1,v:0,length:4.2,kind:'sedan'}];
  const first=A.evaluate(w);assert.ok(first.accTarget>0&&first.accTarget<w.limit);
  w.ego.v=.2;w.traffic[0].z=7;
  const near=A.evaluate(w);assert.ok(near.gap>2.5&&near.accTarget>0);
  w.traffic[0].z=6.8;
  assert.equal(A.evaluate(w).accTarget,0);
});
test('ADAS: vehicle travelling beside us reports the correct blind side',()=>{
  for(const [x,side]of [[3,'blindLeft'],[-3,'blindRight']]){
    const w=fixture();w.traffic=[{x,z:-3,dx:0,dz:1,v:10,length:4.2,kind:'sedan'}];
    const a=A.evaluate(w);assert.equal(a[side],true);assert.equal(a.fcw,false);
  }
});
test('ADAS: crossing traffic is predicted before lateral overlap',()=>{
  const w=fixture();w.traffic=[{x:10,z:20,dx:-1,dz:0,v:5,length:4.2,kind:'delivery'}];
  const a=A.evaluate(w);assert.ok(a.crossTraffic);assert.ok(a.ttc<3);
});
test('ADAS: queued vehicles outside the scene are not sensor targets',()=>{
  const w=fixture();w.traffic=[{x:0,z:6,dx:0,dz:1,v:0,length:4.2,kind:'sedan',waitingSpawn:true}];
  assert.equal(A.evaluate(w).ttc,Infinity);
});
test('ADAS: automatic braking status reflects braking for the real obstacle',()=>{
  const w=C.createWorld();C.scenario(w,'vehicle');let active=false;
  for(let i=0;i<10*60;i++){C.step(w);active||=w.adas.aeb>0;}
  assert.ok(active);assert.ok(w.ego.v<.1);assert.equal(w.ego.reason,'vehicle');
});
