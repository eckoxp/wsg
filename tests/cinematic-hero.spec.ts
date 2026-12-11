import {test,expect} from '@playwright/test';

for(const [l,width] of [['ar',1440],['en',1440],['ar',390],['en',360]] as const){
  test(`Finbill guard and layout ${l} ${width}`,async({page})=>{
    await page.setViewportSize({width,height:900});
    expect((await page.goto('/'+l))?.status()).toBe(200);
    const hero=page.locator('.fin-hero');
    await expect(hero.locator('h1')).toBeVisible();
    const portrait=hero.locator('.fin-guard-photo');
    await expect.poll(()=>portrait.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBeTruthy();
    await expect(hero.locator('[data-fin-orbit]')).toHaveCount(5);
    await expect(hero).not.toHaveAttribute('data-fin-motion','true');
    const guard=await portrait.boundingBox(),heading=await hero.locator('h1').boundingBox();
    expect(guard&&heading).toBeTruthy();
    if(guard&&heading)expect(Math.abs((guard.x+guard.width/2)-(heading.x+heading.width/2))).toBeLessThan(5);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const actions=hero.locator('.fin-hero-actions a');
    await expect(actions).toHaveCount(1);
    await expect(actions).toHaveText(l==='ar'?'استكشف الخدمات':'Explore services');
    const cta=await actions.boundingBox();
    expect(cta).not.toBeNull();
    expect(Math.abs(cta!.x+cta!.width/2-width/2)).toBeLessThan(2);
    await expect(actions).toHaveCSS('background-image',/rgb\(244, 220, 157\).*rgb\(206, 170, 93\)/);
    await actions.click();
    await expect(page).toHaveURL(new RegExp('/'+l+'/services$'));
  });
}
test('native scroll regathers the badges and returns them on reversal',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/ar');const hero=page.locator('.fin-hero');await expect(hero).toHaveAttribute('data-fin-motion','true');
  const layer=hero.locator('[data-fin-back]');
  const layerX=()=>layer.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m41);
  await page.evaluate(()=>scrollTo(0,460));await expect.poll(layerX).toBeLessThan(-40);
  await page.evaluate(()=>scrollTo(0,0));await expect.poll(layerX).toBeGreaterThan(-2);
});
