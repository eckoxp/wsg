'use client';
import {useEffect,useState,useRef} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {usePathname} from 'next/navigation';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {ArrowUpRight,Menu,Phone,X} from 'lucide-react';
import {pathFor,publicWordmark,tr,type Locale} from '@/lib/catalog';
import './site-navigation.css';
export function Header({locale:l,company}:{locale:Locale;company:{name:{ar:string;en:string}}}){
  const pathname=usePathname(),reduced=useReducedMotion();
  const home=pathname===pathFor(l);
  const [open,setOpen]=useState(false),[solid,setSolid]=useState(false),[hidden,setHidden]=useState(false);
  const [pastHero,setPastHero]=useState(false),[overTech,setOverTech]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null),first=useRef<HTMLAnchorElement>(null),header=useRef<HTMLElement>(null);
  useEffect(()=>{
    let last=window.scrollY;
    const hero=document.querySelector<HTMLElement>('main :is(.fin-hero,.about-wave-panel,.editorial-wave)');
    const technology=home?document.querySelector<HTMLElement>('#technologies .tech-scroll-sticky'):null;
    const onScroll=()=>{
      const current=window.scrollY;
      const navHeight=header.current?.querySelector<HTMLElement>('.nav-shell')?.offsetHeight??72;
      if(technology){
        const frame=technology.getBoundingClientRect();
        setOverTech(frame.top<=navHeight*.42&&frame.bottom>=navHeight);
      }else setOverTech(false);
      setSolid(current>32);
      if(hero){
        const zone=hero.getBoundingClientRect();
        setPastHero(zone.top+zone.height*.69<=navHeight);
      }
      else setPastHero(false);
      if(Math.abs(current-last)>6){setHidden(current>220&&current>last);last=current;}
    };
    onScroll();
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onScroll,{passive:true});
    return()=>{window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onScroll);};
  },[pathname,home]);
  useEffect(()=>{
    if(!open)return;
    const outside=[document.querySelector<HTMLElement>('main#main'),document.querySelector<HTMLElement>('.site-footer')].filter((x):x is HTMLElement=>Boolean(x));
    const inert=outside.map(node=>node.inert);
    outside.forEach(node=>{node.inert=true;});
    const original=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const close=()=>{setOpen(false);toggle.current?.focus({preventScroll:true});};
    const desktop=window.matchMedia('(min-width: 821px)');
    const onResize=()=>{if(desktop.matches)setOpen(false);};
    const listener=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();close();return;}
      if(e.key!=='Tab')return;
      const items=[...(header.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)')||[])].filter(node=>node.getClientRects().length);
      const firstItem=items[0],lastItem=items.at(-1);
      if(!firstItem||!lastItem)return;
      if(!items.includes(document.activeElement as HTMLElement)||(e.shiftKey&&document.activeElement===firstItem)||(!e.shiftKey&&document.activeElement===lastItem)){
        e.preventDefault();(e.shiftKey?lastItem:firstItem).focus();
      }
    };
    first.current?.focus({preventScroll:true});
    document.addEventListener('keydown',listener);
    desktop.addEventListener('change',onResize);
    return()=>{document.removeEventListener('keydown',listener);desktop.removeEventListener('change',onResize);document.body.style.overflow=original;outside.forEach((node,i)=>{node.inert=inert[i];});};
  },[open]);
  const links=[
    ['',tr(l,'الرئيسية','Home')],['about',tr(l,'عن الشركة','About us')],
    ['services',tr(l,'خدماتنا','Our services')],['news',tr(l,'الأخبار','News')],
    ['#technologies',tr(l,'التقنيات','Technology')],['contact',tr(l,'تواصل معنا','Contact us')],
  ];
  const destination=(path:string)=>path.startsWith('#')?(home?'':pathFor(l))+path:pathFor(l,path);
  const other=l==='ar'?'en':'ar';
  const alternate=pathname?.replace(/^\/(ar|en)(?=\/|$)/,'/'+other)||'/'+other;
  return <header ref={header} data-tech-hero={home&&overTech?"true":undefined} data-past-hero={pastHero?"true":undefined} data-menu-open={open?"true":undefined} className={'site-header wsg-site-nav'+(solid||open?' solid':'')+(hidden&&!open&&!overTech?' retract':'')}>
    <div className="shell nav-shell">
      <Link href={pathFor(l)} className="brand" aria-label={company.name[l]} onClick={()=>setOpen(false)}><Image src={publicWordmark} alt={company.name[l]} width={146} height={57} priority unoptimized/></Link>
      <nav aria-label={tr(l,'القائمة الرئيسية','Main navigation')} className="desktop-nav">{links.map(([path,title])=>{const dest=destination(path),active=path?pathname===dest||pathname?.startsWith(dest+'/'):pathname===dest;if(path.startsWith('#'))return <a key={path} href={dest}>{title}</a>;return <Link key={path} href={dest} aria-current={active?'page':undefined}>{title}{active&&<motion.span layoutId="active" transition={reduced?{duration:0}:{duration:.32}}/>}</Link>;})}</nav>
      <div className="nav-actions"><a href={alternate} onClick={e=>{const a=document.querySelector<HTMLLinkElement>('link[rel="alternate"][hreflang="'+(other==='ar'?'ar-SA':'en')+'"]');if(a){const u=new URL(a.href);if(u.pathname.startsWith('/'+other)){e.preventDefault();window.location.assign(u.pathname);}}}} className="switch"  lang={other} aria-label={l==='ar'?'English':'العربية'}>{other.toUpperCase()}</a><Link href={pathFor(l,'contact')} className="button nav-contact">{tr(l,'اطلب الخدمة','Request a service')}<Phone size={15}/></Link>
        <button ref={toggle} className="nav-toggle" type="button" aria-expanded={open} aria-controls="mobile-navigation" aria-label={tr(l,open?'إغلاق القائمة':'فتح القائمة',open?'Close menu':'Open menu')} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div>
    </div>
    <AnimatePresence>{open&&<motion.nav id="mobile-navigation" className="mobile-nav" data-lenis-prevent aria-label={tr(l,'قائمة الجوال','Mobile navigation')} initial={reduced?false:{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:reduced?0:.24}}>
      <div className="shell">{links.map(([p,title],i)=>{
        const row=<><small>{String(i+1).padStart(2,'0')}</small>{title}<ArrowUpRight size={22}/></>;
        if(p.startsWith('#'))return <a key={p} href={destination(p)} onClick={()=>setOpen(false)}>{row}</a>;
        return <Link ref={i===0?first:undefined} key={p} href={destination(p)} onClick={()=>setOpen(false)}>{row}</Link>;
      })}</div>
    </motion.nav>}</AnimatePresence>
  </header>;
}
