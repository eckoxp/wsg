'use client';

import {useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {useSyncExternalStore} from 'react';
import type {Locale} from '@/lib/catalog';
import './falcon-opening.css';

const renderClient=()=>true, renderServer=()=>false, subscribe=()=>()=>{};
const sessionKey='wsg:falcon-intro:v1';
const emblem='/falcon/emblem.svg';
function seen(){try{return sessionStorage.getItem(sessionKey)==='1';}catch{return false;}}
function remember(){try{sessionStorage.setItem(sessionKey,'1');}catch{/* Restricted storage does not block the site. */}}

export function FalconOpening({locale}:{locale:Locale}){
  const mounted=useSyncExternalStore(subscribe,renderClient,renderServer);
  const overlay=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const layer=overlay.current;
    if(!mounted||!layer)return;
    const hero=document.getElementById('top');
    const anchor=hero?.querySelector<HTMLElement>('[data-falcon-landing]');
    const portrait=hero?.querySelector<HTMLImageElement>('.fin-guard-photo');
    if(!anchor||!portrait)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    if(reduced.matches||seen()||window.scrollY>32||(location.hash&&location.hash!=='#top')||document.visibilityState==='hidden')return;
    const controller=new AbortController(),{signal}=controller;
    layer.hidden=false;
    anchor.dataset.falconLanding='pending';
    layer.dataset.falconState='loading';
    let timedOut=false, finished=false;
    const clean=()=>{
      window.clearTimeout(timeout);
      layer.removeEventListener('click',onClick);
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
      if(persist&&layer.contains(document.activeElement)){
        const title=hero?.querySelector<HTMLElement>('h1');
        if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
      }
    };
    const onClick=(event:MouseEvent)=>{if((event.target as HTMLElement).closest('[data-falcon-skip]'))finish('skipped');};
    const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')finish('skipped');
      else if(event.key==='Tab'&&document.activeElement===document.body){event.preventDefault();layer.querySelector<HTMLButtonElement>('[data-falcon-skip]')?.focus();}};
    const onScroll=()=>{if(window.scrollY>32)finish('skipped');};
    const onFocus=(event:FocusEvent)=>{
      if(event.target instanceof Node&&!layer.contains(event.target))finish('skipped');
    };
    const onVisibility=()=>{if(document.visibilityState==='hidden')finish('skipped');};
    const onMotion=()=>{if(reduced.matches)finish('skipped');};
    const timeout=window.setTimeout(()=>{timedOut=true;finish('fallback');},2800);
    layer.addEventListener('click',onClick);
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
  const ar=locale==='ar';
  return createPortal(<div className="falcon-opening" ref={overlay} hidden>
    <div className="falcon-scrim" data-falcon-scrim aria-hidden="true"/>
    {/* eslint-disable @next/next/no-img-element -- 1:1 official brand artwork in an animated overlay */}
    <img className="falcon-wordmark" data-falcon-wordmark src="/source/wsg-wordmark-transparent.png" alt=""/>
    <img className="falcon-seal" data-falcon-seal src={emblem} alt=""/>
    {/* eslint-enable @next/next/no-img-element */}
    <div className="falcon-canvas" data-falcon-canvas aria-hidden="true"/>
    <button className="falcon-skip" data-falcon-skip type="button">{ar?'تخطّي المقدمة':'Skip intro'}</button>
  </div>,document.body);
}
