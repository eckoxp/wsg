import {notFound} from 'next/navigation';
import {NextIntlClientProvider} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {localeOf,tr} from '@/lib/catalog';
import {getCompany} from '@/lib/company';
import {Header} from '@/components/header';
import {Footer} from '@/components/footer';
import {Experience} from '@/components/experience';
import '@fontsource-variable/readex-pro';
import './finbill-interior.css';
import './cyverix-public.css';

export default async function Layout({params,children}:{params:Promise<{locale:string}>;children:React.ReactNode}){
  const l=localeOf((await params).locale);
  if(!l)notFound();
  setRequestLocale(l);
  const company=await getCompany();
  return <NextIntlClientProvider locale={l} messages={{}}><a className="skip" href="#main">{tr(l,'انتقل إلى المحتوى','Skip to content')}</a><div className="cy-public"><Header locale={l} company={company}/><main id="main" className="wsg-public-main">{children}</main><Footer locale={l}/><Experience/></div></NextIntlClientProvider>;
}
