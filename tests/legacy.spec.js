const { test, expect } = require('@playwright/test');
const reference = require('../scenarios/index.json').scripts;
const widgets = require('../scenarios/interactive.json').scripts;
const reviews = require('../results/review/results.json');

async function waitForLesson(page, id) {
  await page.waitForFunction(key => window.__wb?.error ||
    (window.__wb?.ready && window.__wb.S?.entry.id === key &&
     document.querySelector('#status').hidden), id);
  expect(await page.evaluate(() => window.__wb.error)).toBeFalsy();
}

test('A14: lint and render eight reference lessons and four widget lessons', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const lessons = [...reference, ...widgets].filter(entry => /^(r1-|w[1-4]-)/.test(entry.id));
  expect(lessons).toHaveLength(12);
  await page.goto('player/?s=r1-seasons');
  await waitForLesson(page, 'r1-seasons');
  const lint = await page.evaluate(() => window.__wb.lintAll());
  for (const entry of lessons) {
    await test.step(entry.id, async () => {
      const lesson = require('../' + entry.file);
      expect(lint.find(row => row.id === entry.id)).toMatchObject({ hard: 0, steps: lesson.steps.length });
      if (await page.locator('#sel').inputValue() !== entry.id) {
        await page.locator('#sel').selectOption(entry.id);
        await waitForLesson(page, entry.id);
      }
      const start = await page.evaluate(() => window.__wb.getState());
      expect(start.atStep).toBe(lesson.atStep || 0);
      if (lesson.atStep) expect(start.objects.length).toBeGreaterThan(0);
      await page.locator('#finish').click();
      await expect(page.locator('#chips .done')).toHaveCount((lesson.atStep || 0) + lesson.steps.length);
      const state = await page.evaluate(() => window.__wb.getState());
      expect(state.objects.length).toBeGreaterThan(0);
      expect(state.student_events || []).toHaveLength(0);
      const widget = widgets.some(w => w.id === entry.id);
      await expect(page.locator('#pdf-export')).toHaveAttribute('aria-disabled', String(widget));
      if (!widget) return;
      await expect(page.locator('#pdf-export')).not.toHaveAttribute('href', /.+/);
      const [objectId, x, y] = {
        'w1-supply-demand.en': ['sd.e', 716, 408],  // Q=6, P=6
        'w2-predict-equilibrium.en': ['sd.mk', 630, 460], // unanswered marker at the old equilibrium
        'w3-seasons.en': ['se.earth', 560, 602], // northern autumn equinox
        'w4-seasons-ask.en': ['se.earth', 560, 358] // start of the second question
      }[entry.id];
      const point = await page.locator(`#layer [data-id="${objectId}"]`).evaluate(node => {
        const box = node.getBBox();
        return [box.x + box.width / 2, box.y + box.height / 2];
      });
      expect(point[0]).toBeCloseTo(x, 1);
      expect(point[1]).toBeCloseTo(y, 1);
      await expect(page.locator('#hit .whit').first()).toBeAttached();
    });
  }
  expect(errors).toEqual([]);
});

async function snapshot(page) {
  return page.evaluate(() => ({
    playback: window.__wb.playback, state: window.__wb.getState(),
    board: document.querySelector('#layer').innerHTML
  }));
}

// Chromium writes one uncompressed page dictionary per page, even when the content streams are compressed.
async function checkPrintedPages(preview, testInfo, id, count) {
  const pdf = await preview.pdf({
    path: testInfo.outputPath(id + '.pdf'), printBackground: true, preferCSSPageSize: true
  });
  const data = pdf.toString('latin1');
  expect(data.startsWith('%PDF-')).toBeTruthy();
  expect(data.match(/\/Type\s*\/Page\b/g)).toHaveLength(count);
  const boxes = [...data.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)];
  expect(boxes).toHaveLength(count);
  for (const [, width, height] of boxes) {
    expect(Math.abs(Number(width) - 841.89)).toBeLessThan(1);
    expect(Math.abs(Number(height) - 595.28)).toBeLessThan(1);
  }
}

for (const [id, lang, longText] of [
  ['r1-photosynthesis', 'zh', false], ['r1-pythagoras', 'en', true], ['r1-i2-demand-simpler', 'en', false]
]) {
  test(`A15: ${id} prints complete A4 landscape pages without changing the player`, async ({ page, context }, testInfo) => {
    const lesson = structuredClone(require(`../scenarios/${id}.json`));
    if (longText) {
      lesson.steps[0].say = 'Start.\n' + 'Check the area of each triangle. 核对每个三角形的面积。\n'.repeat(100) + 'End.';
      await context.route(`**/scenarios/${id}.json`, route => route.fulfill({ json: lesson }));
    }
    await page.goto(`player/?s=${id}&lang=${lang}`);
    await waitForLesson(page, id);
    await page.locator('#speed').selectOption('4');
    if (!lesson.atStep) {
      await page.locator('#next').click();
      await page.waitForFunction(() => window.__wb.playback.paused && window.__wb.playback.cursor === 1);
    }
    const before = await snapshot(page);
    const [preview] = await Promise.all([page.waitForEvent('popup'), page.locator('#pdf-export').click()]);
    await preview.waitForFunction(() => window.__pdfReady || !document.querySelector('#preview-error').hidden);
    await expect(preview.locator('#print-pdf')).toBeEnabled();
    const pages = preview.locator('.sheet');
    const count = await pages.count();
    const boards = lesson.steps.length + Number(!!lesson.atStep);
    await expect(preview.locator('.paper-board svg')).toHaveCount(boards);
    if (longText) expect(count).toBeGreaterThan(boards);
    else expect(count).toBe(boards);
    if (lesson.atStep) {
      await expect(pages.first()).toHaveAttribute('data-kind', 'context');
      await expect(pages.first().locator('.narration')).toHaveText(lesson.question);
      await expect(pages.first().locator('[data-id="shift"]')).toHaveCount(1);
      await expect(pages.nth(1).locator('[data-id="shift"]')).toHaveCount(0);
    }
    for (const [index, step] of lesson.steps.entries()) {
      const captions = await preview.locator(`.sheet[data-step="${index + 1}"] .narration`).allTextContents();
      expect(captions.join('')).toEqual([step.title, step.say].filter(Boolean).join('\n').trim());
    }
    expect(await preview.locator('.narration').evaluateAll(nodes =>
      nodes.every(n => n.scrollHeight <= n.clientHeight + 1))).toBeTruthy();
    await expect(preview.locator('.sheet__footer a')).toHaveCount(count);
    await checkPrintedPages(preview, testInfo, id, count);
    await preview.close();
    expect(await snapshot(page)).toEqual(before);
  });
}

test('Comparison cannot navigate to the default question before the module loads', async ({page}) => {
  let resume;
  const pending = new Promise(resolve => { resume = resolve; });
  await page.route('**/docs/assets/compare.js', async route => {
    await pending;
    await route.continue();
  });
  try {
    await page.goto('compare.zh.html?sc=r1-seasons', {waitUntil:'commit'});
    const link = page.locator('#language-link');
    await expect(link).toBeAttached();
    await expect(link).toBeHidden();
    expect(await link.getAttribute('href')).toBeNull();
  } finally { resume(); }
  await expect(page.locator('#language-link')).toBeVisible();
  await expect(page.locator('#language-link')).toHaveAttribute('href', /compare\.html\?sc=r1-seasons&/);
});

test('Comparison language links keep the selection while review data is pending or unavailable', async ({page}) => {
  const selection = { sc:'r1-supply-demand', cond:'mid', a:'sonnet-5.5', b:'gemini-4-argon' };
  // Hold the first response so a fast local server cannot hide the loading state.
  let fail;
  const pending = new Promise(resolve => { fail = resolve; });
  await page.route('**/results/review/results.json', async route => {
    await pending;
    await route.abort();
  });
  const query = new URLSearchParams({...selection, unrelated:'discard'});
  try {
    await page.goto('compare.html?' + query);
    await expect(page.locator('#loading')).toBeVisible();
    const url = new URL(await page.locator('#language-link').evaluate(a => a.href));
    expect(url.pathname).toMatch(/\/compare\.zh\.html$/);
    expect(Object.fromEntries(url.searchParams)).toEqual(selection);
  } finally { fail(); }
  await expect(page.locator('#load-error')).toBeVisible();
  await page.locator('#language-link').click();
  await expect(page.locator('#load-error')).toBeVisible();
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual(selection);
  const back = new URL(await page.locator('#language-link').evaluate(a => a.href));
  expect(back.pathname).toMatch(/\/compare\.html$/);
  expect(Object.fromEntries(back.searchParams)).toEqual(selection);
  await page.unroute('**/results/review/results.json');
  await page.locator('#retry-load').click();
  await expect(page.locator('#comparison-content')).toBeVisible();
  for (const [key,value] of Object.entries(selection)) await expect(page.locator('#'+key)).toHaveValue(value);
});

test('Comparison keeps both models and the scenario through replay and return', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const selection = { sc: 'r1-supply-demand', cond: 'low', a: 'sonnet-5.5', b: 'gemini-4-argon' };
  await page.goto('compare.html?' + new URLSearchParams(selection));
  await page.locator('#language-link').click();
  await expect(page.locator('#comparison-content')).toBeVisible();
  for (const side of ['a', 'b']) {
    const row = reviews.find(r => r.scenario === selection.sc && r.cond === selection.cond && r.model === selection[side]);
    await expect(page.locator(`#board-${side} .record-id`)).toContainText(row.id);
    const [replay] = await Promise.all([
      page.waitForEvent('popup'), page.locator(`#board-${side} .board-actions .primary`).click()
    ]);
    await waitForLesson(replay, row.run_id);
    expect(new URL(replay.url()).searchParams.get('lang')).toBe('zh');
    await replay.locator('#back-gallery').click();
    await expect(replay.locator('#comparison-content')).toBeVisible();
    for (const [key, value] of Object.entries(selection)) await expect(replay.locator('#' + key)).toHaveValue(value);
    await replay.close();
  }
});
