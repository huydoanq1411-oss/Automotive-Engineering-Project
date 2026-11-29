const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/city/city-core');

test('A long vehicle blocks the full body even with small sensing radius and ADAS off',()=>{
  const w=C.createWorld();w.traffic=[];C.setADASMode(w,'off');
  w.obstacle={...C.sample(w.ego.path,12),id:'long-vehicle',kind:'truck',length:12,width:2.4,radius:.1,v:0};
  for(let i=0;i<400;i++){
    C.step(w,.05);
    assert.equal(C.overlapVehicles(w.ego,w.obstacle),false);
  }
  assert.ok(w.ego.s<8);assert.equal(w.ego.v,0);assert.equal(w.collisionCount,0);
});

test('Live city traffic keeps all vehicle bodies separate through junctions',()=>{
  const w=C.createWorld();
  for(let i=0;i<90*20;i++){
    C.step(w,.05);
    assert.equal(w.collisionCount,0,`A vehicle penetrated another at ${w.t.toFixed(2)}s`);
  }
});

test('An oncoming vehicle waits while another vehicle is already inside the bend',()=>{
  const w=C.createWorld();
  const make=(base,id,ids,offset)=>{
    const path=C.makePath(w.map,ids),marker=path.stops[0],s=marker.at+offset;
    return {...base,id,ids,path,s,v:3,a:0,arrived:false,scripted:false,...C.sample(path,s)};
  };
  const inside=make(w.traffic[0],'inside',[11,12,7],5);
  const oncoming=make(w.traffic[1],'oncoming',[17,12,11],-8);
  const stop=oncoming.path.stops[0];
  w.ego.arrived=true;w.traffic=[inside,oncoming];w.signal='ns';
  // Mô phỏng khóa cũ thuộc xe đang tới: vị trí thực tế trong cua vẫn phải được ưu tiên.
  w.locks[12]=oncoming.id;
  let waited=false;
  for(let i=0;i<160;i++){
    const marker=inside.path.stops[0];
    const occupied=inside.s<=marker.clear+inside.length/2+1;
    C.step(w,.05);
    assert.equal(C.overlapVehicles(inside,oncoming),false);
    if(occupied){
      assert.ok(oncoming.s<stop.at-.45,'oncoming entered an occupied bend');
      waited ||= oncoming.reason==='yield';
    }
  }
  assert.equal(waited,true);
  assert.ok(oncoming.s>stop.at,'oncoming did not resume after the bend cleared');
});

test('Opposing vehicles in separate lanes pass without yielding',()=>{
  const w=C.createWorld();
  const make=(base,id,ids,offset)=>{
    const path=C.makePath(w.map,ids),marker=path.stops[0],s=marker.at+offset;
    return {...base,id,ids,path,s,v:3,a:0,arrived:false,scripted:false,...C.sample(path,s)};
  };
  const first=make(w.traffic[0],'first',[11,12,13],4);
  const opposite=make(w.traffic[1],'opposite',[13,12,11],-8);
  const start=opposite.s;
  w.ego.arrived=true;w.traffic=[first,opposite];w.signal='ew';w.locks[12]=first.id;
  for(let i=0;i<80;i++){
    C.step(w,.05);
    assert.equal(C.overlapVehicles(first,opposite),false);
    assert.notEqual(opposite.reason,'yield');
  }
  assert.ok(opposite.s>start+3,'opposite-lane vehicle stopped unnecessarily');
});
