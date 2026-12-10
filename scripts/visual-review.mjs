import {chromium} from '@playwright/test';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const stage=process.argv[2];
if(!['before','after'].includes(stage))throw new Error('Pass before or after.');
const {services,news}=JSON.parse(await readFile(new URL('../content/site.json',import.meta.url),'utf8'));
const url=process.env.WSG_TEST_BASE||'http://127.0.0.1:3270';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url))throw Error('Use the local preview.');
const output=join('review-captures',stage);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.WSG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const report=[];
const pages=['','about','services',...services.map(s=>'services/'+s.slug),'news',...news.map(n=>'news/'+n.slug),'contact','privacy'];
try{
  await Promise.all([['desktop',1440,980],['mobile',390,850]].map(async([profile,width,height])=>{
    await mkdir(join(output,profile),{recursive:true});
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',deviceScaleFactor:1});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    for(const path of [...['ar','en'].flatMap(t=>pages.map(s=>'/'+t+(s?'/'+s:''))),'/admin','/ar/visual-not-found','/en/visual-not-found']){
      errors.length=0;
      const status=(await p.goto(url+path,{waitUntil:'domcontentloaded',timeout:20000}))?.status();
      await p.locator('h1').first().waitFor({timeout:15000});
      await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async img=>{img.loading='eager';try{await img.decode()}catch{}}));});
      const slug=path.slice(1).replaceAll('/','--');
      await p.screenshot({path:join(output,profile,slug+'.jpg'),fullPage:true,animations:'disabled',type:'jpeg',quality:83});
      const metrics=await p.evaluate(()=>({width:document.documentElement.scrollWidth,window:innerWidth,h1:document.querySelectorAll('h1').length,broken:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.alt),mainHeight:Math.round(document.querySelector('main')?.getBoundingClientRect().height||0),footerTop:Math.round(document.querySelector('footer.site-footer')?.getBoundingClientRect().top||0)}));
      report.push({path,profile,status,errors:[...errors],...metrics});
    }
    if(profile==='mobile'){for(const l of ['ar','en']){await p.goto(url+'/'+l);await p.locator('.nav-toggle').click();await p.locator('#mobile-navigation').waitFor();await p.screenshot({path:join(output,profile,l+'--menu.jpg'),animations:'disabled',type:'jpeg',quality:83});}}
    await p.close();
  }));
}finally{await browser.close();}
await writeFile(join(output,'measurements.json'),JSON.stringify(report,null,2));
const failed=report.filter(x=>x.status!==(x.path.endsWith('visual-not-found')?404:200)||x.width>x.window+1||x.broken.length||x.errors.length||x.h1!==1);
console.log(stage+': '+report.length+' page captures plus 2 mobile menus. '+failed.length+' flagged.');
if(failed.length){console.log(JSON.stringify(failed,null,2));process.exitCode=1;}
