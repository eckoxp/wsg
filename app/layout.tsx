import type {Metadata} from 'next';
import {headers} from 'next/headers';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource-variable/manrope';
import './globals.css';
import {content,siteOrigin} from '@/lib/catalog';

export const metadata:Metadata={metadataBase:new URL(siteOrigin()),icons:{icon:content.company.favicon||content.company.logo}};
export default async function RootLayout({children}:{children:React.ReactNode}){
  const lang=(await headers()).get('x-wsg-lang')==='en'?'en':'ar';
  return <html lang={lang} dir={lang==='ar'?'rtl':'ltr'} data-local-typeface={process.env.NODE_ENV==='development'?'thmanyah':undefined} suppressHydrationWarning>
    <body>{children}</body>
  </html>;
}
