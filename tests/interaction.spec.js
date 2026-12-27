const { test, expect } = require('@playwright/test');

const prediction = 'w2-predict-equilibrium.en';
const free = 'w1-supply-demand.en';
const state = page => page.evaluate(() => window.__wb.getState());
const params = page => new URL(page.url()).searchParams;
const marker = page => page.locator('body.canDrag #hit circle.whit');
const right = [716, 408]; // Q=6 and P=6 on the lesson's axes
const wrong = [630, 356]; // Q=5 and P=7

async function ready(page) {
  await page.waitForFunction(() => window.__wb?.ready || window.__wb?.error);
  expect(await page.evaluate(() => window.__wb.error)).toBeFalsy();
}

async function open(page, query) {
  await page.goto('player/?' + query);
  await ready(page);
}

async function ask(page) {
  await open(page, 's=' + prediction);
  await page.evaluate(() => { speed = 200; });
  await page.locator('#play').click();
  await expect(marker(page)).toHaveCount(1, { timeout: 15000 });
  await page.waitForFunction(() => __wb.playback.paused && __wb.playback.cursor === 2);
  await page.locator('#board').scrollIntoViewIfNeeded();
}

async function screen(page, point) {
  return page.evaluate(([x, y]) => {
    const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#board').getScreenCTM());
    return { x: p.x, y: p.y };
  }, point);
}

async function dragMarker(page, destination) {
  const origin = await marker(page).boundingBox();
  const end = await screen(page, destination);
  await page.mouse.move(origin.x + origin.width / 2, origin.y + origin.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 3 });
}

const dot = page => page.evaluate(() => {
  const { cx, cy } = __wb.objs.get('sd.mk').spec;
  return { x: cx, y: cy, marker: widgets.get('sd').params.marker };
});

async function noAttempt(page, before) {
  expect(await dot(page)).toEqual(before);
  await expect(page.locator('#fb')).toHaveText('');
  expect(await state(page)).toMatchObject({ student_events: [], student_events_total: 0 });
  await expect(marker(page)).toHaveCount(1);
}

test('A01 a click and 4 CSS pixels leave a never-placed answer unset', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await ask(page);
  const before = await dot(page);
  expect(before.marker).toBeNull();
  await marker(page).click();
  await noAttempt(page, before);
  const { x, y } = await screen(page, [before.x, before.y]);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 4, y);
  await page.mouse.up();
  await noAttempt(page, before);
  expect(errors).toEqual([]);
});

test('A02 cancellation, blur and capture loss roll back even a correct preview', async ({ page }) => {
  await ask(page);
  const before = await dot(page);
  for (const reason of ['pointercancel', 'blur', 'lostpointercapture']) {
    await dragMarker(page, right);
    const preview = await dot(page);
    expect(Math.hypot(preview.x - right[0], preview.y - right[1])).toBeLessThan(4);
    await page.evaluate(reason => {
      const board = document.querySelector('#board');
      if (reason === 'blur') window.dispatchEvent(new Event('blur'));
      else if (reason === 'lostpointercapture') board.releasePointerCapture(1);
      else board.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true }));
    }, reason);
    // After releasePointerCapture the UA sends lostpointercapture before the next move.
    await page.mouse.move(5, 5);
    await noAttempt(page, before);
    await page.mouse.up();
    await noAttempt(page, before);
  }
});

test.describe('Touch input', () => {
  test.use({ hasTouch: true });

  test('A03 a second finger cancels either lift order and a fresh gesture works', async ({ page }) => {
    await ask(page);
    const before = await dot(page);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const start = { ...await screen(page, [before.x, before.y]), id: 1 };
    const end = { ...await screen(page, right), id: 1 };
    const second = { ...await screen(page, [820, 500]), id: 2 };
    await page.evaluate(() => {
      window.fingers = [];
      for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
        document.addEventListener(type, e => window.fingers.push([e.type, e.isPrimary]), true);
      }
    });
    // Chromium's touchEnd list names the fingers to lift.
    for (const firstUp of [end, second]) {
      await touch('touchStart', start);
      await touch('touchMove', end);
      expect((await dot(page)).x).toBeCloseTo(right[0], 0);
      await touch('touchStart', end, second);
      await touch('touchEnd', firstUp);
      await touch('touchEnd');
      await noAttempt(page, before);
    }
    const trace = await page.evaluate(() => window.fingers);
    expect(trace.filter(([t]) => t === 'pointerdown').map(([, p]) => p)).toEqual([true, false, true, false]);
    expect(trace.filter(([t]) => t === 'pointerup').map(([, p]) => p)).toEqual([true, false, false, true]);
    await touch('touchStart', start);
    await touch('touchMove', end);
    await touch('touchEnd');
    await expect(page.locator('#fb')).toHaveClass('ok');
    expect((await state(page)).student_events_total).toBe(1);
  });
});

function checkHiddenAnswer(snapshot) {
  const output = JSON.stringify(snapshot);
  expect(output).not.toMatch(/"(equilibrium|change|solution|target)"\s*:/);
  expect(output).not.toMatch(/"sd\.(?:e|el|g1[hvqp]|rd[pqdw])"/);
  expect(output).not.toMatch(/ΔP =|ΔQ =|P₂|Q₂/);
}

test('A04 wrong then correct generates exactly two ordered attempts with matching feedback', async ({ page }) => {
  await ask(page);
  checkHiddenAnswer(await state(page));
  await dragMarker(page, wrong);
  await page.mouse.up();
  await expect(page.locator('#fb')).toHaveClass('bad');
  await expect(page.locator('#fb')).toContainText('quantity did not change');
  await page.waitForFunction(() => document.querySelector('#hit circle')?.getAttribute('cy') === '356');
  const first = await state(page);
  checkHiddenAnswer(first);
  expect(first.student_events).toHaveLength(1);
  expect(first.student_events[0]).toMatchObject({
    widget: 'sd', param: 'marker', from: null, result: { matched: 'vertical-only', correct: false }
  });
  await dragMarker(page, right);
  await page.mouse.up();
  await expect(page.locator('#fb')).toHaveClass('ok');
  await expect(page.locator('#fb')).toContainText('both curves');
  await expect(page.locator('#hit circle')).toHaveCount(0);
  await page.locator('#board').dispatchEvent('lostpointercapture', { pointerId: 1 });
  const after = await state(page);
  expect(after.student_events_total).toBe(2);
  expect(after.student_events).toHaveLength(2);
  const [a, b] = after.student_events;
  expect(a).toEqual(first.student_events[0]);
  expect(b).toMatchObject({
    widget: 'sd', param: 'marker', from: { x: wrong[0], y: wrong[1] },
    result: { matched: 'correct', correct: true }
  });
  for (const [ev, [x, y]] of [[a, wrong], [b, right]]) {
    expect(Math.hypot(ev.to.x - x, ev.to.y - y)).toBeLessThan(4);
  }
  expect([a.seq, b.seq]).toEqual([1, 2]);
  expect(after.widgets[0].state.equilibrium).toEqual({ price: 6, quantity: 6 });
});

test('A05 export includes only complete lines and their own bounds', async ({ page }) => {
  await open(page, 's=r1-seasons');
  const { early, first, full, expected } = await page.evaluate(async () => {
    // The capture engine gives a repeatable frame on each side of the line break.
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    const read = () => {
      document.querySelector('#export').click();
      return JSON.parse(document.querySelector('#statetxt').value);
    };
    let early, first, expected;
    CAP = { dt: 5, frame: async () => {
      const [a, b] = __wb.objs.get('title').texts;
      if (!early && a.hasAttribute('clip-path')) early = read();
      if (!first && !a.hasAttribute('clip-path') && b.hasAttribute('clip-path')) {
        first = read();
        const { x, y, width, height } = a.getBBox();
        expected = [x, y, width, height].map(Math.round);
      }
    }};
    try {
      await doOp({ op: 'write', id: 'title', x: 100, y: 100, size: 46,
        text: 'Visible line\nUNSEEN second line is much longer' }, 1, TOKEN);
      return { early, first, full: read(), expected };
    } finally { CAP = null; }
  });
  expect(early.objects).toEqual([]);
  expect(JSON.stringify(early)).not.toMatch(/Visible|UNSEEN|bbox/);
  expect(JSON.stringify(first)).not.toContain('UNSEEN');
  expect(first.objects).toEqual([expect.objectContaining({ text: 'Visible line', bbox: expected })]);
  expect(full.objects[0]).toMatchObject({
    id: 'title', type: 'write', step: 1, color: 'ink', text: 'Visible line\nUNSEEN second line is much longer'
  });
  expect(full.objects[0].bbox[2]).toBeGreaterThan(expected[2]);
  expect(full.objects[0].bbox[3]).toBeGreaterThan(expected[3]);
});

test('A06 pausing during drawing, erasing and a morph exposes no unfinished state', async ({ page }) => {
  await open(page, 's=' + free);
  const { line, erase, morph } = await page.evaluate(async () => {
    // First frame runs at normal speed, then hold it and inspect the same export API.
    async function inspect(op, progress) {
      speed = 1;
      const task = doOp(op, 1, TOKEN);
      await frame();
      await frame();
      paused = true;
      await frame();
      const during = structuredClone(__wb.getState());
      const actual = progress();
      speed = 200;
      paused = false;
      await task;
      return { during, actual, after: structuredClone(__wb.getState()) };
    }
    const line = await inspect({ op: 'line', id: 'edge', x1: 100, y1: 120, x2: 1234, y2: 120 },
      () => +objs.get('edge').strokes[0].el.getAttribute('stroke-dashoffset'));
    const erase = await inspect({ op: 'erase', ids: ['edge'] }, () => +objs.get('edge').g.style.opacity);
    const widget = { op: 'widget', id: 'sd', kind: 'supply-demand' };
    INSTANT = true;
    try { await doOp(widget, 1, TOKEN); } finally { INSTANT = false; }
    const morph = await inspect({ ...widget, params: { demandShift: 2 } }, () => objs.get('sd.d').spec.x1);
    return { line, erase, morph };
  });
  expect(line.actual).toBeGreaterThan(0);
  expect(line.actual).toBeLessThan(1136);
  expect(line.during.objects).toEqual([]);
  expect(JSON.stringify(line.during)).not.toContain('1234');
  expect(line.after.objects[0]).toMatchObject({ id: 'edge', type: 'line' });
  expect(line.after.objects[0].bbox[2]).toBeGreaterThanOrEqual(1134);
  expect(erase.actual).toBeGreaterThan(0);
  expect(erase.actual).toBeLessThan(1);
  expect(erase.during.objects).toEqual([]);
  expect(erase.after.objects).toEqual([]);
  expect(morph.actual).toBeGreaterThan(200 + 86 * 0.3);
  expect(morph.actual).toBeLessThan(200 + 86 * 2.3);
  expect(morph.during.widgets).toEqual([]);
  expect(morph.during.student_events).toEqual([]);
  checkHiddenAnswer(morph.during);
  expect(morph.after.widgets[0]).toMatchObject({
    params: { demandShift: 2 }, state: { equilibrium: { price: 6, quantity: 6 } }
  });
  expect(morph.after.objects.map(o => o.id)).toContain('sd.el');
});

async function shiftDemand(page, dx) {
  const [x, y] = await page.locator('body.canDrag #hit line.whit').first().evaluate(el => {
    const p = el.getPointAtLength(el.getTotalLength() * 0.25);
    return [p.x, p.y];
  });
  const from = await screen(page, [x, y]);
  const to = await screen(page, [x + dx, y]);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y);
  await page.mouse.up();
}

test('A07 final board preserves all attempts, replay and switching reset them', async ({ page }) => {
  await open(page, 's=' + free);
  await page.locator('#finish').click();
  const scripted = await state(page);
  for (let i = 0; i < 12; i++) await shiftDemand(page, i % 2 ? 55 : -70);
  const explored = await state(page);
  expect(explored.widgets[0].state.demand_shift).not.toBe(scripted.widgets[0].state.demand_shift);
  expect(explored).toMatchObject({ student_events_total: 12, student_events_truncated: true });
  expect(explored.student_events.map(e => e.seq)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  await page.locator('#finish').click();
  expect(await state(page)).toMatchObject({
    widgets: scripted.widgets, objects: scripted.objects, student_events_total: 12,
    student_events_truncated: true, student_events: explored.student_events
  });
  expect(await page.evaluate(() => studentEvents.length)).toBe(12);
  await page.locator('#advanced-title').click();
  await page.locator('#replay').click();
  expect(await state(page)).toMatchObject({ student_events_total: 0, student_events_truncated: false });
  await page.locator('#finish').click();
  await shiftDemand(page, -70);
  expect((await state(page)).student_events[0].seq).toBe(1);
  await page.locator('#sel').selectOption('r1-pythagoras');
  await expect(page.locator('#sel')).toBeEnabled();
  expect(await state(page)).toMatchObject({
    script: 'r1-pythagoras', widgets: [], student_events_total: 0, student_events: []
  });
});

test('A11 seasons feedback, displayed values and exported readings agree at 40°N', async ({ page }) => {
  await open(page, 's=w4-seasons-ask.en');
  const cases = [
    [140, 'summer', 'winter', 68, 14.1], [180, 'summer', 'winter', 74, 14.9],
    [90, 'autumn', 'spring', 50, 12], [270, 'spring', 'autumn', 50, 12],
    [0, 'winter', 'summer', 27, 9.1]
  ];
  for (const [deg, north, south, elevation, hours] of cases) {
    for (const ask of ['north-summer', 'south-summer']) {
      const { feedback, summary, displayed } = await page.evaluate(({ deg, ask }) => {
        const def = WIDGETS.seasons;
        const p = { ...def.defaults, ask, angle: deg * Math.PI / 180 };
        return {
          feedback: def.expand(p).handles[0].onDrop(p), summary: def.summary(p),
          displayed: def.expand({ ...p, answered: true }).ops.find(o => o.id === 'r3').text
        };
      }, { deg, ask });
      expect(feedback.ok).toBe((ask === 'north-summer' ? north : south) === 'summer');
      expect(summary).toMatchObject({
        season_north: north, season_south: south, noon_sun_angle_40N_deg: elevation, day_length_40N_h: hours
      });
      for (const text of [feedback.say, displayed]) {
        expect(text).toContain(elevation + '°');
        expect(text).toContain(hours.toFixed(1) + ' h');
      }
      expect(/longest|highest/i.test(feedback.say)).toBe(deg === 180);
    }
  }
});

for (const lang of ['en', 'zh']) {
  test('A13 ' + lang + ' switch, refresh and Next at the end advance exactly one step', async ({ page }) => {
    await open(page, 's=r1-seasons&lang=' + lang);
    await page.locator('#sel').selectOption('r1-pythagoras');
    await expect(page.locator('#sel')).toBeEnabled();
    expect(params(page).get('s')).toBe('r1-pythagoras');
    await page.reload();
    await ready(page);
    expect((await state(page)).script).toBe('r1-pythagoras');
    await expect(page.locator('#sel')).toHaveValue('r1-pythagoras');
    await expect(page.locator('html')).toHaveAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
    await expect(page.locator('#auto')).toBeChecked();
    await page.locator('#finish').click();
    expect((await state(page)).atStep).toBe(await page.evaluate(() => __wb.S.steps.length));
    await page.evaluate(() => { speed = 200; });
    await page.locator('#next').click();
    await expect.poll(() => state(page).then(s => s.atStep)).toBe(1);
    expect(await page.evaluate(() => __wb.playback.paused)).toBe(true);
    expect((await state(page)).objects.every(o => o.step === 1)).toBe(true);
    await expect(page.locator('#chips .done')).toHaveCount(1);
  });
}

test('A13 a failed or late lesson load cannot displace a successful one', async ({ page }) => {
  await open(page, 's=r1-seasons&lang=zh');
  await page.locator('#finish').click();
  const before = await state(page);
  await page.route('**/scenarios/r1-pythagoras.json', route => route.fulfill({ status: 503 }));
  await page.locator('#sel').selectOption('r1-pythagoras');
  await expect(page.locator('#status.error')).toBeVisible();
  await expect(page.locator('#sel')).toHaveValue('r1-seasons');
  await expect(page.locator('#play')).toBeEnabled();
  expect(params(page).get('s')).toBe('r1-seasons');
  expect(await state(page)).toEqual(before);

  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const pattern = '**/scenarios/r1-quadratic.json';
  await page.route(pattern, async route => { await gate; await route.continue(); });
  const started = page.waitForRequest(pattern);
  await page.evaluate(() => { window.oldRequest = __wb.loadEntry('r1-quadratic'); });
  await started;
  expect(params(page).get('s')).toBe('r1-seasons');
  try {
    await page.evaluate(() => __wb.loadEntry('r1-photosynthesis'));
  } finally {
    release();
  }
  await page.evaluate(() => window.oldRequest);
  expect((await state(page)).script).toBe('r1-photosynthesis');
  await expect(page.locator('#sel')).toHaveValue('r1-photosynthesis');
  expect(params(page).get('s')).toBe('r1-photosynthesis');
  expect(params(page).get('lang')).toBe('zh');
});

test('A13 comparison replay preserves both models, condition and language on return', async ({ page }) => {
  const selection = { sc: 'r1-pythagoras', cond: 'low', a: 'gemini-4-argon', b: 'sonnet-5.5' };
  await page.goto('compare.zh.html?' + new URLSearchParams(selection));
  const replay = page.locator('#board-a .board-actions .primary');
  const popup = page.waitForEvent('popup');
  await replay.click();
  const player = await popup;
  await ready(player);
  expect(params(player).get('from')).toBe('compare');
  expect(params(player).get('run')).toContain(selection.sc);
  expect((await state(player)).script).toBe(params(player).get('run'));
  await player.locator('#back-gallery').click();
  await expect(player).toHaveURL(/compare\.zh\.html\?/);
  for (const [key, value] of Object.entries(selection)) expect(params(player).get(key)).toBe(value);
});

test('A13 legacy recording URLs honor dir, board and PDF rendering modes', async ({ page }) => {
  const widget = { run: 'wmain-gemini-3.8-flash-w-l1-2', sc: 'w-l1', dir: 'widgets/', board: '1' };
  await open(page, new URLSearchParams(widget));
  await expect(page.locator('body')).toHaveClass(/boardonly/);
  const final = await state(page);
  expect(final.script).toBe(widget.run);
  expect(final.atStep).toBe(await page.evaluate(() => __wb.S.steps.length));
  expect(final.widgets).toHaveLength(1);
  expect(Object.fromEntries(params(page))).toMatchObject(widget);
  const pdf = { run: 'main-or-gemini-4-argon-low-r1-pythagoras-3', sc: 'r1-pythagoras', pdf: '1' };
  await open(page, new URLSearchParams(pdf));
  await expect(page.locator('body')).toHaveClass(/boardonly/);
  expect(await state(page)).toMatchObject({ script: pdf.run, atStep: 0, objects: [] });
  expect(await page.evaluate(() => __wb.playback.running)).toBe(false);
  expect(Object.fromEntries(params(page))).toMatchObject(pdf);
  const snapshotCounts = await page.evaluate(async () => {
    const { snapshots } = await __wb.lessonSnapshots();
    return { actual: snapshots.length, expected: __wb.S.steps.length, last: snapshots.at(-1).objectIds.length };
  });
  expect(snapshotCounts.actual).toBe(snapshotCounts.expected);
  expect(snapshotCounts.last).toBeGreaterThan(0);
});
