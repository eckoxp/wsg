import {notFound} from 'next/navigation';
import {Mail,MapPin,MessageCircle,Phone} from 'lucide-react';
import {localeOf,phoneHref,tr,whatsappHref} from '@/lib/catalog';
import {getCompany} from '@/lib/company';
import {listEntries,pageData} from '@/lib/public-data';
import {seo} from '@/lib/seo';
import {ContactForm} from '@/components/contact-form';
import {EditorialHero} from '@/components/editorial';
type Props={params:Promise<{locale:string}>;searchParams:Promise<{service?:string}>};
export async function generateMetadata({params}:Props){
  const l=localeOf((await params).locale);if(!l)return {};
  return seo(l,'contact',tr(l,'اتصل بنا','Contact us'),tr(l,'تواصل مع فريق حراسات الوطن عبر الهاتف أو البريد أو نموذج الاستفسار.','Contact WSG by phone, email or enquiry form.'));
}
export default async function Contact({params,searchParams}:Props){
  const l=localeOf((await params).locale);if(!l)notFound();
  const [doc,services,q,c]=await Promise.all([pageData(l,'contact'),listEntries(l,'services'),searchParams,getCompany()]);
  const x=(ar:string,en:string)=>tr(l,ar,en);
  const title=doc?.title||x('اتصل بنا','Contact us');
  const address=c.address[l];
  return <><EditorialHero locale={l} variant="compact" title={title} intro={doc?.intro||x('عرّفنا على احتياجك الأمني لنتحدث عن الخدمة المناسبة.','Tell us about your security needs so we can discuss the right service.')} items={[{title,path:'contact'}]}/>
    <section className="section section-tight"><div className="shell contact-grid"><div className="contact-summary"><h2>{x('وسائل التواصل','Ways to reach us')}</h2><p className="contact-description">{x('موقع الشركة وكيف تتواصل معنا مباشرة.','Find our address and contact the team directly.')}</p><div className="contact-channels">
      <a href={phoneHref(c.phone)}><Phone size={21}/><span dir="ltr">{c.phone}</span></a>
      <a href={'mailto:'+c.email}><Mail size={21}/><span dir="ltr">{c.email}</span></a>
      <a href={whatsappHref(c)} target="_blank" rel="noopener noreferrer"><MessageCircle size={21}/>{x('راسلنا على واتساب','Message us on WhatsApp')}</a>
      <p className="contact-address"><MapPin size={21}/>{address}</p>
      </div></div><div className="contact-panel" id="enquiry"><div className="contact-panel-title"><h2>{x('أرسل لنا رسالة','Send us a message')}</h2><p className="contact-description">{x('أدخل اسمك ورقم جوالك، واكتب طلبك أو اقتراحك لنتواصل معك.','Enter your name and mobile number, then tell us how we can help.')}</p></div><ContactForm locale={l} services={services} initial={typeof q.service==='string'?q.service:undefined}/></div></div></section>
  </>;
}
