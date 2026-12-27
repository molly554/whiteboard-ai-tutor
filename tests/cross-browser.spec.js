const { test, expect } = require('@playwright/test');
test('open, switch, resume and restart one step on a narrow screen', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('player/?lang=zh&s=r1-seasons');
  await page.waitForFunction(()=>window.__wb?.ready);
  await page.locator('#sel').selectOption('r1-supply-demand');
  await expect(page).toHaveURL(/s=r1-supply-demand/);
  await page.locator('#finish').click();
  await page.waitForFunction(()=>__wb.playback.cursor===__wb.S.steps.length);
  await page.evaluate(()=>{speed=100;});
  await page.locator('#next').click();
  await page.waitForFunction(()=>__wb.playback.paused&&__wb.playback.cursor===1);
  await page.locator('#play').click();
  await page.waitForFunction(()=>__wb.playback.cursor>1);
  await page.reload();
  await page.waitForFunction(()=>window.__wb?.ready);
  expect(await page.locator('#sel').inputValue()).toBe('r1-supply-demand');
});

test('B01 B13 RB: draw, check and resume from the mobile gallery', async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('gallery.zh.html');
  await page.locator('.hero-actions a[href*="lab/"]').click();
  await expect(page.locator('#mode')).toHaveText('规则演示');
  await page.click('#try');
  const box=await page.locator('#board').boundingBox();
  const pos=(x,y)=>[box.x+x*box.width/1600,box.y+y*box.height/900];
  await page.mouse.move(...pos(350,405));await page.mouse.down();
  await page.mouse.move(...pos(1250,280),{steps:7});await page.mouse.up();
  await page.click('#check');await page.click('#submit');
  await expect(page.locator('#answer')).toContainText('凝结');
  await expect(page.locator('#ink [data-mark]')).toHaveCount(1);
  await expect(page.locator('#tutor [data-id=guide-link]')).toHaveCount(1);
  await page.click('#resume');
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
