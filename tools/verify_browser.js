async page => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  await page.setViewportSize({ width: 1280, height: 1100 });
  await page.goto('http://127.0.0.1:8765/compare.html?scenario=cutin&seed=1');
  await page.locator('#pause').click();
  const before = await page.evaluate(() => states.vn.t);
  await page.waitForTimeout(250);
  check(await page.evaluate(() => states.vn.t) === before, 'Tạm dừng phải giữ thời gian');
  await page.locator('#speed').selectOption('2');
  await page.locator('#pause').click();
  await page.waitForFunction(() => states.base.done && states.vn.done, null, { timeout: 20000 });
  const results = await page.evaluate(() => Object.fromEntries(['base', 'vn'].map(mode => {
    const s = states[mode], expected = runHeadless('cutin', mode, 1);
    const keys = ['collisions', 'impactV', 'fcwTime', 'aebTime', 't'];
    return [mode, { collision: s.collisions, matches: keys.every(key => s[key] === expected[key]) }];
  })));
  check(results.base.collision === 1 && results.vn.collision === 0, 'Kết quả cutin seed 1');
  check(results.base.matches && results.vn.matches, 'Phải khớp runHeadless');
  await page.screenshot({ path: 'docs/img/compare-cutin-seed1.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Không tràn ngang mobile');
  await page.screenshot({ path: 'docs/img/compare-mobile.png', fullPage: true });
  await page.locator('#restart').click();
  check((await page.locator('#seed').textContent()) === 'Seed 2', 'Chạy lại tăng seed');
  await page.locator('#scenario').selectOption('blind');
  await page.locator('#speed').selectOption('0.5');
  check(await page.evaluate(() => states.base.name === 'blind' && states.vn.name === 'blind'), 'Đổi kịch bản đồng bộ');
  await page.goto('http://127.0.0.1:8765/index.html');
  await page.waitForFunction(() => S.t > 0);
  check((await page.locator('#hud').textContent()).includes('TTC'), 'HUD trang đơn');
  check(errors.length === 0, errors.join('\n'));
  return { results, pause: 'PASS', seed: 'PASS', scenario: 'PASS', mobile: 'PASS', singlePage: 'PASS', errors };
}
