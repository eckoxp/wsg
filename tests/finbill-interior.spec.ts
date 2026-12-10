import {expect,test} from '@playwright/test';

const routes=['about','services','services/k9','news','news/digital-security-services','contact','privacy'];
for(const [locale,width,height] of [['ar',1440,950],['en',1440,950],['ar',390,844],['en',360,800],['ar',768,1024],['en',1024,840]] as const){
  test(`Finbill public interior ${locale} ${width}px`,async({page})=>{
    await page.setViewportSize({width,height});
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
    for(const route of routes){
      const response=await page.goto(`/${locale}/${route}`);
      expect(response?.status()).toBe(200);
      const main=page.locator('.wsg-public-main');
      await expect(main.getByRole('heading',{level:1})).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('dir',locale==='ar'?'rtl':'ltr');
      await expect(page.locator('header .nav-shell')).toHaveCSS('background-color','rgb(255, 255, 255)');
      await expect(main.locator('.editorial-hero')).toHaveCSS('color','rgb(16, 35, 58)');
      await expect(page.locator('.wsg-finbill-footer .brand img')).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
      if(route==='services')await expect(main.locator('.featured-services .service-card')).toHaveCount(3);
      if(route==='services/k9')await expect(main.locator('.contact-jump')).toHaveAttribute('href',`/${locale}/contact?service=k9`);
      if(route==='contact'){
        await expect(main.locator('.contact-form')).toBeVisible();
        await expect(main.locator('.contact-channels a[href^="tel:"]')).toBeVisible();
        await expect(main.locator('.contact-channels a[href^="mailto:"]')).toBeVisible();
      }
    }
    if(width<820){
      const menu=page.locator('header .nav-toggle');
      await menu.click();await expect(page.locator('header .mobile-nav')).toBeVisible();
      await page.keyboard.press('Escape');await expect(page.locator('header .mobile-nav')).toHaveCount(0);
      await expect(menu).toBeFocused();
    }
    expect(errors).toEqual([]);
  });
}
