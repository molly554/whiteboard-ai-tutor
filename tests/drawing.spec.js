const {test, expect} = require('@playwright/test');
const {execFileSync} = require('node:child_process');
const {resolve} = require('node:path');

const topics = ['water', 'market', 'plot', 'circuit'];

async function open(page, topic, lang = 'en') {
  await page.goto('player/lab/?s=' + topic + '&lang=' + lang);
  await expect(page.locator('#teaching [data-id=heading]')).toBeVisible();
  await expect(page.locator('#lesson')).toHaveValue(topic);
}

async function gesture(page, from, to = from) {
  const board = page.locator('#board');
  await board.scrollIntoViewIfNeeded();
  const [a, b] = await board.evaluate((el, points) => points.map(([x, y]) => {
    const p = new DOMPoint(x, y).matrixTransform(el.getScreenCTM());
    return [p.x, p.y];
  }), [from, to]);
  await page.mouse.move(...a);
  await page.mouse.down();
  if (from !== to) await page.mouse.move(...b, { steps: 6 });
  await page.mouse.up();
}

async function check(page, verdict) {
  await page.locator('#check').click();
  await page.locator('#submit').click();
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind', verdict);
  await expect(page.locator('#resume')).toBeVisible();
}

test('B01 / B22 four bilingual scripts meet the player schema with stable object IDs', async ({page}) => {
  await page.goto('player/');
  await page.waitForFunction(() => window.__wb?.ready);
  const checks = await page.evaluate(async topics => {
    const {lesson,renderOps} = await import('../scenarios/drawing/lessons.mjs');
    return topics.map(topic => ['en','zh'].map(lang => {
      const course = lesson(topic,lang);
      checkShortLesson(course.steps);
      const start = renderOps(topic,lang,0), end = renderOps(topic,lang,2);
      if (!course.drawingLab || !course.task || !course.example || !course.title) throw Error(topic);
      if (!start.some(op => op.target) || JSON.stringify(start) !== JSON.stringify(end.slice(0,start.length)))
        throw Error('Unstable drawing ' + topic);
      return end.map(op => op.id);
    }));
  },topics);
  for (const [en,zh] of checks) expect(en).toEqual(zh);
});

test('B13 / B17 wrong and reversed water connections preserve ink and keep the label clear', async ({page}) => {
  await open(page, 'water', 'zh');
  await page.locator('#try').click();
  await gesture(page,[640,645],[955,645]); // unrelated writing across the first label slot
  await gesture(page,[350,405],[1250,280]);
  const ink = page.locator('#ink [data-mark]');
  await expect(ink).toHaveCount(2);
  const before = await ink.evaluateAll(nodes => nodes.map(n => n.getAttribute('d')));
  await expect(page.locator('#feedback')).toBeHidden();
  await check(page, 'corrected');
  await expect(page.locator('#answer')).toContainText('冷却');
  const guide = page.locator('#tutor [data-id=guide-link]');
  await expect(guide).toHaveAttribute('stroke-dasharray', /[0-9]/);
  expect(+await guide.getAttribute('y2')).toBeGreaterThan(415);
  const label = page.locator('#tutor [data-id=guide-label]');
  const offset = await label.evaluate(el => {
    const {y, height} = el.getBBox();
    return Math.min(Math.abs(645 - y), Math.abs(645 - y - height));
  });
  expect(offset).toBeGreaterThan(23);
  await page.locator('#visibility').click();
  await expect(guide).toBeVisible();
  await expect(ink.first()).toBeHidden();
  await page.locator('#visibility').click();
  expect(await ink.evaluateAll(nodes => nodes.map(n => n.getAttribute('d')))).toEqual(before);
  await page.locator('#restart').click();
  await page.locator('#try').click();
  await gesture(page,[1250,530],[350,405]);
  await check(page,'correct');
  await expect(page.locator('#tutor > *')).toHaveCount(0);
});

test('B14 compare supply and demand without replacing the observed crossing', async ({page}) => {
  await open(page,'market');
  await gesture(page,[455,554],[625,554]);
  await expect(page.locator('#check')).toBeDisabled();
  await expect(page.locator('#try')).toBeEnabled();
  await page.locator('#try').click();
  await check(page,'corrected');
  const crossing = page.locator('#teaching [data-id=crossing]');
  await expect(crossing).toHaveAttribute('cx','710');
  await expect(crossing).toHaveAttribute('cy','502');
  await expect(page.locator('#tutor [data-id=guide-equilibrium]')).toHaveAttribute('cx','710');
  await expect(page.locator('#tutor [data-id=guide-equilibrium]')).toHaveAttribute('cy','398');
  await expect(page.locator('#answer')).toHaveText(/supply right.*4.*6.*demand right.*6.*6/);
  await page.locator('#restart').click();
  await expect(page.locator('#try')).toBeDisabled();
  await gesture(page,[455,346],[625,346]);
  await page.locator('#try').click();
  await check(page,'correct');
  await expect(crossing).toHaveAttribute('cy','398');
  await expect(page.locator('#tutor > *')).toHaveCount(0);
});

test('B15 plot inverses and inclusive tolerances do not vary with display scale', async ({page}) => {
  await open(page,'plot');
  const verdicts = await page.evaluate(async () => {
    const {judge} = await import('../../scenarios/drawing/lessons.mjs');
    return [0.2,0.6,1.5].map(scale => [[2,4],[2,2],[1.8,4.2],[2.2,3.8],[2.21,4],[2,3.79]].map(([x,y]) => {
      const marks = [{kind:'point', points:[[760 + 195*x,700 - 90*y]]}];
      return judge('plot','en',{marks,scale}).verdict;
    }));
  });
  for (const row of verdicts) expect(row).toEqual(['correct','corrected','correct','correct','corrected','corrected']);
  await page.locator('#try').click();
  await gesture(page,[1150,520]);
  await check(page,'corrected');
  const dot = page.locator('#tutor [data-id=guide-point]');
  await expect(dot).toHaveAttribute('cx','1150');
  await expect(dot).toHaveAttribute('cy','340');
  expect(+await page.locator('#ink [data-mark]').getAttribute('cy')).toBeCloseTo(520,0);
});

test('B16 resolving an ambiguous meter endpoint keeps the original stroke', async ({page}) => {
  await open(page,'circuit');
  await expect(page.locator('#check')).toBeDisabled();
  await page.locator('#try').click();
  await gesture(page,[350,530],[1250,405]);
  await check(page,'clarify');
  await expect(page.locator('#tutor > *')).toHaveCount(0);
  await page.locator('[data-tool=ask]').first().click();
  await gesture(page,[1380,280]);
  await expect(page.locator('#dialog')).toBeVisible();
  await page.locator('#submit').click();
  await expect(page.locator('#feedback')).toHaveAttribute('data-kind','corrected');
  await expect(page.locator('#answer')).toContainText('voltmeter');
  await expect(page.locator('#ink [data-mark]')).toHaveCount(1);
  const target = page.locator('#tutor [data-id=guide-link]');
  await expect(target).toHaveCount(1);
  expect(+await target.getAttribute('y2')).toBeGreaterThan(415);
});

test('B21 32 independent traces replay in both languages at three scales', () => {
  const stdout = execFileSync(process.execPath, [resolve(__dirname, '../bench/drawing.mjs'), '--json']);
  const {rows,verdicts,integrity,errors} = JSON.parse(stdout);
  expect(errors).toEqual([]);
  expect(verdicts.traces).toEqual({passed:32,total:32});
  expect(verdicts.falsePositives).toEqual({errors:0,total:4});
  for (const id of topics) {
    const subset = rows.filter(r => r.id.startsWith(id + '-'));
    expect(subset.map(r => r.group)).toEqual(['correct','correct','error','error','ambiguous','ambiguous','unrelated','follow-up']);
    for (const row of subset) expect(row.variants).toHaveLength(3);
  }
  expect(Object.values(integrity).every(n => n === 0)).toBe(true);
});

test('B22 bilingual board text fits the canvas after all three steps', async ({page}) => {
  for (const topic of topics) for (const lang of ['en','zh']) {
    await open(page,topic,lang);
    await page.locator('#next').click();
    await page.locator('#next').click();
    const issues = await page.locator('#teaching').evaluate(g => {
      const texts = [...g.querySelectorAll('text')];
      const problems = [];
      for (const el of texts) {
        const b = el.getBBox();
        if (b.x < 0 || b.y < 0 || b.x+b.width > 1600 || b.y+b.height > 900) problems.push(el.dataset.id);
        const box = g.querySelector('rect[data-id="' + el.dataset.target + '"]')?.getBBox();
        if (box && (b.x < box.x || b.x+b.width > box.x+box.width || b.y < box.y || b.y+b.height > box.y+box.height))
          problems.push('outside ' + el.dataset.target);
      }
      return problems;
    });
    expect(issues, topic + ' ' + lang).toEqual([]);
  }
});
