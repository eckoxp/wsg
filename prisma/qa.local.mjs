/* Destructive only to fixture rows in an explicitly configured loopback preview database. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {Client} from 'pg';
import {hashPassword} from '../lib/server/password.ts';

if(process.env.WSG_QA_TEST_ONLY!=='1')throw Error('Set WSG_QA_TEST_ONLY=1 for an isolated QA database.');
const dbURL=new URL(process.env.DATABASE_URL||'');
const base=new URL(process.env.WSG_QA_URL||'http://127.0.0.1:3398');
if(!['127.0.0.1','localhost'].includes(dbURL.hostname)||!['127.0.0.1','localhost'].includes(base.hostname)||!/(?:_preview|_qa)$/.test(dbURL.pathname)||!process.env.WSG_ADMIN_EMAIL?.endsWith('.invalid'))throw Error('Test requires a disposable local environment and an .invalid admin email.');
const sql=new Client({connectionString:dbURL.href});
await sql.connect();
const rnd=randomUUID().slice(0,8);
const slug='wsg-qa-'+rnd,userId='qa-editor-'+rnd,email=slug+'@example.invalid',password=randomUUID();
const categoryTitle='QA does not require a category';
let mediaUrl='',mediaKey='',mediaId='';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
const app=(path)=>new URL(path,base).href;
const page=await browser.newPage({locale:'en-GB'});
const client=await browser.newPage({locale:'en-GB'});
const editor=await browser.newPage({locale:'en-GB'});
const bodyText='Disposable local WSG article used only in this QA.';
const inquiry='Disposable loopback inquiry '+rnd;

async function sign(page,name,pass){
  await page.goto(app('/admin?lang=en'));
  await page.getByRole('textbox',{name:'Email',exact:true}).fill(name);
  await page.locator('input[name=password]').fill(pass);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByRole('heading',{name:'Overview',exact:true}).waitFor({timeout:25000});
}
const rowBySlug=async()=> (await sql.query('select n.id,n.state,n."scheduledAt" as due from "News" n join "NewsTranslation" t on n.id=t."newsId" where t.slug=$1 and t.locale=$2',[slug,'en'])).rows[0];
const loginTitle='CMS access';
try{
  await sql.query('insert into "User"(id,email,name,"passwordHash","roleKey",active,"updatedAt") values($1,$2,$3,$4,$5,true,now())',[userId,email,'Temporary QA editor',hashPassword(password),'EDITOR']);
  assert.equal((await client.request.post(app('/api/admin/media'))).status(),403);
  await client.goto(app('/admin/users?lang=en'));
  await client.getByRole('heading',{name:loginTitle,exact:true}).waitFor();
  await sign(page,process.env.WSG_ADMIN_EMAIL,process.env.WSG_ADMIN_PASSWORD);
  const robots=await page.locator('meta[name=robots]').getAttribute('content');
  assert(robots?.includes('noindex'),'Admin metadata must prohibit indexing');
  await page.goto(app('/admin/news/new?lang=en'));
  await page.locator('input[name=title_ar]').fill('خبر فحص مؤقت '+rnd);
  await page.locator('input[name=title_en]').fill('Temporary QA story '+rnd);
  for(const c of ['ar','en']){
    await page.locator('input[name=slug_'+c+']').fill(slug);
    await page.locator('textarea[name=summary_'+c+']').fill(c==='ar'?'هذه مادة لاختبار النموذج محليًا.':categoryTitle);
    await page.locator('[contenteditable][dir='+ (c==='ar'?'rtl':'ltr') +']').fill(c==='ar'?'محتوى فحص محلي مؤقت.':bodyText);
  }
  await page.getByRole('button',{name:'Save as draft',exact:true}).click();
  await page.waitForURL('**/admin/news?lang=en&status=saved',{timeout:25000});
  const draft=await rowBySlug();
  assert.equal(draft.state,'DRAFT');
  const newsPath='/en/news/'+slug;
  assert.equal((await client.request.get(app(newsPath))).status(),404);
  assert.equal((await client.request.get(app(newsPath+'?preview='+draft.id))).status(),404);
  await page.goto(app(newsPath+'?preview='+draft.id));
  assert((await page.locator('meta[name=robots]').getAttribute('content'))?.includes('noindex'));
  await page.getByText(bodyText,{exact:true}).waitFor();
  console.log('PASS authenticated draft preview, unauthorized invisibility, and noindex');

  const blob=await readFile(resolve('public/source/favicon.png'));
  const upload=await page.request.post(app('/api/admin/media'),{multipart:{file:{name:'qa-'+rnd+'.png',mimeType:'image/png',buffer:blob}}});
  assert.equal(upload.status(),201,await upload.text());
  ({id:mediaId,url:mediaUrl}=(await upload.json()).media);
  mediaKey=(await sql.query('SELECT key FROM "Media" WHERE id=$1',[mediaId])).rows[0].key;
  const media=await client.request.get(app(mediaUrl));
  assert.equal(media.status(),200);
  assert.equal(media.headers()['content-type'],'image/webp');
  assert.equal((await media.body()).subarray(8,12).toString(),'WEBP');
  await page.goto(app('/admin/news/'+draft.id+'?lang=en'));
  await page.locator('input[name=cover]').fill(mediaUrl);
  await page.locator('textarea[name=summary_en]').fill('Edited QA description '+rnd);
  await page.getByRole('button',{name:'Save & publish',exact:true}).click();
  await page.waitForURL('**/admin/news?lang=en&status=saved');
  assert.equal((await rowBySlug()).state,'PUBLISHED');
  for(const locale of ['ar','en'])assert.equal((await client.request.get(app('/'+locale+'/news/'+slug))).status(),200);
  await page.goto(app('/admin/media?lang=en&q=qa-'+rnd));
  await page.getByRole('button',{name:'Delete if unused',exact:true}).click();
  await page.waitForURL('**/admin/media?lang=en&status=media_in_use');
  assert.equal((await client.request.get(app(mediaUrl))).status(),200);
  console.log('PASS uploaded PNG optimized to WebP, bilingual publication, and in-use deletion guard');

  await page.goto(app('/admin/news/'+draft.id+'?lang=en'));
  const scheduledRiyadh=new Date(Date.now()+4*3600000).toISOString().slice(0,16);
  await page.locator('input[name=scheduledAt]').fill(scheduledRiyadh);
  await page.getByRole('button',{name:'Schedule publication',exact:true}).click();
  await page.waitForURL('**/admin/news?lang=en&status=saved');
  assert.equal((await rowBySlug()).state,'SCHEDULED');
  assert.equal((await client.request.get(app(newsPath))).status(),404);
  // Advance the test row's due time without mutating server clock or site content.
  await sql.query('UPDATE "News" SET "scheduledAt"=timezone(\'UTC\', now()) - interval \'30 seconds\' WHERE id=$1',[draft.id]);
  assert.equal((await client.request.get(app(newsPath))).status(),200);
  await page.goto(app('/admin/news/'+draft.id+'?lang=en'));
  await page.getByRole('button',{name:'Move to trash',exact:true}).click();
  await page.waitForURL('**/admin/news?lang=en&status=saved');
  assert.equal((await rowBySlug()).state,'TRASHED');
  assert.equal((await client.request.get(app(newsPath))).status(),404);
  await page.goto(app('/admin/news/'+draft.id+'?lang=en'));
  await page.getByRole('button',{name:'Restore as draft',exact:true}).click();
  await page.waitForURL('**/admin/news?lang=en&status=saved');
  assert.equal((await rowBySlug()).state,'DRAFT');
  console.log('PASS Riyadh scheduling, due-time publication, trash, and restore');

  await sign(editor,email,password);
  await editor.goto(app('/admin/users?lang=en'));
  await editor.getByText('You do not have access to this section.',{exact:true}).waitFor();
  await editor.goto(app('/admin/news/'+draft.id+'?lang=en'));
  await editor.getByRole('button',{name:'Save as draft',exact:true}).waitFor();
  assert.equal(await editor.getByRole('button',{name:'Save & publish',exact:true}).count(),0);
  console.log('PASS Editor role can draft but not publish or administer users');

  const form={locale:'en',name:'QA WSG Contact',company:'Loopback QA',email:'qa-contact-'+rnd+'@example.invalid',phone:'+966500000001',service:'digital-security',message:inquiry,website:''};
  const outbound=await client.request.post(app('/api/contact'),{data:form});
  assert.equal(outbound.status(),201,await outbound.text());
  assert.equal((await sql.query('SELECT count(*) FROM "ContactMessage" WHERE message=$1',[inquiry])).rows[0].count,'1');
  await page.goto(app('/admin/messages?lang=en'));
  const message=page.locator('article',{hasText:inquiry});
  await message.getByRole('button',{name:'Mark read',exact:true}).click();
  await page.waitForURL('**/admin/messages?lang=en&status=saved');
  assert((await sql.query('SELECT "readAt" FROM "ContactMessage" WHERE message=$1',[inquiry])).rows[0].readAt);
  const cross=await client.request.post(app('/api/contact'),{data:form,headers:{origin:'https://elsewhere.invalid'}});
  assert.equal(cross.status(),403);
  console.log('PASS contact validation, persistence, dashboard read state, and cross-origin rejection');
}finally{
  const article=await rowBySlug();
  const contact=(await sql.query('SELECT id FROM "ContactMessage" WHERE message=$1',[inquiry])).rows[0];
  await sql.query('DELETE FROM "AuditLog" WHERE target=any($1::text[]) OR "actorId"=$2',[[article?.id,mediaId,contact?.id].filter(Boolean),userId]);
  if(article)await sql.query('DELETE FROM "News" WHERE id=$1',[article.id]);
  if(mediaId)await sql.query('DELETE FROM "Media" WHERE id=$1',[mediaId]);
  if(mediaKey&&process.env.WSG_MEDIA_DIR&&/^wsg\/[0-9a-f-]{36}\.webp$/.test(mediaKey))await unlink(resolve(process.env.WSG_MEDIA_DIR,mediaKey)).catch(()=>{});
  if(contact)await sql.query('DELETE FROM "ContactMessage" WHERE id=$1',[contact.id]);
  await sql.query('DELETE FROM "User" WHERE id=$1',[userId]);
  await browser.close();
  await sql.end();
}
