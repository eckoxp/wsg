import {randomUUID} from 'node:crypto';
import {tmpdir} from 'node:os';
import {isAbsolute,join} from 'node:path';
import {S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand} from '@aws-sdk/client-s3';
import sharp from 'sharp';

function local(){
  return process.env.WSG_MEDIA_STORAGE==='local'&&process.env.VERCEL!=='1';
}
// Runtime-only development files must not be packaged by Vercel's file tracer.
function localDisk(){
  const fs=process.getBuiltinModule('node:fs/promises') as typeof import('node:fs/promises')|undefined;
  if(!fs)throw Error('CONFIG');
  return fs;
}
function folder(){
  const configured=process.env.WSG_MEDIA_DIR;
  if(configured&&!isAbsolute(configured))throw Error('CONFIG');
  return configured||join(tmpdir(),'wsg-media');
}
function validKey(key:string){if(!/^wsg\/[0-9a-f-]{36}\.(webp|mp4|webm)$/.test(key))throw Error('INVALID');return key;}
function client(){
  const id=process.env.R2_ACCOUNT_ID,accessKeyId=process.env.R2_ACCESS_KEY_ID,secretAccessKey=process.env.R2_SECRET_ACCESS_KEY,bucket=process.env.R2_BUCKET;
  if(!id||!accessKeyId||!secretAccessKey||!bucket)throw Error('CONFIG');
  return {bucket,s3:new S3Client({region:'auto',endpoint:'https://'+id+'.r2.cloudflarestorage.com',credentials:{accessKeyId,secretAccessKey}})};
}
export function mediaConfigured(){
  return local()||Boolean(process.env.R2_ACCOUNT_ID&&process.env.R2_ACCESS_KEY_ID&&process.env.R2_SECRET_ACCESS_KEY&&process.env.R2_BUCKET);
}
export async function optimizeUpload(file:File,max:number){
  if(file.size<16||file.size>max)throw Error('INVALID');
  const source=Buffer.from(await file.arrayBuffer());
  if(['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)){
    const image=sharp(source,{limitInputPixels:32_000_000});
    const metadata=await image.metadata();
    if(!metadata.format||!['jpeg','png','webp','heif'].includes(metadata.format))throw Error('INVALID');
    const data=await image.rotate().resize({width:2000,height:2000,fit:'inside',withoutEnlargement:true}).webp({quality:84}).toBuffer();
    return {data,ext:'webp',mime:'image/webp'} as const;
  }
  if(file.type==='video/mp4'&&source.toString('ascii',4,8)==='ftyp')return {data:source,ext:'mp4',mime:'video/mp4'} as const;
  if(file.type==='video/webm'&&source.readUInt32BE(0)===0x1a45dfa3)return {data:source,ext:'webm',mime:'video/webm'} as const;
  throw Error('INVALID');
}
export async function storeObject(file:File,max:number){
  const {data,ext,mime}=await optimizeUpload(file,max);
  const key=validKey('wsg/'+randomUUID()+'.'+ext);
  if(local()){
    const disk=localDisk();
    await disk.mkdir(join(folder(),'wsg'),{recursive:true});
    await disk.writeFile(join(folder(),key),data,{flag:'wx',mode:0o600});
  }else{
    const {s3,bucket}=client();
    await s3.send(new PutObjectCommand({Bucket:bucket,Key:key,Body:data,ContentType:mime,CacheControl:'public,max-age=31536000,immutable'}));
  }
  const base=!local()?process.env.R2_PUBLIC_URL?.replace(/\/+$/,''):undefined;
  const publicUrl=base&&/^https:\/\//i.test(base)?base+'/'+key:null;
  return {key,mime,size:data.length,publicUrl};
}
export async function removeObject(objectKey:string){
  const key=validKey(objectKey);
  if(local()){
    try{await localDisk().unlink(join(folder(),key));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  }else{
    const {s3,bucket}=client();
    await s3.send(new DeleteObjectCommand({Bucket:bucket,Key:key}));
  }
}
export async function readObject(objectKey:string){
  const key=validKey(objectKey);
  if(local())return new Uint8Array(await localDisk().readFile(join(folder(),key)));
  const {s3,bucket}=client();
  const result=await s3.send(new GetObjectCommand({Bucket:bucket,Key:key}));
  if(!result.Body)throw Error('MISSING');
  return result.Body.transformToWebStream();
}
