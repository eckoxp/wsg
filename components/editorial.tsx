import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,ArrowRight,ChevronRight,Shield,Building2,ScanEye,UsersRound} from 'lucide-react';
import {pathFor,tr,type Locale} from '@/lib/catalog';
import type {Entry} from '@/lib/public-data';
import {breadcrumb,JsonLd} from '@/lib/seo';
import {HeroWaveField} from './hero-wave-field';

export function Crumbs({locale:l,items}:{locale:Locale;items:{title:string;path:string}[]}){
  return <><JsonLd data={breadcrumb(l,items)}/><nav aria-label={tr(l,'مسار الصفحة','Breadcrumb')} className="crumbs"><Link href={pathFor(l)}>{tr(l,'الرئيسية','Home')}</Link>{items.map((i,index)=><span key={i.path}><ChevronRight size={13}/>{index===items.length-1?<span aria-current="page">{i.title}</span>:<Link href={pathFor(l,i.path)}>{i.title}</Link>}</span>)}</nav></>;
}
export function EditorialHero({locale:l,title,intro,image,items,variant='cover',wave=false,children}:{locale:Locale;title:string;intro?:string;image?:string;items:{title:string;path:string}[];variant?:'cover'|'split'|'compact';wave?:boolean;children?:React.ReactNode}){
  const split=variant==='split'&&Boolean(image);
  return <section id="top" className={'editorial-hero editorial-'+variant+(image?' has-image':'')+(wave?' editorial-wave':'')}>
    {wave&&<HeroWaveField/>}
    {image&&!split&&<div className="editorial-image"><Image src={image} alt="" fill priority sizes="100vw"/></div>}
    <div className="shell editorial-in"><Crumbs locale={l} items={items}/>
      <div className="editorial-main">
        <div className="editorial-copy"><h1>{title}</h1>{intro&&<p className="editorial-lead">{intro}</p>}{children}</div>
        {split&&image&&<figure className="editorial-plate"><Image src={image} alt="" fill fetchPriority="high" loading="eager" sizes="(max-width: 700px) 100vw, 44vw"/><span aria-hidden="true" dir="ltr">WSG <i/></span></figure>}
      </div>
    </div>
  </section>;
}
export function Forward({size=18}:{size?:number}){return <ArrowRight className="arrow-forward" size={size} aria-hidden="true"/>;}
export function ServiceIndex({entries,locale:l,offset=0}:{entries:Entry[];locale:Locale;offset?:number}){
  return <ol className="service-index">{entries.map((entry,i)=>{
    const Icon=entry.slug.includes('facility')?Building2:entry.slug.includes('event')?UsersRound:entry.slug.includes('investigat')?ScanEye:Shield;
    return <li key={entry.slug} data-reveal><Link href={pathFor(l,'services/'+entry.slug)}>
      <span className="service-index-mark" aria-hidden="true"><Icon size={22} strokeWidth={1.5}/><small dir="ltr">{String(offset+i+1).padStart(2,'0')}</small></span>
      <span className="service-index-copy"><strong>{entry.title}</strong><span>{entry.summary}</span></span>
      <Forward size={20}/>
    </Link></li>;
  })}</ol>;
}
export function Callout({locale:l}:{locale:Locale}){
  return <section className="callout"><div className="shell callout-grid"><div><h2>{tr(l,'لنبدأ الحديث عن احتياجاتك الأمنية.','Let’s talk about your security needs.')}</h2></div><Link className="button primary" href={pathFor(l,'contact')}>{tr(l,'تواصل مع الفريق','Contact our team')} <ArrowUpRight size={20}/></Link></div></section>;
}
export function Card({entry,locale:l,kind,index=0}:{entry:Entry;locale:Locale;kind:'services'|'news';index?:number}){
  const Icon=entry.slug.includes('facility')?Building2:entry.slug.includes('event')?UsersRound:entry.slug.includes('investigat')?ScanEye:Shield;
  return <Link href={pathFor(l,kind+'/'+entry.slug)} className={kind==='services'?'service-card':'news-card'} data-reveal>
    <div className="card-image">
      {entry.image?<Image src={entry.image} alt={entry.title} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 48vw, 33vw"/>:<div className="graphic-placeholder" aria-hidden="true"><Icon size={54} strokeWidth={1.05}/></div>}
      {kind==='services'?<span className="card-number" dir="ltr">{String(index+1).padStart(2,'0')}</span>:null}
    </div>
    <div className="card-copy">{kind==='news'&&<p className="card-tag">{entry.categoryName}{entry.date&&<> <span>·</span> <time dateTime={entry.date}>{new Intl.DateTimeFormat(l==='ar'?'ar-SA-u-ca-gregory':'en',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(entry.date))}</time></>}</p>}<h3>{entry.title}</h3><p className="card-summary">{entry.summary}</p><span className="card-action">{tr(l,'اقرأ التفاصيل','Explore details')} <Forward size={17}/></span></div>
  </Link>;
}
export function BodyText({text,html=false}:{text:string;html?:boolean}){
  return html?<div className="prose" dangerouslySetInnerHTML={{__html:text}}/>:<div className="prose">{text.split(/\n+/).filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}</div>;
}
