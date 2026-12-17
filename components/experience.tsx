'use client';

import {useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';
import type Lenis from 'lenis';
import {CyverixMotion} from './cyverix-motion';

const reduceQuery='(prefers-reduced-motion: reduce)';
const fineQuery='(pointer: fine) and (hover: hover)';
const desktopQuery='(min-width: 1024px) and (pointer: fine) and (hover: hover)';

function importMotion(){
  return Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}])=>{
    gsap.registerPlugin(ScrollTrigger);
    return {gsap,ScrollTrigger};
  });
}
let motion:ReturnType<typeof importMotion>|undefined;
function motionVendor(){
  return motion??=(importMotion().catch((error:unknown)=>{motion=undefined;throw error;}));
}

function simpleReveals(root:HTMLElement){
  // Coarse pointers use native scroll and one browser observer; no GSAP/vendor chunk is needed.
  if(!('IntersectionObserver' in window)||!('animate' in Element.prototype))return ()=>{};
  const running=new Set<Animation>();
  const viewport=window.innerHeight;
  const watcher=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      watcher.unobserve(entry.target);
      const animation=entry.target.animate(
        [{transform:'translateY(11px)',opacity:.9},{transform:'translateY(0)',opacity:1}],
        {duration:480,easing:'cubic-bezier(.19,1,.22,1)'},
      );
      running.add(animation);
      animation.onfinish=()=>{running.delete(animation);};
    });
  },{rootMargin:'0px 0px -4% 0px'});
  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach(el=>{
    if(el.getBoundingClientRect().top>viewport+12)watcher.observe(el);
  });
  return()=>{watcher.disconnect();running.forEach(animation=>animation.cancel());running.clear();};
}

export function Experience(){
  const path=usePathname();
  const engine=useRef<Lenis|null>(null);

  useEffect(()=>{
    const reduction=window.matchMedia(reduceQuery),fine=window.matchMedia(fineQuery);
    let generation=0,dispose:()=>void=()=>{};
    const synchronize=()=>{
      const requested=++generation;
      dispose();
      dispose=()=>{};
      if(reduction.matches||!fine.matches)return;
      void Promise.all([motionVendor(),import('lenis')]).then(([{ScrollTrigger},{default:Lenis}])=>{
        if(requested!==generation||reduction.matches||!fine.matches)return;

        const lenis=new Lenis({
          autoRaf:false,lerp:.115,syncTouch:false,anchors:false,stopInertiaOnNavigate:true,
          prevent:node=>node.matches('.mobile-nav, dialog, textarea, select, [contenteditable="true"], [data-lenis-prevent]'),
        });
        let frame=0,clock=1,previous:number|null=null;
        const tick=(now:number)=>{
          frame=0;
          // A resumed loop must not feed Lenis the whole elapsed idle interval in a single frame.
          if(previous!==null)clock+=Math.min(64,now-previous);
          previous=now;
          lenis.raf(clock);
          if(lenis.isScrolling==='smooth')frame=requestAnimationFrame(tick);
          else previous=null;
        };
        const wake=()=>{if(!frame)frame=requestAnimationFrame(tick);};
        const stopWake=lenis.on('virtual-scroll',wake);
        const stopUpdate=lenis.on('scroll',ScrollTrigger.update);
        engine.current=lenis;
        const followAnchor=(event:MouseEvent)=>{
          if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
          const anchor=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a.scroll-link[href^="#"],a.back-top[href^="#"]'):null;
          if(!anchor||anchor.target==='_blank'||anchor.hasAttribute('download'))return;
          const hash=anchor.hash;
          let id:string;try{id=decodeURIComponent(hash.slice(1));}catch{return;}
          const element=document.getElementById(id);
          if(!element&&id!=='top')return;
          event.preventDefault();
          if(window.location.hash!==hash)window.history.pushState(null,'',hash);
          // Synchronize with the real viewport in case the browser just restored a scroll position.
          lenis.resize();
          const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
          const margin=element?(parseFloat(getComputedStyle(element).scrollMarginTop)||0):0;
          const destination=element?Math.max(0,window.scrollY+element.getBoundingClientRect().top-padding-margin):0;
          lenis.scrollTo(destination,{
            duration:.66,
            easing:t=>1-Math.pow(1-t,3),
            onComplete:()=>{
              if(!element||!element.isConnected)return;
              if(!element.hasAttribute('tabindex'))element.setAttribute('tabindex','-1');
              element.focus({preventScroll:true});
            },
          });
          wake();
        };
        document.addEventListener('click',followAnchor);
        dispose=()=>{
          document.removeEventListener('click',followAnchor);
          stopWake();
          stopUpdate();
          if(frame)cancelAnimationFrame(frame);
          lenis.destroy();
          if(engine.current===lenis)engine.current=null;
        };
      }).catch(()=>{/* Native scrolling remains available. */});
    };
    reduction.addEventListener('change',synchronize);
    fine.addEventListener('change',synchronize);
    synchronize();
    return()=>{
      ++generation;
      reduction.removeEventListener('change',synchronize);
      fine.removeEventListener('change',synchronize);
      dispose();
    };
  },[]);

  useEffect(()=>{
    if(document.querySelector('.cy-public'))return;
    const reduction=window.matchMedia(reduceQuery),desktop=window.matchMedia(desktopQuery);
    let generation=0,dispose:()=>void=()=>{};
    const synchronize=()=>{
      const requested=++generation;
      dispose();
      dispose=()=>{};
      if(reduction.matches)return;
      if(!desktop.matches){
        const main=document.querySelector<HTMLElement>('main#main');
        if(main)dispose=simpleReveals(main);
        return;
      }
      void motionVendor().then(({gsap,ScrollTrigger})=>{
        if(requested!==generation||reduction.matches)return;
        const main=document.querySelector('main#main');
        if(!main)return;
        engine.current?.resize();

        let active=true;
        const context=gsap.context((ctx)=>{
          const viewport=window.innerHeight;
          // Initial on-screen content is never jumped or hidden after hydration.
          const reveal=[...main.querySelectorAll<HTMLElement>('[data-reveal]')]
            .filter(el=>el.getBoundingClientRect().top>viewport+12);
          const animate=ctx.add('playReveal',(targets:Element[])=>{
            if(!active)return;
            const visible=targets.filter(el=>{
              const rect=el.getBoundingClientRect();
              return rect.bottom>0&&rect.top<window.innerHeight+20;
            });
            if(!visible.length)return;
            gsap.fromTo(visible,
              {y:24,opacity:.87},
              {y:0,opacity:1,duration:.64,stagger:.055,ease:'power3.out',clearProps:'transform,opacity',overwrite:'auto'});
          }) as (targets:Element[])=>void;
          if(reveal.length)ScrollTrigger.batch(reveal,{start:'top 95%',once:true,interval:.045,batchMax:6,onEnter:animate});
          const hero=main.querySelector<HTMLElement>('.hero-home');
          const depth=hero?.querySelector<HTMLElement>('.hero-depth');
          const stage=hero?.querySelector<HTMLElement>('[data-stage]');
          const copy=hero?.querySelector<HTMLElement>('[data-hero-copy]');
          const footer=hero?.querySelector<HTMLElement>('.hero-foot');
          if(hero?.classList.contains('cinematic-hero')){
            const story=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
              trigger:hero,start:'top top',end:'bottom 18%',scrub:.32,invalidateOnRefresh:true,
            }});
            const camera=hero.querySelector('[data-cin-camera]');
            const text=hero.querySelector('[data-cin-copy]');
            const panels=hero.querySelectorAll('[data-cin-panel]');
            const waves=hero.querySelector('[data-cin-waves]');
            const daylight=hero.querySelector('[data-cin-daylight]');
            if(camera)story.to(camera,{scale:1.14,yPercent:5,duration:1},0);
            if(text)story.to(text,{opacity:0,y:-42,duration:.67},.18);
            if(panels.length)story.to(panels,{x:(i:number)=>i%2===0?-42:42,y:(i:number)=>i<2?-18:20,opacity:.25,duration:1},0);
            if(waves)story.to(waves,{yPercent:45,opacity:.25,duration:1},0);
            if(daylight)story.to(daylight,{opacity:.92,duration:.47},.53);
          }else if(hero&&depth&&stage){
            const story=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
              trigger:hero,start:'top top',end:'bottom 15%',scrub:.36,invalidateOnRefresh:true,
            }});
            story.fromTo(stage,{scale:1.024,yPercent:0},{scale:1.115,yPercent:3},0);
            if(copy)story.fromTo(copy,{yPercent:0,scale:1},{yPercent:8,scale:.982,transformOrigin:'center left'},0);
            if(footer)story.fromTo(footer,{y:0,opacity:1},{y:16,opacity:.82},0);

            const x=gsap.quickTo(depth,'x',{duration:.52,ease:'power3.out'});
            const y=gsap.quickTo(depth,'y',{duration:.52,ease:'power3.out'});
            let box={left:0,top:0,width:1,height:1};
            const measure=()=>{
              const rect=hero.getBoundingClientRect();
              box={left:rect.left+window.scrollX,top:rect.top+window.scrollY,width:rect.width||1,height:rect.height||1};
            };
            const clamp=gsap.utils.clamp(-1,1);
            const move=(event:PointerEvent)=>{
              if(event.pointerType==='touch')return;
              const nx=clamp((event.clientX+window.scrollX-box.left)/box.width*2-1);
              const ny=clamp((event.clientY+window.scrollY-box.top)/box.height*2-1);
              x(-nx*12);y(-ny*8);
            };
            const reset=()=>{x(0);y(0);};
            measure();
            hero.addEventListener('pointerenter',measure);
            hero.addEventListener('pointermove',move,{passive:true});
            hero.addEventListener('pointerleave',reset);
            ScrollTrigger.addEventListener('refresh',measure);
            ctx.add(()=>{
              return()=>{
                hero.removeEventListener('pointerenter',measure);
                hero.removeEventListener('pointermove',move);
                hero.removeEventListener('pointerleave',reset);
                ScrollTrigger.removeEventListener('refresh',measure);
              };
            });
          }
          main.querySelectorAll<HTMLElement>('[data-mask]').forEach(visual=>{
            gsap.fromTo(visual,{clipPath:'inset(7% 4% round 2px)'},
              {clipPath:'inset(0% 0% round 2px)',ease:'none',scrollTrigger:{trigger:visual,start:'top 96%',end:'top 57%',scrub:.38}});
            const image=visual.querySelector<HTMLElement>(':scope > img');
            if(image)gsap.fromTo(image,{scale:1.1,yPercent:-2},{scale:1.035,yPercent:1.55,ease:'none',
              scrollTrigger:{trigger:visual,start:'top bottom',end:'bottom top',scrub:.42}});
          });
        },main);
        dispose=()=>{active=false;context.revert();};
      }).catch(()=>{/* The page remains fully usable without motion. */});
    };

    reduction.addEventListener('change',synchronize);
    desktop.addEventListener('change',synchronize);
    synchronize();
    return()=>{
      ++generation;
      reduction.removeEventListener('change',synchronize);
      desktop.removeEventListener('change',synchronize);
      dispose();
    };
  },[path]);

  return <CyverixMotion/>;
}
