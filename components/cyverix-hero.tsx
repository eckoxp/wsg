'use client';

import {useRef} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,Play,X,ShieldCheck,Cctv,Fingerprint,PawPrint,Radio} from 'lucide-react';
import {pathFor,tr,type Locale} from '@/lib/catalog';

export function CyverixHero({locale:l,intro}:{locale:Locale;intro:string}){
  const modal=useRef<HTMLDialogElement>(null);
  const video=useRef<HTMLVideoElement>(null);
  const tx=(ar:string,en:string)=>tr(l,ar,en);
  const lead=tx('حلول أمنية مخصّصة','Tailored protection');
  const hasLead=intro.startsWith(lead+' ');
  const chips=[[ShieldCheck,tx('الحراسات الأمنية','Security guarding')],[Cctv,tx('تقنيات المراقبة','Surveillance technology')],[Fingerprint,tx('البصمة الإلكترونية','Biometric systems')],[PawPrint,tx('الكي ناين K9','K9 security')],[Radio,tx('أمن الفعاليات','Event security')]] as const;
  return <section className="cy-hero" id="top" aria-labelledby="landing-title">
    <div className="cy-hero-main">
      <div className="cy-hero-copy">
        <h1 id="landing-title">{hasLead?lead:intro}</h1>
        {hasLead&&<p>{intro.slice(lead.length).trimStart()}</p>}
        <div className="cy-hero-actions">
          <Link className="cy-pill" href={pathFor(l,'services')}>{tx('تعرف على خدماتنا','Explore our services')} <span><ArrowUpRight size={18}/></span></Link>
          <button className="cy-watch" type="button" onClick={()=>{modal.current?.showModal();void video.current?.play().catch(()=>{});}}><span><Play size={17} fill="currentColor"/></span>{tx('شاهد الفيديو','Watch video')}</button>
        </div>
      </div>
      <div className="cy-hero-media">
        <Image className="cy-hero-bg" src="/source/wsg-hero-background.jpg" alt="" fill sizes="(max-width:760px) 100vw, 50vw" priority/>
        <Image className="cy-hero-team" src="/source/wsg-guard-team.webp" alt="" fill sizes="(max-width:760px) 100vw, 50vw" priority/>
      </div>
    </div>
    <ul className="cy-chips" aria-label={tx('مجالات الحماية','Areas of protection')}>
      {chips.map(([Icon,label])=><li key={label}><Icon size={19} aria-hidden="true"/>{label}</li>)}
    </ul>
    <dialog ref={modal} className="cy-video" aria-label={tx('فيديو حراسات الوطن','Wataniya Security video')} onClose={()=>video.current?.pause()}>
      <form method="dialog"><button type="submit" aria-label={tx('إغلاق الفيديو','Close video')}><X size={24}/></button></form>
      <video ref={video} src="/source/wsg-hero-background.mp4" poster="/source/wsg-hero-background.jpg" muted controls playsInline preload="none"/>
    </dialog>
  </section>;
}
