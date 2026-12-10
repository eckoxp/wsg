import {randomUUID} from 'node:crypto';
import {adminActor,can} from '../../../../lib/server/access';
import {db} from '../../../../lib/server/db';
import {clientAddress,limit,sameOrigin} from '../../../../lib/server/request';
import {mediaConfigured,removeObject,storeObject} from '../../../../lib/server/media-storage';

export const runtime='nodejs';
const reply=(status:number,body:Record<string,unknown>)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
  if(!sameOrigin(request))return reply(403,{error:'origin'});
  const actor=await adminActor();
  if(!actor||!can(actor,'media'))return reply(403,{error:'forbidden'});
  if(!mediaConfigured())return reply(503,{error:'not-configured'});
  const max=process.env.VERCEL==='1'?4_000_000:24_000_000;
  const length=Number(request.headers.get('content-length')??0);
  if(!Number.isSafeInteger(length)||length<=0||length>max+64_000)return reply(413,{error:'size'});
  if(!request.headers.get('content-type')?.startsWith('multipart/form-data;'))return reply(415,{error:'type'});
  let uploaded:string|undefined;
  try{
    if(!await limit('wsg-media',actor.id+'|'+clientAddress(request.headers),24,15*60000))return reply(429,{error:'limit'});
    const form=await request.formData();
    const file=form.get('file');
    if(!(file instanceof File))return reply(400,{error:'invalid'});
    const {publicUrl,...object}=await storeObject(file,max);
    uploaded=object.key;
    const id=randomUUID();
    const data={id,...object,url:publicUrl??'/api/media/'+id,name:file.name.replace(/[\x00-\x1f\x7f]/g,'').slice(0,160)||'WSG media'};
    await db().$transaction([
      db().media.create({data}),db().auditLog.create({data:{actorId:actor.id,action:'upload',entity:'media',target:id}}),
    ]);
    return reply(201,{media:{id,url:data.url}});
  }catch(error){
    if(uploaded)try{await removeObject(uploaded);}catch{}
    return reply(error instanceof Error&&error.message==='INVALID'?400:503,{error:'upload-failed'});
  }
}
