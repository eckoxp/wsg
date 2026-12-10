export const falconSessionKey='wsg:falcon-intro:v1';
export const falconStartupLimit=4200;
export const falconWordmark='/source/wsg-wordmark-transparent.png';

// Inline and parser-blocking by design: a deferred bootstrap cannot protect
// first paint. Only a new homepage visit with motion allowed uses this cover.
export const falconFirstPaintScript=`(()=>{try{
  const nav=performance.getEntriesByType('navigation')[0];
  if(!/^\\/(ar|en)\\/?$/.test(location.pathname)||nav?.type==='back_forward'||
    (location.hash&&location.hash!=='#top')||document.visibilityState==='hidden'||
    matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  try{if(sessionStorage.getItem(${JSON.stringify(falconSessionKey)})==='1')return;}catch{}
  const root=document.documentElement;
  root.setAttribute('data-wsg-cold-opening',String(Date.now()));
  setTimeout(()=>root.removeAttribute('data-wsg-cold-opening'),${falconStartupLimit});
}catch{}})();`;

export const falconFirstPaintCSS=`
html[data-wsg-cold-opening]::before{
  content:"";position:fixed;inset:0;z-index:20001;display:block;
  background:#fff url("${falconWordmark}") no-repeat center/min(258px,63vw) auto;
}
@media(prefers-reduced-motion:reduce){html[data-wsg-cold-opening]::before{display:none}}
`;
