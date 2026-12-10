import Link from 'next/link';
import Image from 'next/image';
import {ArrowUpRight,FileText,Inbox,LayoutDashboard,LogOut,Mail,Newspaper,PencilLine,Plus,ShieldCheck} from 'lucide-react';
import {notFound} from 'next/navigation';
import type {ReactNode} from 'react';
import {adminActor,can,type Actor,type Permission} from '../../../lib/server/access';
import {db,dbConfigured} from '../../../lib/server/db';
import {mediaConfigured} from '../../../lib/server/media-storage';
import {RichEditor} from '../editor';
import {NewsCover} from '../media-upload';
import {login,logout,markMessage,saveNews} from '../actions';

export const dynamic='force-dynamic';
export const runtime='nodejs';

type Lang='ar'|'en';
type T=(ar:string,en:string)=>string;
type Translate={locale:string;slug:string;title:string;summary:string;body:string;seoTitle?:string|null;seoDescription?:string|null;socialImage?:string|null};
type Params=Promise<{section?:string[]}>;
type Search=Promise<{lang?:string;status?:string;q?:string;state?:string}>;
const nav=[
  ['', 'نظرة عامة','Overview',null,LayoutDashboard],
  ['news','الأخبار','News','write',Newspaper],
  ['messages','رسائل التواصل','Contact messages','messages',Inbox],
] as const satisfies ReadonlyArray<readonly [string,string,string,Permission|null,typeof LayoutDashboard]>;
const tr=(lang:Lang):T=>(ar,en)=>lang==='ar'?ar:en;
const href=(lang:Lang,section='',id='')=>'/admin'+(section?'/'+section:'')+(id?'/'+encodeURIComponent(id):'')+'?lang='+lang;
function hidden(lang:Lang,id?:string){return <><input type="hidden" name="lang" value={lang}/>{id&&<input type="hidden" name="id" value={id}/>}</>;}
function displayDate(d:Date|null|undefined,lang:Lang){
  return d?new Intl.DateTimeFormat(lang==='ar'?'ar-SA-u-ca-gregory':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Riyadh'}).format(d):'—';
}
function inputDate(d:Date|null|undefined){return d?new Date(d.getTime()+3*3600000).toISOString().slice(0,16):'';}
function stateText(state:string,l:T){
  return ({DRAFT:l('مسودة','Draft'),SCHEDULED:l('مجدول','Scheduled'),PUBLISHED:l('منشور','Published'),TRASHED:l('سلة المحذوفات','Trash')})[state]||state;
}
function alerts(state:string|undefined,l:T){
  if(!state)return null;
  const copy:Record<string,string>={
    saved:l('تم حفظ التغييرات.','Changes saved.'),
    invalid:l('راجع الحقول وحاول مرة أخرى. الحقول الثنائية مطلوبة.','Check the fields and try again. Both languages are required.'),
    login:l('تعذر تسجيل الدخول. راجع البيانات أو حاول لاحقًا.','Could not sign in. Check your credentials or try again later.'),
    duplicate:l('الرابط أو البريد مستخدم بالفعل.','That URL or email is already in use.'),
    forbidden:l('لا توجد صلاحية لهذه العملية.','You don’t have permission to perform this action.'),
    media_in_use:l('لا يمكن الحذف لأن العنصر مستخدم في المحتوى.','This item can’t be deleted while it is in use.'),
    missing:l('لم يتم العثور على العنصر.','The item was not found.'),
    invalid_state:l('لا يمكن تنفيذ هذا الإجراء في الحالة الحالية.','That action isn’t available in the current state.'),
    config:l('تحقق من إعدادات الاتصال أو التخزين.','Check the database and storage configuration.'),
    error:l('لم يكتمل الحفظ؛ تحقق من المدخلات أو إعدادات الخدمة.','Could not save. Check the inputs or the service configuration.'),
  };
  return copy[state]?<p className="wsg-alert" role="status">{copy[state]}</p>:null;
}
function Field({name,label,value,type='text',required,maxLength,placeholder}:{name:string;label:string;value?:string|number|null;type?:string;required?:boolean;maxLength?:number;placeholder?:string}){
  return <label className="wsg-field"><span>{label}</span><input name={name} defaultValue={value??undefined} type={type} required={required} maxLength={maxLength} placeholder={placeholder}/></label>;
}
function Area({name,label,value,maxLength}:{name:string;label:string;value?:string|null;maxLength?:number}){
  return <label className="wsg-field"><span>{label}</span><textarea name={name} defaultValue={value??undefined} maxLength={maxLength}/></label>;
}
function Empty({l}:{l:T}){return <p className="wsg-sub wsg-panel">{l('لا توجد عناصر مطابقة.','No matching items.')}</p>;}
function New({lang,section}:{lang:Lang;section:string}){
  return <Link href={href(lang,section,'new')} className="wsg-btn"><Plus size={16} aria-hidden="true"/>{tr(lang)('إضافة خبر','Add news')}</Link>;
}
function Action({children,value,minor=false}:{children:ReactNode;value:string;minor?:boolean}){
  return <button className={'wsg-btn'+(minor?' wsg-btn--muted':'')} name="task" value={value}>{children}</button>;
}
function TranslationFields({lang,translations=[]}:{lang:Lang;translations?:Translate[]}){
  const l=tr(lang);
  return <div className="wsg-pair">{(['ar','en'] as const).map(locale=>{
    const t=translations.find(item=>item.locale===locale);
    return <fieldset dir={locale==='ar'?'rtl':'ltr'} key={locale}>
      <legend>{locale==='ar'?'العربية':'English'}</legend>
      <Field name={'title_'+locale} label={l('العنوان','Title')} required value={t?.title} maxLength={220}/>
      <Field name={'slug_'+locale} label={l('معرّف الرابط','URL slug')} required value={t?.slug} maxLength={100}/>
      <Area name={'summary_'+locale} label={l('المقتطف','Summary')} value={t?.summary} maxLength={850}/>
      <div className="wsg-field"><span>{l('المحتوى','Content')}</span>
        <RichEditor name={'body_'+locale} locale={locale} interfaceLocale={lang} label={l('المحتوى','Content')} value={t?.body??''}/>
      </div>
      <Field name={'seoTitle_'+locale} label={l('عنوان SEO','SEO title')} value={t?.seoTitle} maxLength={180}/>
      <Area name={'seoDescription_'+locale} label={l('وصف SEO','SEO description')} value={t?.seoDescription} maxLength={325}/>
      <Field name={'socialImage_'+locale} label={l('رابط صورة المشاركة','Social image URL')} value={t?.socialImage} maxLength={600}/>
    </fieldset>;
  })}</div>;
}

async function Overview({lang,actor}:{lang:Lang;actor:Actor}){
  const l=tr(lang),client=db(),messagesAllowed=can(actor,'messages');
  const [news,drafts,messages,recent]=await Promise.all([
    client.news.count({where:{state:{in:['PUBLISHED','SCHEDULED']}}}),client.news.count({where:{state:'DRAFT'}}),
    messagesAllowed?client.contactMessage.count({where:{readAt:null}}):null,
    client.news.findMany({where:{state:{not:'TRASHED'}},orderBy:{updatedAt:'desc'},include:{translations:true},take:4}),
  ]);
  const metrics=[
    {label:l('الأخبار المنشورة أو المجدولة','Published or scheduled news'),value:news,Icon:Newspaper,path:'news'},
    {label:l('مسودات الأخبار','News drafts'),value:drafts,Icon:FileText,path:'news',query:'&state=DRAFT'},
    ...(messages===null?[]:[{label:l('رسائل غير مقروءة','Unread messages'),value:messages,Icon:Mail,path:'messages'}]),
  ];
  return <>
    <section className="wsg-welcome"><div><p className="wsg-kicker">{l('مساحة إدارة المحتوى','Content workspace')}</p><h2>{l('أهلًا بك في لوحة حراسات الوطن','Welcome to Alwatan Guards')}</h2><p>{l('تابع الأخبار ورسائل التواصل من مكان واحد.','Manage news and contact messages from one place.')}</p></div><New lang={lang} section="news"/></section>
    <section className="wsg-tiles" aria-label={l('ملخص النشاط','Activity summary')}>
      {metrics.map(({label,value,Icon,path,query})=><Link href={href(lang,path)+(query||'')} className="wsg-metric" key={label}><span className="wsg-icon"><Icon size={20} aria-hidden="true"/></span><span className="wsg-metric-copy"><strong>{new Intl.NumberFormat(lang==='ar'?'ar-SA':'en').format(value)}</strong><span>{label}</span></span><ArrowUpRight className="wsg-tile-arrow" aria-hidden="true" size={17}/></Link>)}
    </section>
    <section className="wsg-panel wsg-recent"><div className="wsg-section-head"><div><p className="wsg-kicker">{l('المحتوى','Content')}</p><h2>{l('آخر الأخبار','Recent stories')}</h2></div><Link className="wsg-btn wsg-btn--muted" href={href(lang,'news')}>{l('كل الأخبار','All news')} <ArrowUpRight size={15} aria-hidden="true"/></Link></div>
      {recent.length?<ul>{recent.map(row=><li key={row.id}><Link href={href(lang,'news',row.id)}><span>{(row.translations.find(t=>t.locale===lang)||row.translations[0])?.title||l('خبر بلا عنوان','Untitled story')}</span><span className="wsg-tag" data-state={row.state}>{stateText(row.state,l)}</span></Link></li>)}</ul>:<p className="wsg-sub">{l('لا توجد أخبار بعد.','No stories yet.')}</p>}
    </section>
  </>;
}

async function News({lang,id,actor,q,state}:{lang:Lang;id?:string;actor:Actor;q:string;state?:string}){
  const l=tr(lang),client=db(),manager=can(actor,'publish');
  if(!id){
    const chosen=state&&['DRAFT','PUBLISHED','SCHEDULED','TRASHED'].includes(state)?state as 'DRAFT'|'PUBLISHED'|'SCHEDULED'|'TRASHED':undefined;
    const items=await client.news.findMany({where:{...(chosen?{state:chosen}:{state:{not:'TRASHED'}}),...(q?{translations:{some:{title:{contains:q,mode:'insensitive'}}}}:{})},
      orderBy:{updatedAt:'desc'},take:150,include:{translations:true,category:{include:{translations:true}}}});
    return <><div className="wsg-controls">
      <New lang={lang} section="news"/>
      <form className="wsg-filter"><input type="hidden" name="lang" value={lang}/><input name="q" defaultValue={q} aria-label={l('ابحث عن خبر','Find news')} placeholder={l('ابحث عن خبر…','Search news…')}/>
        <select name="state" aria-label={l('الحالة','Status')} defaultValue={chosen||''}><option value="">{l('الأخبار النشطة','Active news')}</option>{['DRAFT','PUBLISHED','SCHEDULED','TRASHED'].map(state=><option key={state} value={state}>{stateText(state,l)}</option>)}</select>
        <button className="wsg-btn wsg-btn--muted">{l('تصفية','Filter')}</button>
      </form>
    </div><div className="wsg-stack">{items.length?items.map(row=>{
      const title=row.translations.find(t=>t.locale===lang)?.title??row.translations[0]?.title??row.id;
      return <div className="wsg-row" key={row.id}><div><span className="wsg-tag" data-state={row.state}>{stateText(row.state,l)}</span><h2>{title}</h2>
        <p className="wsg-sub">{[row.category?.translations.find(t=>t.locale===lang)?.title,row.scheduledAt||row.publishedAt?displayDate(row.scheduledAt||row.publishedAt,lang):''].filter(Boolean).join(' · ')}</p></div>
        <Link href={href(lang,'news',row.id)} className="wsg-btn wsg-btn--muted"><PencilLine size={15} aria-hidden="true"/>{manager||row.state==='DRAFT'?l('تعديل','Edit'):l('معاينة','Preview')}</Link></div>;
    }):<Empty l={l}/>}</div></>;
  }
  const row=id==='new'?null:await client.news.findUnique({where:{id},include:{translations:true}});
  if(id!=='new'&&!row)notFound();
  const categories=await client.category.findMany({include:{translations:true},orderBy:{id:'asc'}});
  const photos=await client.media.findMany({where:{mime:{startsWith:'image/'}},select:{id:true,name:true,url:true},orderBy:{createdAt:'desc'},take:24});
  const editable=!row||row.state==='DRAFT'||manager;
  const preview=row?.translations.find(t=>t.locale===lang);
  return <>
    <div className="wsg-controls">
      <Link className="wsg-btn wsg-btn--muted" href={href(lang,'news')}>{l('كل الأخبار','All news')}</Link>
      {!!row&&preview&&<Link className="wsg-btn wsg-btn--muted" href={'/'+lang+'/news/'+encodeURIComponent(preview.slug)+'?preview='+encodeURIComponent(row.id)} target="_blank" rel="noopener noreferrer">{l('معاينة الصفحة','Preview page')}</Link>}
      {row&&<span className="wsg-tag" data-state={row.state}>{stateText(row.state,l)}</span>}
    </div>
    {row&&manager&&<form action={saveNews} className="wsg-controls">{hidden(lang,row.id)}
      {row.state==='TRASHED'?<Action value="restore">{l('استعادة كمسودة','Restore as draft')}</Action>:<>
        {['PUBLISHED','SCHEDULED'].includes(row.state)&&<Action value="unpublish" minor>{l('إلغاء النشر','Unpublish')}</Action>}
        <button name="task" value="trash" className="wsg-btn wsg-btn--danger">{l('نقل إلى سلة المحذوفات','Move to trash')}</button>
      </>}
    </form>}
    {editable&&row?.state!=='TRASHED'&&<form action={saveNews} className="wsg-panel wsg-form">
      {hidden(lang,row?.id)}
      <TranslationFields lang={lang} translations={row?.translations}/>
      <div className="wsg-pair wsg-news-options">
        <NewsCover ar={lang==='ar'} configured={mediaConfigured()&&can(actor,'media')} value={row?.cover||''} photos={photos}/>
        <label className="wsg-field"><span>{l('التصنيف','Category')}</span><select name="categoryId" defaultValue={row?.categoryId??''}>
          <option value="">{l('دون تصنيف','No category')}</option>
          {categories.map(item=><option key={item.id} value={item.id}>{item.translations.find(t=>t.locale===lang)?.title??item.id}</option>)}
        </select></label>
      </div>
      <Area name="gallery" label={l('معرض الصور: رابط واحد في كل سطر','Gallery: one image URL per line')} value={row?.gallery.join('\n')}/>
      {manager&&<div className="wsg-pair">
        <label><input name="featured" type="checkbox" defaultChecked={row?.featured}/> {l('خبر رئيسي','Featured story')}</label>
        <Field name="scheduledAt" label={l('جدولة النشر بتوقيت الرياض','Schedule publication (Riyadh time)')} type="datetime-local" value={inputDate(row?.scheduledAt)}/>
      </div>}
      <div className="wsg-controls">
        <Action value="draft" minor>{l('حفظ كمسودة','Save as draft')}</Action>
        {manager&&<><Action value="publish">{l('حفظ ونشر','Save & publish')}</Action><Action value="schedule" minor>{l('جدولة النشر','Schedule publication')}</Action></>}
      </div>
    </form>}
  </>;
}

async function Messages({lang}:{lang:Lang}){
  const l=tr(lang),rows=await db().contactMessage.findMany({take:100,orderBy:{createdAt:'desc'}});
  return <div className="wsg-stack">{rows.length?rows.map(row=><article key={row.id} className="wsg-panel">
    <div className="wsg-controls"><span className="wsg-tag" data-state={row.readAt?'READ':'UNREAD'}>{row.readAt?l('مقروءة','Read'):l('جديدة','Unread')}</span><span className="wsg-sub">{displayDate(row.createdAt,lang)}</span></div>
    <h2>{row.name||l('طلب معاودة اتصال','Callback request')}{row.company?' · '+row.company:''}</h2>
    <p className="wsg-sub">{l('الخدمة','Service')}: {row.service==='callback'?l('معاودة اتصال','Callback'):row.service}</p>
    <p dir="ltr" className="wsg-wrap">{row.email&&row.email+' · '}{row.phone}</p>
    <p className="wsg-wrap">{row.message}</p>
    <form action={markMessage}>{hidden(lang,row.id)}<Action value={row.readAt?'unread':'read'} minor>{row.readAt?l('تعيين كغير مقروءة','Mark unread'):l('تعيين كمقروءة','Mark read')}</Action></form>
  </article>):<div className="wsg-panel wsg-inbox-empty"><span className="wsg-icon"><Inbox size={23} aria-hidden="true"/></span><h2>{l('لا توجد رسائل بعد','No messages yet')}</h2><p className="wsg-sub">{l('ستظهر هنا الطلبات الواردة من نموذج التواصل.','Requests from the contact form will appear here.')}</p></div>}</div>;
}
function Brand({lang}:{lang:Lang}){
  const l=tr(lang);
  return <div className="wsg-brand"><Image src="/source/favicon.png" alt="" width={38} height={38} unoptimized/><div><strong>{l('حراسات الوطن','Alwatan Guards')}</strong><p>{l('لوحة الإدارة','Administration')}</p></div></div>;
}

export default async function Dashboard({params,searchParams}:{params:Params;searchParams:Search}){
  const [{section=[]},query]=await Promise.all([params,searchParams]);
  const lang:Lang=query.lang==='en'?'en':'ar',l=tr(lang);
  const current=section[0]??'',id=section[1];
  if(section.length>2||(id&&current!=='news'))notFound();
  const entry=nav.find(row=>row[0]===current);
  if(!entry)notFound();
  let actor:Actor|null=null;
  const configured=dbConfigured()&&Boolean(process.env.AUTH_SECRET);
  let connectionError=false;
  if(configured){try{actor=await adminActor();}catch{connectionError=true;}}
  if(!actor)return <div className="wsg-admin" lang={lang} dir={lang==='ar'?'rtl':'ltr'}><div className="wsg-console">
    <header className="wsg-top"><Brand lang={lang}/><Link href={href(lang==='ar'?'en':'ar')} className="wsg-btn wsg-btn--muted">{lang==='ar'?'English':'العربية'}</Link></header>
    <main className="wsg-login">
      <span className="wsg-icon wsg-login-icon"><ShieldCheck size={24} aria-hidden="true"/></span><p className="wsg-kicker">{l('مساحة إدارة المحتوى','Content workspace')}</p>
      <h1>{l('لوحة التحكم','CMS access')}</h1>
      {alerts(query.status,l)}
      {configured&&!connectionError?<form action={login} className="wsg-form">
        {hidden(lang)}<Field name="email" label={l('البريد الإلكتروني','Email')} type="email" required/>
        <Field name="password" label={l('كلمة المرور','Password')} type="password" required/>
        <div><button className="wsg-btn">{l('دخول','Sign in')}</button></div>
      </form>:<p className="wsg-alert">{connectionError?l('يتعذر الاتصال بخدمة الإدارة الآن.','The management service is unavailable.'):
        l('لوحة الإدارة تحتاج إعداد PostgreSQL ومفتاح المصادقة قبل تسجيل الدخول.','Configure PostgreSQL and the authentication secret before signing in.')}</p>}
      <p><Link href={'/'+lang}>{l('العودة إلى الموقع','Return to website')}</Link></p>
    </main>
  </div></div>;
  const allowed=entry[3]===null||can(actor,entry[3]);
  const q=(query.q??'').trim().slice(0,120);
  const title=l(entry[1],entry[2]);
  return <div className="wsg-admin" lang={lang} dir={lang==='ar'?'rtl':'ltr'}><div className="wsg-console">
    <header className="wsg-top"><Brand lang={lang}/>
      <div className="wsg-controls"><Link href={'/'+lang} className="wsg-btn wsg-btn--muted">{l('الموقع','Website')}</Link>
        <Link href={href(lang==='ar'?'en':'ar',current,id)} className="wsg-btn wsg-btn--muted">{lang==='ar'?'English':'العربية'}</Link>
        <form action={logout}>{hidden(lang)}<button className="wsg-btn wsg-btn--muted"><LogOut size={16} aria-hidden="true"/>{l('خروج','Sign out')}</button></form>
      </div>
    </header>
    <div className="wsg-admin-grid">
      <nav className="wsg-admin-nav" aria-label={l('إدارة المحتوى','Administration')}>{nav.filter(item=>item[3]===null||can(actor,item[3])).map(([key,ar,en,,Icon])=>
        <Link key={key} href={href(lang,key)} aria-current={key===current?'page':undefined}><Icon size={19} aria-hidden="true"/><span>{l(ar,en)}</span></Link>)}</nav>
      <main className="wsg-main"><h1>{title}</h1>{alerts(query.status,l)}
        {!allowed?<p className="wsg-alert">{l('لا توجد صلاحية للوصول إلى هذا القسم.','You do not have access to this section.')}</p>:current==='news'?<News lang={lang} id={id} actor={actor} q={q} state={query.state}/>:
          current==='messages'?<Messages lang={lang}/>:<Overview lang={lang} actor={actor}/>}
      </main>
    </div>
  </div></div>;
}
