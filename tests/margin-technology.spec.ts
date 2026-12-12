import {expect,test} from '@playwright/test';

for(const [locale,width,height] of [['ar',1440,900],['en',1440,900],['ar',390,844],['en',390,844]] as const){
  test(`technology scroll carousel advances and reverses on ${locale} at ${width}px`,async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width,height});
    await page.goto('/'+locale+'#technologies');
    const section=page.locator('#technologies');
    const track=section.locator('.tech-scroll-track');
    const frame=section.locator('.tech-scroll-sticky');
    const cards=section.locator('.tech-scroll-card');
    const buttons=section.locator('.tech-scroll-progress button');
    await expect(track).toHaveAttribute('data-pinned','true');
    await expect(cards).toHaveCount(3);
    await expect(frame.locator('#fin-tech-heading')).toHaveCount(1);
    const captions=cards.locator('.tech-scroll-caption');
    await expect(captions.locator('.tech-scroll-number')).toHaveText(['1','2','3']);
    await expect(captions.locator('.tech-scroll-overline')).toHaveCount(3);
    await expect(captions.first().locator('.tech-scroll-overline')).toHaveCSS('color','rgb(241, 217, 164)');
    await expect(captions.first().locator('.tech-scroll-overline')).toHaveCSS('border-bottom-width','0px');
    const order=await captions.first().evaluate(el=>[...el.querySelectorAll('.tech-scroll-number,.tech-scroll-overline,h3')].map(n=>n.getBoundingClientRect().top));
    expect(order[0]).toBeLessThan(order[1]);
    expect(order[1]).toBeLessThan(order[2]);
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
    const entryY=await track.evaluate(e=>window.scrollY+e.getBoundingClientRect().top);
    await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),entryY-height*.52);
    await expect.poll(async()=>{
      const box=await frame.boundingBox();
      return Math.abs(box!.y-height*.52);
    }).toBeLessThan(5);
    const overlap=await page.evaluate(()=>{
      const services=document.querySelector('.tech-section-sequence .fin-services')!;
      const bounds=services.getBoundingClientRect();
      return {bottom:bounds.bottom,sectionHeight:bounds.height,covered:!!document.elementFromPoint(innerWidth/2,innerHeight*.73)?.closest('#technologies')};
    });
    expect(overlap.bottom).toBeGreaterThanOrEqual(Math.min(height,overlap.sectionHeight)-2);
    expect(overlap.covered).toBeTruthy();

    const travel=await track.evaluate(e=>{
      const stage=e.querySelector<HTMLElement>('.tech-scroll-sticky')!;
      return {start:e.getBoundingClientRect().top+window.scrollY-parseFloat(getComputedStyle(stage).top),distance:e.clientHeight-stage.clientHeight};
    });
    expect(travel.distance).toBeGreaterThan(700);
    const at=async(progress:number)=>{
      await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),travel.start+travel.distance*progress);
    };
    await at(.08);
    await expect(buttons.nth(0)).toHaveAttribute('aria-current','step');
    const first=await frame.boundingBox();
    expect(first?.width).toBe(width);
    expect(first?.height).toBe(height);
    await at(.44);
    await expect(buttons.nth(1)).toHaveAttribute('aria-current','step');
    await expect(cards.nth(1).getByRole('link')).toHaveAttribute('href','/'+locale+'/services/advanced-surveillance');
    const middle=await frame.boundingBox();
    expect(Math.abs(first!.y-middle!.y)).toBeLessThan(4);
    await at(.89);
    await expect(buttons.nth(2)).toHaveAttribute('aria-current','step');
    await expect(cards.nth(2).getByRole('link')).toHaveAttribute('href','/'+locale+'/news/biometric-security');
    await at(.29);
    await expect(buttons.nth(1)).toHaveAttribute('aria-current','step');
    const transform=await cards.nth(1).evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m42);
    expect(transform).toBeGreaterThan(0);
    expect(transform).toBeLessThan(height);
    await buttons.nth(2).click();
    await expect(buttons.nth(2)).toHaveAttribute('aria-current','step');
    for(const img of await cards.locator('img').all()){
      expect(await img.evaluate(async (e:HTMLImageElement)=>{e.loading='eager';await e.decode();return e.naturalWidth})).toBeGreaterThan(0);
    }
    if(locale==='ar'){
      for(const [i,progress] of [.08,.44,.89].entries()){
        await at(progress);
        await expect(buttons.nth(i)).toHaveAttribute('aria-current','step');
        await page.waitForTimeout(170);
        await page.screenshot({path:`/tmp/wsg-tech-carousel-${width}-${i}.jpg`,quality:74});
      }
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}
test('reduced motion shows three static photo cards with accessible links',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/ar#technologies');
  const section=page.locator('#technologies');
  await expect(section.locator('.tech-scroll-track')).toHaveAttribute('data-pinned','false');
  await expect(section.locator('.tech-scroll-card')).toHaveCount(3);
  await expect(section.locator('.tech-scroll-sticky')).not.toHaveCSS('position','sticky');
  await expect(section.getByRole('link',{name:/للمزيد عن/})).toHaveCount(3);
});
