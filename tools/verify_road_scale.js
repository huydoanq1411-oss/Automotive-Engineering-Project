async page => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({width:1440,height:1000});
  await page.reload();
  await page.waitForFunction(() => window.drawThreeSimulation);
  await page.waitForTimeout(1500);
  const geometry = await page.evaluate(async () => {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
    const {scene} = await import('/src/adas/three-sim.js');
    S.done = true;
    S.ego.x = 6; S.ego.vx = 0;
    S.others = [mk('car',2,S.ego.y+8,10),mk('moto',7.5,S.ego.y+15,-7)];
    window.drawThreeSimulation(S);
    scene.updateMatrixWorld(true);
    const groups = scene.children.filter(o => o.userData.type);
    const result = groups.map(group => {
      const size = new THREE.Box3().setFromObject(group.children[0]).getSize(new THREE.Vector3());
      return {x:group.position.x,z:group.position.z,width:size.x,length:size.z,y:group.position.y};
    });
    result.sort((a,b) => a.x-b.x);
    const expected = [[-2,-8,1.8,4.5],[2,0,1.8,4.5],[3.5,-15,.7,1.9]];
    result.forEach((r,i) => {
      [r.x,r.z,r.width,r.length].forEach((value,k) => {
        if (Math.abs(value-expected[i][k]) > .001) throw new Error(`Geometry mismatch ${i}/${k}: ${value}`);
      });
      if (Math.abs(r.x) + r.width/2 > ROAD.w/2) throw new Error('Vehicle exceeds road bounds');
    });
    return result;
  });
  await page.click('[data-view="rear"]');
  await page.screenshot({path:'.playwright-cli/road-scale-fixed.png'});
  if (errors.length) throw new Error(errors.join('\n'));
  await page.click('#reset');
  return {geometry,errors};
}

