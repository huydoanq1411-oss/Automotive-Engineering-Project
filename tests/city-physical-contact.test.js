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

test('Scripted ADAS traffic never overlaps another vehicle body',()=>{
  for(const kind of ['lead_brake','cutin','weave','passby','blind','squeeze','oncoming_edge']){
    const w=C.createWorld();C.adasScenario(w,kind);
    for(let frame=0;frame<12*60;frame++){
      C.step(w);
      const vehicles=[w.ego,...w.traffic].filter(e=>!e.waitingSpawn);
      for(let i=0;i<vehicles.length;i++)for(let j=i+1;j<vehicles.length;j++)
        assert.equal(C.overlapVehicles(vehicles[i],vehicles[j]),false,`${kind}: ${vehicles[i].id} overlaps ${vehicles[j].id} at frame ${frame}`);
    }
  }
});

test('Ordinary background traffic follows closely without receiving ADAS state',()=>{
  const w=C.createWorld(),path={points:[{x:0,z:0,s:0},{x:0,z:200,s:200}],stops:[],crossings:[],length:200};
  const base={kind:'sedan',path,ids:[0,1],v:0,a:0,dx:0,dz:1,length:4.2,width:1.9,radius:2.1,arrived:false,ignoreRed:false,severity:'normal'};
  const lead={...base,id:'lead',s:35,x:0,z:35,parked:true};
  const follow={...base,id:'follow',s:20,x:0,z:20,v:5,overtakeRetryAt:1e9};
  w.ego.arrived=true;w.traffic=[lead,follow];
  for(let i=0;i<600;i++)C.step(w);
  const gap=lead.s-follow.s-(lead.length+follow.length)/2;
  assert.ok(gap>.55&&gap<1.3,`background following gap was ${gap}`);
  assert.equal(C.overlapVehicles(lead,follow),false);
  assert.equal('adas' in follow,false);
  assert.equal('fcw' in follow,false);
  assert.equal('aeb' in follow,false);
});

test('Background traffic separates an accidental overlap and continues',()=>{
  const w=C.createWorld(),path={points:[{x:100,z:0,s:0},{x:100,z:100,s:100}],stops:[],crossings:[],length:100};
  const base={kind:'sedan',path,ids:[0,1],v:2,a:0,dx:0,dz:1,length:4.2,width:1.9,radius:2.1,arrived:false,ignoreRed:false,severity:'normal',reason:'cruise'};
  const first={...base,id:'first',s:20,x:100,z:20};
  const second={...base,id:'second',s:22,x:100,z:22};
  w.ego.arrived=true;w.traffic=[first,second];
  C.step(w,0);
  assert.equal(C.overlapVehicles(first,second),false);
  assert.equal(w.collisionCount,1);
  for(let i=0;i<60;i++)C.step(w);
  assert.ok(first.v>0||second.v>0,'separated traffic did not resume');
});

test('A background vehicle overtakes a slow vehicle before becoming stuck',()=>{
  const w=C.createWorld(),path={points:[{x:100,z:0,s:0},{x:100,z:100,s:100}],stops:[],crossings:[],length:100};
  const base={kind:'motorcycle',path,ids:[0,1],v:0,a:0,dx:0,dz:1,length:2,width:.8,radius:1.2,arrived:false,ignoreRed:false,severity:'normal',reason:'cruise'};
  const lead={...base,id:'lead',s:24,x:100,z:24,parked:true};
  const follow={...base,id:'follow',s:14,x:100,z:14,v:4};
  w.ego.arrived=true;w.traffic=[lead,follow];
  for(let i=0;i<180;i++)C.step(w);
  assert.ok((follow.overtakeCount||0)>0,'slow lead did not trigger an overtake');
  assert.equal(C.overlapVehicles(lead,follow),false);
});
