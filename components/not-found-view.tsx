import Link from 'next/link';
import {content,pathFor,tr,type Locale} from '@/lib/catalog';
export function NotFoundView({locale:l}:{locale:Locale}){
  return <section id="top" className="notfound-layout"><div className="shell"><h1>{tr(l,'الصفحة غير موجودة','Page not found')}</h1><p>{tr(l,'يمكنك العودة للرئيسية أو استكشاف خدمات حراسات الوطن.','Return to the homepage or explore Alwatan Guards services.')}</p><div className="notfound-actions"><Link className="button primary" href={pathFor(l)}>{tr(l,'العودة للرئيسية','Back to home')}</Link><Link className="button hero-outline" href={pathFor(l,'services')}>{tr(l,'خدماتنا','Our services')}</Link></div><span className="notfound-mark" aria-hidden="true" dir="ltr">{content.company.name.en}</span></div></section>;
}
