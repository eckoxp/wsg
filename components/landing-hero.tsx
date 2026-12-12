'use client';

import {useEffect,useId,useRef,useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Cctv,Fingerprint,PawPrint,Radio,ShieldCheck} from 'lucide-react';
import {pathFor,tr,type Locale} from '@/lib/catalog';
import {LandingHeroVideo} from './landing-hero-video';
import {HeroWaveField} from './hero-wave-field';
import {FalconOpening} from './falcon-opening';

export function LandingHero({locale:l,intro}:{locale:Locale;intro:string}){
  const featureGoldId=useId();
  const [selected,setSelected]=useState<number|null>(null);
  const [portraitReady,setPortraitReady]=useState(false);
  const [portraitFallback,setPortraitFallback]=useState(false);
  const root=useRef<HTMLElement>(null);
  const tx=(ar:string,en:string)=>tr(l,ar,en);
  const lead=tx('حلول أمنية مخصّصة','Tailored protection');
  const hasLead=intro.startsWith(lead+' ');
  const description=hasLead?intro.slice(lead.length).trimStart():'';
  const secondLine=l==='ar'?description.indexOf('الحراسة المدرّبة'):-1;
  const emblem=<span className="falcon-landing" data-falcon-landing="" aria-hidden="true"><Image src="/falcon/emblem.svg" width={164} height={184} alt="" unoptimized/></span>;
  const chips=[
    {Icon:ShieldCheck,label:tx('الحراسات الأمنية','Security guarding')},
    {Icon:Cctv,label:tx('تقنيات المراقبة','Surveillance technology')},
    {Icon:Fingerprint,label:tx('البصمة الإلكترونية','Biometric systems')},
    {Icon:PawPrint,label:tx('الكي ناين K9','K9 security')},
    {Icon:Radio,label:tx('أمن الفعاليات','Event security')},
  ];
  useEffect(()=>{
    const host=root.current;
    if(!host)return;
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');let generation=0,cleanup=()=>{};
    const sync=()=>{
      const attempt=++generation;
      cleanup();cleanup=()=>{};
      if(reduce.matches)return;
      void Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}])=>{
        if(attempt!==generation||reduce.matches)return;
        gsap.registerPlugin(ScrollTrigger);
        const guard=host.querySelector('[data-fin-guard]');
        if(!guard)return;
        const direction=l==='ar'?-1:1;
        const ctx=gsap.context(()=>{
          const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:host.parentElement??host,start:'top top',end:()=>'+='+host.offsetHeight*.78,scrub:true,invalidateOnRefresh:true}});
          const mobile=()=>window.innerWidth<=700;
          tl.fromTo(guard,{rotationY:-4*direction,rotationZ:1.8*direction,scale:.985},{rotationY:0,rotationZ:0,scale:1,x:()=>mobile()?3*direction:11*direction,y:()=>mobile()?-10:-21,duration:.48},0)
            .to(guard,{x:0,y:()=>mobile()?7:10,duration:.52},.48);
        },host);
        host.dataset.finMotion='true';
        cleanup=()=>{ctx.revert();delete host.dataset.finMotion;};
      }).catch(()=>{/* The fully rendered, static hero remains available. */});
    };
    sync();reduce.addEventListener('change',sync);
    return()=>{++generation;reduce.removeEventListener('change',sync);cleanup();};
  },[l]);

  return <>
  <section ref={root} id="top" className="hero-home landing-hero fin-hero" aria-labelledby="landing-title">
    <HeroWaveField/>
    <LandingHeroVideo/>
    <FalconOpening locale={l}/>
    <div className="fin-shell fin-hero-content">
      <div className="fin-hero-copy">
        <h1 id="landing-title" className={hasLead?"fin-hero-headline":"fin-hero-intro"}>{hasLead?(l==='ar'?<>حلول أمنية <span className="fin-hero-headline-accent">متخصص</span></>:<>Tailored <span className="fin-hero-headline-line">protection</span></>):<>{emblem}{intro}</>}</h1>
        {hasLead&&<p className="fin-hero-intro fin-hero-description">{emblem}<span className="fin-hero-description-text">
          {secondLine>0?<>{description.slice(0,secondLine)}<span className="fin-hero-description-tail">{description.slice(secondLine)}</span></>:description}
        </span></p>}
        <Link className="button fin-gold fin-hero-services" href={pathFor(l,'services')}>{tx('تعرف على خدماتنا','Explore our services')}{l==='ar'?<ArrowLeft size={17} aria-hidden="true"/>:<ArrowRight size={17} aria-hidden="true"/>}</Link>
      </div>
      <div className="fin-person-stage" data-fin-entrance={portraitReady?'ready':undefined}>
        <div className="fin-guard-motion" data-fin-guard aria-hidden="true">
          <div className="fin-guard-entry">
            <Image className="fin-guard-photo" src={portraitFallback?'/source/finbill-guard.webp':'/source/wsg-guard-team.webp'} alt="" width={1222} height={1287}
              fetchPriority="high" loading="eager" sizes="(max-width: 700px) 84vw, 660px"
              onLoad={()=>setPortraitReady(true)} onError={()=>setPortraitFallback(true)}/>
          </div>
        </div>
      </div>
    </div>
  <div className="fin-hero-features fin-shell" role="group" aria-label={tx('مجالات الحماية','Areas of protection')}>
    {chips.map(({Icon,label},i)=><button key={label} type="button" className="fin-hero-feature"
      aria-pressed={selected===i} onClick={()=>setSelected(selected===i?null:i)}>
      <Icon strokeWidth={1.55} aria-hidden="true" stroke={`url(#${featureGoldId}-${i}) #86631d`}>
        <defs><linearGradient id={`${featureGoldId}-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="24">
          <stop stopColor="#79551a"/><stop offset="48%" stopColor="#c8a24a"/><stop offset="100%" stopColor="#86631d"/>
        </linearGradient></defs>
      </Icon><span>{label}</span>
    </button>)}
  </div>
  </section>
  </>;
}
