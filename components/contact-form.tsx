'use client';
import {useState,type FormEvent} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {tr,type Locale} from '@/lib/catalog';
export function ContactForm({locale:l,services,initial}:{locale:Locale;services:{slug:string;title:string}[];initial?:string}){
  const detailed=services.some(s=>s.slug===initial);
  const [status,setStatus]=useState<'idle'|'sending'|'ok'|'invalid'|'limit'|'failed'>('idle');
  const x=(ar:string,en:string)=>tr(l,ar,en);
  const notice={
    idle:'',sending:x('جاري الإرسال…','Sending…'),ok:x('تم استلام رسالتك.','Your enquiry has been received.'),
    invalid:x('راجع الحقول المطلوبة وحاول مرة أخرى.','Check the required fields and try again.'),
    limit:x('وصلت طلبات كثيرة خلال وقت قصير. حاول مرة أخرى لاحقاً.','Too many requests. Please try again later.'),
    failed:x('تعذّر إرسال الرسالة. يمكنك التواصل عبر الهاتف أو البريد أو واتساب.','Your message couldn’t be sent. Please use phone, email or WhatsApp.'),
  };
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(status==='sending')return;
    const form=e.currentTarget;const data=Object.fromEntries(new FormData(form));
    setStatus('sending');try{const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,locale:l,...(detailed?{}:{kind:'callback'})}),signal:AbortSignal.timeout(10000)});if(r.ok){form.reset();setStatus('ok');}else setStatus(r.status===400?'invalid':r.status===429?'limit':'failed');}catch{setStatus('failed');}
  }
  return <form className="contact-form" onSubmit={submit}>
    <p className="wide contact-field-note">{x('جميع الحقول إلزامية.','All fields are required.')}</p>
    {!detailed&&<>
      <label>{x('الجوال','Mobile number')}
        <input required type="tel" inputMode="tel" name="phone" autoComplete="tel" minLength={7} maxLength={32} dir="ltr"/></label>
      <label>{x('الاسم','Name')}
        <input required name="name" autoComplete="name" minLength={2} maxLength={120}/></label>
      <label className="wide">{x('اكتب طلبك هنا','Write your request here')}<textarea required name="message" maxLength={4000} rows={4}/></label>
    </>}
    {detailed&&<>
      <label>{x('الاسم الكامل','Full name')}<input required name="name" autoComplete="name" minLength={2} maxLength={120}/></label>
      <label>{x('اسم الشركة','Company name')}<input required name="company" autoComplete="organization" maxLength={160}/></label>
      <label>{x('البريد الإلكتروني','Email address')}<input required type="email" name="email" autoComplete="email" maxLength={254} dir="ltr"/></label>
      <label>{x('رقم الهاتف','Phone number')}<input required type="tel" name="phone" autoComplete="tel" minLength={7} maxLength={32} dir="ltr"/></label>
      <label className="wide">{x('نوع الخدمة المطلوبة','Service required')}<select name="service" required defaultValue={initial}>{services.map(s=><option key={s.slug} value={s.slug}>{s.title}</option>)}<option value="other">{x('استفسار آخر','Other enquiry')}</option></select></label>
      <label className="wide">{x('الرسالة','Your message')}<textarea name="message" required minLength={8} maxLength={4000} rows={5}/></label>
    </>}
    <div className="honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
    <button type="submit" className="button primary wide" disabled={status==='sending'}>{x(detailed?'إرسال الرسالة':'إرسال الطلب','Send enquiry')} <ArrowUpRight size={18}/></button>
    {notice[status]&&<p className="wide" role="status">{notice[status]}</p>}
  </form>;
}
