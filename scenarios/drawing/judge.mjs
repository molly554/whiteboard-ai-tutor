import { boxes, config, curve, equilibrium, line, localize, marketAt, number, plotAt, ring, write } from './board.mjs';

const goodPoint = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const result = (verdict, text, evidence = { targets: [] }, ops = []) => ({ verdict, text, evidence, ops });
const ignore = t => result('ignore', t('No clear answer selected. Choose your line, point or curve move.',
  '还没有选中明确的作答。请选中要检查的连线、标点或曲线移动。'));
const unclear = (t, targets = []) => result('clarify', t('Which two boxes should the line join? Choose the missing end or redraw one line.',
  '这条线要连接哪两个方框？请点选不明确的一端，或重新画一条线。'), { targets });
const dash = { dash: true };
const glow = 'green';

// Sample each segment, not just its endpoints, so a long straight stroke also blocks a label.
function pointsOf(marks) {
  const points = [];
  for (const mark of marks) {
    const path = mark.points || [];
    for (let i = 0; i < path.length; i++) {
      const p = path[i], prev = path[i - 1] || p;
      if (!goodPoint(p) || !goodPoint(prev)) continue;
      const n = Math.max(1, Math.min(200, Math.ceil(distance(p, prev) / 12)));
      for (let k = 1; k <= n; k++) points.push([prev[0] + (p[0] - prev[0]) * k/n, prev[1] + (p[1] - prev[1]) * k/n]);
    }
  }
  return points;
}

function label(text, candidates, ink) {
  for (const [x, y, radius] of candidates) {
    if (ink.some(([u, v]) => Math.abs(u - x) < radius + 24 && Math.abs(v - y) < 50)) continue;
    return [{ ...write('guide-label', x, y - 19, text, 38, glow), anchor: 'middle' }];
  }
  // Keep the explanation in the answer panel if every label slot is covered.
  return [];
}

function connector(id, left, right, caption, ink) {
  const mid = name => boxes[id][name][1] + boxes[id][name][3] / 2;
  const sign = right === 'series' ? -1 : 1;
  const candidates = [62, 0, -62].map(offset => {
    const y1 = mid(left) + sign * offset, y2 = mid(right) + sign * offset;
    const count = ink.filter(([x, y]) => x >= 600 && x <= 1000 &&
      Math.abs(y - y1 - (y2 - y1) * (x - 610) / 380) < 24).length;
    return { y1, y2, count };
  });
  const { y1, y2 } = candidates.sort((a, b) => a.count - b.count)[0];
  const at = (y1 + y2) / 2;
  const space = id === 'circuit' ? 67 : 115;
  const slots = [at + sign * space, at - sign * space, 180, 682]
    .filter(y => y >= 145 && y <= 710 && Math.abs(at - y) >= space - 10).map(y => [800, y, 158]);
  return [line('guide-link', 610, y1, 990, y2, glow, 8, { dash: true, arrow: true }),
    ...label(caption, slots, ink)];
}

function hit(boxes, [x, y], scale, hint) {
  const ranked = Object.entries(boxes).map(([name, [u,v,w,h]]) => ({
    name, px: scale * Math.hypot(Math.max(0, u - x, x - u - w), Math.max(0, v - y, y - v - h))
  })).sort((a, b) => a.px - b.px);
  // At high zoom the gap between adjacent boxes can exceed both hit radii.
  // Permit an explicit follow-up pick inside that gap, never on an unrelated stroke.
  if (ranked[0].px > config.hitPx) {
    const [a,b] = ranked.slice(0,2).map(item => boxes[item.name]);
    const isGap = a[0] === b[0] && x >= a[0] && x <= a[0] + a[2] &&
      y >= Math.min(a[1]+a[3], b[1]+b[3]) && y <= Math.max(a[1], b[1]);
    return isGap && ranked.slice(0,2).some(c => c.name === hint) ? hint : null;
  }
  if (ranked[1].px - ranked[0].px < config.tiePx) {
    return ranked.find(r => r.name === hint && r.px - ranked[0].px < config.tiePx)?.name || null;
  }
  return ranked[0].name;
}

function connections(id, t, marks, hint, scale, ink) {
  const choices = boxes[id], edges = new Set();
  for (const { points } of marks) {
    const first = points[0], last = points.at(-1);
    const span = distance(first, last);
    const length = points.reduce((n, p, i) => i ? n + distance(points[i - 1], p) : 0, 0);
    if (span < 50 || length > 2.5 * span) continue; // taps, circles and scribbles
    const ends = [hit(choices, first, scale, hint), hit(choices, last, scale, hint)].filter(Boolean);
    if (!ends.length || (ends.length === 2 && ends[0] === ends[1])) continue;
    if (ends.length < 2) return unclear(t, ends);
    const [a, b] = ends.sort((x, y) => choices[x][0] - choices[y][0]);
    if (choices[a][0] === choices[b][0]) return unclear(t);
    edges.add(a + ' ' + b);
  }
  if (!edges.size) return ignore(t);
  if (edges.size !== 1) return unclear(t);
  const [left, right] = [...edges][0].split(' ');
  const evidence = { targets: [left, right] };
  const water = id === 'water', current = left === 'ammeter';
  const expected = water ? 'condensation' : current ? 'series' : 'parallel';
  const why = water
    ? t('When moist air cools enough, water vapor condenses into liquid droplets.',
        '潮湿的空气冷却到一定程度，水蒸气就会凝结成小水滴。')
    : current
      ? t('An ammeter goes in series so the same current flows through it and the lamp.',
          '电流表应和灯泡串联，这样流过两者的电流相同。')
      : t('A voltmeter goes in parallel across the lamp to measure the voltage between its two terminals.',
          '电压表应和灯泡并联，才能测出灯泡两端的电压。');
  if (right === expected) return result('correct', t('Yes. ', '连对了。') + why, evidence);
  const observed = water
    ? t('You chose evaporation, which turns liquid water into vapor. ', '你连到了蒸发。蒸发是液态水变成水蒸气。')
    : current ? t('You connected the ammeter in parallel. ', '你把电流表连到了并联。')
      : t('You connected the voltmeter in series. ', '你把电压表连到了串联。');
  const caption = water ? t('Cooling', '降温凝结') : current ? t('Series', '串联') : t('Parallel', '并联');
  return result('corrected', observed + why, evidence, connector(id, left, expected, caption, ink));
}

function plot(t, marks, ink) {
  const dots = marks.filter(m => m.kind === 'point');
  if (!dots.length) return ignore(t);
  const clarify = () => result('clarify', t('Select a single point within the graph.', '请在坐标图内只选一个点。'));
  if (dots.length !== 1 || dots[0].points.length !== 1) return clarify();
  const [u,v] = dots[0].points[0], p = config.plot;
  const x = (u - p.x) / p.unitX, y = (p.y - v) / p.unitY;
  if (Math.abs(x) > 2.75 || y < -0.2 || y > 6.25) return clarify();
  const evidence = { targets: ['parabola'], point: [number(x), number(y)] };
  const why = t('At x = 2, squaring gives 2 × 2 = 4. The point is (2, 4).',
    '当 x = 2 时，2 的平方是 2 × 2 = 4，对应的点是 (2, 4)。');
  if (Math.max(Math.abs(x - 2), Math.abs(y - 4)) <= config.plotTolerance + 1e-10)
    return result('correct', t('That’s within the target. ', '标点在允许范围内。') + why, evidence);
  const [cx, cy] = plotAt(2, 4);
  const point = '(' + evidence.point.join(', ') + ')';
  return result('corrected', t('Your point is near ' + point + '. ', '你标在了 ' + point + ' 附近。') + why, evidence, [
    line('guide-up', cx, p.y, cx, cy, glow, 5, dash),
    line('guide-across', p.x, cy, cx, cy, glow, 5, dash),
    ring('guide-point', cx, cy, 18, glow, { fill: glow }),
    ...label('(2, 4)', [[1360, 336, 87], [1360, 430, 87], [1360, 520, 87]], ink)
  ]);
}

function market(t, action, shifts, ink) {
  const clarify = () => result('clarify', t('Select one curve move. Start from the original graph if necessary.',
    '请选择一次曲线移动。需要时可先回到原图。'));
  if (!action) return ignore(t);
  const { curve: name } = action;
  if (name !== 'supply' && name !== 'demand') return clarify();
  const other = name === 'supply' ? 'demand' : 'supply';
  const expand = x => typeof x === 'number' ? { [other]: shifts?.[other] ?? 0, [name]: x } : x;
  const before = expand(action.from), after = expand(action.to);
  const valid = x => Number.isFinite(x) && Math.abs(x) <= config.market.maxShift;
  if (![before, after].every(s => valid(s?.demand) && valid(s?.supply)) || before[other] !== after[other]) return clarify();
  const delta = after[name] - before[name];
  if (Math.abs(delta) < 0.05) return clarify();
  const describe = ({ price, quantity }) => t('a price of ' + number(price) + ' and a quantity of ' + number(quantity),
    '价格 ' + number(price) + '，数量 ' + number(quantity));
  const actual = equilibrium(after);
  const copy = ({ supply, demand }) => ({ supply, demand });
  const evidence = { targets: [name], curve: name, from: copy(before), to: copy(after),
    current: { price: number(actual.price), quantity: number(actual.quantity) } };
  const moved = name === 'supply' ? t('supply', '供给') : t('demand', '需求');
  const dir = delta > 0 ? t('right', '右') : t('left', '左');
  const seen = t('You shifted ' + moved + ' ' + dir + '. Your curves meet at ' + describe(actual) + '. ',
    '你把' + moved + '曲线向' + dir + '移了。当前市场的' + describe(actual) + '。');
  if (name === 'demand' && delta > 0)
    return result('correct', seen + t('Right. Buyers want more at each price. With supply fixed, price and quantity both rise.',
      '判断正确。每个价格下买家都想买得更多，供给不变时，均衡价格与数量都上升。'), evidence);
  if (before.demand === config.market.maxShift) return clarify();
  const alternative = { supply: before.supply, demand: Math.min(config.market.maxShift, before.demand + Math.abs(delta)) };
  const diff = number(alternative.demand - before.demand);
  const hypothetical = equilibrium(alternative);
  const ops = [curve('guide-demand', 'demand', alternative.demand, glow, dash)];
  if (name === 'supply') ops.push(curve('guide-supply', 'supply', before.supply, 'blue', dash));
  ops.push(ring('guide-equilibrium', ...marketAt(hypothetical.quantity, hypothetical.price), 18, glow),
    ...label(t('Demand +', '需求 +') + diff, [[1340, 627, 163], [1340, 362, 163]], ink));
  return result('corrected', seen + t(
    'Buyers changed their plans. Keeping the original supply and shifting demand right by ' + diff +
      ' instead would give ' + describe(hypothetical) + '.',
    '题目中改变计划的是买家。若保持原来的供给，将需求向右移 ' + diff + '，则均衡' + describe(hypothetical) + '。'),
    evidence, ops);
}

// Coordinates have already been mapped through the inverse SVG transform.
// Obstacles affect only local label placement. No strokes are echoed into evidence.
export function judge(id, lang, { marks = [], target, action, scale = 1, shifts, obstacles = [] } = {}) {
  const t = localize(lang);
  if (!Array.isArray(marks) || !marks.every(m => Array.isArray(m?.points) && m.points.length && m.points.every(goodPoint)))
    return result('clarify', t('Select a complete stroke.', '请选择完整的笔迹。'));
  const ink = pointsOf([...marks, ...obstacles]);
  if (id === 'market') return market(t, action, shifts, ink);
  if (id === 'plot') return plot(t, marks, ink);
  if (!Object.hasOwn(boxes, id) || !(Number.isFinite(scale) && scale > 0)) return ignore(t);
  return connections(id, t, marks, target, scale, ink);
}
