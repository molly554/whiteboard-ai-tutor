// Board units are independent of display zoom. Every target has a stable name in both languages.
export const boxes = {
  water: {
    vapor: [100, 270, 500, 270],
    evaporation: [1000, 165, 500, 230],
    condensation: [1000, 415, 500, 230]
  },
  circuit: {
    ammeter: [100, 165, 500, 230],
    voltmeter: [100, 415, 500, 230],
    series: [1000, 165, 500, 230],
    parallel: [1000, 415, 500, 230]
  }
};

export const config = {
  hitPx: 12, tiePx: 4, plotTolerance: 0.2,
  plot: { x: 760, y: 700, unitX: 195, unitY: 90 },
  market: { x: 200, y: 710, unitX: 85, unitY: 52, maxShift: 3 }
};
export const localize = lang => (en, zh) => lang === 'zh' ? zh : en;
export const write = (id, x, y, text, size = 42, color = 'ink', target = id) =>
  ({ op: 'write', id, target, x, y, text, size, color });
export const line = (id, x1, y1, x2, y2, color = 'ink', width = 5, extra = {}) =>
  ({ op: 'line', id, x1, y1, x2, y2, color, width, ...extra });
export const path = (id, d, color = 'ink', width = 5, extra = {}) =>
  ({ op: 'path', id, d, color, width, ...extra });
export const ring = (id, cx, cy, r, color, extra = {}) =>
  ({ op: 'ellipse', id, cx, cy, rx: r, ry: r, width: 5, color, ...extra });
const center = (...args) => ({ ...write(...args), anchor: 'middle' });

function cards(id) {
  return Object.entries(boxes[id]).map(([target, [x, y, w, h]]) => ({
    op: 'rect', id: target, target, x, y, w, h, width: 4,
    color: x === 100 ? 'blue' : 'ink', ...(x === 100 ? { fill: 'blue' } : {})
  }));
}

function water(t) {
  const ops = cards('water');
  const source = { target: 'vapor' };
  for (let i = 0; i < 3; i++) {
    const x = 180 + i * 38;
    ops.push(path('wisp-' + i, 'M ' + x + ' 425 q -20 -22 0 -46 t 0 -46', 'blue', 7, source));
  }
  ops.push(
    line('change', 305, 380, 390, 380, 'ink', 6, { ...source, arrow: true }),
    path('droplet', 'M 480 316 C 465 355 435 368 435 396 A 45 45 0 0 0 525 396 C 525 368 495 355 480 316 Z',
      'blue', 6, { ...source, fill: 'blue' }),
    center('process', 350, 459, t('Vapor to droplets', '水蒸气变成小水滴'), 45, 'ink', 'vapor')
  );
  for (const [y, target, letter, label] of [
    [280, 'evaporation', 'A', t('Evaporation', '蒸发')],
    [530, 'condensation', 'B', t('Condensation', '凝结')]
  ]) {
    ops.push(ring(target + '-badge', 1072, y, 38, 'blue', { target }),
      center(target + '-letter', 1072, y - 25, letter, 50, 'blue', target),
      center(target + '-text', 1300, y - 25, label, 48, 'ink', target));
  }
  return ops;
}

function circuit(t) {
  const ops = cards('circuit');
  for (const [y, meter, symbol, name, target, mode] of [
    [280, 'ammeter', 'A', t('Ammeter', '电流表'), 'series', t('Series', '串联')],
    [530, 'voltmeter', 'V', t('Voltmeter', '电压表'), 'parallel', t('Parallel', '并联')]
  ]) {
    ops.push(
      path(meter + '-leads', 'M 125 ' + y + ' h 40 m 120 0 h 40', 'ink', 6, { target: meter }),
      ring(meter + '-body', 225, y, 60, 'blue', { target: meter }),
      center(meter + '-symbol', 225, y - 33, symbol, 66, 'blue', meter),
      center(meter + '-text', 455, y - 23, name, 47, 'ink', meter),
      center(target + '-text', 1350, y - 25, mode, 50, 'ink', target)
    );
  }
  // A blank meter symbol and a lamp show two ways to join the same component.
  for (const [name, x, y, wire, meterX, meterY] of [
    ['series', 1190, 280, 'M 1025 280 H 1050 M 1110 280 H 1160 M 1220 280 H 1250', 1080, 280],
    ['parallel', 1135, 480, 'M 1025 480 H 1105 M 1165 480 H 1250 M 1050 480 V 580 H 1105 M 1165 580 H 1220 V 480', 1135, 580]
  ]) {
    const tag = { target: name };
    ops.push(
      path(name + '-wire', wire, 'ink', 5, tag),
      ring(name + '-lamp', x, y, 30, 'ink', tag),
      path(name + '-cross', 'M ' + (x - 21) + ' ' + (y - 21) + ' l 42 42 m -42 0 l 42 -42', 'ink', 4, tag),
      ring(name + '-slot', meterX, meterY, 30, 'blue', { ...tag, dash: true })
    );
  }
  return ops;
}

const { plot: P, market: M } = config;
export const plotAt = (x, y) => [P.x + P.unitX * x, P.y - P.unitY * y];
function plot(t) {
  const ops = [];
  for (let x = -2; x <= 2; x++) {
    const [px] = plotAt(x, 0);
    if (x) ops.push(line('grid-x' + x, px, 160, px, 706, 'gray', 2));
    ops.push(center('tick-x' + x, px - (x ? 0 : 24), 707, String(x), 31, 'ink', 'x-axis'));
  }
  for (let y = 1; y <= 6; y++) {
    const [, py] = plotAt(0, y);
    ops.push(path('grid-y' + y, 'M 255 ' + py + ' H 705 M 755 ' + py + ' H 1265', 'gray', 2),
      center('tick-y' + y, 730, py - 16, String(y), 31, 'ink', 'y-axis'));
  }
  // A single quadratic Bezier exactly follows y=x² between x=−2.5 and x=2.5.
  ops.push(
    line('x-axis', 200, 700, 1360, 700, 'ink', 5, { arrow: true, target: 'x-axis' }),
    line('y-axis', 760, 700, 760, 110, 'ink', 5, { arrow: true, target: 'y-axis' }),
    write('x-label', 1380, 677, 'x', 44, 'ink', 'x-axis'),
    write('y-label', 795, 94, 'y', 44, 'ink', 'y-axis'),
    path('parabola', 'M 272.5 137.5 Q 760 1262.5 1247.5 137.5', 'blue', 7, { target: 'parabola' }),
    write('function', 1290, 200, 'y = x²', 55, 'blue', 'parabola')
  );
  return ops;
}

export const marketAt = (q, p) => [M.x + M.unitX * q, M.y - M.unitY * p];
export const equilibrium = ({ supply, demand }) =>
  ({ quantity: (10 + demand + supply) / 2, price: (10 + demand - supply) / 2 });
export const number = x => +x.toFixed(2);

export function curve(id, kind, delta, color, extra = {}) {
  const demand = kind === 'demand';
  const price = q => demand ? 10 + delta - q : q - delta;
  const first = Math.max(0, delta), last = Math.min(10, 10 + delta);
  return line(id, ...marketAt(first, price(first)), ...marketAt(last, price(last)), color, 8, extra);
}

function market(t, shifts) {
  const { price, quantity } = equilibrium(shifts);
  const [x, y] = marketAt(quantity, price);
  const ops = [
    line('q-axis', 200, 710, 1110, 710, 'ink', 5, { arrow: true, target: 'q-axis' }),
    line('p-axis', 200, 710, 200, 135, 'ink', 5, { arrow: true, target: 'p-axis' }),
    write('price', 48, 127, t('Price', '价格'), 42, 'ink', 'p-axis'),
    write('quantity', 1130, 685, t('Quantity', '数量'), 40, 'ink', 'q-axis'),
    line('q-guide', x, y, x, 710, 'gray', 4, { dash: true }),
    line('p-guide', 200, y, x, y, 'gray', 4, { dash: true })
  ];
  for (const [kind, color, label, top] of [
    ['supply', 'blue', t('Supply', '供给'), 190], ['demand', 'red', t('Demand', '需求'), 275]
  ]) {
    ops.push(
      curve(kind, kind, shifts[kind], color, { curve: kind, target: kind }),
      line(kind + '-key', 1160, top + 25, 1235, top + 25, color, 8, { target: kind }),
      write(kind + '-text', 1270, top, label, 48, color, kind)
    );
  }
  ops.push(
    ring('crossing', x, y, 14, 'ink', { target: 'crossing', fill: 'ink' }),
    write('current', 1160, 405, t('Current market', '当前市场'), 42, 'ink', 'crossing'),
    write('p-value', 1160, 473, t('Price  ', '价格  ') + number(price), 39, 'ink', 'crossing'),
    write('q-value', 1160, 538, t('Quantity  ', '数量  ') + number(quantity), 39, 'ink', 'crossing')
  );
  return ops;
}

export function board(id, lang, shifts = { supply: 0, demand: 0 }) {
  const t = localize(lang);
  return { water, circuit, market, plot }[id](t, shifts);
}
