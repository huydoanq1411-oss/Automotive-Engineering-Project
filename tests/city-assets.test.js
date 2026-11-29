const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const catalog=require('../assets/city-assets.json');
const C=require('../src/city/city-core');
const root=path.resolve(__dirname,'..');

test('City catalog has real GLB files, matching hashes and local textures',()=>{
  const hashes=new Set();
  for(const [name,entry]of Object.entries(catalog.models)){
    assert.equal(path.basename(entry.file),entry.file);
    const data=fs.readFileSync(path.join(root,'assets','models',entry.file));
    assert.equal(data.subarray(0,4).toString(),'glTF',name);
    const hash=crypto.createHash('sha256').update(data).digest('hex');
    assert.equal(hash,entry.sha256,name);assert.ok(!hashes.has(hash),'Duplicate model '+name);hashes.add(hash);
    assert.ok(fs.existsSync(path.join(root,'assets','models','Textures',entry.palette)),name+' texture');
  }
});
test('City district buildings, fleet and literal scene assets all resolve',()=>{
  for(const district of Object.values(catalog.districts))for(const name of district.buildings)assert.ok(catalog.models[name]);
  for(const kind of catalog.fleet){assert.ok(catalog.models[kind]);assert.ok(catalog.vehicles[kind].length>0);}
  const source=fs.readFileSync(path.join(root,'src','city','city-scene.js'),'utf8');
  for(const match of source.matchAll(/(?:asset|placeBuilding)\('([^']+)'/g))assert.ok(catalog.models[match[1]],match[1]);
  for(const file of ['sedan.glb','sedan-sports.glb','motorcycle.glb'])assert.ok(Object.values(catalog.models).some(model=>model.file===file));
});
test('Rendered fleet uses the same footprint dimensions as physics and ADAS',()=>{
  const world=C.createWorld();assert.equal(world.traffic.length,44);
  for(const car of [world.ego,...world.traffic]){
    const dimensions=catalog.vehicles[car.kind];assert.equal(car.width,dimensions.width);assert.equal(car.length,dimensions.length);assert.equal(car.radius,dimensions.radius);
  }
  assert.ok(world.traffic.some(car=>car.kind==='taxi'));assert.ok(world.traffic.some(car=>car.kind==='suv'));assert.ok(world.traffic.some(car=>car.kind==='garbage-truck'));
});

