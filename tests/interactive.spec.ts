import {expect,test} from '@playwright/test';
test('keyboard mobile menu and true media fallback',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/ar');await expect(page.locator('.technology .shield-flat')).toHaveCount(1);await expect(page.locator('.shield-canvas')).toHaveCount(0);
  await page.locator('.nav-toggle').click();await expect(page.locator('#mobile-navigation a').first()).toBeFocused();await page.keyboard.press('Escape');
  await expect(page.locator('.nav-toggle')).toBeFocused();
});

test('WebGL or safe fallback with normal motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:1440,height:900});
  const exceptions:string[]=[];page.on('pageerror',e=>exceptions.push(e.message));
  await page.goto('/en');await page.locator('.technology').scrollIntoViewIfNeeded();
  const supports=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
  if(supports)await expect(page.locator('.technology .shield-canvas canvas')).toHaveCount(1,{timeout:20000});
  else await expect(page.locator('.technology .shield-flat')).toBeVisible();
  await expect(page.locator('#technologies h2')).toBeVisible();expect(exceptions).toEqual([]);
});

test('contact sends from browser to the preview database',async({page})=>{
  test.skip(process.env.WSG_DB_QA!=='1','Run only with the local QA database.');
  await page.goto('/en/contact?service=k9');
  const f=page.locator('.contact-form');
  await f.locator('[name=name]').fill('WSG QA temporary');
  await f.locator('[name=company]').fill('Preview QA');
  await f.locator('[name=email]').fill('wsg-browser-qa@example.com');
  await f.locator('[name=phone]').fill('+966500000000');
  await f.locator('[name=message]').fill('Temporary browser submission only; remove after verification.');
  await f.getByRole('button',{name:'Send enquiry'}).click();
  await expect(f.getByRole('status')).toHaveText('Your enquiry has been received.');
});
