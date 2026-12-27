const {test, expect} = require('@playwright/test');

const marks = page => page.locator('#ink [data-mark]');
const choose = (page,tool) => page.locator('button[data-tool="'+tool+'"]').click();
const mode = (page,tool) => page.evaluate(t=>window.ink.setTool(t),tool);
async function xy(page, x, y) {
  return page.locator('#board').evaluate((svg,[u,v])=>{
    const p = new DOMPoint(u,v).matrixTransform(svg.getScreenCTM());
    return {x:p.x,y:p.y};
  },[x,y]);
}
async function draw(page, x,y, u=x,v=y) {
  const from=await xy(page,x,y);
  if (x===u && y===v) return page.mouse.click(from.x,from.y);
  const to=await xy(page,u,v);
  await page.mouse.move(from.x,from.y);
  await page.mouse.down();
  await page.mouse.move(to.x,to.y,{steps:3});
  await page.mouse.up();
}
async function open(page) {
  await page.goto('player/lab/');
  await expect(page.locator('#lesson')).toHaveValue('water');
  await expect(page.locator('#board')).toBeVisible();
}

// Exercise the production module over controlled teacher and correction layers.
// This page exists only in the test browser, including on a read-only Pages host.
async function fixture(page) {
  await page.route('**/ink-fixture.html', route=>route.fulfill({
    contentType:'text/html', body:`<!doctype html><meta name="viewport" content="width=device-width">
      <style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>
      <svg id="board" viewBox="0 0 1600 900">
        <rect data-target="source" x="120" y="120" width="140" height="160" fill="blue"/>
        <path id="correction" d="M100,200L1100,200" stroke="green"/>
        <text style="display:none">PRIVATE_HIDDEN</text><g id="ink"></g>
      </svg><textarea hidden>PRIVATE_DRAFT</textarea>
      <script type="module">
        import {createInk} from './player/ink/ink.js';
        window.picks=[];
        window.boot = key=>{
          window.api?.destroy();
          window.ink = window.api = createInk({svg:document.querySelector('svg'),layer:document.querySelector('#ink'),
            key, onPick:p=>picks.push(p)});
        };
        boot('water:content1:board1');
      </script>`
  }));
  await page.goto('ink-fixture.html');
  await page.waitForFunction(()=>!!window.api);
}

test('B02 drawing changes follow and personal visibility, leaves playback running',async({page})=>{
  const requests=[];
  page.on('request',r=>{if(r.method()==='POST')requests.push(r.url());});
  await open(page);
  const play=page.locator('#play');
  const initial=await page.locator('#caption').innerText();
  if(await play.getAttribute('aria-pressed')!=='true')await play.click();
  await choose(page,'pen');
  await page.locator('#color').evaluate(input=>{
    input.value='#6337ad';
    for(const type of ['input','change']) input.dispatchEvent(new Event(type,{bubbles:true}));
  });
  await draw(page,400,220,570,340);
  await draw(page,880,500,1050,560);
  await expect(play).toHaveAttribute('aria-pressed','true');
  await expect(marks(page)).toHaveCount(2);
  await expect(marks(page).first()).toHaveAttribute('stroke','#6337ad');
  const before=await page.locator('#ink').innerHTML();
  await page.locator('#visibility').click();
  await expect(marks(page).first()).toBeHidden();
  await page.locator('#visibility').click();
  await expect(marks(page).first()).toBeVisible();
  expect(await page.locator('#ink').innerHTML()).toEqual(before);
  await expect(page.locator('#caption')).not.toHaveText(initial,{timeout:20000});
  await page.locator('#follow').click();
  await expect(page.locator('#board')).toHaveAttribute('viewBox','0 0 1600 900');
  expect(requests).toEqual([]);
});

test.describe('Touch and pen',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:740}});
  test('B03 discard the second-touch preview, keep pinch anchor, rotate and reject palm input',async({page})=>{
    await fixture(page);
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    const at=async(x,y,id=1)=>({...await xy(page,x,y),id});
    await mode(page,'pen');
    const a=await at(420,430), b=await at(600,430), c=await at(940,430,2);
    await touch('touchStart',a); await touch('touchMove',b); await touch('touchEnd');
    const saved=await page.evaluate(()=>api.all());
    expect(saved).toHaveLength(1);
    await touch('touchStart',a); await touch('touchMove',b);
    await touch('touchStart',b,c);
    const left=await at(510,510),right=await at(1130,510,2);
    await touch('touchMove',left,right);
    await touch('touchEnd',left);
    await touch('touchMove',b);
    await touch('touchEnd');
    expect(await page.evaluate(()=>api.all())).toEqual(saved);
    const view=await page.evaluate(()=>api.status().view);
    expect(view[2]).toBeLessThan(1450);
    const anchor=await xy(page,770,430);
    expect(Math.abs(anchor.x-(left.x+right.x)/2)).toBeLessThan(3);
    expect(Math.abs(anchor.y-(left.y+right.y)/2)).toBeLessThan(3);
    await page.setViewportSize({width:812,height:375});
    await mode(page,'point');
    const x=view[0]+view[2]/2,y=view[1]+view[3]/2;
    await touch('touchStart',await at(x,y)); await touch('touchEnd');
    const point=await page.evaluate(()=>api.all().at(-1));
    expect(point.kind).toEqual('point');
    expect(Math.hypot(point.points[0][0]-x,point.points[0][1]-y)).toBeLessThan(4);
    await mode(page,'pen');
    const result=await page.evaluate(()=>{
      const board=document.querySelector('#board');
      function pen(type,pointerType,id,x){
        board.dispatchEvent(new PointerEvent(type,{pointerType,pointerId:id,clientX:x,clientY:180,
          button:0,isPrimary:true,bubbles:true}));
      }
      for(const action of ['pointercancel','pointerup']){
        pen('pointerdown','pen',41,310); pen('pointerdown','touch',42,460);
        pen('pointermove','pen',41,410); pen('pointerup','touch',42,510); pen(action,'pen',41,410);
      }
      return api.all();
    });
    expect(result).toHaveLength(3);
    expect(result[2].kind).toBe('stroke');
    expect(result[2].points.length).toBeGreaterThan(1);
  });
});

test('B04 erase is one personal action, new ink forks history, clear is definitive',async({page})=>{
  await fixture(page);
  const teacher=()=>page.evaluate(()=>['rect','#correction'].map(s=>document.querySelector(s).outerHTML));
  const original=await teacher();
  await mode(page,'pen');
  for(const y of [200,420,640]) await draw(page,180,y,700,y);
  await mode(page,'erase');
  await draw(page,385,200);
  expect(await page.evaluate(()=>api.all().map(m=>m.id))).toEqual(['m2','m3']);
  await page.evaluate(()=>api.undo());
  await expect(marks(page)).toHaveCount(3);
  await page.evaluate(()=>api.redo());
  await expect(marks(page)).toHaveCount(2);
  await page.evaluate(()=>api.undo());
  await mode(page,'pen'); await draw(page,900,520,1110,580);
  await page.evaluate(()=>api.redo());
  await expect(marks(page)).toHaveCount(4);
  expect(await page.evaluate(()=>api.status().canRedo)).toBe(false);
  await mode(page,'erase'); await draw(page,390,100,390,700);
  await expect(marks(page)).toHaveCount(1);
  await page.evaluate(()=>api.undo()); await expect(marks(page)).toHaveCount(4);
  expect(await teacher()).toEqual(original);
  await page.evaluate(()=>{api.clear();api.undo();api.redo();});
  await expect(marks(page)).toHaveCount(0);
  await page.reload();
  await page.waitForFunction(()=>!!window.api);
  await expect(marks(page)).toHaveCount(0);
});

test('B05 restoring after delete stays paused and separated across courses',async({page})=>{
  await open(page);
  await page.locator('#next').click();
  await expect(page.locator('#stepTitle')).toContainText('Step 2');
  await choose(page,'pen');
  await draw(page,300,210,690,210); await draw(page,300,620,690,620);
  await choose(page,'erase'); await draw(page,500,210);
  const keep=await marks(page).getAttribute('data-mark');
  await page.reload();
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#stepTitle')).toContainText('Step 2');
  await expect(marks(page)).toHaveCount(1);
  await expect(marks(page)).toHaveAttribute('data-mark',keep);
  await page.locator('#lesson').selectOption('market');
  await expect(page).toHaveURL(/s=market/);
  await expect(page.locator('#lesson')).toHaveValue('market');
  await expect(marks(page)).toHaveCount(0);
  await page.locator('#lesson').selectOption('water');
  await expect(page).toHaveURL(/s=water/);
  await expect(marks(page)).toHaveCount(1);
  await expect(marks(page)).toHaveAttribute('data-mark',keep);
});
for (const method of ['getItem','setItem']) {
  test('B05 session-only notice on denied '+method, async({page})=>{
    await page.addInitScript(method=>{
      const old=Storage.prototype[method];
      Storage.prototype[method]=function(key,...args){
        if (key.startsWith('whiteboard:ink:')) throw new DOMException('Blocked','SecurityError');
        return old.call(this,key,...args);
      };
    },method);
    await open(page);
    await choose(page,'pen'); await draw(page,300,210,690,210);
    await expect(marks(page)).toHaveCount(1);
    await expect(page.locator('#storage')).toBeVisible();
    await expect(page.locator('#storage')).not.toBeEmpty();
  });
}
test('B05 versions use different stores and a cancelled preview is never restored',async({page})=>{
  await fixture(page);
  await mode(page,'pen'); await draw(page,200,150,700,310);
  const start=await xy(page,500,450);
  await page.mouse.move(start.x,start.y); await page.mouse.down();
  await page.mouse.move(start.x+120,start.y);
  const counts=await page.evaluate(()=>['water:content2:board1','water:content1:board2','water:content1:board1']
    .map(key=>{boot(key);return api.all().length;}));
  await page.mouse.up();
  expect(counts).toEqual([0,0,1]);
});

test('B06 narrow board controls work with keyboard and respect composition',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await open(page);
  for(const tool of ['ask','pen','point','select','erase','pan']){
    const button=page.locator('button[data-tool="'+tool+'"]');
    await expect(button).toHaveAccessibleName(/.+/);
    await button.focus(); await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await page.locator('#ask').click();
  const question=page.locator('#question');
  await question.fill('我的问题');
  await question.evaluate(el=>{
    el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    for(const key of [' ','Escape'])el.dispatchEvent(new KeyboardEvent('keydown',
      {key,code:key===' '?'Space':'Escape',isComposing:true,bubbles:true}));
    el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'题'}));
  });
  await expect(question).toBeVisible();
  await page.keyboard.press('Space');
  await expect(question).toHaveValue('我的问题 ');
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed','false');
  await page.setViewportSize({width:844,height:390});
  await expect(question).toHaveValue('我的问题 ');
  await expect(page.locator('#submit')).toBeVisible();
});

test('B09 selection exports detached mark data only, with no implicit request',async({page})=>{
  await fixture(page);
  await mode(page,'pen');
  for(const y of [210,410,610])await draw(page,300,y,730,y);
  await mode(page,'select');
  for(const y of [210,610])await draw(page,400,y);
  const selection=await page.evaluate(()=>api.selected());
  expect(selection.map(m=>m.id)).toEqual(['m1','m3']);
  expect(JSON.stringify(selection)).not.toMatch(/PRIVATE|m2/);
  await page.evaluate(()=>{api.selected()[0].points[0][0]=999;});
  expect(await page.evaluate(()=>api.selected())).toEqual(selection);
  await draw(page,270,170,780,470);
  expect(await page.evaluate(()=>api.selected().map(m=>m.id))).toEqual(['m1','m2']);
  await mode(page,'ask'); await draw(page,400,610);
  await draw(page,150,150); await draw(page,1000,760);
  expect(await page.evaluate(()=>picks)).toEqual([{markId:'m3'},{id:'source'}]);
  // An empty long press pans in Ask mode, without a phantom question.
  await page.clock.install();
  const from=await xy(page,950,630);
  await page.mouse.move(from.x,from.y); await page.mouse.down(); await page.clock.fastForward(480);
  await page.mouse.move(from.x+70,from.y); await page.mouse.up();
  expect(await page.evaluate(()=>api.status().view[0])).toBeLessThan(0);
  expect(await page.evaluate(()=>picks.length)).toBe(2);
});
