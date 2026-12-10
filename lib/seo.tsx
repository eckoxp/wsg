import type {Metadata} from 'next';
import {getManagedSeo} from './server/public-content';
import {getCompany} from './company';
import {content,pathFor,siteOrigin,tr,type Locale} from './catalog';
export async function seo(l:Locale,path:string,title:string,desc:string,img?:string,alternateSlug?:string):Promise<Metadata>{
  const url=pathFor(l,path);
  const translated=alternateSlug?path.replace(/[^/]+$/,alternateSlug):path;
  const arPath=l==='ar'?path:translated,enPath=l==='en'?path:translated;
  const [override,c]=await Promise.all([getManagedSeo(l,path?'/'+path:'/'),getCompany()]);
  const full=override?.title||(path?title+' | '+c.name[l]:title);
  if(override?.description)desc=override.description;
  const illustration=override?.socialImage||img||c.hero;
  return {title:full,description:desc,
    alternates:{canonical:url,languages:{'ar-SA':pathFor('ar',arPath),en:pathFor('en',enPath),'x-default':pathFor('ar',arPath)}},
    openGraph:{title:full,description:desc,url,siteName:c.name[l],locale:l==='ar'?'ar_SA':'en_US',images:illustration?[illustration]:undefined},
    ...(override?.noIndex?{robots:{index:false,follow:true}}:{}),twitter:{card:'summary_large_image',title:full,description:desc,images:illustration?[illustration]:undefined}};
}
export function JsonLd({data}:{data:object}){
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>;
}
export function organization(l:Locale,c=content.company){
  return {'@context':'https://schema.org','@type':'Organization',name:c.name[l],url:siteOrigin(),logo:c.logo?new URL(c.logo,siteOrigin()).href:undefined,email:c.email,telephone:c.phone,address:{'@type':'PostalAddress',streetAddress:c.address[l],addressCountry:'SA'}};
}
export function breadcrumb(l:Locale,items:{title:string;path:string}[]){
  return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{title:tr(l,'الرئيسية','Home'),path:''},...items].map((v,i)=>({'@type':'ListItem',position:i+1,name:v.title,item:siteOrigin()+pathFor(l,v.path)}))};
}
