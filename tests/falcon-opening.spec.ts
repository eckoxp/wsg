import {expect,test} from '@playwright/test';

test.use({reducedMotion:'no-preference'});
const emblem='[data-falcon-landing]';
const overlay='.falcon-opening';

for(const {locale,width,height} of [{locale:'ar',width:1440,height:900},{locale:'en',width:390,height:844}]){
  test(`falcon plays and lands once per tab: ${locale} ${width}`,async({page})=>{
    await page.setViewportSize({width,height});
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/three|shader|webgl/i.test(m.text()))errors.push(m.text());});
    await page.goto('/'+locale,{waitUntil:'domcontentloaded'});
    await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','playing');
    await expect(page.locator(overlay+' canvas')).toHaveCount(1);
    const started=Date.now();
    await expect(page.locator(overlay)).toHaveAttribute('data-falcon-phase','perched',{timeout:8500});
    await expect(page.locator(overlay+' canvas')).toBeVisible();
    await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','landed',{timeout:11000});
    expect(Date.now()-started).toBeGreaterThan(6900);
    expect(Date.now()-started).toBeLessThan(9400);
    await expect(page.locator(overlay)).toBeHidden();
    await expect(page.locator(overlay+' canvas')).toHaveCount(0);
    const rect=await page.locator(emblem).boundingBox();
    expect(rect).not.toBeNull();
    expect(Math.abs(rect!.x+rect!.width/2-width/2)).toBeLessThan(2);
    expect(rect!.y+rect!.height).toBeLessThan(height);
    expect(rect!.width).toBeCloseTo(width<700?width*.26:100,0);
    expect(errors).toEqual([]);
    const requests:string[]=[];
    page.on('request',r=>{if(r.url().includes('peregrine.glb'))requests.push(r.url());});
    await page.reload({waitUntil:'networkidle'});
    await expect(page.locator(overlay)).toBeHidden();
    await expect(page.locator(emblem)).toBeVisible();
    expect(requests).toEqual([]);
  });
}
test('intro has no visible skip button; Escape aborts pending media',async({page})=>{
  await page.route(/\/falcon\/peregrine\.glb(?:\?.*)?$/,async r=>{await new Promise(resolve=>setTimeout(resolve,3500));await r.abort().catch(()=>{});});
  await page.goto('/ar',{waitUntil:'domcontentloaded'});
  await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','loading');
  await expect(page.locator(overlay+' button')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','skipped');
  await expect(page.locator(emblem)).toBeVisible();
  await expect(page.locator(overlay+' canvas')).toHaveCount(0);
});
test('failed model falls back to the official mark',async({page})=>{
  await page.route(/\/falcon\/peregrine\.glb(?:\?.*)?$/,r=>r.abort());
  await page.goto('/en',{waitUntil:'domcontentloaded'});
  await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','fallback');
  await expect(page.locator(overlay)).toBeHidden();
  await expect(page.locator(emblem)).toBeVisible();
  await expect(page.locator('.fin-hero-actions a').first()).toBeVisible();
});
test('reduced motion does not request the 3D model',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const media:string[]=[];
  page.on('request',r=>{if(r.url().includes('peregrine.glb'))media.push(r.url());});
  await page.goto('/ar',{waitUntil:'networkidle'});
  await expect(page.locator(overlay)).toBeHidden();
  await expect(page.locator(emblem)).toBeVisible();
  expect(media).toEqual([]);
});
test('non-hero deep links do not launch the opening',async({page})=>{
  await page.goto('/en#technologies',{waitUntil:'networkidle'});
  await expect(page.locator(overlay)).toBeHidden();
  await expect(page.locator(overlay+' canvas')).toHaveCount(0);
});

test('cold mobile navigation paints the white cover before React can load',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let unblock=()=>{};
  const gate=new Promise<void>(resolve=>{unblock=resolve;});
  await page.route(/\/_next\/static\/chunks\/[^?]+\.js(?:\?|$)/,async route=>{await gate;await route.continue();});
  try{
    await page.goto('/ar',{waitUntil:'commit'});
    const root=page.locator('html');
    await expect(root).toHaveAttribute('data-wsg-cold-opening',/^\d+$/);
    await expect(page.locator(overlay)).toHaveCount(0);
    const cover=await root.evaluate(node=>{
      const css=getComputedStyle(node,'::before');
      return {position:css.position,color:css.backgroundColor,prioritized:css.zIndex,hit:document.elementFromPoint(195,420)===node};
    });
    expect(cover).toEqual({position:'fixed',color:'rgb(255, 255, 255)',prioritized:'20001',hit:true});
    unblock();
    await expect(page.locator(overlay)).toBeVisible();
    await expect(root).not.toHaveAttribute('data-wsg-cold-opening',/./);
    await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','playing');
  }finally{unblock();}
});

test('the first-paint cover clears if scripts stall and does not reappear later',async({page})=>{
  let unblock=()=>{};
  const gate=new Promise<void>(resolve=>{unblock=resolve;});
  await page.route(/\/_next\/static\/chunks\/[^?]+\.js(?:\?|$)/,async route=>{await gate;await route.continue();});
  try{
    await page.goto('/en',{waitUntil:'commit'});
    const root=page.locator('html');
    await expect(root).toHaveAttribute('data-wsg-cold-opening',/^\d+$/);
    await expect(root).not.toHaveAttribute('data-wsg-cold-opening',/./,{timeout:6500});
    await expect(page.locator('#landing-title')).toBeVisible();
    unblock();
    await page.waitForLoadState('networkidle');
    await expect(page.locator(overlay)).toBeHidden();
  }finally{unblock();}
});

test('the homepage still opens normally without JavaScript',async({browser})=>{
  const ctx=await browser.newContext({javaScriptEnabled:false});
  try{
    const page=await ctx.newPage();
    await page.goto('/ar');
    await expect(page.locator('html')).not.toHaveAttribute('data-wsg-cold-opening',/./);
    await expect(page.locator('#landing-title')).toBeVisible();
  }finally{await ctx.close();}
});
