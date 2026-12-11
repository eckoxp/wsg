'use client';

import {useEffect,useRef,type CSSProperties} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowRight,Cctv,PawPrint,ShieldCheck} from 'lucide-react';
import {tr,type Locale} from '@/lib/catalog';

type Service={id:string;title:string;summary:string;image?:string|null;href:string};
const icons:Record<string,typeof ShieldCheck>={'digital-security':ShieldCheck,'advanced-surveillance':Cctv,k9:PawPrint};

const backgroundImages:Record<string,string>={
  'digital-security':'/source/wsg-digital-security-poster.webp',
  'advanced-surveillance':'/source/wsg-advanced-surveillance-poster.webp',
};

export function SincraServiceCards({locale:l,services}:{locale:Locale;services:Service[]}){
  const rail=useRef<HTMLDivElement>(null);
  const count=services.length;
  useEffect(()=>{
    const root=rail.current;
    if(!root||!('IntersectionObserver' in window))return;
    const cards=[...root.querySelectorAll<HTMLElement>('.sincra-service-card')];
    const parts=[...root.querySelectorAll<HTMLElement>('.sincra-icon-disc,.sincra-service-copy h3,.sincra-service-copy p')];
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        (entry.target as HTMLElement).dataset.sincraReveal='shown';
        observer.unobserve(entry.target);
      }
    },{rootMargin:'0px 0px -2% 0px',threshold:.13});
    const initial=innerHeight*.94;
    for(const part of parts){
      if(part.getBoundingClientRect().top<initial)part.dataset.sincraReveal='shown';
      else {part.dataset.sincraReveal='ready';observer.observe(part);}
    }
    const stack=matchMedia('(max-width: 870px) and (min-height: 590px) and (prefers-reduced-motion: no-preference)');
    const spread=matchMedia('(min-width: 871px) and (prefers-reduced-motion: no-preference)');
    let revision=0,dispose=()=>{};
    const sync=()=>{
      const ticket=++revision;
      dispose();dispose=()=>{};
      if(!stack.matches&&!spread.matches)return;
      void Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}])=>{
        if(ticket!==revision||(!stack.matches&&!spread.matches))return;
        gsap.registerPlugin(ScrollTrigger);
        const context=gsap.context(()=>{
          if(spread.matches&&cards.length>1){
            // The real reference keeps the middle tile still and pulls the
            // side tiles out of the initial overlapping group as you scroll.
            const direction=l==='ar'?-1:1;
            gsap.fromTo(cards,{
              x:(i:number,node:HTMLElement)=>direction*((cards.length-1)/2-i)*node.offsetWidth*.82,
            },{
              x:0,ease:'none',scrollTrigger:{
                trigger:root,start:'top 95%',end:'top 43%',scrub:true,invalidateOnRefresh:true,
              },
            });
            return;
          }
          cards.slice(0,-1).forEach((card,i)=>{
            const surface=card.querySelector('.sincra-service-surface');
            if(!surface)return;
            gsap.to(surface,{scale:i===0?.90:.95,y:i===0?11:7,ease:'none',scrollTrigger:{
              trigger:cards[i+1],
              start:()=> 'top '+Math.min(innerHeight*.72,590)+'px',
              end:()=> 'top '+Math.round(cards[i+1].getBoundingClientRect().height*.36)+'px',
              scrub:true,invalidateOnRefresh:true,
            }});
          });
        },root);
        dispose=()=>context.revert();
      }).catch(()=>{/* Native sticky layout still groups the cards. */});
    };
    sync();stack.addEventListener('change',sync);spread.addEventListener('change',sync);
    return()=>{
      ++revision;dispose();observer.disconnect();stack.removeEventListener('change',sync);spread.removeEventListener('change',sync);
      parts.forEach(part=>delete part.dataset.sincraReveal);
    };
  },[count,l]);

  return <div className="sincra-services-grid featured-services" ref={rail}>
    {services.map(({id,title,summary,image,href},index)=>{
      const Icon=icons[id]||ShieldCheck;
      const background=backgroundImages[id]??image;
      return <Link key={id} className="sincra-service-card landing-card service-card" href={href} aria-labelledby={'home-service-'+id}
        style={{'--sincra-index':index,'--sincra-layer':index+1} as CSSProperties}>
        <div className="sincra-service-surface">
          {background&&<div className="sincra-service-image" aria-hidden="true"><Image src={background} alt="" fill sizes="(max-width: 700px) 90vw, (max-width: 870px) 630px, (max-width: 1440px) 30vw, 440px"/></div>}
          <span className="sincra-service-number" aria-hidden="true">{tr(l,'الخدمة','Service')} <bdi>{String(index+1).padStart(2,'0')}</bdi></span>
          <div className="sincra-service-art" aria-hidden="true"><div className="sincra-icon-disc"><Icon size={37} strokeWidth={1.85}/></div></div>
          <div className="sincra-service-copy">
            <h3 id={'home-service-'+id}>{title}</h3>
            <p>{summary}</p>
            <span className="sincra-service-arrow" aria-hidden="true"><ArrowRight className="arrow-forward" size={16}/></span>
          </div>
        </div>
      </Link>;
    })}
  </div>;
}
