import {z} from 'zod';
import {db,dbConfigured} from '../../../lib/server/db';
import {clientAddress,limit,sameOrigin,smallJson} from '../../../lib/server/request';

export const runtime='nodejs';
const phone=z.string().trim().max(32).transform(v=>v.replace(/[٠-٩]/g,n=>String(n.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,n=>String(n.charCodeAt(0)-0x6f0)))
  .refine(v=>/^\+?[\d ()-]{7,32}$/.test(v)&&(v.match(/\d/g)??[]).length>=7&&(v.match(/\d/g)??[]).length<=15);
const quickForm=z.object({
  kind:z.literal('callback'),locale:z.enum(['ar','en']),phone,
  name:z.string().trim().min(2).max(120),message:z.string().trim().min(1).max(4000),
  website:z.string().max(150).optional().default(''),
}).transform(({kind:_,...v})=>{void _;return {...v,company:'',email:'',service:'callback'};});
const detailedForm=z.object({
  locale:z.enum(['ar','en']),name:z.string().trim().min(2).max(120),company:z.string().trim().min(1).max(160),
  email:z.string().trim().toLowerCase().email().max(254),phone,
  service:z.string().trim().min(1).max(120),message:z.string().trim().min(8).max(4000),website:z.string().max(150).optional().default(''),
});
const form=z.union([quickForm,detailedForm]);
const reply=(status:number,code:string)=>Response.json({ok:status===201,code},{status,headers:{'Cache-Control':'no-store'}});

async function notify(id:string){
  const key=process.env.RESEND_API_KEY,from=process.env.WSG_MAIL_FROM,to=process.env.WSG_MAIL_TO;
  if(!key||!from||!to)return;
  try{
    const result=await fetch('https://api.resend.com/emails',{
      method:'POST',headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'wsg-contact-'+id},
      body:JSON.stringify({from,to:[to],subject:'WSG | New website inquiry',text:'A new website inquiry was stored. Sign in to the WSG dashboard to read it.'}),
      signal:AbortSignal.timeout(2500),
    });
    if(!result.ok)console.warn('WSG contact saved; notification failed',result.status);
  }catch{console.warn('WSG contact saved; notification unavailable');}
}
export async function POST(request:Request){
  if(!sameOrigin(request))return reply(403,'origin');
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return reply(415,'content-type');
  let parsed:ReturnType<typeof form.safeParse>;
  try{parsed=form.safeParse(await smallJson(request));}
  catch{return reply(400,'invalid');}
  if(!parsed.success)return reply(400,'invalid');
  const {website,...submission}=parsed.data;
  if(website)return reply(201,'saved'); // Honeypot: intentionally do not store the request.
  if(!dbConfigured())return reply(503,'unavailable');
  try{
    if(!await limit('wsg-contact-ip',clientAddress(request.headers),20,15*60000)||
       !await (submission.email?limit('wsg-contact-email',submission.email,4,15*60000):limit('wsg-contact-phone',submission.phone.replace(/\D/g,''),4,15*60000)))return reply(429,'limit');
    const created=await db().contactMessage.create({data:submission,select:{id:true}});
    await notify(created.id);
    return reply(201,'saved');
  }catch{return reply(503,'unavailable');}
}
