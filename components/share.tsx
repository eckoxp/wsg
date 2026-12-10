'use client';
import {useState} from 'react';
import {Check,Share2} from 'lucide-react';
export function Share({locale}:{locale:'ar'|'en'}){
  const [done,setDone]=useState(false),[failed,setFailed]=useState(false);
  const ar=locale==='ar';
  const label=done?(ar?'تم نسخ الرابط':'Link copied'):(ar?'مشاركة الخبر':'Share article');
  async function share(){
    try{
      setFailed(false);
      if(navigator.share){await navigator.share({url:location.href,title:document.title});return;}
      await navigator.clipboard.writeText(location.href);setDone(true);
    }catch(e){if(!(e instanceof Error&&e.name==='AbortError'))setFailed(true);}
  }
  return <>
    <button className="news-share-icon" type="button" onClick={share} aria-label={label} title={label}>
      {done?<Check size={20} aria-hidden="true"/>:<Share2 size={20} strokeWidth={1.7} aria-hidden="true"/>}
    </button>
    <span className="sr-only" role="status">{done?label:''}</span>
    {failed&&<p role="status">{ar?'يمكنك نسخ الرابط من شريط العنوان.':'Copy the link from your address bar.'}</p>}
  </>;
}
