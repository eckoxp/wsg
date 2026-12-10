import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
const source=JSON.parse(readFileSync(new URL('../content/site.json',import.meta.url),'utf8')) as {services:{slug:string}[];news:{slug:string}[];redirects:Record<string,string>};

async function snapshot(page:import('@playwright/test').Page,path:string){
  await page.locator('main img').evaluateAll(async nodes=>{await Promise.all(nodes.map(async node=>{
    const image=node as HTMLImageElement;
    image.loading='eager';
    await image.decode();
  }));});
  await page.screenshot({path,fullPage:true,animations:'disabled'});
}
for(const l of ['ar','en'] as const){
  test(l+' public routes, headings, language and SEO',async({page})=>{
    const problems:string[]=[];page.on('pageerror',e=>problems.push(e.message));
    await page.setViewportSize({width:1440,height:900});
    for(const path of ['', '/about','/services','/news','/contact','/privacy',...source.services.map(s=>'/services/'+s.slug),...source.news.map(n=>'/news/'+n.slug)]){
      const response=await page.goto('/'+l+path);expect(response?.status()).toBe(200);await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('html')).toHaveAttribute('dir',l==='ar'?'rtl':'ltr');
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',new RegExp('/'+l+path+'$'));
      await expect(page.locator('link[hreflang='+ (l==='ar'?'en':'ar-SA') +']')).toHaveCount(1);
      if(['','/about','/services','/contact','/news'].includes(path))await snapshot(page,'test-results/visual/'+l+(path.replaceAll('/','-')||'-home')+'-desktop.png');
    }
    expect(problems).toEqual([]);
  });
  for(const width of [320,375,390,430,768,1024,1440,1920,2560]){
    test(l+' viewport '+width+'px',async({page})=>{
      await page.setViewportSize({width,height:width<720?844:900});
      await page.goto('/'+l);
      await expect(page.getByRole('heading',{level:1})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
      if(width===390){
        const menu=page.locator('.nav-toggle');await menu.click();await expect(page.locator('#mobile-navigation')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#mobile-navigation')).toHaveCount(0);
        for(const path of ['','/about','/services','/news','/contact']){
          await page.goto('/'+l+path);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
          await snapshot(page,'test-results/visual/'+l+(path.replaceAll('/','-')||'-home')+'-mobile.png');
        }
      }
    });
  }
}
test('legacy aliases, sitemap, language switch, filter and form validation',async({page,request})=>{
  for(const [old,dest] of Object.entries(source.redirects)){
    const r=await request.get(old,{maxRedirects:0});expect(r.status(),old).toBe(301);expect(r.headers().location).toContain(dest);
  }
  for(const l of ['ar','en']){const r=await request.get('/'+l+'/',{maxRedirects:0});expect(r.status()).toBe(301);expect(new URL(r.headers().location,'http://127.0.0.1').pathname).toBe('/'+l);}
  const sitemap=await request.get('/sitemap.xml');expect(sitemap.status()).toBe(200);const xml=await sitemap.text();expect(xml).toContain('/ar/services/digital-security');expect(xml).not.toContain('/admin');
  await page.goto('/ar/services/k9');await page.locator('header .switch').click();await expect(page).toHaveURL(/\/en\/services\/k9$/);await expect(page.locator('html')).toHaveAttribute('dir','ltr');await expect(page.locator('html')).toHaveAttribute('lang','en');
  await page.goto('/en/news?q=unlikely-word-match');await expect(page.locator('.empty-state')).toBeVisible();
  await page.goto('/en/contact?service=k9');await expect(page.locator('select[name=service]')).toHaveValue('k9');await page.getByRole('button',{name:'Send enquiry'}).click();expect(await page.locator('input[name=name]').evaluate((el:HTMLInputElement)=>el.validity.valueMissing)).toBeTruthy();
});

test('About anchors, Arabic spelling, local 404 and modal keyboard navigation',async({page})=>{
  await page.goto('/ar/about');await expect(page.locator('#responsibility')).toHaveCount(1);await page.locator('.about-rail a[href="#responsibility"]').click();await expect(page).toHaveURL(/#responsibility$/);
  await page.goto('/ar/news?q='+encodeURIComponent('بصمه'));await expect(page.locator('.news-results a[href$="/biometric-security"]')).toContainText('البصمة');
  const notFound=await page.goto('/en/visual-not-found');expect(notFound?.status()).toBe(404);await expect(page.getByRole('heading',{level:1})).toHaveText('Page not found');
  await page.setViewportSize({width:390,height:844});await page.goto('/ar');await page.locator('.nav-toggle').click();
  await expect(page.locator('main')).toHaveAttribute('inert','');
  await page.locator('#mobile-navigation a').last().focus();await page.keyboard.press('Tab');await expect(page.locator('header .brand')).toBeFocused();
  await page.keyboard.press('Escape');await expect(page.locator('main')).not.toHaveAttribute('inert','');
});

test('contact channels are consistent and legacy article and service destinations stay distinct',async({page})=>{
  for(const l of ['ar','en']){
    await page.goto('/'+l+'/contact');
    await expect(page.locator('.contact-channels a[href="tel:+966559777222"]')).toBeVisible();
    await expect(page.locator('.contact-channels a[href="https://wa.me/966559777222"]')).toBeVisible();
    await expect(page.locator('.contact-jump')).toHaveCount(0);await expect(page.locator('#enquiry form')).toBeVisible();
  }
  for(const [path,dest,title] of [['/ar/Services/Details?Id=1043','/ar/services/digital-security','الأمن الرقمي'],['/ar/News/Details?Id=1040','/ar/news/digital-security-services','خدمات الأمن الرقمي'],['/ar/News/Details?Id=1044','/ar/news/biometric-security','تحقيق الأمن عن طريق أنظمة البصمة']]){
    await page.goto(path);await expect(page).toHaveURL(new RegExp(dest+'$'));await expect(page.getByRole('heading',{level:1})).toHaveText(title);
  }
});

test('the four requested elements are gone without removing primary content',async({page})=>{
  for(const l of ['ar','en'])for(const width of [390,1440]){
    await page.setViewportSize({width,height:850});
    for(const path of ['about','services','contact','news']){
      expect((await page.goto('/'+l+'/'+path))?.status()).toBe(200);
      if(path==='about'||path==='services')await expect(page.locator('main #top .editorial-plate, main #top .editorial-image')).toHaveCount(0);
      if(path==='about')await expect(page.locator('.about-copy-stream .chapter').first()).toBeVisible();
      if(path==='services')await expect(page.locator('.featured-services .service-card img')).toHaveCount(3);
      if(path==='contact'){await expect(page.locator('#top a[href="#enquiry"]')).toHaveCount(0);await expect(page.locator('#enquiry form')).toBeVisible();}
      if(path==='news'){await expect(page.locator('.results-heading,form.filters')).toHaveCount(0);await expect(page.locator('.news-feature')).toBeVisible();await expect(page.locator('.news-results .news-card')).toBeVisible();}
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    }
  }
});
