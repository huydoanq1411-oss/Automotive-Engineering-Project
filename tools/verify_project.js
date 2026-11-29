async page => {
  const errors = [], failed = [], results = {};
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) failed.push({url:r.url(),status:r.status()}); });
  await page.goto('http://127.0.0.1:8765/');
  await page.waitForFunction(() => typeof window.drawThreeSimulation === 'function');
  results.adas = await page.evaluate(() => ({canvas:document.querySelectorAll('canvas').length, core:typeof runHeadless === 'function', three:typeof window.drawThreeSimulation === 'function'}));
  await page.goto('http://127.0.0.1:8765/compare.html?scenario=cutin&seed=1');
  await page.locator('#pause').click();
  const time = await page.evaluate(() => states.vn.t);
  await page.waitForTimeout(150);
  if (await page.evaluate(() => states.vn.t) !== time) throw new Error('Pause failed');
  results.compare = {pause:true, canvases:await page.locator('canvas').count()};
  await page.goto('http://127.0.0.1:8765/city.html');
  await page.waitForFunction(() => window.cityReady, null, {timeout:60000});
  results.city = await page.evaluate(() => ({models:window.cityDebug.assets.size, failures:window.cityDebug.failures, vehicles:window.cityWorld.traffic.length}));
  await page.locator('#run').click();
  await page.waitForTimeout(250);
  results.city.started = await page.evaluate(() => window.cityWorld.t > 0);
  if (errors.length || failed.length || results.city.failures.length || !results.city.started) throw new Error(JSON.stringify({errors,failed,results}));
  return {results, errors, failed};
}
