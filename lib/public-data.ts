import {content,tr,type Locale,type Item} from './catalog';
import {formatArticle,formatServiceBody} from './article-format';
import {getManagedNews,getManagedServices,getManagedPage,getManagedNewsDetail,type LocalizedContent} from './server/public-content';
export type Entry={slug:string;title:string;summary:string;body:string;image:string;date:string|null;category:string;categoryName:string;catalog:boolean;featured:boolean;html:boolean;gallery:string[];alternateSlug?:string;seoTitle?:string;seoDescription?:string;socialImage?:string};
const slugify=(x:string)=>x.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function local(x:Item,l:Locale,kind:'services'|'news',i:number):Entry{
  const formatted=kind==='news'?formatArticle(x.slug,x.body[l]):formatServiceBody(x.slug,x.body[l]);
  return {slug:x.slug,title:x.title[l],summary:x.summary[l],body:formatted??x.body[l],image:x.image,date:x.date||null,catalog:x.catalog!==false,
    category:slugify(x.category?.slug||'insights'),categoryName:x.category?.title[l]||tr(l,'رؤى ومعرفة','Insights'),
    featured:x.featured??(kind==='news'&&i===0),html:Boolean(formatted),gallery:x.gallery||[]};
}
function managed(x:LocalizedContent,l:Locale):Entry{
  return {slug:x.slug,title:x.title,summary:x.summary,body:x.body,image:x.cover||'',date:x.publishedAt?.toISOString()||null,catalog:!content.services.some(s=>s.catalog===false&&(s.slug===x.sourceKey||s.slug===x.slug||s.slug===x.alternateSlug)),
    category:x.category?.slug||'insights',categoryName:x.category?.title||tr(l,'رؤى ومعرفة','Insights'),featured:x.featured,html:true,gallery:x.gallery,
    alternateSlug:x.alternateSlug||undefined,seoTitle:x.seoTitle||undefined,seoDescription:x.seoDescription||undefined,socialImage:x.socialImage||undefined};
}
export async function listEntries(l:Locale,kind:'services'|'news'){
  const db=kind==='services'?await getManagedServices(l):await getManagedNews(l);
  return db!==null?db.map(x=>managed(x,l)):content[kind].map((x,i)=>local(x,l,kind,i));
}
export async function getEntry(l:Locale,kind:'services'|'news',slug:string,previewId?:string){
  if(previewId&&kind==='news'){const draft=await getManagedNewsDetail(l,slug,previewId);return draft?managed(draft,l):undefined;}
  return (await listEntries(l,kind)).find(x=>x.slug===slug);
}
export async function pageData(l:Locale,slug:string){
  const original=content.pages.find(x=>x.slug===slug);
  const db=await getManagedPage(l,slug);
  if(!original&&!db)return null;
  return {title:db?.title||original?.title[l]||'',heading:original?.heading?.[l]||'',intro:db?.summary||original?.intro?.[l]||'',body:db?.body||'',
    image:db?.cover||original?.image||'',sections:original?.sections||[],seoTitle:db?.seoTitle||undefined,seoDescription:db?.seoDescription||undefined};
}
