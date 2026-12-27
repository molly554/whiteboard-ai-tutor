const {test, expect} = require('@playwright/test');
const {spawn} = require('node:child_process');
const path = require('node:path');
const {createInterface} = require('node:readline');

// Keep this independent of the benchmark server, the gallery server and any API key.
let proc, lab;
test.beforeAll(async () => {
  proc = spawn('python', ['tutor_server.py', '--port', '0', '--mock'], {
    cwd:path.resolve(__dirname, '..'), windowsHide:true,
    env:{...process.env, OPENROUTER_API_KEY:''}, stdio:['ignore', 'pipe', 'inherit']
  });
  lab = await new Promise((resolve, reject) => {
    proc.once('error', reject);
    proc.once('exit', () => reject(Error('Local mock did not start')));
    createInterface({input:proc.stdout}).once('line', resolve);
  });
  expect(lab).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/player\/lab\/\?model=1$/);
});
test.afterAll(() => proc?.kill());

async function open(page, id='water', simulation=true) {
  const url = new URL(lab);
  if (!simulation) url.searchParams.delete('model');
  url.searchParams.set('s', id);
  await page.goto(url.href);
  await expect(page.locator('#mode')).toContainText(simulation ? 'Local simulation' : 'Rule-based demo');
}

async function draw(page, ...coords) {
  const [start, end] = await page.locator('#board').evaluate((svg, points) =>
    points.map(([x,y]) => {
      const p = new DOMPoint(x,y).matrixTransform(svg.getScreenCTM());
      return [p.x,p.y];
    }), coords);
  await page.mouse.move(...start);
  await page.mouse.down();
  if (end) await page.mouse.move(...end, {steps:8});
  await page.mouse.up();
}

async function prepare(page, id='water') {
  if (id !== 'market') await page.click('#try');
  if (id === 'water') {
    await draw(page,[200,700],[420,700]); // An unselected personal mark.
    await draw(page,[360,400],[1200,260]);
  } else if (id === 'circuit') await draw(page,[360,280],[1200,500]);
  else if (id === 'plot') await draw(page,[1150,520]);
  else {
    await draw(page,[455,554],[625,554]);
    await page.click('#try');
  }
  await page.click('#check');
  await page.fill('#question', 'Check');
  await page.click('#submit');
}

test('B18 normal lab keeps all four attempts on the device', async ({page}) => {
  const unexpected = [];
  page.on('request', r => {
    if (r.method() !== 'GET' || !r.url().startsWith(new URL(lab).origin + '/') ||
        r.url().includes('/tutor/config') || r.url().includes('/tutor/check')) unexpected.push(r.url());
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:value => { window.copied = value; }}});
  });
  for (const id of ['water', 'circuit', 'plot', 'market']) {
    await open(page,id,false);
    await prepare(page,id);
    await expect(page.locator('#feedback')).toHaveAttribute('data-kind','corrected');
    await page.click('#share');
    expect(await page.evaluate(() => window.copied)).toBe(new URL(lab).origin + '/player/lab/?s=' + id + '&lang=en');
  }
  expect(unexpected).toEqual([]);
});

test('B19 refuse and confirm on the real page using the dedicated loopback mock', async ({page}) => {
  const requests = [];
  page.on('request', r => { if (r.method() === 'POST') requests.push(r); });
  for (const id of ['water', 'circuit', 'plot', 'market']) {
    await open(page,id);
    const before = requests.length;
    await prepare(page,id);
    await expect(page.locator('#consent')).toContainText('Local mock');
    if (id === 'water') await page.keyboard.press('Escape');
    else await page.click('#decline');
    await expect(page.locator('#consent')).toBeHidden();
    await expect(page.locator('#question')).toHaveValue('Check');
    expect(requests).toHaveLength(before);
    await page.click('#submit');
    await page.click('#approve');
    await expect(page.locator('#feedback')).toHaveAttribute('data-kind','corrected');
    await expect(page.locator('#history li')).toHaveCount(1);
    expect(requests).toHaveLength(before+1);
    const r = requests.at(-1);
    expect(r.url()).toBe(new URL('/tutor/check',lab).href);
    expect(r.headers()['x-wb-confirmed']).toBe('1');
    expect(r.headers()).not.toHaveProperty('authorization');
    const payload = r.postDataJSON();
    expect(Object.keys(payload).sort()).toEqual(['action','actionId','allowedTargets','attemptId',
      'lang','lesson','marks','question','step','target','visible']);
    expect(payload.lesson).toBe(id);
    expect(payload.visible.length).toBeGreaterThan(0);
    expect(payload.marks).toHaveLength(id === 'market' ? 0 : 1);
    if (id === 'water') expect(payload.marks[0].id).toBe('m2');
    if (id === 'market') expect(payload.action).toEqual({
      curve:'supply',from:{supply:0,demand:0},to:{supply:2,demand:0}
    });
  }
});

test('B19 missing service requires an explicit switch to rules', async ({page}) => {
  const posts = [];
  page.on('request', r => { if (r.method() === 'POST') posts.push(r.url()); });
  await page.route('**/tutor/config', route => route.fulfill({json:{
    enabled:false,mode:'off',recipient:'',model:''
  }}));
  await page.goto(lab);
  await expect(page.locator('#mode')).toContainText('Service unavailable');
  await prepare(page);
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','error');
  await expect(page.locator('#history li, #tutor > *')).toHaveCount(0);
  await page.click('#useRules');
  await expect(page.locator('#mode')).toContainText('Rule-based demo');
  await expect(page.locator('#question')).toHaveValue('Check');
  await page.click('#submit');
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','corrected');
  expect(posts).toEqual([]);
});

function receipt(p) {
  return {actionId:p.actionId, attemptId:p.attemptId, target:p.target,
    verdict:'corrected', evidence:{targets:['vapor','evaporation']}};
}

test('B20 malformed replies retain selection and draft, only a fresh retry succeeds', async ({page}) => {
  const calls = [];
  const invalid = [
    () => '{',
    body => ({...body, target:'unknown'}),
    body => ({...body, verdict:'correct'}),
    body => ({...body, evidence:{targets:['vapor','condensation']}}),
    body => ({...body, evidence:{...body.evidence, ops:[]}}),
    body => ({...body, text:'Unauthorized text'}),
    body => ({...body, attemptId:calls[0].attemptId}),
    body => ({...body, actionId:'different'}),
    () => ' '.repeat(65537)
  ];
  await page.route('**/tutor/check', async route => {
    const request = route.request().postDataJSON();
    calls.push(request);
    const reply = (invalid.shift() ?? (v=>v))(receipt(request));
    await route.fulfill({contentType:'application/json', body:typeof reply === 'string' ? reply : JSON.stringify(reply)});
  });
  await open(page);
  await prepare(page);
  const count = invalid.length;
  for (let i=0; i<count; i++) {
    await page.click('#approve');
    await expect(page.locator('#feedback')).toHaveAttribute('data-kind','error');
    await expect(page.locator('#submit')).toBeEnabled();
    await expect(page.locator('#question')).toHaveValue('Check');
    await expect(page.locator('#history li, #tutor > *')).toHaveCount(0);
    await page.click('#submit');
  }
  await page.locator('#approve').evaluate(b => { b.click(); b.click(); });
  await expect(page.locator('#history li')).toHaveCount(1);
  expect(calls).toHaveLength(count+1);
  expect(new Set(calls.map(c=>c.actionId)).size).toBe(1);
  expect(new Set(calls.map(c=>c.attemptId)).size).toBe(calls.length);
  for (const call of calls) expect(call.marks).toEqual(calls[0].marks);
});

test('B20 total deadline expires and no automatic retry is made', async ({page}) => {
  const pending = [];
  await page.clock.install();
  await page.route('**/tutor/check', route => { pending.push(route); });
  await open(page);
  await prepare(page);
  await page.click('#approve');
  await expect.poll(() => pending.length).toBe(1);
  await page.clock.fastForward(20001);
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','error');
  await expect(page.locator('#question')).toHaveValue('Check');
  await page.clock.fastForward(20001);
  expect(pending).toHaveLength(1);
  await pending[0].abort().catch(()=>{});
});

for (const change of ['close','undo','lesson']) {
  test('B20 a late reply cannot apply after ' + change, async ({page}) => {
    let pending;
    await page.route('**/tutor/check', route => { pending=route; });
    await open(page);
    await prepare(page);
    await page.click('#approve');
    await expect.poll(() => !!pending).toBe(true);
    if (change === 'lesson') {
      await page.selectOption('#lesson','circuit');
      await page.waitForURL(/s=circuit/);
    } else await page.click('#'+change);
    await pending.fulfill({json:receipt(pending.request().postDataJSON())}).catch(()=>{});
    await expect(page.locator('#history li, #tutor > *')).toHaveCount(0);
    await expect(page.locator('#ink [data-mark]')).toHaveCount(change==='lesson'?0:change==='undo'?1:2);
  });
}

test('B20 reject duplicate sends and a transport that ignores cancellation', async ({page}) => {
  await open(page);
  const result = await page.evaluate(async () => {
    const {createAdapter} = await import('/player/tutor/adapter.js');
    const adapter = createAdapter(), pending = [];
    window.fetch = (_, options) => new Promise(resolve => {
      const {actionId,attemptId,target} = JSON.parse(options.body);
      pending.push(() => resolve(Response.json({
        actionId,attemptId,target,verdict:'corrected',evidence:{targets:['parabola'],point:[2,2]}
      })));
    });
    const send = (actionId, signal) => adapter.send({
      actionId,lesson:'plot',lang:'en',step:1,question:'Check',target:'',action:null,
      visible:['y=x²'],allowedTargets:['parabola'],
      marks:[{id:'m1',kind:'point',points:[[1150,520]],color:'#b44935'}],
      observed:{verdict:'corrected',evidence:{targets:['parabola'],point:[2,2]}}
    }, {signal}).then(()=>'applied', ()=>'rejected');
    const signal = new AbortController();
    const old = send('a1'), duplicate = send('a1'), canceled = send('a2',signal.signal);
    signal.abort();
    const newest = send('a3');
    pending.reverse().forEach(f=>f());
    const statuses = await Promise.all([old,duplicate,canceled,newest]);
    statuses.push(await send('a3'));
    return {statuses, n:pending.length};
  });
  expect(result).toEqual({statuses:['rejected','rejected','rejected','applied','rejected'],n:3});
});
