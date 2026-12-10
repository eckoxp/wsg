import {test,expect} from '@playwright/test';

for(const l of ['ar','en']){
 test(`desktop services use the three aligned cards: ${l}`,async({page})=>{
  await page.setViewportSize({width:1440,height:900});await page.goto('/'+l);
  const cards=page.locator('.sincra-service-card');await expect(cards).toHaveCount(3);
  const boxes=await Promise.all([0,1,2].map(i=>cards.nth(i).boundingBox()));
  expect(Math.abs(boxes[0]!.y-boxes[2]!.y)).toBeLessThan(1);
  expect(Math.abs(boxes[0]!.height-boxes[2]!.height)).toBeLessThan(1);
  for(const id of ['digital-security','advanced-surveillance','k9']){
   const element=cards.filter({has:page.locator('#home-service-'+id)});await expect(element).toHaveAttribute('href','/'+l+'/services/'+id);
   expect(await element.locator('.sincra-icon-disc svg').count()).toBe(1);
  }
  await cards.first().click();await expect(page).toHaveURL(new RegExp('/'+l+'/services/digital-security$'));
 });
}
test('mobile cards overlap and scale on scroll, with a static reduced-motion alternative',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/ar');
 const cards=page.locator('.sincra-service-card');
 await expect(cards.first()).toHaveCSS('position','sticky');
 const initial=await cards.nth(1).evaluate(el=>el.getBoundingClientRect().top+scrollY);
 await page.evaluate(y=>scrollTo(0,y),initial-204);
 await expect.poll(async()=>{
  const [a,b]=await Promise.all([cards.first().boundingBox(),cards.nth(1).boundingBox()]);
  return Boolean(a&&b&&a.y>=75&&a.y<b.y&&a.y+a.height>b.y);
 }).toBeTruthy();
 await expect.poll(()=>cards.first().locator('.sincra-service-surface').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m11)).toBeLessThan(.985);
 await page.evaluate(y=>scrollTo(0,y),initial-900);
 await expect.poll(()=>cards.first().locator('.sincra-service-surface').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m11)).toBeGreaterThan(.995);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(cards.first()).not.toHaveCSS('position','sticky');
 const boxes=await Promise.all([0,1,2].map(i=>cards.nth(i).boundingBox()));
 expect(boxes[0]!.y+boxes[0]!.height).toBeLessThan(boxes[1]!.y);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

for(const l of ['ar','en']){
 test(`desktop side cards spread from the center and reverse on scroll: ${l}`,async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/'+l);
  const rail=page.locator('.sincra-services-grid');
  const cards=rail.locator('.sincra-service-card');
  await expect(cards).toHaveCount(3);
  const center=await rail.evaluate(el=>el.getBoundingClientRect().top+scrollY);
  const x=(i:number)=>cards.nth(i).evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).m41);
  const direction=l==='ar'?-1:1;
  await page.evaluate(y=>scrollTo(0,y),center-810);
  await expect.poll(async()=>direction*await x(0)).toBeGreaterThan(250);
  expect(Math.abs(await x(1))).toBeLessThan(1);
  expect(direction*await x(2)).toBeLessThan(-250);
  await page.evaluate(y=>scrollTo(0,y),center-630);
  await expect.poll(async()=>direction*await x(0)).toBeLessThan(235);
  expect(direction*await x(0)).toBeGreaterThan(120);
  await page.evaluate(y=>scrollTo(0,y),center-365);
  await expect.poll(async()=>Math.abs(await x(0))).toBeLessThan(2);
  await page.evaluate(y=>scrollTo(0,y),center-810);
  await expect.poll(async()=>direction*await x(0)).toBeGreaterThan(250);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(async()=>Math.abs(await x(0))).toBeLessThan(2);
 });
}
