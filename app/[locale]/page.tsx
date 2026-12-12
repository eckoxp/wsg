import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowRight,Cctv,HeartHandshake,PawPrint,ShieldCheck,Target,Eye,Flag} from 'lucide-react';
import {localeOf,pathFor,tr} from '@/lib/catalog';
import {getCompany} from '@/lib/company';
import {listEntries,pageData} from '@/lib/public-data';
import {editorialSections,isCompanyValue,isCompanyObjective} from '@/lib/editorial-sections';
import {JsonLd,organization,seo} from '@/lib/seo';
import {BodyText} from '@/components/editorial';
import {LandingHero} from '@/components/landing-hero';
import {FinbillTechnology} from '@/components/finbill-tech';
import {SincraServiceCards} from '@/components/sincra-service-cards';
import './finbill-home.css';
import './sincra-services.css';

type Props={params:Promise<{locale:string}>};
export async function generateMetadata({params}:Props){
  const l=localeOf((await params).locale);if(!l)return {};
  const c=await getCompany();return seo(l,'',c.name[l]+' | '+c.tagline[l],c.description?.[l]||c.tagline[l]);
}
export default async function Home({params}:Props){
  const l=localeOf((await params).locale);if(!l)notFound();
  const tx=(ar:string,en:string)=>tr(l,ar,en);
  const [about,services,news,c]=await Promise.all([pageData(l,'about'),listEntries(l,'services'),listEntries(l,'news'),getCompany()]);
  const values=editorialSections(about?.body||'',about?.sections||[],l).items.filter(isCompanyValue);
  const priorities=[{id:'digital-security',Icon:ShieldCheck},{id:'advanced-surveillance',Icon:Cctv},{id:'k9',Icon:PawPrint}];
  const serviceCards=priorities.flatMap(({id,Icon})=>{const entry=services.find(s=>s.slug===id||s.alternateSlug===id);return entry?[{entry,Icon,id}]:[];});
  const tabs=serviceCards.filter(({id})=>id!=='k9').map(({entry,id})=>({id,title:entry.title,summary:entry.summary,image:entry.image,href:pathFor(l,'services/'+entry.slug)}));
  const biometric=news.find(n=>n.slug==='biometric-security'||n.alternateSlug==='biometric-security');
  if(biometric)tabs.push({id:'biometric',title:tx('أنظمة البصمة','Biometric systems'),summary:biometric.summary,image:biometric.image,href:pathFor(l,'news/'+biometric.slug)});
  const icons=[Eye,Flag,Target,HeartHandshake];
  const displayNews=news.slice(0,3);
  return <div className="wsg-landing fin-home">
    <JsonLd data={organization(l,c)}/>
    <a className="fin-floating-whatsapp" href="https://wa.me/0559777222" target="_blank" rel="noopener noreferrer"
      aria-label={tx('تواصل عبر واتساب','Chat on WhatsApp')}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.03 2a9.94 9.94 0 0 0-8.6 14.91L2 22l5.23-1.37A9.98 9.98 0 1 0 12.03 2Zm0 18.23a8.25 8.25 0 0 1-4.21-1.16l-.31-.18-3.11.82.83-3.03-.2-.32a8.3 8.3 0 1 1 7 3.87ZM16.58 14c-.25-.12-1.48-.73-1.71-.81-.23-.09-.4-.13-.57.12-.16.25-.64.81-.79.98-.14.16-.29.18-.54.06-.25-.13-1.05-.39-1.99-1.23-.73-.65-1.23-1.46-1.37-1.71-.15-.25-.02-.39.11-.51.11-.12.25-.29.38-.44.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43l-.48-.01c-.17 0-.44.06-.67.31-.23.25-.87.86-.87 2.08s.89 2.41 1.02 2.58c.12.17 1.76 2.69 4.27 3.77.59.26 1.05.41 1.42.53.6.19 1.14.16 1.58.1.48-.08 1.47-.61 1.68-1.19.21-.58.21-1.08.15-1.18-.07-.11-.23-.17-.48-.3Z"/></svg>
    </a>
    <div className="fin-hero-about-stack">
    <LandingHero locale={l} intro={c.description?.[l]||c.tagline[l]}/>
    <section id="company" className="fin-section fin-about" aria-labelledby="fin-company-heading">
      <div className="fin-about-pattern" aria-hidden="true"><div className="fin-about-pattern-anchor"/></div>
      <div className="fin-shell fin-about-grid">
        <div className="fin-about-copy">
          <h2 id="fin-company-heading">{about?.heading||c.tagline[l]}</h2>
          <p className="fin-body">{about?.intro||c.description?.[l]||c.tagline[l]}</p>
          <Link className="button fin-gold" href={pathFor(l,'about')}>{tx('المزيد عن الشركة','More about the company')}<ArrowRight className="arrow-forward" size={17}/></Link>
        </div>
        {values.length>0&&<div className="fin-values-grid fin-about-values" aria-label={tx('الرؤية والرسالة والأهداف والمسؤولية الاجتماعية','Vision, mission, objectives and social responsibility')}>
          {values.map((item,i)=>{const Icon=icons[i%icons.length];return <article key={item.id} className="fin-value-card landing-value">
            <div className="fin-value-art" aria-hidden="true">
              <span className="fin-value-orbits"/><span className="fin-value-emblem"><Icon strokeWidth={1.45}/></span>
            </div>
            <div className="fin-value-copy"><h3>{item.title}</h3>
              {isCompanyObjective(item.title)&&!item.html?<ol>{item.body.split(/\n+/).filter(Boolean).map(row=><li key={row}>{row}</li>)}</ol>:<BodyText text={item.body} html={item.html}/>}
            </div>
          </article>;})}
        </div>}
      </div>
    </section>
    </div>
    <div className="tech-section-sequence">
    {serviceCards.length>0&&<section className="fin-section fin-services services-band landing-services" aria-labelledby="fin-services-heading">
      <div className="fin-shell">
        <header className="sincra-services-head" data-reveal>
          <div><h2 id="fin-services-heading">{tx('حلول أمنية لاحتياجات حقيقية.','Security solutions for real needs.')}</h2></div>
          <p>{tx('الأمن الرقمي وتقنيات المراقبة ووحدات K9، لحماية المنشآت والأفراد والأصول.','Digital security, surveillance technology and K9 services for protecting facilities, people and assets.')}</p>
        </header>
        <SincraServiceCards locale={l} services={serviceCards.map(({entry,id})=>({id,title:entry.title,summary:entry.summary,image:entry.image,href:pathFor(l,'services/'+entry.slug)}))}/>
        <Link className="button fin-secondary fin-all-link" href={pathFor(l,'services')}>{tx('للمزيد','Learn more')}<ArrowRight className="arrow-forward" size={17}/></Link>
      </div>
    </section>}
    {tabs.length>0&&<section id="technologies" className="fin-section fin-technology technology margin-technology" aria-labelledby="fin-tech-heading" aria-describedby="fin-tech-intro">
      <FinbillTechnology locale={l} items={tabs}
        heading={tx('تقنيات تدعم الحماية.','Technology that supports protection.')}
        intro={tx('نعتمد على التقنيات والأنظمة الذكية لرفع كفاءة العمليات الأمنية وتقديم حلول أكثر أماناً وفعالية.','We use smart systems and technology to improve security operations and deliver safer, more effective solutions.')}/>
    </section>}
    </div>
    {displayNews.length>0&&<section className="fin-section fin-news landing-news" aria-labelledby="fin-news-heading">
      <div className="fin-shell">
        <header className="fin-section-head" data-reveal><h2 id="fin-news-heading">{tx('أخبار ورؤى أمنية.','News & security insights.')}</h2></header>
        <div className="fin-news-grid">{displayNews.map(entry=><Link key={entry.slug} className="fin-news-card landing-card news-card" href={pathFor(l,'news/'+entry.slug)} data-reveal>
          <div className="fin-news-img">{entry.image&&<Image src={entry.image} alt="" fill sizes="(max-width: 700px) 95vw, 47vw"/>}</div>
          <div className="fin-news-copy"><h3>{entry.title}</h3><p>{entry.summary}</p>
            {entry.date&&<time dateTime={entry.date}>{new Intl.DateTimeFormat(l==='ar'?'ar-SA-u-ca-gregory':'en',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(entry.date))}</time>}
          </div>
        </Link>)}</div>
        <Link className="button fin-secondary fin-all-link" href={pathFor(l,'news')}>{tx('للمزيد','Learn more')}<ArrowRight className="arrow-forward" size={17}/></Link>
      </div>
    </section>}

  </div>;
}
