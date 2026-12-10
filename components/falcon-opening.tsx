'use client';

import {useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {useSyncExternalStore} from 'react';
import type {Locale} from '@/lib/catalog';
import {falconSessionKey,falconStartupLimit,falconWordmark} from '@/lib/falcon-first-paint';
import './falcon-opening.css';

const renderClient=()=>true, renderServer=()=>false, subscribe=()=>()=>{};
const emblem='/falcon/emblem.svg';
function seen(){try{return sessionStorage.getItem(falconSessionKey)==='1';}catch{return false;}}
function remember(){try{sessionStorage.setItem(falconSessionKey,'1');}catch{/* Restricted storage does not block the site. */}}

export function FalconOpening({locale}:{locale:Locale}){
  const mounted=useSyncExternalStore(subscribe,renderClient,renderServer);
  const overlay=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const layer=overlay.current;
    if(!mounted||!layer)return;
    const root=document.documentElement;
    const started=Number(root.dataset.wsgColdOpening);
    if(!started)return; // No late overlay on client navigation or after the fail-open deadline.
    const releaseFirstPaint=()=>{delete root.dataset.wsgColdOpening;};
    const hero=document.getElementById('top');
    const anchor=hero?.querySelector<HTMLElement>('[data-falcon-landing]');
    const portrait=hero?.querySelector<HTMLImageElement>('.fin-guard-photo');
    if(!anchor||!portrait){releaseFirstPaint();return;}
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const budget=Math.min(2800,started+falconStartupLimit-Date.now());
    if(budget<=0||reduced.matches||seen()||window.scrollY>32||(location.hash&&location.hash!=='#top')||document.visibilityState==='hidden'){
      releaseFirstPaint();return;
    }
    const controller=new AbortController(),{signal}=controller;
    layer.hidden=false;
    anchor.dataset.falconLanding='pending';
    layer.dataset.falconState='loading';
    releaseFirstPaint();
    let timedOut=false, finished=false;
    const clean=()=>{
      window.clearTimeout(timeout);
      window.removeEventListener('keydown',onKey);
      window.removeEventListener('scroll',onScroll);
      document.removeEventListener('focusin',onFocus);
      document.removeEventListener('visibilitychange',onVisibility);
      reduced.removeEventListener('change',onMotion);
    };
    const finish=(result:'landed'|'skipped'|'fallback',persist=true)=>{
      if(finished)return;
      finished=true;
      if(persist)remember();
      clean();controller.abort();
      if(result!=='landed')anchor.dataset.falconLanding='static';
      layer.dataset.falconState=result;
      layer.hidden=true;
    };
    const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')finish('skipped');};
    const onScroll=()=>{if(window.scrollY>32)finish('skipped');};
    const onFocus=(event:FocusEvent)=>{
      if(event.target instanceof Node&&!layer.contains(event.target))finish('skipped');
    };
    const onVisibility=()=>{if(document.visibilityState==='hidden')finish('skipped');};
    const onMotion=()=>{if(reduced.matches)finish('skipped');};
    const timeout=window.setTimeout(()=>{timedOut=true;finish('fallback');},budget);
    window.addEventListener('keydown',onKey);
    window.addEventListener('scroll',onScroll,{passive:true});
    document.addEventListener('focusin',onFocus);
    document.addEventListener('visibilitychange',onVisibility);
    reduced.addEventListener('change',onMotion);
    void import('./falcon-scene').then(({startFalconOpening})=>startFalconOpening({
      layer,anchor,portrait,signal,
      ready:()=>{if(!timedOut)window.clearTimeout(timeout);},
      done:()=>finish('landed'),
      fail:()=>finish('fallback'),
    })).catch(()=>{if(!signal.aborted)finish('fallback');});
    return()=>finish('skipped',false);
  },[locale,mounted]);
  if(!mounted)return null;
  return createPortal(<div className="falcon-opening" ref={overlay} hidden>
    <div className="falcon-scrim" data-falcon-scrim aria-hidden="true"/>
    {/* eslint-disable @next/next/no-img-element -- 1:1 official brand artwork in an animated overlay */}
    <img className="falcon-wordmark" data-falcon-wordmark src={falconWordmark} alt=""/>
    <img className="falcon-seal" data-falcon-seal src={emblem} alt=""/>
    {/* eslint-enable @next/next/no-img-element */}
    <div className="falcon-canvas" data-falcon-canvas aria-hidden="true"/>
  </div>,document.body);
}
