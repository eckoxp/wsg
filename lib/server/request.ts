import {createHash} from 'node:crypto';
import {db} from './db';

export function clientAddress(headers:Headers){
  const configured=process.env.CLIENT_IP_HEADER;
  return configured ? headers.get(configured)?.split(',')[0]?.trim().slice(0,128) || 'shared' : 'shared';
}

export async function limit(scope:string,identity:string,max:number,period:number){
  const key=createHash('sha256').update(scope+'|'+identity).digest('hex');
  const window=new Date(Math.floor(Date.now()/period)*period);
  const rows=await db().$queryRaw<{count:number}[]>`INSERT INTO "RateWindow" ("key","window","count") VALUES (${key},${window},1) ON CONFLICT ("key","window") DO UPDATE SET "count"="RateWindow"."count"+1 RETURNING "count"`;
  return rows[0].count<=max;
}

export function sameOrigin(request:Request){
  if(request.headers.get('sec-fetch-site')==='cross-site')return false;
  const origin=request.headers.get('origin');
  if(!origin)return true;
  const yours=new Set([new URL(request.url).origin]);
  try{if(process.env.SITE_URL)yours.add(new URL(process.env.SITE_URL).origin);}catch{}
  return yours.has(origin);
}

export async function smallJson(request:Request,max=18000):Promise<unknown>{
  const length=Number(request.headers.get('content-length')||0);
  if(length>max)throw Error('Body too large');
  const stream=request.body?.getReader();
  if(!stream)throw Error('Body is required');
  const decoder=new TextDecoder();
  let data='',total=0;
  try{
    for(;;){
      const chunk=await stream.read();
      if(chunk.done)break;
      total+=chunk.value.length;
      if(total>max){void stream.cancel().catch(()=>{});throw Error('Body too large');}
      data+=decoder.decode(chunk.value,{stream:true});
    }
    return JSON.parse(data+decoder.decode());
  }finally{stream.releaseLock();}
}
