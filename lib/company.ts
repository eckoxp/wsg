import {cache} from 'react';
import {content} from './catalog';
import {getManagedSettings} from './server/public-content';
const base=content.company;
function publicUrl(value?:string){
  if(!value)return undefined;
  if(/^\/(?!\/)[^\\]*$/.test(value))return value;
  try{const url=new URL(value);return url.protocol==='https:'?url.href:undefined;}catch{return undefined;}
}
export const getCompany=cache(async()=>{
  const s=await getManagedSettings()||{};
  const logo=publicUrl(s.logo)||base.logo;
  const hero=publicUrl(s.hero)||base.hero;
  const social=Object.fromEntries(['linkedin','x','instagram','facebook','youtube'].flatMap(key=>{
    const url=publicUrl(s[key]);return url?.startsWith('https://')?[[key,url]]:[];
  }));
  return {...base,logo,hero,logoOnDark:logo===base.logo?base.logoOnDark:logo,
    name:{ar:s.nameAr||base.name.ar,en:s.nameEn||base.name.en},
    tagline:{ar:s.taglineAr||base.tagline.ar,en:s.taglineEn||base.tagline.en},
    address:{ar:s.addressAr||base.address.ar,en:s.addressEn||base.address.en},
    phone:s.phone||base.phone,email:s.email||base.email,whatsapp:publicUrl(s.whatsapp)||base.whatsapp,social:{...base.social,...social}};
});
