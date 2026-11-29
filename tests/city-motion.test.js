const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/city/city-core');
const M=require('../src/city/city-motion');
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

test('Visual heading turns continuously across the twelve curve segments',()=>{
  for(const ids of [[20,15,16],[21,16,15]]){
    const path=C.makePath(C.createMap(),ids),turn=path.stops[0];
    let previous=M.pose(path,turn.at-2).heading,maxJump=0;
    for(let s=turn.at-2;s<=turn.clear;s+=.05){
      const pose=M.pose(path,s),physics=C.sample(path,s);
      assert.equal(pose.x,physics.x);assert.equal(pose.z,physics.z);
      maxJump=Math.max(maxJump,Math.abs(delta(previous,pose.heading)));previous=pose.heading;
    }
    assert.ok(maxJump<Math.PI/180,`heading jumped ${maxJump*180/Math.PI} degrees`);
  }
});
test('Visual rotation crosses the angle wrap using the short direction',()=>{
  const angle=M.dampAngle(179*Math.PI/180,-179*Math.PI/180,1/60);
  assert.ok(angle>179*Math.PI/180&&angle<181*Math.PI/180);
});
test('Visual damping responds consistently at 30, 60 and 120 fps',()=>{
  const results=[30,60,120].map(fps=>{
    let angle=0;for(let i=0;i<fps;i++)angle=M.dampAngle(angle,Math.PI/2,1/fps);return angle;
  });
  assert.ok(Math.max(...results)-Math.min(...results)<1e-10);
});
test('Render interpolation stays between consecutive safe physics positions',()=>{
  assert.equal(M.interpolate(10,12,.5),11);
  assert.equal(M.interpolate(10,12,-1),10);
  assert.equal(M.interpolate(10,12,2),12);
});
