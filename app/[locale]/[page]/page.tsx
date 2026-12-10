import {managedRedirect} from '@/lib/legacy';
import {notFound} from 'next/navigation';
import {localeOf,tr} from '@/lib/catalog';
import {pageData} from '@/lib/public-data';
import {seo} from '@/lib/seo';
import {editorialSections,isCompanyValue} from '@/lib/editorial-sections';
import {CompanyOverview} from '@/components/company-about';
import {AboutTopicIcon} from '@/components/about-topic-icon';
import {HeroWaveField} from '@/components/hero-wave-field';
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
  const values=about?items.filter(isCompanyValue):[];
  const chapters=about?items.filter(x=>!isCompanyValue(x)):items;
  return <>
    {about?<div className="about-wave-panel">
      <HeroWaveField/>
      <div className="shell about-page-crumbs"><Crumbs locale={l} items={[{title:doc.title,path:page}]}/></div>
      <CompanyOverview locale={l} heading={doc.heading||doc.title} intro={doc.intro} items={values}/>
    </div>:
      <EditorialHero locale={l} variant="compact" title={doc.title} intro={privacy?undefined:doc.intro}
        image={doc.image} items={[{title:doc.title,path:page}]}/>}
    {privacy?
      <section className="section section-tight policy-body"><div className="shell"><article className="policy-note">
        {doc.intro&&<BodyText text={doc.intro}/>}
        {intro&&<BodyText text={intro} html/>}{items.map(s=><section className="page-section" id={s.id} key={s.id}><h2>{s.title}</h2><BodyText text={s.body} html={s.html}/></section>)}
      </article></div></section>:
    <section className="section section-tight light"><div className="shell read-layout about-layout">
      <aside className="read-rail about-rail" aria-label={tr(l,'في هذه الصفحة','On this page')}>
        {items.length>0&&<nav aria-label={tr(l,'أقسام الصفحة','Page sections')}><ol>
          {items.map((s,i)=><li key={s.id}><a href={'#'+s.id}><span className="about-rail-marker">{about&&<AboutTopicIcon title={s.title}/>}<small dir="ltr">{String(i+1).padStart(2,'0')}</small></span><span>{s.title}</span><Forward size={15}/></a></li>)}
        </ol></nav>}
      </aside>
      <article className="about-copy-stream">{intro&&<BodyText text={intro} html/>}{chapters.map((s,i)=><section key={s.id} data-reveal
        className={'page-section chapter'+(s.id==='responsibility'?' impact-chapter':'')} id={s.id}>
        <span className="chapter-number" aria-hidden="true" dir="ltr">{String(about?items.findIndex(x=>x.id===s.id)+1:i+1).padStart(2,'0')}</span><div><h2 className={about?"about-topic-heading":undefined}>{about&&<AboutTopicIcon title={s.title}/>}<span>{s.title}</span></h2><BodyText text={s.body} html={s.html}/></div>
      </section>)}</article>
    </div></section>}
    {!privacy&&<Callout locale={l}/>}
  </>;
}
