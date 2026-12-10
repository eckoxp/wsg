'use client';

import {useRouter} from 'next/navigation';
import {useRef,useState} from 'react';

function MediaUpload({ar,configured,onUploaded}:{ar:boolean;configured:boolean;onUploaded:(url:string)=>void}){
  const router=useRouter();
  const input=useRef<HTMLInputElement>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [active,setActive]=useState(false);
  const l=(a:string,e:string)=>ar?a:e;
  async function upload(file:File|undefined){
    if(!file||busy||!configured)return;
    if(!file.type.startsWith('image/')){setMessage(l('اختر ملف صورة.','Choose an image file.'));return;}
    setBusy(true);
    setMessage(l('جارٍ الرفع…','Uploading…'));
    const data=new FormData();
    data.append('file',file);
    try{
      const response=await fetch('/api/admin/media',{method:'POST',body:data});
      if(!response.ok)throw Error(String(response.status));
      const result=await response.json();
      const url=result.media?.url;
      if(typeof url!=='string'||!url)throw Error('missing URL');
      onUploaded(url);
      setMessage(l('تم رفع الصورة وتعيينها للغلاف.','Image uploaded and selected as cover.'));
      router.refresh();
    }catch(error){
      const tooLarge=error instanceof Error&&error.message==='413';
      setMessage(tooLarge?l('الملف يتجاوز الحد المسموح للرفع.','The file exceeds the upload limit.'):l('تعذّر رفع الملف. تأكد من النوع وإعدادات التخزين.','Upload failed. Check the media type and storage configuration.'));
    }finally{setBusy(false);if(input.current)input.current.value='';}
  }
  return <div>
    {configured?<div className={'wsg-drop'+(active?' is-active':'')} onDragOver={event=>{event.preventDefault();setActive(true);}}
      onDragLeave={()=>setActive(false)} onDrop={event=>{event.preventDefault();setActive(false);void upload(event.dataTransfer.files[0]);}}>
      <p>{l('اسحب صورة هنا أو اختر ملفًا.','Drop an image here, or choose a file.')}</p>
      <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={event=>{void upload(event.target.files?.[0]);}}/>
      <button type="button" className="wsg-btn" onClick={()=>input.current?.click()} disabled={busy}>{l('اختيار ملف','Choose file')}</button>
      <p className="wsg-hint">JPEG · PNG · WebP · AVIF</p>
    </div>:<p className="wsg-alert">{l('اربط Cloudflare R2 أو فعّل التخزين المحلي للمعاينة قبل الرفع.','Connect Cloudflare R2 or enable local preview storage before uploading.')}</p>}
    <p role="status">{message}</p>
  </div>;
}

export function NewsCover({ar,configured,value,photos}:{ar:boolean;configured:boolean;value:string;photos:{id:string;name:string;url:string}[]}){
  const [cover,setCover]=useState(value);
  const l=(a:string,e:string)=>ar?a:e;
  return <div className="wsg-cover">
    <label className="wsg-field"><span>{l('رابط صورة الغلاف','Cover image URL')}</span><input name="cover" dir="ltr" list="wsg-available-photos" value={cover} maxLength={600} placeholder="/source/…" onChange={e=>setCover(e.target.value)}/></label>
    <datalist id="wsg-available-photos">{photos.map(p=><option key={p.id} value={p.url}>{p.name}</option>)}</datalist>
    {configured&&<MediaUpload ar={ar} configured onUploaded={setCover}/>}
  </div>;
}
