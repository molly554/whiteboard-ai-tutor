// Strict validation is opt-in: the historical recordings remain playable as recorded.
// Validate a whole patch against a scratch registry before any part can reach the SVG.
function checkedPatch(ops, existing = new Map()) {
  if (!Array.isArray(ops) || !ops.length) throw Error('Empty set of operations');
  const ids = new Map(existing);
  for (const op of ops) {
    const reason = validateOp(op);
    if (reason) throw Error(reason);
    if (op.op === 'erase') {
      if (!op.ids?.length || op.ids.some(id => !ids.has(id) || ids.get(id).startsWith('widget:'))) throw Error('Unknown erase target');
      for (const id of op.ids) ids.delete(id);
      continue;
    }
    const kind = op.op === 'widget' ? 'widget:' + op.kind : op.op;
    if (ids.has(op.id) && (op.op !== 'widget' || ids.get(op.id) !== kind))
      throw Error('Conflicting object: ' + op.id);
    for (const [key, type] of ids) {
      if ((type.startsWith('widget:') && op.id.startsWith(key + '.')) ||
          (op.op === 'widget' && key.startsWith(op.id + '.')))
        throw Error('Reserved widget namespace: ' + op.id);
    }
    ids.set(op.id, kind);
  }
  return ids;
}

function checkShortLesson(steps, complete = true) {
  if (!Array.isArray(steps) || steps.length > 6 || (complete && steps.length < 3))
    throw Error('A short lesson needs 3–6 steps');
  let objects = new Map();
  const used = new Set();
  for (const step of steps) {
    if (![step?.id, step?.title, step?.say].every(s => typeof s === 'string' && s.trim()) ||
        used.has(step.id) || !Array.isArray(step.ops) || !step.ops.some(op => op?.op !== 'erase'))
      throw Error('Missing or duplicate short lesson step');
    used.add(step.id);
    objects = checkedPatch(step.ops, objects);
  }
}

function widgetReplay(index, run, scenario, script) {
  const key = index?.runs?.[run];
  if (index?.version !== 1 || !key || (scenario && scenario !== key))
    throw Error('Missing or incompatible replay context');
  const base = index.contexts[key];
  if (key.startsWith('w-i') && (!base?.steps?.length || !base.events?.length))
    throw Error('Missing interruption state');
  const steps = (base?.steps || []).map(step => ({...step, src:'base'}));
  const atStep = steps.length;
  for (const step of script.steps) steps.push({...step, src:base ? 'cont' : 'main'});
  return {steps, atStep, cont:!!base, question:base?.question, events:base?.events};
}

// During animation an SVG may already contain the entire text, hidden by a clip.
// Export only finished lines and their own bounds, never the pending line width.
function visibleObject(o) {
  if (o.erasing || (o.widget && widgets.get(o.widget)?.busy)) return null;
  const result = {id:o.id, type:o.op, color:o.spec.color || 'ink', step:o.step};
  let {x, y, w, h} = o.bb;
  if (o.texts.length) {
    const shown = o.texts.filter(t => !t.hasAttribute('clip-path'));
    if (!shown.length) return null;
    result.text = shown.map(t => t.textContent).join('\n');
    if (!o.presented) {
      const bounds = shown.map(t => t._bb);
      x = Math.min(...bounds.map(b => b.x));
      y = Math.min(...bounds.map(b => b.y));
      w = Math.max(...bounds.map(b => b.x + b.width)) - x;
      h = Math.max(...bounds.map(b => b.y + b.height)) - y;
    }
  } else if (!o.presented) return null;
  result.bbox = [x, y, w, h].map(Math.round);
  return result;
}
