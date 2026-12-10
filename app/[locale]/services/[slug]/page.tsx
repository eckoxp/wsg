import {managedRedirect} from '@/lib/legacy';
import {notFound} from 'next/navigation';
import {localeOf} from '@/lib/catalog';
import {getEntry,listEntries} from '@/lib/public-data';
import {seo} from '@/lib/seo';
import {Detail} from '@/components/detail';
type Props={params:Promise<{locale:string;slug:string}>;searchParams:Promise<{preview?:string}>};
const kind='services' as const;
export async function generateMetadata({params,searchParams}:Props){
  const {locale,slug}=await params,l=localeOf(locale);if(!l)return {};
  const preview=false?(await searchParams).preview:undefined;
  const item=await getEntry(l,kind,slug,preview);
  if(!item)return {robots:{index:false,follow:false}};
  return {...await seo(l,kind+'/'+slug,item.seoTitle||item.title,item.seoDescription||item.summary,item.socialImage||item.image,item.alternateSlug),
    ...(preview?{robots:{index:false,follow:false}}:{})};
}
export default async function Page({params,searchParams}:Props){
  const {locale,slug}=await params,l=localeOf(locale);if(!l)notFound();
  const preview=false?(await searchParams).preview:undefined;
  const [item,list]=await Promise.all([getEntry(l,kind,slug,preview),listEntries(l,kind)]);
  if(!item){if(!preview)await managedRedirect('/'+l+'/'+kind+'/'+slug);notFound();}
  return <Detail locale={l} kind={kind} entry={item} related={list.filter(e=>e.slug!==slug)} preview={Boolean(preview)}/>;
}
