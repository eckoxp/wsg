'use client';

import {Cctv,PawPrint,ShieldCheck} from 'lucide-react';
import {useEffect,useRef} from 'react';
const icons=[Cctv,ShieldCheck,PawPrint];
const constrain=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));

export function FooterTileArt(){
  const art=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const area=art.current;
    if(!area)return;
    const canHover=window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const tiles=[...area.querySelectorAll<HTMLElement>('.fin-cta-tile')];
    let frame=0,active:HTMLElement|undefined;
    let x=0,y=0;
    const clear=(tile=active)=>{
      if(!tile)return;
      delete tile.dataset.ctaNear;
      for(const key of ['--cta-x','--cta-y','--cta-rx','--cta-ry','--cta-lift','--cta-glint'])tile.style.removeProperty(key);
    };
    const reset=()=>{cancelAnimationFrame(frame);frame=0;clear();active=undefined;};
    const paint=()=>{
      frame=0;
      if(!canHover.matches)return;
      const rect=area.getBoundingClientRect();
      let next:HTMLElement|undefined,nearest=34,rx=0,ry=0;
      tiles.forEach((tile,i)=>{
        // Compute distance from resting tile bounds so tilt never feeds back
        // into hit testing. The existing fan rotation stays in CSS.
        const left=rect.left+tile.offsetLeft,top=rect.top+tile.offsetTop+tile.offsetHeight*(i===1?-.04:.10);
        const u=(x-left)/tile.offsetWidth,v=(y-top)/tile.offsetHeight;
        const dx=(u-constrain(u,0,1))*tile.offsetWidth,dy=(v-constrain(v,0,1))*tile.offsetHeight;
        const d=Math.hypot(dx,dy);
        if(d<nearest){nearest=d;next=tile;rx=u;ry=v;}
      });
      if(next!==active){clear();active=next;}
      if(!next)return;
      const power=1-nearest/34,u=constrain(rx,0,1),v=constrain(ry,0,1);
      next.style.setProperty('--cta-x',u*100+'%');
      next.style.setProperty('--cta-y',v*100+'%');
      next.style.setProperty('--cta-rx',(0.5-v)*8*power+'deg');
      next.style.setProperty('--cta-ry',(u-0.5)*9*power+'deg');
      next.style.setProperty('--cta-lift',-6*power+'px');
      next.style.setProperty('--cta-glint',String(.68*power));
      next.dataset.ctaNear='true';
    };
    const move=(e:PointerEvent)=>{
      if(e.pointerType!=='mouse'||!canHover.matches)return;
      x=e.clientX;y=e.clientY;
      if(!frame)frame=requestAnimationFrame(paint);
    };
    area.addEventListener('pointermove',move,{passive:true});
    area.addEventListener('pointerleave',reset);
    canHover.addEventListener('change',reset);
    return()=>{reset();area.removeEventListener('pointermove',move);area.removeEventListener('pointerleave',reset);canHover.removeEventListener('change',reset);};
  },[]);
  return <div className="fin-cta-art" ref={art} aria-hidden="true">{icons.map((Icon,i)=>
    <div className={'fin-cta-tile fin-cta-tile-'+i} key={i}><Icon strokeWidth={1.1}/></div>)}</div>;
}
