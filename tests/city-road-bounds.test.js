const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/city/city-core');

test('Straight junctions preserve the lane centre in both directions',()=>{
  const map=C.createMap();
  for(const ids of [[20,15,10],[10,15,20],[0,1,2],[2,1,0]]){
    const path=C.makePath(map,ids),start=C.sample(path,0);
    for(let s=0;s<=path.length;s+=.25){
      const p=C.sample(path,s);
      assert.ok(Math.abs((p.x-start.x)*start.dz-(p.z-start.z)*start.dx)<1e-8);
    }
  }
});

test('Scripted scenarios keep vehicle width inside the road and stop at route boundaries',()=>{
  for(const kind of ['lead_brake','cutin','weave','passby','blind','squeeze','oncoming_edge']){
    const w=C.createWorld();C.adasScenario(w,kind);
    for(let i=0;i<900;i++){
      C.step(w);
      for(const car of w.traffic){
        assert.ok(Math.abs(car.x+96)+car.width/2<=6.001,kind);
        assert.ok(car.z>=0&&car.z<=96,kind);
      }
    }
  }
});
