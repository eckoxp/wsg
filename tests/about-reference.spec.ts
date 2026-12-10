import {expect,test} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
test('About banner has split copy; company values use the numbered chapters below',async({page})=>{
  const expected='حراسات الوطن للحراسات الأمنية والخدمات المساندة';
  const intro='نحن في شركة الوطن للحراسة الأمنية نفخر بتقديم خدمات أمنية متميزة وشاملة لعملائنا. نحن نعتبر أنفسنا شريكًا استراتيجيًا للشركات والمنشآت في مجال حماية الأصول والموارد البشرية وضمان سلامة وأمان البيئة العامة. نحن نعمل بجدية واحترافية لتزويد عملائنا بحلول أمنية مخصصة وفعالة تلبي احتياجاتهم الفردية.';
  await mkdir('review-captures/about-reference',{recursive:true});
  for(const [profile,width,split] of [['desktop',1440,true],['tablet',768,true],['mobile',390,false]] as const){
    await page.setViewportSize({width,height:900});
    expect((await page.goto('/ar/about'))?.status()).toBe(200);
    const banner=page.locator('.about-wave-panel');
    const heading=banner.locator('h1'), description=banner.locator('.company-overview-description');
    await expect(heading).toHaveText(expected);
    await expect(description.locator('.about-reference-subtitle')).toHaveText(expected);
    await expect(description.locator('.lede')).toHaveText(intro);
    await expect(banner.locator('.company-value,.page-section.chapter')).toHaveCount(0);
    const chapters=page.locator('.about-copy-stream .chapter');
    await expect(chapters.locator('h2').allTextContents()).resolves.toEqual(expect.arrayContaining(['الرؤية','الرسالة','الأهداف','مسؤوليتنا الاجتماعية']));
    await expect(chapters.nth(2).locator('ol li')).toHaveCount(3);
    const headingBox=await heading.boundingBox(), descriptionBox=await description.boundingBox(), bannerBox=await banner.boundingBox(), firstChapter=await chapters.first().boundingBox();
    expect(headingBox&&descriptionBox&&bannerBox&&firstChapter).toBeTruthy();
    if(split)expect(headingBox!.x).toBeGreaterThanOrEqual(descriptionBox!.x+descriptionBox!.width);
    else expect(descriptionBox!.y).toBeGreaterThanOrEqual(headingBox!.y+headingBox!.height);
    expect(firstChapter!.y).toBeGreaterThanOrEqual(bannerBox!.y+bannerBox!.height);
    const names=await page.locator('.about-rail a').evaluateAll(links=>links.map(a=>[a.getAttribute('href'),!!document.getElementById((a.getAttribute('href')||'').slice(1))]));
    expect(names.length).toBeGreaterThan(4);
    expect(names.every(([,valid])=>valid)).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await banner.screenshot({path:'review-captures/about-reference/ar-banner-'+profile+'.png',animations:'disabled'});
  }
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/en/about');
  const english=page.locator('.about-copy-stream .chapter h2');
  await expect(english.allTextContents()).resolves.toEqual(expect.arrayContaining(['Vision','Mission','Objectives','Social responsibility']));
  const h=await page.locator('.about-wave-panel h1').boundingBox();
  const d=await page.locator('.about-wave-panel .company-overview-description').boundingBox();
  expect(h!.x+h!.width).toBeLessThanOrEqual(d!.x);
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
