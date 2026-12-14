const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/city/city-core');
function advance(w,seconds){for(let i=0;i<seconds*60;i++)C.step(w);}

test('City: busy traffic starts with diverse vehicles and clear spawn footprints',()=>{
  const w=C.createWorld();assert.equal(w.traffic.length,16);
  assert.equal(w.ego.adasEquipped,true);
  assert.ok(w.traffic.every(vehicle=>vehicle.adasEquipped===false));
  assert.ok(new Set(w.traffic.map(vehicle=>vehicle.kind)).size>=6);
  assert.ok(w.traffic.filter(vehicle=>vehicle.kind==='motorcycle').length>=11);
  const cars=[w.ego,...w.traffic];
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
    assert.ok(Math.hypot(cars[i].x-cars[j].x,cars[i].z-cars[j].z)>cars[i].radius+cars[j].radius);
  }
  assert.ok(w.traffic.every(vehicle=>Math.hypot(vehicle.x+96,vehicle.z-96)>18));
});

test('City: Vietnamese motorcycle behaviours can spawn from a safe visible distance',()=>{
  for(const kind of ['left_edge','overtake','oncoming_edge','reckless','side_by_side','squeeze']){
    const w=C.createWorld();C.scenario(w,'adas');w.ego.s=30;Object.assign(w.ego,C.sample(w.ego.path,w.ego.s));
    assert.equal(C.spawnIncident(w,kind,kind!=='overtake'),true,kind);
    assert.equal(w.incident.kind,kind);
    if(kind!=='squeeze')assert.ok(w.traffic.length>=1&&w.traffic.every(vehicle=>vehicle.kind==='motorcycle'));
  }
});

test('City: side-by-side motorcycles remain separated while moving',()=>{
  const w=C.createWorld();C.scenario(w,'adas');w.ego.s=30;Object.assign(w.ego,C.sample(w.ego.path,w.ego.s));
  assert.equal(C.spawnIncident(w,'side_by_side',true),true);
  for(let i=0;i<8*60;i++){
    C.step(w);
    const [a,b]=w.traffic.filter(vehicle=>vehicle.kind==='motorcycle');
    assert.ok(a&&b);assert.equal(C.overlapVehicles(a,b),false);
  }
});

test('City: every background vehicle can overtake but the ego cannot',()=>{
  for(const kind of ['motorcycle','sedan']){
    const w=C.createWorld();C.scenario(w,'adas');const path=w.ego.path;
    const vehicle=(id,s,vehicleKind,parked=false)=>({...w.ego,id,kind:vehicleKind,path,ids:[...w.ego.ids],s,v:parked?0:1,a:0,parked,
      ...C.sample(path,s),arrived:false,reason:'vehicle',severity:'normal',radius:vehicleKind==='motorcycle'?1.2:2.1,
      length:vehicleKind==='motorcycle'?2.2:4.2,width:vehicleKind==='motorcycle' ? .8 : 1.9});
    w.ego.s=40;Object.assign(w.ego,C.sample(path,40));
    const leader=vehicle('leader',70,'sedan',true),follower=vehicle('npc-pass',kind==='motorcycle'?64:61,kind);
    w.traffic=[leader,follower];
    assert.equal(C.avoidTraffic(w,w.ego),false);
    assert.equal(C.avoidTraffic(w,follower),true);
    assert.equal(follower.overtakeCount,1);
  }
});

test('City routes avoid construction, prohibited roads and the missing street',()=>{
  const map=C.createMap();
  for(let start=0;start<25;start++)for(let end=0;end<25;end++){
    const route=C.route(map,start,end);assert.ok(route.length);
    for(let i=1;i<route.length;i++)assert.equal(map.edges.find(e=>e.key===C.edgeKey(route[i-1],route[i])).kind,'open');
  }
  assert.equal(map.edges.filter(e=>e.kind!=='open').length,2);
  assert.equal(map.edges.filter(e=>e.a===7||e.b===7).length,3);
});
test('City: a world can start from a different valid route',()=>{
  const w=C.createWorld({start:0,destination:24});
  assert.equal(w.ego.ids[0],0);assert.equal(w.ego.ids.at(-1),24);assert.equal(w.destination,24);
});
test('City: red light stops before intersection, green releases it',()=>{
  const w=C.createWorld();C.scenario(w,'red');advance(w,15);
  const stop=w.ego.path.stops[0];assert.ok(stop.at-w.ego.s>=w.ego.length/2+.4);assert.ok(w.ego.v<.1);assert.equal(w.ego.reason,'red-light');
  const before=w.ego.s;w.signal='ns';advance(w,6);assert.ok(w.ego.s>before+8);
});
test('City: automatic signals use 10s green, 1s yellow and 3s all-red',()=>{
  const w=C.createWorld();
  for(const [time,expected] of [[0,'ns'],[9.999,'ns'],[10,'ns-yellow'],[10.999,'ns-yellow'],[11,'all-red'],[13.999,'all-red'],[14,'ew'],[23.999,'ew'],[24,'ew-yellow'],[24.999,'ew-yellow'],[25,'all-red'],[27.999,'all-red'],[28,'ns']]){
    w.t=time;assert.equal(C.phase(w),expected);
  }
});
for(const kind of ['train'])test(`City: ${kind} crossing triggers warning and allows resuming`,()=>{
  const w=C.createWorld();C.scenario(w,kind);
  const rail=w[kind],cross=w.ego.path.crossings.find(c=>c.kind===kind);assert.ok(cross);
  rail.pos=(rail.axis==='x'?cross.x:cross.z)-20;rail.speed=0;
  advance(w,15);assert.equal(w.ego.reason,kind);assert.equal(w.ego.severity,'danger');
  assert.ok(w.ego.s<cross.at-8);assert.ok(w.ego.v<.1);
  const before=w.ego.s;rail.pos=150;advance(w,5);assert.ok(w.ego.s>before+5);
});
test('City: front obstacle causes safe braking and resumes when removed',()=>{
  const w=C.createWorld();C.scenario(w,'vehicle');advance(w,15);
  assert.ok(w.ego.v<.1);assert.equal(w.ego.reason,'vehicle');assert.equal(w.ego.severity,'danger');
  assert.ok(Math.hypot(w.ego.x-w.obstacle.x,w.ego.z-w.obstacle.z)>4.2);
  const before=w.ego.s;w.obstacle=null;advance(w,5);assert.ok(w.ego.s>before+5);
});
test('City: emergency command stops the vehicle',()=>{
  const w=C.createWorld();w.traffic=[];w.signal='ns';advance(w,3);w.emergency=true;advance(w,2);
  assert.equal(w.ego.v,0);assert.equal(w.ego.reason,'emergency');
});
test('City: complete unoccupied route reaches destination on automatic lights',()=>{
  const w=C.createWorld();w.traffic=[];advance(w,200);assert.ok(w.ego.arrived);assert.ok(w.ego.s>w.ego.path.length-.2);
});
test('City: destination changes preserve position and complete the new route',()=>{
  const w=C.createWorld();w.traffic=[];advance(w,10);
  const position={x:w.ego.x,z:w.ego.z,s:w.ego.s};
  assert.ok(C.setDestination(w,24));assert.equal(w.ego.x,position.x);assert.equal(w.ego.z,position.z);assert.equal(w.ego.s,position.s);
  assert.equal(w.ego.ids.at(-1),24);advance(w,240);assert.ok(w.ego.arrived);
});
test('City: complete route with background traffic reaches its destination',()=>{
  const w=C.createWorld();advance(w,300);assert.ok(w.ego.arrived);
});
test('City: all 24 destinations finish without ego overlap with cars or trains',()=>{
  for(let dest=0;dest<25;dest++) {
    if(dest===20)continue;
    const w=C.createWorld();assert.ok(C.setDestination(w,dest));
    for(let i=0;i<300*60&&!w.ego.arrived;i++) {
      C.step(w);const e=w.ego;
      for(const other of w.traffic)if(!other.waitingSpawn)assert.ok(!C.overlapVehicles(e,other),`destination ${dest}: ${other.id} overlaps ego`);
      for(const kind of ['train']) {
        const rail=w[kind],along=Math.abs((rail.axis==='x'?e.x:e.z)-rail.pos),side=Math.abs((rail.axis==='x'?e.z:e.x)-rail.line);
        assert.ok(along>=rail.length/2+e.radius||side>=e.radius+1.5,`destination ${dest}: ego occupies ${kind} footprint`);
      }
    }
    assert.ok(w.ego.arrived,`destination ${dest}: car remained in ${w.ego.reason}`);
  }
});
