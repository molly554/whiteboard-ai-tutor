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
