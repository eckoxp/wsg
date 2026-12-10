import {PrismaPg} from '@prisma/adapter-pg';
import {PrismaClient} from './generated/client';

const singleton=globalThis as typeof globalThis & {wsgDatabase?:PrismaClient};

export function db(){
  if(!process.env.DATABASE_URL)throw new Error('WSG database is not configured.');
  return singleton.wsgDatabase ??= new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:3000})});
}

export function dbConfigured(){return Boolean(process.env.DATABASE_URL);}
