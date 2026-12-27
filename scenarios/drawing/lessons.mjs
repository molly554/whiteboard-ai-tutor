import { board, config, localize, write } from './board.mjs';
export { judge } from './judge.mjs';
export { config };

function content(t) {
  return {
    water: {
      title: t('Where do droplets come from?', '小水滴从哪里来？'),
      heading: t('Which process makes droplets?', '哪种变化会形成小水滴？'),
      task: t('Draw one line from the change on the left to its name on the right.', '从左边的变化画一条线，连到右边对应的名称。'),
      example: t('Water vapor in warm air cools against a cold glass. Tiny drops form on the outside.', '空气中的水蒸气碰到冷杯壁后降温，在杯子外侧凝结成小水滴。'),
      steps: [
        [t('Watch the change', '观察变化'), t('The wisps stand for invisible water vapor. The drop is liquid. Which name fits that change?', '波浪线代表看不见的水蒸气。右边的水滴是液体。气体变成液体，叫什么？')],
        [t('Follow the cooling air', '观察水蒸气降温'), t('As moist air cools enough, vapor changes into liquid droplets. We call this condensation.', '潮湿的空气冷却到一定程度，水蒸气会变成小水滴。这种变化叫凝结。'), t('Condensation turns vapor into liquid.', '凝结使水蒸气变成液态水。')],
        [t('Reverse the process', '反过来想一想'), t('A puddle shrinks when liquid water escapes into the air as vapor. That reverse change is evaporation.', '水洼里的液态水变成水蒸气，进入空气，水洼就会变小。这个反向过程叫蒸发。'), t('Evaporation turns liquid into vapor.', '蒸发使液态水变成水蒸气。')]
      ]
    },
    circuit: {
      title: t('Connecting meters', '电表怎么接？'),
      heading: t('How should each meter connect to the lamp?', '两种电表分别怎样接入灯泡电路？'),
      task: t('Choose one meter. Draw a line to its connection on the right.', '任选一种电表，画线连到右边相应的接法。'),
      example: t('To check the voltage across a lamp, put one voltmeter lead on each end of the lamp.', '要测灯泡两端的电压，就把电压表的两个接线柱分别接到灯泡两端。'),
      steps: [
        [t('Read the symbols', '看懂符号'), t('The crossed circle is a lamp. The dashed circle is a place for the meter. Which path would its current take?', '画着叉的圆圈代表灯泡，虚线圈代表电表的位置。想一想，电流会沿哪条路径流过电表？')],
        [t('Measure current', '测电流'), t('The ammeter measures the current through the lamp. In series, the same current passes through both.', '电流表要测的是流过灯泡的电流。串联时，通过电表和灯泡的电流相同。'), t('An ammeter shares the lamp’s path.', '电流表和灯泡串联，电流相同。')],
        [t('Compare two points', '比较两端的电势'), t('A voltmeter measures a difference in electric potential. Connect it in parallel across the lamp’s two terminals.', '电压表测量两点之间的电势差，所以要和灯泡并联，接到灯泡两端。'), t('A voltmeter connects across the lamp.', '电压表和灯泡并联，电压相同。')]
      ]
    },
    plot: {
      title: t('A point on a parabola', '抛物线上的点'),
      heading: t('Where is x = 2 on y = x²?', '当 x = 2 时，y = x² 上的点在哪里？'),
      task: t('Use the point tool to mark the curve where x = 2.', '用标点工具，在曲线上点出 x = 2 对应的位置。'),
      example: t('Try x = −1. Multiplying −1 by itself gives 1, so the point is (−1, 1).', '再试试 x = −1。两个 −1 相乘得 1，所以对应的点是 (−1, 1)。'),
      steps: [
        [t('Find the input', '找到横坐标'), t('Start at 2 on the horizontal axis. Follow the vertical grid line until you meet the blue curve.', '先在横轴找到 2，再沿竖直的网格线向上找到与蓝色曲线的交点。')],
        [t('Square the input', '计算平方'), t('Squaring means multiplying a number by itself. When x is 2, the height is 2 times 2, or 4.', '平方就是把一个数和它自己相乘。横坐标是 2，纵坐标就是 2 乘 2，等于 4。'), t('At x = 2, the height is 2 × 2 = 4.', '当 x = 2 时，纵坐标为 2 × 2 = 4。')],
        [t('Check the other side', '看对称位置'), t('The reflected point at x = −2 also has height 4. Opposite numbers have the same square.', '在纵轴另一侧，横坐标为 −2 的点也有相同的高度 4。互为相反数的两个数，平方相同。'), t('The points (−2, 4) and (2, 4) share a height.', '点 (−2, 4) 和 (2, 4) 高度相同。')]
      ]
    },
    market: {
      title: t('A rise in demand', '需求增加'),
      heading: t('Buyers want more at every price.', '在每个价格下，买家都想买得更多。'),
      task: t('Drag one curve sideways to show demand increasing. Keep supply fixed.', '水平拖动一条曲线，表示需求增加，供给保持不变。'),
      example: t('A heat wave makes more people want fans at each price. The demand curve moves right.', '热浪来袭，在每个价格下想买风扇的人都变多了，需求曲线向右移。'),
      steps: [
        [t('Choose a curve', '选择曲线'), t('The intersection shows the price and quantity at which buyers and sellers agree. Which group changed its plans?', '两条线的交点表示买卖双方达成一致时的价格和数量。题目中，是哪一方改变了计划？')],
        [t('Hold price steady', '固定价格来比较'), t('At the same price, buyers want a larger quantity. That means the demand curve moves to the right.', '价格不变时，买家想买的数量增加了。因此需求曲线应当向右移动。'), t('Demand rises when buyers want more at each price.', '同一价格下，买家想买得更多，需求曲线右移。')],
        [t('Trace the crossing', '跟踪交点'), t('With supply fixed, higher demand moves the crossing up the supply curve. Both price and quantity rise in this model.', '在这张图中，供给不变时，需求增加会让交点沿着供给曲线向右上方移动，均衡价格和数量都会上升。'), t('With supply fixed, price and quantity both rise.', '供给不变时，需求增加使均衡价格和数量上升。')]
      ]
    }
  };
}

export function lesson(id, lang = 'en') {
  const courses = content(localize(lang));
  if (!Object.hasOwn(courses, id)) throw Error('Unknown drawing lesson');
  const { title, heading, task, example, steps } = courses[id];
  return {
    id, title, task, example, drawingLab: true,
    steps: steps.map(([name, say, note], index) => ({
      id: id + '-' + (index + 1), title: name, say,
      ops: index === 0
        ? [write('heading', 82, 27, heading, 50), ...board(id, lang)]
        : [write('note-' + index, 90, 761 + (index - 1) * 62, note, 38, index === 1 ? 'blue' : 'ink')]
    }))
  };
}

export function renderOps(id, lang, stepIndex = 0, shifts) {
  const { steps } = lesson(id, lang);
  if (id === 'market' && shifts) steps[0].ops = [steps[0].ops[0], ...board(id, lang, shifts)];
  return steps.slice(0, stepIndex + 1).flatMap(step => step.ops);
}
