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
test('skip is keyboard accessible and aborts pending media',async({page})=>{
  await page.route('**/peregrine.glb',async r=>{await new Promise(resolve=>setTimeout(resolve,3500));await r.abort().catch(()=>{});});
  await page.goto('/ar',{waitUntil:'domcontentloaded'});
  await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','loading');
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-falcon-skip]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator(overlay)).toHaveAttribute('data-falcon-state','skipped');
  await expect(page.locator('#landing-title')).toBeFocused();
  await expect(page.locator(emblem)).toBeVisible();
  await expect(page.locator(overlay+' canvas')).toHaveCount(0);
});
test('failed model falls back to the official mark',async({page})=>{
  await page.route('**/peregrine.glb',r=>r.abort());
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
