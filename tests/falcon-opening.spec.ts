import {expect,test} from '@playwright/test';

test.use({reducedMotion:'no-preference'});
const emblem='[data-falcon-landing]';
const overlay='.falcon-opening';

for(const {locale,width,height} of [{locale:'ar',width:1440,height:900},{locale:'en',width:390,height:844}]){
  test(`emblem moves from the loading screen and lands once per tab: ${locale} ${width}`,async({page})=>{
    await page.setViewportSize({width,height});
    const errors:string[]=[], modelRequests:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/peregrine\.glb|falcon-scene|draco_decoder/.test(r.url()))modelRequests.push(r.url());});
    await page.goto('/'+locale,{waitUntil:'domcontentloaded'});
    const layer=page.locator(overlay), seal=layer.locator('[data-falcon-seal]');
    await expect(layer).toHaveAttribute('data-falcon-state','playing');
    await expect(layer.locator('canvas')).toHaveCount(0);
    const position=()=>seal.evaluate(el=>el.getBoundingClientRect().y);
    const initial=await position();
    await expect.poll(()=>layer.locator('[data-falcon-wordmark]').evaluate(el=>{
      const clip=getComputedStyle(el).clipPath;
      return Number(clip.match(/inset\(0px ([\d.]+)%/)?.[1]??0);
    }),{timeout:800,intervals:[30,40,50]}).toBeGreaterThan(37);
    expect(Math.abs((await position())-initial)).toBeLessThan(3);
    await expect.poll(async()=>Math.abs((await position())-initial),{timeout:1700,intervals:[50,80,100]}).toBeGreaterThan(45);
    await expect(layer).toHaveAttribute('data-falcon-state','landed');
    await expect(layer).toBeHidden();
    const rect=await page.locator(emblem).boundingBox();
    expect(rect).not.toBeNull();
    await expect(page.locator(".fin-hero-intro "+emblem)).toHaveCount(1);
    expect(rect!.y+rect!.height).toBeLessThan(height);
    expect(rect!.width).toBeGreaterThanOrEqual(16);
    expect(rect!.width).toBeLessThanOrEqual(21);
    await page.reload({waitUntil:'networkidle'});
    await expect(layer).toBeHidden();
    await expect(page.locator(emblem)).toBeVisible();
    expect(modelRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
}
test('intro has no visible skip button; Escape aborts a pending logo',async({page})=>{
  let unblock=()=>{};
  const gate=new Promise<void>(resolve=>{unblock=resolve;});
  await page.route('**/falcon/emblem.svg',async route=>{await gate;await route.continue();});
  try{
    await page.goto('/ar',{waitUntil:'domcontentloaded'});
    await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','loading');
    await expect(page.locator(overlay+' button')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','skipped');
    await expect(page.locator(emblem)).toBeVisible();
  }finally{unblock();}
});
test('failed loading-screen logo falls back to the emblem in the hero',async({page})=>{
  await page.route('**/source/wsg-wordmark-transparent.png',route=>route.abort());
  await page.goto('/en',{waitUntil:'domcontentloaded'});
  await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','fallback');
  await expect(page.locator(overlay)).toBeHidden();
  await expect(page.locator(emblem)).toBeVisible();
  await expect(page.locator('#landing-title')).toBeVisible();
});
test('reduced motion shows the static emblem without the opening',async({page})=>{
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
