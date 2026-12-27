const {test,expect}=require('@playwright/test');
const data=require('../results/astra/data.json');
const ink=require('../results/astra/ink.json');
const path='results/astra/';
test('Astra pilot separates three first attempts, widgets and ink',async({page})=>{
  const calls=[];
  page.on('request',r=>calls.push({url:r.url(),method:r.method()}));
  expect(data.draft).toBe(false);
  expect(data.boards).toHaveLength(30);
  const standard=data.boards.filter(r=>r.suite==='v1');
  expect(standard).toHaveLength(24);
  for(const id of new Set(standard.map(x=>x.topic))){
    expect(standard.filter(x=>x.topic===id).map(x=>x.model)).toEqual(['astra','sol','flash']);
  }
  for(const row of data.boards){
    expect(row.reviews).toHaveLength(2);
    const passes=row.reviews.filter(r=>r.content&&r.match&&r.layout>=1&&!r.borderline&&(row.kind!=='interrupt'||r.answers));
    expect(row.votes).toBe(passes.length);
    expect(row.source===null).toBe(row.model==='astra');
    if(row.source)expect(row.source.endsWith('-low-'+row.topic+'-1')).toBeTruthy();
  }
  expect(ink).toHaveLength(36);
  expect(new Set(ink.map(x=>x.trial.split('/')[0])).size).toBe(32);
  for(const x of ink)expect(x.match).toBe(JSON.stringify(x.prediction)===JSON.stringify(x.reference));
  await page.goto(path);
  await expect(page.locator('article')).toHaveCount(3);
  await page.locator('#prev').click();
  await expect(page.locator('#topic')).toHaveValue('r1-i3-arrow-meaning');
  await page.locator('#next').click();
  await page.locator('#topic').selectOption('r1-supply-demand');
  await page.locator('#language').click();
  await expect(page.locator('#topic')).toHaveValue('r1-supply-demand');
  await expect(page.locator('html')).toHaveAttribute('lang','zh-CN');
  await page.locator('.preview').first().click();
  await expect(page.locator('#zoom')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#zoom')).not.toBeVisible();
  await page.locator('summary').first().click();
  await expect(page.locator('details[open]')).toHaveCount(1);
  await page.locator('.play').first().click();
  await page.waitForFunction(()=>window.__wb?.ready);
  await page.locator('#back-gallery').click();
  await expect(page.locator('#topic')).toHaveValue('r1-supply-demand');
  await page.setViewportSize({width:375,height:812});
  for(const [i,number] of [[0,3],[1,1],[2,0]]){
    await page.locator('#switch a').nth(i).click();
    await expect(page.locator('#main')).toBeVisible();
    await expect(page.locator('article')).toHaveCount(number);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  }
  const origin=new URL(page.url()).origin;
  expect(calls.filter(r=>r.method!=='GET'||new URL(r.url).origin!==origin||r.url.includes('/tutor/'))).toEqual([]);
  await expect(page.locator('tbody tr')).toHaveCount(36);
  await expect(page.locator('tr.issue')).toHaveCount(ink.filter(x=>!x.match).length);
});
test('Astra replays keep the two recorded drags and load on slow networks',async({page})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/widgets/seasons.js',async route=>{
    await new Promise(resolve=>setTimeout(resolve,510));
    await route.continue();
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const sc of ['w-i1','w-i2']){
    await page.goto('player/?dir=astra/&sc='+sc+'&run=astra-'+sc+'&from=astra&lang=en');
    await page.waitForFunction(()=>window.__wb?.ready||window.__wb?.error);
    const state=await page.evaluate(()=>({error:__wb.error,state:__wb.getState(),base:__wb.S.atStep}));
    expect(state.error).toBeFalsy();
    expect(state.base).toBe(sc==='w-i1'?4:2);
    expect(state.state.student_events).toHaveLength(1);
    expect(state.state.student_events[0].param).toBe(sc==='w-i1'?'supplyShift':'angle');
    await page.locator('#back-gallery').click();
    await expect(page.locator('#topic')).toHaveValue(sc);
  }
  expect(errors).toEqual([]);
});
