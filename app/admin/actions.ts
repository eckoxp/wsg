'use server';

import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {AuthError} from 'next-auth';
import {signIn,signOut} from '../../auth';
import {can,need,roleKeys} from '../../lib/server/access';
import {db} from '../../lib/server/db';
import {hashPassword} from '../../lib/server/password';
import {richText,safeAsset} from '../../lib/server/rich-text';
import {removeObject} from '../../lib/server/media-storage';
import type {NewsState} from '../../lib/server/generated/client';

const req=(form:FormData,key:string,max=250)=>z.string().trim().min(1).max(max).parse(form.get(key));
const opt=(form:FormData,key:string,max=1000)=>z.string().trim().max(max).parse(form.get(key)??'');
const optionalAsset=(form:FormData,key:string)=>{
  const value=opt(form,key,600);
  if(!value)return null;
  const asset=safeAsset(value);
  if(!asset)throw Error('INVALID');
  return asset;
};
const slug=(input:string)=>{
  const output=input.toLowerCase().normalize('NFC').replace(/[\s_]+/gu,'-').replace(/-+/gu,'-').replace(/^-|-$/gu,'');
  if(!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(output)||output.length>100)throw Error('INVALID');
  return output;
};
const galleryFrom=(form:FormData)=>Array.from(new Set(
  opt(form,'gallery',10000).split(/\r?\n/u).map(x=>x.trim()).filter(Boolean).map(x=>{
    const safe=safeAsset(x);
    if(!safe)throw Error('INVALID');
    return safe;
  }),
)).slice(0,25);

function translations(form:FormData){
  return (['ar','en'] as const).map(locale=>({
    locale,slug:slug(req(form,'slug_'+locale,100)),title:req(form,'title_'+locale,220),
    summary:opt(form,'summary_'+locale,850),body:richText(opt(form,'body_'+locale,65535)),
    seoTitle:opt(form,'seoTitle_'+locale,180)||null,seoDescription:opt(form,'seoDescription_'+locale,325)||null,
    socialImage:optionalAsset(form,'socialImage_'+locale),
  }));
}

function language(form:FormData){return form.get('lang')==='en'?'en':'ar';}
function resultPath(form:FormData,section:string,state:string){
  const lang=language(form);
  return '/admin'+(section?'/'+section:'')+'?lang='+lang+'&status='+state;
}
function status(error:unknown){
  if(error instanceof z.ZodError)return 'invalid';
  if(error instanceof Error&&['INVALID','FORBIDDEN','MEDIA_IN_USE','MISSING','INVALID_STATE','CONFIG'].includes(error.message))return error.message.toLowerCase();
  if(typeof error==='object'&&error&&'code' in error&&error.code==='P2002')return 'duplicate';
  return 'error';
}
async function execute(form:FormData,section:string,run:()=>Promise<void>){
  try{await run();}
  catch(error){redirect(resultPath(form,section,status(error)));}
  revalidatePath('/', 'layout');
  redirect(resultPath(form,section,'saved'));
}
function dateInRiyadh(value:string|null){
  if(!value||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))throw Error('INVALID');
  const date=new Date(value+':00+03:00');
  if(Number.isNaN(date.valueOf())||new Date(date.getTime()+3*3600000).toISOString().slice(0,16)!==value)throw Error('INVALID');
  return date;
}

export async function login(form:FormData){
  const target='/admin?lang='+language(form);
  try{await signIn('credentials',{email:req(form,'email',254),password:req(form,'password',180),redirectTo:target});}
  catch(error){if(error instanceof AuthError||error instanceof z.ZodError)redirect(target+'&status=login');throw error;}
}
export async function logout(form:FormData){
  await signOut({redirectTo:'/admin?lang='+language(form)});
}

export async function saveNews(form:FormData){
  return execute(form,'news',async()=>{
    const actor=await need('write');
    const id=opt(form,'id',100),task=req(form,'task',16);
    if(!['draft','publish','schedule','unpublish','trash','restore'].includes(task))throw Error('INVALID');
    const manager=can(actor,'publish');
    const client=db();
    await client.$transaction(async tx=>{
      const current=id?await tx.news.findUnique({where:{id},include:{translations:true}}):null;
      if(id&&!current)throw Error('MISSING');
      if(!manager&&(task!=='draft'||(current&&current.state!=='DRAFT')))throw Error('FORBIDDEN');
      if(task==='restore'||task==='trash'||task==='unpublish'){
        if(!current)throw Error('MISSING');
        if(task==='restore'&&current.state!=='TRASHED')throw Error('INVALID_STATE');
        if(task==='unpublish'&&current.state==='TRASHED')throw Error('INVALID_STATE');
        await tx.news.update({where:{id},data:{state:task==='trash'?'TRASHED':'DRAFT',scheduledAt:null,trashedAt:task==='trash'?new Date():null}});
        await tx.auditLog.create({data:{actorId:actor.id,action:task,entity:'news',target:id}});
        return;
      }
      if(current?.state==='TRASHED')throw Error('INVALID_STATE');
      const localized=translations(form);
      const now=new Date();
      const schedule=task==='schedule'?dateInRiyadh(opt(form,'scheduledAt',25)):null;
      if(schedule&&schedule<=now)throw Error('INVALID');
      const state:NewsState=task==='publish'?'PUBLISHED':task==='schedule'?'SCHEDULED':'DRAFT';
      const data={
        state,featured:manager&&form.get('featured')==='on',publishedAt:task==='publish'?current?.publishedAt??now:current?.publishedAt??null,scheduledAt:schedule,
        cover:optionalAsset(form,'cover'),gallery:galleryFrom(form),categoryId:opt(form,'categoryId',100)||null,
      };
      const row=current?await tx.news.update({where:{id},data:{...data,translations:{upsert:localized.map(item=>({where:{newsId_locale:{newsId:id,locale:item.locale}},create:item,update:item}))}}})
        :await tx.news.create({data:{...data,translations:{create:localized}}});
      if(current&&state==='PUBLISHED')for(const old of current.translations){
        const next=localized.find(item=>item.locale===old.locale);
        if(next&&next.slug!==old.slug){
          const from='/'+old.locale+'/news/'+old.slug,to='/'+next.locale+'/news/'+next.slug;
          await tx.redirect.upsert({where:{from},create:{from,to},update:{to}});
        }
      }
      await tx.auditLog.create({data:{actorId:actor.id,action:task,entity:'news',target:row.id}});
    });
  });
}

export async function saveService(form:FormData){
  return execute(form,'services',async()=>{
    const actor=await need('publish');
    const id=opt(form,'id',100);
    await db().$transaction(async tx=>{
      const current=id?await tx.service.findUnique({where:{id},include:{translations:true}}):null;
      if(id&&!current)throw Error('MISSING');
      const localized=translations(form);
      const data={active:form.get('active')==='on',position:z.coerce.number().int().min(0).max(9999).parse(form.get('position')),cover:optionalAsset(form,'cover'),gallery:galleryFrom(form)};
      const row=current?await tx.service.update({where:{id},data:{...data,translations:{upsert:localized.map(item=>({where:{serviceId_locale:{serviceId:id,locale:item.locale}},create:item,update:item}))}}})
        :await tx.service.create({data:{...data,translations:{create:localized}}});
      if(current&&data.active)for(const old of current.translations){
        const next=localized.find(item=>item.locale===old.locale);
        if(next&&next.slug!==old.slug){
          const from='/'+old.locale+'/services/'+old.slug,to='/'+next.locale+'/services/'+next.slug;
          await tx.redirect.upsert({where:{from},create:{from,to},update:{to}});
        }
      }
      await tx.auditLog.create({data:{actorId:actor.id,action:'save',entity:'service',target:row.id}});
    });
  });
}

export async function savePage(form:FormData){
  return execute(form,'pages',async()=>{
    const actor=await need('publish');
    const id=opt(form,'id',100);
    await db().$transaction(async tx=>{
      const current=id?await tx.page.findUnique({where:{id}}):null;
      if(id&&!current)throw Error('MISSING');
      const localized=translations(form);
      const data={key:current?.key||slug(req(form,'key',100)),active:form.get('active')==='on',cover:optionalAsset(form,'cover')};
      const row=current?await tx.page.update({where:{id},data:{...data,translations:{upsert:localized.map(item=>({where:{pageId_locale:{pageId:id,locale:item.locale}},create:item,update:item}))}}})
        :await tx.page.create({data:{...data,translations:{create:localized}}});
      await tx.auditLog.create({data:{actorId:actor.id,action:'save',entity:'page',target:row.id}});
    });
  });
}

export async function saveCategory(form:FormData){
  return execute(form,'categories',async()=>{
    const actor=await need('publish');
    const id=opt(form,'id',100);
    await db().$transaction(async tx=>{
      if(form.get('task')==='delete'){
        if(!id)throw Error('MISSING');
        if(await tx.news.count({where:{categoryId:id}}))throw Error('MEDIA_IN_USE');
        await tx.category.delete({where:{id}});
        await tx.auditLog.create({data:{actorId:actor.id,action:'remove',entity:'category',target:id}});
        return;
      }
      const localized=(['ar','en'] as const).map(locale=>({locale,slug:slug(req(form,'slug_'+locale,100)),title:req(form,'title_'+locale,120)}));
      const row=id?await tx.category.update({where:{id},data:{translations:{upsert:localized.map(item=>({where:{categoryId_locale:{categoryId:id,locale:item.locale}},create:item,update:item}))}}})
        :await tx.category.create({data:{translations:{create:localized}}});
      await tx.auditLog.create({data:{actorId:actor.id,action:'save',entity:'category',target:row.id}});
    });
  });
}

export async function saveUser(form:FormData){
  return execute(form,'users',async()=>{
    const actor=await need('users');
    const id=opt(form,'id',100),password=String(form.get('password')??'');
    const email=z.string().email().max(254).parse(req(form,'email',254).toLowerCase());
    const roleKey=z.enum(roleKeys).parse(form.get('roleKey'));
    const active=form.get('active')==='on';
    if(id===actor.id&&(!active||roleKey!=='SUPER_ADMIN'))throw Error('FORBIDDEN');
    if((!id||password)&&(password.length<12||password.length>180))throw Error('INVALID');
    const data={email,name:req(form,'name',120),roleKey,active};
    const client=db();
    await client.$transaction(async tx=>{
      const row=id?await tx.user.update({where:{id},data:{...data,...(password?{passwordHash:hashPassword(password)}:{})}})
        :await tx.user.create({data:{...data,passwordHash:hashPassword(password)}});
      await tx.auditLog.create({data:{actorId:actor.id,action:'save',entity:'user',target:row.id}});
    });
  });
}

export async function markMessage(form:FormData){
  return execute(form,'messages',async()=>{
    const actor=await need('messages');
    const id=req(form,'id',100);
    await db().$transaction(async tx=>{
      await tx.contactMessage.update({where:{id},data:{readAt:form.get('task')==='unread'?null:new Date()}});
      await tx.auditLog.create({data:{actorId:actor.id,action:'read-status',entity:'message',target:id}});
    });
  });
}

const settingKeys=['nameAr','nameEn','taglineAr','taglineEn','phone','email','addressAr','addressEn','whatsapp','logo','hero','linkedin','x','instagram','facebook','youtube'] as const;
export async function saveSettings(form:FormData){
  return execute(form,'settings',async()=>{
    const actor=await need('settings');
    const entries=settingKeys.map(key=>{
      const val=opt(form,key,1200);
      if(val&&key==='email')z.string().email().parse(val);
      if(val&&key==='phone'&&!/^[+\d ()-]{7,32}$/.test(val))throw Error('INVALID');
      if(val&&['logo','hero','whatsapp','linkedin','x','instagram','facebook','youtube'].includes(key)&&!safeAsset(val))throw Error('INVALID');
      return [key,val] as const;
    });
    const client=db();
    await client.$transaction(async tx=>{
      for(const [key,value] of entries)await tx.siteSettings.upsert({where:{key},update:{value},create:{key,value}});
      await tx.auditLog.create({data:{actorId:actor.id,action:'update',entity:'settings'}});
    });
  });
}

export async function saveSeo(form:FormData){
  return execute(form,'seo',async()=>{
    const actor=await need('settings');
    const locale=z.enum(['ar','en']).parse(form.get('locale'));
    const path=req(form,'path',200);
    if(!/^\/(?!\/)[\p{L}\p{N}/-]*$/u.test(path))throw Error('INVALID');
    const data={locale,path,title:req(form,'title',180),description:req(form,'description',325),socialImage:optionalAsset(form,'socialImage'),noIndex:form.get('noIndex')==='on'};
    await db().$transaction(async tx=>{
      const row=await tx.seoMetadata.upsert({where:{locale_path:{locale,path}},create:data,update:data});
      await tx.auditLog.create({data:{actorId:actor.id,action:'save',entity:'seo',target:row.id}});
    });
  });
}
export async function saveRedirect(form:FormData){
  return execute(form,'redirects',async()=>{
    const actor=await need('settings');
    const from=req(form,'from',380),to=req(form,'to',380);
    const path=/^\/(?!\/)[\p{L}\p{N}/_.%-]+$/u;
    if(!path.test(from)||!path.test(to)||from===to||[from,to].some(v=>v.split('/').includes('..'))||!/^\/(ar|en)(?:\/|$)/.test(to))throw Error('INVALID');
    await db().$transaction(async tx=>{
      if(await tx.redirect.findFirst({where:{from:to,to:from}}))throw Error('INVALID');
      if(form.get('task')==='delete')await tx.redirect.delete({where:{from}});
      else await tx.redirect.upsert({where:{from},create:{from,to,permanent:true},update:{to,permanent:true}});
      await tx.auditLog.create({data:{actorId:actor.id,action:'save',entity:'redirect',target:from}});
    });
  });
}

export async function saveMedia(form:FormData){
  return execute(form,'media',async()=>{
    const actor=await need('media');
    const id=req(form,'id',100);
    const row=await db().media.findUnique({where:{id}});
    if(!row)throw Error('MISSING');
    if(form.get('task')==='delete'){
      if(!can(actor,'publish'))throw Error('FORBIDDEN');
      const needle=row.url;
      const [news,services,pages,setting,seo]=await Promise.all([
        db().news.count({where:{OR:[{cover:needle},{gallery:{has:needle}},{translations:{some:{OR:[{body:{contains:needle}},{socialImage:needle}]}}}]}}),
        db().service.count({where:{OR:[{cover:needle},{gallery:{has:needle}},{translations:{some:{OR:[{body:{contains:needle}},{socialImage:needle}]}}}]}}),
        db().page.count({where:{OR:[{cover:needle},{translations:{some:{OR:[{body:{contains:needle}},{socialImage:needle}]}}}]}}),
        db().siteSettings.count({where:{value:needle}}),
        db().seoMetadata.count({where:{socialImage:needle}}),
      ]);
      if(news||services||pages||setting||seo)throw Error('MEDIA_IN_USE');
      await removeObject(row.key);
      await db().$transaction([db().media.delete({where:{id}}),db().auditLog.create({data:{actorId:actor.id,action:'remove',entity:'media',target:id}})]);
    }else await db().$transaction([
      db().media.update({where:{id},data:{altAr:opt(form,'altAr',220),altEn:opt(form,'altEn',220)}}),
      db().auditLog.create({data:{actorId:actor.id,action:'update',entity:'media',target:id}}),
    ]);
  });
}
