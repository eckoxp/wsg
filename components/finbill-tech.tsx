'use client';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {tr,type Locale} from '@/lib/catalog';
import './margin-technology.css';

export type Technology={title:string;summary:string;href:string;image:string;id:string};
const scene:Record<string,string>={
  'digital-security':'/source/digital-security-services.webp',
  'advanced-surveillance':'/source/wsg-technologies-still.webp',
  biometric:'/source/biometric-security.webp',
};
const videos:Record<string,string>={
  'digital-security':'/source/wsg-digital-security',
  'advanced-surveillance':'/source/wsg-advanced-surveillance',
  biometric:'/source/wsg-biometric-security',
};
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};

function TechnologyVideo({active,asset}:{active:boolean;asset:string}){
  const ref=useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const video=ref.current;
    if(!video||typeof IntersectionObserver==='undefined')return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView=false;
    const sync=()=>{
      if(active&&inView&&!motion.matches&&!document.hidden){
        video.muted=true;
        void video.play().catch(()=>{/* Keep the poster when autoplay is unavailable. */});
      }else video.pause();
    };
    const observer=new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting&&entry.intersectionRatio>=.24;
      sync();
    },{threshold:.24});
    observer.observe(video);
    document.addEventListener('visibilitychange',sync);
    motion.addEventListener('change',sync);
    return()=>{
      observer.disconnect();
      document.removeEventListener('visibilitychange',sync);
      motion.removeEventListener('change',sync);
      video.pause();
    };
  },[active]);
  return <video ref={ref} className="tech-scroll-photo tech-scroll-video" muted playsInline loop preload="none"
    poster={asset+'-poster.webp'} aria-hidden="true">
    <source src={asset+'.mp4'} type="video/mp4"/>
  </video>;
}

export function FinbillTechnology({locale:l,items,heading,intro}:{locale:Locale;items:Technology[];heading:string;intro:string}){
  const track=useRef<HTMLDivElement>(null),sticky=useRef<HTMLDivElement>(null);
  const slides=useRef<(HTMLElement|null)[]>([]),meters=useRef<(HTMLSpanElement|null)[]>([]);
  const [pinned,setPinned]=useState(false),[active,setActive]=useState(0);
  const count=items.length;

  useEffect(()=>{
    const host=track.current,frame=sticky.current;
    if(!host||!frame||count<2)return;
    const motion=window.matchMedia('(min-height: 520px) and (prefers-reduced-motion: no-preference)');
    const sequence=host.closest<HTMLElement>('.tech-section-sequence');
    const services=sequence?.querySelector<HTMLElement>('.fin-services');
    const measureServices=()=>{
      if(services&&sequence)sequence.style.setProperty('--tech-prev-height',services.offsetHeight+'px');
    };
    const observer=services&&typeof ResizeObserver!=='undefined'?new ResizeObserver(measureServices):null;
    if(services)observer?.observe(services);
    let pending=0;
    function update(){
      pending=0;
      if(!host||!frame||!motion.matches||host.dataset.pinned!=='true')return;
      const top=parseFloat(getComputedStyle(frame).top)||0;
      const travel=host.offsetHeight-frame.offsetHeight;
      const progress=travel>0?clamp((top-host.getBoundingClientRect().top)/travel):0;
      const step=progress*(count-.55);
      let current=0;
      for(let i=0;i<count;i++){
        const arrive=i===0?1:smooth((step-i+.62)/.54);
        if(arrive>=.5)current=i;
        const depart=smooth((step-i-.38)/.54);
        slides.current[i]?.style.setProperty('--tech-slide-y',((1-arrive)*100).toFixed(3)+'%');
        slides.current[i]?.style.setProperty('--tech-depth',(depart*-7).toFixed(3)+'%');
        meters.current[i]?.style.setProperty('--tech-progress',clamp(step-i+.55).toFixed(3));
      }
      setActive(old=>old===current?old:current);
    }
    const queue=()=>{if(!pending)pending=requestAnimationFrame(update);};
    const synchronize=()=>{
      const enabled=motion.matches;
      host.dataset.pinned=String(enabled);
      if(sequence&&services){measureServices();sequence.dataset.cover=String(enabled);}
      setPinned(enabled);
      if(enabled)queue();
      else{
        if(pending)cancelAnimationFrame(pending);
        pending=0;setActive(0);
        slides.current.forEach(el=>{el?.style.removeProperty('--tech-slide-y');el?.style.removeProperty('--tech-depth');});
      }
    };
    window.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',synchronize,{passive:true});
    motion.addEventListener('change',synchronize);
    synchronize();
    return()=>{
      observer?.disconnect();
      if(sequence){delete sequence.dataset.cover;sequence.style.removeProperty('--tech-prev-height');}
      window.removeEventListener('scroll',queue);
      window.removeEventListener('resize',synchronize);
      motion.removeEventListener('change',synchronize);
      if(pending)cancelAnimationFrame(pending);
    };
  },[count]);

  function go(i:number){
    const host=track.current,frame=sticky.current;
    if(!host||!frame)return;
    const top=parseFloat(getComputedStyle(frame).top)||0;
    const start=window.scrollY+host.getBoundingClientRect().top-top;
    const travel=host.offsetHeight-frame.offsetHeight;
    const destination=i===0?.04:Math.min(count-.55,i+.04);
    window.scrollTo({top:start+travel*destination/(count-.55),behavior:'smooth'});
  }

  return <div className="tech-scroll-track" ref={track} style={{'--tech-slides':count} as CSSProperties}>
    <div className="tech-scroll-sticky" ref={sticky}>
      <div className="tech-scroll-context">
        <h2 id="fin-tech-heading">{heading}</h2>
        <p id="fin-tech-intro">{intro}</p>
      </div>
      <div className="tech-scroll-slides">
        {items.map((entry,i)=><article
          key={entry.id} ref={node=>{slides.current[i]=node;}} className="tech-scroll-card"
          data-tech={entry.id} aria-hidden={pinned&&active!==i?true:undefined} inert={pinned&&active!==i}
          style={{'--tech-slide-index':i} as CSSProperties}>
          {videos[entry.id]?<TechnologyVideo asset={videos[entry.id]} active={!pinned||active===i}/>:
            <Image className="tech-scroll-photo" src={scene[entry.id]||entry.image||'/source/wsg-technologies-still.webp'}
            alt="" fill sizes="100vw"
            loading="lazy"/>}
          <div className="tech-scroll-caption">
            <span className="tech-scroll-number" aria-hidden="true">{i+1}</span>
            <p className="tech-scroll-overline" aria-hidden="true">{heading}</p>
            <h3>{entry.title}</h3>
            <p>{entry.summary}</p>
            <Link className="tech-scroll-link" href={entry.href}
              aria-label={tr(l,'للمزيد عن ','Learn more about ')+entry.title}>
              {tr(l,'للمزيد','Learn more')}<ArrowRight aria-hidden="true" className="arrow-forward" size={16}/>
            </Link>
          </div>
        </article>)}
      </div>
      {count>1&&<nav className="tech-scroll-progress" aria-label={tr(l,'اختيار التقنية','Choose a technology')}>
        {items.map((entry,i)=><button type="button" key={entry.id} onClick={()=>go(i)}
          aria-label={entry.title} aria-current={active===i?'step':undefined}>
          <span aria-hidden="true" ref={node=>{meters.current[i]=node;}}/>
        </button>)}
      </nav>}
    </div>
  </div>;
}
