'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {securityGlyphs,type SecurityGlyph} from './security-glyphs';

const Scene=dynamic(()=>import('./shield-scene'),{ssr:false});
const capableViewport='(min-width: 1024px) and (prefers-reduced-motion: no-preference) and (pointer: fine) and (hover: hover)';

function canUse3D(){
  const device=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
  return 'WebGL2RenderingContext' in window&&
    !(device.connection?.saveData||(device.deviceMemory!==undefined&&device.deviceMemory<=2)||
      (device.hardwareConcurrency>0&&device.hardwareConcurrency<=2));
}

export function Shield({variant='section',glyph='check'}:{variant?:'section'|'hero';glyph?:SecurityGlyph}){
  const ref=useRef<HTMLDivElement>(null);
  const [mounted,setMounted]=useState(false);
  const [active,setActive]=useState(false);
  const [live,setLive]=useState(false);
  const [staticOnly,setStaticOnly]=useState(false);
  const handleReady=useCallback((ready:boolean)=>{
    setStaticOnly(!ready);
    setLive(ready);
  },[]);

  useEffect(()=>{
    const host=ref.current;
    if(!host)return;
    if(!('IntersectionObserver' in window)){setStaticOnly(true);return;}
    const media=window.matchMedia(capableViewport);
    let clean=()=>{};
    const synchronize=()=>{
      clean();
      clean=()=>{};
      if(!media.matches||!canUse3D()){
        setStaticOnly(true);
        setActive(false);
        setLive(false);
        setMounted(false);
        return;
      }
      setStaticOnly(false);
      let inViewport=false;
      const toggle=()=>setActive(inViewport&&!document.hidden);
      const near=new IntersectionObserver(([entry])=>{
        if(!entry.isIntersecting)return;
        // Create a single canvas per page visit, near but not at the first paint.
        setMounted(true);
        near.disconnect();
      },{rootMargin:'260px 0px'});
      const viewport=new IntersectionObserver(([entry])=>{
        inViewport=entry.isIntersecting;
        if(variant==='hero'){
          setMounted(inViewport);
          if(!inViewport)setLive(false);
        }
        toggle();
      });
      if(variant!=='hero')near.observe(host);
      viewport.observe(host);
      document.addEventListener('visibilitychange',toggle);
      clean=()=>{
        near.disconnect();
        viewport.disconnect();
        document.removeEventListener('visibilitychange',toggle);
      };
    };
    media.addEventListener('change',synchronize);
    synchronize();
    return()=>{media.removeEventListener('change',synchronize);clean();};
  },[variant]);

  return <div ref={ref} className={'shield-figure shield-'+variant} aria-hidden="true" data-shield-glyph={glyph} data-shield-static={staticOnly?"true":undefined} data-shield-live={live?'true':undefined} data-shield-active={active?'true':undefined}>
    <div className="shield-orbit"/>
    <svg className="shield-flat" viewBox="0 0 240 265" fill="none" style={{opacity:live?0:1,transition:'opacity .26s ease'}}>
      <defs>
        <linearGradient id={'wsg-shield-body-'+variant} x2=".86" y2="1"><stop stopColor="#28658d"/><stop offset=".54" stopColor="#0b2346"/><stop offset="1" stopColor="#142d58"/></linearGradient>
        <linearGradient id={'wsg-shield-bevel-'+variant} x2="1" y2="1"><stop stopColor="#9eeaff"/><stop offset=".36" stopColor="#419ad4"/><stop offset=".67" stopColor="#54d9fe"/><stop offset="1" stopColor="#1c6ea8"/></linearGradient>
      </defs>
      <path d="M120 20 212 58v64c0 51-31 91-92 124-61-33-92-73-92-124V58l92-38Z" fill={'url(#wsg-shield-body-'+variant+')'} stroke={'url(#wsg-shield-bevel-'+variant+')'} strokeWidth="8"/>
      <path d="M120 39 193 70v52c0 43-25 76-73 104-48-28-73-61-73-104V70l73-31Z" stroke="currentColor" opacity=".4"/>
      {glyph==='check'?<path d="m84 132 24 24 52-58" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>:
        <svg x="66" y="77" width="108" height="108" viewBox="0 0 24 24" fill="none" stroke="#c8a24a" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {securityGlyphs[glyph].map(d=><path key={d} d={d}/>)}
        </svg>}
    </svg>
    {mounted&&<Scene glyph={glyph} host={ref} active={active} live={live} onReady={handleReady}/>}
  </div>;
}
