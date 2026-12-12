import {test,expect} from '@playwright/test';

for(const [l,width] of [['ar',1440],['en',1440],['ar',390],['en',360]] as const){
  test(`Finbill guard and layout ${l} ${width}`,async({page})=>{
    await page.setViewportSize({width,height:900});
    expect((await page.goto('/'+l))?.status()).toBe(200);
    const hero=page.locator('.fin-hero');
    await expect(hero.locator('h1')).toBeVisible();
    const portrait=hero.locator('.fin-guard-photo');
    await expect.poll(()=>portrait.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBeTruthy();
    await expect(page.locator('.fin-hero > .fin-hero-features button')).toHaveCount(5);
    await expect(hero).not.toHaveAttribute('data-fin-motion','true');
    const guard=await portrait.boundingBox(),heading=await hero.locator('h1').boundingBox();
    expect(guard&&heading).toBeTruthy();
    if(guard&&heading){
      const guardCenter=guard.x+guard.width/2;
      const headingOffset=heading.x+heading.width/2-guardCenter;
      await expect(hero.locator('.fin-hero-copy .falcon-landing img')).toHaveAttribute('src','/falcon/emblem.svg');
      if(width>=1200){
        const side=l==='ar'?1:-1;
        expect((width/2-guardCenter)*side).toBeGreaterThan(width*.1);
        expect(headingOffset*side).toBeGreaterThan(width*.25);
      }else expect(Math.abs(headingOffset)).toBeLessThan(5);
      if(l==='ar')await expect(hero.locator('.fin-hero-headline-accent')).toHaveCSS('color','rgb(228, 196, 117)');
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(hero.locator('.fin-hero-services')).toHaveAttribute('href','/'+l+'/services');
    await expect(page.locator('.desktop-nav a[href="/'+l+'/services"]')).toHaveCount(1);
  });
}
test('About scrolls over the stationary hero and reveals it again on reverse scroll',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/ar');const hero=page.locator('.fin-hero');await expect(hero).toHaveAttribute('data-fin-motion','true');
  await expect(hero.locator('.fin-cloud')).toHaveCount(0);
  await page.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));scrollTo(0,460)});
  await expect.poll(()=>hero.evaluate(e=>Math.round(e.getBoundingClientRect().top))).toBe(0);
  await expect.poll(()=>page.evaluate(()=>document.elementFromPoint(720,810)?.closest('section')?.id)).toBe('company');
  await page.evaluate(()=>scrollTo(0,0));
  await expect.poll(()=>page.evaluate(()=>document.elementFromPoint(720,810)?.closest('section')?.id)).toBe('top');
});

for(const {width,locale} of [{width:1440,locale:'ar'},{width:390,locale:'en'}]){
  test(`fixed navbar follows dark and light sections: ${locale} ${width}`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('/'+locale+'#top');
    await page.keyboard.press('Escape');
    const nav=page.locator('.wsg-site-nav');
    const check=async(tone:string)=>{
      await expect(nav).toHaveAttribute('data-nav-tone',tone);
      await expect(nav).toHaveCSS('color',tone==='dark'?'rgb(255, 255, 255)':'rgb(16, 35, 58)');
      await expect(nav).toHaveCSS('transform','none');
      await expect.poll(()=>nav.evaluate(el=>el.getBoundingClientRect().top)).toBe(0);
    };
    const scrollSection=(s:string,offset=16)=>page.evaluate(({s,offset})=>{
      const e=document.querySelector(s)!;
      window.scrollTo({top:window.scrollY+e.getBoundingClientRect().top+offset,behavior:'instant'});
    },{s,offset});
    await check('dark');
    await scrollSection('#company');
    await check('light');
    await scrollSection('#technologies',120);
    await check('dark');
    await scrollSection('.fin-news');
    await check('light');
    await scrollSection('footer.wsg-finbill-footer');
    await check('dark');
    await scrollSection('#company');
    await check('light');
  });
}
