// Personal annotations are private to one lesson + content/board revision.
// A gesture is a preview until the final pointerup. Only complete marks are saved.
const W = 1600, H = 900, FIT = [0, 0, W, H];
const TOOLS = ['ask', 'pen', 'point', 'select', 'erase', 'pan'];
const colorOK = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const center = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const client = e => [e.clientX, e.clientY];
const transform = (matrix, [x,y]) => [matrix.a*x + matrix.c*y + matrix.e, matrix.b*x + matrix.d*y + matrix.f];
const inside = ([x,y]) => x >= 0 && x <= W && y >= 0 && y <= H;
const path = points => 'M' + points.join(' L');
function frame(x, y, width) {
  const w = clamp(width, W/6, W), h = w * H/W;
  return [clamp(x, -w*.12, W-w*.88), clamp(y, -h*.12, H-h*.88), w, h];
}
function shape(parent, tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}
function touches(mark, pt, radius) {
  const points = mark.points;
  if (distance(points[0], pt) <= radius) return true;
  for (let i = 1; i < points.length; ++i) {
    const [x,y] = points[i-1], dx = points[i][0]-x, dy = points[i][1]-y;
    const k = clamp(((pt[0]-x)*dx + (pt[1]-y)*dy) / (dx*dx + dy*dy || 1), 0, 1);
    if (distance([x + k*dx, y + k*dy], pt) <= radius) return true;
  }
  return false;
}
function cleanMark(m) {
  if (typeof m.id!=='string' || !/^m[1-9]\d*$/.test(m.id) || !colorOK(m.color) || !['stroke','point'].includes(m.kind) ||
      !Array.isArray(m.points) || !m.points.length || (m.kind === 'point' && m.points.length !== 1))
    throw Error('Bad mark');
  const points = m.points.map(p => {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite) || !inside(p))
      throw Error('Bad point');
    return [p[0],p[1]];
  });
  return {id:m.id, points, color:m.color, kind:m.kind};
}

export function createInk({svg, layer, key, onChange, onPick, onView, onError}) {
  const storageKey = 'whiteboard:ink:v1:' + key;
  const controller = new AbortController(), contacts = new Map(), elements = new Map();
  const past = [], future = [], selection = new Set();
  let marks = [], seq = 0, view = [...FIT], saved = true, visible = true;
  let tool = 'ask', color = '#b44935', drag = null, timer;
  const originalTouch = svg.style.touchAction, originalPointer = layer.style.pointerEvents;
  svg.style.touchAction = 'none';
  layer.style.pointerEvents = 'none';
  const overlay = shape(svg, 'g', {'data-ink-overlay':'', 'pointer-events':'none'});
  const listen = (target, name, fn, options = {}) =>
    target.addEventListener(name, fn, {...options, signal:controller.signal});

  function storageError() {
    saved = false;
    onError?.();
  }
  function load() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!Array.isArray(data.view) || data.view.length !== 4 || !data.view.every(Number.isFinite) ||
          !Number.isSafeInteger(data.seq) || data.seq < 0) throw Error('Bad session');
      const loaded = data.marks.map(cleanMark);
      if (new Set(loaded.map(m=>m.id)).size !== loaded.length || loaded.some(m=>+m.id.slice(1)>data.seq))
        throw Error('Bad ids');
      marks = loaded; seq = data.seq; view = frame(...data.view); visible = data.visible !== false;
    } catch { storageError(); }
  }
  function save() {
    if (!saved) return;
    try { localStorage.setItem(storageKey, JSON.stringify({marks, seq, view, visible})); }
    catch {
      // Do not restore an older, already erased note after a failed replacement.
      try { localStorage.removeItem(storageKey); } catch {}
      storageError();
    }
  }
  function drawMark(parent, mark) {
    const [x,y] = mark.points[0];
    if (mark.kind === 'point' || mark.points.length === 1) {
      return shape(parent, 'circle', {cx:x, cy:y, r:mark.kind==='point'?11:4, fill:mark.color,
        stroke:mark.color, 'stroke-width':mark.kind==='point'?3:1, 'vector-effect':'non-scaling-stroke'});
    }
    return shape(parent, 'path', {d:path(mark.points), fill:'none', stroke:mark.color,
      'stroke-width':3, 'stroke-linecap':'round', 'stroke-linejoin':'round', 'vector-effect':'non-scaling-stroke'});
  }
  function box(x,y,width,height) {
    return shape(overlay, 'rect', {x,y,width,height,rx:6,fill:'none',stroke:'#097873',
      'stroke-dasharray':'5 4','stroke-width':1.6,'vector-effect':'non-scaling-stroke'});
  }
  function render() {
    layer.replaceChildren(); overlay.replaceChildren(); elements.clear();
    layer.style.display = visible ? '' : 'none';
    for (const m of marks) {
      const el = drawMark(layer,m);
      el.dataset.mark = m.id; el.dataset.kind = m.kind;
      elements.set(m.id, el);
      if (visible && selection.has(m.id)) {
        const b = el.getBBox(), pad = 15;
        box(b.x-pad, b.y-pad, b.width+pad*2, b.height+pad*2);
      }
    }
  }
  function selectIds(ids) {
    const next = new Set(visible ? marks.filter(m=>ids.includes(m.id)).map(m=>m.id) : []);
    if (next.size === selection.size && [...next].every(id=>selection.has(id))) return;
    selection.clear(); next.forEach(id=>selection.add(id));
    render(); onChange?.('select');
  }
  function replace(next, reason, selectedId) {
    selection.clear();
    if (selectedId) { selection.add(selectedId); visible = true; }
    marks = next;
    render(); save(); onChange?.(reason);
  }
  function commit(next, reason, selectedId) {
    past.push(marks);
    if (past.length > 100) past.shift();
    future.length = 0;
    replace(next, reason, selectedId);
  }
  function history(from, to, reason) {
    cancel();
    if (!from.length) return;
    to.push(marks);
    replace(from.pop(), reason);
  }
  function hit(pt, radius) {
    if (visible) for (let i=marks.length-1; i>=0; --i) {
      if (touches(marks[i],pt,radius)) return marks[i].id;
    }
  }
  function erase(g, pt) {
    // Sweep between sparse pointer samples. A whole pass is one undo operation.
    const from = g.last || pt, count = Math.max(1,Math.ceil(distance(pt,from)/g.radius));
    for (let i=1; i<=count; i++) {
      const sample = from.map((v,j)=>v+(pt[j]-v)*i/count);
      for (const m of marks) if (!g.removed.has(m.id) && touches(m,sample,g.radius)) {
        g.removed.add(m.id);
        elements.get(m.id).style.opacity = '.2';
      }
    }
    g.last = pt;
  }

  function setView(next) {
    view = next;
    svg.setAttribute('viewBox', view.join(' '));
  }
  function world(pt) {
    return transform(svg.getScreenCTM().inverse(),pt);
  }
  function beginView(mode, pos, span=1) {
    clearTimeout(timer); render();
    drag = {mode, base:view, matrix:svg.getScreenCTM().inverse(), anchor:world(pos), span:Math.max(1,span)};
    onView?.();
  }
  function moveView(g, pos, span=1) {
    const w = clamp(g.base[2]*g.span/Math.max(.001,span), W/6, W);
    // Anchor the same paper coordinate under the moving finger(s), including letterboxing.
    const p = transform(g.matrix,pos), k = w/g.base[2];
    setView(frame(g.anchor[0]-(p[0]-g.base[0])*k, g.anchor[1]-(p[1]-g.base[1])*k, w));
    onView?.();
  }
  function cancel() {
    clearTimeout(timer);
    if (drag) {
      if (drag.mode==='pan' || drag.mode==='pinch') save();
      drag = null; render();
    }
    contacts.clear();
  }
  function down(e) {
    if (e.button!==0 || contacts.has(e.pointerId)) return;
    const type = e.pointerType, pos = client(e), first = contacts.values().next().value;
    if (first && first.type!==type) {
      if (type!=='pen') return; // Ignore palm touches while the pen is down.
      cancel();
    }
    if (!contacts.size && tool==='ask' && e.target.closest('[data-curve]')) return;
    if (!contacts.size && !inside(world(pos)) && tool!=='pan' && tool!=='ask') return;
    if (!contacts.size && type==='touch' && !e.isPrimary) return;
    e.preventDefault();
    contacts.set(e.pointerId, {type,pos});
    try { svg.setPointerCapture(e.pointerId); }
    catch (err) { if (err.name!=='NotFoundError') throw err; } // synthetic pointer
    if (contacts.size>1) {
      if (contacts.size===2 && type==='touch' && drag)
        beginView('pinch',center(first.pos,pos),distance(first.pos,pos));
      return;
    }
    if (tool==='pan') { beginView('pan',pos); return; }
    const pt = world(pos), matrix = svg.getScreenCTM();
    const radius = 11/Math.hypot(matrix.a,matrix.b);
    const g = drag = {mode:tool, start:pos, pt, radius, moved:false, target:e.target.closest('[data-target]')?.dataset.target};
    if (tool==='ask') {
      timer = setTimeout(()=>{ if (drag===g && !g.moved) beginView('pan',pos); },420);
    } else if (tool==='pen' || tool==='point') {
      onView?.();
      g.points = [pt];
      g.preview = drawMark(overlay, {points:g.points,kind:tool==='point'?'point':'stroke',color});
    } else if (tool==='erase' && visible) {
      g.removed = new Set(); erase(g,pt);
    }
  }
  function move(e) {
    const touch = contacts.get(e.pointerId), g = drag;
    if (!touch || !g) return;
    const pos = touch.pos = client(e);
    if (g.mode==='pinch') {
      const [a,b] = contacts.values();
      moveView(g,center(a.pos,b.pos),distance(a.pos,b.pos)); return;
    }
    if (g.mode==='pan') { moveView(g,pos); return; }
    if (distance(pos,g.start)>=5) { g.moved=true; clearTimeout(timer); }
    const [x,y] = world(pos), pt = [clamp(x,0,W),clamp(y,0,H)];
    if (g.mode==='pen') {
      if (distance(g.points.at(-1),pt) < .5) return;
      g.points.push(pt);
      if (g.points.length===2) {
        g.preview.remove();
        g.preview = drawMark(overlay,{kind:'stroke',points:g.points,color});
      } else g.preview.setAttribute('d',path(g.points));
    } else if (g.mode==='erase' && g.removed) erase(g,pt);
    else if (g.mode==='select' && g.moved) {
      g.rect?.remove();
      const [a,b] = g.pt;
      g.rect = box(Math.min(a,x),Math.min(b,y),Math.abs(x-a),Math.abs(y-b));
    }
  }
  function up(e) {
    if (!contacts.has(e.pointerId)) return;
    clearTimeout(timer);
    const g = drag;
    if (g) move(e);
    contacts.delete(e.pointerId);
    drag = null;
    if (!g) return; // All fingers must lift before another single-finger stroke.
    if (g.mode==='pan' || g.mode==='pinch') { save(); return; }
    render();
    if (g.mode==='pen' || (g.mode==='point' && !g.moved)) {
      const mark = {id:'m'+(++seq),points:g.points,color,kind:g.mode==='point'?'point':'stroke'};
      commit([...marks, mark], 'draw', mark.id);
    } else if (g.mode==='erase' && g.removed?.size) {
      commit(marks.filter(m=>!g.removed.has(m.id)), 'erase');
    } else if (g.mode==='select' && g.moved) {
      const [x,y] = world(client(e)), [a,b] = g.pt;
      selectIds(marks.filter(m=>m.points.every(([u,v])=>(u-x)*(u-a)<=0 && (v-y)*(v-b)<=0)).map(m=>m.id));
    } else if (!g.moved && (g.mode==='ask' || g.mode==='select')) {
      const markId = hit(g.pt,g.radius);
      if (g.mode==='select') {
        const ids = new Set(selection);
        if (!markId) ids.clear();
        else if (ids.has(markId)) ids.delete(markId);
        else ids.add(markId);
        selectIds([...ids]);
      } else {
        selectIds(markId?[markId]:[]);
        if (markId || g.target) onPick?.({id:g.target,markId});
      }
    }
  }

  load(); setView(view); render();
  listen(svg,'pointerdown',down);
  listen(svg,'pointermove',move);
  listen(svg,'pointerup',up);
  listen(svg,'pointercancel',e=>{ if (contacts.has(e.pointerId)) cancel(); });
  listen(svg,'lostpointercapture',e=>{ if (e.target===svg && contacts.has(e.pointerId)) cancel(); });
  listen(svg,'contextmenu',e=>e.preventDefault());
  listen(window,'blur',cancel);
  listen(window,'resize',cancel);
  listen(svg,'wheel',e=>{
    if (drag || !(e.ctrlKey || e.metaKey || tool==='pan')) return;
    e.preventDefault();
    beginView('pan',client(e));
    moveView(drag,client(e),Math.exp(clamp(-e.deltaY*.002,-1,1)));
    drag=null; save();
  },{passive:false});

  return {
    setTool(next) {
      if (!TOOLS.includes(next) || next===tool) return;
      cancel(); tool=next;
      if (tool==='select') selectIds([]);
      onChange?.('tool');
    },
    setColor(next) {
      if (!colorOK(next) || next===color) return;
      cancel(); color=next; onChange?.('color');
    },
    undo:()=>history(past,future,'undo'),
    redo:()=>history(future,past,'redo'),
    clear() {
      cancel(); past.length = future.length = 0;
      visible = true; replace([], 'clear');
    },
    toggle() {
      cancel(); visible=!visible; selection.clear();
      render(); save(); onChange?.('visibility'); return visible;
    },
    fit() { cancel(); setView([...FIT]); save(); },
    selectIds, clearSelection:()=>selectIds([]),
    selected:()=>marks.filter(m=>selection.has(m.id)).map(cleanMark),
    all:()=>marks.map(cleanMark),
    status:()=>({visible,canUndo:!!past.length,canRedo:!!future.length,tool,color,view:[...view],saved}),
    destroy() {
      cancel(); controller.abort(); overlay.remove(); layer.replaceChildren();
      svg.style.touchAction = originalTouch; layer.style.pointerEvents = originalPointer; layer.style.display = '';
    }
  };
}
