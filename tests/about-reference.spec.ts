import {expect,test} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
test('dedicated About page retains client copy and split cards',async({page})=>{
  const expected='حراسات الوطن للحراسات الأمنية والخدمات المساندة';
  const intro='نحن في شركة الوطن للحراسة الأمنية نفخر بتقديم خدمات أمنية متميزة وشاملة لعملائنا. نحن نعتبر أنفسنا شريكًا استراتيجيًا للشركات والمنشآت في مجال حماية الأصول والموارد البشرية وضمان سلامة وأمان البيئة العامة. نحن نعمل بجدية واحترافية لتزويد عملائنا بحلول أمنية مخصصة وفعالة تلبي احتياجاتهم الفردية.';
  await mkdir('review-captures/about-reference',{recursive:true});
  for(const [profile,width,columns] of [['desktop',1440,2],['tablet',768,2],['mobile',390,1]] as const){
    await page.setViewportSize({width,height:900});
    for(const path of ['/ar/about']){
      expect((await page.goto(path))?.status()).toBe(200);
      const copy=page.locator('.about-reference-copy');
      await expect(copy.locator('h1')).toHaveText(expected);
      await expect(copy.locator('.about-reference-subtitle')).toHaveText(expected);
      await expect(copy.locator('.lede')).toHaveText(intro);
      const values=page.locator('.company-values-grid');
      await expect(values.locator('article h3')).toHaveText(['الرؤية','الرسالة','الأهداف','مسؤوليتنا الاجتماعية']);
      await expect(values.locator('article').nth(2).locator('ol li')).toHaveCount(3);
      expect(await values.evaluate(el=>getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length)).toBe(columns);
      const copyBox=await copy.boundingBox(),cardsBox=await values.boundingBox();
      expect(copyBox&&cardsBox).toBeTruthy();
      if(copyBox&&cardsBox){
        if(profile==='desktop')expect(copyBox.x).toBeGreaterThanOrEqual(cardsBox.x+cardsBox.width);
        else expect(cardsBox.y).toBeGreaterThanOrEqual(copyBox.y+copyBox.height);
      }
      await expect(page.locator('.company-overview img')).toHaveCount(0);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if(path.endsWith('/about'))await values.screenshot({path:'review-captures/about-reference/ar-values-'+profile+'.png',animations:'disabled'});
    }
  }
  await page.goto('/en/about');await expect(page.locator('.company-values-grid article h3')).toHaveText(['Vision','Mission','Objectives','Social responsibility']);
  await expect(page.locator('#responsibility')).toHaveCount(1);
});

test('action buttons have fully rounded edges',async({page})=>{
  await page.setViewportSize({width:390,height:850});
  for(const path of ['/ar','/ar/contact','/ar/services/k9','/en/news/biometric-security','/admin']){
    await page.goto(path);
    const controls=page.locator('.button:visible,.nav-toggle:visible,.switch:visible,.wsg-btn:visible');
    expect(await controls.count()).toBeGreaterThan(0);
    expect(await controls.evaluateAll(nodes=>nodes.every(n=>parseFloat(getComputedStyle(n).borderTopLeftRadius)>=n.getBoundingClientRect().height/2))).toBeTruthy();
  }
});
