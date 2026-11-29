async page => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.reload();
  await page.waitForFunction(() => window.drawThreeSimulation);
  const state = () => page.evaluate(async () => {
    const {camera, controls} = await import('/src/adas/three-sim.js');
    return {position: camera.position.toArray(), target: controls.target.toArray(), distance: camera.position.distanceTo(controls.target), aspect:camera.aspect};
  });
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const presets = {};
  for (const name of ['top','rear','side','angle']) {
    await page.click(`[data-view="${name}"]`);
    const view = await state();
    check(await page.getAttribute(`[data-view="${name}"]`, 'aria-pressed') === 'true', 'Preset selected');
    presets[name] = view;
  }
  check(presets.top.position[1] > presets.rear.position[1] + 15, 'Different camera elevations');
  const before = await state();
  await page.click('#zoom-in');
  check((await state()).distance < before.distance, 'Zoom in');
  await page.click('#zoom-out');
  check(Math.abs((await state()).distance - before.distance) < .05, 'Zoom out');
  const canvas = page.locator('#three-scene canvas');
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width/2, box.y + box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width/2 + 100, box.y + box.height/2 + 50, {steps:10});
  await page.mouse.up();
  await page.waitForTimeout(300);
  check(JSON.stringify((await state()).position) !== JSON.stringify(before.position), 'Orbit drag');
  check(await page.locator('[data-view][aria-pressed="true"]').count() === 0, 'Custom view clears preset');
  const panBefore = await state();
  await page.mouse.down({button:'right'});
  await page.mouse.move(box.x + box.width/2 + 160, box.y + box.height/2 + 50, {steps:8});
  await page.mouse.up({button:'right'});
  await page.waitForTimeout(300);
  check(Math.abs((await state()).target[2] - panBefore.target[2]) > .01, 'Right drag pans');
  await page.click('#reset-view');
  check(await page.getAttribute('[data-view="angle"]','aria-pressed') === 'true','Reset view');
  await page.evaluate(() => { S.done = false; S.ego.x = 6; });
  await page.waitForTimeout(100);
  const followBefore = await state();
  await page.evaluate(() => { S.ego.x = 2; S.ego.xT = 2; });
  await page.waitForTimeout(100);
  check((await state()).target[0] < followBefore.target[0] - 3.5,'Follow car on lane change');
  await page.uncheck('#follow-car');
  const fixed = await state();
  await page.evaluate(() => { S.ego.x = 6; S.ego.xT = 6; });
  await page.waitForTimeout(100);
  check(Math.abs((await state()).target[0] - fixed.target[0]) < .01,'Follow disabled');
  await page.check('#follow-car');
  await page.click('[data-view="angle"]');
  await page.click('#reset');
  await page.screenshot({path:'.playwright-cli/camera-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await page.click('[data-view="rear"]');
  const mobile = await canvas.boundingBox();
  check(mobile.width > 250 && mobile.height > 280, 'Mobile viewport');
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow');
  await page.screenshot({path:'.playwright-cli/camera-mobile.png',fullPage:true});
  check(errors.length === 0, errors.join('\n'));
  return {presets, orbit:'PASS',pan:'PASS',zoom:'PASS',follow:'PASS',mobile,errors};
}

