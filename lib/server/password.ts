import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';

export function hashPassword(password:string){
  const salt=randomBytes(16);
  return salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex');
}

export function verifyPassword(password:string,stored:string){
  if(!/^[a-f0-9]{32}:[a-f0-9]{128}$/i.test(stored))return false;
  const [salt,expected]=stored.split(':');
  return timingSafeEqual(scryptSync(password,Buffer.from(salt,'hex'),64),Buffer.from(expected,'hex'));
}
