import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {managedRedirect} from '@/lib/legacy';
import {notFound} from 'next/navigation';
import {localeOf,pathFor,tr} from '@/lib/catalog';
import {pageData} from '@/lib/public-data';
import {seo} from '@/lib/seo';
import {editorialSections} from '@/lib/editorial-sections';
import {CompanyAboutText} from '@/components/company-about';
import {AboutTopicIcon} from '@/components/about-topic-icon';
import {BodyText,Callout,Crumbs,EditorialHero,Forward} from '@/components/editorial';
type Props={params:Promise<{locale:string;page:string}>};

export async function generateMetadata({params}:Props){
  const {locale,page}=await params;const l=localeOf(locale);if(!l)return {};
  const doc=await pageData(l,page);
  return doc?{...await seo(l,page,doc.seoTitle||doc.title,doc.seoDescription||doc.intro,doc.image),...(page==='privacy'?{robots:{index:false,follow:true}}:{})}:{};
}
export default async function Page({params}:Props){
  const {locale,page}=await params;const l=localeOf(locale);if(!l)notFound();
  const doc=await pageData(l,page);
  if(!doc){await managedRedirect('/'+l+'/'+page);notFound();}
  const {intro,items}=editorialSections(doc.body,doc.sections,l);
  const about=page==='about',privacy=page==='privacy';
  if(about){
    const contact=tr(l,'تواصل مع الفريق','Contact our team');
    const images=['/source/wsg-advanced-surveillance-poster.webp','/source/wsg-digital-security-poster.webp','/source/advanced-surveillance.webp','/source/wsg-technologies-still.webp'];
    const rows=Array.from({length:Math.ceil(items.length/4)},(_,index)=>items.slice(index*4,index*4+4));
    return <div className="cy-company-page">
      <section id="top" className="cy-company-banner" aria-labelledby="company-about-title">
        <Image src={doc.image||'/source/hero.webp'} alt="" fill priority sizes="100vw"/>
        <div className="cy-company-banner-copy"><h1 id="company-about-title">{doc.title}</h1>
          <Crumbs locale={l} items={[{title:doc.title,path:page}]}/>
        </div>
      </section>
      <section className="cy-section" aria-labelledby="cy-company-intro">
        <div className="cy-shell cy-split cy-company-intro">
          <div className="cy-company-mosaic" aria-hidden="true">
            <div className="cy-photo cy-company-mosaic-main"><Image src="/source/wsg-technologies-still.webp" alt="" fill sizes="(max-width:760px) 52vw, 28vw"/></div>
            <div className="cy-photo cy-company-mosaic-small"><Image src="/source/wsg-guard-team.webp" alt="" fill sizes="(max-width:760px) 34vw, 15vw"/></div>
          </div>
          <div className="cy-about-copy">
            <span className="cy-eyebrow">{doc.title}</span>
            <h2 id="cy-company-intro">{doc.heading||doc.title}</h2>
            {doc.intro&&<p>{doc.intro}</p>}
            {intro&&<BodyText text={intro} html/>}
            <Link className="cy-pill" href={pathFor(l,'contact')}>{contact}<span><ArrowUpRight size={18}/></span></Link>
          </div>
        </div>
      </section>
      {items.length>0&&<section className="cy-section cy-services cy-company-topics" aria-labelledby="cy-company-topics-title">
        <header className="cy-shell cy-center"><span className="cy-eyebrow">{doc.title}</span>
          <h2 id="cy-company-topics-title">{tr(l,'قيمنا والتزاماتنا','Our values and commitments')}</h2>
        </header>
        {rows.map((row,rowIndex)=><div className="cy-service-rail" key={rowIndex}>
          {row.map((item,position)=>{const i=rowIndex*4+position;return <details key={item.id} id={item.id} name={'cy-company-topics-'+rowIndex} open={position===0}>
            <summary><span className="cy-card-n" dir="ltr">{String(i+1).padStart(2,'0')}</span><h3><AboutTopicIcon title={item.title}/>{item.title}</h3></summary>
            <div className="cy-service-panel">
              <div><CompanyAboutText item={item}/></div>
              <div className="cy-photo"><Image src={images[i%images.length]} alt="" fill sizes="(max-width:820px) 45vw, 22vw"/></div>
            </div>
          </details>;})}
        </div>)}
      </section>}
      <section className="cy-section cy-company-reach"><div className="cy-shell cy-center">
        <span className="cy-eyebrow">{tr(l,'تواصل معنا','Contact us')}</span>
        <h2>{tr(l,'لنبدأ الحديث عن احتياجاتك الأمنية.','Let’s talk about your security needs.')}</h2>
        <Link className="cy-pill" href={pathFor(l,'contact')}>{contact}<span><ArrowUpRight size={18}/></span></Link>
      </div></section>
    </div>;
  }
  return <>
    <EditorialHero locale={l} variant="compact" title={doc.title} intro={privacy?undefined:doc.intro}
      image={doc.image} items={[{title:doc.title,path:page}]}/>
    {privacy?
      <section className="section section-tight policy-body"><div className="shell"><article className="policy-note">
        {doc.intro&&<BodyText text={doc.intro}/>}
        {intro&&<BodyText text={intro} html/>}{items.map(s=><section className="page-section" id={s.id} key={s.id}><h2>{s.title}</h2><BodyText text={s.body} html={s.html}/></section>)}
      </article></div></section>:
    <section className="section section-tight light"><div className="shell read-layout about-layout">
      <aside className="read-rail about-rail" aria-label={tr(l,'في هذه الصفحة','On this page')}>
        {items.length>0&&<nav aria-label={tr(l,'أقسام الصفحة','Page sections')}><ol>
          {items.map((s,i)=><li key={s.id}><a href={'#'+s.id}><span className="about-rail-marker"><small dir="ltr">{String(i+1).padStart(2,'0')}</small></span><span>{s.title}</span><Forward size={15}/></a></li>)}
        </ol></nav>}
      </aside>
      <article className="about-copy-stream">{intro&&<BodyText text={intro} html/>}{items.map((s,i)=><section key={s.id} data-reveal
        className={'page-section chapter'+(s.id==='responsibility'?' impact-chapter':'')} id={s.id}>
        <span className="chapter-number" aria-hidden="true" dir="ltr">{String(i+1).padStart(2,'0')}</span><div><h2><span>{s.title}</span></h2><BodyText text={s.body} html={s.html}/></div>
      </section>)}</article>
    </div></section>}
    {!privacy&&<Callout locale={l}/>}
  </>;
}
