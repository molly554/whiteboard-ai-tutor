// Synthetic, versioned traces, independent of the legacy model and widget runs.
const stroke = (...points) => ({ id: 'm1', kind: 'stroke', color: '#b44935', points });
const point = (x, y, id = 'm1') => ({ id, kind: 'point', color: '#b44935', points: [[x, y]] });
const move = (curve, supply, demand) => ({ curve, from: { supply: 0, demand: 0 }, to: { supply, demand } });
const attempt = (selection, verdict, targets = [], patch = [], target = '') => ({
  input: { marks: Array.isArray(selection) ? selection : [], action: Array.isArray(selection) ? null : selection, target },
  verdict, targets, patch
});

const link = ['guide-link', 'guide-label'];
const graph = ['guide-up', 'guide-across', 'guide-point', 'guide-label'];
const market = ['guide-demand', 'guide-equilibrium', 'guide-label'];
const supply = ['guide-demand', 'guide-supply', 'guide-equilibrium', 'guide-label'];
const vapor = ['vapor','condensation'], steam = ['vapor','evaporation'];
const vaporFork = [stroke([406,395], [795,394], [1220,405])];
const meterFork = [stroke([310,255], [670,390], [1210,405])];
const dotFork = [point(1150,520), point(1150,340,'m2')];
const zigzag = [stroke([140,695], [175,705], [155,676], [180,705])];
const loop = [stroke([325,245], [310,290], [335,330], [386,308], [352,237], [325,245])];

const traces = {
  water: [
    attempt([stroke([485,420], [795,488], [1130,565])], 'correct', vapor),
    attempt([stroke([1130,555], [678,513], [350,405])], 'correct', vapor),
    attempt([stroke([350,405], [740,360], [1250,280])], 'corrected', steam, link),
    attempt([stroke([1080,235], [765,309], [555,383])], 'corrected', steam, link),
    attempt(vaporFork, 'clarify', ['vapor']),
    attempt([stroke([540,354], [864,196])], 'clarify', ['vapor']),
    attempt(zigzag, 'ignore'),
    [attempt(vaporFork, 'clarify', ['vapor']), attempt(vaporFork, 'corrected', steam, link, 'evaporation')]
  ],
  circuit: [
    attempt([stroke([350,280], [715,244], [1250,280])], 'correct', ['ammeter','series']),
    attempt([stroke([1390,520], [755,569], [218,536])], 'correct', ['voltmeter','parallel']),
    attempt([stroke([260,215], [860,485], [1200,491])], 'corrected', ['ammeter','parallel'], link),
    attempt([stroke([1380,235], [792,415], [320,555])], 'corrected', ['voltmeter','series'], link),
    attempt(meterFork, 'clarify', ['ammeter']),
    attempt([stroke([372,405], [1218,575])], 'clarify', ['parallel']),
    attempt(loop, 'ignore'),
    [attempt(meterFork, 'clarify', ['ammeter']), attempt(meterFork, 'correct', ['ammeter','series'], [], 'series')]
  ],
  plot: [
    attempt([point(1150,340)], 'correct', ['parabola']),
    attempt([point(1189,322)], 'correct', ['parabola']), // (+0.20,+0.20)
    attempt([point(1150,520)], 'corrected', ['parabola'], graph),
    attempt([point(1190.95,340)], 'corrected', ['parabola'], graph), // +0.21 horizontally
    attempt(dotFork, 'clarify'),
    attempt([point(1535,660)], 'clarify'),
    attempt([stroke([1148,343], [1150,339], [1153,341])], 'ignore'),
    [attempt(dotFork, 'clarify'), attempt([dotFork[0]], 'corrected', ['parabola'], graph)]
  ],
  market: [
    attempt(move('demand',0,2), 'correct', ['demand']),
    attempt(move('demand',0,0.75), 'correct', ['demand']),
    attempt(move('supply',2,0), 'corrected', ['supply'], supply),
    attempt(move('demand',0,-1), 'corrected', ['demand'], market),
    attempt(move('supply',1,1), 'clarify'), // two simultaneous shifts
    attempt(move('demand',0,0.01), 'clarify'), // negligible movement
    attempt([stroke([455,346], [540,346])], 'ignore'), // ink is not a curve move
    [attempt(move(null,1,0), 'clarify'), attempt(move('supply',1,0), 'corrected', ['supply'], supply)]
  ]
};

const groups = ['correct','correct','error','error','ambiguous','ambiguous','unrelated','follow-up'];
export const samples = Object.entries(traces).flatMap(([topic, rows]) => rows.map((row, index) => {
  const rounds = Array.isArray(row) ? row : [row];
  const step = index % 2 + 2, fraction = (index + 1) / 10;
  return {
    id: topic + '-' + (index + 1), topic, group: groups[index], rounds,
    preserve: [...new Set(rounds.flatMap(r => r.input.marks.map(m => m.id)))],
    checkpoint: { step, operation: 0, fraction },
    resume: { stepId: topic + '-' + step, opId: 'note-' + (step - 1), fraction }
  };
}));
