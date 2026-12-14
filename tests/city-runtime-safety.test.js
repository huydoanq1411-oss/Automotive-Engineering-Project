const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/city/city-core');
test('Rail barrier protects vehicles without path crossing metadata, even with ADAS disabled',()=>{
  for(const kind of ['train']){
    const w=C.createWorld();C.scenario(w,kind);C.setADASMode(w,'off');
    const cross=w.ego.path.crossings.find(c=>c.kind===kind),rail=w[kind];
    rail.pos=rail.axis==='x'?cross.x:cross.z;rail.speed=0;
    w.ego.path.crossings=[];w.ego.s=cross.at-12;Object.assign(w.ego,C.sample(w.ego.path,w.ego.s));w.ego.v=15;
    for(let i=0;i<240;i++){C.step(w);assert.equal(C.railOverlap(rail,w.ego),false);}
    assert.equal(w.ego.v,0);assert.equal(w.ego.reason,kind);
  }
});
test('A fast train yields before sweeping through a stationary vehicle on the tracks',()=>{
  const w=C.createWorld();C.scenario(w,'train');
  const cross=w.ego.path.crossings[0];w.ego.s=cross.at;Object.assign(w.ego,C.sample(w.ego.path,w.ego.s));
  w.command='brake';w.train.pos=w.ego.x-60;w.train.speed=80;
  for(let i=0;i<120;i++){C.step(w,.05);assert.equal(C.railOverlap(w.train,w.ego),false);}
  assert.equal(w.train.waiting,true);
});
test('Scripted motorcycles cannot bypass the physical railway gate',()=>{
  const w=C.createWorld();C.adasScenario(w,'passby');w.train.pos=w.ego.x;w.train.speed=0;
  for(let i=0;i<15*60;i++){
    C.step(w);
    for(const e of w.traffic)if(!e.waitingSpawn)assert.equal(C.railOverlap(w.train,e),false);
  }
});
test('Vehicles wait before the tracks when the far side is queued and resume after it clears',()=>{
  const w=C.createWorld();C.scenario(w,'train');const cross=w.ego.path.crossings[0];
  w.train.pos=150;w.train.speed=0;
  w.obstacle={...C.sample(w.ego.path,cross.at+9),id:'queue',kind:'sedan',length:4.2,width:1.9,radius:2.1,v:0};
  for(let i=0;i<900;i++)C.step(w);
  assert.ok(w.ego.s<cross.at-10);assert.equal(w.ego.v,0);
  assert.equal(w.ego.reason,'rail-queue');assert.equal(C.railRisk(w,cross),false);
  assert.match(C.guidance(w).title,/phía bên kia/);assert.equal(C.guidance(w).level,'warning');
  w.obstacle=null;for(let i=0;i<360;i++)C.step(w);assert.ok(w.ego.s>cross.at);
});
test('After the train passes, the city does not report a phantom train',()=>{
  const w=C.createWorld();C.enableRandom(w,true);
  for(let i=0;i<24*60;i++)C.step(w);
  const cross=w.ego.path.crossings.find(c=>c.kind==='train');
  assert.equal(C.railRisk(w,cross),false);assert.notEqual(w.ego.reason,'train');
  assert.doesNotMatch(C.guidance(w).title,/chờ tàu/);
});
test('Random incidents preserve the current trip and background traffic and are repeatable by seed',()=>{
  function run(){const w=C.createWorld();C.enableRandom(w,true);const ego=w.ego,path=ego.path,destination=w.destination,background=w.traffic.map(e=>e.id);
    for(let i=0;i<20*60;i++)C.step(w);
    assert.equal(w.ego,ego);assert.equal(w.ego.path,path);assert.equal(w.destination,destination);
    assert.ok(background.every(id=>w.traffic.some(e=>e.id===id)));assert.ok(w.randomTraffic.serial>0);
    return w.events.filter(e=>e.text.startsWith('random-')).map(e=>e.text);
  }
  assert.deepEqual(run(),run());
});
test('Automatic ADAS incidents enter the route from a visible distance',()=>{
  const w=C.createWorld();w.traffic=[];w.ego.s=2;w.ego.v=5;Object.assign(w.ego,C.sample(w.ego.path,2));
  assert.equal(C.spawnIncident(w),true);
  const origin=C.sample(w.ego.path,w.ego.s);
  const forward=w.traffic.map(e=>(e.x-origin.x)*origin.dx+(e.z-origin.z)*origin.dz);
  assert.ok(Math.min(...forward)>=24);
  assert.equal(w.incident.duration,14);
});
test('Random scenarios are disabled for isolated manual scenario tests',()=>{
  const w=C.createWorld();C.enableRandom(w,true);C.adasScenario(w,'weave');
  for(let i=0;i<12*60;i++)C.step(w);
  assert.equal(w.randomTraffic.enabled,false);assert.equal(w.incident,null);
});
test('Reverse moves backwards on the route and holds when another vehicle is behind',()=>{
  const w=C.createWorld();C.scenario(w,'red');for(let i=0;i<900;i++)C.step(w);
  const s=w.ego.s;C.setCommand(w,'reverse');for(let i=0;i<90;i++)C.step(w);
  assert.ok(w.ego.s<s-1);assert.ok(w.ego.v<0);assert.equal(C.guidance(w).action,'reverse');
  const rear=C.sample(w.ego.path,w.ego.s-3);w.obstacle={...rear,id:'rear',kind:'sedan',length:4.2,radius:2.1};
  C.step(w);assert.equal(w.ego.reason,'reverse-blocked');assert.equal(w.ego.v,0);
});
test('Collision events cover NPC pairs, fire once per contact, and detect the full vehicle footprint',()=>{
  const w=C.createWorld();w.traffic=[];w.ego.v=0;w.command='brake';
  const make=(id,z)=>({id,x:0,z,dx:0,dz:1,v:0,length:4.2,width:1.9,radius:2.1,scripted:true,path:{stops:[]}});
  w.traffic=[make('a',-70),make('b',-67)];
  C.step(w);assert.equal(w.collisionEvents.length,1);assert.equal(w.collisionSerial,1);
  C.step(w);assert.equal(w.collisionSerial,1);
  w.traffic[1].z=-60;C.step(w);w.traffic[1].z=-67;C.step(w);assert.equal(w.collisionSerial,2);
});
