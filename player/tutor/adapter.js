// The caller owns consent, the lesson version and the current selection. No network
// work happens on import. Only the selected inputs below can cross the boundary.
const LIMIT = 64 * 1024;
const VERDICTS = new Set(['correct', 'corrected', 'clarify', 'ignore']);
const TARGETS = {
  water:['vapor', 'evaporation', 'condensation'],
  circuit:['ammeter', 'voltmeter', 'series', 'parallel'],
  plot:['parabola', 'x-axis', 'y-axis'],
  market:['supply', 'demand']
};
const endpoint = path => new URL('/tutor/' + path, location.origin);

function requireLocalMode() {
  const url = new URL(location.href);
  if (url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname) ||
      url.searchParams.get('model') !== '1') throw Error('Local tutor mode is disabled');
}

function sameFacts(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  return Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every(key => Object.hasOwn(b, key) && sameFacts(a[key], b[key]));
}

function selectedInput(p, attemptId) {
  const allowedTargets = [...new Set(p.allowedTargets.filter(id => TARGETS[p.lesson].includes(id)))];
  const shifts = ({supply, demand}) => ({supply, demand});
  if (!allowedTargets.every(id => typeof id === 'string') ||
      (p.target && !allowedTargets.includes(p.target)) ||
      !p.observed.evidence.targets.every(id => allowedTargets.includes(id)) ||
      !p.visible.every(text => typeof text === 'string'))
    throw Error('Invalid visible selection');
  return {
    actionId:p.actionId, attemptId, lesson:p.lesson, lang:p.lang, step:p.step,
    marks:p.marks.map(({id, points, kind, color}) => ({
      id, points:points.map(([x, y]) => [x, y]), kind, color
    })),
    action:p.action ? {curve:p.action.curve, from:shifts(p.action.from), to:shifts(p.action.to)} : null,
    target:p.target, question:p.question, visible:p.visible, allowedTargets
  };
}

async function readReply(response) {
  if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json'))
    throw Error('Tutor unavailable or invalid response');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  let bytes = 0, body = '';
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > LIMIT) throw Error('Oversized tutor response');
      body += decoder.decode(value, {stream:true});
    }
    return JSON.parse(body + decoder.decode());
  } finally {
    await reader.cancel().catch(() => {});
  }
}

export function createAdapter() {
  let current = null;
  const completed = new Set();
  function cancel() {
    current?.controller.abort();
    current = null;
  }
  async function send(payload, {signal} = {}) {
    requireLocalMode();
    signal?.throwIfAborted();
    const {actionId, target} = payload;
    if (!actionId || completed.has(actionId) || current?.actionId === actionId)
      throw Error('Duplicate tutor action');
    const observed = structuredClone(payload.observed);
    if (!VERDICTS.has(observed?.verdict) || !Array.isArray(observed.evidence?.targets))
      throw Error('Missing local evidence');
    const attemptId = crypto.randomUUID();
    const body = JSON.stringify(selectedInput(payload, attemptId));
    if (new TextEncoder().encode(body).byteLength > LIMIT) throw Error('Selection too large');
    cancel();
    const controller = new AbortController();
    current = {actionId, attemptId, controller};
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, {once:true});
    const timeout = setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), 20000);
    try {
      const response = await fetch(endpoint('check'), {
        method:'POST', mode:'same-origin', redirect:'error', credentials:'omit', cache:'no-store',
        headers:{'Content-Type':'application/json', 'X-WB-Confirmed':'1'},
        body, signal:controller.signal
      });
      const value = await readReply(response);
      controller.signal.throwIfAborted();
      if (current?.attemptId !== attemptId || value?.actionId !== actionId || value.attemptId !== attemptId ||
          value.target !== target || !sameFacts(Object.keys(value).sort(), ['actionId','attemptId','evidence','target','verdict']) ||
          value.verdict !== observed.verdict || !sameFacts(value.evidence, observed.evidence))
        throw Error('Tutor response does not match the current selection');
      completed.add(actionId);
      return {verdict:value.verdict, evidence:value.evidence};
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', onAbort);
      if (current?.attemptId === attemptId) current = null;
    }
  }
  return {send, cancel};
}
