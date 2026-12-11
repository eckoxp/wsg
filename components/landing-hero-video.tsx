'use client';

import {useEffect,useRef} from 'react';

export function LandingHeroVideo(){
  const ref=useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const video=ref.current;
    const layer=video?.parentElement;
    if(!video||!layer)return;
    const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible=false;
    const sync=()=>{
      if(reducedMotion.matches){
        video.pause();
        if(video.hasAttribute('src')){
          video.removeAttribute('src');
          video.load();
        }
        return;
      }
      if(!visible||document.hidden){
        video.pause();
        return;
      }
      if(!video.hasAttribute('src'))video.src='/source/wsg-hero-background.mp4';
      void video.play().catch(()=>{/* The poster stays visible if autoplay is blocked. */});
    };
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{threshold:0});
    observer.observe(layer);
    reducedMotion.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    return()=>{
      observer.disconnect();
      reducedMotion.removeEventListener('change',sync);
      document.removeEventListener('visibilitychange',sync);
      video.pause();
    };
  },[]);
  return <div className="fin-hero-video-layer" aria-hidden="true">
    <video ref={ref} muted playsInline loop preload="none" poster="/source/wsg-hero-background.jpg"/>
  </div>;
}
