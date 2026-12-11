'use client';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowRight,Cctv,Fingerprint,PawPrint,Radio,ShieldCheck} from 'lucide-react';
import {pathFor,tr,type Locale} from '@/lib/catalog';
import {LandingHeroVideo} from './landing-hero-video';
import {HeroWaveField} from './hero-wave-field';
import {FalconOpening} from './falcon-opening';

export function LandingHero({locale:l,intro}:{locale:Locale;intro:string}){
  const [selected,setSelected]=useState<number|null>(null);
  const [portraitReady,setPortraitReady]=useState(false);
  const [portraitFallback,setPortraitFallback]=useState(false);
  const root=useRef<HTMLElement>(null);
  const tx=(ar:string,en:string)=>tr(l,ar,en);
  const lead=tx('حلول أمنية مخصّصة','Tailored protection');
  const hasLead=intro.startsWith(lead+' ');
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
        const orbit=host.querySelectorAll<HTMLElement>('[data-fin-orbit]');
        const back=host.querySelector('[data-fin-back]');
        const fronts=host.querySelectorAll('[data-fin-front]');
        if(!guard||!back||!fronts.length)return;
        const direction=l==='ar'?-1:1;
        const ctx=gsap.context(()=>{
          const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:host,start:'top top',end:'bottom 22%',scrub:true,invalidateOnRefresh:true}});
          const mobile=()=>window.innerWidth<=700;
          tl.fromTo(guard,{rotationY:-4*direction,rotationZ:1.8*direction,scale:.985},{rotationY:0,rotationZ:0,scale:1,x:()=>mobile()?3*direction:11*direction,y:()=>mobile()?-10:-21,duration:.48},0)
            .to(guard,{x:0,y:()=>mobile()?7:10,duration:.52},.48)
            .to(back,{x:()=>-Math.min(window.innerWidth*.135,183),scale:1.055,duration:1,ease:'sine.inOut'},0)
            .to(fronts[0],{x:()=>Math.min(window.innerWidth*.40,540),opacity:.82,duration:1,ease:'sine.inOut'},0);
          if(fronts[1])tl.to(fronts[1],{x:()=>-Math.min(window.innerWidth*.074,100),opacity:.78,duration:1,ease:'sine.inOut'},0);
          tl.to(orbit,{x:(_,el:HTMLElement)=>{const n=Number(el.dataset.side)||1;return -n*(mobile()?19:105);},
            y:(i:number)=>i===0?(mobile()?-7:-56):i%2?12:-5,opacity:(i:number)=>i===4?.55:.88,stagger:.018,duration:.34},.14);
        },host);
        host.dataset.finMotion='true';
        cleanup=()=>{ctx.revert();delete host.dataset.finMotion;};
      }).catch(()=>{/* The fully rendered, static hero remains available. */});
    };
    sync();reduce.addEventListener('change',sync);
    return()=>{++generation;reduce.removeEventListener('change',sync);cleanup();};
  },[l]);

  return <section ref={root} id="top" className="hero-home landing-hero fin-hero" aria-labelledby="landing-title">
    <HeroWaveField/>
    <LandingHeroVideo/>
    <FalconOpening locale={l}/>
    <div className="fin-shell fin-hero-content">
      <div className="fin-hero-copy">
        <h1 id="landing-title" className={hasLead?"fin-hero-headline":"fin-hero-intro"} aria-label={hasLead&&l==='ar'?lead:undefined}>{hasLead?tx('حلــــول أمنيــــة مخصّصــــة',lead):intro}</h1>
        {hasLead&&<p className="fin-hero-intro">{intro.slice(lead.length).trimStart()}</p>}
        <div className="fin-hero-actions">
          <Link className="button fin-primary" href={pathFor(l,'services')}>{tx('استكشف الخدمات','Explore services')}<ArrowRight className="arrow-forward" size={17}/></Link>
        </div>
      </div>
      <div className="fin-person-stage" data-fin-entrance={portraitReady?'ready':undefined}>
        <div className="fin-portrait-halo" aria-hidden="true"/>
        <div className="fin-cloud fin-cloud-back" data-fin-back aria-hidden="true"/>
        <div className="fin-guard-motion" data-fin-guard aria-hidden="true">
          <div className="fin-guard-entry">
            <Image className="fin-guard-photo" src={portraitFallback?'/source/finbill-guard.webp':'/source/wsg-guard-team.webp'} alt="" width={1222} height={1287}
              fetchPriority="high" loading="eager" sizes="(max-width: 700px) 84vw, 660px"
              onLoad={()=>setPortraitReady(true)} onError={()=>setPortraitFallback(true)}/>
          </div>
        </div>
        <div className="fin-cloud fin-cloud-front fin-cloud-one" data-fin-front aria-hidden="true"/>
        <div className="fin-cloud fin-cloud-front fin-cloud-two" data-fin-front aria-hidden="true"/>
        <div className="fin-orbit-controls landing-hero-dots" role="group" aria-label={tx('مجالات الحماية','Areas of protection')}>
          {chips.map(({Icon,label},i)=><div key={label} className="fin-orbit-chip" data-fin-orbit data-side={i%2===0?-1:1}
            style={{'--fin-i':i} as CSSProperties}>
            <button type="button" className="fin-float-chip" aria-pressed={selected===i} aria-label={label} onClick={()=>setSelected(selected===i?null:i)}>
              <span className="fin-chip-icon"><Icon strokeWidth={1.55} aria-hidden="true"/></span><span>{label}</span>
            </button>
          </div>)}
        </div>
      </div>
    </div>
    <a className="falcon-landing" data-falcon-landing="" href="/falcon/credits.txt"
      aria-label={tx("حقوق مجسّم الصقر", "Falcon model credits")}>
      <Image src="/falcon/emblem.svg" width={164} height={184} alt="" unoptimized/>
    </a>
  </section>;
}
