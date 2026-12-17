'use client';

import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

type Motion='label'|'headline'|'visual'|'body'|'card';

const groups:[string,Motion][]=[
  ['.cy-eyebrow','label'],
  ['.cy-section h2,.section-head h2,.directory-head h3,.contact-summary h2,.contact-panel h2,.callout h2','headline'],
  ['.cy-about-art,.cy-company-mosaic,.cy-values-photo,.editorial-plate,.company-visual,.news-detail-cover','visual'],
  ['.cy-about-copy > p,.cy-about-copy > .prose,.cy-center > p,.cy-about-copy > .cy-pill,.cy-value-stack,.detail-prose','body'],
  ['.cy-card-grid > a,.cy-service-rail > details,.cards > a,.service-index > li,.news-feature,.page-section.chapter,.wsg-finbill-footer .footer-grid > div,.wsg-finbill-footer .footer-grid > nav','card'],
];

export function CyverixMotion(){
  const path=usePathname();
  useEffect(()=>{
    if(!('IntersectionObserver' in window)||!('animate' in Element.prototype))return;
    const scope=document.querySelector('.cy-public');
    if(!scope)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let observer:IntersectionObserver|undefined;
    const active=new Set<Animation>();
    const stop=()=>{
      observer?.disconnect();observer=undefined;
      active.forEach(a=>a.cancel());active.clear();
    };
    const register=()=>{
      stop();
      if(reduced.matches)return;
      const effects=new Map<Element,{type:Motion;order:number}>();
      for(const [selector,type] of groups){
        scope.querySelectorAll<HTMLElement>(selector).forEach((el,index)=>{
          if(effects.has(el)||el.getBoundingClientRect().top<=innerHeight-18)return;
          effects.set(el,{type,order:type==='card'?Array.from(el.parentElement?.children||[]).indexOf(el)%4:index%2});
        });
      }
      observer=new IntersectionObserver(entries=>{
        for(const e of entries){
          if(!e.isIntersecting)continue;
          const el=e.target;
          observer?.unobserve(el);
          const motion=effects.get(el);
          effects.delete(el);
          if(!motion||el.matches(':focus-within'))continue;
          const {type,order}=motion;
          const mobile=innerWidth<760;
          const shift=mobile?13:24;
          const start:Keyframe=type==='headline'
            ?{opacity:.28,transform:'translateY('+shift+'px)',clipPath:'inset(0 0 34% 0)'}
            :type==='visual'
            ?{opacity:.58,transform:'translateY('+shift+'px) scale(.982)',clipPath:'inset(7% 3% round 22px)'}
            :{opacity:type==='label'?.42:.55,transform:'translateY('+(type==='label'?9:shift)+'px)'};
          const end:Keyframe={opacity:1,transform:'translateY(0) scale(1)'};
          if(type==='visual'||type==='headline')end.clipPath='inset(0 0 0)';
          const delay=type==='card'?order*(mobile?28:58):type==='body'?(mobile?30:82):type==='headline'?35:0;
          const anim=el.animate([start,end],{duration:mobile?510:type==='visual'?930:750,delay,easing:'cubic-bezier(.215,.61,.355,1)',fill:'backwards'});
          active.add(anim);
          anim.onfinish=()=>{active.delete(anim);};
        }
      },{rootMargin:'0px 0px -5% 0px',threshold:0});
      effects.forEach((_,el)=>observer?.observe(el));
    };
    register();
    reduced.addEventListener('change',register);
    return()=>{reduced.removeEventListener('change',register);stop();};
  },[path]);
  return null;
}
