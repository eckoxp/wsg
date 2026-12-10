import {auth} from '../../auth';
import {db,dbConfigured} from './db';

export type RoleKey='SUPER_ADMIN'|'ADMIN'|'EDITOR';
export const roleKeys=['SUPER_ADMIN','ADMIN','EDITOR'] as const;
export type Permission='write'|'publish'|'media'|'messages'|'settings'|'users';
const permissions:Record<RoleKey,ReadonlySet<Permission>>={
  SUPER_ADMIN:new Set(['write','publish','media','messages','settings','users']),
  ADMIN:new Set(['write','publish','media','messages','settings']),
  EDITOR:new Set(['write','media']),
};
export type Actor={id:string;email:string;name:string;roleKey:RoleKey};
export function can(actor:Actor|null,permission:Permission){
  return actor!==null&&permissions[actor.roleKey].has(permission);
}
export async function adminActor():Promise<Actor|null>{
  if(!dbConfigured()||!process.env.AUTH_SECRET)return null;
  const session=await auth();
  if(!session?.user?.id)return null;
  const actor=await db().user.findUnique({where:{id:session.user.id},select:{id:true,email:true,name:true,roleKey:true,active:true}});
  if(!actor?.active||!roleKeys.includes(actor.roleKey as RoleKey))return null;
  return {...actor,roleKey:actor.roleKey as RoleKey};
}
export async function need(permission:Permission){
  const actor=await adminActor();
  if(!actor||!can(actor,permission))throw Error('FORBIDDEN');
  return actor;
}
