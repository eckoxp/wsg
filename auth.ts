import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import {z} from 'zod';
import {db,dbConfigured} from './lib/server/db';
import {verifyPassword} from './lib/server/password';
import {clientAddress,limit} from './lib/server/request';

const credentials=z.object({email:z.string().trim().toLowerCase().email().max(254),password:z.string().min(1).max(180)});
const dummy='01'.repeat(16)+':'+ '02'.repeat(64);

export const {handlers,auth,signIn,signOut}=NextAuth({
  pages:{signIn:'/admin'},
  session:{strategy:'jwt',maxAge:4*60*60},
  providers:[Credentials({
    credentials:{email:{type:'email'},password:{type:'password'}},
    async authorize(raw,request){
      const input=credentials.safeParse(raw);
      if(!input.success||!dbConfigured())return null;
      const {email,password}=input.data;
      if(!await limit('auth-ip',clientAddress(request.headers),50,10*60000)||!await limit('auth-account',email,8,10*60000))return null;
      const user=await db().user.findUnique({where:{email}});
      const matches=verifyPassword(password,user?.passwordHash||dummy);
      return user?.active&&matches?{id:user.id,email:user.email,name:user.name}:null;
    },
  })],
  callbacks:{
    session({session,token}){
      if(session.user&&token.sub)session.user.id=token.sub;
      return session;
    },
  },
});
