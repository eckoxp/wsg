import {permanentRedirect,redirect} from 'next/navigation';
import {getManagedRedirect} from './server/public-content';
export async function managedRedirect(path:string){
  const row=await getManagedRedirect(path);
  if(!row||row.to===path||!/^\/(ar|en)(?:\/|$)/.test(row.to))return;
  if(row.permanent)permanentRedirect(row.to);
  redirect(row.to);
}
