'use strict';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const zh=params.get('lang')==='zh',lang=zh?'zh':'en';
const t=(en,cn)=>zh?cn:en;
const topics={
 'r1-pythagoras':t('Pythagorean theorem','勾股定理'),
 'r1-seasons':t('Seasons','四季成因'),
 'r1-quadratic':t('Quadratic equation','一元二次方程'),
 'r1-supply-demand':t('Supply and demand','供需关系'),
 'r1-photosynthesis':t('Photosynthesis','光合作用'),
 'r1-i1-seasons-distance':t('Follow-up · Distance','追问 · 日地距离'),
 'r1-i2-demand-simpler':t('Follow-up · Simplify','追问 · 换个讲法'),
 'r1-i3-arrow-meaning':t('Follow-up · Arrow','追问 · 箭头含义'),
 'w-l1':t('Shift demand','需求曲线右移'),'w-l2':t('Orbit','地球公转'),
 'w-l3':t('Equilibrium quiz','均衡点随堂题'),'w-l4':t('Geometry fallback','普通图形回退'),
 'w-i1':t('After dragging supply','拖动供给后追问'),'w-i2':t('After moving Earth','拖动地球后追问')
};
const cn=['为什么勾股定理成立？','为什么会有四季？','解方程 x² − 5x + 6 = 0，中途改用更简单的方法。','需求增加时，价格会怎样？','光合作用发生在细胞的哪个部分？','北半球夏天，地球离太阳反而更远，为什么会更热？','我没看懂需求曲线移动，能换个简单的讲法吗？','需求曲线上方的绿色箭头是什么意思？','需求增加时，价格会怎样？','为什么会有四季？','讲讲供需如何决定价格，再考我一次供给减少时均衡点的变化。','为什么勾股定理成立？','为什么我把蓝线往右拖，价格反而下降了？','现在更热，难道不是因为地球离太阳更近？'];
const titles={astra:'GPT-6.3 Astra',sol:'GPT-6.2 Sol',flash:'Gemini 3.8 Flash'};
const groups={v1:Object.keys(topics).slice(0,8),v11:Object.keys(topics).slice(8),ink:['ink']};
let sc=params.get('sc')||'';
if(!Object.hasOwn(topics,sc)&&sc!=='ink')sc=groups.v1[0];
const suite=Object.keys(groups).find(k=>groups[k].includes(sc));
let rows,ink;
function make(tag,text,cls){
 const e=document.createElement(tag); if(text!=null)e.textContent=text;
 if(cls)e.className=cls;return e;
}
function link(text,href,cls){
 const a=make('a',text,cls);a.href=href;return a;
}
function url(id= sc,language=lang){return '?'+new URLSearchParams({lang:language,sc:id})}
function metric(label,description,val){
 const el=make('div',null,'metric'),d=make('div');d.append(make('strong',label),make('span',description));
 el.append(d,make('b',val));return el;
}
const fraction=(n,d)=>n+' / '+d;
const verdict=n=>[t('Neither passed','均未通过'),t('Split vote','评审有分歧'),t('Both passed','一致通过')][n]||t('Pending','待评');
function boardCard(row){
 const {id,model,steps,ops,lint,reviews,votes}=row;
 const item=make('article',null,'card'+(suite==='v11'?' wide':''));
 const top=make('div',null,'row');top.append(make('h3',titles[model]),make('span',verdict(votes),'pill p'+votes));item.append(top);
 const btn=make('button',null,'preview'),img=make('img');img.src='boards/'+id+'.png';img.alt=t('Enlarge ','放大查看 ')+titles[model]+' · '+topics[sc];
 btn.append(img);btn.onclick=()=>{$('large').src=img.src;$('large').alt=img.alt;$('zoom-title').textContent=titles[model]+' · '+topics[sc];$('zoom').showModal()};item.append(btn);
 const body=make('div',null,'body'),acts=make('div',null,'actions');
 const replay='../../player/?'+new URLSearchParams({run:id,sc:row.topic,dir:'astra/',lang,from:'astra'});
 acts.append(link(t('▶ Replay','▶ 逐步回放'),replay,'play'),link(t('Script','原始脚本'),'scripts/'+id+'.json'),link('PNG',img.src));body.append(acts);
 const details=t(steps+' steps · '+ops+' ops · '+lint.length+' hard flags',steps+' 步 · '+ops+' 个操作 · '+lint.length+' 个硬性检查提示');
 body.append(make('p',details,'muted'));
 for(const [i,review] of reviews.entries()){
  const note=make('p'),v=review.pass?t('Pass','通过'):t('Fail','未通过');
  note.append(make('strong',(i?'B':'A')+' · '+v+'　'),document.createTextNode(review[lang]));body.append(note);
 }
 const d=make('details');d.append(make('summary',t('Scores and checks','分项得分与检查详情')));
 for(const [i,j] of reviews.entries()){
  let line=t('Content '+j.content+' · figure '+j.match+' · layout '+j.layout+'/2 · teaching '+j.pedagogy,
    '内容 '+j.content+' · 图文 '+j.match+' · 版面 '+j.layout+'/2 · 教学 '+j.pedagogy);
  if(j.answers!==null)line+=t(' · answer '+j.answers+' · preservation '+j.placement,' · 回答 '+j.answers+' · 保留原板 '+j.placement);
  if(j.borderline)line+=t(' · borderline',' · 边界情况');
  d.append(make('p',(i?'B':'A')+'　'+line));
 }
 d.append(make('p',t('Invalid operations','操作格式错误')+' '+row.schema.length));
 for (const f of lint)d.append(make('p',t('Step ','步骤 ')+f.step+' · '+f.code+' · '+(f.ids||[]).join(', '),'muted'));
 if(row.widget)d.append(make('p',t('Widget expectations met','组件状态预期吻合')+' '+fraction(row.widget.expect_ok,row.widget.expect_required)+' · '+t('restored events ','恢复操作数 ')+row.events));
 if(row.source)d.append(make('p',row.source,'muted'));
 if(row.id==='astra-w-l3')d.append(make('p',t('The quiz narration uses three sentences. The protocol asks for at most two.','测验步骤的旁白用了三句话，超过协议要求的两句。')));
 body.append(d);item.append(body);return item;
}
function summary(){
 const box=$('scoreboard'),grid=make('div',null,'grid');
 const subset=rows.filter(x=>x.suite===suite);
 if(suite==='v1') {
  for(const [key,name] of Object.entries(titles)){
   const g=subset.filter(x=>x.model===key);
   const count=g.filter(x=>x.votes===2).length;
   const split=g.filter(x=>x.votes===1).length;
   grid.append(metric(name,t('Both passed · '+split+' split','一致通过 · '+split+' 题有分歧'),fraction(count,g.length)));
  }
 }else{
  const w=subset.map(x=>x.widget);
  const total=k=>w.reduce((sum,x)=>sum+x[k],0);
  grid.append(metric(t('Both passed','一致通过'),t('Two AI reviews','两个 AI 评审会话'),fraction(subset.filter(x=>x.votes===2).length,subset.length)),
    metric(t('Final state','终态检查'),t('Original checker','原有自动检查'),fraction(w.filter(x=>x.state_ok).length,w.length)),
    metric(t('State checks','状态预期'),t('Matched / required','吻合数 / 应声明数'),fraction(total('expect_ok'),total('expect_required'))));
 }
 box.append(grid,make('p',t('Only two strict passes count. Enlarge or replay any board. No API key or live model calls.','两次严格评审均通过才计入。点白板放大，或逐步回放。无需密钥，不调用模型。'),'caption'));
}
function showTopic(key){
 sc=key;history.replaceState(null,'',url());$('language').href=url(sc,zh?'en':'zh');
 $('topic').value=sc;
 const list=rows.filter(x=>x.topic===sc);
 const q=list[0].question,idx=Object.keys(topics).indexOf(sc);
 $('question').replaceChildren(make('h2',zh?cn[idx]:q));
 if(zh&&q!==cn[idx])$('question').append(make('p',q));
 if(!zh&&sc==='r1-photosynthesis')$('question').append(make('p','Which part of the cell carries out photosynthesis?'));
 $('results').className=suite==='v1'?'grid':'';
 $('results').replaceChildren(...list.map(boardCard));
}
function inkView(){
 $('chooser').hidden=true;
 const box=$('scoreboard'),grid=make('div',null,'grid');
 const cases=new Set(ink.map(x=>x.trial.split('/')[0]));
 const wrong=ink.filter(x=>!x.match),failed=new Set(wrong.map(x=>x.trial.split('/')[0]));
 grid.append(metric(t('Cases matched','整组一致'),t('Every turn matched','组内各轮均一致'),fraction(cases.size-failed.size,cases.size)),
  metric(t('Turns matched','逐轮一致'),t('Verdict and targets','判断和目标均一致'),fraction(ink.length-wrong.length,ink.length)),
  metric(t('Stray marks','无关试笔'),t('Correctly ignored','成功忽略'),fraction(ink.filter(x=>x.reference[0]==='ignore'&&x.match).length,ink.filter(x=>x.reference[0]==='ignore').length)));
 box.append(grid);
 const out=$('results');
 out.append(make('h2',t('Where Astra asked for clarification','Astra 在哪些场景多问了一句？')));
 out.append(make('p',t('A loop near the ammeter and a pen dab near (2, 4) both prompted a question. The reference behavior is to ignore them. No wrong correction was proposed for either mark.','电流表附近的一个圈、坐标 (2, 4) 附近的试笔，都触发了澄清。预设行为是直接忽略。两次均没有要求学生改错。')));
 const scroll=make('div',null,'scroll'),table=make('table'),thead=make('thead'),head=make('tr');
 for(const l of [t('Trial','用例'),t('Expected','预期'),t('Astra','Astra 判断'),t('Observed targets','识别目标')])head.append(make('th',l));
 thead.append(head);table.append(thead);const tb=make('tbody');
 const names=zh?{correct:'正确',corrected:'需要纠正',clarify:'澄清',ignore:'忽略'}:{};
 for(const x of [...ink].sort((a,b)=>Number(a.match)-Number(b.match))){
  const tr=make('tr',null,x.match?'':'issue');
  for(const v of [x.trial,names[x.reference[0]]||x.reference[0],names[x.prediction[0]]||x.prediction[0],x.prediction[1].join(' → ')||'—'])tr.append(make('td',v));tb.append(tr);
 }
 table.append(tb);scroll.append(table);
 out.append(link(t('View inputs, predictions and reference labels ↗','查看输入、预测和预设标签 ↗'),'ink.json'),scroll);
}
function methods(){
 const el=$('methods');
 el.append(make('h2',t('How to read this pilot','如何解读这次试评')));
 for(const message of [
  t('GPT-6.3 Astra generated one first draft per task in Codex with high reasoning. The two suites used separate sessions. We rendered the saved JSON on a local player. Astra used no third-party model API. The model itself ran through Codex.','GPT-6.3 Astra 在 Codex 中使用高推理档，每题保留一份首稿。两套题分别在独立会话中生成，脚本在本地播放器渲染。Astra 未经第三方模型 API 调用，模型推理由 Codex 提供。'),
  t('GPT-6.2 Sol and Gemini 3.8 Flash use the first low-setting run per original question from the wb2 archive. We did not regenerate or repair any board. Different generation settings, shared sessions and one sample per question limit what these counts can tell us. The historical leaderboard is unchanged.','GPT-6.2 Sol 和 Gemini 3.8 Flash 取自 wb2 存档，每题固定取低推理档第 1 次记录。保留原始错误。生成方式、推理档和会话条件有差异，每题仅一份样本，结果不代表通用排名。历史榜单未改动。'),
  t('Two separate GPT-6.3 Astra sessions saw the final images, questions, step narration and prior context in independently shuffled order. Model names were hidden. Both judges use the same model family as a participant, so shared biases are possible. Intermediate animation and learner outcomes were not graded.','两次 GPT-6.3 Astra 评审各自看到打乱顺序的最终板书图、问题、逐步旁白及追问前情，模型名已隐藏。评审与参评者同属一个模型家族，可能存在共同偏差。没有评价中间动画或学习收益。'),
  t('A strict pass requires correct content, a matching diagram, readable layout and an answer to any interruption. Borderline points fail. Teaching and board preservation are reported separately. Layout checks can flag harmless overlaps or miss a wrong intersection.','严格通过要求内容正确、图文一致、版面可读，追问还需直接回答。边界点按未通过处理。教学完整度和原板保留情况单列。版面自动检查可能误报重叠，也可能漏掉画偏的交点。'),
  t('The ink pilot used one Astra session with shuffled, unlabeled synthetic coordinates and explicit task rules. We compared verdicts and target IDs with the original fixtures. It does not measure image understanding or real handwriting accuracy.','笔迹试验由另一个 Astra 会话读取乱序、隐藏答案的合成轨迹和题目规则。按结论和目标编号核对预设样本，结果不代表图像理解或真实手写识别率。')
 ])el.append(make('p',message));
 const refs=make('p');
 refs.append(link(t('Review data','评审数据'),'data.json'),document.createTextNode('　·　'),link(t('Method and sources','方法与来源'),'https://github.com/molly554/whiteboard-ai-tutor/blob/main/results/astra/README.md'));el.append(refs);
}
async function start(){
 document.documentElement.lang=zh?'zh-CN':'en';
 $('home').href=zh?'../../gallery.zh.html':'../../index.html';
 $('language').href=url(sc,zh?'en':'zh');$('language').textContent=zh?'English':'中文';
 $('method').textContent=t('Method','评审方法');$('source').textContent=t('Data and scripts ↗','数据与脚本 ↗');
 $('eyebrow').textContent=t('GPT-6.3 ASTRA　 /　 AI REVIEW','GPT-6.3 ASTRA　 /　 AI 盲评');
 const heading={v1:t('One question, three whiteboards','同一道题，三块白板'),v11:t('Six interactive lessons','六个互动白板案例'),ink:t('Reading selected marks','看懂选中的笔迹')};
 $('headline').textContent=heading[suite];document.title='GPT-6.3 Astra · '+heading[suite]+' · Whiteboard AI Tutor';
 $('sub').textContent={
  v1:t('Eight original questions. New Astra boards alongside first attempts from the Sol and Flash archive. Two Astra sessions reviewed each board without seeing the model names. Generation settings differ.','用原来的 8 道题，比较 Astra 新生成的首稿与 Sol、Flash 的历史首次输出。两个 Astra 评审会话分别看图和旁白，模型名已隐藏。三组生成条件不同。'),
  v11:t('Four lessons and two interruptions from the widget suite, generated by GPT-6.3 Astra. Compare the automatic checks with two AI readings of the final board.','GPT-6.3 Astra 完成 4 节课和 2 次打断续讲。对照自动状态检查与两次 AI 看图评审，查看通过程序校验后还剩哪些问题。'),
  ink:t('GPT-6.3 Astra read 32 synthetic cases including four follow-ups. Input consisted of coordinates and actions. No student handwriting or images were submitted.','GPT-6.3 Astra 读取 32 组合成样本，其中 4 组含追问。输入只有选中的轨迹、动作和题目规则，没有提交真人手写或图片。')
 }[suite];
 for(const [s,label] of Object.entries({v1:t('8 questions','8 道原题'),v11:t('6 widget trials','6 个互动案例'),ink:t('32 ink cases','32 组笔迹')})){
  const a=link(label,url(groups[s][0]));if(s===suite)a.setAttribute('aria-current','page');$('switch').append(a);
 }
 $('close').onclick=()=>$('zoom').close();$('close').ariaLabel=t('Close','关闭');
 $('zoom').onclick=e=>{if(e.target===$('zoom'))$('zoom').close()};
 const read=async file=>{const r=await fetch(file);if(!r.ok)throw Error(file);return r.json()};
 if(suite==='ink'){ink=await read('ink.json');inkView()}
 else{
  const data=await read('data.json');if(data.draft)throw Error('draft');rows=data.boards;
  const arr=groups[suite];
  arr.forEach((id,i)=>$('topic').add(new Option((i+1)+' / '+arr.length+' · '+topics[id],id)));
  $('topic').ariaLabel=t('Choose a question','选择问题');$('topic').onchange=e=>showTopic(e.target.value);
  for(const [id,dir] of [['prev',-1],['next',1]]){
    $(id).ariaLabel=dir>0?t('Next','下一题'):t('Previous','上一题');
    $(id).onclick=()=>showTopic(arr[(arr.indexOf(sc)+dir+arr.length)%arr.length]);
  }
  summary();showTopic(sc);
 }
 methods();$('status').hidden=true;$('main').hidden=false;
 if(location.hash==='#methods')$('methods').scrollIntoView();
}
start().catch(()=>{$('status').textContent=t('Could not load the pilot. Reload the page to retry.','无法加载试评数据，请刷新重试。')});
