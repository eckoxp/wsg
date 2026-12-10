import {expect,test} from '@playwright/test';

for(const [locale,width,start,offset] of [['ar',1440,1.74,-62],['en',390,1.26,-30],['ar',360,1.26,-30],['en',768,1.74,-62]] as const){
  test(`new guard starts larger then settles (${locale} ${width}px)`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/'+locale);
    const stage=page.locator('.fin-person-stage');
    await expect(stage).toHaveAttribute('data-fin-entrance','ready');
    const photo=stage.locator('.fin-guard-photo');
    expect(await photo.evaluate(async (img:HTMLImageElement)=>{
      await img.decode();return img.naturalWidth>0&&img.currentSrc.includes('wsg-guard-team.webp');
    })).toBeTruthy();
    const sizes=await stage.locator('.fin-guard-entry').evaluate(async el=>{
      const animation=el.getAnimations().find(a=>(a as CSSAnimation).animationName.startsWith('fin-guard-arrive'));
      if(!animation||!animation.effect)throw new Error('Guard entrance missing');
      animation.pause();await animation.ready;
      const result:{scale:number;y:number;left:number;right:number}[]=[];
      const photo=el.querySelector('.fin-guard-photo');
      if(!photo)throw new Error('Guard photo missing');
      const t=Number(animation.effect.getComputedTiming().duration);
      for(const point of [0,t*.6,t]){
        animation.currentTime=point;
        const m=new DOMMatrix(getComputedStyle(el).transform);const bounds=photo.getBoundingClientRect();result.push({scale:m.m11,y:m.m42,left:bounds.left,right:bounds.right});
      }
      return result;
    });
    expect(sizes[0].scale).toBeCloseTo(start,2);
    expect(sizes[0].y).toBeCloseTo(offset,1);
    expect(sizes[1].scale).toBeLessThan(sizes[0].scale);
    expect(sizes[1].y).toBeGreaterThan(sizes[0].y);
    expect(sizes[1].y).toBeLessThan(0);
    expect(sizes[2].scale).toBeCloseTo(1,2);
    expect(sizes[2].y).toBeCloseTo(0,1);
    for(const frame of sizes){expect(frame.left).toBeGreaterThanOrEqual(0);expect(frame.right).toBeLessThanOrEqual(width);}
    await expect(stage.locator('.fin-guard-motion')).toHaveCSS('mask-image','none');
    await expect(stage.locator('.fin-cloud-one')).toHaveCSS('pointer-events','none');
    expect(await stage.locator('.fin-cloud-one').evaluate(el=>getComputedStyle(el,'::before').animationName)).toContain('fin-mist-arrive');
    expect(await stage.locator('.fin-cloud-one').evaluate(el=>getComputedStyle(el,'::before').maskImage)).toContain('radial-gradient');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
test('reduced motion uses the new photo without an entrance',async({page})=>{
  await page.goto('/ar');
  await expect(page.locator('.fin-person-stage')).toHaveAttribute('data-fin-entrance','ready');
  await expect(page.locator('.fin-guard-entry')).toHaveCSS('transform','none');
  expect(await page.locator('.fin-cloud-one').evaluate(el=>getComputedStyle(el,'::before').animationName)).toBe('none');
});
