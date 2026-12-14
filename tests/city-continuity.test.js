const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/city/city-core');

test('Each crossing opens immediately after the tail clears its road', () => {
  const w = C.createWorld();
  for (const kind of ['train']) {
    const rail = w[kind], crossing = { kind, x: 0, z: 0 };
    rail.pos = rail.length / 2 + 6.99;
    assert.equal(C.railRisk(w, crossing), true);
    rail.pos += .02;
    assert.equal(C.railRisk(w, crossing), false);
    assert.equal(C.railRisk(w, { ...crossing, x: 48, z: 48 }), true);
  }
});

test('Rail warning starts near the stop line, with room to brake', () => {
  const w = C.createWorld(); C.scenario(w, 'train');
  const e = w.ego, crossing = e.path.crossings.find(c => c.kind === 'train');
  w.train.speed = 0; w.train.pos = crossing.x;
  e.s = crossing.at - 48; Object.assign(e, C.sample(e.path, e.s));
  C.step(w);
  assert.notEqual(e.reason, 'train');
  e.s = crossing.at - 20; Object.assign(e, C.sample(e.path, e.s));
  C.step(w);
  assert.equal(e.reason, 'train');
});

test('A background vehicle waiting longer than 18 seconds stays on the road', () => {
  const w = C.createWorld();
  const npc = w.traffic[0]; w.traffic = [npc];
  w.obstacle = { ...npc, id: 'block', x: npc.x + npc.dx * 6, z: npc.z + npc.dz * 6 };
  const initial = { x: npc.x, z: npc.z, dx:npc.dx, dz:npc.dz };
  for (let i = 0; i < 22 * 60; i++) C.step(w);
  assert.equal(npc.waitingSpawn, undefined);
  assert.equal(npc.arrived, false);
  assert.ok(w.traffic.includes(npc));
  assert.ok(npc.dx*initial.dx+npc.dz*initial.dz>.99,'A blocked vehicle must not reverse into oncoming traffic');
  const onPath=C.sample(npc.path,npc.s);
  assert.ok(Math.hypot(npc.x-onPath.x,npc.z-onPath.z)<.001);
});

test('A random incident becomes normal traffic without removing or moving its vehicles', () => {
  const w = C.createWorld(); w.traffic = [];
  w.ego.s = 2; Object.assign(w.ego, C.sample(w.ego.path, 2));
  assert.equal(C.spawnIncident(w, 'cutin'), true);
  const ids = [...w.incident.ids];
  w.t = w.incident.start + 9.1;
  const cars = ids.map(id => w.traffic.find(e => e.id === id));
  const before = cars.map(e => ({ x: e.x, z: e.z }));
  C.step(w, 0);
  assert.equal(w.incident, null);
  cars.forEach((e, i) => {
    assert.ok(w.traffic.includes(e));
    assert.equal(e.scripted, undefined);
    assert.equal(e.waitingSpawn, false);
    assert.ok(Math.hypot(e.x - before[i].x, e.z - before[i].z) < .001);
  });
});

test('Background traffic remains visible and moves continuously through trip endings', () => {
  const w = C.createWorld(), cars = [...w.traffic];
  for (let i = 0; i < 40 * 60; i++) {
    const previous = cars.map(e => ({ x: e.x, z: e.z }));
    C.step(w);
    cars.forEach((e, index) => {
      assert.ok(w.traffic.includes(e), e.id + ' was removed');
      assert.ok(!e.waitingSpawn, e.id + ' was hidden');
      assert.ok(Math.hypot(e.x - previous[index].x, e.z - previous[index].z) <= 5.5 / 60 + .001, e.id + ' teleported');
    });
  }
});

test('Background traffic always stays on its generated road path', () => {
  const w = C.createWorld(), cars = [...w.traffic];
  for (let i = 0; i < 60 * 60; i++) {
    C.step(w);
    for (const e of cars) {
      const onPath = C.sample(e.path, e.s);
      assert.ok(w.traffic.includes(e), e.id + ' was removed');
      assert.ok(!e.waitingSpawn, e.id + ' was hidden');
      assert.ok(Math.hypot(e.x - onPath.x, e.z - onPath.z) < .001, e.id + ' left its road path');
    }
  }
});

test('Background vehicles do not stop by themselves in the middle of a clear road',()=>{
  const w=C.createWorld();C.enableRandom(w,true);const idle=new Map();let longest=0;
  for(let frame=0;frame<90*60;frame++){
    C.step(w);
    for(const e of w.traffic){
      const unexplained=Math.abs(e.v)<.08&&(e.reason==='cruise'||e.reason==='turn');
      const duration=unexplained?(idle.get(e.id)||0)+1/60:0;
      idle.set(e.id,duration);longest=Math.max(longest,duration);
    }
  }
  assert.ok(longest<3,`a background vehicle stopped without a traffic reason for ${longest}s`);
  assert.equal(w.collisionSerial,0);
});


test('City has one railway and no removed tram crossings',()=>{
  const w=C.createWorld();
  assert.equal(w.tram,undefined);
  for(const e of [w.ego,...w.traffic])assert.ok(e.path.crossings.every(c=>c.kind==='train'));
  const scene=require('node:fs').readFileSync(require.resolve('../src/city/city-scene.js'),'utf8');
  assert.doesNotMatch(scene,/TRAM_X|tramGroup|mapTram|track-single/);
});

test('A vehicle that avoided an obstacle continues beyond its original trip',()=>{
  const w=C.createWorld(),e=w.traffic[0];w.traffic=[e];
  e.avoiding=true;e.s=e.path.length-15;Object.assign(e,C.sample(e.path,e.s));
  const length=e.path.length,position={x:e.x,z:e.z};
  C.step(w);
  assert.ok(e.path.length>length);
  assert.ok(Math.hypot(e.x-position.x,e.z-position.z)<=5.5/60+.001);
  assert.equal(e.arrived,false);
});

test('A nearby separate vehicle footprint does not freeze the ego',()=>{
  const w=C.createWorld();C.scenario(w,'vehicle');
  w.obstacle={...w.ego,id:'beside',x:w.ego.x+3,z:w.ego.z-1,v:0};
  for(let i=0;i<120;i++)C.step(w);
  assert.ok(w.ego.s>1,'Ego must pass the adjacent vehicle without a false radius stop');
  assert.equal(w.collisionCount,0);
});


test('A car beyond the outside of a bend does not hold traffic on a clear route',()=>{
  const w=C.createWorld();w.traffic=[];w.signal='ns';
  const e=w.ego;e.path={points:[{x:0,z:0,s:0},{x:0,z:1,s:1},{x:30,z:1,s:31}],length:31,stops:[],crossings:[]};
  e.s=0;e.v=0;e.a=0;Object.assign(e,C.sample(e.path,0));
  w.obstacle={id:'outside-bend',kind:'sedan',x:0,z:7,dx:0,dz:1,v:0,length:4.2,width:1.9,radius:2.1};
  assert.equal(require('../src/city/city-adas').leadGap(e,w.obstacle),Infinity);
  for(let i=0;i<240;i++)C.step(w);
  assert.ok(e.s>4,'Clear curved path must allow the car to move');
  assert.equal(w.collisionCount,0);
});

test('Forward continues from an arrived destination without teleporting',()=>{
  const w=C.createWorld();w.traffic=[];
  const e=w.ego;e.s=e.path.length;e.arrived=true;e.v=0;e.reason='arrived';Object.assign(e,C.sample(e.path,e.s));
  const previous={x:e.x,z:e.z,s:e.s};
  C.setCommand(w,'forward');
  assert.equal(e.arrived,false);assert.equal(e.s,previous.s);
  assert.equal(w.destination,e.ids.at(-1));
  assert.equal(e.x,previous.x);assert.equal(e.z,previous.z);
  for(let i=0;i<180;i++)C.step(w);
  assert.ok(e.s>previous.s+1);
});


test('Continuing at every city corner preserves position and follows the new bend',()=>{
  for(const destination of [0,4,20,24]){
    const w=C.createWorld();w.traffic=[];C.setDestination(w,destination);
    const e=w.ego;
    if(destination===20){e.ids=C.route(w.map,0,20);e.path=C.makePath(w.map,e.ids);w.destination=20;}
    e.s=e.path.length;e.arrived=true;e.v=0;e.a=0;Object.assign(e,C.sample(e.path,e.s));
    const origin={x:e.x,z:e.z,dx:e.dx,dz:e.dz,s:e.s};
    C.setCommand(w,'forward');
    const joined=C.sample(e.path,e.s);
    assert.ok(Math.hypot(joined.x-origin.x,joined.z-origin.z)<1e-8,'Corner '+destination+' moved the route under the car');
    assert.ok(joined.dx*origin.dx+joined.dz*origin.dz>.98,'Corner must start in the current direction');
    const bend=e.path.stops.find(m=>m.node===destination&&m.at>=origin.s-.01);
    assert.ok(bend);
    for(let i=0;i<12*60;i++){
      const before={x:e.x,z:e.z};C.step(w);
      assert.ok(Math.hypot(e.x-before.x,e.z-before.z)<=w.limit/60+.001,'Corner movement must not teleport');
    }
    assert.ok(e.s>bend.clear+2,'Car must clear the corner');
    assert.equal(w.collisionCount,0);
  }
});
