import source from '@/content/site.json';

export type Locale='ar'|'en';
export type Bi={ar:string;en:string};
export type Section={title:Bi;body:Bi};
export type Page={slug:string;title:Bi;heading?:Bi;intro?:Bi;sections?:Section[];legacy?:string[];image?:string};
export type Item={slug:string;title:Bi;summary:Bi;body:Bi;image:string;date?:string|null;catalog?:boolean;legacy?:string[];category?:{slug:string;title:Bi};featured?:boolean;gallery?:string[]};
type Source={
  company:{name:Bi;tagline:Bi;phone:string;email:string;address:Bi;description?:Bi;whatsapp:string;logo:string;logoLight?:string;logoOnDark?:string;hero:string;footer?:string;favicon?:string;map?:string;colors?:Record<string,string>;social?:Record<string,string>},
  pages:Page[];services:Item[];news:Item[];redirects:Record<string,string>
};
export const content=source as unknown as Source;
export const publicWordmark='/source/wsg-wordmark-transparent.png';
export const localeOf=(l:string):Locale|null=>l==='en'||l==='ar'?l:null;
export const tr=(l:Locale,ar:string,en:string)=>l==='ar'?ar:en;
export const pathFor=(l:Locale,path='')=>'/'+l+(path?'/'+path.replace(/^\/+|\/+$/g,''):'');
export const phoneHref=(phone:string)=>{
  const digits=phone.replace(/\D/g,'');
  return 'tel:+'+(digits.startsWith('0')?'966'+digits.slice(1):digits);
};
export const whatsappHref=(c=content.company)=>c.whatsapp||'https://wa.me/'+phoneHref(c.phone).slice(5);
export const siteOrigin=()=>new URL(process.env.SITE_URL||'https://wsg.com.sa').origin;
