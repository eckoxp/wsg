import {notFound} from 'next/navigation';
import {content,localeOf,tr} from '@/lib/catalog';
import {listEntries} from '@/lib/public-data';
import {seo} from '@/lib/seo';
import {Card,Callout,EditorialHero,ServiceIndex} from '@/components/editorial';
type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){
  const l=localeOf((await params).locale);if(!l)return {};
  return seo(l,'services',tr(l,'الخدمات والحلول الأمنية','Security services & solutions'),content.company.tagline[l]);
}
export default async function Services({params}:Props){
  const l=localeOf((await params).locale);if(!l)notFound();
  const entries=await listEntries(l,'services');
  const title=tr(l,'الخدمات والحلول الأمنية','Security services & solutions');
  const portfolio=entries.filter(e=>e.catalog&&e.image).slice(0,3);
  const indexed=entries.filter(e=>!portfolio.some(p=>p.slug===e.slug));
  return <>
    <EditorialHero locale={l} variant="compact" wave title={title}
      intro={tr(l,'الحراسات الأمنية والخدمات المساندة والتقنيات التي تدعم حماية المنشآت والأصول.','Protective guarding, support services and technology for facilities and assets.')}
      items={[{title,path:'services'}]}/>
    <section className="section section-tight"><div className="shell">
      <div className="section-head"><div><h2>{tr(l,'الحلول التي نقدمها.','Explore our capabilities.')}</h2></div></div>
      {portfolio.length>0&&<div className="cards services-cards featured-services">{portfolio.map((entry,index)=><Card key={entry.slug} entry={entry} index={index} locale={l} kind="services"/>)}</div>}
      {indexed.length>0&&<div className="directory-block"><div className="directory-head"><h3>{tr(l,'الحراسات والخدمات المساندة','Guarding & support services')}</h3><span dir="ltr" className="directory-count" aria-hidden="true">{String(indexed.length).padStart(2,'0')}</span></div><ServiceIndex entries={indexed} locale={l} offset={portfolio.length}/></div>}
      {!entries.length&&<p className="empty-state">{tr(l,'لا توجد خدمات معروضة حالياً.','No services are currently listed.')}</p>}
    </div></section><Callout locale={l}/>
  </>;
}
