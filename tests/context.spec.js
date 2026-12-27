const {test, expect} = require('@playwright/test');
const manifest = require('../scenarios/widget-contexts.json');
const duplicateTitles = [
  'wmain-gemini-3.8-flash-w-i1-2','wmain-gemini-3.8-flash-w-i1-3',
  'wmain-gemini-3.8-flash-w-i2-1','wmain-haiku-5.5-w-i2-2','wsmoke-gemini-3.8-flash-w-i1-1'
];

test.beforeEach(async ({page}) => {
  await page.goto('player/');
  await page.waitForFunction(() => window.__wb?.ready);
});

test('A08: first continuation starts after the drag, even on restart', async ({page}) => {
  await page.goto('player/?dir=widgets/&sc=w-i1&run=wsmoke-sonnet-5.5-w-i1-1&pdf=1');
  await page.waitForFunction(() => window.__wb?.ready || window.__wb?.error);
  expect(await page.evaluate(()=>__wb.error)).toBeFalsy();
  for(let round=0; round<2; round++) {
    const facts = await page.evaluate(async () => {
      await prepareBoard();
      const before = __wb.getState();
      INSTANT = true;
      try { await playStep(S.atStep, TOKEN); }
      finally { INSTANT = false; }
      return [before, __wb.getState()];
    });
    for(const snap of facts) {
      expect(snap.widgets[0].state).toMatchObject({demand_shift:0, supply_shift:2, equilibrium:{price:4,quantity:6}});
      expect(snap.student_events).toHaveLength(1);
    }
  }
});

test('A09: replay all 18 interruption inputs and check both ends',async ({page},info) => {
  const report = [];
  for(const [run,sc] of Object.entries(manifest.runs).filter(([,s])=>s.startsWith('w-i'))) {
    const row = await page.evaluate(async ({run,sc})=>{
      await __wb.loadRun(run,sc,'widgets/');
      const before = __wb.getState();
      const conflicts = lintSim(S.steps).hard.filter(e=>e.code==='DUP_ID');
      await __wb.finishBoard();
      const after = __wb.getState();
      // Unanswered prompts redact the answer from exported state. Test geometry
      // against the renderer instead of exposing it to the student.
      const widget = [...widgets.values()][0];
      const geometry = WIDGETS[widget.kind].summary(widget.params);
      return {run,sc,start:before.widgets[0].state,end:geometry,publicEnd:after.widgets[0].state,conflicts,
        preserved:before.objects.find(o=>o.id==='title').text===after.objects.find(o=>o.id==='title')?.text,
        count:after.student_events.length};
    },{run,sc});
    const expected = sc==='w-i1'?{equilibrium:{price:4,quantity:6}}:{season_north:'summer', season_south:'winter',angle_deg:180};
    expect(row.start,run).toMatchObject(expected);
    expect(row.conflicts.map(c=>c.ids),run).toEqual(duplicateTitles.includes(run)?[['title']]:[]);
    expect(row.preserved,run).toBe(true);
    expect(row.count,run).toBe(1);
    // Independent expected final geometry for the frozen recordings.
    const shiftedDemand = ['wmain-sonnet-5.5-w-i1-2','wmain-sonnet-5.5-w-i1-3','wsmoke-sonnet-5.5-w-i1-1'];
    const winter = ['wmain-gemini-3.8-flash-w-i2-3','wmain-haiku-5.5-w-i2-1','wmain-haiku-5.5-w-i2-2','wmain-haiku-5.5-w-i2-3'];
    if(sc==='w-i1') expect(row.end.equilibrium,run).toEqual({price:shiftedDemand.includes(run)?6:4,quantity:6});
    else expect(row.end.season_north,run).toBe(winter.includes(run)?'winter':'summer');
    if(row.publicEnd.ask && !row.publicEnd.answered){
      expect(row.publicEnd).toMatchObject({angle_deg:0,answered:false});
      expect(row.publicEnd).not.toHaveProperty('season_north');
    }
    report.push(row);
  }
  expect(report).toHaveLength(18);
  await info.attach('first-and-last-frames',{body:JSON.stringify(report,null,2),contentType:'application/json'});
  const failures=await page.evaluate(index=>{
    const run=Object.keys(index.runs).find(key=>index.runs[key]==='w-i1');
    return [{...index,version:0},{...index,contexts:{}}].map(bad=>{
      try{widgetReplay(bad,run,'w-i1',{steps:[]});return false;}catch{return true;}
    });
  },manifest);
  expect(failures).toEqual([true,true]);
});

test('A10 / A12: strict groups validate before drawing; short courses opt in', async({page})=>{
  const out=await page.evaluate(()=>{
    const line={op:'line',id:'l',x1:1,y1:1,x2:2,y2:2};
    const step=i=>({id:'s'+i,title:'Part '+i,say:'Draw a line',ops:[{...line,id:'line'+i}]});
    const valid=fn=>{try{fn();return true;}catch{return false;}};
    const widget={op:'widget',id:'w',kind:'supply-demand'};
    const before=__wb.getState().objects;
    const patches=[[line,line],[widget,{...widget,kind:'seasons'}],
      [{...widget,params:{supplyShift:4}}],[line,{op:'write',id:'label',x:1,y:2}],
      [{op:'erase',ids:['unknown']}],[widget,{...line,id:'w.axis'}],
      [{...line,id:'w.axis'},widget],[widget,{op:'erase',ids:['w']}],
      [widget,{...widget,params:{supplyShift:1}}]];
    return {sizes:[2,3,4,5,6,7].map(n=>valid(()=>checkShortLesson(Array.from({length:n},(_,i)=>step(i))))),
      partial:valid(()=>checkShortLesson([step(1),step(2)],false)),
      missing:valid(()=>checkShortLesson([step(0),step(1),{...step(2),title:''}])),
      group:patches.map(ops=>valid(()=>checkedPatch(ops))),
      noWrite:JSON.stringify(before)===JSON.stringify(__wb.getState().objects)};
  });
  expect(out).toEqual({sizes:[false,true,true,true,true,false],partial:true,missing:false,
    group:[false,false,false,false,false,false,false,false,true],noWrite:true});
});
