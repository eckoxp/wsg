import Image from 'next/image';
import Link from 'next/link';
import {CalendarDays,Newspaper,ShieldCheck} from 'lucide-react';
import {content,pathFor,siteOrigin,tr,type Locale} from '@/lib/catalog';
import {JsonLd} from '@/lib/seo';
import type {Entry} from '@/lib/public-data';
import {BodyText,Callout,Card,Crumbs,EditorialHero,Forward,ServiceIndex} from './editorial';
import {Share} from './share';
export function Detail({locale:l,entry,related,kind,preview=false}:{locale:Locale;entry:Entry;related:Entry[];kind:'services'|'news';preview?:boolean}){
  const isNews=kind==='news';
  const label=isNews?tr(l,'المواضيع والأخبار','Media centre'):tr(l,'الخدمات والحلول','Services & solutions');
  const c=content.company;
  const path=kind+'/'+entry.slug;
  const cover=entry.image||entry.gallery[0]||entry.socialImage;
  const date=entry.date;
  const publication=date?<time dateTime={date}>{new Intl.DateTimeFormat(l==='ar'?'ar-SA-u-ca-gregory':'en',{dateStyle:'long',timeZone:'UTC'}).format(new Date(date))}</time>:null;
  return <>
    {!preview&&<JsonLd data={{'@context':'https://schema.org','@type':isNews?'Article':'Service',...(isNews?{headline:entry.title,...(entry.date?{datePublished:entry.date}:{}),publisher:{'@type':'Organization',name:c.name[l]}}:{name:entry.title,provider:{'@type':'Organization',name:c.name[l]}}),description:entry.summary,url:siteOrigin()+pathFor(l,path),image:entry.image?new URL(entry.image,siteOrigin()).href:undefined,inLanguage:l}}/>}
    {!isNews&&<EditorialHero locale={l} variant="compact" title={entry.title} intro={entry.summary}
      items={[{title:label,path:kind},{title:entry.title,path}]}/>}
    <section className={'section section-tight detail-body '+(isNews?'news-article-detail':'service-article-detail')}>
      {isNews&&<div className="shell news-article-crumbs"><Crumbs locale={l} items={[{title:label,path:kind},{title:entry.title,path}]}/></div>}
      <div className="shell read-layout">
      <aside className={'read-rail '+(isNews?'news-detail-rail':'service-detail-rail')} aria-label={isNews?tr(l,'معلومات الخبر','Article information'):tr(l,'معلومات الخدمة','Service information')}>
        <div className="news-detail-cover">
          {cover?<Image src={cover} alt={isNews?'':entry.title} fill sizes="(max-width: 899px) 90vw, 28vw"/>:
            isNews?<Newspaper aria-hidden="true" size={34}/>:<ShieldCheck aria-hidden="true" size={42}/>}
        </div>
        <div className="news-detail-info">
          {isNews?<><p className="news-detail-category">{preview?tr(l,'معاينة خاصة','Private preview'):entry.categoryName||label}</p>
            <h1>{entry.title}</h1>
            <div className="news-detail-date"><CalendarDays size={16} aria-hidden="true"/><span>{tr(l,'تاريخ النشر','Published')}: {publication??tr(l,'غير مذكور','Not listed')}</span></div>
            {entry.summary&&<p className="news-detail-summary">{entry.summary}</p>}
            {!preview&&<div className="news-detail-actions"><Share locale={l}/></div>}</>:
            <Link className="button primary contact-jump" href={pathFor(l,'contact')+'?service='+encodeURIComponent(entry.slug)}>
              {tr(l,'اطلب الخدمة','Request this service')} <Forward size={18}/>
            </Link>}
        </div>
      </aside>
      <article>{!isNews&&publication&&<p className="detail-date"><CalendarDays size={17} aria-hidden="true"/> {publication}</p>}<div className="detail-prose"><BodyText text={entry.body||entry.summary} html={entry.html&&Boolean(entry.body)}/></div>{entry.gallery.length>0&&<div className="gallery">{entry.gallery.map((image,i)=><figure key={image+i}><Image src={image} alt={entry.title+' '+(i+1)} fill sizes="(max-width: 700px) 100vw, 33vw"/></figure>)}</div>}</article>
    </div></section>
    {related.length>0&&<section className="section section-tight light related-detail"><div className="shell"><div className="section-head"><div><h2>{isNews?tr(l,'اقرأ أيضًا','Related stories'):tr(l,'باقي الخدمات','Other services')}</h2></div></div>{isNews?<div className={'cards '+(related.length===1?'news-results-single':'two')}>{related.slice(0,2).map(x=><Card key={x.slug} entry={x} locale={l} kind={kind}/>)}</div>:<ServiceIndex entries={related} locale={l}/>}</div></section>}
    <Callout locale={l}/>
  </>;
}
