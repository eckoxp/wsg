import {getRequestConfig} from 'next-intl/server';
export default getRequestConfig(async({requestLocale})=>{
  const l=await requestLocale;
  return {locale:l==='en'?'en':'ar',messages:{}};
});
