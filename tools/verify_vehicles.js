async page => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.reload();
  await page.waitForFunction(() => window.drawThreeSimulation && document.querySelector('#three-scene canvas'));
  await page.waitForTimeout(1500);
  const results = [];
  for (const scenario of ['lead_brake','cutin','weave','passby','blind','squeeze','oncoming_edge']) {
    await page.selectOption('#scn', scenario);
    await page.waitForTimeout(150);
    results.push(await page.evaluate(() => ({scenario: scn, moving: S.t > 0, vehicles: S.others.length + 1})));
  }
  await page.selectOption('#scn', 'weave');
  await page.selectOption('#mode', 'off');
  await page.click('#reset');
  await page.locator('h1').click();
  await page.keyboard.press('ArrowLeft');
  const lane = await page.evaluate(() => S.ego.xT);
  if (lane !== 2) throw new Error('Left arrow lane control failed');
  await page.screenshot({path: '.playwright-cli/adas-restored.png'});
  await page.setViewportSize({width:390,height:844});
  const mobile = await page.locator('#three-scene').boundingBox();
  if (mobile.height < 280) throw new Error('Mobile scene collapsed');
  if (errors.length) throw new Error(errors.join('\n'));
  return {results,lane,mobile,errors};
}
