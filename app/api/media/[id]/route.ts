import {db,dbConfigured} from '../../../../lib/server/db';
import {readObject} from '../../../../lib/server/media-storage';

export const runtime='nodejs';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  if(!dbConfigured()||!/^[a-z0-9-]{16,70}$/i.test(id))return new Response(null,{status:404});
  try{
    const row=await db().media.findUnique({where:{id},select:{key:true,mime:true,size:true}});
    if(!row||!['image/webp','video/mp4','video/webm'].includes(row.mime))return new Response(null,{status:404});
    return new Response(await readObject(row.key),{headers:{'Content-Type':row.mime,'X-Content-Type-Options':'nosniff','Content-Length':String(row.size),'Cache-Control':'public,max-age=31536000,immutable'}});
  }catch{return new Response(null,{status:404});}
}
