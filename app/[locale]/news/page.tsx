import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {localeOf,pathFor,tr} from '@/lib/catalog';
import {listEntries} from '@/lib/public-data';
import {seo} from '@/lib/seo';
import {Card,Callout,EditorialHero,Forward} from '@/components/editorial';
type Props={params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({params,searchParams}:Props){
  const l=localeOf((await params).locale);if(!l)return {};
  const query=await searchParams,filtered=Boolean(query.q||query.category||query.order||query.page);
  return {...await seo(l,'news',tr(l,'المواضيع والأخبار','Media centre'),tr(l,'تابع الأخبار والمواضيع المنشورة لدى حراسات الوطن.','Read the news and security insights published by WSG.')),...(filtered?{robots:{index:false,follow:true}}:{})};
}
const scalar=(v:unknown)=>typeof v==='string'?v.slice(0,90):'';
const searchText=(value:string)=>value.normalize('NFKD').toLowerCase().replace(/\p{M}|ـ/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
export default async function News({params,searchParams}:Props){
  const l=localeOf((await params).locale);if(!l)notFound();
  const query=await searchParams,q=scalar(query.q).trim(),category=scalar(query.category),order=scalar(query.order)==='oldest'?'oldest':'latest';
  const entries=await listEntries(l,'news');
  const title=tr(l,'المواضيع والأخبار','Media centre');
  const filtered=entries.filter(e=>(!category||e.category===category)&&(!q||searchText([e.title,e.summary,e.body.replace(/<[^>]*>/g,' ')].join(' ')).includes(searchText(q))));
  const sorted=[...filtered].sort((a,b)=>{if(!a.date||!b.date)return a.date?-1:b.date?1:0;return order==='latest'?b.date.localeCompare(a.date):a.date.localeCompare(b.date);});
  const feature=!q&&!category&&!query.page&&order==='latest'?entries.find(e=>e.featured):undefined;
  const all=feature?sorted.filter(e=>e.slug!==feature.slug):sorted;
  const pages=Math.max(1,Math.ceil(all.length/6)),page=Math.max(1,Math.min(pages,parseInt(scalar(query.page),10)||1));
  const pageHref=(n:number)=>{const p=new URLSearchParams();if(q)p.set('q',q);if(category)p.set('category',category);if(order==='oldest')p.set('order',order);if(n>1)p.set('page',String(n));return pathFor(l,'news')+(p.size?'?'+p.toString():'');};
  return <><EditorialHero locale={l} variant="compact" wave title={title} intro={tr(l,'أخبار ورؤى في الحراسات الأمنية والتقنيات المساندة.','News and insights on guarding and supporting security technologies.')} items={[{title,path:'news'}]}/>
    <section className="section section-tight light media-body"><div className="shell">
      {feature&&<Link className="news-feature" data-reveal href={pathFor(l,'news/'+feature.slug)}><div className="card-image">{feature.image&&<Image src={feature.image} alt={feature.title} fill sizes="(max-width: 650px) 100vw, 48vw"/>}</div><div className="card-copy"><h2>{feature.title}</h2><p className="card-summary">{feature.summary}</p><span className="card-action">{tr(l,'اقرأ الموضوع','Read the story')} <Forward size={19}/></span></div></Link>}
      {all.length>0&&<h2 className="sr-only">{tr(l,'قائمة المواضيع والأخبار','Articles and news list')}</h2>}
      {all.length?<div className={'cards news-results '+(all.length===1?'news-results-single':all.length===2?'two':'')}>{all.slice((page-1)*6,page*6).map(x=><Card key={x.slug} entry={x} locale={l} kind="news"/>)}</div>:!feature&&<p className="empty-state">{tr(l,'ما لقينا نتائج. جرّب كلمة ثانية أو غيّر التصنيف.','No results. Try a different keyword or category.')}</p>}
      {pages>1&&<nav aria-label={tr(l,'صفحات الأخبار','Article pages')} className="pagination">{Array.from({length:pages},(_,i)=>i+1).filter(i=>i===1||i===pages||Math.abs(i-page)<3).map(i=><Link key={i} href={pageHref(i)} aria-current={i===page?'page':undefined}>{i}</Link>)}</nav>}
    </div></section><Callout locale={l}/></>;
}
