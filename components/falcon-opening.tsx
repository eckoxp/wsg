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
    const wordmark=layer.querySelector<HTMLImageElement>('[data-falcon-wordmark]');
    const seal=layer.querySelector<HTMLImageElement>('[data-falcon-seal]');
    const scrim=layer.querySelector<HTMLElement>('[data-falcon-scrim]');
    if(!anchor||!wordmark||!seal||!scrim){releaseFirstPaint();return;}
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const budget=Math.min(2800,started+falconStartupLimit-Date.now());
    if(budget<=0||reduced.matches||seen()||window.scrollY>32||(location.hash&&location.hash!=='#top')||document.visibilityState==='hidden'){
      releaseFirstPaint();return;
    }
    const animations:Animation[]=[];
    layer.hidden=false;
    anchor.dataset.falconLanding='pending';
    layer.dataset.falconState='loading';
    releaseFirstPaint();
    let finished=false;
    const onResize=()=>{if(layer.dataset.falconState==='playing')finish('landed');};
    const clean=()=>{
      window.clearTimeout(timeout);
      window.removeEventListener('keydown',onKey);
      window.removeEventListener('scroll',onScroll);
      window.removeEventListener('resize',onResize);
      document.removeEventListener('focusin',onFocus);
      document.removeEventListener('visibilitychange',onVisibility);
      reduced.removeEventListener('change',onMotion);
    };
    const finish=(result:'landed'|'skipped'|'fallback',persist=true)=>{
      if(finished)return;
      finished=true;
      if(persist)remember();
      clean();
      anchor.dataset.falconLanding=result==='landed'?'landed':'static';
      layer.dataset.falconState=result;
      layer.hidden=true;
      animations.forEach(animation=>animation.cancel());
    };
    const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')finish('skipped');};
    const onScroll=()=>{if(window.scrollY>32)finish('skipped');};
    const onFocus=(event:FocusEvent)=>{
      if(event.target instanceof Node&&!layer.contains(event.target))finish('skipped');
    };
    const onVisibility=()=>{if(document.visibilityState==='hidden')finish('skipped');};
    const onMotion=()=>{if(reduced.matches)finish('skipped');};
    const timeout=window.setTimeout(()=>finish('fallback'),budget);
    window.addEventListener('keydown',onKey);
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onResize,{passive:true});
    document.addEventListener('focusin',onFocus);
    document.addEventListener('visibilitychange',onVisibility);
    reduced.addEventListener('change',onMotion);
    void Promise.all([wordmark.decode(),seal.decode()]).then(()=>{
      if(finished)return;
      const from=wordmark.getBoundingClientRect(), to=anchor.getBoundingClientRect();
      if(!from.width||!to.width){finish('fallback');return;}
      window.clearTimeout(timeout);
      // The shield is the rightmost 34.9% of the original lockup.
      const width=from.width*.349;
      const height=width*184.45/163.51;
      const x=from.right-width,y=from.top+(from.height-height)*.5;
      const wipeX=from.left-width*.5;
      const hold=170,wipe=640,beat=75,drop=950;
      const sweepEnd=hold+wipe,dropStart=sweepEnd+beat,total=dropStart+drop;
      const sweepEase='cubic-bezier(.40,0,.25,1)';
      seal.style.width=width+'px';
      const at=(left:number,top:number,scale=1)=>`translate3d(${left}px,${top}px,0) scale(${scale})`;
      const start=at(x,y), swept=at(wipeX,y);
      layer.dataset.falconState='playing';
      animations.push(
        // The edge of this right-to-left wipe tracks the moving shield's center.
        wordmark.animate([{clipPath:'inset(0 35% 0 0)'},{clipPath:'inset(0 100% 0 0)'}],
          {duration:wipe,delay:hold,easing:sweepEase,fill:'forwards'}),
        seal.animate([{opacity:1},{opacity:1}],{duration:total-hold,delay:hold,fill:'forwards'}),
        scrim.animate([{opacity:1},{opacity:0}],{duration:650,delay:dropStart,easing:'ease-in-out',fill:'forwards'}),
      );
      const move=seal.animate([
        {transform:start,offset:0},
        {transform:start,offset:hold/total,easing:sweepEase},
        {transform:swept,offset:sweepEnd/total},
        {transform:swept,offset:dropStart/total,easing:'cubic-bezier(.25,.66,.26,1)'},
        {transform:at(to.left,to.top,to.width/width),offset:1},
      ],{duration:total,fill:'both'});
      animations.push(move);
      void move.finished.then(()=>finish('landed')).catch(()=>{});
    }).catch(()=>finish('fallback'));
    return()=>finish('skipped',false);
  },[locale,mounted]);
  if(!mounted)return null;
  return createPortal(<div className="falcon-opening" ref={overlay} hidden>
    <div className="falcon-scrim" data-falcon-scrim aria-hidden="true"/>
    {/* eslint-disable @next/next/no-img-element -- 1:1 official brand artwork in an animated overlay */}
    <img className="falcon-wordmark" data-falcon-wordmark src={falconWordmark} alt=""/>
    <img className="falcon-seal" data-falcon-seal src={emblem} alt=""/>
    {/* eslint-enable @next/next/no-img-element */}
  </div>,document.body);
}
