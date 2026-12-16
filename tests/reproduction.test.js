const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {compareValues,verifyInventory}=require('../tools/run_reproduction');
test('reproduction comparator accepts numerical tolerance, rejects shape, count and value changes',()=>{
  compareValues({rows:[{value:2}]},{rows:[{value:2+1e-10}]});
  assert.throws(()=>compareValues({rows:[1,2]},{rows:[1]}),/Shape/);
  assert.throws(()=>compareValues({count:42},{count:43}),/Numeric/);
  assert.throws(()=>compareValues({status:'passed'},{status:'failed'}),/Difference/);
  assert.throws(()=>compareValues(1,NaN),/Numeric/);
});
test('review inventory detects tampering and refuses paths outside package',async()=>{
  fs.mkdirSync(path.resolve(__dirname,'../.local-artifacts'),{recursive:true});
  const root=fs.mkdtempSync(path.resolve(__dirname,'../.local-artifacts/inventory-test-'));
  try{
    fs.writeFileSync(path.join(root,'source.txt'),'frozen');
    const digest=crypto.createHash('sha256').update('frozen').digest('hex');
    fs.writeFileSync(path.join(root,'review-inventory.json'),JSON.stringify({files:{'source.txt':digest}}));
    assert.equal((await verifyInventory(root)).status,'passed');
    fs.writeFileSync(path.join(root,'source.txt'),'modified');
    await assert.rejects(verifyInventory(root),/mismatch/);
    fs.writeFileSync(path.join(root,'review-inventory.json'),JSON.stringify({files:{'../outside':digest}}));
    await assert.rejects(verifyInventory(root),/escaped/);
  }finally{assert.ok(root.startsWith(path.resolve(__dirname,'..')+path.sep));fs.rmSync(root,{recursive:true,force:true});}
});
