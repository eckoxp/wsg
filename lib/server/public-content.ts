import {cache} from 'react';
import {db,dbConfigured} from './db';
import {richText} from './rich-text';
import type {Prisma} from './generated/client';

export type Locale='ar'|'en';
export type LocalizedContent={
  id:string;sourceKey?:string;slug:string;alternateSlug:string|null;title:string;summary:string;body:string;cover:string|null;
  gallery:string[];seoTitle:string|null;seoDescription:string|null;socialImage:string|null;
  category:{slug:string;title:string}|null;featured:boolean;publishedAt:Date|null;
};

type Translation={locale:string;slug:string;title:string;summary:string;body:string;seoTitle:string|null;seoDescription:string|null;socialImage:string|null};
type ContentRow={id:string;sourceKey?:string|null;translations:Translation[];cover:string|null;gallery?:string[];featured?:boolean;publishedAt?:Date|null;scheduledAt?:Date|null;state?:string;category?:{translations:{locale:string;slug:string;title:string}[]}|null};

function publicRow(row:ContentRow,locale:Locale):LocalizedContent|null{
  const tr=row.translations.find(v=>v.locale===locale);
  if(!tr)return null;
  const category=row.category?.translations.find(v=>v.locale===locale);
  return {
    id:row.id,sourceKey:row.sourceKey||undefined,title:tr.title,summary:tr.summary,body:richText(tr.body),slug:tr.slug,
    alternateSlug:row.translations.find(v=>v.locale!==locale)?.slug||null,
    cover:row.cover,gallery:row.gallery??[],featured:row.featured??false,
    publishedAt:row.state==='SCHEDULED'?row.scheduledAt??null:row.publishedAt??null,
    category:category?{slug:category.slug,title:category.title}:null,
    seoTitle:tr.seoTitle,seoDescription:tr.seoDescription,socialImage:tr.socialImage,
  };
}
const published=(now:Date):Prisma.NewsWhereInput=>({OR:[
  {state:'PUBLISHED',OR:[{publishedAt:null},{publishedAt:{lte:now}}]},
  {state:'SCHEDULED',scheduledAt:{lte:now}},
]});

export const getManagedNews=cache(async(locale:Locale):Promise<LocalizedContent[]|null>=>{
  if(!dbConfigured())return null;
  try{
    const rows=await db().news.findMany({
      where:published(new Date()),include:{translations:true,category:{include:{translations:true}}},
      orderBy:[{featured:'desc'},{publishedAt:{sort:'desc',nulls:'last'}},{createdAt:'desc'}],
    });
    return rows.map(row=>publicRow(row,locale)).filter((item):item is LocalizedContent=>item!==null);
  }catch{return null;}
});

export const getManagedNewsDetail=cache(async(locale:Locale,slug:string,previewId?:string):Promise<LocalizedContent|null>=>{
  if(!dbConfigured())return null;
  try{
    if(previewId){
      const {adminActor}=await import('./access');
      if(!await adminActor())return null;
    }
    const row=await db().news.findFirst({where:{...(previewId?{id:previewId}:published(new Date())),translations:{some:{locale,slug}}},
      include:{translations:true,category:{include:{translations:true}}}});
    return row?publicRow(row,locale):null;
  }catch{return null;}
});

export const getManagedServices=cache(async(locale:Locale):Promise<LocalizedContent[]|null>=>{
  if(!dbConfigured())return null;
  try{
    const rows=await db().service.findMany({where:{active:true},include:{translations:true},orderBy:[{position:'asc'},{createdAt:'asc'}]});
    return rows.map(row=>publicRow(row,locale)).filter((item):item is LocalizedContent=>item!==null);
  }catch{return null;}
});

export const getManagedPage=cache(async(locale:Locale,slug:string):Promise<LocalizedContent|null>=>{
  if(!dbConfigured())return null;
  try{
    const row=await db().page.findFirst({where:{active:true,OR:[{key:slug},{translations:{some:{locale,slug}}}]},include:{translations:true}});
    return row?publicRow(row,locale):null;
  }catch{return null;}
});

export const getManagedSettings=cache(async()=>{
  if(!dbConfigured())return null;
  try{
    const settings=await db().siteSettings.findMany();
    return Object.fromEntries(settings.map(({key,value})=>[key,value])) as Record<string,string>;
  }catch{return null;}
});

export const getManagedSeo=cache(async(locale:Locale,path:string)=>{
  if(!dbConfigured())return null;
  try{return await db().seoMetadata.findUnique({where:{locale_path:{locale,path}}});}catch{return null;}
});

export const getManagedRedirect=cache(async(from:string)=>{
  if(!dbConfigured())return null;
  try{return await db().redirect.findUnique({where:{from}});}catch{return null;}
});
