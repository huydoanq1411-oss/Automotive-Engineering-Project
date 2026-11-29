async page => {
  const errors=[],failedRequests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)failedRequests.push(response.url());});
  const check=(ok,message)=>{if(!ok)throw new Error(message);};
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('http://127.0.0.1:8765/city.html');
  await page.waitForFunction(()=>window.cityReady,null,{timeout:60000});
  check((await page.locator('h1').textContent())==='Xe tự lái','Updated title');
  check(await page.locator('.title-row p').count()===0,'Removed subtitle');
  check(await page.locator('.adas-strip > span').count()===5,'ADAS telemetry strip');
  check(await page.evaluate(()=>window.cityDebug.failures.length===0),'All local GLB models must load');
  await page.screenshot({path:'docs/img/city-desktop.png',fullPage:true});
  await page.locator('#destination').selectOption('24');
  check(await page.evaluate(()=>window.cityWorld.ego.ids.at(-1)===24),'Destination selection');
  await page.locator('#run').click();
  await page.waitForFunction(()=>window.cityWorld.ego.s>1);
  await page.locator('#run').click();
  const paused=await page.evaluate(()=>window.cityWorld.t);await page.waitForTimeout(180);
  check(await page.evaluate(t=>window.cityWorld.t===t,paused),'Pause freezes simulation time');
  await page.locator('#minimap [data-node]').first().click();
  check(await page.evaluate(()=>window.cityWorld.ego.ids.at(-1)===0),'Map click replans destination');
  await page.locator('[data-view="follow"]').click();
  await page.screenshot({path:'docs/img/city-follow.png',fullPage:true});
  for(const kind of ['red','train','vehicle']){
    await page.locator(`[data-scenario="${kind}"]`).click();
    // Fixed-step advancement tests the UI's real world without waiting minutes.
    await page.evaluate(kind=>{
      const w=window.cityWorld;w.running=false;
      if(kind==='train'){
        const cross=w.ego.path.crossings.find(c=>c.kind===kind),rail=w[kind];
        rail.pos=(rail.axis==='x'?cross.x:cross.z)-20;rail.speed=0;
      }
      for(let i=0;i<15*60;i++)window.CitySim.step(w);
    },kind);
    const expected=kind==='red'?'red-light':kind==='vehicle'?'vehicle':kind;
    await page.waitForFunction(reason=>window.cityWorld.ego.reason===reason,expected);
    check(await page.evaluate(()=>window.cityWorld.ego.v<.1),`${kind}: car stopped`);
    if(kind==='vehicle')await page.waitForFunction(()=>document.getElementById('aeb-status').dataset.active==='true');
    if(kind!=='red'){
      await page.waitForFunction(()=>document.getElementById('alert').dataset.level==='danger');
      await page.screenshot({path:`docs/img/city-${kind}-warning.png`,fullPage:true});
    }
  }
  await page.locator('#clear-obstacle').click();
  await page.waitForFunction(()=>window.cityWorld.ego.v>.5);
  await page.locator('#emergency').click();
  await page.waitForFunction(()=>window.cityWorld.ego.v===0,null,{timeout:10000});
  await page.locator('[data-signal="ew"]').click();
  check(await page.evaluate(()=>window.CitySim.phase(window.cityWorld)==='ew'),'Manual traffic lights');
  await page.locator('#reset').click();
  check((await page.locator('#emergency').textContent())==='Dừng khẩn cấp','Reset clears emergency button');
  check(await page.evaluate(()=>window.cityWorld.events.length===0),'Reset clears events');
  await page.setViewportSize({width:768,height:1024});
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Tablet no overflow');
  await page.screenshot({path:'docs/img/city-tablet.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Mobile no overflow');
  await page.screenshot({path:'docs/img/city-mobile.png',fullPage:true});
  check(errors.length===0,errors.join('\n'));check(failedRequests.length===0,failedRequests.join('\n'));
  return {models:await page.evaluate(()=>window.cityDebug.assets.size),destination:true,map:true,pause:true,scenarios:4,emergency:true,signals:true,responsive:true,errors,failedRequests};
}
