import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowRight,ArrowUpRight,ShieldCheck} from 'lucide-react';
import {localeOf,pathFor,tr} from '@/lib/catalog';
import {getCompany} from '@/lib/company';
import {listEntries,pageData} from '@/lib/public-data';
import {editorialSections,isCompanyValue,isCompanyObjective} from '@/lib/editorial-sections';
import {JsonLd,organization,seo} from '@/lib/seo';
import {BodyText} from '@/components/editorial';
import {CyverixHero} from '@/components/cyverix-hero';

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
  const priorities=['digital-security','advanced-surveillance','k9'];
  const serviceCards=priorities.flatMap(id=>{const entry=services.find(s=>s.slug===id||s.alternateSlug===id);return entry?[{entry,id}]:[];});
  const tabs=serviceCards.filter(({id})=>id!=='k9').map(({entry,id})=>({id,title:entry.title,summary:entry.summary,image:entry.image,href:pathFor(l,'services/'+entry.slug)}));
  const biometric=news.find(n=>n.slug==='biometric-security'||n.alternateSlug==='biometric-security');
  if(biometric)tabs.push({id:'biometric',title:tx('أنظمة البصمة','Biometric systems'),summary:biometric.summary,image:biometric.image,href:pathFor(l,'news/'+biometric.slug)});
  const displayNews=news.slice(0,3);
  return <div className="cy-home">
    <JsonLd data={organization(l,c)}/>
    <a className="cy-floating-whatsapp" href="https://wa.me/0559777222" target="_blank" rel="noopener noreferrer"
      aria-label={tx('تواصل عبر واتساب','Chat on WhatsApp')}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.03 2a9.94 9.94 0 0 0-8.6 14.91L2 22l5.23-1.37A9.98 9.98 0 1 0 12.03 2Zm0 18.23a8.25 8.25 0 0 1-4.21-1.16l-.31-.18-3.11.82.83-3.03-.2-.32a8.3 8.3 0 1 1 7 3.87ZM16.58 14c-.25-.12-1.48-.73-1.71-.81-.23-.09-.4-.13-.57.12-.16.25-.64.81-.79.98-.14.16-.29.18-.54.06-.25-.13-1.05-.39-1.99-1.23-.73-.65-1.23-1.46-1.37-1.71-.15-.25-.02-.39.11-.51.11-.12.25-.29.38-.44.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43l-.48-.01c-.17 0-.44.06-.67.31-.23.25-.87.86-.87 2.08s.89 2.41 1.02 2.58c.12.17 1.76 2.69 4.27 3.77.59.26 1.05.41 1.42.53.6.19 1.14.16 1.58.1.48-.08 1.47-.61 1.68-1.19.21-.58.21-1.08.15-1.18-.07-.11-.23-.17-.48-.3Z"/></svg>
    </a>
    <CyverixHero locale={l} intro={c.description?.[l]||c.tagline[l]}/>
    <section id="company" className="cy-section cy-about" aria-labelledby="cy-company-heading">
      <div className="cy-shell cy-split">
        <div className="cy-about-art">
          <div className="cy-photo cy-about-primary"><Image src="/source/hero.webp" alt="" fill sizes="(max-width:760px) 90vw, 48vw"/></div>
          <div className="cy-photo cy-about-secondary"><Image src="/source/wsg-advanced-surveillance-poster.webp" alt="" fill sizes="(max-width:760px) 40vw, 20vw"/></div>
          <Link className="cy-round" href={pathFor(l,'contact')} aria-label={tx('تواصل معنا','Contact us')}><ArrowUpRight size={28}/></Link>
        </div>
        <div className="cy-about-copy">
          <span className="cy-eyebrow">{tx('عن الشركة','About us')}</span>
          <h2 id="cy-company-heading">{about?.heading||c.tagline[l]}</h2>
          <p>{about?.intro||c.description?.[l]||c.tagline[l]}</p>
          <Link className="cy-pill" href={pathFor(l,'about')}>{tx('المزيد عن الشركة','More about the company')}<span><ArrowUpRight size={18}/></span></Link>
        </div>
      </div>
    </section>
    {serviceCards.length>0&&<section className="cy-section cy-services" aria-labelledby="cy-services-heading">
      <header className="cy-shell cy-center">
        <span className="cy-eyebrow">{tx('خدماتنا','Our services')}</span>
        <h2 id="cy-services-heading">{tx('حلول أمنية لاحتياجات حقيقية.','Security solutions for real needs.')}</h2>
        <p>{tx('الأمن الرقمي وتقنيات المراقبة ووحدات K9، لحماية المنشآت والأفراد والأصول.','Digital security, surveillance technology and K9 services for protecting facilities, people and assets.')}</p>
      </header>
      <div className="cy-service-rail">
        {serviceCards.map(({entry,id},i)=><details key={id} name="cy-home-services" open={i===0}>
          <summary><span className="cy-card-n" dir="ltr">{String(i+1).padStart(2,'0')}</span><h3>{entry.title}</h3></summary>
          <div className="cy-service-panel">
            <div><p>{entry.summary}</p><Link className="cy-round" href={pathFor(l,'services/'+entry.slug)} aria-label={entry.title}><ArrowUpRight size={22}/></Link></div>
            {entry.image&&<div className="cy-photo"><Image src={entry.image} alt="" fill sizes="(max-width:760px) 90vw, 25vw"/></div>}
          </div>
        </details>)}
      </div>
      <div className="cy-center"><Link className="cy-pill" href={pathFor(l,'services')}>{tx('للمزيد','Learn more')}<span><ArrowUpRight size={18}/></span></Link></div>
    </section>}
    {values.length>0&&<section className="cy-section cy-values" aria-labelledby="cy-values-heading">
      <div className="cy-shell cy-split">
        <div>
          <span className="cy-eyebrow">{tx('عن الشركة','About us')}</span>
          <h2 id="cy-values-heading">{tx('الرؤية والرسالة والأهداف والمسؤولية الاجتماعية','Vision, mission, objectives and social responsibility')}</h2>
          <div className="cy-value-stack">{values.map((item,i)=><details key={item.id} name="cy-company-values" open={i===0}>
            <summary><h3>{item.title}</h3><span aria-hidden="true">+</span></summary>
            {isCompanyObjective(item.title)&&!item.html?<ol>{item.body.split(/\n+/).filter(Boolean).map(row=><li key={row}>{row}</li>)}</ol>:<BodyText text={item.body} html={item.html}/>}
          </details>)}</div>
        </div>
        <div className="cy-photo cy-values-photo"><Image src="/source/wsg-technologies-still.webp" alt="" fill sizes="(max-width:760px) 90vw, 46vw"/></div>
      </div>
    </section>}
    {tabs.length>0&&<section id="technologies" className="cy-section cy-tech" aria-labelledby="cy-tech-heading">
      <div className="cy-shell">
        <div className="cy-center"><span className="cy-eyebrow">{tx('التقنيات','Technology')}</span>
        <h2 id="cy-tech-heading">{tx('تقنيات تدعم الحماية.','Technology that supports protection.')}</h2>
        <p>{tx('نعتمد على التقنيات والأنظمة الذكية لرفع كفاءة العمليات الأمنية وتقديم حلول أكثر أماناً وفعالية.','We use smart systems and technology to improve security operations and deliver safer, more effective solutions.')}</p></div>
        <div className="cy-card-grid">{tabs.map((item)=><Link className="cy-tech-card" key={item.id} href={item.href}>
          {item.image?<div className="cy-photo"><Image src={item.image} alt="" fill sizes="(max-width:760px) 90vw, 32vw"/></div>:<div className="cy-photo cy-photo-fallback"><ShieldCheck size={44}/></div>}
          <div className="cy-tech-copy"><h3>{item.title}</h3><p>{item.summary}</p><ArrowUpRight size={21} aria-hidden="true"/></div>
        </Link>)}</div>
      </div>
    </section>}
    {displayNews.length>0&&<section className="cy-section cy-news" aria-labelledby="cy-news-heading">
      <div className="cy-shell">
        <header className="cy-center"><span className="cy-eyebrow">{tx('الأخبار','News')}</span><h2 id="cy-news-heading">{tx('أخبار ورؤى أمنية.','News & security insights.')}</h2></header>
        <div className="cy-card-grid">{displayNews.map(entry=><Link key={entry.slug} className="cy-news-card" href={pathFor(l,'news/'+entry.slug)}>
          <div className="cy-photo">{entry.image&&<Image src={entry.image} alt="" fill sizes="(max-width:760px) 90vw, 32vw"/>}</div>
          <div className="cy-news-copy">{entry.date&&<time dateTime={entry.date}>{new Intl.DateTimeFormat(l==='ar'?'ar-SA-u-ca-gregory':'en',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(entry.date))}</time>}<h3>{entry.title}</h3><p>{entry.summary}</p><ArrowRight className="arrow-forward" size={20} aria-hidden="true"/></div>
        </Link>)}</div>
        <div className="cy-center"><Link className="cy-pill" href={pathFor(l,'news')}>{tx('للمزيد','Learn more')}<span><ArrowUpRight size={18}/></span></Link></div>
      </div>
    </section>}
  </div>;
}
