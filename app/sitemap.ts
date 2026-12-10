import type {MetadataRoute} from 'next';
import {content,pathFor,siteOrigin,type Locale} from '@/lib/catalog';
import {listEntries} from '@/lib/public-data';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const origin=siteOrigin();
  const pages=['','services','news','contact',...content.pages.map(x=>x.slug).filter(s=>s!=='privacy'&&s!=='contact')];
  const locales:Locale[]=['ar','en'];
  const rows=await Promise.all(locales.map(async l=>{
    const [services,news]=await Promise.all([listEntries(l,'services'),listEntries(l,'news')]);
    const paths=[...pages.map(path=>({path,other:path})),...services.map(e=>({path:'services/'+e.slug,other:'services/'+(e.alternateSlug||e.slug)})),...news.map(e=>({path:'news/'+e.slug,other:'news/'+(e.alternateSlug||e.slug)}))];
    return paths.map(e=>({url:origin+pathFor(l,e.path),alternates:{languages:{'ar-SA':origin+pathFor('ar',l==='ar'?e.path:e.other),en:origin+pathFor('en',l==='en'?e.path:e.other),'x-default':origin+pathFor('ar',l==='ar'?e.path:e.other)}}}));
  }));
  return rows.flat();
}
