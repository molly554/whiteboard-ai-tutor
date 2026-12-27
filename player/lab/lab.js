import {createInk} from '../ink/ink.js';
import {createAdapter} from '../tutor/adapter.js';
import {lesson, renderOps, judge, config} from '../../scenarios/drawing/lessons.mjs';

const $ = id => document.getElementById(id);
const url = new URL(location.href);
const lang = url.searchParams.get('lang') === 'zh' ? 'zh' : 'en';
const zh = lang === 'zh';
const t = (en,cn) => zh ? cn : en;
const course = Array.from($('lesson').options).some(o=>o.value === url.searchParams.get('s'))
  ? url.searchParams.get('s') : 'water';
const book = lesson(course,lang), board = $('board'), adapter = createAdapter();
const key = course + ':content1:board1';
const progressKey = 'wb:progress:' + key + ':' + lang;
const mode = t('Rule-based demo','规则演示');
const localMode = ['127.0.0.1','localhost'].includes(url.hostname) && url.searchParams.get('model')==='1';
let service = null, rulesChosen = false;
let step = 0, shifts = {supply:0,demand:0}, lastAction = null, action = null;
let intent = '', target = '', ink, generation = 0, retry = null, activeRequest = null;
let dirty = false, wasPlaying = false, interaction = false, spokenLang = lang;
let paused = true, follow = true, advanceAfter = 0, lastTime = 0;
let currentlyDrawing = null, interrupted = [];
let corrections = [], nextExample = -1;
let visibleOps = [], gesture = null;
const frame = document.createElementNS.bind(document,'http://www.w3.org/2000/svg');
const colors = {ink:'#193a35',red:'#ae4b34',green:'#087b4a',blue:'#265caa',gray:'#71847d',sun:'#b67918'};
const scale = () => Math.abs(board.getScreenCTM()?.a || 1);

document.documentElement.lang = zh ? 'zh-CN' : 'en';
document.title = book.title + ' · Whiteboard AI Tutor';
if (zh) {
  for(const el of document.querySelectorAll('[data-zh]'))el.textContent=el.dataset.zh;
  $('back').href='../../gallery.zh.html';
  $('language').textContent='English';
  $('question').placeholder='询问当前步骤';
  const names={undo:'撤销',redo:'恢复',previous:'上一步',next:'下一步',color:'笔迹颜色',lesson:'选择课程',question:'提问',answerLang:'答复语言',close:'关闭',board:'互动白板'};
  for(const [id,name] of Object.entries(names)) $(id).setAttribute('aria-label',name);
}
const other = new URL(url);
other.searchParams.set('lang',zh?'en':'zh');
$('language').href=other.href;
$('lesson').value=course;
$('lesson').onchange=()=>{
  cancelPending();
  url.searchParams.set('s',$('lesson').value);
  location.assign(url.href);
};
$('mode').textContent=mode;
$('title').textContent=book.title;
$('task').textContent=book.task;
$('hint').textContent=course==='market'
  ? t('Use Ask to drag a line, then select the move to check it.','在指选模式拖动曲线，再选取本次移动进行检查。')
  : t('The latest mark is selected automatically. Use Select to change it.','新笔迹会自动选中。点“选择”可以改选。');
$('try').textContent=course==='market'?t('Select last move','选取上次移动'):course==='plot'?t('Place a point','标一个点'):t('Draw a line','画一条线');
$('privacy').textContent=t('Rules check these four tasks on your device. Your marks stay here.','本机规则仅检查这四个任务。个人笔迹保存在本机。');
$('question').addEventListener('input',()=>{dirty=true;cancelPending();});

function svgOp(o) {
  const tag = o.op==='write'?'text':o.op;
  if(!['text','rect','ellipse','line','path'].includes(tag))throw Error('Unknown drawing op');
  const e = frame(tag);
  const attr=(k,v)=>e.setAttribute(k,v);
  e.dataset.id=o.id;
  if(o.target)e.dataset.target=o.target;
  if(o.curve)e.dataset.curve=o.curve;
  const color=colors[o.color]||colors.ink;
  for(const k of ['x','y','x1','x2','y1','y2','cx','cy','rx','ry','d'])if(o[k]!=null)attr(k,o[k]);
  if(tag==='text'){
    const size=o.size||40;
    attr('font-size',size);attr('fill',color);attr('text-anchor',o.anchor||'start');
    attr('font-weight',o.id==='heading'?650:500);
    for(const [n,txt] of o.text.split('\n').entries()){
      const span=frame('tspan');
      span.setAttribute('x',o.x);span.setAttribute('y',o.y+size*(.82+n*1.25));
      span.textContent=txt;e.append(span);
    }
  }else{
    if(tag==='rect'){attr('width',o.w);attr('height',o.h);attr('rx',20);}
    attr('fill',o.fill?colors[o.fill]:'none');
    if(o.fill)attr('fill-opacity',tag==='rect'?.07:.8);
    attr('stroke',color);attr('stroke-width',o.width||5);
    attr('stroke-linecap','round');attr('stroke-linejoin','round');
    if(o.dash)attr('stroke-dasharray','14 11');
    if(o.arrow)attr('marker-end','url(#tip)');
    if(o.target&&tag==='rect')attr('pointer-events','all');
  }
  if(o.curve){
    const g=frame('g'),hit=e.cloneNode();
    hit.removeAttribute('data-id');hit.setAttribute('stroke-width',Math.max(30,22/scale()));
    hit.setAttribute('stroke','transparent');hit.removeAttribute('marker-end');
    g.append(e,hit);return g;
  }
  return e;
}
board.insertAdjacentHTML('afterbegin','<defs><marker id="tip" orient="auto" refX="5" refY="3" markerWidth="6" markerHeight="6"><path d="M0,0 L6,3 L0,6Z" fill="context-stroke"/></marker></defs>');

function storeProgress() {
  try{localStorage.setItem(progressKey,JSON.stringify({step,shifts,lastAction,corrections,nextExample}));}
  catch{$('storage').hidden=false;}
}
function restore(){
  try{
    const d=JSON.parse(localStorage.getItem(progressKey));
    if(!d||!Number.isInteger(d.step)||!book.steps[d.step])return;
    if(!['supply','demand'].every(k=>Number.isFinite(d.shifts?.[k])&&Math.abs(d.shifts[k])<=3))return;
    step=d.step;shifts=d.shifts;lastAction=d.lastAction;
    if(Number.isInteger(d.nextExample))nextExample=d.nextExample;
    if(Array.isArray(d.corrections)) corrections=d.corrections;
    if(d.corrections?.length)$('tutor').replaceChildren(...corrections.map(svgOp));
  }catch{corrections=[];$('storage').hidden=false;}
}
function repaint(){
  visibleOps=renderOps(course,lang,step,shifts);
  $('teaching').replaceChildren(...visibleOps.map(svgOp));
  const s=book.steps[step];
  $('stepTitle').textContent=t('Step ','第 ')+(step+1)+t(' · ',' 步 · ')+s.title;
  $('caption').textContent=nextExample===step ? book.example : s.say;
  $('steps').replaceChildren(...book.steps.map((_,i)=>{
    const bar=document.createElement('span');bar.className=i===step?'current':i<step?'seen':'';return bar;
  }));
  $('previous').disabled=step===0;
  $('next').disabled=step===book.steps.length-1;
}
function pause(value){
  paused=value;
  $('play').setAttribute('aria-pressed',String(!paused));
  $('play').textContent=paused?t('▶ Play','▶ 播放'):t('Ⅱ Pause','Ⅱ 暂停');
}
function closeEditor(){
  $('dialog').hidden=true;
  $('consent').hidden=true;
  intent='';
}
function cancelPending(){
  generation++;
  activeRequest=null;retry=null;
  adapter.cancel();
  $('consent').hidden=true;
  $('submit').disabled=false;
}
function clearReply(){
  $('feedback').hidden=true;
  $('supplement').hidden=true;
}
function go(to){
  cancelPending();closeEditor();clearReply();pause(true);
  $('resume').hidden=true;
  interaction=false;wasPlaying=false;
  if(to<=step)corrections=[];
  step=to;advanceAfter=0;target='';action=null;clarifySelection=null;
  currentlyDrawing=null;interrupted=[];
  $('tutor').replaceChildren(...corrections.map(svgOp));
  ink.clearSelection();syncTools();
  repaint();storeProgress();
}
function restart(){
  shifts={supply:0,demand:0};lastAction=null;nextExample=-1;
  go(0);ink.fit();follow=true;
}
$('restart').onclick=restart;
$('next').onclick=()=>go(step+1);
$('previous').onclick=()=>go(step-1);
function continueLesson(){
  if(activeRequest)return;
  closeEditor();$('resume').hidden=true;
  if(currentlyDrawing){currentlyDrawing.waiting=false;return;}
  if(interrupted.length){currentlyDrawing=interrupted.pop();currentlyDrawing.waiting=false;return;}
  if(step===book.steps.length-1&&advanceAfter>=8500){restart();}
  if(follow)ink.fit();
  interaction=false;dirty=false;wasPlaying=false;
  pause(false);
}
$('resume').onclick=continueLesson;
$('play').onclick=()=>{
  if(!paused){pause(true);return;}
  if(!$('dialog').hidden || activeRequest)return;
  continueLesson();
};
function loop(now){
  const dt=Math.min(80,now-lastTime);lastTime=now;
  if(currentlyDrawing&&!currentlyDrawing.waiting){
    const draw=currentlyDrawing;
    draw.elapsed+=dt;
    const n=Math.min(draw.ops.length,Math.floor(draw.elapsed/420)+1);
    for(;draw.count<n;draw.count++)$('tutor').append(draw.nodes[draw.count]);
    if(draw.elapsed>=draw.ops.length*420){
      corrections.push(...draw.ops);
      currentlyDrawing=null;storeProgress();
      if(interrupted.length)currentlyDrawing=interrupted.pop();
      $('resume').hidden=false;
    }
  }else if(!paused){
    advanceAfter+=dt;
    if(advanceAfter>=8500&&!gesture){
      if(step===book.steps.length-1)pause(true);
      else{
        step++;advanceAfter=0;
        if(follow)ink.fit();
        repaint();storeProgress();
      }
    }
  }
  requestAnimationFrame(loop);
}

function showSelection(){
  const selected=ink.selected();
  $('selection').textContent=action?t('Selected move: ','已选移动 · ')+action.curve:
    selected.length?t('Selected marks: ','已选笔迹 · ')+selected.length:
    target?t('Target: ','目标 · ')+target:t('Nothing selected','未选择笔迹或操作');
  $('check').disabled=!selected.length&&!action;
  $('preview').textContent=intent==='drawing'?$('selection').textContent:
    t('Choose a prompt about this step.','选择一个与本步相关的问题。');
  if(intent==='drawing'&&!activeRequest)$('submit').disabled=!selected.length&&!action;
}
function syncTools(reason){
  if(!ink)return;
  const state=ink.status();
  if(['draw','select','erase','undo','redo','clear','visibility'].includes(reason)){
    cancelPending();
    action=null;target='';
    if(['draw','erase','undo','redo','clear'].includes(reason)){dirty=true;clarifySelection=null;}
    if(reason==='draw'||reason==='erase')follow=false;
    if(!currentlyDrawing)clearReply();
  }
  for(const b of document.querySelectorAll('button[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===state.tool));
  board.dataset.tool=state.tool;
  $('undo').disabled=!state.canUndo;$('redo').disabled=!state.canRedo;
  $('visibility').textContent=state.visible?t('Hide','隐藏'):t('Show','显示');
  $('try').disabled=course==='market'&&!lastAction;
  showSelection();
}
function tool(id){
  if(!ink.status().visible && ['point','pen','select'].includes(id))ink.toggle();
  ink.setTool(id);syncTools();
}
function chooseMove(){
  if(!lastAction)return;
  cancelPending();ink.clearSelection();action=structuredClone(lastAction);target='';showSelection();
}
$('try').onclick=()=>{
  if(course==='market')chooseMove();else tool(course==='plot'?'point':'pen');
  if(matchMedia('(max-width:860px)').matches)board.scrollIntoView({block:'center'});
};
for(const button of document.querySelectorAll('[data-tool]'))button.onclick=()=>{
  tool(ink.status().tool===button.dataset.tool?'ask':button.dataset.tool);
};
$('color').oninput=e=>ink.setColor(e.target.value);
$('visibility').onclick=()=>ink.toggle();
$('undo').onclick=()=>ink.undo();
$('redo').onclick=()=>ink.redo();
$('follow').onclick=()=>{follow=true;ink.fit();};
$('clear').onclick=()=>{
  if(!confirm(t('Clear personal marks for this lesson on this device?','清除本机这节课的个人笔迹？')))return;
  ink.clear();restart();$('history').querySelector('ol').replaceChildren();
};
$('share').onclick=async()=>{
  const link=new URL('./',location.href);
  link.searchParams.set('s',course);link.searchParams.set('lang',lang);
  try{await navigator.clipboard.writeText(link.href);$('share').textContent=t('Link copied','已复制课程链接');}
  catch{prompt(t('Copy the lesson link','复制课程链接'),link.href);}
};

// A curve move is its own selectable action. Dragging never dispatches a check.
function cancelGesture(){
  if(!gesture)return;
  shifts=gesture.before;gesture=null;repaint();
}
let clarifySelection=null;
board.addEventListener('pointerdown',e=>{
  if(gesture){cancelGesture();return;}
  const curve=e.target.closest('[data-curve]')?.dataset.curve;
  if(!curve||ink.status().tool!=='ask'||!e.isPrimary||e.button!==0)return;
  e.preventDefault();
  gesture={curve,pointer:e.pointerId,before:{...shifts},start:e.clientX};
  board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',e=>{
  if(gesture?.pointer!==e.pointerId)return;
  const {start,curve,before}=gesture;
  const dx=(e.clientX-start)/scale()/config.market.unitX;
  const shift=Math.min(3,Math.max(-3,Math.round((before[curve]+dx)*10)/10));
  if(shift!==shifts[curve]){shifts[curve]=shift;repaint();}
});
board.addEventListener('pointerup',e=>{
  if(gesture?.pointer!==e.pointerId)return;
  const {start,curve,before}=gesture;
  if(Math.abs(e.clientX-start)<5 || shifts[curve]===before[curve]){cancelGesture();return;}
  gesture=null;
  dirty=true;lastAction={curve,from:before,to:{...shifts}};
  cancelPending();action=null;target='';clearReply();
  ink.clearSelection();syncTools();storeProgress();
});
for(const name of ['pointercancel','lostpointercapture']) board.addEventListener(name,cancelGesture);
window.addEventListener('blur',cancelGesture);

function beginAsk(kind){
  if(!intent){
    wasPlaying=!paused;dirty=false;
    if(currentlyDrawing)currentlyDrawing.waiting=true;
  }
  pause(true);cancelPending();intent=kind;
  $('dialog').hidden=false;
  $('choices').hidden=kind==='drawing';
  $('formTitle').textContent=kind==='drawing'?t('Check selection','检查选区'):t('Ask about this step','询问当前步骤');
  $('submit').textContent=kind==='drawing'?t('Check','检查'):t('Send','发送');
  $('resume').hidden=true;
  showSelection();
  if(matchMedia('(max-width:860px)').matches)$('dialog').scrollIntoView({block:'nearest'});
}
function closeAsk(){
  const empty=wasPlaying&&!dirty&&!interaction&&!$('question').value.trim();
  cancelPending();closeEditor();
  if(empty)pause(false);
  else $('resume').hidden=false;
}
$('ask').onclick=()=>beginAsk('text');
$('check').onclick=()=>beginAsk('drawing');
$('close').onclick=closeAsk;
$('why').onclick=()=>{$('question').value=t('Explain why','说明原因');dirty=true;};
$('example').onclick=()=>{$('question').value=t('Another example','换个例子');dirty=true;};
$('answerLang').onchange=()=>{cancelPending();dirty=true;showSelection();};
function replyLanguage(q){
  if($('answerLang').value!=='auto')return $('answerLang').value;
  if(/用英文|in english/i.test(q))return 'en';
  if(/中文|in chinese|[\u4e00-\u9fff]/i.test(q))return 'zh';
  return /[a-z]/i.test(q)?'en':lang;
}
function showAnswer(kind,text,source=mode){
  const labels={
    correct:t('That’s right','正确'),corrected:t('Look at the difference','对比两条线'),
    clarify:t('One more detail','请再确认'),ignore:t('Try selecting a mark','请选中要检查的笔迹'),
    explanation:t('Step explanation','本步说明'),error:t('Could not check','检查失败')
  };
  $('answerType').textContent=labels[kind]+' · '+source;
  $('feedback').dataset.kind=kind;
  $('feedback').hidden=false;$('answer').textContent=text;
  $('supplement').hidden=true;
}
function addDrawing(ops){
  if(!ops.length)return;
  const nodes=ops.map(svgOp);
  if(currentlyDrawing)interrupted.push(currentlyDrawing);
  currentlyDrawing={ops,nodes,count:0,elapsed:0,waiting:false};
  $('resume').hidden=true;pause(true);
}
function record(answer,q){
  const li=document.createElement('li');
  li.textContent=(q||$('formTitle').textContent)+' — '+answer.text;
  $('history').querySelector('ol').prepend(li);
}
function accept(response,q,replyLang,marks,source=mode){
  record(response,q);
  interaction=true;wasPlaying=false;dirty=false;spokenLang=replyLang;
  closeEditor();$('question').value='';$('answerLang').value='auto';
  $('resume').hidden=false;
  showAnswer(response.verdict,response.text,source);
  clarifySelection=response.verdict==='clarify'?marks.map(m=>m.id):null;
  if(response.verdict==='explanation'){
    $('supplement').hidden=false;
  }else if(response.verdict==='corrected'){
    nextExample=step+1;
    addDrawing(response.ops);
  }
}
$('supplement').onclick=()=>{
  $('supplement').hidden=true;
  const anchor=visibleOps.find(op=>op.target===target&&op.op==='rect');
  const box=anchor?{x:anchor.x-10,y:anchor.y-10,w:anchor.w+20,h:anchor.h+20}:{x:56,y:20,w:1488,h:98};
  const note=spokenLang==='zh'?'看标出的部分':'Focus here';
  addDrawing([{op:'rect',id:'focus',...box,color:'green',dash:true,width:6},
    {op:'write',id:'focus-text',x:110,y:125,text:note,size:30,color:'green'}]);
};

function submit(){
  if(activeRequest||!intent)return;
  const q=$('question').value.trim();
  const replyLang=replyLanguage(q);
  if(/整[堂节]课|整课|全程|whole (course|lesson)|all steps/i.test(q)){
    showAnswer('clarify',t('Only this reply can change language. Choose a language and send again.','只支持切换本轮解释的语言。选择语言后再提交。'));
    $('question').value=intent==='text'?t('Explain why','说明原因'):'';
    return;
  }
  if(intent==='text'){
    const other=/^(another example|换个例子|再举个例子|举例)[?？!！。 ]*$/i.test(q);
    if(!other&&!/^(explain why|why|说明原因|为什么|用中文讲|用英文讲|explain in chinese|explain in english)[?？!！。 ]*$/i.test(q)){
      showAnswer('clarify',t('Choose “Explain why” or “Another example”. Free-form questions are outside this demo.','请选“说明原因”或“换个例子”。当前演示不支持其他自由问题。'));
      return;
    }
    const local=lesson(course,replyLang);
    const explanation=local.steps[Math.max(1,step)].say;
    accept({verdict:'explanation',text:other?local.example:explanation},q,replyLang,[]);
    return;
  }
  const marks=ink.selected();
  if(!marks.length&&!action)return;
  if(q&&!/^(这条线对吗|对吗|这对吗|检查|用中文讲|用英文讲|in chinese|in english|is this (line )?right|check( my drawing)?)([，, ]*(用中文讲|用英文讲|in chinese|in english))?[?？。!！ ]*$/i.test(q)){
    showAnswer('clarify',t('Check the selected drawing or clear the question. Custom prompts are not supported here.','这里仅检查选中的笔迹或动作，请清空其他问题再试。'));
    return;
  }
  const result=judge(course,replyLang,{marks,action,target,scale:scale(),shifts,obstacles:ink.all()});
  if(localMode&&!service&&!rulesChosen){
    showAnswer('error',t('The model is unavailable. Choose the rule demo to continue locally.','模型不可用，请主动选择规则演示后再继续。'));
    $('useRules').hidden=false;
    return;
  }
  if(!service||result.verdict==='ignore'){
    accept(result,q,replyLang,marks);
    return;
  }
  const id=retry||crypto.randomUUID();
  const payload={lesson:course,lang:replyLang,actionId:id,step:step+1,question:q,
    marks,action,target,visible:visibleOps.filter(o=>o.op==='write').map(o=>o.text),
    allowedTargets:[...new Set(visibleOps.map(o=>o.target).filter(Boolean))],
    observed:{verdict:result.verdict,evidence:result.evidence}};
  $('consent').hidden=false;
  $('consent').querySelector('p').textContent=t('Send this selection, prompt and visible lesson text to ','将本次选区、提问和已展示的课程文字发送至 ')+service.recipient+' · '+service.model+'?';
  const request=generation;
  $('approve').onclick=async()=>{
    if(request!==generation||activeRequest)return;
    $('consent').hidden=true;
    $('submit').disabled=true;
    activeRequest=id;
    try{
      await adapter.send(payload,{});
      if(request!==generation||activeRequest!==id)return;
      retry=null;accept(result,q,replyLang,marks,$('mode').textContent);
    }catch{
      if(request!==generation)return;
      retry=id;showAnswer('error',t('Your selection is intact. Retry or return to the board.','已保留选区，可重试或返回白板。'));
      $('submit').textContent=t('Try again','重试');
    }finally{
      if(request===generation){activeRequest=null;$('submit').disabled=false;}
    }
  };
};
$('submit').onclick=submit;
$('decline').onclick=()=>{cancelPending();showSelection();$('question').focus();};

document.addEventListener('keydown',e=>{
  if(e.isComposing||e.repeat)return;
  if(e.key==='Escape'){
    if(!$('consent').hidden){$('consent').hidden=true;return;}
    if(intent){closeAsk();return;}
    tool('ask');return;
  }
  if(e.target.closest('textarea,input,button,select,summary,a'))return;
  if(e.code==='Space'){e.preventDefault();$('play').click();}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault();e.shiftKey?ink.redo():ink.undo();
  }
});
restore();repaint();
ink=createInk({svg:board,layer:$('ink'),key,onChange:syncTools,
  onError:()=>{$('storage').hidden=false;},onView:()=>{follow=false;},
  onPick({id,markId}){
    if(id&&clarifySelection?.length){
      ink.selectIds(clarifySelection);clarifySelection=null;
    }
    target=id||'';
    beginAsk(markId||ink.selected().length?'drawing':'text');
  }});
syncTools();pause(true);requestAnimationFrame(loop);
window.addEventListener('pagehide',()=>{cancelPending();storeProgress();pause(true);});
async function enableRelay(){
  $('mode').textContent=t('Checking local service…','检查本机服务…');
  $('useRules').onclick=()=>{
    rulesChosen=true;service=null;cancelPending();
    $('mode').textContent=mode;$('useRules').hidden=true;clearReply();
    $('privacy').textContent=t('Using local rules. Your marks stay here.','当前仅运行本机规则，笔迹留在本机。');
    showSelection();
  };
  $('back').href='https://molly554.github.io/whiteboard-ai-tutor/'+(zh?'gallery.zh.html':'');
  try{
    const response=await fetch('/tutor/config',{credentials:'omit',redirect:'error'});
    const data=await response.json();
    if(!data.enabled||!['mock','openrouter'].includes(data.mode))throw Error('not enabled');
    if(rulesChosen)return;
    service=data;
    $('useRules').hidden=false;
    $('mode').textContent=data.mode==='mock'?t('Local simulation','本机模拟'):t('External check · experimental','外部模型检查 · 实验');
    $('privacy').textContent=t('Text prompts use rules. Drawing checks ask for permission before sending the selection to ','普通文字使用规则。检查前会请你确认将选区发送至 ')+data.recipient+'.';
  }catch{
    if(!rulesChosen){
      $('mode').textContent=t('Service unavailable','本机服务不可用');
      $('useRules').hidden=false;
      $('privacy').textContent=t('No model check is active. Switch to rules if you prefer.','当前无法检查，可选择用本机规则继续。');
    }
  }
}

if(localMode) enableRelay();
