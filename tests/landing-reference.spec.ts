import {test,expect} from '@playwright/test';

for(const [locale,width,height] of [['ar',1440,950],['ar',390,844],['en',1440,950],['en',360,800]] as const){
  test(`reference landing: ${locale} at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height});
    expect((await page.goto('/'+locale))?.status()).toBe(200);
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
    const root=page.locator('.wsg-landing');
    await expect(root.locator('h1')).toHaveCount(1);
    await expect(root.locator('.fin-about-values .landing-value')).toHaveCount(4);
    await expect(root.locator('#company img')).toHaveCount(0);
    await expect(root.locator('.fin-about-values h3')).toHaveText(locale==='ar'?['الرؤية','الرسالة','الأهداف','مسؤوليتنا الاجتماعية']:['Vision','Mission','Objectives','Social responsibility']);
    const cards=root.locator('.landing-services .landing-card');
    await expect(cards).toHaveCount(3);
    expect(await cards.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')))).toEqual(['digital-security','advanced-surveillance','k9'].map(slug=>'/'+locale+'/services/'+slug));
    if(width>870)expect(await cards.first().evaluate(n=>n.clientHeight)).toBe(await cards.nth(1).evaluate(n=>n.clientHeight));
    await expect(root.locator('.landing-news .landing-card')).toHaveCount(2);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const strip=root.locator('.fin-hero > .fin-hero-features');
    const slides=strip.locator('button');
    await expect(slides).toHaveCount(5);
    const rows=await slides.evaluateAll(nodes=>nodes.map(e=>Math.round(e.getBoundingClientRect().top)));
    expect(new Set(rows).size).toBe(1);
    const heroBox=await root.locator('.fin-hero').boundingBox(), featureBox=await strip.boundingBox();
    expect(heroBox&&featureBox).toBeTruthy();
    if(heroBox&&featureBox){
      expect(heroBox.height).toBeCloseTo(height,0);
      expect(featureBox.y+featureBox.height).toBeLessThanOrEqual(heroBox.y+heroBox.height+.5);
    }
    await slides.nth(2).click();await expect(slides.nth(2)).toHaveAttribute('aria-pressed','true');
    await slides.first().click();await expect(slides.first()).toHaveAttribute('aria-pressed','true');
    const nav=page.locator(width<700?'.mobile-nav':'.desktop-nav');
    if(width<700)await page.locator('.nav-toggle').click();
    await expect(nav).toBeVisible();
    await expect(nav.locator('a')).toHaveCount(5);
    await expect(nav.locator('a[href$="#technologies"]')).toHaveCount(0);
    if(width<700){await page.keyboard.press('Escape');await expect(nav).toBeHidden();}
    await page.goto('/'+locale+'#technologies');
    await expect(page).toHaveURL(/#technologies$/);
    await expect(root.locator('#technologies')).toBeInViewport();
    const technologies=root.locator('#technologies .tech-scroll-card');
    await expect(technologies).toHaveCount(3);
    await expect(technologies.filter({has:page.locator('a[href$="/services/advanced-surveillance"]')})).toHaveCount(1);
    await page.locator('.wsg-home-footer-cta a').click();
    await expect(page).toHaveURL(new RegExp('/'+locale+'/contact$'));
    await expect(root).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
