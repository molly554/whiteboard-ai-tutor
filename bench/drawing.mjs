import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { samples } from './drawing-cases.mjs';
import { judge, lesson, renderOps } from '../scenarios/drawing/lessons.mjs';

// This runner exercises pure rules and reconstructs a script cursor. Browser integration,
// request isolation and timed playback have separate Playwright tests.
const variants = [
  { lang: 'en', scale: 0.55, jitter: 0 },
  { lang: 'zh', scale: 0.225, jitter: -16 },
  { lang: 'en', scale: 1.1, jitter: 17 }
];

function select(input, jitter) {
  const selection = structuredClone(input);
  for (const mark of selection.marks) {
    if (mark.kind !== 'stroke' || !jitter) continue;
    const [a,b] = mark.points;
    mark.points.splice(1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + jitter]);
  }
  return selection;
}

export function replay(sample, { lang, scale, jitter }) {
  const { topic, rounds, checkpoint, preserve, resume } = sample;
  const course = lesson(topic, lang);
  const shifts = rounds.at(-1).input.action?.to;
  const frame = () => renderOps(topic, lang, checkpoint.step - 1, shifts);
  const initial = frame();
  const step = course.steps[checkpoint.step - 1];
  const mainAt = initial.findIndex(op => op.id === step.ops[checkpoint.operation].id);
  assert.ok(mainAt >= 0, 'missing paused operation');
  assert.ok(!initial.some(op => op.id.startsWith('guide-')), 'unsolicited correction');
  const visible = new Set(initial.slice(0, mainAt).map(op => op.target).filter(Boolean));
  const marks = new Map(rounds.flatMap(r => select(r.input, jitter).marks.map(m => [m.id,m])));
  assert.deepEqual([...marks.keys()], preserve);
  const privateInk = { id: 'unselected', points: [[65,841],[92,856]] };
  const before = structuredClone([...marks.values(), privateInk]);
  const applied = new Set();
  const results = [];
  const errors = [];
  // Keep scoring separate so a target hit cannot make a missing guide look correct.
  const checks = { identified: true, intent: true, patch: true, restored: false, falsePositive: false };
  const verify = (condition, message) => {
    if (!condition) errors.push(message);
    return condition;
  };
  const saved = JSON.stringify({ checkpoint, shifts });
  for (const round of rounds) {
    const selection = { ...select(round.input, jitter), scale, obstacles: [privateInk] };
    selection.marks = selection.marks.map(m => marks.get(m.id));
    const response = judge(topic, lang, selection);
    verify(!!response?.text?.trim(), 'empty response');
    if (!response) throw Error('empty response');
    checks.intent = verify(response.verdict === round.verdict, 'intent') && checks.intent;
    checks.identified = verify(isDeepStrictEqual(response.evidence.targets, round.targets), 'target mismatch') && checks.identified;
    verify(response.evidence.targets.every(target => visible.has(target)), 'invisible target');
    checks.patch = verify(isDeepStrictEqual(response.ops.map(op => op.id), round.patch), 'unexpected patch') && checks.patch;
    if (sample.group === 'unrelated' && (['correct','corrected'].includes(response.verdict) || response.ops.length))
      checks.falsePositive = true;
    const output = JSON.stringify(response);
    verify(!output.includes(privateInk.id) && !output.includes(JSON.stringify(privateInk.points)), 'unselected mark leaked');
    verify(isDeepStrictEqual([...marks.values(), privateInk], before), 'changed student ink');
    verify(isDeepStrictEqual(judge(topic, lang, selection), response), 'nondeterministic retry');
    for (const op of response.ops) {
      assert.ok(!applied.has(op.id), 'duplicate patch operation');
      applied.add(op.id);
      assert.ok(['line','ellipse','write'].includes(op.op), 'unexpected drawing primitive');
    }
    results.push({ verdict: response.verdict, targets: response.evidence.targets, ops: [...applied] });
  }
  const { checkpoint: pos, shifts: state } = JSON.parse(saved);
  const restored = renderOps(topic, lang, pos.step - 1, state);
  const cursor = { stepId: course.steps[pos.step-1].id, opId: restored[mainAt].id, fraction: pos.fraction };
  checks.restored = verify(isDeepStrictEqual(restored, initial) && isDeepStrictEqual(cursor, resume), 'resume operation');
  return { lang, scale, results, cursor, checks, errors };
}

export function benchmark() {
  assert.equal(samples.length, 32);
  assert.equal(new Set(samples.map(s => s.id)).size, samples.length);
  const rows = samples.map(sample => {
    const row = { id: sample.id, group: sample.group, expected: sample.rounds.map(r => r.verdict), variants: [] };
    for (const variant of variants) {
      try {
        row.variants.push(replay(sample, variant));
      } catch (e) {
        row.variants.push({ ...variant, errors: [e.message] });
      }
    }
    row.pass = row.variants.length === variants.length && row.variants.every(v => !v.errors.length);
    return row;
  });
  const count = (test, ...groups) => {
    const selected = rows.filter(row => !groups.length || groups.includes(row.group));
    const passed = selected.filter(row => test ? row.variants.length === variants.length &&
      row.variants.every(v => v.checks && test(v.checks)) : row.pass).length;
    return { passed, total: selected.length };
  };
  const trials = rows.filter(row => row.group === 'unrelated');
  const errors = rows.flatMap(row => row.variants.flatMap(v => v.errors.map(msg => row.id + ' ' + v.lang + ' ' + msg)));
  const metric = message => rows.filter(row => row.variants.some(v => v.errors.some(e => e.includes(message)))).length;
  const verdicts = {
    traces: count(), identified: count(c => c.identified, 'correct','error','follow-up'),
    corrected: count(c => c.intent && c.patch && c.identified, 'error'),
    clarified: count(c => c.intent && c.patch, 'ambiguous'),
    falsePositives: { errors: trials.filter(r => r.variants.some(v => v.checks?.falsePositive)).length, total: trials.length },
    followedUp: count(null, 'follow-up'), restored: count(c => c.restored)
  };
  const integrity = {
    unselectedMarkEcho: metric('unselected mark leaked'), changedInk: metric('changed student ink'),
    duplicatePatchOps: metric('duplicate patch operation'), unsolicitedPatch: metric('unsolicited correction'),
    empty: metric('empty response'), timeouts: metric('timeout'), skipped: rows.filter(row => !row.variants.length).length
  };
  return { mode: 'synthetic rule replay', node: process.version, verdicts, integrity, errors, rows };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const report = benchmark();
  if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    for (const row of report.rows) console.log(row.pass ? 'PASS' : 'FAIL', row.id, row.group, row.expected.join(' → '));
    for (const [name, score] of Object.entries(report.verdicts))
      console.log(name, (score.passed ?? score.errors) + '/' + score.total);
    console.log('Synthetic rule checks', report.integrity);
    if (report.errors.length) console.error(report.errors);
  }
  if (report.verdicts.traces.passed !== 32) process.exitCode = 1;
}
