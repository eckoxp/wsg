import {NextRequest,NextResponse} from 'next/server';
import {content} from './lib/catalog';

export function proxy(req:NextRequest){
  const path=req.nextUrl.pathname.replace(/\/$/,'')||'/';
  const safeRedirect=(destination:string,status:301|307,clearQuery=false)=>{
    const url=new URL(req.url);url.pathname=destination;if(clearQuery)url.search='';return NextResponse.redirect(url,status);
  };
  if(path==='/')return safeRedirect('/ar',307);
  const idEntry=[...req.nextUrl.searchParams].find(([key])=>key.toLowerCase()==='id');
  const key=idEntry?path+'?id='+idEntry[1]:path;
  const alternative=Object.entries(content.redirects).find(([from])=>from.replace(/\/\?/,'?').replace(/\/$/,'').toLowerCase()===key.toLowerCase());
  const mapping=alternative?.[1];
  if(mapping&&/^\/(?:ar|en)(?:\/|$)/.test(mapping)&&mapping!==path)return safeRedirect(mapping,301,true);
  if(path!==req.nextUrl.pathname&&/^\/(?:ar|en)(?:\/|$)/.test(path))return safeRedirect(path,301);
  const headers=new Headers(req.headers);headers.set('x-wsg-lang',path.startsWith('/en')?'en':'ar');
  return NextResponse.next({request:{headers}});
}

export const config={matcher:['/((?!api|_next/static|_next/image|source/|visuals/|favicon.ico|robots.txt|sitemap.xml).*)']};
