/* Widget runtime — stage-2 experiment for a protocol v1.1 draft.
 *
 * A "widget" op does not draw anything itself. It names a hand-written widget kind and gives parameters;
 * the widget expands (params → ordinary v1 ops, with coordinates computed by code), and the player diffs
 * the result against what is already on the board:
 *   new id        → built and revealed with the usual handwriting animation
 *   changed spec  → replaced in place (numeric parameters are tweened)
 *   gone id       → removed
 * Widgets also hand back "handles": things the student may drag once playback is idle. Dragging changes one
 * parameter, the widget is re-expanded, and the drop becomes a structured event that getState() reports.
 *
 * This file only defines things. It uses globals of the player page (objs, layer, build, reveal, wait, anim,
 * validateOp, INSTANT, TOKEN, inStep, runningFlag, paused) at call time, never at load time.
 */
const WIDGETS=Object.create(null);
const widgets=new Map();          // widget id → {id, kind, params, ids:Set, handles:[], step}
const studentEvents=[];
function registerWidget(kind,def){WIDGETS[kind]=def;}

function widgetCheck(op){
  if(typeof op.id!=='string'||!op.id.trim())return 'missing id';
  if(typeof op.kind!=='string'||!WIDGETS[op.kind])return `unknown widget kind ${JSON.stringify(op.kind)}`;
  if(op.params!==undefined&&(typeof op.params!=='object'||op.params===null||Array.isArray(op.params)))return 'params must be an object';
  const def=WIDGETS[op.kind];
  for(const [key,v] of Object.entries(op.params||{})){
    const valid=key==='show'?Array.isArray(v)&&v.every(part=>def.defaults.show.includes(part))
      :key==='answered'?typeof v==='boolean'
      :Object.hasOwn(def.validators,key)&&def.validators[key](v);
    if(!valid)return `invalid ${op.kind} parameter ${key}`;
  }
  return null;
}

function resetWidgets(keepEvents=false){
  widgets.clear();WD=null;contacts.clear();
  if(!keepEvents)studentEvents.length=0;
  const h=document.getElementById('hit');if(h)h.innerHTML='';
  const f=document.getElementById('fb');if(f){f.textContent='';f.className='';}
  renderEvents();
}

/* ───────── re-expanding a widget and diffing it against the board ───────── */
function lerpParam(def,key,a,b,k){
  if(def.lerp){const r=def.lerp(key,a,b,k);if(r!==undefined)return r;}
  if(typeof a==='number'&&typeof b==='number')return a+(b-a)*k;
  if(a&&b&&typeof a.x==='number'&&typeof b.x==='number')return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k};
  return k>=1?b:a;
}
async function syncWidget(w,p,step,opts,tok){
  const def=WIDGETS[w.kind],r=def.expand(p),seen=new Set();
  for(const raw of r.ops){
    const op={...raw,id:w.id+'.'+raw.id};seen.add(op.id);
    const err=validateOp(op);
    if(err){console.warn('widget op skipped:',err,op);continue;}
    const cur=objs.get(op.id);
    if(!cur){
      const o=build(op,layer,step,!!opts.reveal&&!INSTANT);o.widget=w.id;objs.set(op.id,o);w.ids.add(op.id);
      if(opts.reveal&&!INSTANT){await reveal(o,tok);await wait(160,tok);}
    }else if(JSON.stringify(cur.spec)!==JSON.stringify(op)){
      const o=build(op,layer,cur.step,false);o.widget=w.id;
      layer.insertBefore(o.g,cur.g);cur.g.remove();objs.set(op.id,o);
    }
  }
  for(const id of [...w.ids])if(!seen.has(id)){const o=objs.get(id);if(o)o.g.remove();objs.delete(id);w.ids.delete(id);}
  if(!opts.preview){w.params=p;w.handles=r.handles||[];}
}
// like anim(), but keeps running while the lesson is paused (a student's answer is given while it waits)
async function tween(ms,fn,tok){
  const t0=performance.now();fn(0);
  for(;;){await frame();if(tok!==TOKEN)throw CANCEL;const k=Math.min(1,(performance.now()-t0)/ms);fn(k);if(k>=1)return;}
}
async function morph(w,to,step,tok,ms,free){
  const def=WIDGETS[w.kind],from=w.params,run=free?tween:anim;
  const keys=(def.animate||[]).filter(k=>JSON.stringify(from[k])!==JSON.stringify(to[k])&&from[k]!==undefined&&to[k]!==undefined);
  if(keys.length&&w.ids.size&&!INSTANT){
    await run(ms||700,k=>{const p={...to};keys.forEach(key=>{p[key]=lerpParam(def,key,from[key],to[key],k);});syncWidget(w,p,step,{preview:true},tok);},tok);
  }
}
async function doWidget(op,step,tok){
  if(tok!==TOKEN)throw CANCEL;
  const def=WIDGETS[op.kind];
  let w=widgets.get(op.id);
  const error=widgetCheck(op);
  if(error||objs.has(op.id)||(w&&w.kind!==op.kind))throw new Error(error||'widget id conflict: '+op.id);
  if(WD)cancelDrag();
  if(!w){w={id:op.id,kind:op.kind,params:{...def.defaults},ids:new Set(),handles:[],step};widgets.set(op.id,w);}
  w.step=step;w.busy=true;
  const fb=document.getElementById('fb');if(fb){fb.textContent='';fb.className='';}
  let to={...w.params,...(op.params||{})};
  if(def.normalize)to=def.normalize(to,op.params||{});   // e.g. named positions → numbers, a new question resets the old answer
  await morph(w,to,step,tok);
  if(tok!==TOKEN)throw CANCEL;
  await syncWidget(w,to,step,{reveal:true},tok);
  if(tok!==TOKEN)throw CANCEL;
  w.busy=false;
  renderHandles();
  // a question waits for the student: reuse the "pause after this step" mechanism; the student resumes after reading the feedback
  if(to.ask&&!to.answered&&runningFlag&&!INSTANT)stepOnce=true;
}

/* ───────── handles: dragging once playback is idle ───────── */
const contacts=new Set();
const canInteract=()=>!inStep&&!(runningFlag&&!paused);
let WD=null;
function boardPt(ev){
  const s=document.getElementById('board'),matrix=s.getScreenCTM();
  if(!matrix)return null;
  const pt=s.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;
  const r=pt.matrixTransform(matrix.inverse());
  return Number.isFinite(r.x)&&Number.isFinite(r.y)?{x:r.x,y:r.y}:null;
}
function renderHandles(){
  const hit=document.getElementById('hit');hit.innerHTML='';
  for(const w of widgets.values())for(const h of w.handles){
    const g=h.hit;let e;
    if(g.type==='line')e=mk('line',{x1:g.x1,y1:g.y1,x2:g.x2,y2:g.y2,stroke:'transparent','stroke-width':g.w||56,'stroke-linecap':'round'},hit);
    else e=mk('circle',{cx:g.cx,cy:g.cy,r:g.r||46,fill:'transparent'},hit);
    e.setAttribute('class','whit');
    e.addEventListener('pointerdown',ev=>{
      if(!canInteract()||w.busy||WD||contacts.size>1||ev.button!==0||ev.isPrimary===false)return;
      ev.preventDefault();
      try{document.getElementById('board').setPointerCapture?.(ev.pointerId);}
      catch(err){if(err.name!=='NotFoundError')throw err;} // synthetic pointers have no capture
      WD={w,h,initial:w.params,pointer:ev.pointerId,x:ev.clientX,y:ev.clientY,tok:TOKEN};
    });
  }
}
function cancelDrag(){
  const drag=WD;WD=null;
  if(!drag||!drag.moved||drag.tok!==TOKEN)return;
  const {w,initial}=drag;
  syncWidget(w,initial,w.step,{preview:true},drag.tok);
  w.busy=false;
}
function dragTarget(drag,ev){
  const {w,h,initial,x,y}=drag;
  // Use CSS pixels before transforming into the board's viewBox.
  if(Math.hypot(ev.clientX-x,ev.clientY-y)<5)return null;
  const pt=boardPt(ev);
  if(!pt)return null;
  const value=h.value(pt,initial);
  if(value==null||!WIDGETS[w.kind].validators[h.param](value))return null;
  return {...initial,[h.param]:value};
}
function onDragMove(ev){
  if(!WD||WD.pointer!==ev.pointerId)return;
  if(!canInteract()||WD.tok!==TOKEN)return cancelDrag();
  const {w,initial,tok}=WD,p=dragTarget(WD,ev);
  if(!p&&!WD.moved)return;
  WD.moved=true;w.busy=true;
  syncWidget(w,p||initial,w.step,{preview:true},tok);
}
async function onDragEnd(ev){
  if(!WD||WD.pointer!==ev.pointerId)return;
  const {w,h,initial,tok}=WD;
  if(!canInteract()||tok!==TOKEN)return cancelDrag();
  const p=dragTarget(WD,ev);
  if(!p)return cancelDrag();
  const from=initial[h.param],to=p[h.param];
  const res=h.onDrop?h.onDrop(p,{from,to}):null;
  if(h.onDrop&&!res)return cancelDrag();
  WD=null;w.busy=true;
  // Record only the student's release point until the feedback has finished drawing.
  const entry={seq:studentEvents.length+1,t:new Date().toLocaleTimeString('en-GB'),widget:w.id,kind:w.kind,event:'drag',param:h.param,from,to};
  studentEvents.push(entry);
  try{
    await syncWidget(w,p,w.step,{},tok);
    if(tok!==TOKEN)throw CANCEL;
    if(res?.patch){
      const target={...p,...res.patch};
      await morph(w,target,w.step,tok,350,true);
      if(tok!==TOKEN)throw CANCEL;
      await syncWidget(w,target,w.step,{},tok);
    }
    if(tok!==TOKEN)throw CANCEL;
    if(res?.result)entry.result=res.result;
    entry.state=WIDGETS[w.kind].visible(w.params).state;
    const fb=document.getElementById('fb');
    if(res?.say&&fb){fb.textContent=(res.ok===true?'✓ ':res.ok===false?'✗ ':'')+res.say;fb.className=res.ok===true?'ok':res.ok===false?'bad':'';}
    renderEvents();renderHandles();
  }catch(e){if(e!==CANCEL)throw e;}
  finally{w.busy=false;}
}
{
  const bs=document.getElementById('board');
  // A second touch can land outside the board. Keep both blocked until released.
  window.addEventListener('pointerdown',ev=>{
    contacts.add(ev.pointerId);
    if(contacts.size>1)cancelDrag();
  },true);
  bs.addEventListener('pointermove',onDragMove);
  window.addEventListener('pointerup',ev=>{contacts.delete(ev.pointerId);onDragEnd(ev);},true);
  window.addEventListener('pointercancel',ev=>{
    contacts.delete(ev.pointerId);
    if(WD?.pointer===ev.pointerId)cancelDrag();
  },true);
  bs.addEventListener('lostpointercapture',ev=>{
    if(WD?.pointer===ev.pointerId){contacts.delete(ev.pointerId);cancelDrag();}
  });
  window.addEventListener('blur',()=>{contacts.clear();cancelDrag();});
  // The player declares its playback state after both widget scripts load.
  document.addEventListener('DOMContentLoaded',()=>{
    setInterval(()=>document.body.classList.toggle('canDrag',canInteract()),150);
  },{once:true});
}
function renderEvents(){
  const p=document.getElementById('evlog');if(!p)return;
  const box=document.getElementById('events');
  box.style.display=studentEvents.length?'block':'none';
  p.textContent=studentEvents.slice(-8).reverse().map(e=>JSON.stringify(e)).join('\n');
}
// A continuation starts on the already-rendered *post*-drag board. Rebuild the
// event from that board instead of trusting an embedded copy of its solution.
function restoreStudentEvents(events){
  const restored=events.map(({widget,event,param,from,to},i)=>{
    const w=widgets.get(widget);
    if(!w||w.busy||event!=='drag'||!w.handles.some(h=>h.param===param)||
       !Number.isFinite(from)||!Number.isFinite(to)||!WIDGETS[w.kind].validators[param](from)||
       !WIDGETS[w.kind].validators[param](to))throw new Error('invalid widget event: '+widget);
    return {seq:i+1,widget,kind:w.kind,event,param,from,to,state:WIDGETS[w.kind].visible(w.params).state};
  });
  studentEvents.splice(0,studentEvents.length,...restored);renderEvents();
}
function widgetState(){
  const visible=[];
  for(const w of widgets.values()){
    if(w.busy||[...w.ids].some(id=>!objs.has(id)||objs.get(id).erasing))continue;
    visible.push({id:w.id,kind:w.kind,...WIDGETS[w.kind].visible(w.params)});
  }
  // A caller retaining a snapshot must not see a later answer through shared references.
  return JSON.parse(JSON.stringify({
    widgets:visible,student_events:studentEvents.slice(-10),
    student_events_total:studentEvents.length,student_events_truncated:studentEvents.length>10
  }));
}
