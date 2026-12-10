import 'dotenv/config';
import {readFile} from 'node:fs/promises';
import {db} from '../lib/server/db';
import {hashPassword} from '../lib/server/password';
import {richText,safeAsset} from '../lib/server/rich-text';
import type {NewsState} from '../lib/server/generated/client';
import {z} from 'zod';
import {formatArticle,formatServiceBody} from '../lib/article-format';

const pair=z.object({ar:z.string(),en:z.string()});
const category=z.object({slug:z.string(),title:pair});
const detail=z.object({slug:z.string(),title:pair,summary:pair,body:pair,image:z.string().nullable().optional(),gallery:z.array(z.string()).optional(),category:category.nullable().optional(),date:z.string().nullable().optional(),featured:z.boolean().optional()});
const section=z.object({title:pair,body:pair});
const page=z.object({slug:z.string(),title:pair,intro:pair.optional(),sections:z.array(section).optional(),image:z.string().nullable().optional()});
const migrate=z.object({company:z.record(z.string(),z.unknown()),pages:z.array(page),services:z.array(detail),news:z.array(detail),redirects:z.record(z.string(),z.string()).optional()});
const locales=['ar','en'] as const;
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c));
const paragraphs=(s:string)=>s.split(/\n\s*\n/u).filter(x=>x.trim()).map(x=>'<p>'+escape(x.trim()).replaceAll('\n','<br>')+'</p>').join('');
const safeGallery=(list:string[]|undefined)=>(list??[]).map(safeAsset).filter((v):v is string=>v!==undefined).slice(0,30);
async function main(){
  const client=db();
  for(const [key,description] of [['SUPER_ADMIN','Full ownership and role management'],['ADMIN','Site, publishing and media management'],['EDITOR','Draft and media editing']]){
    await client.role.upsert({where:{key},update:{},create:{key,description}});
  }
  const email=process.env.WSG_ADMIN_EMAIL?.trim().toLowerCase(),password=process.env.WSG_ADMIN_PASSWORD;
  if(email&&password){
    if(!z.string().email().safeParse(email).success||password.length<12||password.length>180)throw Error('Seed requires a valid administrator email and a 12–180 character password.');
    await client.user.upsert({where:{email},update:{},create:{email,name:process.env.WSG_ADMIN_NAME||'WSG Administrator',passwordHash:hashPassword(password),roleKey:'SUPER_ADMIN'}});
  }else console.info('No administrator added: set WSG_ADMIN_EMAIL and WSG_ADMIN_PASSWORD once, then remove them from the environment.');
  let raw:string;
  try{raw=await readFile(new URL('../content/site.json',import.meta.url),'utf8');}
  catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT'){console.info('Editorial snapshot not present. Role seed completed.');return;}throw e;}
  const source=migrate.parse(JSON.parse(raw));
  for(const [key,value] of Object.entries(source.company)){
    if(typeof value==='string'&&value.trim())await client.siteSettings.upsert({where:{key},update:{},create:{key,value}});
    else if(value&&typeof value==='object')for(const [locale,item] of Object.entries(value))if(['ar','en'].includes(locale)&&typeof item==='string'){
      const translatedKey=key+locale.charAt(0).toUpperCase()+locale.slice(1);
      await client.siteSettings.upsert({where:{key:translatedKey},update:{},create:{key:translatedKey,value:item}});
    }
  }
  for(const [position,item] of source.services.entries()){
    const translations=locales.map(locale=>({locale,slug:item.slug,title:item.title[locale],summary:item.summary[locale],body:richText(formatServiceBody(item.slug,item.body[locale])??paragraphs(item.body[locale]))}));
    await client.service.upsert({where:{sourceKey:item.slug},update:{},create:{
      sourceKey:item.slug,position,active:true,cover:item.image?safeAsset(item.image):undefined,gallery:safeGallery(item.gallery),
      translations:{create:translations},
    }});
  }
  for(const item of source.news){
    let categoryId:string|undefined;
    if(item.category){
      const category=item.category;
      const record=await client.category.upsert({where:{sourceKey:category.slug},update:{},create:{sourceKey:category.slug,translations:{create:locales.map(locale=>({locale,slug:category.slug,title:category.title[locale]}))}}});
      categoryId=record.id;
    }
    const date=item.date&&/^\d{4}-\d\d-\d\d/.test(item.date)?new Date(item.date):null;
    const publishedAt=date&&!Number.isNaN(date.valueOf())?date:null;
    const state:NewsState='PUBLISHED';
    await client.news.upsert({where:{sourceKey:item.slug},update:{},create:{
      sourceKey:item.slug,categoryId,state,publishedAt,featured:Boolean(item.featured),cover:item.image?safeAsset(item.image):undefined,gallery:safeGallery(item.gallery),
      translations:{create:locales.map(locale=>({locale,slug:item.slug,title:item.title[locale],summary:item.summary[locale],body:richText(formatArticle(item.slug,item.body[locale])??paragraphs(item.body[locale]))}))},
    }});
  }
  for(const item of source.pages){
    await client.page.upsert({where:{key:item.slug},update:{},create:{
      key:item.slug,cover:item.image?safeAsset(item.image):undefined,
      translations:{create:locales.map(locale=>({locale,slug:item.slug,title:item.title[locale],summary:item.intro?.[locale]||'',
        body:richText((item.sections??[]).map(part=>'<h2>'+escape(part.title[locale])+'</h2>'+paragraphs(part.body[locale])).join('')),
      }))},
    }});
  }
  for(const [from,to] of Object.entries(source.redirects??{})){
    if(!from.startsWith('/')||!/^\/(ar|en)(?:\/|$)/.test(to)||from===to)continue;
    await client.redirect.upsert({where:{from},update:{},create:{from,to}});
  }
  console.info('Imported %d services, %d news stories, and %d editorial pages (existing records were not overwritten).',source.services.length,source.news.length,source.pages.length);
}
main().catch(e=>{console.error(e instanceof Error?e.message:'Seed failed');process.exitCode=1;}).finally(async()=>{await db().$disconnect();});
