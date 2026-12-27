const {test, expect}=require('@playwright/test');
const lab='player/lab/';
async function open(page,id='water',lang='en'){
  await page.goto(lab+'?s='+id+'&lang='+lang);
  await expect(page.locator('#board')).toHaveAttribute('data-tool','ask');
}
async function gesture(page,x1,y1,x2=x1,y2=y1){
  const rect=await page.locator('#board').boundingBox();
  const at=(x,y)=>[rect.x+x*rect.width/1600,rect.y+y*rect.height/900];
  await page.mouse.move(...at(x1,y1));
  await page.mouse.down();
  if(x1!==x2||y1!==y2)await page.mouse.move(...at(x2,y2),{steps:6});
  await page.mouse.up();
}
async function check(page,q){
  await page.click('#check');
  if(q)await page.fill('#question',q);
  await page.click('#submit');
}
test('B01 B24: both galleries and the course selector lead to the same public lab',async({page})=>{
  for(const [file,lang] of [['index.html','en'],['gallery.zh.html','zh']]){
    await page.goto(file);
    await page.locator('.hero-actions a[href*="lab/"]').click();
    await expect(page.locator('#lesson')).toHaveValue('water');
    await expect(page.locator('#mode')).toHaveText(lang==='zh'?'规则演示':'Rule-based demo');
    await expect(page.locator('#board')).toHaveAttribute('data-tool','ask');
  }
  await page.goto('player/?s=r1-seasons');
  await page.locator('#sel').selectOption('drawing-lab');
  await expect(page.locator('#lesson')).toHaveValue('water');
  await expect(page.locator('[href*="pdf"]')).toHaveCount(0);
});
test('B07 B08 B10: one draft, text before drawing, unsupported inputs and one-layer close',async({page})=>{
  await open(page);
  await page.click('#play');
  await page.click('#ask');
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','false');
  await page.click('#close');
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','true');
  await gesture(page,140,325);
  await page.fill('#question','write a book');
  await gesture(page,1430,345);
  await expect(page.locator('#question')).toHaveValue('write a book');
  await page.click('#submit');
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','clarify');
  await expect(page.locator('#tutor > *')).toHaveCount(0);
  await page.click('#example');await page.click('#submit');
  await expect(page.locator('#tutor > *')).toHaveCount(0);
  await page.click('#supplement');
  await expect(page.locator('#tutor > *')).toHaveCount(2);
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','false');
  await page.waitForTimeout(10100);
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','false');
  await page.click('#resume');
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','true');
});
test('B11 B12 B13: public correction preserves the line, language and exact resume step',async({page})=>{
  await open(page);await page.click('#try');await gesture(page,350,405,1250,280);
  await check(page,'这条线对吗，用中文讲');
  await expect(page.locator('#answer')).toContainText('凝结');
  await expect(page.locator('#ink [data-mark]')).toHaveCount(1);
  await expect(page.locator('#tutor [data-id=guide-link]')).toHaveCount(1);
  await page.click('#ask');await page.fill('#question','Change the whole lesson to Chinese');
  await page.click('#submit');await expect(page.locator('#dialog')).toBeVisible();
  await page.click('#why');await page.click('#submit');
  await expect(page.locator('#tutor [data-id=guide-link]')).toHaveCount(1);
  await page.click('#resume');
  if(await page.locator('#play').getAttribute('aria-pressed')==='false') await page.click('#resume');
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#stepTitle')).toContainText('Step 2',{timeout:18000});
  await expect(page.locator('#caption')).toContainText('glass');
  await page.reload();
  await expect(page.locator('#stepTitle')).toContainText('Step 2');
  await expect(page.locator('#caption')).toContainText('glass');
  await expect(page.locator('#ink [data-mark]')).toHaveCount(1);
  await expect(page.locator('#tutor [data-id=guide-link]')).toHaveCount(1);
});
test('B14: only check a deliberately selected curve move',async({page})=>{
  await open(page,'market','zh');
  for(const [y,kind] of [[554,'corrected'],[346,'correct']]){
    await page.click('#restart');
    await gesture(page,455,y,625,y);
    await expect(page.locator('#check')).toBeDisabled();
    await expect(page.locator('#feedback')).toBeHidden();
    await page.click('#try');await check(page);
    await expect(page.locator('#feedback')).toHaveAttribute('data-kind',kind);
    if(kind==='corrected')await expect(page.locator('#answer')).toContainText('价格 4');
  }
});
test('B15 B17: new graph mark is checked without erasing the previous mark',async({page})=>{
  await open(page,'plot');await page.click('#try');await gesture(page,1150,520);
  await check(page);await expect(page.locator('#feedback')).toHaveAttribute('data-kind','corrected');
  await page.waitForFunction(()=>!document.querySelector('#resume').hidden);
  await gesture(page,1150,340);await check(page);
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','correct');
  await expect(page.locator('#ink [data-mark]')).toHaveCount(2);
  await page.click('#visibility');await expect(page.locator('#tutor ellipse').first()).toBeVisible();
});
test('B16: clarify an ambiguous end, then verify the corrected target',async({page})=>{
  await open(page,'circuit');
  await page.click('#try');await gesture(page,350,280,1250,405);
  await check(page);
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','clarify');
  await expect(page.locator('#tutor > *')).toHaveCount(0);
  await page.click('button[data-tool=ask]');await gesture(page,1380,260);
  await expect(page.locator('#dialog')).toBeVisible();await page.click('#submit');
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','correct');
});
test('B18: static mode keeps selection, answer, and question off the network',async({page})=>{
  const external=[];
  page.on('request',r=>{if(r.method()!=='GET'||r.url().includes('/tutor/')&&!r.url().endsWith('.js'))external.push(r.url());});
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}}));
  await open(page);await page.click('#try');await gesture(page,1250,530,350,405);await check(page);
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','correct');
  await page.click('#share');const copied=new URL(await page.evaluate(()=>window.copied));
  expect([...copied.searchParams.keys()]).toEqual(['s','lang']);
  expect(external).toEqual([]);
});
